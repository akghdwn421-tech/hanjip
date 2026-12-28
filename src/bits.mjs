// 만들 때와 브라우저에서 똑같이 쓰는 조각
import { cnt, dots, escape as esc, josa, key, num, plain } from './core.mjs';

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

/** 골목 하나를 글로 요약한다. 결과 첫 줄과 설명, 자바스크립트가 꺼진 화면에 쓴다 */
export function story(houses, shut = {}) {
  const same = houses.filter((h) => h.names.length > 1);
  const parts = same.map((h) => `${josa(h.names.join(', '), '은', '는')} ${h.owner.name} 집입니다.`);
  const closed = Object.values(shut).map((s) => `${s.title}.`);
  if (parts.length || closed.length) return [...parts, ...closed].join(' ');
  return `${cnt(houses.length)} 곳이 모두 다른 회사입니다. 이대로 비교하셔도 됩니다.`;
}

/** 문 하나를 열었을 때 장면 아래에 적는 말. heard 는 지금까지 연 문이다 */
export function told({ name, house, heard, shut }) {
  if (shut[name]) return `${shut[name].title}.`;
  const mine = house.names.filter((n) => heard.includes(n) && !shut[n]);
  if (mine.length > 1 && !plain({ ...house, names: mine }))
    return `${josa(mine.join(', '), '은', '는')} 한집입니다. 주인은 ${house.owner.name}입니다.`;
  if (house.owner && key(house.owner.name) === key(name)) return `${josa(name, '은', '는')} 회사 이름도 ${name}입니다.`;
  if (house.owner) return `${josa(name, '은', '는')} ${house.owner.name} 집입니다.`;
  return `${josa(name, '은', '는')} 같은 회사로 확인된 이름이 없습니다.`;
}

/** 골라 둔 문이 맞았는지 한 문장으로 (오늘의 골목) */
export function verdict(j, houses) {
  const others = houses.filter((h) => h.names.length > 1 && h !== j.house).map((h) => h.names.join(', '));
  const more = others.length ? ` 한집이 더 있었습니다: ${others.join(' / ')}.` : '';
  switch (j.kind) {
    case 'perfect':
      return '고른 문이 전부 맞았습니다.';
    case 'pair':
      return `맞습니다. ${josa(j.house.names.join(', '), '은', '는')} 한집입니다.${more}`;
    case 'part':
      return `맞습니다. 그런데 그 집 문이 더 있습니다: ${j.miss.join(', ')}.${more}`;
    case 'mixed':
      return `${josa(j.house.names.join(', '), '은', '는')} 한집이 맞고, ${josa(j.stray.join(', ') || '나머지', '은', '는')} 다른 집입니다.`;
    case 'miss':
      return `고른 문은 서로 다른 집이었습니다.${more}`;
    default:
      return others.length ? `한집은 ${others.join(' / ')}입니다.` : '모두 다른 회사입니다.';
  }
}
