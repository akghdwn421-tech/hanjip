// 세어 보기, 이사 소식, 자료와 기준, 없는 쪽
import { GENRANK, moves, ordered, owners, REPO, site, WEEK } from './context.mjs';
import { moveList, signs } from './parts.mjs';

// 처음 온 사람이 눌러 볼 글. AI 답이 아니라 이 사이트에서 쓴 보기다
const SAMPLE = `부산 숙소를 예약하려고 비교 중인 앱
1. 아고다: 앱 할인 쿠폰이 자주 나옵니다.
2. 부킹닷컴: 무료 취소가 되는 방이 많습니다.
3. 야놀자: 국내 모텔과 펜션이 많습니다.
4. 여기어때: 국내 숙소 후기가 많습니다.
5. 호텔스닷컴: 묵은 날만큼 보상이 쌓입니다.
6. 익스피디아: 항공권과 묶으면 값이 내려갑니다.`;

export const check = () => ({
  url: '/check/',
  title: '비교하던 이름은 몇 회사인가',
  desc: 'AI 답을 통째로 붙여 넣거나 견적 받은 곳을 적으면 같은 회사끼리 묶고, 문 닫은 곳을 가려냅니다. 넣은 글은 브라우저 밖으로 나가지 않습니다.',
  body: `<div id="check"><section class="first"><h1>비교하던 이름 세어 보기</h1>
<p class="lead">AI 답을 통째로 붙여 넣으면 이름을 찾아 같은 회사끼리 묶고, 없어진 이름을 가려냅니다. 이름만 쉼표로 적어도 됩니다. 넣은 글은 이 브라우저 밖으로 나가지 않습니다.</p>
<form class="paste" id="paste"><label class="sr" for="answer">AI 답이나 이름</label><textarea id="answer" placeholder="아고다, 부킹닷컴, 여기어때"></textarea>
<div class="bs"><button class="btn">이름 찾기</button><button class="btn line" type="button" id="sample" data-text="${SAMPLE.replace(/"/g, '&quot;')}">보기 글로 해 보기</button></div></form>
<p id="status" role="status"></p>
<div id="list" hidden><h2>세어 볼 이름</h2><ul class="chips" id="picked"></ul><ul class="chips" id="maybe"></ul>
<form class="find" id="add"><label class="sr" for="name">이름 더 넣기</label><input id="name" autocomplete="off" placeholder="이름 더 넣기"><button class="btn line">넣기</button></form><ul class="chips" id="like"></ul>
<div class="act"><button class="btn" id="go" disabled>문 열기</button><span class="hint" id="need" aria-live="polite"></span></div></div></section>
<div id="head"></div><div id="stage" hidden></div><div id="result" aria-live="polite" hidden></div></div>
<noscript><p class="lead">이 화면은 자바스크립트를 켜야 쓸 수 있습니다. <a href="/alleys/">골목 전부</a>는 그대로 보실 수 있습니다.</p></noscript>`,
});

export const news = () => ({
  url: '/moves/',
  title: '이사 소식: 주인이 바뀐 브랜드',
  desc: '최근 인수와 합병으로 주인이 바뀐 브랜드를 날짜와 근거로 정리했습니다.',
  body: `<section class="first"><h1>이사 소식</h1><p class="lead">인수와 합병으로 주인이 바뀐 이름입니다. 예전에 다른 회사라고 알고 있던 곳이 지금은 한집일 수 있습니다.</p>${moveList(moves)}</section>`,
});

export function about() {
  const names = owners.reduce((s, o) => s + o.members.length, 0);
  const row = (title, text) => `<li><b>${title}</b><span>${text}</span></li>`;
  return {
    url: '/about/',
    title: '자료와 기준',
    desc: 'AI가 적은 이름은 GenRank.com API에서, 회사 정보는 공식 자료와 보도에서 가져왔습니다. 한집으로 세는 기준과 세지 않는 경우를 적었습니다.',
    body: `<section class="first"><h1>자료와 기준</h1><ul class="rows">
${row('AI가 적은 이름', `<a href="${GENRANK}">GenRank.com</a> API v2의 질문 ${site.questions}개, 답 ${site.answers.toLocaleString('ko')}개(${WEEK}). 여섯 곳은 이름이 나온 답이 많은 차례이고, 수가 같으면 앞에 적힌 쪽이 먼저입니다. 제품 이름은 상표로 모아 셌습니다. 이 차례와 회사 수는 이 사이트가 센 것이며 GenRank.com의 발표가 아닙니다.`)}
${row('한집의 기준', '한 회사가 운영하거나, 지배하는 회사가 같은 이름. 지분 일부만 가진 곳과 수입, 유통만 맡은 곳은 한집으로 세지 않습니다.')}
${row('세지 않는 한집', '이름만 봐도 아는 한집은 집은 하나로 묶되 &#39;한집이 있는 골목&#39;으로 세지 않습니다. KT와 KT M모바일, 카카오뱅크와 카카오페이가 그렇습니다.')}
${row('단독주택', '같은 회사로 확인된 이름이 이 표에 없다는 뜻입니다. 다른 브랜드가 없다는 뜻은 아닙니다.')}
${row('옛 이름', 'AI 답 원문에서 이름을 찾아 셌습니다. 문을 닫거나 이름을 바꾼 사실을 같은 답 안에 적었으면 적은 것으로 셌습니다. 링크 제목은 남이 쓴 글이라 뺐습니다.')}
${row('근거', `회사마다 공식 자료나 보도 주소를 적고, 그 주소를 열어 이름이 실제로 있는지 프로그램으로 대조했습니다. 이름이 없는 것은 뺐습니다. 지금 ${owners.length}개 회사, 이름 ${names.toLocaleString('ko')}개입니다.`)}
${row('갱신', 'GenRank.com이 새 주 측정을 마치면 바뀐 답만 다시 받아 쪽을 새로 만듭니다. 받은 답은 저장해 두고 다시 묻지 않습니다.')}
${row('틀린 곳', `주인이 바뀌었거나 잘못 묶인 이름이 보이면 <a href="${REPO}/issues">GitHub에 알려 주세요</a>. 코드와 회사 표를 모두 공개했습니다.`)}
</ul></section>`,
  };
}

export const missing = () => ({
  url: '/404',
  title: '없는 골목',
  desc: '찾는 쪽이 없습니다.',
  noindex: true,
  body: `<section class="first"><h1>없는 골목입니다</h1><p class="lead">주소가 바뀌었거나 이번 주 측정에서 빠진 질문입니다.</p>${signs(ordered.slice(0, 6))}</section>`,
});
