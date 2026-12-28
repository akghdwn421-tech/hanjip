// 오늘의 골목: 대답을 듣기 전에 한집을 맞혀 본다. 골목은 매일 자정(한국 시간)에 바뀐다
import { cnt } from '../core.mjs';
import { dayText } from '../day.mjs';
import { order, pick } from '../today.mjs';
import { alleyOf, alleys, TODAY } from './context.mjs';
import { play, sceneData } from './parts.mjs';

/** 한집이 있는 골목의 차례. 브라우저도 같은 차례(d/now.json)로 그날 골목을 고른다 */
export const days = order(alleys.filter((a) => a.twins).map((a) => a.slug));

export function today() {
  const alley = alleyOf.get(pick(days, TODAY));
  const ask = '같은 회사 같은 문을 눌러 고른 뒤, 문을 열어 보세요.';
  const act = '<div class="act"><button class="btn" id="open">문 열기</button></div>';
  return {
    url: '/today/',
    title: '오늘의 골목',
    desc: `한집이 숨은 골목 ${days.length}개가 매일 자정에 하나씩 열립니다. AI가 추천한 여섯 이름 가운데 같은 회사를 맞혀 보세요.`,
    data: { ...sceneData(alley), day: TODAY },
    share: { title: '오늘의 골목, 한집은 어디', names: alley.top, houses: alley.houses },
    og: '/og/today.png',
    body: `${play(
      alley,
      `<h1>오늘의 골목</h1>
<p class="lead"><b id="day">${dayText(TODAY)}</b> <span id="topic">${alley.label}</span>. 문은 ${cnt(alley.top.length)}, 집은 그보다 적습니다. 어느 문이 한집인지 맞혀 보세요.</p>`,
      ask,
      act,
    )}
<div id="after" hidden><section><h2>내일 자정에 새 골목이 열립니다</h2><p class="lead" id="streak"></p><div class="bs"><button class="btn line" id="tell">맞힌 결과 보내기</button><a class="btn line" href="/alleys/">다른 골목 보기</a></div></section></div>
<noscript><p>이 화면은 자바스크립트를 켜야 쓸 수 있습니다. <a href="/alleys/">골목 전부</a>는 그대로 보실 수 있습니다.</p></noscript>`,
  };
}
