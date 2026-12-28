// 또 만나면 끝(/walk/)의 화면 조각. 첫 시간은 쪽을 만들 때, 그다음 시간과 끝난 뒤는 브라우저가 그린다
import { escape as esc, josa } from './core.mjs';
import { clockText, dial } from './day.mjs';
import { cast, door, hash, knob } from './doors.mjs';
import { genrank } from './genrank.mjs';
import { house } from './houses.mjs';
import { ending } from './walk.mjs';

/** 문 모양은 이름마다, 방은 회사마다 정한다. 몇 시간 뒤에 다시 만나도 벽지와 살림이 같다 */
function looks(names, homes) {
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

/** 담: AI 에게 한 질문이 적힌 표지판과 문 여섯 */
export function wall({ ask }, i, homes) {
  const look = looks(ask.names, homes);
  const doors = ask.names.map((n, j) => knob(n, `s${i}_${j}`, look[j]));
  return `<a class="road" href="${genrank.question(ask.slug)}" target="_blank" rel="noopener"><q>${esc(ask.text)}</q><small>GenRank.com 질문, AI가 많이 적은 여섯 이름</small></a><div class="street">${doors.join('')}</div>`;
}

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

/** 지나온 문 하나: 시각, 이름과 주인, GenRank.com 질문과 기록 */
function visit({ t, act, ask, name, home }, { who, links }) {
  const title = links[name] ? `<a href="${links[name]}">${esc(name)}</a>` : esc(name);
  const owner = who[home] && who[home] !== name ? `, ${esc(who[home])} 집` : '';
  const count = `${ask.n[name]}개`;
  const record = ask.gr[name] ? `<a href="${genrank.brand(ask.gr[name])}">${count}</a>` : count;
  return `<li><b>${clockText(t)}<small>${esc(act)}</small></b><span>${title}${owner}<small><a href="${genrank.question(ask.slug)}">${esc(ask.text)}</a></small><small>AI 답 ${ask.answers}개 중 ${record}가 적었습니다</small></span></li>`;
}

/**
 * 끝난 뒤: 어디서 끝났는지, 또 만난 집, 지나온 문.
 * luck 은 아무 문이나 두드린 하루와 견준 말, led 는 AI 말만 따라간 하루의 결과다
 */
export function finale(day, { luck, led, best }, page) {
  const { met, again } = day;
  const { title, text } = ending(day, page.who);
  const shown = again && again.name !== met.at(-1).name;
  return `<section class="first"><p class="count">${title}</p><p class="say">${esc(text)}</p>
<p class="lead">${luck} ${esc(led)}${best ? ` ${best}` : ''}</p></section>
${shown ? reunion(again, met.at(-1), page) : ''}
<div class="bs"><button class="btn" id="retry">이 길 다시 걷기</button><button class="btn line" id="other">다른 길로</button><button class="btn line" id="send">결과 보내기</button></div>
<section><h2>지나온 문</h2><ul class="rows">${met.map((m) => visit(m, page)).join('')}</ul></section>`;
}

/** AI 말만 따라갔을 때를 한 문장으로 */
export function ledText({ met, again }) {
  const last = met.at(-1);
  const head = 'AI가 가장 많이 적은 이름만 두드렸다면';
  if (!again) return `${head} ${clockText(last.t)}까지 갔습니다.`;
  const same =
    again.name === last.name ? '' : ` ${josa(`${clockText(again.t)} ${again.name}`, '과', '와')} 한집입니다.`;
  return `${head} ${clockText(last.t)} ${last.name}에서 끝났습니다.${same}`;
}
