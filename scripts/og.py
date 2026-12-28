# og.py : 공유 그림(1200x630)을 그린다. 내용이 그대로인 그림은 다시 그리지 않는다.
# build.mjs 가 tests/tmp/og.json 에 적어 둔 문 그림을 브라우저로 열어 찍는다
import hashlib
import io
import json
import os
import shutil
from concurrent.futures import ThreadPoolExecutor

from PIL import Image
from playwright.sync_api import sync_playwright

INDEX = "static/og/index.json"
FONT = os.path.abspath("src/DoHyeon-Regular.ttf").replace("\\", "/")
FRAME = """
@font-face{font-family:DoHyeon;src:url("file:///%s")}
*{box-sizing:border-box}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:#ded4c4}
.scene{width:1200px;height:630px;--g:26px!important}
.scene .street{position:absolute;left:50%%;bottom:26px;transform:translateX(-50%%);padding:0;flex-wrap:nowrap}
.unit{flex:none}
h1{position:absolute;z-index:9;left:0;right:0;top:44px;margin:0;text-align:center;font:400 84px/1.1 DoHyeon;color:#2b2420;letter-spacing:-.01em}
.logo{position:absolute;z-index:9;left:50%%;top:156px;transform:translateX(-50%%);font:400 30px/1 DoHyeon;padding:9px 16px 10px;border:3px solid #2b2420;border-radius:4px;background:#fffdf7;color:#2b2420;white-space:nowrap}
.days{position:absolute;left:0;right:0;bottom:0;height:398px;display:flex}
.days>div{flex:1;position:relative;display:flex;align-items:flex-end;justify-content:center;background:var(--sky)}
.days>div::after{content:"";position:absolute;left:0;right:0;bottom:0;height:22px;background:#8b7e70}
.days>div>div{position:relative;z-index:1;margin-bottom:22px}
.days p{position:absolute;left:0;right:0;top:15px;margin:0;text-align:center;font:400 27px/1 DoHyeon}
.days .dark p{color:#fff}
.crowd{position:absolute;z-index:3;left:-20px;right:-20px;bottom:-14px;display:flex;justify-content:center}
.crowd i{flex:none;width:58px}
.crowd i+i{margin-left:-8px}
.crowd svg{display:block;width:100%%;overflow:visible}
.wardrobe{position:absolute;width:0;height:0}
""" % FONT
DRAW = """([card, door, size]) => {
  document.body.innerHTML = `<div class="scene${card.open ? ' gathered' : ''}" style="--u:${door}px">
    <h1 style="font-size:${size}px"></h1><span class="logo">알고 보니 한집</span>${card.h}</div>`;
  document.querySelector('h1').textContent = card.t;
  document.querySelectorAll('.leaf,.scene').forEach((e) => (e.style.transition = 'none'));
}"""


def read(path, empty=None):
    if empty is not None and not os.path.exists(path):
        return empty
    with open(path, encoding="utf-8") as f:
        return json.load(f) if path.endswith(".json") else f.read()


css = read("src/scene.css")
cards = read("tests/tmp/og.json")
done = read(INDEX, {})
mark = lambda card: hashlib.sha1((json.dumps(card, ensure_ascii=False) + css + FRAME).encode()).hexdigest()[:16]
target = lambda card: f"static/og/{card['f']}.png"
todo = [c for c in cards if done.get(c["f"]) != mark(c) or not os.path.exists(target(c))]
os.makedirs("static/og", exist_ok=True)
for entry in os.scandir("static/og"):  # 이제 쓰지 않는 그림은 지운다
    if entry.name.endswith(".png") and entry.name[:-4] not in {c["f"] for c in cards}:
        os.remove(entry.path)


def draw(job):
    number, part = job
    html = f"tests/tmp/og_{number}.html"
    with open(html, "w", encoding="utf-8") as f:
        f.write(f"<!doctype html><meta charset=utf-8><style>{css}{FRAME}</style><body></body>")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630})
        page.goto("file:///" + os.path.abspath(html).replace("\\", "/"))
        for card in part:
            doors = max(card["n"], 1)
            width = 138 if card.get("day") else min(210, (1200 - 90 - (doors - 1) * 26) // doors)
            length = len(card["t"])
            size = 84 if length <= 15 else 72 if length <= 20 else 58 if length <= 26 else 48
            page.evaluate(DRAW, [card, width, size])
            page.evaluate("document.fonts.ready")
            shot = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
            shot.quantize(200, method=Image.Quantize.MEDIANCUT, dither=0).save(target(card), optimize=True)
        browser.close()


if todo:
    workers = min(4, len(todo))
    with ThreadPoolExecutor(workers) as pool:
        list(pool.map(draw, enumerate(todo[i::workers] for i in range(workers))))
    with open(INDEX, "w", encoding="utf-8") as f:
        json.dump({c["f"]: mark(c) for c in cards}, f)
if os.path.isdir("dist"):
    shutil.copytree("static/og", "dist/og", dirs_exist_ok=True)
size = sum(e.stat().st_size for e in os.scandir("static/og"))
print("그린 그림", len(todo), "/ 전체", len(cards), "/", size // 1024, "KB")
