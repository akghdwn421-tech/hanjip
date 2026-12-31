// 비교하라더니 한집: AI 가 서로 견주어 보라며 적은 이름 가운데 주인이 같은 곳
import { and, escape as esc, josa, many } from '../core.mjs';
import { alleyOf, genrank, owners, site, WEEK } from './context.mjs';
import { building } from './homes.mjs';

const total = (k) => site.models.reduce((s, m) => s + m[k], 0);
const [twice, told] = [total('twice'), total('told')];
/** 한 회사의 이름을 둘 이상 적은 답과, 그 가운데 같은 회사라고 알아챌 말이 없는 답 */
export const silence = { answers: total('answers'), twice, told, silent: twice - told };

const homeOf = (id) => owners.find((o) => o.id === id);
/** 문장 속에서 주인이 같은 이름을 굵게 */
function marked({ t, id, names }) {
  const forms = homeOf(id)
    .members.filter((m) => names.includes(m.n))
    .flatMap((m) => [m.n, ...(m.a || [])])
    .map((x) => esc(x.replace(/\*$/, '')))
    .sort((a, b) => b.length - a.length)
    .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return esc(t).replace(new RegExp(forms.join('|'), 'gi'), '<b>$&</b>');
}
/** AI 가 적은 문장 하나 */
export const quote = (v) =>
  `<blockquote>${marked(v)}<cite>${esc(v.m)}, <a href="${genrank.question(v.slug)}">GenRank.com 질문 원문</a></cite></blockquote>`;
/** 아고다, 부킹닷컴은 둘 다 부킹홀딩스 집입니다. 회사 이름이 곧 상표면 호갱노노도 직방 집입니다 */
export function verdict({ names, id }) {
  const { name } = homeOf(id);
  const rest = names.filter((n) => n !== name);
  if (rest.length < names.length) return `${esc(rest.join(', '))}도 ${esc(name)} 집입니다.`;
  return `${esc(josa(names.join(', '), '은', '는'))} ${names.length > 2 ? '셋 다' : '둘 다'} ${esc(name)} 집입니다.`;
}
export const versusOf = (slug) => site.versus.filter((v) => v.slug === slug);

/** 주인이 같은 이름끼리 모은다 */
const pairs = [...new Set(site.versus.map((v) => v.id))].map((id) => site.versus.filter((v) => v.id === id));
function pair(list) {
  const [first] = list;
  const alley = alleyOf.get(first.slug);
  const title = first.names.map(esc).join(', ');
  return `<section class="pair"><div><h2>${title}</h2><p class="lead">${verdict(first)}</p>${list.map(quote).join('')}${alley ? `<p class="src"><a href="/q/${alley.slug}/">${esc(alley.label)} 골목 두드리기</a></p>` : ''}</div>
${building(homeOf(first.id), first.names, `/h/${first.id}/`)}</section>`;
}

/** AI 마다 알려 준 답의 수 */
function byAi() {
  const rows = [...site.models]
    .sort((a, b) => b.told / b.twice - a.told / a.twice)
    .map(
      (m) =>
        `<li><b>${esc(m.m)}</b><i><u style="width:${Math.round((m.told / m.twice) * 100)}%"></u></i><span>${m.twice}개 중 ${m.told}개</span></li>`,
    );
  return `<ul class="bars told-by">${rows.join('')}</ul>`;
}

export function versus() {
  const names = pairs.slice(0, 3).map(([v]) => and(v.names.slice(0, 2)));
  const share = pairs[0]?.[0];
  return {
    url: '/versus/',
    title: '비교하라더니 한집',
    desc: `AI가 서로 비교해 보라며 적은 두 곳이 같은 회사인 답을 모았습니다. ${josa(names.join(', '), '이', '가')} 그렇습니다. 한 회사의 이름을 둘 이상 적은 답 ${many(twice)}개 가운데 ${silence.silent}개에는 같은 회사라고 알아챌 말이 없었습니다.`,
    og: '/og/versus.png',
    share: share && {
      title: '비교하라더니 한집',
      names: share.names,
      houses: [{ id: share.id, names: share.names }],
      open: true,
    },
    body: `<section class="first"><h1>비교하라더니 한집</h1>
<p class="lead">AI가 서로 비교해 보거나 그중에서 고르라며 적은 이름 가운데, 주인이 같은 곳입니다. 문장은 답에 적힌 그대로입니다. 같은 집끼리 견주면 한 곳을 두 번 본 셈이니, 하나를 빼고 다른 회사를 넣으시면 됩니다.</p></section>
${pairs.map(pair).join('\n')}
<section><h2>답 ${many(twice)}개 가운데 ${silence.silent}개에는 같은 회사라는 말이 없습니다</h2>
<p class="lead">AI 답 ${many(silence.answers)}개 가운데 ${many(twice)}개가 한 회사의 이름을 둘 이상 적었습니다. 같은 회사라고 알아챌 말이 있는 답은 ${told}개입니다. 막대는 AI마다 그 사실을 알려 준 답의 몫입니다.</p>
${byAi()}
<p class="src">답 원문을 규칙으로 세고, 규칙이 놓친 답은 읽어 보고 더했습니다. 같은 회사라는 말, 어느 회사의 브랜드나 계열이라는 말, 이름마다 회사 이름을 붙여 적은 것을 모두 알려 준 것으로 쳤습니다. 이름만 봐도 한 회사인 경우(KT와 KT M모바일)는 처음부터 세지 않았습니다. 위 문장 ${site.versus.length}개는 규칙으로 찾아 하나씩 읽고 고른 것입니다. 출처: GenRank.com, 질문 ${many(site.questions)}개 (${WEEK} 측정). 어느 AI가 낫다는 뜻은 아닙니다.</p></section>
<section><h2>지금 비교하는 이름도 세어 보기</h2><p class="lead">AI 답을 통째로 붙여 넣거나 이름만 적으면 몇 회사인지 세어 드립니다.</p><div class="bs"><a class="btn" href="/check/">세어 보기</a></div></section>`,
  };
}
