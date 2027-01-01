// 또 만나면 끝: 문을 두드리면 주인이 대답한다. AI 여섯도 저마다 가장 먼저 적은 문을 두드리며 같은 길을 걷는다.
// 처음 만난 주인이면 다음 시간으로 넘어가고, 한 번 만난 주인을 또 만나면 그 자리에서 끝난다.
// 미심쩍은 문은 열기 전에 귀를 대 본다. 아까 만난 주인은 손님을 알아보고 '또 오셨어요?'라고 한다
import { calendar, finale, heaven, leaders, leaving, looks, walker, wall } from './board.mjs';
import { and, cnt, escape as esc, josa, num } from './core.mjs';
import { clockText, dayText, sky } from './day.mjs';
import { figure, nick, PAL } from './folk.mjs';
import { far, lit, walked } from './keep.mjs';
import { fill, leave, listenAt, write } from './phonedoor.mjs';
import { lay, rap, read, shake, talk, wait } from './porch.mjs';
import { buzz, creak, knock, quiet } from './sound.mjs';
import { asks, canFeel, CAREFUL, listen, PLAY } from './tap.mjs';
import { kst } from './today.mjs';
import { known, lights, town } from './town.mjs';
import { $, $$, calm, copy, glide, picture, share, toast } from './ui.mjs';
import { say, voices, wake } from './voice.mjs';
import {
  behind,
  favorite,
  greet,
  news,
  odds,
  overheard,
  path,
  race,
  ranked,
  route,
  stroll,
  together,
  trace,
  week,
} from './walk.mjs';

const RED = '#c23a28'; // 또 만난 집 신발 털개
const GREEN = '#2f7a56'; // 귀를 대 보니 처음 만나는 집
const EARS = 3; // 한 길에서 엿들을 수 있는 횟수
const RUNS = 4000;
const HOP = 1300; // '똑똑'이 문 하나에 머무르는 시간
const AGAIN = Symbol('새로 시작');
const DATE = /^\d{4}-\d\d-\d\d$/; // 길 번호가 날짜면 그날 누구나 걸은 길이다

/** root 는 하늘과 담이 든 칸, page 는 그 하루의 자료 { id, name, url, hours, homes, who, links, ais } */
export function playWalk(root, page) {
  const { hours, homes, who, ais } = page;
  const scene = $('.scene', root);
  const met = $('#met');
  const follow = $('#follow');
  const told = $('#told');
  const spy = $('#spy'); // 엿듣기 단추
  let ask = told.textContent;
  let seed, live, steps, hour, day, runners, voice, busy, over;
  let friend = null; // 친구가 보낸 길: { seed, doors }
  let party = page; // 같은 길을 걷는 이들. 친구가 보낸 길이면 AI 여섯 뒤에 친구가 붙는다
  let watching = false; // AI 여섯만 보내는 중인지
  let ears = EARS;
  let leaning = false; // 다음에 고르는 문은 열지 않고 귀를 댄다
  let turn = 0;
  let fresh = 0; // 이 길에서 새로 불을 켠 집의 수

  const ownerOf = (name) => who[homes[name]] || name;
  /** 내 하루. end 는 무사히 지난 문의 수라서, 끝난 시간의 번호와도 같다 */
  const mine = () => ({ met: day.met, again: day.again, end: day.met.length - (day.again ? 1 : 0) });

  /** 기다리는 사이에 새로 시작했으면 앞선 걸음은 거기서 멈춘다 */
  async function still(job) {
    const now = turn;
    await job;
    if (now !== turn) throw AGAIN;
  }
  const walking = (steps) =>
    steps.catch((reason) => {
      if (reason !== AGAIN) throw reason;
    });

  // ── 휴대폰 뒷면을 두드려 여는 길: '똑똑'이 문마다 옮겨 다니고, 두드린 때 '똑똑'이 붙어 있던 문이 열린다 ──
  const free = () => !busy && !over && !watching;
  function point(i = 0, stay = HOP) {
    if (!root.classList.contains('ear')) return;
    clearTimeout(point.timer);
    const units = $$('.unit', scene);
    units.forEach((unit, n) => unit.classList.toggle('now', free() && n === i % units.length));
    point.at = i;
    point.timer = setTimeout(() => point(i + 1), stay);
  }
  /** 한 번이면 '똑똑'이 그 문에서 기다리고, 두 번이면 그 문을 두드린 것이다 */
  function tapped(hits) {
    const unit = $('.unit.now', scene);
    const { top, bottom } = scene.getBoundingClientRect();
    if (!unit || !free() || document.hidden || bottom < 120 || top > innerHeight - 120) return;
    if (hits > 1) return pick(unit);
    knock(Number(unit.dataset.kind), 1);
    shake(unit);
    point(point.at, 1500); // 천천히 이어 두드려도 그 문이 열리게 기다린다
  }
  /** 고른 문을 두드린다. 엿듣기를 눌러 두었으면 열지 않고 귀를 댄다 */
  const pick = (unit) => walking(leaning ? overhear(unit) : visit(unit));

  /** 두드림을 듣기 시작한다. 움직임 값을 볼 수 없으면 그 말을 지우고 손으로 누르게 둔다 */
  async function hear(how) {
    const state = await listen(tapped, how);
    $('#ear').hidden = true;
    $('#head').classList.toggle('still', state !== 'on');
    if (state === 'denied') toast('문을 눌러서 여실 수 있습니다');
    if (state !== 'on') return;
    ask = "폰 뒤를 똑똑 두드리면 '똑똑'이 붙은 문이 열립니다. 문을 눌러도 됩니다.";
    if (free() && !day.met.length) told.textContent = ask;
    root.classList.add('ear');
    point();
  }

  /** 지금 시간의 하늘과 담을 그린다 */
  function paint() {
    const light = sky(steps[hour].t);
    root.style.setProperty('--sky', light.sky);
    root.classList.toggle('dark', light.dark);
    $('.sky', root).innerHTML = heaven(steps, hour);
    scene.innerHTML = wall(steps[hour], hour, party, (ai) => runners[ai].end >= hour);
  }

  /** 걷는 사람 줄. 끝난 사람에게는 끝난 시각을, 적은 이름이 없어 쉬는 AI 에게는 쉼이라고 적는다 */
  function roll(opened = false) {
    for (const li of $$('#folk li')) {
      const id = li.dataset.who;
      const { again, end } = id === 'me' ? mine() : runners[id];
      const out = !!again && (end < hour || (opened && end === hour));
      const rest = id !== 'me' && !out && !favorite(steps[hour].ask, id);
      li.classList.toggle('out', out);
      li.classList.toggle('rest', rest);
      li.hidden = id === 'me' && watching;
      $('small', li).textContent = out ? steps[end].t : rest ? '쉼' : '';
    }
  }

  function start(next, drawn = false) {
    turn++;
    $('.phonedoor')?.remove();
    seed = next;
    fresh = 0;
    live = seed === kst(); // 자정을 넘겨 끝내도 시작한 날의 길로 센다
    const plain = path(hours, seed);
    const joined = !watching && friend?.seed === seed && together(plain, homes, friend.doors);
    steps = joined || plain;
    party = joined ? { ...page, ais: [...ais, PAL] } : page;
    $('#folk [data-who="6"]')?.remove();
    if (joined) $('#folk li').insertAdjacentHTML('afterend', walker(ais.length, PAL));
    hour = 0;
    ears = EARS;
    day = stroll(steps, homes);
    runners = race(steps, homes);
    const ids = new Set(steps.flatMap((s) => s.ask.names.map((n) => homes[n])));
    voice = voices([...ids].map((id) => ({ id })));
    busy = over = false;
    met.hidden = $('#result').hidden = true;
    $('ul', met).innerHTML = '';
    follow.hidden = false;
    follow.textContent = watching ? '그만 보기' : follow.dataset.go;
    told.textContent = watching ? 'AI 여섯이 출발합니다.' : ask;
    if (!drawn || joined) paint();
    roll();
    lean(false);
    point();
  }

  /** 엿듣기 단추. 만난 주인이 생긴 둘째 시간부터 나오고, 다 쓰면 들어간다 */
  function lean(on) {
    leaning = on;
    root.classList.toggle('lean', on);
    spy.innerHTML = on ? '그만두기' : `엿듣기 <small>${ears}번 남음</small>`;
    spy.ariaPressed = on;
    spy.disabled = busy;
    spy.hidden = !ears || !hour || over || watching;
  }

  /** 지나온 골목은 왼쪽으로 밀려나고 다음 시간의 골목이 들어온다 */
  async function walkOn() {
    const parts = () => [$('.road', scene), $('.street', scene)];
    const slide = (from, to, duration, easing) =>
      Promise.all(parts().map((e) => e.animate([from, to], { duration, easing, fill: 'both' }).finished));
    const here = { transform: 'none', opacity: 1 };
    const inside = scene.contains(document.activeElement);
    if (!calm) await still(slide(here, { transform: 'translateX(-60%)', opacity: 0 }, 260, 'ease-in'));
    hour++;
    paint();
    roll();
    if (!calm) slide({ transform: 'translateX(60%)', opacity: 0 }, here, 400, 'cubic-bezier(.2,.8,.3,1)');
    if (inside) $('.unit', scene).focus({ preventScroll: true }); // 글쇠로 걷는 분은 다음 골목 첫 문부터
  }

  /** AI 들이 선 문을 차례로 연다. 여기서 끝난 AI 를 돌려준다 */
  async function openOthers() {
    for (const unit of $$('.unit', scene)) {
      const here = $$('.crowd [data-ai]', unit);
      if (!here.length) continue;
      if (!unit.classList.contains('open')) {
        await still(wait(120));
        creak(Number(unit.dataset.kind));
        unit.classList.add('open');
        lay(unit, ownerOf(unit.dataset.name));
      }
      for (const one of here) one.classList.toggle('out', runners[one.dataset.ai].end === hour);
    }
    roll(true);
    return runners.filter((r) => r.end === hour);
  }
  /** 아직 걷고 있는 AI 의 수 */
  const left = () => runners.filter((r) => r.end > hour).length;

  /** 내가 문 앞에 선다. how 가 me ear 면 문에 귀를 대고 기댄다 */
  function stand(unit, how = 'me') {
    const crowd = $('.crowd', unit);
    crowd.insertAdjacentHTML('beforeend', `<i class="${how}">${figure('me')}</i>`);
    crowd.style.setProperty('--n', crowd.children.length);
  }

  /** 문을 열지 않고 귀를 댄다. 안에서 하는 말로 아까 만난 주인인지 안다 */
  async function overhear(unit) {
    if (busy) return;
    busy = true;
    wake();
    ears--;
    lean(false);
    $('.now', scene)?.classList.remove('now');
    const { name } = unit.dataset;
    const home = homes[name];
    const owner = ownerOf(name);
    const again = day.hear(name);
    const met = again && $(`#met [data-home="${home}"]`);
    stand(unit, 'me ear');
    await still(wait(520));
    const words = behind(again);
    const speak = () => say(words, voice.get(home), true);
    const feels = root.classList.contains('ear') && !quiet(); // 움직임을 아는 휴대폰에서는 폰을 귀에 댄다
    if (feels) {
      told.textContent = '폰을 귀에 대 보세요.';
      await still(listenAt(unit, words, speak));
    } else {
      talk(scene, unit, '', words, '', true);
      speak();
    }
    lay(unit, again ? owner : '처음', again ? RED : GREEN);
    told.textContent = overheard(owner, name, again);
    met?.classList.add('heard');
    await still(read(feels ? 600 : 1600));
    met?.classList.remove('heard');
    const crowd = $('.crowd', unit);
    $('.ear', crowd).remove();
    crowd.style.setProperty('--n', crowd.children.length);
    busy = spy.disabled = false;
    point($$('.unit', scene).indexOf(unit), 2 * HOP); // 들은 문을 바로 두드릴 수 있게 '똑똑'이 거기 머문다
  }

  /** 내가 문 하나를 두드린다. 첫 문과, 아까 만난 주인이 나오는 마지막 문은 화면을 채우며 열린다 */
  async function visit(unit) {
    if (busy) return;
    busy = true;
    root.classList.remove('hint');
    $('.now', scene)?.classList.remove('now');
    const { name, kind } = unit.dataset;
    const again = (day.again = day.knock(name));
    const home = homes[name];
    const owner = ownerOf(name);
    spy.disabled = true; // 걷는 사이에는 누르지 못한다
    if (!hour) root.scrollIntoView({ block: 'start', behavior: glide });
    stand(unit);
    const cover = !hour || again ? fill(unit) : null;
    await still(rap(unit, cover));
    creak(Number(kind));
    unit.classList.add('open');
    cover?.classList.add('open');
    await still(wait(140));
    const { word, line, before } = greet(owner, name, again);
    if (cover) write(cover, again ? 'again' : '', `${owner}입니다`, word, before);
    else talk(scene, unit, word, owner, '입니다');
    say(line, voice.get(home));
    lay(unit, owner, again && RED);
    if (lit.add(home, name, kst())) fresh++;
    drawTown(home);
    if (again) {
      $('.me', unit).classList.add('out');
      $(`[data-home="${home}"]`, met).classList.add('again');
      told.textContent = `${josa(owner, '을', '를')} 또 만났습니다.`;
      buzz(320);
    } else {
      met.hidden = false;
      $('ul', met).insertAdjacentHTML('beforeend', `<li data-home="${esc(home)}">${esc(owner)}</li>`);
      const found =
        owner === name ? `${josa(name, '을', '를')} 만났습니다.` : `${josa(name, '은', '는')} ${owner} 집입니다.`;
      told.textContent = hour ? found : `${found} 이제 ${josa(owner, '을', '를')} 또 만나면 끝입니다.`;
    }
    if (cover) {
      await still(read(again ? 2600 : 1300));
      leave(cover, unit);
    }
    await still(wait(again ? 900 : 420));
    const out = await openOthers();
    if (out.length && !again) told.textContent += ` ${leaving(out, party)}${left() ? '' : ' 이제 혼자 걷습니다.'}`;
    if (again || hour === steps.length - 1) return finish(mine());
    await still(read(out.length ? 1700 : hour > 2 ? 800 : 1200)); // 익숙해지면 걸음이 빨라진다
    await walkOn();
    if (hour === 1)
      told.textContent = `${josa(owner, '을', '를')} 또 만나면 끝입니다. 미심쩍은 문은 엿듣기를 누르고 귀를 대 보세요.`;
    busy = false;
    lean(false);
    point();
  }

  /** AI 여섯만 한 시간 걷는다 */
  async function pass() {
    const first = $$('.unit', scene).find((unit) => $('[data-ai]', unit));
    if (first) await still(rap(first));
    const out = await openOthers();
    if (out.length) {
      const last = out[0].met.at(-1);
      say(greet(ownerOf(last.name), last.name, out[0].again).line, voice.get(last.home));
      told.textContent = `${leaving(out, page)}${left() ? ` 이제 ${cnt(left())} AI가 남았습니다.` : ''}`;
    } else told.textContent = '모두 처음 만난 주인입니다.';
    if (!left() || hour === steps.length - 1) return finish();
    await still(read(out.length ? 1900 : 950));
    await walkOn();
  }
  async function ride() {
    while (!over) await pass();
  }

  /** 하루가 끝났다. 나머지 문도 열어 주인을 보이고, 이미 만난 주인은 붉게 깐다 */
  async function finish(me) {
    over = true;
    follow.hidden = spy.hidden = true;
    await still(read(me ? 700 : 2000));
    if (me) {
      const known = new Set(me.met.map((m) => m.home));
      for (const unit of $$('.unit', scene)) {
        const home = homes[unit.dataset.name];
        unit.classList.add('open');
        lay(unit, ownerOf(unit.dataset.name), known.has(home) && (me.again || home !== me.met.at(-1).home) && RED);
        await still(wait(70));
      }
      if (me.again) told.textContent += ' 발판이 붉은 문은 이미 만난 주인입니다.';
      await still(read(calm ? 0 : 1700));
    }
    watching = false;
    if (me && DATE.test(seed)) {
      walked.add(seed, page.id, me.end, live);
      drawWeek();
    }
    show(me);
  }

  /** 끝난 뒤의 글과 단추 */
  function show(me) {
    const box = $('#result');
    box.innerHTML = finale({ me, runners, steps, picks: route(steps, homes), lead: me && compare(me) }, party);
    box.hidden = false;
    $('#retry').onclick = () => begin(seed);
    $('#other').onclick = () => begin(Math.random().toString(36).slice(2, 8));
    const link = `${location.origin}${page.url}?r=${encodeURIComponent(seed)}${me ? `&d=${trace(me)}` : ''}`;
    $('#send').onclick = () => share(report(me), link);
    if (me) frame(me);
    $$('[data-take]', box).forEach((b) => (b.onclick = () => copy($('#' + b.dataset.take).textContent)));
    box.tabIndex = -1;
    box.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'start', behavior: glide });
  }

  /** 결과를 그림 한 장으로. 누르자마자 보낼 수 있게 끝난 때 미리 그려 둔다. 그리지 못하면 단추를 켜지 않는다 */
  async function frame(me) {
    const [button, spot] = [$('#picture'), $('#card')];
    try {
      const { paint, plan } = await import('./card.mjs');
      const canvas = await paint(plan(me, page, (names) => looks(names, homes), seed));
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
      picture(button, spot, canvas, blob, { name: `알고보니한집_${seed}.png`, alt: news(me, who) });
    } catch (error) {
      console.warn('결과 그림을 그리지 못했습니다', error);
    }
  }

  /** 친구, AI 여섯, 아무 문이나 두드린 하루, 전에 걸은 날과 견준다 */
  function compare({ end, again }) {
    const six = runners.slice(0, ais.length);
    const pal = runners[ais.length];
    const beaten = six.filter((r) => r.end < end).length;
    const ahead = six.filter((r) => r.end > end).length;
    const all = beaten === ais.length ? 'AI 여섯 모두보다' : beaten && `AI 여섯 가운데 ${num(beaten)}보다`;
    const than = all
      ? `${all} 멀리 갔습니다.`
      : ahead < ais.length
        ? '가장 먼저 끝난 AI와 같은 시각입니다.'
        : 'AI 여섯이 모두 더 멀리 갔습니다.';
    const both = again ? '친구와 같은 시각에 끝났습니다.' : '친구와 함께 밤까지 갔습니다.';
    const beside =
      pal && (end > pal.end ? '친구보다 멀리 갔습니다.' : end < pal.end ? '친구가 더 멀리 갔습니다.' : both);
    const { ends } = odds(() => steps, homes, RUNS);
    const of100 = (n) => Math.round((n / RUNS) * 100);
    const less = of100(ends.slice(0, end).reduce((s, n) => s + n, 0));
    const luck = again
      ? less && `이 길에서 아무 문이나 두드리면 100번에 ${less}번은 여기까지 오지 못합니다.`
      : `이 길에서 아무 문이나 두드리면 100번에 ${of100(ends.at(-1))}번만 밤까지 옵니다.`;
    const before = far.get(page.id);
    far.add(page.id, end);
    const best = before > end && `전에는 ${clockText(hours[Math.min(before, hours.length - 1)].t)}까지 갔습니다.`;
    const homesLit = fresh && `이 길에서 처음 불을 켠 집은 ${fresh}곳입니다.`;
    return [beside, than, luck, best, homesLit, live && '내일 0시에 새 길이 열립니다.'].filter(Boolean).join(' ');
  }

  /** 동네: 문을 열어 본 집마다 불을 켠다. now 는 방금 연 집이다 */
  function drawTown(now) {
    const houses = lit.all();
    const names = known(page, houses);
    $('#town').innerHTML = town(page, houses, now);
    $('#lights').textContent = lights(page, houses);
    $('#known').innerHTML = names;
    $('#known').hidden = !names;
  }

  /** 이번 주 길: 걸은 날에는 불을 켜고, 이어 걸은 날과 내일 길까지 남은 시간을 적는다 */
  function drawWeek() {
    const date = kst();
    const mine = (day) => walked.get(day, page.id);
    $('#week').innerHTML = calendar(week(hours, homes, date), { date, steps: path(hours, date) }, page, mine);
    const done = mine(date) !== undefined;
    const n = walked.streak(date);
    const kept = done
      ? n > 1 && `${n}일째 이어 걷고 계십니다.`
      : n && `${n > 1 ? `어제까지 ${n}일 이어` : '어제 길을'} 걸으셨습니다. 오늘 길을 걸으면 ${n + 1}일째입니다.`;
    const left = Math.ceil((Date.parse(date) + 15 * 3600e3 - Date.now()) / 6e4); // 한국 자정까지 남은 분
    const rest = [Math.floor(left / 60) && `${Math.floor(left / 60)}시간`, left % 60 && `${left % 60}분`];
    $('#streak').textContent = [kept, `내일 길까지 ${rest.filter(Boolean).join(' ')} 남았습니다.`]
      .filter(Boolean)
      .join(' ');
  }

  /** 보낼 글: 같은 회사였던 두 이름부터 적고, 걸은 사람마다 한 줄 */
  function report(me) {
    const line = (name, { again, end }) => `${name} ${again ? clockText(steps[end].t) : '밤까지'}`;
    const title = `또 만나면 끝, ${seed === kst() ? `${dayText(seed)} ` : ''}${page.name}`;
    const six = ranked(runners.slice(0, ais.length)).map((r) => line(nick(ais[r.ai]), r));
    return [...(me ? [news(me, who), title, line('나', me)] : [title]), ...six].join('\n');
  }

  function begin(next) {
    start(next);
    root.scrollIntoView({ block: 'start', behavior: glide });
  }

  scene.addEventListener('click', (event) => {
    const unit = event.target.closest('.unit');
    if (!unit || watching) return;
    if (!over) pick(unit);
    else if (page.links[unit.dataset.name]) location.href = page.links[unit.dataset.name];
  });

  let before = ''; // 엿듣기를 그만두면 되돌려 놓을 글
  spy.addEventListener('click', () => {
    if (!free()) return;
    if (!leaning) before = told.textContent;
    told.textContent = leaning ? before : '귀를 댈 문을 고르세요.';
    lean(!leaning);
    point(point.at);
  });

  follow.dataset.go = follow.textContent;
  follow.addEventListener('click', () => {
    watching = !watching;
    begin(seed);
    if (watching) walking(ride());
  });

  /** 끝난 때를 한마디로 */
  const reached = (end) => (end < hours.length ? `${clockText(hours[end].t)}에 끝났습니다` : '밤까지 갔습니다');
  /** 오늘 길이 아니면 어떤 길인지 적는다. to 는 친구가 간 데까지의 문의 수다 */
  function announce(walk, to) {
    const day = DATE.test(walk) ? `${dayText(walk)} ` : '';
    let text = `${day && to === null ? '' : '친구가 보낸 '}${day}길입니다.`;
    if (to !== null) text += ` 친구는 ${reached(Number(to))}.`;
    if (party !== page) text += ' 친구가 고른 문마다 친구가 서 있습니다.';
    if (day && to === null) {
      const top = leaders(race(path(hours, walk), homes));
      text += ` 그날은 ${josa(and(top.map((r) => nick(ais[r.ai]))), '이', '가')} 가장 멀리 가서 ${reached(top[0].end)}.`;
    }
    $('#from').innerHTML = `${esc(text)} <a href="${page.url}">오늘 길 걷기</a>`;
    $('#from').hidden = false;
  }

  // 주소에 길 번호가 있으면 지난 길이나 친구가 보낸 길이다. 없으면 오늘의 길로, 누구에게나 같다
  const from = new URLSearchParams(location.search);
  const asked = from.get('r');
  if (asked && from.has('d')) friend = { seed: asked, doors: from.get('d') };
  start(asked || kst(), true); // 첫 시간은 질문이 하나라 어느 길이든 서버가 그려 둔 문 그대로다
  const gone = party === page ? from.get('n') : runners.at(-1).end; // 친구가 무사히 지난 문의 수
  if (asked && (asked !== kst() || gone !== null)) announce(asked, gone);
  // 안드로이드는 묻지 않고 바로 듣고, 아이폰은 단추를 눌러야 움직임 값을 준다
  if (canFeel()) {
    $('#ear').hidden = !asks();
    if (!asks()) hear(CAREFUL);
    $('#ear').addEventListener('click', () => {
      wake();
      hear(PLAY);
    });
  }
  drawTown();
  drawWeek();
  setInterval(drawWeek, 6e4); // 남은 시간이 줄고, 자정이 지나면 오늘 문이 바뀐다
}
