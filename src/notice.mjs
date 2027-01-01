// 답이 없거나, 느리거나, 끊기거나, GenRank.com API 가 멈췄을 때 화면에 적는 말. 쪽을 만들 때와 브라우저가 같이 쓴다
import { josa } from './core.mjs';
import { dayText } from './day.mjs';

/** 빈 답: 이번 측정에 그 질문의 답이 없거나 모자라다 */
export const empty = (week) => `${week} 측정에 답이 없거나, 주인을 확인한 이름이 여섯이 안 되는 질문입니다.`;

/** 느린 응답: 3초가 지나도 오지 않았다 */
export const slow = (what) => `${josa(what, '이', '가')} 느리게 오고 있습니다. 조금만 더 기다려 주세요.`;

/** 끊긴 응답: 12초가 지났거나 받다가 끊겼다 */
export const broken = (what, online = true) =>
  `${josa(what, '을', '를')} 불러오지 못했습니다. ${online ? '인터넷 연결을 확인해 주세요.' : '인터넷 연결이 끊겨 있습니다.'}`;

const CAUSE = { 401: '키를 받아 주지 않아', 429: '오늘 한도를 다 써' };
/** API 오류: 새 주를 받으러 갔는데 API 가 답을 주지 않았다. 모든 쪽 위에 적는다 */
export const stalled = ({ at, code }, week) =>
  `${dayText(at)}, GenRank.com API가 ${CAUSE[code] || '답하지 않아'}${code ? `(오류 ${code})` : ''} 새 답을 받지 못했습니다. 받아 둔 ${week} 답을 보여 드립니다.`;

/** 마지막으로 새 주가 있는지 물어본 날 */
export const checked = ({ at }) => `${dayText(at)} API에서 새 주가 있는지 확인`;
