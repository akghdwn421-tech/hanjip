// 첫 화면
import { escape as esc, josa, many } from '../core.mjs';
import { cast } from '../doors.mjs';
import { alleyOf, BASE, moves, NAME, old, ordered, ownerOf, site, WEEK } from './context.mjs';
import { glimpse } from './day.mjs';
import { legend, moveList, openUnit, recorded, signs } from './parts.mjs';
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
/** 이 화면을 여는 때. 이름들이 정말 한 회사인지는 만들 때마다 회사 표로 다시 본다 */
const MOMENTS = [
  ['travel-booking-best-general', '여행 전날 밤, 숙소 앱을 비교할 때', ['아고다', '부킹닷컴']],
  ['vehicles-accessories-best-general-2', '새 차를 받기 전, 선팅 견적을 셋 받을 때', ['브이쿨', '후퍼옵틱', '루마']],
  ['hr-best-general', '사람을 구하려고 공고를 두 곳에 올릴 때', ['잡코리아', '알바몬']],
];
const SHOWN = ['발란', '아시아나항공', '인터파크쇼핑', '집꾸미기', '워크넷', '더반찬&'];

/** 종이가 붙은 문들 */
function oldDoors(list) {
  const look = cast(list.map((g) => ({ id: 'old-' + g.n, names: [g.n] })));
  return `<div class="row-doors">${list.map((g, i) => openUnit(g.n, 'o' + i, look, g.href, g)).join('')}</div>`;
}

function moments() {
  const rows = MOMENTS.filter(([slug, , names]) => {
    const ids = new Set(names.map((n) => ownerOf(n)?.id));
    return alleyOf.has(slug) && ids.size === 1 && !ids.has(undefined);
  }).map(([slug, when, names]) => {
    const all = names.length > 2 ? '셋 다' : '둘 다';
    return `<li><b><a href="/q/${slug}/">${esc(when)}</a></b><span>${esc(josa(names.join(', '), '은', '는'))} ${all} ${esc(ownerOf(names[0]).name)} 집입니다.<small>GenRank.com 기록: ${recorded(names)}</small></span></li>`;
  });
  const [answers, twice] = ['answers', 'twice'].map((k) => site.models.reduce((s, m) => s + m[k], 0));
  return `<section><h2>견적이나 예약을 비교하기 전에도 두드려 봅니다</h2>
<p class="lead">AI 답 ${many(answers)}개 가운데 ${many(twice)}개가 한 회사의 이름을 둘 이상, 서로 다른 곳처럼 적었습니다. 같은 집은 한 곳으로 세고, 빈자리에 다른 회사를 넣어 비교하시면 됩니다.</p><ul class="rows">${rows.join('')}</ul></section>`;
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
    `<h1>AI가 추천한 것만 쓰는 하루<br>같은 회사를 또 만나면 끝</h1>
<p class="lead">출근길 지하철에서 오늘 하루를 먼저 걸어 보세요.</p>`,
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
<p class="lead">${site.cats.length}개 분야의 질문마다 AI가 가장 많이 적은 여섯 이름을 회사로 다시 세었습니다. 골목을 고르면 문을 두드려 볼 수 있습니다.</p>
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
    desc: `출근길에 AI가 추천한 문만 두드리며 오늘 하루를 먼저 걸어 봅니다. 같은 회사를 또 만나면 끝입니다. 길은 0시마다 바뀌고, 아무 문이나 두드리면 100번에 ${lost}번은 밤까지 가지 못합니다.`,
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
