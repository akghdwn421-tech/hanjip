// 질문 하나가 골목 하나
import { cnt, escape as esc, josa } from '../core.mjs';
import { alleys, lastWeek, old } from './context.mjs';
import { story } from '../bits.mjs';
import { change } from '../keep.mjs';
import { byModel, next, play, recorded, sceneData, signs } from './parts.mjs';
import { quote, verdict, versusOf } from './versus.mjs';

/** 이 질문의 답에 나온 옛 이름 */
function oldHere(alley) {
  const list = old.filter((g) => g.at.some((q) => q.slug === alley.slug && q.un.length));
  if (!list.length) return '';
  const rows = list.map((g) => {
    const models = g.at.find((q) => q.slug === alley.slug).un;
    return `<li><b><a href="${g.href}">${esc(g.n)}</a></b><span>${esc(g.title)}. ${esc(josa(models.join(', '), '은', '는'))} 이 사실을 적지 않았습니다.</span></li>`;
  });
  return `<section><h2>이 골목에 남은 옛 이름</h2><ul class="rows">${rows.join('')}</ul></section>`;
}

/** 이 질문의 답이 비교하라며 적은 한집 */
function together(alley) {
  const list = versusOf(alley.slug);
  if (!list.length) return '';
  return `<section><h2>비교하라며 적은 한집</h2><p class="lead">${verdict(list[0])}</p>${list.map(quote).join('')}<p class="src"><a href="/versus/">비교하라더니 한집, 전부 보기</a></p></section>`;
}

/** 지난주 측정과 달라진 이름 */
function sinceLast(alley) {
  const last = lastWeek(alley.slug);
  if (!last) return '';
  const { come, left } = change(last.top, alley.top);
  if (!come.length && !left.length) return `<p class="src">여섯 이름이 지난번 측정(${last.week})과 같습니다.</p>`;
  const row = (title, names) => (names.length ? `<li><b>${title}</b><span>${esc(names.join(', '))}</span></li>` : '');
  return `<section><h2>지난번과 달라진 이름</h2><ul class="rows">${row('새로 들어온 이름', come)}${row('빠진 이름', left)}</ul><p class="src">${last.week} 측정과 견줌</p></section>`;
}

const page = (alley) => {
  const { label, top, homes } = alley;
  const items = Object.entries(alley.item).filter(([n]) => top.includes(n));
  const goods = items.length
    ? `<section><h2>AI가 적은 상품</h2><ul class="rows">${items.map(([n, item]) => `<li><b>${recorded([n])}</b><span>${esc(item)}</span></li>`).join('')}</ul></section>`
    : '';
  return {
    url: `/q/${alley.slug}/`,
    title: `${label} ${top.length}곳은 ${homes}개 회사`,
    desc: `AI에게 "${alley.text}"라고 물으면 나오는 ${josa(top.join(', '), '은', '는')} 회사로 세면 ${homes}곳입니다. ${story(alley.houses, alley.shut)}`,
    og: `/og/q-${alley.slug}.png`,
    trail: [[alley.catName, `/c/${alley.cat}/`]],
    data: sceneData(alley),
    share: { title: `${label} ${cnt(top.length)} 곳은 ${cnt(homes)} 집`, names: top, houses: alley.houses },
    body: `${play(alley, `<h1>${esc(label)} 골목</h1>`)}
<div id="after" hidden><section><h2>이 골목 지켜보기</h2><p class="lead">AI가 적는 이름은 매주 달라집니다. 지켜보기를 눌러 두고 다시 오시면 새로 들어온 이름과 빠진 이름을 보여 드립니다.</p><div class="bs"><button class="btn line" id="watch" aria-pressed="false">이 골목 지켜보기</button></div></section>
<section><h2>다음 문</h2>${signs(next(alley))}<p class="src"><a href="/today/">오늘의 골목</a>에서는 대답을 듣기 전에 한집을 맞혀 봅니다.</p></section></div>
${together(alley)}${oldHere(alley)}${sinceLast(alley)}${byModel(alley)}${goods}
<p class="src"><a href="/c/${alley.cat}/">${esc(alley.catName)} 골목 전부</a></p>
<noscript><p>${esc(story(alley.houses, alley.shut))}</p></noscript>`,
  };
};

export const questions = () => alleys.map(page);
