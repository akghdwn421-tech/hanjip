// 분야별 골목과 골목 전부
import { escape as esc, josa, many } from '../core.mjs';
import { genrank, linkOf, ordered, owners, site, WEEK } from './context.mjs';
import { legend, recorded, signs, windows } from './parts.mjs';

const inArea = (key) => ordered.filter((a) => a.cat === key);
const areas = site.cats.filter((c) => inArea(c.key).length);

function page(area) {
  const here = inArea(area.key);
  const top = area.top.map(({ id, answers }) => {
    const o = owners.find((x) => x.id === id);
    const names = Object.entries(site.homes[id].names)
      .sort((a, b) => b[1] - a[1])
      .map(([n]) => n);
    return `<li><b><a href="/h/${id}/">${esc(o.name)}</a></b><span>답 ${answers}개<small>${esc(names.slice(0, 6).join(', '))}</small></span></li>`;
  });
  const lead = area.twin
    ? `질문 ${area.questions}개 가운데 ${area.twin}개에서, AI 답에 가장 많이 나온 여섯 이름 안에 같은 회사가 둘 이상 있었습니다.`
    : `질문 ${area.questions}개 모두 AI 답에 가장 많이 나온 여섯 이름이 서로 다른 회사였습니다.`;
  return {
    url: `/c/${area.key}/`,
    title: `${area.name}: AI 추천 속 같은 회사`,
    desc: `${area.name} 분야에서 AI가 추천한 이름을 회사로 다시 세었습니다. ${lead}`,
    og: `/og/c-${area.key}.png`,
    trail: [['골목 전부', '/alleys/']],
    share: { title: `${area.name} 골목`, names: here[0].top, houses: here[0].houses },
    body: `<section class="first"><h1>${esc(area.name)} 골목</h1><p class="lead">${lead}</p>${legend}${signs(here)}
<p class="src">출처: <a href="${genrank.category(area.key)}">GenRank.com ${esc(area.name)} 순위</a> (${WEEK} 측정)</p></section>
<section><h2>이 분야 답에 가장 자주 나온 집</h2><p class="lead">답 ${area.answers}개 가운데 그 회사 이름이 하나라도 나온 답의 수입니다. 품질이나 판매 순위가 아닙니다.</p><ul class="rows">${top.join('')}</ul></section>`,
  };
}

export const categories = () => areas.map(page);

/** AI 답에 이름이 가장 여러 가지로 나온 회사 */
function manyDoors() {
  const top = owners
    .map((o) => ({ o, home: site.homes[o.id] }))
    .filter((x) => x.home)
    .sort((a, b) => Object.keys(b.home.names).length - Object.keys(a.home.names).length)
    .slice(0, 5);
  const rows = top.map(({ o, home }) => {
    const names = Object.entries(home.names).sort((a, b) => b[1] - a[1]);
    const few = names.slice(0, 7).map(([n]) => `<a href="${linkOf(n)}">${esc(n)}</a>`);
    const top = names.slice(0, 3).map(([n]) => n);
    return `<li><b><a href="/h/${o.id}/">${esc(o.name)}</a><small>이름 ${names.length}개</small></b><span>${few.join(', ')}${names.length > 7 ? ` 외 ${names.length - 7}개` : ''}<small>GenRank.com 기록: ${recorded(top)}</small></span></li>`;
  });
  return `<ul class="rows">${rows.join('')}</ul>`;
}

export function all() {
  const groups = areas.map(
    (c) => `<div class="area"><h2><a href="/c/${c.key}/">${esc(c.name)}</a></h2>${signs(inArea(c.key))}</div>`,
  );
  return {
    url: '/alleys/',
    title: '골목 전부',
    desc: `AI에게 물은 질문 ${many(site.questions)}개 가운데 ${site.twin}개에서, 가장 많이 적힌 여섯 이름 안에 같은 회사가 둘 이상 있었습니다.`,
    og: '/og/alleys.png',
    share: {
      title: `질문 ${many(site.questions)}개 중 ${site.twin}개에 한집`,
      names: ordered[0].top,
      houses: ordered[0].houses,
      open: true,
    },
    body: `<section class="first"><h1>골목 전부</h1><p class="lead">질문 ${many(site.questions)}개 가운데 ${site.twin}개에 한집이 있습니다. 표지판의 숫자는 AI 답에 가장 많이 나온 이름의 수와 그 이름들의 회사 수입니다.</p>${legend}
<div class="find"><label class="sr" for="filter">찾는 물건</label><input id="filter" autocomplete="off" placeholder="선크림, 캐리어, 증권사"></div>
<p class="lead" id="none" hidden>그런 골목이 없습니다. <a href="/check/">이름을 직접 넣어</a> 세어 보실 수 있습니다.</p>
${groups.join('')}</section>
<section><h2>문이 가장 많은 집</h2>
<p class="lead">AI가 따로따로 적은 이름을 회사로 묶었습니다. ${josa(owners.length + '개 회사', '을', '를')} 찾아 두었습니다.</p>
${manyDoors()}</section>
${windows()}`,
  };
}
