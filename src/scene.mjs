// 골목 장면. 두드린 문은 열리고 주인이 대답한다. 다 열면 같은 회사끼리 한 지붕 아래로 모인다
import { group, index, judge, pack, refill } from './core.mjs';
import { story, vacant, verdict } from './bits.mjs';
import { house } from './houses.mjs';
import { creak, knock } from './sound.mjs';
import { $, $$, calm, glide } from './ui.mjs';
import { say, voices, wake } from './voice.mjs';

const wait = (ms) => new Promise((done) => setTimeout(done, calm ? 0 : ms)); // 움직임을 기다린다
const read = (ms) => new Promise((done) => setTimeout(done, ms)); // 읽을 틈을 준다
const MATS = ['#a23d2a', '#24573f', '#213c68', '#6d4a7a', '#1f6b72', '#6b4a2c']; // 한집 신발 털개 색
const ALLDAY = ['네,', '여기도', '또', '이번에도', '계속', '아직도', '역시', '또', '여전히', '오늘은 종일']; // 같은 집 몇 번째 문인지
const FIST =
  '<svg viewBox="0 0 72 64"><path d="M44 30l26 18v16H34z" fill="#1d5fa8" stroke="#2b2420" stroke-width="3" stroke-linejoin="round"/><path d="M40 34l12 9-10 15-12-8z" fill="#fffdf7" stroke="#2b2420" stroke-width="3" stroke-linejoin="round"/><path d="M9 20q-3-8 5-10 2-6 9-5 5-4 10 0 7-1 9 6 7 5 5 15-1 12-10 15-6 4-13 1Q6 38 9 20z" fill="#f3c79b" stroke="#2b2420" stroke-width="3" stroke-linejoin="round"/><path d="M14 11q1 7-1 12M23 6q2 8 0 15M33 6q2 8 0 14" fill="none" stroke="#2b2420" stroke-width="2.4" stroke-linecap="round"/><path d="M12 25q9-5 20-3 6 2 3 7-4 5-14 3" fill="#f3c79b" stroke="#2b2420" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** 자리를 바꾼 뒤, 문이 옛 자리에서 새 자리로 걸어가게 한다 */
function walk(elements, change) {
  const before = elements.map((e) => e.getBoundingClientRect());
  change();
  if (calm) return;
  elements.forEach((e, i) => {
    const after = e.getBoundingClientRect();
    const x = before[i].left - after.left;
    const y = before[i].top - after.top;
    const scale = before[i].width / after.width;
    if (Math.abs(x) + Math.abs(y) < 1 && Math.abs(scale - 1) < 0.01) return;
    const start = { transform: `translate(${x}px,${y}px) scale(${scale})`, transformOrigin: '0 0', zIndex: 5 };
    e.animate([start, { transform: 'none', transformOrigin: '0 0', zIndex: 5 }], {
      duration: 950,
      easing: 'cubic-bezier(.45,.05,.2,1)',
      delay: i * 35,
      fill: 'backwards',
    });
  });
}

function shake(unit) {
  if (calm) return;
  const steps = ['none', 'translateX(-2px) rotate(-.5deg)', 'translateX(2px) rotate(.5deg)', 'none'];
  unit.animate(
    steps.map((transform) => ({ transform })),
    { duration: 140, iterations: 2 },
  );
}

/**
 * 장면에 동작을 붙인다.
 * shut: 없어진 이름 -> { paper, title, ask }, links: 다 연 뒤 문을 누르면 갈 주소
 * guess 가 참이면 대답 없이 골라 두기만 한다(오늘의 골목). hours 가 참이면 시간 차례로 열고 모으지 않는다(하루).
 * onKnock 은 두드린 때, onStep 은 문이 열린 때, onResult 는 다 모인 뒤에 부른다
 */
export function mount(scene, options) {
  const { owners, more = [], shut = {}, links = {}, guess = false, hours = false, onKnock, onStep, onResult } = options;
  const units = $$('.unit', scene);
  const names = units.map((u) => u.dataset.name);
  const idx = index(owners);
  const houses = group(names, owners, idx);
  const houseOf = (name) => houses.find((h) => h.names.includes(name));
  const unitOf = (name) => units[names.indexOf(name)];
  const voice = voices(houses);
  const picked = new Set(); // 골라 둔 문 (오늘의 골목)
  const heard = []; // 두드린 차례
  let opened = 0;
  let done = false;

  // ── 다음에 두드릴 문에 주먹을 옮겨 놓는다. 식구가 많은 집부터 ──
  const turn = houses.flatMap((h) => h.names);
  const fist = Object.assign(document.createElement('span'), {
    className: 'fist',
    ariaHidden: 'true',
    innerHTML: FIST,
  });
  function light() {
    const name = turn.find((n) => !heard.includes(n));
    units.forEach((u) => u.classList.toggle('lit', u.dataset.name === name));
    if (name) unitOf(name).append(fist);
    else fist.remove();
  }

  /** 문 안에서 나온 말풍선 */
  function talk(unit, small, big, tail = '') {
    $('.talk', scene)?.remove();
    units.forEach((u) => u.classList.toggle('talking', u === unit));
    const box = document.createElement('span');
    box.className = 'talk';
    box.ariaHidden = 'true'; // 같은 말을 장면 아래 글로도 적는다
    for (const [tag, text] of [
      ['small', small],
      ['b', big],
    ])
      if (text) box.append(Object.assign(document.createElement(tag), { textContent: text }));
    if (tail) box.lastChild.append(document.createElement('wbr'), tail);
    unit.append(box);
    clearTimeout(talk.timer);
    talk.timer = setTimeout(() => box.classList.add('gone'), 2600);
  }

  /** 신발 털개에 주인 이름을 적는다. 한집이면 색이 같다 */
  function lay(unit) {
    const h = houseOf(unit.dataset.name);
    const mat = $('.mat', unit);
    if (!mat) return;
    const name = vacant(h, shut) ? '빈집' : h.owner?.name || unit.dataset.name;
    mat.textContent = name;
    mat.style.setProperty('--w', [...name].length);
    unit.setAttribute('aria-label', `${unit.dataset.name}, ${name}`);
    if (h.names.length > 1) mat.style.setProperty('--mat', MATS[houses.indexOf(h) % MATS.length]);
    unit.classList.add('named');
  }

  /** 두드린 문 하나에 주인이 대답한다 */
  async function answer(unit) {
    const { name, kind } = unit.dataset;
    const h = houseOf(name);
    const first = !heard.includes(name);
    if (first) heard.push(name);
    onKnock?.();
    wake();
    knock(Number(kind));
    navigator.vibrate?.([25, 100, 25]);
    shake(unit);
    unit.classList.add('knocked');
    light();
    await wait(480);
    unit.classList.remove('knocked');
    if (shut[name]) {
      unit.classList.add('shut'); // 대답이 없고 종이가 붙어 있다
      talk(unit, '', '…');
    } else {
      if (first) creak(Number(kind));
      unit.classList.add('open');
      const who = h.owner?.name || name;
      const nth = heard.filter((n) => h.names.includes(n) && !shut[n]).indexOf(name);
      const word = hours && nth === names.length - 1 ? '끝까지' : (hours ? ALLDAY : ALLDAY.slice(0, 3))[nth] || '또';
      await wait(140);
      if (done) return;
      talk(unit, word, who, '입니다');
      say(`${word} ${who}입니다`, voice.get(h.id));
    }
    lay(unit);
    onStep?.({ name, house: h, heard: [...heard], shut });
    if (!first || ++opened < names.length) return;
    await read(2300);
    finish();
  }

  function tap(unit) {
    const { name } = unit.dataset;
    if (done) {
      if (links[name]) location.href = links[name];
    } else if (!guess) answer(unit);
    else {
      const on = !picked.has(name);
      if (on) picked.add(name);
      else picked.delete(name);
      unit.classList.toggle('knocked', on);
      unit.setAttribute('aria-pressed', on);
      if (on) {
        knock(Number(unit.dataset.kind));
        shake(unit);
      }
      onStep?.({ picked: [...picked] });
    }
  }
  units.forEach((unit) => unit.addEventListener('click', () => tap(unit)));
  if (!guess) light();

  /** 같은 회사 문을 한 지붕 아래로 옮긴다 */
  async function gather() {
    const street = $('.street', scene);
    const homes = $('.homes', scene);
    const row = pack(houses, matchMedia('(min-width:700px)').matches ? 6 : 3);
    homes.innerHTML = row
      .map((h, i) =>
        house({
          id: h.id,
          name: h.owner?.name,
          n: h.names.length,
          no: i,
          href: h.owner ? `/h/${h.owner.id}/` : '',
          empty: vacant(h, shut),
        }),
      )
      .join('');
    const rooms = $$('.house .body', homes);
    walk(units, () => {
      row.forEach((h, i) => h.names.forEach((n) => rooms[i].append(unitOf(n))));
      street.hidden = true;
      homes.hidden = false;
      scene.classList.add('gathered');
    });
    $$('.house', homes).forEach((h, i) => h.style.setProperty('--d', `${(calm ? 0 : 700) + i * 130}ms`));
    await wait(900 + houses.length * 130);
  }

  async function finish() {
    if (done) return;
    done = true;
    fist.remove();
    $('.talk', scene)?.remove();
    units.forEach((u) => {
      u.classList.remove('knocked', 'lit', 'talking', 'half');
      u.removeAttribute('aria-pressed');
    });
    if (hours) return onResult?.({ names, houses });
    await gather();
    onResult?.({
      names,
      houses,
      shut,
      judged: judge([...picked], houses),
      text: guess ? verdict(judge([...picked], houses), houses) : story(houses, shut),
      refill: refill(names, more, owners, { n: names.length, idx, shut: Object.keys(shut) }),
    });
  }

  /** 아직 닫힌 문을 차례로 모두 연다 */
  async function open() {
    if (done || open.busy) return;
    open.busy = true;
    const closed = units.filter((u) => !heard.includes(u.dataset.name));
    if (closed.length) {
      knock(Number(closed[0].dataset.kind), 1);
      creak();
    }
    for (const unit of closed) {
      opened++;
      heard.push(unit.dataset.name);
      unit.classList.remove('knocked');
      unit.classList.add(shut[unit.dataset.name] ? 'shut' : 'open'); // 없어진 집은 열리지 않고 종이가 붙는다
      lay(unit);
      await wait(130);
    }
    light();
    await wait(1200);
    finish();
  }

  /** 휴대폰을 한 번만 두드렸을 때: 들었다는 표시 */
  function half() {
    const unit = $('.unit.lit', scene);
    if (!unit || done) return;
    unit.classList.add('half');
    setTimeout(() => unit.classList.remove('half'), 460);
  }

  /** 주먹이 놓인 문을 두드린다. 단추와 휴대폰 두드림이 부른다 */
  function next() {
    const unit = $('.unit.lit', scene);
    if (!unit || done) return;
    if (hours) unit.scrollIntoView({ block: 'center', behavior: glide });
    answer(unit);
  }

  /** 하루: 남은 문을 시간 차례로 두드리며 내려간다. 도중에 stop 으로 멈춘다 */
  async function ride() {
    ride.on = true;
    while (ride.on && !done && $('.unit.lit', scene)) {
      $('.unit.lit', scene).scrollIntoView({ block: 'center', behavior: glide });
      await wait(420);
      if (!ride.on || done) break;
      await answer($('.unit.lit', scene));
      await read(calm ? 200 : 900);
    }
    ride.on = false;
  }
  const stop = () => (ride.on = false);
  return { open, next, half, ride, stop, riding: () => ride.on, houses, names, picked };
}
