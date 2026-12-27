# evidence.py [번호 ...] [--fast] : 회사마다 적어 둔 근거 주소를 열어 이름이 실제로 적혀 있는지 본다.
# 결과는 data/evidence.json 에 남기고, 찾지 못한 이름은 owners.mjs 가 회사 표에서 뺀다.
#   {번호: {date: 확인한 날, page: {주소: [찾은 이름]}, miss: [못 찾은 이름]}}
# 위키백과는 공식 API로 여러 글을 한 번에 받고, 다른 쪽은 한 번씩만 연다. 글로 안 나오는 쪽만 브라우저로 다시 연다
import datetime
import html
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

AGENT = "Mozilla/5.0 (compatible; hanjip-evidence-check/1.0)"
TABLE = os.environ.get("TABLE", "data/owners.txt")
OUT = os.environ.get("EVIDENCE", "data/evidence.json")
WIKI = re.compile(r"https://(ko|en)\.wikipedia\.org/wiki/(.+)")
HANGUL = re.compile("[가-힣]")


def table(path):
    """owners.txt 한 줄 -> 번호, 근거 주소들, 이름마다 찾아볼 표기들"""
    with open(path, encoding="utf-8") as f:
        for line in f:
            if not line.strip() or line[0] == "#":
                continue
            number, _, _, sources, names = (cell.strip() for cell in line.split("|")[:5])
            forms = [
                [f.strip().lstrip("~").rstrip("*").strip() for f in one.split("=") if f.strip()]
                for one in names.split(";")
                if one.strip()
            ]
            yield {"id": number, "sources": sources.split(), "names": forms}


# ── 쪽 읽기 ──
def words(page):
    """HTML 에서 보이는 글과 그림 설명, 링크 주소를 뽑는다"""
    labels = re.findall(r'(?:alt|title|aria-label|content)="([^"]{2,200})"', page)
    links = re.findall(r'href="([^"]{4,160})"', page)
    page = re.sub(r"(?s)<(script|style)[^>]*>.*?</\1>", " ", page)
    return html.unescape(" ".join([re.sub(r"<[^>]+>", " ", page), *labels, *links]))


def wikipedia(urls):
    """위키백과 글을 언어마다 40개씩 묶어 공식 API로 받는다"""
    out = {}
    by_language = {}
    for url in urls:
        language, title = WIKI.match(url).groups()
        by_language.setdefault(language, {})[urllib.parse.unquote(title).replace("_", " ")] = url
    for language, titles in by_language.items():
        names = list(titles)
        for start in range(0, len(names), 40):
            part = names[start : start + 40]
            found = ask_wikipedia(language, part)
            out.update({titles[t]: text for t, text in found.items()})
            time.sleep(1.2)
    return out


def ask_wikipedia(language, titles):
    query = {
        "action": "query",
        "prop": "revisions",
        "rvprop": "content",
        "rvslots": "main",
        "redirects": 1,
        "format": "json",
        "formatversion": 2,
        "maxlag": 5,
        "titles": "|".join(titles),
    }
    request = urllib.request.Request(
        f"https://{language}.wikipedia.org/w/api.php",
        data=urllib.parse.urlencode(query).encode(),
        headers={"User-Agent": AGENT},
    )
    for wait in (0, 6, 15):
        time.sleep(wait)
        try:
            data = json.load(urllib.request.urlopen(request, timeout=40))["query"]
            break
        except Exception as error:
            print("위키백과", language, str(error)[:60])
    else:
        return {}
    renamed = {r["from"]: r["to"] for key in ("normalized", "redirects") for r in data.get(key, [])}
    pages = {p["title"]: p for p in data["pages"]}
    out = {}
    for title in titles:
        final = renamed.get(renamed.get(title, title), renamed.get(title, title))
        page = pages.get(final)
        known = page and not page.get("missing")
        out[title] = page["revisions"][0]["slots"]["main"]["content"] if known else ""
    return out


def plain(url):
    address = urllib.parse.quote(url, safe=":/?=&%#()_,.'-+~@")
    request = urllib.request.Request(address, headers={"User-Agent": AGENT, "Accept-Language": "ko,en;q=0.8"})
    try:
        with urllib.request.urlopen(request, timeout=14) as response:
            charset = response.headers.get_content_charset() or "utf-8"
            return url, words(response.read(4_000_000).decode(charset, "replace"))
    except Exception:
        return url, ""


def rendered(urls):
    """스크립트로 그리는 쪽은 브라우저로 연다"""
    from playwright.sync_api import sync_playwright

    read = """[document.body.innerText,
      ...[...document.querySelectorAll('img[alt],a[title],a[aria-label]')].map((e) => e.alt || e.title || e.ariaLabel),
      ...[...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))].join(' ')"""
    out = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(locale="ko-KR")
        for url in urls:
            page = context.new_page()
            try:
                page.goto(url, timeout=14000, wait_until="domcontentloaded")
                page.wait_for_timeout(2300)
                page.mouse.wheel(0, 6000)
                page.wait_for_timeout(800)
                out[url] = page.evaluate(read)
            except Exception:
                out[url] = ""
            page.close()
        browser.close()
    return out


# ── 이름 찾기 ──
def bare(text):
    """악센트를 뗀다 (Lancôme -> Lancome). 한글은 그대로 둔다"""
    if HANGUL.search(text):
        return unicodedata.normalize("NFC", text)
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def squeeze(text):
    return re.sub(r"[\s’'`·.\-!,&]", "", bare(text.lower()))


def found(names, text):
    """글에 적힌 이름들. 네 글자 이하의 영문 상표는 낱말로 떨어져 있을 때만 찾은 것으로 친다"""
    if not text:
        return []
    joined = squeeze(text)
    spaced = " " + re.sub(r"\s+", " ", bare(text)).lower() + " "

    def has(form):
        k = squeeze(form)
        if re.fullmatch(r"[a-z0-9]{1,4}", k):
            word = re.escape(re.sub(r"\s+", " ", bare(form)).lower().strip())
            return re.search(rf"(?<![a-z0-9]){word}(?![a-z0-9])", spaced)
        return len(k) > 1 and k in joined

    return [forms[0] for forms in names if any(has(f) for f in forms)]


def main():
    chosen = [a for a in sys.argv[1:] if a[0] != "-"]
    rows = [r for r in table(TABLE) if not chosen or r["id"] in chosen]
    urls = list(dict.fromkeys(u for r in rows for u in r["sources"]))
    text = wikipedia([u for u in urls if WIKI.match(u)])
    with ThreadPoolExecutor(10) as pool:
        text.update(pool.map(plain, [u for u in urls if not WIKI.match(u)]))
    page = {r["id"]: {u: found(r["names"], text.get(u, "")) for u in r["sources"]} for r in rows}

    def missing(row):
        seen = {n for names in page[row["id"]].values() for n in names}
        return [forms[0] for forms in row["names"] if forms[0] not in seen]

    again = list(dict.fromkeys(u for r in rows if missing(r) for u in r["sources"] if not WIKI.match(u)))
    print("글로 다 찾은 회사", sum(not missing(r) for r in rows), "/", len(rows), "브라우저로 다시 볼 쪽", len(again), flush=True)
    if again and "--fast" not in sys.argv:
        workers = min(8, len(again))
        with ThreadPoolExecutor(workers) as pool:
            for part in pool.map(rendered, [again[i::workers] for i in range(workers)]):
                for row in rows:
                    for url in row["sources"]:
                        more = found(row["names"], part.get(url, ""))
                        page[row["id"]][url] = list(dict.fromkeys(page[row["id"]][url] + more))

    result = {}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            result = json.load(f)
    today = datetime.date.today().isoformat()
    for row in rows:
        result[row["id"]] = {"date": today, "page": page[row["id"]], "miss": missing(row)}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=0)
    for row in rows:
        lost = missing(row)
        if lost:
            print(row["id"], f"{len(row['names']) - len(lost)}/{len(row['names'])} 없음:", ", ".join(lost))
    print("회사", len(rows), "이름을 다 찾은 회사", sum(not missing(r) for r in rows))


if __name__ == "__main__":
    main()
