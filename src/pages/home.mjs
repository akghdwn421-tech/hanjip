// 첫 화면
import { escape as esc, many } from '../core.mjs';
import { cast } from '../doors.mjs';
import { alleyOf, BASE, moves, NAME, old, ordered, site, WEEK } from './context.mjs';
import { glimpse } from './day.mjs';
import { legend, moveList, openUnit, recorded, signs } from './parts.mjs';
import { quote, silence, verdict, versusOf } from './versus.mjs';
import { card, game, lostOf, sources, work } from './walk.mjs';

// 바로 골라 갈 골목. 이번 주 측정에서 빠졌거나 한집이 없으면 빼고 낸다
const TOPICS = [
  'travel-booking-best-general',
  'creative-photo-best-general',
  'beauty-skincare-best-general-4',
  'vehicles-accessories-best-general-2',
  'ecommerce-shopping-best-general',
  'food-spirits-best-highball',
  'hr-best-general',
  'fashion-luggage-best-general',
  'beauty-fragrance-best-perfume-types',
];
/** 이 화면을 여는 때. AI 가 비교하라며 적은 문장이 이번 주 답에도 있고 이름의 주인이 같을 때만 싣는다 */
const MOMENTS = [
  ['lifestyle-realestate-best-general', '이사할 집을 찾으며 시세를 확인할 때'],
  ['travel-booking-best-general', '여행 전날 밤, 숙소 앱을 비교할 때'],
  ['vehicles-accessories-best-general-2', '새 차를 받기 전, 선팅 견적을 셋 받을 때'],
];
const SHOWN = ['발란', '아시아나항공', '인터파크쇼핑', '집꾸미기', '워크넷', '더반찬&'];

/** 종이가 붙은 문들 */
function oldDoors(list) {
  const look = cast(list.map((g) => ({ id: 'old-' + g.n, names: [g.n] })));
  return `<div class="row-doors">${list.map((g, i) => openUnit(g.n, 'o' + i, look, g.href, g)).join('')}</div>`;
}

function moments() {
  const rows = MOMENTS.filter(([slug]) => alleyOf.has(slug) && versusOf(slug).length).map(([slug, when]) => {
    const [said] = versusOf(slug);
    return `<li><h3><a href="/q/${slug}/">${esc(when)}</a></h3>${quote(said)}<p>${verdict(said)} <small>GenRank.com 기록: ${recorded(said.names)}</small></p></li>`;
  });
  const { answers, twice, silent } = silence;
  return `<section><h2>견적이나 예약을 비교하기 전에도 두드려 봅니다</h2>
<p class="lead">AI는 주인이 같은 두 곳을 서로 비교해 보라고 적기도 합니다. 답 ${many(answers)}개 가운데 ${many(twice)}개가 한 회사의 이름을 둘 이상 적었고, 그중 ${silent}개에는 같은 회사라고 알아챌 말이 없었습니다. 같은 집은 한 곳으로 세고, 빈자리에 다른 회사를 넣어 비교하시면 됩니다.</p>
<ul class="moments">${rows.join('')}</ul>
<p class="src"><a href="/versus/">비교하라더니 한집, 전부 보기</a> (출처: GenRank.com, ${WEEK} 측정)</p></section>`;
}

/** 물건을 골라 그 골목으로 가는 줄 */
function topics() {
  const list = TOPICS.map((slug) => alleyOf.get(slug)).filter((a) => a?.twins);
  const chip = (a) => `<li><a class="chip" href="/q/${a.slug}/">${esc(a.label)}</a></li>`;
  return `<ul class="pick" aria-label="물건 고르기">${list.map(chip).join('')}<li><a class="chip" href="/alleys/">골목 전부</a></li></ul>`;
}

export function home() {
  const lost = lostOf(work);
  const body = `${game(
    work,
    `<h1>AI가 추천한 것만 쓰는 하루<br>이름이 달라도 같은 회사면 끝</h1>
<p class="lead">문을 누르면 바로 시작합니다. <span class="phone">폰 뒤를 <b>똑똑</b> 두드려도 열립니다.</span><span class="pc">출근 전에 먼저 걸어 보세요.</span></p>`,
  )}
${moments()}
<section id="memory" hidden><h2>지난번에 보던 것</h2>
<div id="my-list" hidden><p class="lead">내 비교 목록</p><ul class="keep"></ul><p class="src"><a href="/check/">몇 집인지 다시 세기</a></p></div>
<ul class="rows" id="my-watch" hidden></ul></section>
<section class="paste"><h2>AI 답을 받아 두셨다면</h2>
<p class="lead">통째로 붙여 넣으면 이름을 찾아 몇 회사인지 세고, 없어진 이름을 가려냅니다. 견적을 받은 곳이나 장바구니에 담은 이름만 적어도 됩니다.</p>
<div class="paste"><label class="sr" for="answer">AI 답이나 이름</label><textarea id="answer" placeholder="아고다, 부킹닷컴, 여기어때"></textarea></div>
<div class="bs"><button class="btn" id="bring">이름 찾아 세기</button></div>
<noscript><p class="src">이 기능은 자바스크립트를 켜야 쓸 수 있습니다.</p></noscript></section>
${glimpse()}
<section><h2>질문 ${many(site.questions)}개 가운데 ${site.twin}개에 한집이 있습니다</h2>
<p class="lead">${site.cats.length}개 분야의 질문마다 AI 답에 가장 많이 나온 여섯 이름을 회사로 다시 세었습니다. 골목을 고르면 문을 두드려 볼 수 있습니다.</p>
${topics()}
${legend}${signs(ordered.slice(0, 6))}
<div class="bs"><a class="btn line" href="/alleys/">골목 전부 보기</a><a class="btn line" href="/today/">오늘의 골목 맞히기</a></div></section>
<section><h2>AI 답 ${site.gone.answers}개가 없어진 이름을 적었습니다</h2>
<p class="lead">그중 ${site.gone.missed}개는 문을 닫았거나 이름이 바뀐 사실을 적지 않았습니다. 종이가 붙은 문을 누르면 언제 어떻게 됐는지 나옵니다.</p>
${oldDoors(SHOWN.map((n) => old.find((g) => g.n === n)).filter(Boolean))}
<p class="src"><a href="/gone/">옛 이름 ${old.length}개 전부 보기</a> (출처: GenRank.com, ${WEEK} 측정)</p></section>
<section><h2>이사 소식</h2><p class="lead">최근에 주인이 바뀌어 한집이 된 이름입니다.</p>${moveList(moves.slice(0, 4))}<p class="src"><a href="/moves/">이사 소식 전부 보기</a></p></section>
${sources(work)}`;
  return {
    url: '/',
    title: NAME,
    fullTitle: `${NAME}: AI가 추천한 것만 쓰는 하루`,
    desc: `문을 누르거나 폰 뒤를 똑똑 두드리면 AI가 추천한 문이 열리고 주인이 대답합니다. 출근길에 먼저 걸어 보는 오늘 하루, 이름이 달라도 같은 회사를 또 만나면 끝입니다. 길은 0시마다 바뀌고, 아무 문이나 두드리면 100번에 ${lost}번은 밤까지 가지 못합니다.`,
    ld: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: NAME,
      alternateName: ['한집', 'hanjip'],
      url: BASE + '/',
    },
    data: work.play,
    walk: true,
    share: card(),
    body,
  };
}
