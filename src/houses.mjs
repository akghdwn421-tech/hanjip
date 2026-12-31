// 지붕 네 가지와 문패. 집 번호로 고른다
import { escape as esc } from './core.mjs';
import { hash } from './doors.mjs';
const BODY = ['#e9d3b4', '#d9b9a0', '#cfd8c6', '#c9d5de', '#e6cfc9', '#dcd3e2', '#cfe0dc', '#e3dac8'];
const tiles = (c, d, l) => {
  let t = '';
  for (let r = 0; r < 3; r++)
    for (let i = -1; i < 13; i++)
      t += `<path d="M${i * 25 + (r % 2 ? 12 : 0)} ${14 + r * 13}h25v7q-12.5 12-25 0z" fill="${(i + r) % 3 ? c : l}" stroke="${d}" stroke-width="1.4"/>`;
  return `<path d="M22 8h256l24 48H-2z" fill="${d}"/><clipPath id="CID"><path d="M20 12h260l20 46H0z"/></clipPath><g clip-path="url(#CID)">${t}</g><rect x="14" y="4" width="272" height="10" rx="5" fill="${d}"/>`;
};
const ROOF = [
  () => tiles('#5f6b70', '#3f484c', '#6f7c81'),
  () => tiles('#c4583c', '#8f3a25', '#d36c4f'),
  () =>
    `<rect x="0" y="34" width="300" height="24" fill="#b7ab97"/><rect x="0" y="30" width="300" height="8" fill="#94886f"/><path d="M6 30V14M36 30V14M66 30V14M96 30V14M126 30V14M156 30V14M186 30V14M216 30V14M246 30V14M294 30V14M6 16h288" stroke="#6e6554" stroke-width="3.4" fill="none"/>`,
  () => {
    let s = '';
    for (let i = 0; i < 20; i++)
      s += `<path d="M${i * 15} 10l7.5-6 7.5 6v46h-15z" fill="${i % 2 ? '#4b8f71' : '#3a7a5e'}"/>`;
    return `${s}<rect y="50" width="300" height="8" fill="#2b5e47"/>`;
  },
];
const TANK =
  '<svg class="tank" viewBox="0 0 60 54" aria-hidden="true"><path d="M10 54V44M50 54V44M30 54V44" stroke="#6e6554" stroke-width="4"/><rect x="5" y="12" width="50" height="34" rx="7" fill="#f0b429"/><path d="M5 24h50M5 35h50" stroke="#cf9112" stroke-width="2.6"/><ellipse cx="30" cy="12" rx="22" ry="6" fill="#ffd05c"/><rect x="24" y="4" width="12" height="7" rx="3" fill="#cf9112"/></svg>';
/** 그 집 벽 색 */
export const wallOf = (id) => BODY[(hash(id) >>> 5) % 8];
/** 그 집 지붕. clip 은 쪽 안에서 겹치지 않는 번호, kind 를 주면 그 모양으로 그린다 */
export const roofOf = (id, clip, kind = hash(id) % 4) =>
  `<svg viewBox="0 0 300 58" preserveAspectRatio="none" aria-hidden="true">${ROOF[kind]().replaceAll('CID', clip)}</svg>`;

/** 집 하나의 껍데기. inner 에 문들을 넣는다. empty 면 사는 사람이 없는 빈집이다 */
export function house({ id, name, n, no, inner = '', href, empty = false }) {
  const h = hash(id);
  const roof = empty ? 2 : h % 4;
  const wall = empty ? '#cfcac2' : wallOf(id);
  const clip = `r${h % 99999}_${no}`;
  const label = name
    ? `<span class="hname">${esc(name)}</span>`
    : `<span class="hname solo">${empty ? '빈집' : '단독주택'}</span>`;
  const art = roofOf(id, clip, roof);
  return `<div class="house${empty ? ' empty' : ''}" data-house="${esc(id)}" style="--n:${n};--wall:${wall}">
<div class="roof">${roof === 2 && !empty ? TANK : ''}${art}${href ? `<a href="${esc(href)}">${label}</a>` : label}</div>
<div class="body">${inner}</div></div>`;
}
