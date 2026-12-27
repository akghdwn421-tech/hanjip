// 만들 때와 브라우저에서 똑같이 쓰는 조각
import { dots, escape as esc, num } from './core.mjs';

/** 회사 근거 주소들과 확인한 날 */
export function proof(owner) {
  const one = owner.src.length === 1;
  const links = owner.src.map(
    (url, i) => `<a href="${esc(url)}" target="_blank" rel="noopener">${one ? '근거 보기' : `근거 ${i + 1}`}</a>`,
  );
  return `${links.join(', ')} (${dots(owner.checked)} 확인)`;
}

/** 사는 사람이 없는 집: 회사 표에 없고 문이 전부 닫힌 집 */
export const vacant = (house, shut) => !house.owner && house.names.every((n) => shut[n]);

/** 문은 여섯 집은 넷 빈집 하나. 사이는 CSS 가 벌린다 */
export function countLine(houses, shut = {}) {
  const doors = houses.reduce((s, h) => s + h.names.length, 0);
  const empty = houses.filter((h) => vacant(h, shut)).length;
  const tail = empty ? ` <span>빈집 <i>${num(empty)}</i></span>` : '';
  return `<span>문은 ${num(doors)}</span> <span>집은 <i>${num(houses.length - empty)}</i></span>${tail}`;
}
