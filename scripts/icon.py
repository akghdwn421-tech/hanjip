# icon.py : 파비콘을 그린다. 지붕 하나에 색이 다른 문 두 짝
import io
import os

from PIL import Image
from playwright.sync_api import sync_playwright

ICON = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
<path d="M8 20h32v24H8z" fill="#ffd451"/><path d="M24 3L2 21v3h44v-3z" fill="#2b2420"/>
<path d="M12 28h10v16H12z" fill="#d8432f"/><path d="M26 28h10v16H26z" fill="#1d5fa8"/>
<path d="M4 44h40v3H4z" fill="#2b2420"/></svg>"""
APPLE = 180  # 아이폰 바탕 화면용. 바탕이 비면 검게 나와 흰색을 깐다

os.makedirs("static/i", exist_ok=True)
made = {}
with sync_playwright() as p:
    browser = p.chromium.launch()
    for n in (16, 32, 48, 96, 144, APPLE, 192, 512):
        page = browser.new_page(viewport={"width": n, "height": n})
        back = "#fff" if n == APPLE else "transparent"
        page.set_content(
            f"<style>*{{margin:0}}body{{background:{back}}}svg{{display:block;width:{n}px;height:{n}px}}</style>{ICON}"
        )
        made[n] = Image.open(io.BytesIO(page.screenshot(omit_background=n != APPLE)))
        page.close()
    browser.close()
for n in (48, 96, 144, APPLE, 192, 512):
    made[n].save(f"static/i/icon-{n}.png", optimize=True)
made[48].save("static/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=[made[16], made[32]])
print("아이콘", len(made))
