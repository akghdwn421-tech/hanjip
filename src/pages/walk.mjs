// 또 만나면 끝(/walk/): 시간마다 문 하나를 두드리는 놀이. 첫 시간, 셈한 결과, 모든 질문을 글로 싣는다
import { heaven, wall } from '../board.mjs';
import { and, cnt, escape as esc, key, num } from '../core.mjs';
import { clockText, sky } from '../day.mjs';
import { cast } from '../doors.mjs';
import { odds, path } from '../walk.mjs';
import { genrank, linkOf, ownerOf, site, TODAY, WEEK } from './context.mjs';
import { unit } from './parts.mjs';

const hours = site.walk;
const names = [...new Set(hours.flatMap((h) => h.q.flatMap((q) => q.names)))];
const homes = Object.fromEntries(names.map((n) => [n, ownerOf(n)?.id || 'solo-' + key(n)]));
const who = Object.fromEntries(names.filter(ownerOf).map((n) => [homes[n], ownerOf(n).name]));
const links = Object.fromEntries(names.filter(linkOf).map((n) => [n, linkOf(n)]));
const end = clockText(hours.at(-1).t);

// 길을 10만 번 새로 뽑아 하루를 보내 본다
const RUNS = 100000;
const of100 = (n) => Math.round((n / RUNS) * 100);
const any = odds((i) => path(hours, i), homes, RUNS);
const first = odds(
  (i) => path(hours, i),
  homes,
  RUNS,
  (list) => list[0],
);
const lost = of100(RUNS - any.ends.at(-1));
const led = of100(RUNS - first.ends.at(-1));

/** 시간마다 그때까지 끝나지 않은 하루가 100번에 몇 번인지. 밤으로 갈수록 집이 낮아진다 */
const TICKS = ['07:00', '08:00', '12:00', '17:00', '20:00', '23:00'];
function skyline() {
  let ended = 0;
  const homes = hours.map(({ t }, i) => {
    ended += any.ends[i];
    const left = of100(RUNS - ended);
    const { sky: color, dark } = sky(t);
    const kind = [TICKS.includes(t) && 'tick', dark && 'dark'].filter(Boolean).join(' ');
    return `<li${kind ? ` class="${kind}"` : ''} style="--sky:${color};--n:${left}"><span>${clockText(t)}</span><b>${left}<small>번</small></b><i></i></li>`;
  });
  return `<ol class="skyline">${homes.join('')}</ol>`;
}

const often = Object.entries(any.whom)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 3)
  .map(([id, n]) => `<a href="/h/${id}/">${esc(who[id])}</a>(${of100(n)}번)`);

/** 시간마다 뽑힐 수 있는 질문과 문 여섯 */
const asked = () =>
  hours
    .map(({ t, do: act, q }) => {
      const list = q.map(
        ({ slug, text, names: six }) =>
          `<a href="${genrank.question(slug)}">${esc(text)}</a><small>${six.map((n) => (links[n] ? `<a href="${links[n]}">${esc(n)}</a>` : esc(n))).join(', ')}</small>`,
      );
      return `<li><b>${clockText(t)}<small>${esc(act)}</small></b><span>${list.join('')}</span></li>`;
    })
    .join('');

const steps = path(hours, TODAY);
const day = steps.filter((_, i) => i % 3 === 1).slice(0, 6); // 첫 화면과 공유 그림에 세울 문

export function walk() {
  return {
    url: '/walk/',
    title: '또 만나면 끝, 같은 회사를 피해 보내는 하루',
    desc: `아침부터 밤까지 시간마다 AI가 많이 적은 여섯 이름 가운데 문 하나만 두드립니다. 한 번 만난 주인을 또 만나면 끝입니다. 아무 문이나 두드리면 100번에 ${lost}번은 하루를 다 보내지 못합니다.`,
    og: '/og/walk.png',
    share: {
      title: '또 만나면 끝',
      names: day.map((s) => s.ask.names[0]),
      houses: day.map((s, i) => ({ id: 'w' + i, names: [s.ask.names[0]] })),
    },
    data: { hours, homes, who, links },
    body: `<div id="head"><h1>또 만나면 끝</h1>
<p class="lead">아침부터 밤까지 시간마다 문 하나만 두드립니다. 한 번 만난 주인을 또 만나면 그 자리에서 하루가 끝납니다.</p>
<p class="say" id="from" hidden></p></div>
<div class="walk" style="--sky:${sky(hours[0].t).sky}"><div class="sky">${heaven(steps, 0)}</div>
<div class="scene" style="--m:6">${wall(steps[0], 0, homes)}</div></div>
<div class="told"><p id="told" aria-live="polite">두드릴 문을 하나 고르세요.</p><button class="link" data-sound>소리 끄기</button></div>
<div id="met" hidden><p>만난 주인</p><ul></ul></div>
<div id="result" hidden></div>
<div class="bs"><button class="btn line" id="follow">AI가 가장 많이 적은 문만 두드리기</button></div>
<noscript><p class="lead">이 놀이는 자바스크립트를 켜야 할 수 있습니다. 아래 질문과 이름은 그대로 보실 수 있습니다.</p></noscript>
<p class="src" id="src">출처: GenRank.com (${WEEK} 측정). 문은 AI가 많이 적은 이름 가운데 주인을 확인한 여섯 곳입니다. 표지판을 누르면 그 질문이 열립니다.</p>
<section><h2>아무 문이나 두드리면 100번에 ${lost}번은 또 만납니다</h2>
<p class="lead">길을 10만 번 새로 뽑아 하루를 보내 보고, 시간마다 아직 끝나지 않은 날을 세었습니다. AI가 가장 많이 적은 이름만 두드려도 100번에 ${led}번은 같은 회사를 또 만납니다.</p>
${skyline()}
<p class="src">자주 또 만난 주인: ${and(often)}. 이 사이트가 GenRank.com 답을 회사로 묶어 셈한 수입니다.</p></section>
<section><h2>시간마다 두드리는 문</h2>
<p class="lead">시간 ${num(hours.length)} 칸에 질문 ${hours.reduce((s, h) => s + h.q.length, 0)}개를 나눠 두고, 길마다 한 칸에 하나씩 뽑습니다. 자정마다 길이 바뀌고, 같은 날에는 모두 같은 길을 걷습니다.</p>
<ul class="rows asked">${asked()}</ul>
<div class="bs"><a class="btn line" href="/day/">한 회사 이름만으로 보낸 하루</a></div></section>`,
  };
}

/** 첫 화면에 싣는 줄: 하늘빛이 다른 문 여섯 */
export function invite() {
  const look = cast(day.map((s) => ({ id: 'w' + s.t, names: [s.ask.names[0]] })));
  const doors = day.map(({ t, ask }, i) => {
    const { sky: color, dark } = sky(t);
    return `<div${dark ? ' class="dark"' : ''} style="--sky:${color}">${unit(ask.names[0], 'k' + i, look, { state: ' ' })}<p>${clockText(t).replace(/ \d+분$/, '')}</p></div>`;
  });
  return `<section><h2>또 만나면 끝</h2>
<p class="lead">시간마다 문 하나만 두드리며 하루를 보내 보세요. 한 번 만난 주인을 또 만나면 끝입니다. ${end}까지 가는 날은 100번에 ${cnt(of100(any.ends.at(-1)))} 번입니다.</p>
<div class="row-doors skies">${doors.join('')}</div>
<div class="bs"><a class="btn" href="/walk/">하루 시작하기</a></div></section>`;
}
