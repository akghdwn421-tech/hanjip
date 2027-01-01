# flow.py : 사람이 하듯 눌러 보는 검사. 휴대폰과 PC, 밝은 기기와 어두운 기기 네 조합에서 모두 통과해야 한다
import json
import re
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
PAGES = ["/", "/today/", "/walk/", "/walk/trip/", "/walk/kid/", "/day/", "/day/cj/", "/alleys/", "/gone/", "/gone/발란/", "/check/", "/moves/", "/about/", "/h/lvmh/", "/b/jbl/"]
PAGES += ["/versus/", "/c/products-beauty/", "/q/ecommerce-shopping-best-general/", "/404.html"]
SMALL = """[...document.querySelectorAll('a.btn,button.btn,.chip,.top a,.signs li > a')]
  .filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent)"""
# 휴대폰이 60Hz 로 보내는 움직임을 흉내 낸다. knocks 는 두드리는 때(ms)
MOTION = """(knocks) => { const start = performance.now();
  const timer = setInterval(() => { const t = performance.now() - start;
    const v = knocks.reduce((s, k) => s + (t < k ? 0 : 9 * Math.exp((k - t) / 16) * Math.cos((t - k) / 3.5)), 0);
    const wave = 0.1 * Math.sin(t / 17);
    dispatchEvent(new DeviceMotionEvent('devicemotion', { interval: 16,
      accelerationIncludingGravity: { x: wave, y: 4 + wave + v * 0.2, z: 8.5 + wave + v } }));
    if (t > 60000) clearInterval(timer); }, 16); }"""

# 손에 든 폰의 자세. window.pose 를 바꾸면 그 자세로 천천히 움직인다
POSE = """() => { let now = window.pose = [0, 4, 8.5];
  setInterval(() => { now = now.map((v, i) => v + (window.pose[i] - v) * 0.12);
    const wave = 0.1 * Math.sin(performance.now() / 17);
    dispatchEvent(new DeviceMotionEvent('devicemotion', { interval: 16,
      accelerationIncludingGravity: { x: now[0] + wave, y: now[1] + wave, z: now[2] + wave } })); }, 16); }"""


def go(page, path):
    page.goto(BASE + urllib.parse.quote(path, safe="/?=&%"))


def clip(page):
    return page.evaluate("navigator.clipboard.readText()")


def alley(page):
    """골목: 두드리면 주인이 대답하고, 다 열면 모이고, 남길 이름을 바꿔 목록에 담는다"""
    go(page, "/q/travel-booking-best-general/")
    assert page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(255, 255, 255)", "흰 화면"
    told = page.locator("#told")
    doors = page.locator(".scene .unit")
    count = doors.count()
    lit = page.locator(".unit.lit")
    expect(lit).to_have_attribute("data-name", "아고다")
    page.click("#knock")  # 움직임 값이 오지 않는 휴대폰에서는 단추로 두드린다
    expect(told).to_have_text("아고다는 부킹홀딩스 집입니다.")
    expect(page.locator("#knock")).to_have_text("문 두드리기")
    expect(page.locator(".talk b")).to_have_text("부킹홀딩스입니다")
    lit.click()
    expect(told).to_have_text("아고다, 부킹닷컴은 한집입니다. 주인은 부킹홀딩스입니다.")
    mats = page.locator(".mat", has_text="부킹홀딩스")
    expect(mats).to_have_count(2)
    colors = mats.evaluate_all("(list) => list.map((e) => getComputedStyle(e).backgroundColor)")
    assert colors[0] == colors[1], "한집은 신발 털개 색이 같다"
    page.locator("[data-name=여기어때]").focus()
    page.keyboard.press("Enter")
    expect(told).to_have_text("여기어때는 같은 회사로 확인된 이름이 없습니다.")
    page.click("#open")
    expect(page.locator(".count")).to_contain_text("집은 다섯")
    expect(page.locator(".say")).to_have_text("아고다, 부킹닷컴은 부킹홀딩스 집입니다.")
    expect(page.locator("#open")).to_be_hidden()
    expect(page.locator("#after")).to_be_visible()
    expect(page.locator(".house .unit:visible")).to_have_count(count)  # 문이 모두 집으로 옮겨 가 보이는지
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


def knock(page):
    """휴대폰 뒷면 두드리기로 문을 끝까지 연다. PC 는 단추로만 연다"""
    go(page, "/q/vehicles-accessories-best-general-2/")
    if page.locator("#knock").inner_text() == "폰 두드려 열기":
        page.evaluate(MOTION, [700, 900, 2600, 4200, 4440])
        page.click("#knock")
        expect(page.locator("#told")).to_contain_text("듣고 있습니다")
        expect(page.locator("#told")).to_have_text("브이쿨은 이스트만 집입니다.")  # 똑똑
        page.wait_for_timeout(1500)
        expect(page.locator(".unit.open")).to_have_count(1)  # 똑 한 번으로는 열리지 않는다
        expect(page.locator("#told")).to_have_text("브이쿨, 후퍼옵틱은 한집입니다. 주인은 이스트만입니다.")
    while page.locator(".unit.lit").count():
        page.click("#knock")
    expect(page.locator(".count")).to_contain_text("집은 넷")
    expect(page.locator(".house .unit.open")).to_have_count(6)


def right(page):
    """지금 골목에서 한집인 문을 전부 고른다"""
    expect(page.locator(".scene[aria-busy]")).to_have_count(0)
    slug = page.locator(".road").get_attribute("href").strip("/").split("/")[-1]
    names = page.evaluate(
        """async (slug) => { const { group } = await import('/j/core.mjs');
        const doc = new DOMParser().parseFromString(await (await fetch(`/q/${slug}/`)).text(), 'text/html');
        const data = JSON.parse(doc.querySelector('#d').textContent);
        return group(data.top, data.owners).filter((h) => h.names.length > 1).flatMap((h) => h.names); }""",
        slug,
    )
    for name in names:
        page.locator(f'.unit[data-name="{name}"]').click()
    expect(page.locator("#told")).to_have_text(f"{len(names)}곳을 골랐습니다.")
    page.click("#open")
    return slug


def today(page):
    """오늘의 골목: 날이 바뀌면 골목도 바뀌고, 이어 맞힌 날을 센다"""
    page.clock.set_fixed_time("2027-02-01T12:00:00+09:00")
    go(page, "/today/")
    expect(page.locator("#day")).to_have_text("2월 1일")
    first = right(page)
    expect(page.locator(".say")).to_have_text("고른 문이 전부 맞았습니다.")
    expect(page.locator("#streak")).to_contain_text("1일째")
    page.clock.set_fixed_time("2027-02-02T12:00:00+09:00")
    go(page, "/today/")
    expect(page.locator("#day")).to_have_text("2월 2일")
    assert right(page) != first, "골목이 바뀌었는지"
    expect(page.locator("#streak")).to_contain_text("2일째")
    page.clock.set_fixed_time("2027-02-03T12:00:00+09:00")
    page.route("**/d/now.json", lambda r: r.abort())
    go(page, "/today/")
    expect(page.locator("#told")).to_contain_text("불러오지 못했습니다")
    page.unroute("**/d/now.json")
    page.click("#again")
    expect(page.locator("#day")).to_have_text("2월 3일")
    expect(page.locator(".scene[aria-busy]")).to_have_count(0)
    expect(page.locator("#told")).to_contain_text("같은 회사 같은 문")
    page.click("#open")
    expect(page.locator("#streak")).to_contain_text("다 맞히지 못했습니다")


def day(page):
    """하루: 한 번 두드리면 한 칸, 누르면 밤까지 이어서 간다. 도중에 멈출 수 있다"""
    go(page, "/")
    page.click('a[href="/day/"].btn')
    page.wait_for_url("**/day/")
    count = page.locator(".hours > li").count()
    assert count > 5, "하루가 채워졌는지"
    expect(page.locator("#after")).to_be_hidden()
    page.click("#knock")  # 움직임 값이 오지 않는 휴대폰에서는 단추로 두드린다
    expect(page.locator("#tally")).to_have_text("문 1 집 1")
    page.click("#open")
    expect(page.locator("#open")).to_have_text("멈추기")
    expect(page.locator("#tally")).to_have_text("문 2 집 1")
    page.click("#open")
    expect(page.locator("#open")).to_have_text("이어서 보내기")
    page.wait_for_timeout(900)
    expect(page.locator(".hours .unit.open")).to_have_count(2)
    page.click("#open")
    expect(page.locator("#after")).to_be_visible(timeout=20000)
    expect(page.locator(".hours .unit.open")).to_have_count(count)
    expect(page.locator("#after .count")).to_contain_text("집은 하나")
    expect(page.locator("#after .house .unit")).to_have_count(count)
    owners = set(page.locator(".hours .mat").all_inner_texts())
    assert len(owners) == 1, f"전부 한집인지 {owners}"


FAST = "{ const real = setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms / 12, ...a); }"


def walk(page):
    """첫 화면의 놀이: 처음 만난 주인이면 다음 시간으로, 또 만나면 끝. 결과를 보내면 같은 길을 걷는다"""
    page.add_init_script(FAST)
    page.add_init_script("""window.said = []; new MutationObserver(() => { const p = document.querySelector('.phonedoor p');
      if (p?.textContent) said.push(p.textContent); }).observe(document, { childList: true, subtree: true });""")
    go(page, "/")
    expect(page.locator(".walk .crowd i")).to_have_count(6)  # AI 여섯이 저마다 먼저 적은 문 앞에 서 있다
    data = page.evaluate("JSON.parse(document.querySelector('#d').textContent)")
    homes, hours = data["homes"], len(data["hours"])
    nth = page.locator(".way .past")
    names = page.locator(".walk .unit .plate")

    def play(lose):
        """만난 적 없는 주인만 골라 걷는다. lose 가 참이면 이름이 다른 한집이 나오는 대로 두드린다"""
        met = {}
        for step in range(hours):
            expect(nth).to_have_count(step)
            here = names.all_inner_texts()
            assert len(set(here)) == 6, f"문 여섯 {here}"
            old = [n for n in here if homes[n] in met and met[homes[n]] != n]
            n = old[0] if lose and old else next(n for n in here if homes[n] not in met)
            page.locator(f'.walk .unit[data-name="{n}"]').click()
            expect(page.locator(".walk .unit.open .mat").first).not_to_be_empty()
            if homes[n] in met:
                return met[homes[n]], n
            met[homes[n]] = n
        return None

    first, again = play(True)
    expect(page.locator("#result .count")).to_contain_text("에 끝났습니다")
    said = page.evaluate("said")  # 첫 문과 마지막 문은 화면을 채우며 열린다
    assert len(set(said)) == 2 and said[0].startswith("네,"), said
    assert said[-1].startswith("또 오셨네요,") and first in said[-1], said
    expect(page.locator("#result .say")).to_contain_text(first)
    expect(page.locator("#result .house .unit")).to_have_count(2)
    expect(page.locator("#result .house")).to_contain_text(again)
    expect(page.locator("#met .again")).to_have_count(1)
    expect(page.locator(".walk .unit.open")).to_have_count(6)
    expect(page.locator("#result .race li")).to_have_count(7)  # 나와 AI 여섯을 멀리 간 차례로
    page.click("[data-take=ask]")
    assert "것은 빼 줘" in clip(page), "다시 물을 말이 복사됐는지"
    page.click("#send")
    sent = clip(page).split("\n")
    link = sent[-1]
    assert "/?r=" in link and "&d=" in link, link
    assert first in sent[0] and again in sent[0] and "입니다" in sent[0], sent  # 같은 회사였던 두 이름이 첫 줄에 온다
    with page.expect_download() as got:
        page.get_by_role("button", name="그림 저장").click()  # 결과를 그림 한 장으로
    with open(got.value.path(), "rb") as f:
        png = f.read()
    assert png[1:4] == b"PNG" and png[16:24] == b"\0\0\x04\x38\0\0\x05\x46" and len(png) > 50000, len(png)  # 1080 x 1350
    page.evaluate("""() => { navigator.canShare = () => true;
      navigator.share = async ({ files: [f] }) => { window.sent = f.type + ' ' + f.name; }; }""")
    page.click("#retry")
    play(True)
    page.get_by_role("button", name="그림 보내기").click()  # 공유 창이 파일을 받는 휴대폰
    assert page.evaluate("window.sent").startswith("image/png 알고보니한집_"), page.evaluate("window.sent")
    page.evaluate("""() => { navigator.canShare = navigator.share = undefined;
      Object.defineProperty(navigator, 'userAgent', { get: () => 'Android KAKAOTALK 25.9.1' }); }""")
    page.click("#retry")
    play(True)
    page.get_by_role("button", name="그림 보기").click()  # 내려받지 못하는 카톡 안 브라우저
    expect(page.locator("#card img")).to_have_js_property("naturalWidth", 1080)
    expect(page.locator("#card")).to_contain_text("그림을 길게 누르면 저장할 수 있습니다.")
    page.click("#retry")
    expect(page.locator("#result")).to_be_hidden()
    expect(page.locator(".sky .t")).to_contain_text("오전 7시")
    assert play(False) is None
    expect(page.locator("#result .count")).to_contain_text("밤 11시까지 왔습니다")
    page.goto(link)
    expect(page.locator("#from")).to_contain_text("친구가 고른 문마다 친구가 서 있습니다.")
    pal = page.locator('#folk [data-who="6"]')
    expect(pal).to_contain_text("친구")
    expect(page.locator('.walk .crowd [data-ai="6"]')).to_have_count(1)  # 친구가 고른 문 앞에 친구가 서 있다
    assert play(False) is None
    expect(pal).to_have_class("out")  # 친구는 끝난 시간에 멈추고 나는 밤까지 간다
    expect(page.locator("#result .lead").first).to_contain_text("친구보다 멀리 갔습니다.")
    expect(page.locator("#result .race li")).to_have_count(8)
    page.click("#retry")
    expect(page.locator('.walk .crowd [data-ai="6"]')).to_have_count(1)  # 다시 걸어도 친구가 함께 걷는다
    page.click("#follow")  # AI 여섯만 보낸다
    expect(pal).to_have_count(0)
    expect(page.locator("#result .race li")).to_have_count(6, timeout=20000)
    page.click("#result summary")
    expect(page.locator("#result details .rows li")).to_have_count(hours)  # 같은 회사 없이 밤까지 가는 길
    page.click("#other")
    expect(page.locator(".sky .t")).to_contain_text("오전 7시")


def spy(page):
    """엿듣기: 문에 귀를 대면 아까 만난 주인은 또 왔냐고 하고, 처음 만나는 주인은 누구냐고 한다. 시간은 가지 않고 한 길에 세 번이다"""
    page.add_init_script(FAST)
    go(page, "/")
    homes = page.evaluate("JSON.parse(document.querySelector('#d').textContent)")["homes"]
    ear, told, past = page.locator("#spy"), page.locator("#told"), page.locator(".way .past")
    met, left, seen = {}, 3, False
    unit = lambda name: page.locator(f'.walk .unit[data-name="{name}"]')

    def listen(name):
        nonlocal left
        ear.click()
        expect(ear).to_have_text("그만두기")
        expect(told).to_have_text("귀를 댈 문을 고르세요.")
        unit(name).click()
        left -= 1
        expect(told).to_contain_text(f"{name} 안에서")
        expect(page.locator(".walk .me")).to_have_count(0)  # 다 들으면 문에서 물러난다
        expect(page.locator(".walk .unit.open")).to_have_count(0)
        if left:
            expect(ear).to_have_text(f"엿듣기 {left}번 남음")
        else:
            expect(ear).to_be_hidden()

    expect(ear).to_be_hidden()  # 만난 주인이 없는 첫 시간에는 엿들을 것이 없다
    for step in range(18):
        expect(past).to_have_count(step)
        here = page.locator(".walk .unit .plate").all_inner_texts()
        old = [n for n in here if homes[n] in met and met[homes[n]] != n]
        new = next(n for n in here if homes[n] not in met)
        if step:
            expect(ear).to_be_enabled()
        if step == 1:
            ear.click()
            ear.click()  # 그만두면 쓴 것으로 치지 않는다
            expect(ear).to_have_text("엿듣기 3번 남음")
            expect(told).to_contain_text("미심쩍은 문은 엿듣기를 누르고")
            listen(new)
            expect(page.locator(".walk .talk")).to_have_text("누구세요?")
            expect(told).to_contain_text("처음 만나는 주인입니다.")
            expect(unit(new).locator(".mat")).to_have_text("처음")
        if old and left and not seen:
            listen(old[0])
            expect(page.locator(".walk .talk")).to_have_text("또 오셨어요?")
            expect(told).to_contain_text(met[homes[old[0]]])  # 아까 두드린 문의 이름
            expect(page.locator("#met .heard")).to_have_count(0)
            seen = True
            listen(new)
            break
        unit(new).click()
        met[homes[new]] = new
    assert seen and not left, f"엿들을 한집이 없었다 {met}"
    unit(new).click()  # 다 들은 뒤에도 그대로 걷는다
    expect(unit(new).locator(".mat")).not_to_have_text("처음")
    expect(past).to_have_count(step + 1)
    expect(ear).to_be_hidden()
    page.click("#follow")  # AI 여섯만 보내는 동안에는 나오지 않는다
    expect(ear).to_be_hidden()


def door(page):
    """첫 화면의 문을 폰 뒤를 두드려 연다. 안드로이드는 바로, 아이폰은 단추를 누른 뒤에 듣는다. 못 듣는 기기에는 두드리라고 적지 않는다"""
    told, lead, ear = page.locator("#told"), page.locator("#head .lead"), page.locator("#ear")
    mine = page.locator(".walk .crowd .me")
    go(page, "/")
    expect(ear).to_be_hidden()
    expect(told).to_have_text("문을 누르면 그 이름의 주인 회사가 대답합니다.")
    expect(lead).to_have_text("문을 누르면 바로 시작합니다. 출근 전에 먼저 걸어 보세요.", use_inner_text=True, timeout=3000)
    if page.viewport_size["width"] > 600:
        return
    go(page, "/")
    expect(lead).to_have_text("문을 누르면 바로 시작합니다. 폰 뒤를 똑똑 두드려도 열립니다.", use_inner_text=True)
    page.evaluate(MOTION, [1700, 4200, 4420, 7600, 7830])
    expect(told).to_contain_text("'똑똑'이 붙은 문이 열립니다")
    expect(page.locator(".walk.ear .unit.now")).to_have_count(1)
    page.wait_for_timeout(1900)
    expect(page.locator(".walk .unit.open")).to_have_count(0)  # 똑 한 번으로는 열리지 않는다
    expect(page.locator(".phonedoor.open p")).to_have_text(re.compile("^네,.+입니다$"), timeout=9000)  # 똑똑: 폰이 문이 되어 열린다
    expect(page.locator(".phonedoor")).to_have_count(0)
    expect(page.locator(".way .past")).to_have_count(1)
    expect(mine).to_have_count(0)
    expect(page.locator("#met li")).to_have_count(1)
    expect(mine).to_have_count(1)  # 다음 시간의 문도 두드려 연다
    go(page, "/")
    page.evaluate(MOTION, [7000, 7220])
    expect(page.locator(".walk.ear .unit.now")).to_have_count(1)
    page.locator(".walk .unit").last.click()
    expect(page.locator(".way .past")).to_have_count(1)
    page.click("#spy")
    expect(told).to_contain_text("안에서 '", timeout=16000)  # 엿듣기를 눌러 두고 똑똑 하면 열지 않고 듣는다
    heard = told.inner_text().split(" 안에서")[0]
    expect(page.locator(".walk .unit.open")).to_have_count(0)
    expect(page.locator(".walk .unit.now")).to_have_attribute("data-name", heard)  # '똑똑'은 방금 들은 문에 다시 붙는다
    page.add_init_script("DeviceMotionEvent.requestPermission = async () => window.no ? 'denied' : 'granted'")
    go(page, "/")
    page.evaluate(MOTION, [1500, 1720])
    expect(ear).to_have_css("position", "fixed")
    expect(told).to_have_text("문을 누르면 그 이름의 주인 회사가 대답합니다.")
    page.wait_for_timeout(2500)
    expect(page.locator(".walk .unit.open")).to_have_count(0)  # 허락을 받기 전에는 듣지 않는다
    page.evaluate(MOTION, [1700, 1930])
    ear.click()
    expect(ear).to_be_hidden()
    expect(told).to_contain_text("'똑똑'이 붙은 문이 열립니다")
    expect(page.locator(".way .past")).to_have_count(1)
    go(page, "/")
    page.evaluate("window.no = true")
    page.locator(".walk .unit").nth(2).click()  # 단추를 두고 문을 바로 눌러도 된다
    expect(page.locator(".way .past")).to_have_count(1)
    expect(ear).to_have_css("position", "static")
    ear.click()
    expect(ear).to_be_hidden()
    expect(lead).to_have_text("문을 누르면 바로 시작합니다. 출근 전에 먼저 걸어 보세요.", use_inner_text=True)


def press(page):
    """엿들을 문을 고르면 그 문이 화면을 채운다. 폰을 귀에 대면 들리고, 떼면 들은 말이 보인다. 들지 않아도 조금 뒤에 들린다"""
    cover, line, told = page.locator(".phonedoor"), page.locator(".phonedoor p"), page.locator("#told")
    doors = page.locator(".walk .unit")
    go(page, "/")
    if page.viewport_size["width"] > 600:
        return
    page.evaluate(POSE)
    expect(page.locator(".walk.ear .unit.now")).to_have_count(1)
    doors.first.click()
    expect(page.locator("#spy")).to_be_enabled()
    page.click("#spy")
    doors.nth(4).click()
    expect(line).to_have_text("폰을 귀에 대 보세요")
    box = cover.bounding_box()
    page.wait_for_timeout(1500)
    expect(line).to_have_text("폰을 귀에 대 보세요")  # 보는 동안에는 기다린다
    box, view = cover.bounding_box(), page.viewport_size
    assert (box["width"], box["height"]) == (view["width"], view["height"]), f"화면을 채우지 않는다 {box}"
    page.evaluate("window.pose = [6, 7.6, 0.8]")  # 귀에 댄다
    expect(line).to_have_text("쉿", timeout=1600)
    page.mouse.click(180, 300)  # 뺨이 닿아도 눌리는 것이 없다
    page.wait_for_timeout(2500)
    expect(line).to_have_text("쉿")
    page.evaluate("window.pose = [0, 4, 8.5]")  # 다시 본다
    expect(line).to_have_text(re.compile("누구세요|또 오셨어요"), timeout=1600)
    expect(cover).to_have_count(0)
    expect(told).to_contain_text("안에서 '")
    expect(page.locator(".walk .unit.open")).to_have_count(0)
    expect(page.locator("#spy")).to_have_text("엿듣기 2번 남음")
    page.click("#spy")
    doors.nth(1).click()
    expect(line).to_have_text("폰을 귀에 대 보세요")
    expect(line).to_have_text("쉿", timeout=4500)  # 들지 않아도 들린다
    expect(cover).to_have_count(0)
    page.click("#spy")
    doors.nth(2).click()
    expect(line).to_have_text("폰을 귀에 대 보세요")
    cover.click()  # 누르면 바로 들린다
    expect(line).to_have_text("쉿", timeout=400)
    expect(cover).to_have_count(0)
    expect(page.locator("#spy")).to_be_hidden()


def week(page):
    """이번 주 길: 걸은 날에 불이 켜지고 이어 걸은 날을 센다. 지난 문을 누르면 그날 길을 걷는다. 동네에는 만난 집마다 불이 남는다"""
    page.add_init_script(FAST)
    note, lit, done = page.locator("#streak"), page.locator(".week .lit"), page.locator("#result")
    town, lights, known = page.locator("#town .lit"), page.locator("#lights"), page.locator("#known li")

    def open_day(day):
        page.clock.set_fixed_time(f"2027-02-{day:02}T12:00:00+09:00")
        go(page, "/")

    def play():
        """첫 문만 두드리며 끝날 때까지 간다"""
        for step in range(18):
            expect(page.locator(".way .past")).to_have_count(step)
            page.locator(".walk .unit").first.click()
            page.wait_for_function("(n) => document.querySelectorAll('.way .past').length > n || !document.querySelector('#result').hidden", arg=step)
            if done.is_visible():
                return

    open_day(1)
    expect(page.locator(".week li")).to_have_count(8)
    expect(note).to_have_text("내일 길까지 12시간 남았습니다.")
    expect(page.locator(".walk.hint")).to_have_count(1)
    expect(town).to_have_count(0)
    expect(lights).to_contain_text("날마다 바뀌는 길을 걸을수록 동네가 밝아집니다.")
    play()
    first = town.count()
    assert first == known.count() > 1, (first, known.count())
    expect(lights).to_contain_text(f"{first}곳에 불을 켜셨습니다.")
    expect(done).to_contain_text(f"처음 불을 켠 집은 {first}곳입니다.")
    expect(page.locator(".walk.hint")).to_have_count(0)
    expect(page.locator(".week .now.lit")).to_have_count(1)
    expect(done).to_contain_text("내일 0시에 새 길이 열립니다.")
    open_day(2)
    expect(lit).to_have_count(1)
    expect(note).to_contain_text("오늘 길을 걸으면 2일째입니다.")
    expect(town).to_have_count(first)  # 다음 날 와도 켜져 있다
    play()
    assert town.count() == known.count() > first, (first, town.count())
    expect(note).to_contain_text("2일째 이어 걷고 계십니다.")
    page.locator(".week a", has_text="31일").click()
    expect(page.locator("#from")).to_contain_text("1월 31일 길입니다. 그날은")
    play()
    expect(lit).to_have_count(3)
    expect(note).to_contain_text("2일째")  # 지난 길을 걸어도 이어 걸은 날은 늘지 않는다
    page.click("#from a")
    expect(page.locator("#from")).to_be_hidden()
    open_day(4)
    expect(note).to_have_text("내일 길까지 12시간 남았습니다.")  # 하루를 거르면 다시 처음부터


def watch(page):
    """골목 지켜보기: 눌러 두면 첫 화면에 나온다"""
    go(page, "/q/ecommerce-shopping-best-general/")
    page.click("#open")
    expect(page.locator(".count")).to_contain_text("빈집 하나")
    expect(page.locator(".house .unit:visible")).to_have_count(6)  # 하나도 두드리지 않고 모두 연 때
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
    page.route("**/d/names.json", lambda r: (page.wait_for_timeout(3600), r.abort()))
    page.click("#retry")
    expect(page.locator("#status")).to_contain_text("느리게 오고 있습니다")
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


def names(page):
    """말풍선: 회사 이름이 아무리 길어도 낱말 가운데서 줄이 끊기지 않는다"""
    owners = json.load(open("data/owners.json", encoding="utf-8"))
    go(page, "/")
    broken = page.evaluate(
        """async (names) => { const { talk } = await import('/j/porch.mjs');
        const scene = document.querySelector('.scene'), unit = scene.querySelector('.unit');
        return names.filter((name) => { talk(scene, unit, '네,', name, '입니다');
          const text = scene.querySelector('.talk b').firstChild;
          let at = 0;
          return name.split(' ').some((word) => { const range = document.createRange();
            range.setStart(text, at); range.setEnd(text, at + word.length); at += word.length + 1;
            return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1; }); }); }""",
        [o["name"] for o in owners],
    )
    assert not broken, f"가운데서 끊긴 이름 {broken}"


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
    page.click("[data-sound]")
    expect(page.locator("[data-sound]")).to_have_text("소리 켜기")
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
JOBS = [(*s, step) for s in SCREENS for step in (alley, knock, door, spy, press, today, day, walk, week, watch, paste, hand, names, around)]
if len(sys.argv) > 1:  # 이름을 주면 그 단계만 본다
    JOBS = [job for job in JOBS if job[2].__name__ in sys.argv[1:]]
with ThreadPoolExecutor(5) as pool:
    results = list(pool.map(run, JOBS))
for r in results:
    print(*r)
sys.exit(any(r[3] != "통과" for r in results))
