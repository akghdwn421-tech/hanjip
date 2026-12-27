# flow.py : 사람이 하듯 눌러 보는 검사. 휴대폰과 PC, 밝은 기기와 어두운 기기 네 조합에서 모두 통과해야 한다
import sys
import urllib.parse
from concurrent.futures import ThreadPoolExecutor

from playwright.sync_api import expect, sync_playwright

from serve import BASE

ANSWER = """숙소 예약할 때 비교할 만한 앱입니다.
1. **아고다**: 동남아 숙소가 많습니다.
2. **부킹닷컴**: 무료 취소가 되는 방이 많습니다.
3. **야놀자**: 국내 모텔이 많습니다.
4. 여기어때: 후기가 많습니다."""
PAGES = ["/", "/alleys/", "/gone/", "/gone/발란/", "/check/", "/moves/", "/about/", "/h/lvmh/", "/b/jbl/"]
PAGES += ["/c/products-beauty/", "/q/ecommerce-shopping-best-general/", "/404.html"]
SMALL = """[...document.querySelectorAll('a.btn,button.btn,.chip,.top a,.signs a')]
  .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 36).map((e) => e.textContent)"""


def go(page, path):
    page.goto(BASE + urllib.parse.quote(path, safe="/?=&%"))


def clip(page):
    return page.evaluate("navigator.clipboard.readText()")


def alley(page):
    """첫 화면: 두드리고, 열고, 남길 이름을 바꾸고, 목록을 담는다"""
    go(page, "/")
    assert page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(255, 255, 255)", "흰 화면"
    doors = page.locator(".scene .unit")
    count = doors.count()
    doors.nth(0).click()
    expect(doors.nth(0)).to_have_class("unit knocked")
    doors.nth(0).click()
    expect(doors.nth(0)).to_have_class("unit")
    doors.nth(1).focus()
    page.keyboard.press("Enter")
    doors.nth(3).click()
    expect(page.locator("#hint")).to_have_text("2곳 두드림")
    page.click("#open")
    expect(page.locator(".count")).to_contain_text("문은 여섯")
    expect(page.locator(".say")).to_contain_text("맞습니다")
    expect(page.locator("#open")).to_be_hidden()
    expect(page.locator("#after")).to_be_visible()
    assert page.locator(".house .unit").count() == count, "문이 모두 집으로 옮겨 갔는지"
    said = page.locator("#say").inner_text()
    other = page.locator(".keep [aria-pressed=false]").first
    name = other.inner_text()
    other.click()
    page.click("#copy-list")
    assert name in clip(page), "고른 이름이 복사됐는지"
    page.click("#copy-say")
    assert clip(page) == said, "다시 물을 말이 복사됐는지"
    link = page.locator("[data-place]").first.get_attribute("href")
    assert urllib.parse.quote("다시 추천해 줘") in link, "바로 묻기 주소에 문장이 담겼는지"
    page.click("#save-list")
    go(page, "/")
    expect(page.locator("#my-list")).to_be_visible()
    expect(page.locator("#my-list")).to_contain_text(name)


def watch(page):
    """골목 지켜보기: 눌러 두면 첫 화면에 나온다"""
    go(page, "/q/ecommerce-shopping-best-general/")
    page.click("#open")
    expect(page.locator(".count")).to_contain_text("빈집 하나")
    expect(page.locator(".house .unit.shut")).to_have_count(1)
    page.click("#watch")
    expect(page.locator("#watch")).to_have_attribute("aria-pressed", "true")
    go(page, "/")
    expect(page.locator("#my-watch")).to_contain_text("새로 측정한 주가 아직 없습니다")
    # 지난주에 담아 둔 것처럼 바꾸면 달라진 이름이 나온다
    page.evaluate(
        """() => { const w = JSON.parse(localStorage.watch); w[0].week = '2026-12-20'; w[0].top[0] = '옛가게';
        localStorage.watch = JSON.stringify(w); }"""
    )
    go(page, "/")
    expect(page.locator("#my-watch")).to_contain_text("빠진 이름 옛가게")
    page.route("**/d/now.json", lambda r: r.abort())
    go(page, "/")
    expect(page.locator("#my-watch")).to_contain_text("불러오지 못했습니다")
    page.unroute("**/d/now.json")
    page.click("#again")
    expect(page.locator("#my-watch")).to_contain_text("빠진 이름 옛가게")


def paste(page):
    """첫 화면에서 붙여 넣은 글이 세어 보기로 넘어가 결과까지 간다"""
    go(page, "/")
    page.evaluate("localStorage.clear()")
    page.fill("#answer", ANSWER)
    page.click("#bring")
    page.wait_for_url("**/check/")
    expect(page.locator("#status")).to_contain_text("이름 4개를 찾았습니다")
    expect(page.locator("#status")).to_contain_text("야놀자는 2025년 4월 NOL로 이름을 바꿨습니다")
    assert "?" not in page.url, "글이 주소에 실리지 않는지"
    page.click("#go")
    expect(page.locator(".count")).to_contain_text("집은 셋", timeout=9000)
    expect(page.locator("#say")).to_contain_text("부킹닷컴은 아고다와 같은 부킹홀딩스 것이라 뺐어")


def hand(page):
    """이름을 직접 넣고 빼기. 모르는 이름, 태그가 섞인 이름, 자료를 못 받은 때"""
    go(page, "/check/")
    page.evaluate("localStorage.clear()")
    page.route("**/d/names.json", lambda r: r.abort())
    go(page, "/check/")
    page.click("#paste button.btn >> nth=0")
    expect(page.locator("#status")).to_contain_text("불러오지 못했습니다")
    page.unroute("**/d/names.json")
    page.click("#retry")
    expect(page.locator("#status")).to_contain_text("먼저 글을 붙여 넣어 주세요")
    expect(page.locator("#go")).to_be_disabled()
    page.fill("#name", "jbl")
    page.locator("#like button").first.click()
    expect(page.locator("#need")).to_have_text("한 곳 더 넣으면 셀 수 있습니다")
    for name in ("없는상표", "<b>마란츠", "마란츠"):
        page.fill("#name", name)
        page.keyboard.press("Enter")
    page.click("#go")
    expect(page.locator("#result")).to_contain_text("회사를 확인하지 못한 이름", timeout=9000)
    assert page.locator("#result b >> text=마란츠").count() == 0, "태그가 글자로만 나오는지"
    page.locator("#picked button").first.click()
    page.click("#sample")
    expect(page.locator("#status")).to_contain_text("이름 5개를 찾았습니다")
    expect(page.locator("#status")).to_contain_text("인터파크쇼핑은 2025년 12월 운영사가 파산 선고를 받았습니다")
    expect(page.locator("#from")).to_contain_text("GenRank.com")
    page.click("#go")
    expect(page.locator("#result")).to_contain_text("옥션은 G마켓과", timeout=9000)
    expect(page.locator("#say")).to_contain_text("인터파크쇼핑")


def around(page):
    """골목 거르기, 옛 이름의 복사 단추, 모든 쪽의 넘침과 단추 크기"""
    go(page, "/alleys/")
    page.fill("#filter", "선크림")
    assert 0 < page.locator(".signs li:visible").count() < 9, "낱말로 거르기"
    page.fill("#filter", "없는물건")
    expect(page.locator("#none")).to_be_visible()
    go(page, "/gone/발란/")
    page.click("[data-copy]")
    assert "발란은 2026년 2월에 파산 선고를 받았으니" in clip(page), "옛 이름 문장 복사"
    page.click("#sound")
    expect(page.locator("#sound")).to_have_text("소리 켜기")
    for path in PAGES:
        go(page, path)
        over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        assert over <= 0, f"{path} 가로로 {over} 넘침"
        small = page.evaluate(SMALL)
        assert not small, f"{path} 작은 단추 {small[:3]}"


def run(job):
    width, scheme, step = job
    phone = width < 600
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(
            viewport={"width": width, "height": 780},
            color_scheme=scheme,
            reduced_motion="reduce",
            is_mobile=phone,
            has_touch=phone,
        )
        context.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
        page = context.new_page()
        page.set_default_timeout(9000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        try:
            step(page)
        except Exception as error:  # 어느 단계에서 틀렸는지 적고 나머지는 이어서 본다
            errors.append(str(error)[:400])
        browser.close()
    return width, scheme, step.__name__, "통과" if not errors else errors


SCREENS = [(360, "light"), (360, "dark"), (1280, "light"), (1280, "dark")]
JOBS = [(*s, step) for s in SCREENS for step in (alley, watch, paste, hand, around)]
with ThreadPoolExecutor(5) as pool:
    results = list(pool.map(run, JOBS))
for r in results:
    print(*r)
sys.exit(any(r[3] != "통과" for r in results))
