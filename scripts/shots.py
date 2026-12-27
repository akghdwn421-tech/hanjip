# shots.py 폭 이름=경로[!] ... : 여러 쪽을 한꺼번에 찍어 tests/tmp/p_이름.png 로 둔다.
# 경로 끝에 ! 를 붙이면 문을 연 뒤에 찍는다. 가로 넘침과 오류도 알린다
import sys
import urllib.parse
from concurrent.futures import ThreadPoolExecutor

from playwright.sync_api import sync_playwright

from serve import BASE

WIDTH = int(sys.argv[1])
JOBS = [a.split("=", 1) for a in sys.argv[2:]]
PHONE = WIDTH < 600


def run(jobs):
    out = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(
            viewport={"width": WIDTH, "height": 800}, is_mobile=PHONE, has_touch=PHONE, reduced_motion="reduce"
        )
        for name, path in jobs:
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("response", lambda r: r.status >= 400 and errors.append(f"{r.status} {r.url}"))
            opened = path.endswith("!")
            page.goto(BASE + urllib.parse.quote(path.rstrip("!"), safe="/?=&%"))
            page.wait_for_timeout(400)
            if opened:
                page.click("#open")
                page.wait_for_timeout(900)
            page.screenshot(path=f"tests/tmp/p_{name}.png", full_page=True)
            over = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            out.append((name, page.title(), "넘침", over, errors))
            page.close()
        browser.close()
    return out


with ThreadPoolExecutor(4) as pool:
    for part in pool.map(run, [j for j in (JOBS[i::4] for i in range(4)) if j]):
        for line in part:
            print(*line)
