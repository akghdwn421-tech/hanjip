# font.py : 도현 글꼴에서 쓰는 글자만 골라 woff2 로 줄인다. 자료(data)나 문구(src)가 바뀌면 다시 돌린다
import glob
import os
import subprocess
import sys

used = {chr(c) for c in range(32, 127)} | set("×°“”…")
sources = glob.glob("src/*.mjs") + glob.glob("src/pages/*.mjs")
for path in sources + [f"data/{n}.json" for n in ("site", "owners", "gone", "moves")]:
    with open(path, encoding="utf-8") as f:
        used |= set(f.read())
# 세어 보기에는 아무 이름이나 들어올 수 있어 자주 쓰는 한글 2350자를 함께 넣는다
used |= set("".join(bytes([a, b]).decode("euc-kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)))

os.makedirs("static/f", exist_ok=True)
os.makedirs("tests/tmp", exist_ok=True)
used.discard(",")  # 도현의 쉼표는 마침표처럼 보인다. 3,800 이 3.800 으로 읽히지 않게 본문 글꼴의 쉼표를 쓴다
with open("tests/tmp/glyph.txt", "w", encoding="utf-8") as f:
    f.write("".join(sorted(c for c in used if c.isprintable())))
target = "static/f/dohyeon.woff2"
command = [sys.executable, "-m", "fontTools.subset", "src/DoHyeon-Regular.ttf", "--text-file=tests/tmp/glyph.txt"]
subprocess.run([*command, "--flavor=woff2", f"--output-file={target}", "--layout-features=*"], check=True)
print(os.path.getsize(target) // 1024, "KB")
