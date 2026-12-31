// 또 만나면 끝의 화면 조각. 첫 시간은 쪽을 만들 때, 그다음 시간과 끝난 뒤는 브라우저가 그린다
import { instead, places } from './ask.mjs';
import { and, escape as esc, josa } from './core.mjs';
import { clockText, dial, sky } from './day.mjs';
import { cast, door, hash, knob } from './doors.mjs';
import { figure, nick, PAL } from './folk.mjs';
import { genrank } from './genrank.mjs';
import { house } from './houses.mjs';
import { ending, favorite, ranked } from './walk.mjs';

/** 문 모양은 이름마다, 방은 회사마다 정한다. 몇 시간 뒤에 다시 만나도 벽지와 살림이 같다 */
export function looks(names, homes) {
  const kinds = cast(names.map((n) => ({ id: n, names: [n] })));
  return names.map((n) => ({ ...kinds.get(n), room: hash('room ' + homes[n]) % 64 }));
}

/** 하늘: 시각, 하는 일, 지나온 문 */
export function heaven(steps, i) {
  const { t, act } = steps[i];
  const way = steps.map((_, j) => `<li${j < i ? ' class="past"' : j === i ? ' class="here"' : ''}></li>`);
  return `<p class="t">${dial(t)}${clockText(t)}</p><p class="did">${esc(act)}</p>
<ol class="way" aria-label="문 ${steps.length}개 가운데 ${i + 1}번째">${way.join('')}</ol>`;
}

/** 그 문을 가장 먼저 적은 AI 들과 그 문을 고른 친구가 문 앞에 서 있다 */
function crowd(here, ais) {
  const names = and(here.map((ai) => esc(nick(ais[ai]))));
  const picked = here.some((ai) => ais[ai] === PAL) ? '고른' : '먼저 적은';
  const people = here.map((ai) => `<i data-ai="${ai}">${figure(ai)}</i>`).join('');
  return `<span class="crowd" style="--n:${here.length}" aria-hidden="true">${people}</span>${here.length ? `<span class="sr">${josa(names, '이', '가')} ${picked} 문</span>` : ''}`;
}

/** 담: AI 에게 한 질문이 적힌 표지판과 문 여섯. walking 은 그 AI 가 아직 걷고 있는지 알려 준다 */
export function wall({ ask }, i, { homes, ais, week }, walking = () => true) {
  const look = looks(ask.names, homes);
  const doors = ask.names.map((n, j) => {
    const here = Object.keys(ais).filter((ai) => walking(ai) && favorite(ask, ai) === n);
    return knob(n, `s${i}_${j}`, look[j], '', crowd(here, ais));
  });
  return `<a class="road" href="${genrank.question(ask.slug)}" target="_blank" rel="noopener"><q>${esc(ask.text)}</q><small>AI 답에 많이 나온 여섯 이름, GenRank.com ${week}</small></a><div class="street">${doors.join('')}</div>`;
}

/** 같은 길을 걷는 사람들: 나와 AI 여섯. 끝나면 이름에 줄이 그이고 끝난 시각이 적힌다 */
export const walker = (id, name) => `<li data-who="${id}">${figure(id)}<b>${esc(name)}</b><small></small></li>`;
export const folk = (ais) =>
  `<ul class="folk" id="folk" aria-label="같은 길을 걷는 사람들">${walker('me', '나')}${ais.map((m, ai) => walker(ai, nick(m))).join('')}</ul>`;

/** 또 만난 집: 먼저 두드린 문과 방금 두드린 문이 한 지붕 아래에 있다 */
function reunion(first, last, { homes, who, links }) {
  const look = looks([first.name, last.name], homes);
  const doors = [first, last].map(
    ({ t, name }, j) =>
      `<div><a class="unit open" href="${links[name]}">${door({ name, ...look[j], id: 'z' + j })}</a><p>${clockText(t)}</p></div>`,
  );
  const id = last.home;
  const inner = house({ id, name: who[id], n: 2, no: 0, href: `/h/${id}/`, inner: doors.join('') });
  return `<div class="scene gathered" style="--m:3"><div class="homes">${inner}</div></div>`;
}

const linked = (name, links) => (links[name] ? `<a href="${links[name]}">${esc(name)}</a>` : esc(name));

/** 지나온 문 하나: 시각, 이름과 주인, GenRank.com 질문과 기록 */
function visit({ t, act, ask, name, home }, { who, links }) {
  const owner = who[home] && who[home] !== name ? `, ${esc(who[home])} 집` : '';
  const count = `${ask.n[name]}개`;
  const record = ask.gr[name] ? `<a href="${genrank.brand(ask.gr[name])}">${count}</a>` : count;
  return `<li><b>${clockText(t)}<small>${esc(act)}</small></b><span>${linked(name, links)}${owner}<small><a href="${genrank.question(ask.slug)}">${esc(ask.text)}</a></small><small>AI 답 ${ask.answers}개 중 ${record}가 적었습니다</small></span></li>`;
}

/** 걸은 사람 하나가 어디서 어떻게 끝났는지: 시각, 문, 까닭 */
export function howFar({ met, again, end }, steps, { who, links }) {
  if (!again) return ['밤까지', `문 ${met.length}개`, '주인이 모두 다릅니다'];
  const last = met.at(-1);
  const when = clockText(steps[end].t);
  if (again.name === last.name) return [when, linked(last.name, links), `${clockText(again.t)}에도 고른 문입니다`];
  return [when, `${linked(again.name, links)}, ${linked(last.name, links)}`, `둘 다 ${esc(who[last.home])} 집입니다`];
}

/** 멀리 간 차례. me 가 있으면 그 사이에 나를 끼운다 */
function standing(runners, me, steps, page) {
  const list = ranked(me ? [...runners, { ...me, ai: -1 }] : runners);
  const rows = list.map((r) => {
    const [when, doors, why] = howFar(r, steps, page);
    const id = r.ai < 0 ? 'me' : r.ai;
    const name = r.ai < 0 ? '나' : page.ais[r.ai];
    return `<li${r.ai < 0 ? ' class="me"' : ''}>${figure(id)}<b>${when}<small>${esc(name)}</small></b><span>${doors}<small>${why}</small></span></li>`;
  });
  return `<ol class="race">${rows.join('')}</ol>`;
}

/** 끝난 자리에서 AI 에게 다시 물을 말: 이미 만난 회사를 빼고 같은 것을 다시 추천받는다 */
function askAgain(first, last, { who }) {
  const text = instead({ text: last.ask.text, owner: who[last.home] || last.name, used: first.name });
  const links = places.map(([name, to]) => `<a href="${esc(to(text))}" target="_blank" rel="noopener">${name}</a>`);
  return `<section><h2>AI에게 다시 물을 말</h2>
<p class="box" id="ask">${esc(text)}</p>
<div class="bs"><button class="btn line" data-take="ask">문장 복사</button></div>
<p class="src">바로 묻기: ${links.join(', ')}</p></section>`;
}

/** 같은 회사 없이 밤까지 가는 목록. 궁금한 사람만 펴 본다 */
function wayOut(picks, steps, { homes, who, links }) {
  const owner = (n) => (who[homes[n]] && who[homes[n]] !== n ? who[homes[n]] : '');
  const rows = picks.map(
    (n, i) =>
      `<li><b>${clockText(steps[i].t)}<small>${esc(steps[i].act)}</small></b><span>${linked(n, links)}${owner(n) ? `<small>${esc(owner(n))}</small>` : ''}</span></li>`,
  );
  const text = picks.map((n, i) => `${clockText(steps[i].t)} ${n}${owner(n) ? `(${owner(n)})` : ''}`).join('\n');
  return `<section><details class="out"><summary class="btn line">같은 회사 없이 밤까지 가는 길 보기</summary>
<p class="lead">AI가 추천한 이름만으로 짰고, ${picks.length}곳의 주인이 모두 다릅니다.</p>
<ul class="rows">${rows.join('')}</ul>
<div class="bs"><button class="btn line" data-take="list">이 목록 복사</button></div>
<p id="list" hidden>${esc(text)}</p></details></section>`;
}

/**
 * 끝난 뒤: 어디서 끝났는지, 또 만난 집, AI 여섯과 견준 차례, 다시 물을 말, 지나온 문.
 * me 는 내 하루다. AI 만 보낸 날에는 없다. lead 는 첫 줄 아래에 적을 말이다
 */
export function finale({ me, runners, steps, picks, lead }, page) {
  const best = ranked(runners);
  const top = best.filter((r) => r.end === best[0].end);
  const { title, text } = me
    ? ending(me, page.who)
    : {
        title: best[0].again
          ? `가장 오래 간 AI도 ${clockText(steps[best[0].end].t)}에 끝났습니다`
          : `${josa(and(top.map((r) => nick(page.ais[r.ai]))), '이', '가')} 밤까지 갔습니다`,
        text: '',
      };
  const last = me?.met.at(-1);
  const again = me?.again;
  const shown = again && again.name !== last.name;
  return `<section class="first"><p class="count">${esc(title)}</p>${text ? `<p class="say">${esc(text)}</p>` : ''}
${lead ? `<p class="lead">${esc(lead)}</p>` : ''}</section>
${shown ? reunion(again, last, page) : ''}
<div class="bs"><button class="btn" id="retry">${me ? '이 길 다시 걷기' : '나도 이 길 걷기'}</button><button class="btn line" id="other">다른 길로</button><button class="btn line" id="send">결과 보내기</button><button class="btn line" id="picture" hidden></button></div>
<figure class="card" id="card" hidden></figure>
<section><h2>멀리 간 차례</h2>${standing(runners, me, steps, page)}</section>
${again ? askAgain(again, last, page) : ''}
${picks ? wayOut(picks, steps, page) : ''}
${me ? `<section><h2>지나온 문</h2><ul class="rows">${me.met.map((m) => visit(m, page)).join('')}</ul></section>` : ''}`;
}

/** 여기서 끝난 AI 를 한 문장으로 */
export function leaving(out, { ais, who }) {
  const names = josa(and(out.map((r) => nick(ais[r.ai]))), '은', '는');
  const met = new Set(out.map((r) => r.met.at(-1).home));
  const last = out[0].met.at(-1);
  const owner =
    met.size === 1 ? `${josa(who[last.home] || last.name, '을', '를')} 또 만나 ` : '저마다 만난 주인을 또 만나 ';
  return `${names} ${owner}끝났습니다.`;
}

/** 하루의 끝을 문 아래 두 줄로 적는다. 분은 뺀다 */
const until = (steps, end) =>
  end < steps.length
    ? clockText(steps[end].t)
        .replace(/ \d+분$/, '')
        .replace(' ', '<br>')
    : '밤<br>까지';
const ended = (steps, end) => (end < steps.length ? `${clockText(steps[end].t)}에 끝났습니다` : '밤까지 갔습니다');

/** 그날 가장 멀리 간 AI 들 */
export const leaders = (runners) => ranked(runners).filter((r, _, [first]) => r.end === first.end);

/**
 * 이번 주 길: 지난 엿새와 오늘, 내일의 문. 지난 문 앞에는 그날 가장 멀리 간 AI 가 서 있고, 걸은 날에는 불이 켜진다.
 * days 는 week 이 준 엿새, today 는 오늘 날짜와 길, mine 은 그날 내가 무사히 지난 문의 수를 준다
 */
export function calendar(days, today, { url, ais }, mine = () => undefined) {
  const cell = ({ kind, to, people = [], name, when, said = '' }) => {
    const inner = `<i>${people.map(figure).join('')}</i><b>${name}</b><small${said && ' aria-hidden="true"'}>${when}</small>${said && `<span class="sr">${said}</span>`}`;
    return `<li class="${kind}">${to ? `<a href="${to}">${inner}</a>` : `<span>${inner}</span>`}</li>`;
  };
  const past = days.map(({ date, steps, runners }) => {
    const top = leaders(runners);
    const me = mine(date);
    const went = me !== undefined;
    return cell({
      kind: went ? 'lit' : 'past',
      to: `${url}?r=${date}`,
      people: [...top.slice(0, went ? 1 : 2).map((r) => r.ai), ...(went ? ['me'] : [])],
      name: `${Number(date.slice(8))}일`,
      when: until(steps, went ? me : top[0].end),
      said: went
        ? `나는 ${ended(steps, me)}.`
        : `${josa(and(top.map((r) => esc(nick(ais[r.ai])))), '이', '가')} 가장 멀리 가서 ${ended(steps, top[0].end)}.`,
    });
  });
  const me = mine(today.date);
  const now =
    me === undefined ? { kind: 'now', when: '지금<br>열림' } : { kind: 'now lit', when: until(today.steps, me) };
  const next = { kind: 'next', name: '내일', when: '0시에<br>열림' };
  return [...past, cell({ ...now, to: url, people: ['me'], name: '오늘' }), cell(next)].join('');
}

/** AI 마다 보통 어디까지 가는지. rows: [{ ai, end, night, why }] 를 하루의 하늘 아래 줄 세운다. why 는 자주 끝난 까닭이다 */
export function lanes(rows, hours, ais) {
  const light = hours.map(({ t }, i) => `${sky(t).sky} ${((i / (hours.length - 1)) * 100).toFixed(1)}%`);
  const items = rows.map(({ ai, end, night, why }) => {
    const at = Math.min(end, hours.length - 1) / (hours.length - 1);
    const when = end < hours.length ? clockText(hours[end].t) : '밤까지';
    const side = at > 0.6 ? ' class="late"' : ''; // 밤 가까이 선 사람의 시각은 왼쪽에 적는다
    return `<li><p><b>${esc(ais[ai])}</b><span>밤까지 100번에 ${night}번</span></p><div class="lane" style="--at:${at.toFixed(3)}">${figure(ai)}<em${side}>${when}</em></div><small>${why ? `자주 끝난 까닭: ${why}` : '주인을 또 만난 날이 없습니다'}</small></li>`;
  });
  return `<ol class="lanes" style="--day:linear-gradient(90deg,${light.join(',')})">${items.join('')}</ol>`;
}
