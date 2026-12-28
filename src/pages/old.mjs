// 옛 이름: AI 가 아직 적는 없어진 이름
import { day, escape as esc, group, key, many } from '../core.mjs';
import { cast } from '../doors.mjs';
import { alleyOf, genrank, idx, linkOf, old, oldOf, ownerOf, owners, site, WEEK } from './context.mjs';
import { openUnit, signs } from './parts.mjs';

const look = (names) => cast(names.map((n) => ({ id: 'old-' + n, names: [n] })));
const quote = (q) =>
  `<blockquote>${esc(q.t)}<cite>${esc(q.m)}, <a href="${genrank.question(q.slug)}">GenRank.com 질문 원문</a></cite></blockquote>`;
/** 답 3개가 이 이름을 적었고, 3개 모두 이 사실을 적지 않았습니다 */
const told = ({ said, un }) => {
  if (!un) return `답 ${said}개가 이 이름을 적었습니다.`;
  if (said === un)
    return said === 1
      ? '답 1개가 이 이름을 적었고, 이 사실은 적지 않았습니다.'
      : `답 ${said}개가 이 이름을 적었고, ${said}개 모두 이 사실을 적지 않았습니다.`;
  return `답 ${said}개가 이 이름을 적었고, ${un}개는 이 사실을 적지 않았습니다.`;
};

export function index() {
  const list = [...old].sort((a, b) => b.un - a.un);
  const items = list.map((g, i) => {
    const doors = look([g.n]);
    return `<li>${openUnit(g.n, 'o' + i, doors, g.href, g)}<div><h2><a href="${g.href}">${esc(g.n)}</a></h2><p>${esc(g.title)}. ${told(g)}</p>${g.quotes[0] ? quote(g.quotes[0]) : ''}</div></li>`;
  });
  return {
    url: '/gone/',
    title: `AI가 아직 적는 옛 이름 ${old.length}개`,
    desc: `AI 답 ${site.gone.answers}개가 이미 없어진 이름을 적었고, ${site.gone.missed}개는 그 사실을 적지 않았습니다. ${old
      .slice(0, 6)
      .map((g) => g.n)
      .join(', ')} 등 ${old.length}개를 날짜와 근거로 정리했습니다.`,
    og: '/og/gone.png',
    share: { title: `AI가 아직 적는 옛 이름 ${old.length}개`, names: list.slice(0, 6).map((g) => g.n), shut: true },
    body: `<section class="first"><h1>AI가 아직 적는 옛 이름</h1>
<p class="lead">문을 닫았거나, 다른 곳과 합쳐졌거나, 이름을 바꾼 ${old.length}곳입니다. AI 답 ${site.gone.answers}개에 이 이름들이 나왔고, 그중 ${site.gone.missed}개는 그 사실을 적지 않았습니다.</p>
<p class="src">답 원문을 이름으로 찾아 센 수입니다. 링크 제목에만 나온 것은 세지 않았습니다. 출처: GenRank.com, 질문 ${many(site.questions)}개 (${WEEK} 측정)</p>
<ul class="olds">${items.join('')}</ul></section>`,
  };
}

/** 대신 볼 이름: 같은 질문의 다른 이름 가운데 주인이 다르고 문을 연 곳 */
function instead(item) {
  const seen = new Set([ownerOf(item.n)?.id]);
  const out = [];
  for (const { slug } of item.at) {
    for (const n of alleyOf.get(slug)?.top || []) {
      const id = ownerOf(n)?.id || key(n);
      if (seen.has(id) || oldOf(n)?.closed || key(n) === key(item.now || '')) continue;
      seen.add(id);
      out.push(n);
    }
  }
  return out.slice(0, 5);
}

function page(item) {
  const others = instead(item);
  const doors = look([item.n]);
  const rows = item.at.map((q) => {
    const link = alleyOf.has(q.slug) ? `/q/${q.slug}/` : genrank.question(q.slug);
    const lines = [
      q.un.length && `적지 않음: ${esc(q.un.join(', '))}`,
      q.knew.length && `적음: ${esc(q.knew.join(', '))}`,
    ];
    return `<li><b><a href="${link}">${esc(q.text)}</a></b><span>${lines.filter(Boolean).join('<br>')}<small><a href="${genrank.question(q.slug)}">GenRank.com 질문 원문</a></small></span></li>`;
  });
  const now = item.now && linkOf(item.now);
  const near = item.at.map((q) => alleyOf.get(q.slug)).filter(Boolean);
  const names = [others[0], item.n, others[1]].filter(Boolean);
  return {
    url: item.href,
    title: item.title,
    desc: `${item.title}. ${item.what} AI ${told(item)} 근거와 날짜, 대신 볼 이름을 적었습니다.`,
    og: `/og/g-${item.slug}.png`,
    trail: [['옛 이름', '/gone/']],
    share: { title: item.title, names, shut: item.n },
    body: `<section class="first"><h1>${esc(item.title)}</h1>
<p class="lead">${esc(item.what)} <a href="${esc(item.u)}" target="_blank" rel="noopener">${esc(item.by)}</a> (${day(item.d)})${now ? ` 지금 이름은 <a href="${now}">${esc(item.now)}</a>입니다.` : ''}</p>
<div class="row-doors one">${openUnit(item.n, 'o', doors, item.href, item)}</div></section>
<section><h2>AI가 적은 말</h2><p class="lead">AI ${told(item)}</p>${item.quotes.map(quote).join('')}
<ul class="rows">${rows.join('')}</ul><p class="src">답 원문을 이름으로 찾아 셌습니다 (${WEEK} 측정)</p></section>
<section><h2>AI에게 다시 물을 말</h2><p class="box" id="say">${esc(item.ask)}</p><div class="bs"><button class="btn line" data-copy="#say">문장 복사</button><button class="btn line" data-share="${esc(item.title)}">소식 보내기</button></div></section>
${others.length ? `<section><h2>대신 볼 이름</h2><p class="lead">같은 질문에 AI가 적은 다른 회사입니다. 한집은 하나만 넣었습니다.</p><ul class="keep">${others.map((n) => `<li>${linkOf(n) ? `<a href="${linkOf(n)}">${esc(n)}</a>` : esc(n)}</li>`).join('')}</ul>${near.length ? signs(near) : ''}</section>` : ''}`,
  };
}

export const each = () => old.map(page);
/** 공유 그림에 세울 문의 집: 이름마다 한 집 */
export const alone = (names) =>
  group(names, owners, idx).flatMap((h) => h.names.map((n) => ({ id: 'old-' + n, names: [n] })));
