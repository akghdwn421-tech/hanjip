# widths.py : 폭 여섯에서 쪽마다 가로 넘침, 문 크기, 가장 낮은 단추, 가장 작은 글자를 잰다. README 의 표가 이 결과다
import sys
import urllib.parse
from concurrent.futures import ThreadPoolExecutor

from playwright.sync_api import sync_playwright

from serve import BASE

WIDTHS = [320, 360, 390, 412, 768, 1280]
PAGES = ["/", "/walk/", "/walk/trip/", "/today/", "/day/", "/check/", "/alleys/", "/gone/발란/", "/h/lvmh/", "/b/jbl/", "/about/"]
PAGES += ["/versus/", "/q/ecommerce-shopping-best-general/", "/c/products-beauty/"]
MEASURE = """() => {
  const seen = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
  const press = [...document.querySelectorAll('.btn,.chip,.logo,.top nav a,.signs li > a,input,textarea')].filter(seen);
  const text = [...document.querySelectorAll('main p,main li,main td,main th,main small,main span,footer p')]
    .filter((e) => seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.unit,.talk'));
  const doors = [...document.querySelectorAll('.street .unit')];
  const top = doors[0]?.getBoundingClientRect();
  return {
    over: document.documentElement.scrollWidth - innerWidth,
    press: Math.min(...press.map((e) => e.getBoundingClientRect().height)),
    text: Math.min(...text.map((e) => parseFloat(getComputedStyle(e).fontSize))),
    row: top ? doors.filter((d) => Math.abs(d.getBoundingClientRect().top - top.top) < 2).length : 0,
    door: top ? Math.round(top.width) : 0,
  };
}"""


def run(width):
    phone = width < 600
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport={"width": width, "height": 780}, is_mobile=phone, has_touch=phone)
        page = context.new_page()
        got = {}
        for path in PAGES:
            page.goto(BASE + urllib.parse.quote(path))
            got[path] = page.evaluate(MEASURE)
        browser.close()
    home = got["/"]
    worst = {k: f(g[k] for g in got.values()) for k, f in (("over", max), ("press", min), ("text", min))}
    return width, home["row"], home["door"], worst["over"], worst["press"], worst["text"]


print("| 화면 폭 | 한 줄에 놓는 문 | 문 너비 | 가로 넘침 | 가장 낮은 단추 | 가장 작은 글자 |")
print("|---|---|---|---|---|---|")
bad = False
with ThreadPoolExecutor(4) as pool:
    for width, row, door, over, press, text in pool.map(run, WIDTHS):
        print(f"| {width}px | {row}개 | {door}px | {over}px | {press:g}px | {text:g}px |")
        bad = bad or over > 0 or press < 44 or text < 12
sys.exit(bad)
