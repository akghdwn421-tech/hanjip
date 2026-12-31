// 여러 쪽에 나오는 조각: 문, 골목 장면, 표지판, 창문 그림, 이사 소식
import { cnt, escape as esc, find, group, many } from '../core.mjs';
import { cast, door, knob } from '../doors.mjs';
import {
  alleys,
  genrank,
  idx,
  linkOf,
  oldOf,
  ordered,
  ownerOf,
  owners,
  recordOf,
  shutOf,
  site,
  WEEK,
} from './context.mjs';

/** 문 하나. to 가 있으면 누르면 가는 링크, 없으면 두드리는 단추가 된다 */
export function unit(name, id, look, { to, state = '', note } = {}) {
  if (!to && !state) return knob(name, id, look.get(name), note);
  const inner = door({ name, ...look.get(name), id, note });
  return to
    ? `<a class="unit${state}" href="${to}" data-name="${esc(name)}">${inner}</a>`
    : `<span class="unit${state}">${inner}</span>`;
}

/** 이미 열려 있는 문. 없어진 이름이면 종이가 붙은 채 닫혀 있다. paper 를 주면 이름만 바뀐 곳에도 붙인다 */
export function openUnit(name, id, look, to, paper) {
  const note = paper || shutOf([name])[name];
  return unit(name, id, look, { to, note, state: note ? ' shut' : ' open' });
}

/** 두드리고 여는 장면. 담에 붙은 표지판이 AI 에게 한 질문이고, 누르면 GenRank.com 의 그 질문이 열린다 */
export function street(alley) {
  const look = cast(alley.houses);
  const units = alley.top.map((n, i) => unit(n, 'u' + i, look, { note: alley.shut[n] }));
  return `<div class="scene" data-play style="--m:${alley.top.length}"><a class="road" href="${genrank.question(alley.slug)}" target="_blank" rel="noopener"><q>${esc(alley.text)}</q><small>AI가 많이 적은 ${cnt(alley.top.length)} 곳, GenRank.com ${WEEK.replace(/^\d+년 /, '')}</small></a><div class="street">${units.join('')}</div><div class="homes" hidden></div></div>`;
}

const color = (a) => (Object.keys(a.shut).length ? ' class="shut"' : a.twins ? '' : ' class="same"');
/** 표지판 줄 */
export const signs = (list) =>
  `<ul class="signs">${list
    .map(
      (a) =>
        `<li><a href="/q/${a.slug}/"${color(a)}>${esc(a.label)}<span>문 ${a.top.length} 집 ${a.homes}</span></a><small><a href="${genrank.question(a.slug)}" aria-label="GenRank.com 질문: ${esc(a.text)}">${esc(a.text)}</a></small></li>`,
    )
    .join('')}</ul>`;
export const legend =
  '<p class="legend"><span><i></i>한집이 있는 골목</span><span><i class="r"></i>없어진 집이 있는 골목</span><span><i class="g"></i>모두 다른 회사</span></p>';

/** 이 골목을 보고 나서 갈 곳: 같은 분야에서 하나, 다른 분야에서 하나 */
export function next(alley) {
  const rest = ordered.filter((a) => a !== alley && a.twins);
  const at = ordered.indexOf(alley);
  const near = rest.filter((a) => a.cat === alley.cat);
  const far = rest.filter((a) => a.cat !== alley.cat);
  return [near[at % (near.length || 1)], far[at % far.length]].filter(Boolean);
}

/** 장면 쪽이 브라우저에 넘기는 자료 */
export function sceneData(alley) {
  const names = [...alley.top, ...alley.more];
  const ids = new Set(names.map((n) => ownerOf(n)?.id));
  return {
    slug: alley.slug,
    label: alley.label,
    topic: alley.topic,
    week: site.week,
    top: alley.top,
    more: alley.more,
    shut: { ...shutOf(alley.more), ...alley.shut },
    old: alley.was,
    items: alley.item,
    links: Object.fromEntries(names.filter(linkOf).map((n) => [n, linkOf(n)])),
    records: Object.fromEntries(names.map((n) => [n, record(alley, n)]).filter(([, url]) => url)),
    owners: owners.filter((o) => ids.has(o.id)),
  };
}

/** 이 골목에 적힌 이름의 GenRank.com 기록 주소 */
const record = (alley, n) => (alley.gr[n] ? genrank.brand(alley.gr[n]) : recordOf(n));
/** 이름을 GenRank.com 기록으로 가는 링크로 바꾼다. 기록이 없으면 이름만 */
export const recorded = (names, find = recordOf) =>
  names.map((n) => (find(n) ? `<a href="${find(n)}">${esc(n)}</a>` : esc(n))).join(', ');

/** 장면과 그 둘레: 문이 한 말, 출처, 두드리는 단추. ask 는 처음에 적어 둘 안내, act 는 단추다 */
export const play = (alley, head, ask = ASK, act = ACT) => `<div id="head">${head}</div>
${street(alley)}
<div class="told"><p id="told" aria-live="polite">${ask}</p><button class="link" data-sound>소리 끄기</button></div>
${act}
<p class="src" id="src">출처: <a href="${genrank.question(alley.slug)}">GenRank.com 질문 원문</a>, <a href="${genrank.category(alley.cat)}">${esc(alley.catName)} 순위</a>, 이름별 기록 ${recorded(alley.top, (n) => record(alley, n))} (${WEEK} 측정)</p>
<div id="result" hidden></div>`;
const ASK = '두드리면 주인이 대답합니다. <b>목소리가 같으면 한집입니다.</b>';
const ACT =
  '<div class="act"><button class="btn" id="knock">문 두드리기</button><button class="btn line" id="open">모두 열기</button></div>';

/** 한 회사의 이름을 둘 이상 적은 답이 그 사실도 알려 주었는지 */
function told({ by }) {
  const twice = by.filter((b) => b.twice).length;
  const knew = by.filter((b) => b.told).map((b) => esc(b.m));
  if (!twice) return '';
  const head = ` 한 회사의 이름을 둘 이상 적은 답은 ${twice}개이고, `;
  if (!knew.length) return `${head}같은 회사라는 말은 어디에도 없습니다.`;
  return `${head}같은 회사라고 알 수 있게 적은 AI는 ${knew.join(', ')}입니다.`;
}

const HUE = ['#a23d2a', '#24573f', '#213c68', '#6b4a2c', '#6d4a7a'];
/** AI 마다 적은 이름. 같은 회사는 같은 색 */
export function byModel(alley) {
  const rows = alley.by.map((answer) => {
    const houses = group(answer.names, owners, idx);
    const dots = answer.names.map((n) => {
      const house = houses.find((h) => h.names.includes(n));
      const two = house.names.length > 1;
      const style = two ? ` style="background:${HUE[houses.indexOf(house) % HUE.length]}"` : '';
      const text = oldOf(n)?.closed ? `<s>${esc(n)}</s>` : esc(n);
      const to = record(alley, n);
      return to
        ? `<a class="dot${two ? ' h' : ''}"${style} href="${to}">${text}</a>`
        : `<span class="dot${two ? ' h' : ''}"${style}>${text}</span>`;
    });
    return `<tr><th scope="row">${esc(answer.m)}<small>문 ${answer.names.length} 집 ${answer.homes}</small></th><td>${dots.join('')}</td></tr>`;
  });
  return `<section><h2>AI마다 적은 이름</h2>
<p class="lead">답 ${alley.answers}개에 나온 차례입니다. 색이 같으면 같은 회사입니다.${told(alley)} 이름을 누르면 GenRank.com의 그 이름 기록이 열립니다.</p>
<table>${rows.join('')}</table>
<p class="src">출처: <a href="${genrank.question(alley.slug)}">GenRank.com의 이 질문</a> (${WEEK} 측정)</p></section>`;
}

/** 창 하나가 답 하나. 한 회사를 두 번 적은 답에 불을 켠다 */
function building({ m, answers, twice }) {
  const wide = 24;
  const rows = Math.ceil(answers / wide);
  let dark = '';
  let lit = '';
  for (let i = 0; i < answers; i++) {
    const pane = `M${6 + (i % wide) * 9} ${8 + (rows - 1 - Math.floor(i / wide)) * 8}h6v5h-6z`;
    if (i < twice) lit += pane;
    else dark += pane;
  }
  const w = wide * 9 + 9;
  const h = rows * 8 + 12;
  return `<li><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(m)} 답 ${many(answers)}개 가운데 ${twice}개"><path d="M2 2h${w - 4}v${h - 2}H2z" fill="#7d6f63"/><path d="M0 0h${w}v4H0z" fill="#584d44"/><path d="${dark}" fill="#5f544b"/><path d="${lit}" fill="#ffd451"/></svg><b>${esc(m)}</b><span>${many(answers)}개 중 ${twice}개</span></li>`;
}
export function windows() {
  const twice = site.models.reduce((s, m) => s + m.twice, 0);
  const answers = site.models.reduce((s, m) => s + m.answers, 0);
  const worst = ordered.filter((a) => a.by.some((x) => x.twice)).slice(0, 5);
  return `<section><h2>AI 답 ${many(answers)}개 가운데 ${twice}개가 한 회사를 두 번 적었습니다</h2>
<p class="lead">창 하나가 답 하나입니다. 불 켜진 창은 주인이 같은 이름을 둘 이상 다른 곳처럼 적은 답입니다. 같은 회사라고 알아챌 말이 한마디라도 있는 답은 ${site.models.reduce((s, m) => s + m.told, 0)}개입니다. 이름만 봐도 한 회사인 경우(KT와 KT M모바일)는 세지 않았습니다. <a href="/versus/">비교하라더니 한집</a></p>
<ul class="blocks">${site.models.map(building).join('')}</ul>
<p class="src">그런 답이 나온 GenRank.com 질문: ${worst.map((a) => `<a href="${genrank.question(a.slug)}">${esc(a.label)}</a>`).join(', ')} 등 (질문 ${many(site.questions)}개, ${WEEK} 측정). 회사로 묶어 센 수는 이 사이트의 계산입니다.</p></section>`;
}

/** 이사 소식 줄 */
export const moveList = (list) =>
  `<ul class="moves">${list
    .map((m) => {
      const title = m.h ? `<a href="/h/${m.h}/">${esc(m.t)}</a>` : esc(m.t);
      const source = `<a href="${esc(m.u)}" target="_blank" rel="noopener">${esc(m.by)}</a>`;
      return `<li><time datetime="${m.d}">${m.d.split('-').slice(0, 2).map(Number).join('. ')}</time><div><b>${title}</b><br>${esc(m.s)} ${source}</div></li>`;
    })
    .join('')}</ul>`;

/** 이름마다 몇 개의 답에 나왔는지 막대로. 수를 누르면 GenRank.com 기록으로 간다 */
export function bars(counts) {
  const list = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const most = list[0]?.[1] || 1;
  return `<ul class="bars">${list
    .map(([n, c]) => {
      const record = recordOf(n);
      const count = record ? `<a href="${record}" aria-label="GenRank.com의 ${esc(n)} 기록">${c}개</a>` : `${c}개`;
      return `<li><b><a href="${linkOf(n)}">${esc(n)}</a></b><i><u style="width:${Math.round((c / most) * 100)}%"></u></i><span>${count}</span></li>`;
    })
    .join('')}</ul>`;
}

/** 그 이름이 여섯 곳 안에 든 골목 */
export const alleysWith = (test) => alleys.filter((a) => a.top.some((n) => test(find(n, idx)?.n || n)));
