// 하루(/day/): 아침부터 밤까지, AI 가 많이 적은 여섯 이름에서 시간마다 하나씩 골라 이은 하루
import { cnt, escape as esc, josa, num } from '../core.mjs';
import { clockText, course, sky } from '../day.mjs';
import { cast, knob } from '../doors.mjs';
import { wallOf } from '../houses.mjs';
import { genrank, idx, linkOf, owners, recordOf, site, WEEK } from './context.mjs';
import { building } from './homes.mjs';
import { openUnit } from './parts.mjs';

const LEAST = 6; // 이만큼 채우는 회사만 싣는다
const found = owners
  .map((owner) => ({ owner, ...course(site.hours, owner.id, owners, idx) }))
  .filter((d) => d.list.length >= LEAST)
  .sort((a, b) => b.list.length - a.list.length || b.rest.length - a.rest.length);
const urlOf = (d) => (d === found[0] ? '/day/' : `/day/${d.owner.id}/`);
const names = (d) => d.list.map((x) => x.who);
/** 고르게 여섯만 */
const six = (d) => {
  const all = names(d);
  return Array.from({ length: 6 }, (_, i) => all[Math.round((i * (all.length - 1)) / 5)]);
};
const share = (d, title) => ({ title, names: six(d), houses: [{ id: d.owner.id, names: names(d) }], open: true });

/** 그 시각을 가리키는 시계 */
function dial(t) {
  const [h, m] = t.split(':').map(Number);
  if (Number.isNaN(h)) return '';
  const hand = (turn, long) =>
    `M12 12L${(12 + long * Math.sin(turn * 2 * Math.PI)).toFixed(1)} ${(12 - long * Math.cos(turn * 2 * Math.PI)).toFixed(1)}`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4"/><path d="${hand(((h % 12) + m / 60) / 12, 4.6)}${hand(m / 60, 7.4)}"/></svg>`;
}

function hour({ t, act, ask, name, who }, i, look) {
  const light = sky(t);
  const linked = (n, text = n) => {
    const to = ask.gr[n] ? genrank.brand(ask.gr[n]) : recordOf(n);
    return to ? `<a href="${to}">${esc(text)}</a>` : esc(text);
  };
  const others = ask.top.map((n) => `<li${n === name ? ' class="me"' : ''}>${linked(n)}</li>`);
  return `<li${light.dark ? ' class="dark"' : ''} style="--sky:${light.sky}"><div class="front">${knob(who, 'd' + i, look.get(who))}</div>
<div class="hour"><p class="t">${dial(t)}${clockText(t)}</p><p class="did">${esc(act)}</p>
<p><q><a href="${genrank.question(ask.slug)}">${esc(ask.text)}</a></q><br>AI 답 ${ask.answers}개 중 ${ask.n[name]}개가 ${linked(name, who)}${josa(who, '을', '를').slice(who.length)} 적었습니다</p></div>
<ol class="six" aria-label="AI가 많이 적은 여섯 이름">${others.join('')}</ol></li>`;
}

function page(d) {
  const { owner, list, rest } = d;
  const first = d === found[0];
  const n = list.length;
  const look = cast([{ id: owner.id, names: names(d) }]);
  const from = clockText(list[0].t);
  const to = clockText(list.at(-1).t);
  const others = found.filter((x) => x !== d);
  const asked = new Set(site.hours.flatMap((h) => h.q.map((q) => q.slug))).size;
  const all = `${names(d).slice(0, 5).join(', ')} 등 문 ${n}개`;
  return {
    url: urlOf(d),
    title: first ? 'AI 말대로 보낸 하루' : `${owner.name} 이름으로 보낸 하루`,
    desc: first
      ? `아침부터 밤까지 AI가 많이 적은 이름에서 하나씩 골랐더니 ${josa(all, '이', '가')} 한집입니다. 시간마다 문을 두드려 보세요.`
      : `AI가 많이 적은 이름 가운데 ${owner.name} 이름만 골라 ${from}부터 ${to}까지 채웠습니다. ${josa(all, '이', '가')} 한집입니다.`,
    trail: first ? undefined : [['AI 말대로 보낸 하루', '/day/']],
    og: `/og/day${first ? '' : '-' + owner.id}.png`,
    share: share(d, first ? '아침부터 밤까지 한집' : `${owner.name} 하루`),
    data: { owners: [owner], links: Object.fromEntries(names(d).map((x) => [x, linkOf(x)])) },
    body: `<section class="first"><h1>${first ? 'AI 말대로 보낸 하루' : `${esc(owner.name)} 이름으로<br>보낸 하루`}</h1>
<p class="lead">${
      first
        ? `${from}부터 ${to}까지, AI가 많이 적은 여섯 이름에서 시간마다 하나씩 골랐습니다. 문을 두드리면 주인이 대답합니다.`
        : `AI가 많이 적은 여섯 이름 가운데 ${esc(owner.name)} 이름만 골라 ${from}부터 ${to}까지 채웠습니다.`
    }</p>
<p class="src">출처: GenRank.com (${WEEK} 측정). 질문과 이름을 누르면 그 기록이 열립니다. <button class="link" data-sound>소리 끄기</button></p></section>
<ol class="hours" style="--wall:${wallOf(owner.id)}">${list.map((x, i) => hour(x, i, look)).join('')}</ol>
<div class="act day"><p id="tally" aria-live="polite">문 <b>0</b> 집 <b>0</b></p><button class="btn" id="open">하루 보내기</button><button class="btn line" id="knock">문 두드리기</button></div>
<div id="after" hidden><section class="first"><p class="count"><span>문은 ${num(n)}</span> <span>집은 <i>하나</i></span></p>
<p class="say">${from} ${esc(list[0].who)}부터 ${to} ${esc(list.at(-1).who)}까지 전부 ${esc(owner.name)} 집입니다.</p>
<p class="lead">시간마다 볼 질문을 정해 두고(모두 ${asked}개), AI가 많이 적은 여섯 이름 안에 ${esc(owner.name)} 이름이 있으면 하나를 골랐습니다. 같은 이름은 한 번만 썼습니다.${
      rest.length ? ` 고르지 않은 이름이 ${cnt(rest.length)} 개 더 있습니다: ${esc(rest.join(', '))}.` : ''
    }</p></section>
${building(owner, names(d), `/h/${owner.id}/`)}
<div class="bs"><button class="btn" data-share="${first ? 'AI 말대로 보낸 하루' : esc(owner.name) + ' 이름으로 보낸 하루'}: 문 ${n}개가 한집">이 하루 보내 주기</button><a class="btn line" href="/h/${owner.id}/">${esc(owner.name)} 집 보기</a></div></div>
<noscript><p class="lead">문 ${n}개가 모두 ${esc(owner.name)} 집입니다. <a href="/h/${owner.id}/">${esc(owner.name)} 이름 전부 보기</a></p></noscript>
<section><h2>다른 집 하루</h2><ul class="chips">${others.map((x) => `<li><a class="chip" href="${urlOf(x)}">${esc(x === found[0] ? 'AI 말대로 보낸 하루' : x.owner.name)}<small>문 ${x.list.length}</small></a></li>`).join('')}</ul></section>`,
  };
}

export const everyday = () => found.map(page);

/** 첫 화면에 싣는 줄: 하루 가운데 문 여섯을 연 모습 */
export function glimpse() {
  const d = found[0];
  if (!d) return '';
  const row = six(d);
  const look = cast([{ id: d.owner.id, names: names(d) }]);
  const when = new Map(d.list.map((x) => [x.who, x.t]));
  const doors = row.map(
    (n, i) =>
      `<div>${openUnit(n, 'y' + i, look, linkOf(n))}<p>${clockText(when.get(n)).replace(/ \d+분$/, '')}</p></div>`,
  );
  return `<section><h2>AI 말대로 보낸 하루, 문은 ${num(d.list.length)} 집은 하나</h2>
<p class="lead">AI가 많이 적은 여섯 이름 안에서만 골라도 ${clockText(d.list[0].t)}부터 ${clockText(d.list.at(-1).t)}까지 전부 ${esc(d.owner.name)}일 수 있습니다.</p>
<div class="row-doors same" style="--wall:${wallOf(d.owner.id)}">${doors.join('')}</div>
<div class="bs"><a class="btn line" href="/day/">하루 보내기</a></div></section>`;
}
