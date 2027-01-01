// 또 만나면 끝: 하루마다 놀이 한 판, 셈한 결과, 모든 질문. 출근하는 날은 첫 화면(/)에 있고 나머지는 /walk/ 아래에 있다
import { calendar, folk, heaven, lanes, wall } from '../board.mjs';
import { and, escape as esc, josa, num, solo } from '../core.mjs';
import { clockText, sky } from '../day.mjs';
import { cast } from '../doors.mjs';
import { nick, wardrobe } from '../folk.mjs';
import { lights, size, town } from '../town.mjs';
import { favorite, middle, odds, path, week } from '../walk.mjs';
import { genrank, linkOf, ownerOf, site, TODAY, WEEK } from './context.mjs';
import { unit } from './parts.mjs';

const RUNS = 100000; // 길을 이만큼 새로 뽑아 하루를 보내 본다
const of100 = (n) => Math.round((n / RUNS) * 100);
/** 이름 뒤에 붙을 조사만 */
const tail = (word, withFinal, without) => josa(word, withFinal, without).slice(word.length);
const URLS = { work: '/' };
/** 하루마다 제목 아래에 적을 말 */
const LEAD = {
  trip: '캐리어를 닫는 새벽부터 숙소에 눕는 밤까지, AI가 추천한 문만 두드립니다.',
  kid: '첫 기저귀를 가는 아침부터 아이가 잠든 밤까지, AI가 추천한 문만 두드립니다.',
};

/** 하루: 놀이에 넘길 자료(play), 아무 문이나 두드린 셈(any), AI 마다 셈(each) */
const days = site.walks.map(({ id, name, hours }) => {
  const names = [...new Set(hours.flatMap((h) => h.q.flatMap((q) => q.names)))];
  const homes = Object.fromEntries(names.map((n) => [n, ownerOf(n)?.id || solo(n)]));
  const who = Object.fromEntries(names.filter(ownerOf).map((n) => [homes[n], ownerOf(n).name]));
  const links = Object.fromEntries(names.filter(linkOf).map((n) => [n, linkOf(n)]));
  // 회사 표에 없는 이름은 저 혼자 한 집이다
  const owner = (home) => {
    const name = who[home] || names.find((n) => homes[n] === home);
    const to = who[home] ? `/h/${home}/` : links[name];
    return to ? `<a href="${to}">${esc(name)}</a>` : esc(name);
  };
  const linked = (n) => (links[n] ? `<a href="${links[n]}">${esc(n)}</a>` : esc(n));
  /** 가장 자주 끝난 까닭: 어느 두 문의 주인이 같았는지 */
  const cause = ({ home, first, last, n }) => {
    const [[a, before], [b, name]] = [first, last];
    const [then, now] = [a, b].map((i) => clockText(hours[i].t));
    const doors =
      before === name
        ? `${josa(then, '과', '와')} ${now}에 둘 다 ${linked(name)}`
        : `${then} ${linked(before)}${tail(before, '과', '와')} ${now} ${linked(name)}${tail(name, '이', '가')} 둘 다 ${owner(home)}`;
    return `${doors} (${of100(n)}번)`;
  };
  const try100 = (choose) => {
    const { ends, whom, pairs } = odds((i) => path(hours, i), homes, RUNS, choose);
    const often = Object.entries(whom)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([home, n]) => ({ n: of100(n), a: owner(home) }))
      .filter(({ n }) => n);
    return { ends, night: of100(ends.at(-1)), end: middle(ends), often, why: pairs[0] && cause(pairs[0]) };
  };
  return {
    play: {
      id,
      name,
      url: URLS[id] || `/walk/${id}/`,
      week: WEEK.replace(/^\d+년 /, ''),
      hours,
      homes,
      who,
      links,
      ais: site.ais,
    },
    asks: hours.reduce((s, h) => s + h.q.length, 0),
    any: try100(),
    each: site.ais
      .map((_, ai) => ({ ai, ...try100((ask) => favorite(ask, ai)) }))
      .sort((a, b) => b.night - a.night || b.end - a.end),
  };
});
export const work = days[0];
const lostOf = (day) => 100 - day.any.night;

/** 다른 하루로 가는 줄 */
const chips = (now) =>
  `<ul class="pick" aria-label="하루 고르기">${days
    .map(
      ({ play: { name, url } }) =>
        `<li><a class="chip" href="${url}"${url === now ? ' aria-current="page"' : ''}>${esc(name)}</a></li>`,
    )
    .join('')}</ul>`;

/** 놀이 한 판과 이번 주 길. head 는 제목과 한 줄이다. 읽지 않고도 두드릴 수 있게 문을 바로 아래에 세운다 */
export function game(day, head) {
  const { play, any } = day;
  const { hours, homes, url } = play;
  const steps = path(hours, TODAY);
  return `${wardrobe(site.ais)}<div id="head">${head}
<p class="say" id="from" hidden></p></div>
<div class="walk hint" style="--sky:${sky(hours[0].t).sky}"><div class="sky">${heaven(steps, 0)}</div>
<div class="scene" style="--m:6">${wall(steps[0], 0, play)}</div></div>
<button class="btn" id="ear" hidden>폰 두드려 열기</button>
${folk(site.ais)}
<div class="told"><p id="told" aria-live="polite">문을 누르면 그 이름의 주인 회사가 대답합니다.</p><div><button class="btn line" id="spy" hidden>엿듣기 <small>3번 남음</small></button><button class="link" data-sound>소리 끄기</button></div></div>
<div id="met" hidden><p>만난 주인</p><ul></ul></div>
<div id="result" hidden></div>
<noscript><p class="lead">이 놀이는 자바스크립트를 켜야 할 수 있습니다. <a href="/walk/">놀이에 쓰는 질문과 이름</a>은 그대로 보실 수 있습니다.</p></noscript>
<section class="daily"><h2>길은 0시마다 바뀝니다</h2>
<p class="lead" id="streak">내일 0시에 새 길이 열립니다. 같은 날에는 누구나 같은 길을 걷습니다.</p>
<ol class="week" id="week" aria-label="이번 주 길">${calendar(week(hours, homes, TODAY), { date: TODAY, steps }, play)}</ol>
<p class="src">걸은 날에는 불이 켜집니다. 지난 문을 누르면 그날 길을 걷고, 그 앞에 선 AI가 그날 가장 멀리 갔습니다. 아무 문이나 두드리면 밤까지 가는 날은 100번에 ${any.night}번입니다.</p>
<h2 class="next">이 동네 집 ${size(play)}곳에 불 켜기</h2>
<p class="lead" id="lights">${lights(play)}</p>
<ol class="town" id="town" aria-hidden="true">${town(play)}</ol>
<ul class="known" id="known" aria-label="불을 켠 집" hidden></ul>
${chips(url)}
<div class="bs"><button class="btn line" id="follow">AI 여섯만 보내기</button></div>
<p class="src" id="src">출처: GenRank.com (${WEEK} 측정). 문은 AI 답에 많이 나온 이름 가운데 주인을 확인한 여섯 곳입니다. 문 앞에 선 사람은 여섯 가운데 그 문을 가장 먼저 적은 AI이고, 같은 길을 함께 걷습니다. 둘째 시간부터는 엿듣기를 누르고 문에 귀를 대 볼 수 있습니다. 휴대폰에서는 폰을 귀에 대면 안에서 하는 말이 들립니다. 처음 만나는 주인은 '누구세요?', 아까 만난 주인은 '또 오셨어요?'라고 합니다. 표지판을 누르면 그 질문이 열립니다.</p></section>`;
}

/** 그 하루에 쓰는 질문마다 GenRank.com 기록으로 가는 줄. 접어 둔다 */
export const sources = ({ play: { name, hours }, asks }) => {
  const links = hours.flatMap(({ q }) => q.map((x) => `<a href="${genrank.question(x.slug)}">${esc(x.text)}</a>`));
  return `<details class="out"><summary class="link">${esc(name)}에 쓰는 GenRank.com 질문 ${asks}개</summary><p class="src">${links.join(', ')}</p></details>`;
};

/** AI 여섯은 보통 어디까지 가나 */
export function fate(day) {
  const { play, each, any } = day;
  const [best, last] = [each[0], each.at(-1)];
  const name = ({ ai }) => nick(site.ais[ai]);
  const hard = best.night < 50;
  const found = hard
    ? `밤까지 가장 자주 간 ${name(best)}도 100번에 ${best.night}번입니다.`
    : `밤까지 간 날은 ${josa(name(best), '이', '가')} 100번에 ${best.night}번으로 가장 많고, ${josa(name(last), '이', '가')} ${last.night}번으로 가장 적습니다.`;
  return `<section><h2>${hard ? '어느 AI 말만 따라도 같은 회사를 또 만납니다' : '어느 AI를 따라가느냐에 따라 끝나는 시각이 다릅니다'}</h2>
<p class="lead">길을 10만 번 새로 뽑아 ${esc(play.name)}을 보내 보았습니다. AI마다 여섯 문 가운데 가장 먼저 적은 문만 두드리게 하고, 보통 끝나는 시각에 세웠습니다. ${found}</p>
${lanes(each, play.hours, site.ais)}
<p class="src">아무 문이나 두드리면 100번에 ${any.night}번 밤까지 갑니다. 이 놀이에 담은 질문 ${day.asks}개의 답(GenRank.com, ${WEEK} 측정)을 회사로 묶어 셈한 수이고, 어느 AI가 낫다는 뜻은 아닙니다.</p></section>`;
}

/** 시간마다 그때까지 끝나지 않은 하루가 100번에 몇 번인지. 밤으로 갈수록 집이 낮아진다 */
function skyline({ play: { hours }, any: { ends } }) {
  // 시각을 적을 집 다섯. 글자가 겹치지 않게 떨어뜨리고, 분이 붙지 않은 시각을 고른다
  const sharp = hours.flatMap(({ t }, i) => (t.endsWith(':00') ? [i] : []));
  const near = (at) => sharp.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a));
  const tick = new Set([0, 1, 2, 3, 4].map((i) => near((i * (hours.length - 1)) / 4)));
  let ended = 0;
  const homes = hours.map(({ t }, i) => {
    ended += ends[i];
    const left = of100(RUNS - ended);
    const { sky: color, dark } = sky(t);
    const kind = [tick.has(i) && 'tick', dark && 'dark'].filter(Boolean).join(' ');
    return `<li${kind ? ` class="${kind}"` : ''} style="--sky:${color};--n:${left}"><span>${clockText(t)}</span><b>${left}<small>번</small></b><i></i></li>`;
  });
  return `<ol class="skyline">${homes.join('')}</ol>`;
}

const chance = (day) => `<section><h2>아무 문이나 두드리면 100번에 ${lostOf(day)}번은 또 만납니다</h2>
<p class="lead">${esc(day.play.name)}을 10만 번 보내 보고, 시간마다 아직 끝나지 않은 날을 세었습니다.</p>
${skyline(day)}
<p class="src">자주 또 만난 주인: ${and(day.any.often.map((x) => `${x.a}(${x.n}번)`))}. 이 사이트가 GenRank.com 답을 회사로 묶어 셈한 수입니다.</p></section>`;

/** 시간마다 뽑힐 수 있는 질문과 문 여섯 */
function asked({ play: { name, hours, links }, asks }) {
  const linked = (n) => (links[n] ? `<a href="${links[n]}">${esc(n)}</a>` : esc(n));
  const rows = hours.map(({ t, do: act, q }) => {
    const list = q.map(
      ({ slug, text, names }) =>
        `<a href="${genrank.question(slug)}">${esc(text)}</a><small>${names.map(linked).join(', ')}</small>`,
    );
    return `<li><b>${clockText(t)}<small>${esc(act)}</small></b><span>${list.join('')}</span></li>`;
  });
  return `<section><h2>${esc(name)}에 두드리는 문</h2>
<p class="lead">시간 ${num(hours.length)} 칸에 질문 ${asks}개를 나눠 두고, 길마다 한 칸에 하나씩 뽑습니다.</p>
<ul class="rows asked">${rows.join('')}</ul></section>`;
}

const hourText = (t) => clockText(t).replace(/ \d+분$/, '');
/** 하루에서 고른 문 여섯: 첫 화면과 공유 그림에 세운다 */
function sample({ play: { hours } }) {
  const steps = path(hours, TODAY);
  return Array.from({ length: 6 }, (_, i) => steps[Math.round((i * (steps.length - 1)) / 5)]);
}
const share = (day, title) => {
  const row = sample(day);
  const names = row.map((s) => s.ask.names[0]);
  const times = row.map(({ t }) => ({ ...sky(t), at: hourText(t) }));
  return { title, names, houses: names.map((n, i) => ({ id: 'w' + i, names: [n] })), times };
};

/** 하늘빛이 다른 문 여섯 */
function skies(day) {
  const row = sample(day);
  const look = cast(row.map((s) => ({ id: 'w' + s.t, names: [s.ask.names[0]] })));
  const doors = row.map(({ t, ask }, i) => {
    const { sky: color, dark } = sky(t);
    const id = day.play.id + i;
    return `<div${dark ? ' class="dark"' : ''} style="--sky:${color}">${unit(ask.names[0], id, look, { state: ' ' })}<p>${hourText(t)}</p></div>`;
  });
  return `<div class="row-doors skies">${doors.join('')}</div>`;
}

/** 다른 쪽에 싣는 줄 */
export const invite = (day = work) => `<section><h2>${esc(day.play.name)}, 또 만나면 끝</h2>
<p class="lead">시간마다 문 하나를 두드리며 하루를 보냅니다. 한 번 만난 주인을 또 만나면 끝입니다. 아무 문이나 두드리면 밤까지 가는 날은 100번에 ${day.any.night}번입니다.</p>
${skies(day)}
<div class="bs"><a class="btn" href="${day.play.url}">하루 시작하기</a></div></section>`;

const title = ({ play }) => `${play.name}, 같은 회사를 또 만나면 끝`;
const desc = (day) =>
  `${LEAD[day.play.id]} 한 번 만난 회사를 또 만나면 끝입니다. AI 여섯도 같은 길을 걷습니다. 아무 문이나 두드리면 100번에 ${lostOf(day)}번은 하루를 다 보내지 못합니다.`;

const one = (day) => ({
  url: day.play.url,
  title: title(day),
  desc: desc(day),
  trail: [['또 만나면 끝', '/walk/']],
  og: `/og/walk-${day.play.id}.png`,
  share: share(day, title(day)),
  data: day.play,
  walk: true,
  body: `${game(day, `<h1>${esc(day.play.name)}<br>같은 회사를 또 만나면 끝</h1>\n<p class="lead">${LEAD[day.play.id]}</p>`)}
${fate(day)}
${chance(day)}
${asked(day)}
${days
  .filter((d) => d !== day)
  .map(invite)
  .join('\n')}`,
});

/** 하루 전부와 놀이에 쓰는 질문 */
const every = () => ({
  url: '/walk/',
  title: '또 만나면 끝',
  desc: `시간마다 AI가 추천한 문 하나를 두드리며 하루를 보냅니다. 한 번 만난 회사를 또 만나면 끝입니다. ${and(days.map((d) => d.play.name))} 가운데 고를 수 있습니다. 놀이에 쓰는 질문은 모두 ${days.reduce((s, d) => s + d.asks, 0)}개입니다.`,
  og: '/og/walk.png',
  share: share(work, '또 만나면 끝'),
  body: `<div id="head"><h1>또 만나면 끝</h1>
<p class="lead">아침부터 밤까지 시간마다 문 하나만 두드립니다. 한 번 만난 주인을 또 만나면 그 자리에서 하루가 끝납니다. AI 여섯도 여섯 문 가운데 저마다 가장 먼저 적은 문을 두드리며 같은 길을 걷습니다.</p></div>
${days.map(invite).join('\n')}
${fate(work)}
${chance(work)}
${asked(work)}
<section><h2>길을 뽑는 방법</h2>
<p class="lead">날짜로 시간마다 질문을 하나씩 고릅니다. 자정마다 길이 바뀌고, 같은 날에는 누구나 같은 길을 걷습니다. 문은 AI 답에 많이 나온 이름 가운데 주인을 확인한 여섯 곳이고, 문을 닫은 곳과 두 회사가 반씩 가진 곳은 뺐습니다.</p>
<div class="bs"><a class="btn line" href="/day/">한 회사 이름만으로 보낸 하루</a></div></section>`,
});

export const walks = () => [every(), ...days.slice(1).map(one)];
/** 첫 화면의 공유 그림 */
export const card = () => share(work, '이름이 달라도 같은 회사면 끝');
export { lostOf };
