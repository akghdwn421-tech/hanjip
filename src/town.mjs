// 동네: 이 하루의 길에 나오는 집 전부. 문을 열어 주인을 알게 된 집에는 불이 켜진 채로 남는다
import { escape as esc } from './core.mjs';
import { sky } from './day.mjs';

/** 아침 길에 나오는 집부터 밤 길에 나오는 집까지 한 번씩: 집 -> 처음 나오는 시각의 하늘빛 */
function residents({ hours, homes }) {
  const seen = new Map();
  for (const { t, q } of hours)
    for (const name of q.flatMap((x) => x.names)) if (!seen.has(homes[name])) seen.set(homes[name], sky(t).sky);
  return seen;
}
export const size = (page) => residents(page).size;

/** 집마다 작은 문 하나. lit 은 불을 켠 집 [{ home, names }], now 는 방금 불을 켠 집이다 */
export function town(page, lit = [], now = '') {
  const on = new Set(lit.map((x) => x.home));
  return [...residents(page)]
    .map(([home, color]) => {
      const kind = [on.has(home) && 'lit', home === now && 'now'].filter(Boolean).join(' ');
      return `<li${kind && ` class="${kind}"`} style="--sky:${color}"></li>`;
    })
    .join('');
}

/** 동네 아래 한두 문장: 몇 집에 불을 켰고, 왜 다른 날 길도 걸어야 하는지 */
export function lights(page, lit = []) {
  const all = residents(page);
  const n = lit.filter((x) => all.has(x.home)).length;
  const most = `길 하나에서 많아야 ${page.hours.length}곳이라`;
  if (!n) return `문을 열 때마다 그 집에 불이 켜집니다. ${most}, 날마다 바뀌는 길을 걸을수록 동네가 밝아집니다.`;
  if (n === all.size) return `집 ${all.size}곳에 모두 불을 켜셨습니다.`;
  return `집 ${all.size}곳 가운데 ${n}곳에 불을 켜셨습니다. ${most}, 내일 길에서 이어 켜시면 됩니다.`;
}

/** 불을 켠 집의 이름과, 그 집인 줄 알게 해 준 문 */
export function known({ homes, who, links }, lit = []) {
  const here = new Set(Object.values(homes));
  return lit
    .filter((x) => here.has(x.home))
    .map(({ home, names }) => {
      const owner = who[home] || names[0];
      const to = who[home] ? `/h/${home}/` : links[names[0]];
      const doors = names.filter((n) => n !== owner);
      const text = `<b>${esc(owner)}</b>${doors.length ? `<small>${esc(doors.join(', '))}</small>` : ''}`;
      return `<li>${to ? `<a href="${to}">${text}</a>` : `<span>${text}</span>`}</li>`;
    })
    .join('');
}
