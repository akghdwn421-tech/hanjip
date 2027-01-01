// 세어 보기, 이사 소식, 자료와 기준, 없는 쪽
import fs from 'node:fs';
import { day, escape as esc, group, josa, many } from '../core.mjs';
import { empty } from '../notice.mjs';
import { GENRANK, genrank, idx, moves, ordered, owners, REPO, site, WEEK } from './context.mjs';
import { moveList, signs } from './parts.mjs';

// 처음 온 사람이 눌러 볼 글: GenRank.com 이 받은 실제 답 하나의 앞부분
const sample = JSON.parse(fs.readFileSync('data/sample.json', 'utf8'));
/** 공유 그림에 세울 문 */
const picture = (title, names, open) => ({ title, names, houses: group(names, owners, idx), open });

export const check = () => ({
  url: '/check/',
  title: '비교하던 이름은 몇 회사인가',
  desc: 'AI 답을 통째로 붙여 넣거나 견적 받은 곳을 적으면 같은 회사끼리 묶고, 문 닫은 곳을 가려냅니다. 넣은 글은 브라우저 밖으로 나가지 않습니다.',
  og: '/og/check.png',
  share: picture('비교하던 이름은 몇 회사', ['아고다', '부킹닷컴', '여기어때']),
  body: `<div id="check"><section class="first"><h1>비교하던 이름 세어 보기</h1>
<p class="lead">AI 답을 통째로 붙여 넣으면 이름을 찾아 같은 회사끼리 묶고, 없어진 이름을 가려냅니다. 이름만 쉼표로 적어도 됩니다. 넣은 글은 이 브라우저 밖으로 나가지 않습니다.</p>
<form class="paste" id="paste"><label class="sr" for="answer">AI 답이나 이름</label><textarea id="answer" placeholder="아고다, 부킹닷컴, 여기어때"></textarea>
<div class="bs"><button class="btn">이름 찾기</button><button class="btn line" type="button" id="sample" data-text="${esc(sample.text)}">실제 답으로 해 보기</button></div></form>
<p class="src" id="from" hidden>&#39;${esc(sample.question)}&#39;에 ${esc(josa(sample.model, '이', '가'))} 적은 답의 앞부분입니다. 출처: <a href="${genrank.question(sample.slug)}">GenRank.com</a>, ${day(sample.week)} 주 측정</p>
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
  og: '/og/moves.png',
  share: picture('뉴트로지나가 크리넥스 집으로', ['뉴트로지나', '리스테린', '아비노', '크리넥스', '좋은느낌'], true),
  body: `<section class="first"><h1>이사 소식</h1><p class="lead">인수와 합병으로 주인이 바뀐 이름입니다. 예전에 다른 회사라고 알고 있던 곳이 지금은 한집일 수 있습니다.</p>${moveList(moves)}</section>`,
});

export function about() {
  const names = owners.reduce((s, o) => s + o.members.length, 0);
  const row = (title, text) => `<li><b>${title}</b><span>${text}</span></li>`;
  return {
    url: '/about/',
    title: '자료와 기준',
    desc: 'AI가 적은 이름은 GenRank.com API에서, 회사 정보는 공식 자료, 보도, 위키백과에서 가져왔습니다. 한집으로 세는 기준과 세지 않는 경우를 적었습니다.',
    body: `<section class="first"><h1>자료와 기준</h1><ul class="rows">
${row('AI가 적은 이름', `<a href="${GENRANK}">GenRank.com</a> API v2의 질문 ${many(site.questions)}개, 답 ${many(site.answers)}개(${WEEK}). 여섯 곳은 이름이 나온 답이 많은 차례이고, 수가 같으면 앞에 적힌 쪽이 먼저입니다. 제품 이름은 상표로 모아 셌습니다. 이 차례와 회사 수는 이 사이트가 센 것이며 GenRank.com의 발표가 아닙니다.`)}
${row('한집의 기준', '한 회사가 운영하거나, 지배하는 회사가 같은 이름. 지분 일부만 가진 곳과 수입, 유통만 맡은 곳은 한집으로 세지 않습니다.')}
${row('세지 않는 한집', '이름만 봐도 아는 한집은 집은 하나로 묶되 &#39;한집이 있는 골목&#39;으로 세지 않습니다. KT와 KT M모바일, 카카오뱅크와 카카오페이가 그렇습니다.')}
${row('알려 준 답', '한 회사의 이름을 둘 이상 적은 답에 같은 회사라는 말, 어느 회사의 브랜드나 계열이라는 말, 이름마다 붙은 회사 이름 가운데 하나라도 있으면 알려 준 답으로 셉니다. 규칙이 놓친 답은 하나씩 읽어 보고 더했습니다. 링크 제목에만 있는 말은 뺐습니다.')}
${row('단독주택', '같은 회사로 확인된 이름이 이 표에 없다는 뜻입니다. 다른 브랜드가 없다는 뜻은 아닙니다.')}
${row('놀이의 문', '많이 적힌 이름부터 주인을 확인한 여섯 곳을 세웁니다. 주인을 확인하지 못한 이름, 문을 닫은 곳, 두 회사가 반씩 가진 곳은 건너뛰고, 여섯이 안 되는 질문은 쓰지 않습니다. AI는 그 답에서 여섯 가운데 가장 먼저 적은 이름을 두드립니다. 놀이와 셈의 결과는 이 사이트의 계산이고, 어느 AI가 낫다는 뜻은 아닙니다.')}
${row('폰 두드리기', '휴대폰 뒷면을 두드리면 움직임 센서의 값이 앞뒤로 두 번 튀는 것을 보고 알아챕니다. 마이크는 쓰지 않고, 값은 화면 밖으로 나가지 않습니다. 아이폰은 단추를 누르면 허락을 묻습니다.')}
${row('옛 이름', 'AI 답 원문에서 이름을 찾아 셌습니다. 문을 닫거나 이름을 바꾼 사실을 같은 답 안에 적었으면 적은 것으로 셌습니다. 링크 제목은 남이 쓴 글이라 뺐습니다.')}
${row('근거', `회사마다 공식 자료, 보도, 위키백과 가운데 근거로 삼은 주소를 적고, 그 주소를 열어 이름이 실제로 있는지 프로그램으로 대조했습니다. 이름이 없는 것은 뺐습니다. 지금 ${owners.length}개 회사, 이름 ${many(names)}개입니다.`)}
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
  body: `<section class="first"><h1>없는 골목입니다</h1><p class="lead">주소가 바뀌었거나, ${empty(WEEK)} 아래 골목은 열려 있습니다.</p>${signs(ordered.slice(0, 6))}</section>`,
});
