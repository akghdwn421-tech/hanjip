// 첫 화면
import { cnt, escape as esc, josa } from '../core.mjs';
import { cast } from '../doors.mjs';
import { alleyOf, alleys, BASE, linkOf, moves, NAME, old, ordered, owners, site, WEEK } from './context.mjs';
import { legend, moveList, next, openUnit, play, sceneData, signs, windows } from './parts.mjs';

const FIRST = 'beauty-skincare-best-general-4'; // 기초 화장품: 문 여섯, 집 넷
const SHOWN = ['발란', '아시아나항공', '인터파크쇼핑', '집꾸미기', '워크넷', '더반찬&'];

/** 종이가 붙은 문들 */
function oldDoors(list) {
  const look = cast(list.map((g) => ({ id: 'old-' + g.n, names: [g.n] })));
  return `<div class="row-doors">${list.map((g, i) => openUnit(g.n, 'o' + i, look, g.href, g)).join('')}</div>`;
}

/** AI 답에 이름이 가장 여러 가지로 나온 회사 */
function manyDoors() {
  const top = owners
    .map((o) => ({ o, home: site.homes[o.id] }))
    .filter((x) => x.home)
    .sort((a, b) => Object.keys(b.home.names).length - Object.keys(a.home.names).length)
    .slice(0, 6);
  const rows = top.map(({ o, home }) => {
    const names = Object.entries(home.names).sort((a, b) => b[1] - a[1]);
    const few = names.slice(0, 7).map(([n]) => `<a href="${linkOf(n)}">${esc(n)}</a>`);
    return `<li><b><a href="/h/${o.id}/">${esc(o.name)}</a><small>이름 ${names.length}개</small></b><span>${few.join(', ')}${names.length > 7 ? ` 외 ${names.length - 7}개` : ''}</span></li>`;
  });
  return `<ul class="rows">${rows.join('')}</ul>`;
}

export function home() {
  const first = alleyOf.get(FIRST) || ordered[0];
  const areas = site.cats.filter((c) => alleys.some((a) => a.cat === c.key));
  const body = `${play(
    first,
    `<h1>AI가 추천한 여섯 곳<br>알고 보니 한집</h1>
<p class="lead">AI가 추천한 이름으로 비교를 시작하기 전에, 주인이 같은 곳은 묶고 문 닫은 곳은 빼서 목록을 다시 짜 드립니다.</p>`,
  )}
<div id="after" hidden><section><h2>다음 문</h2>${signs(next(first))}</section></div>
<section id="memory" hidden><h2>지난번에 보던 것</h2>
<div id="my-list" hidden><p class="lead">내 비교 목록</p><ul class="keep"></ul><p class="src"><a href="/check/">몇 집인지 다시 세기</a></p></div>
<ul class="rows" id="my-watch" hidden></ul></section>
<section class="paste"><h2>AI 답을 받아 두셨다면</h2>
<p class="lead">통째로 붙여 넣으면 이름을 찾아 몇 회사인지 세고, 없어진 이름을 가려냅니다. 견적을 받은 곳이나 장바구니에 담은 이름만 적어도 됩니다.</p>
<div class="paste"><label class="sr" for="answer">AI 답이나 이름</label><textarea id="answer" placeholder="아고다, 부킹닷컴, 여기어때"></textarea></div>
<div class="bs"><button class="btn" id="bring">이름 찾아 세기</button></div>
<noscript><p class="src">이 기능은 자바스크립트를 켜야 쓸 수 있습니다.</p></noscript></section>
<section><h2>AI 답 ${site.gone.answers}개가 없어진 이름을 적었습니다</h2>
<p class="lead">그중 ${site.gone.missed}개는 문을 닫았거나 이름이 바뀐 사실을 적지 않았습니다. 종이가 붙은 문을 누르면 언제 어떻게 됐는지 나옵니다.</p>
${oldDoors(SHOWN.map((n) => old.find((g) => g.n === n)).filter(Boolean))}
<p class="src"><a href="/gone/">옛 이름 ${old.length}개 전부 보기</a> (출처: GenRank.com, ${WEEK} 측정)</p></section>
<section><h2>문이 가장 많은 집</h2>
<p class="lead">AI가 따로따로 적은 이름을 회사로 묶었습니다. ${josa(owners.length + '개 회사', '을', '를')} 찾아 두었습니다.</p>
${manyDoors()}</section>
<section><h2>질문 ${site.questions}개 가운데 ${site.twin}개에 한집이 있습니다</h2>
<p class="lead">AI가 가장 많이 적은 여섯 이름을 회사로 다시 센 결과입니다.</p>
${legend}${signs(ordered.slice(0, 10))}
<ul class="chips">${areas.map((c) => `<li><a class="chip" href="/c/${c.key}/">${esc(c.name)}</a></li>`).join('')}</ul>
<p class="src"><a href="/alleys/">골목 전부 보기</a></p></section>
${windows()}
<section><h2>이사 소식</h2><p class="lead">최근에 주인이 바뀌어 한집이 된 이름입니다.</p>${moveList(moves.slice(0, 4))}<p class="src"><a href="/moves/">이사 소식 전부 보기</a></p></section>`;
  return {
    url: '/',
    title: NAME,
    fullTitle: `${NAME}: AI가 추천한 이름을 회사로 다시 세기`,
    desc: 'AI가 추천한 이름을 같은 회사끼리 묶고 문 닫은 곳을 가려냅니다. 숙소, 화장품, 증권사를 비교하기 전에 실제로 몇 회사를 비교하는지 확인하세요.',
    ld: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: NAME,
      alternateName: ['한집', 'hanjip'],
      url: BASE + '/',
    },
    data: sceneData(first),
    share: { title: `AI가 추천한 여섯 곳은 ${cnt(first.homes)} 집`, names: first.top, houses: first.houses },
    body,
  };
}
