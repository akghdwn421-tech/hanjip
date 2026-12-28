// 또 만나면 끝(/walk/): 문을 두드리면 주인이 대답한다. 처음 만난 주인이면 다음 시간으로 넘어가고, 또 만나면 끝난다
import { finale, heaven, ledText, wall } from './board.mjs';
import { escape as esc, josa } from './core.mjs';
import { clockText, sky } from './day.mjs';
import { far } from './keep.mjs';
import { lay, rap, read, talk, wait } from './porch.mjs';
import { creak } from './sound.mjs';
import { dayText, kst } from './today.mjs';
import { $, $$, calm, glide, share } from './ui.mjs';
import { say, voices } from './voice.mjs';
import { obey, odds, path, stroll } from './walk.mjs';

const RED = '#c23a28'; // 또 만난 집 신발 털개
const RUNS = 4000;

/** root 는 하늘과 담이 든 칸, page 는 그 쪽의 자료 { hours, homes, who, links } */
export function playWalk(root, page) {
  const { hours, homes, who } = page;
  const scene = $('.scene', root);
  const met = $('#met');
  const follow = $('#follow');
  const ask = $('#told').innerHTML;
  let seed, steps, day, voice, busy, over;
  let led = false; // AI 말만 따라가는 중인지

  /** 지금 시간의 하늘과 담을 그린다 */
  function paint() {
    const i = day.met.length;
    const light = sky(steps[i].t);
    root.style.setProperty('--sky', light.sky);
    root.classList.toggle('dark', light.dark);
    $('.sky', root).innerHTML = heaven(steps, i);
    scene.innerHTML = wall(steps[i], i, homes);
  }

  function start(next, drawn = false) {
    seed = next;
    steps = path(hours, seed);
    day = stroll(steps, homes);
    const ids = new Set(steps.flatMap((s) => s.ask.names.map((n) => homes[n])));
    voice = voices([...ids].map((id) => ({ id })));
    busy = over = false;
    met.hidden = $('#result').hidden = true;
    $('ul', met).innerHTML = '';
    follow.hidden = false;
    $('#told').innerHTML = ask;
    if (!drawn) paint();
  }

  /** 지나온 골목은 왼쪽으로 밀려나고 다음 시간의 골목이 들어온다 */
  async function walkOn() {
    const parts = () => [$('.road', scene), $('.street', scene)];
    const slide = (from, to, duration, easing) =>
      Promise.all(parts().map((e) => e.animate([from, to], { duration, easing, fill: 'both' }).finished));
    const here = { transform: 'none', opacity: 1 };
    const inside = scene.contains(document.activeElement);
    if (!calm) await slide(here, { transform: 'translateX(-60%)', opacity: 0 }, 260, 'ease-in');
    paint();
    if (!calm) slide({ transform: 'translateX(60%)', opacity: 0 }, here, 400, 'cubic-bezier(.2,.8,.3,1)');
    if (inside) $('.unit', scene).focus({ preventScroll: true }); // 글쇠로 걷는 분은 다음 골목 첫 문부터
  }

  /** 문 하나를 두드린다 */
  async function visit(unit) {
    if (busy) return;
    busy = true;
    const { name, kind } = unit.dataset;
    const again = day.knock(name);
    const { home } = day.met.at(-1);
    const owner = who[home] || name;
    if (day.met.length === 1) root.scrollIntoView({ block: 'start', behavior: glide });
    await rap(unit);
    creak(Number(kind));
    unit.classList.add('open');
    await wait(140);
    const word = again ? '또' : '네,';
    talk(scene, unit, word, owner, '입니다');
    say(`${word} ${owner}입니다`, voice.get(home));
    lay(unit, owner, again && RED);
    if (again) {
      $(`[data-home="${home}"]`, met).classList.add('again');
      $('#told').textContent = `${josa(owner, '을', '를')} 또 만났습니다.`;
      navigator.vibrate?.(320);
    } else {
      met.hidden = false;
      $('ul', met).insertAdjacentHTML('beforeend', `<li data-home="${esc(home)}">${esc(owner)}</li>`);
      const first = day.met.length === 1 ? ` 이제 ${josa(owner, '을', '를')} 또 만나면 끝입니다.` : '';
      $('#told').textContent =
        (owner === name ? `${josa(name, '을', '를')} 만났습니다.` : `${josa(name, '은', '는')} ${owner} 집입니다.`) +
        first;
    }
    if (again || !day.now()) return finish(again);
    await read(day.met.length > 3 ? 850 : 1250); // 익숙해지면 걸음이 빨라진다
    await walkOn();
    busy = false;
  }

  /** 하루가 끝났다. 나머지 문도 열어 주인을 보이고, 이미 만난 주인은 붉게 깐다 */
  async function finish(again) {
    led = false;
    await read(1500);
    follow.hidden = true;
    follow.textContent = follow.dataset.go;
    const known = new Set(day.met.map((m) => m.home));
    for (const unit of $$('.unit:not(.open)', scene)) {
      const { name } = unit.dataset;
      unit.classList.add('open');
      lay(unit, who[homes[name]] || name, known.has(homes[name]) && RED);
      await wait(90);
    }
    if (again) $('#told').textContent += ' 털개가 붉은 문은 이미 만난 주인입니다.';
    over = true;
    await read(calm ? 0 : 1900);
    const passed = day.met.length - (again ? 1 : 0);
    const before = far.get();
    far.add(passed);
    const { ends } = odds(() => steps, homes, RUNS);
    const share100 = (n) => Math.round((n / RUNS) * 100);
    const less = share100(ends.slice(0, passed).reduce((s, n) => s + n, 0));
    const luck = again
      ? less
        ? `이 길에서 아무 문이나 두드리면 100번에 ${less}번은 여기까지 오지 못합니다.`
        : '이보다 일찍 끝나는 하루는 거의 없습니다.'
      : `이 길에서 아무 문이나 두드리면 100번에 ${share100(ends.at(-1))}번만 여기까지 옵니다.`;
    const best =
      before > passed ? `가장 멀리 간 기록은 ${clockText(hours[Math.min(before, hours.length - 1)].t)}입니다.` : '';
    const box = $('#result');
    box.innerHTML = finale({ met: day.met, again }, { luck, led: ledText(obey(steps, homes)), best }, page);
    box.hidden = false;
    $('#retry').onclick = () => begin(seed);
    $('#other').onclick = () => begin(Math.random().toString(36).slice(2, 8));
    $('#send').onclick = () => {
      const last = day.met.at(-1);
      const text = again
        ? `${clockText(last.t)}에 ${josa(who[last.home] || last.name, '을', '를')} 또 만나 끝났습니다`
        : `${clockText(last.t)}까지 같은 주인을 한 번도 만나지 않았습니다`;
      const name = seed === kst() ? `또 만나면 끝, ${dayText(seed)} 길` : '또 만나면 끝';
      share(`${name}: ${text}`, `${location.origin}/walk/?r=${encodeURIComponent(seed)}&n=${passed}`);
    };
    box.tabIndex = -1;
    box.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'start', behavior: glide });
  }

  function begin(next) {
    start(next);
    root.scrollIntoView({ block: 'start', behavior: glide });
  }

  scene.addEventListener('click', (event) => {
    const unit = event.target.closest('.unit');
    if (unit && !over) visit(unit);
    else if (unit && page.links[unit.dataset.name]) location.href = page.links[unit.dataset.name];
  });

  // AI 가 가장 많이 적은 이름은 늘 첫 문이다. 끝날 때까지 첫 문만 두드린다
  follow.dataset.go = follow.textContent;
  follow.addEventListener('click', async () => {
    led = !led;
    follow.textContent = led ? '멈추기' : follow.dataset.go;
    if (led) root.scrollIntoView({ block: 'start', behavior: glide });
    while (led) await (busy ? read(120) : visit($('.unit', scene)));
  });

  // 주소에 길 번호가 있으면 친구가 보낸 길이다. 없으면 오늘의 길로, 누구에게나 같다
  const from = new URLSearchParams(location.search);
  const passed = Number(from.get('n'));
  if (from.get('r') && from.has('n')) {
    const text = hours[passed]
      ? `${clockText(hours[passed].t)}에 끝났습니다`
      : `${clockText(hours.at(-1).t)}까지 갔습니다`;
    $('#from').textContent = `친구가 보낸 길입니다. 친구는 ${text}.`;
    $('#from').hidden = false;
  }
  start(from.get('r') || kst(), true); // 첫 시간은 질문이 하나라 어느 길이든 서버가 그려 둔 문 그대로다
}
