// 문과 방을 그린다. 만들 때(build)와 브라우저에서 같은 파일을 쓴다.
import { dots, escape as esc } from './core.mjs';

export function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// ── 문 여섯 가지. 크기는 모두 120 x 190 ──
const GATE = [
  ['#2f6f54', '#24573f', '#4b8f71'],
  ['#2d4f86', '#213c68', '#4f73ad'],
  ['#8c3b32', '#6d2c25', '#b05e53'],
  ['#3f7f86', '#2f6167', '#62a2a8'],
];
const WOOD = [
  ['#9a6a3f', '#7d5330', '#b98a5b'],
  ['#b0813f', '#8f6630', '#cf9f5c'],
  ['#6d4a34', '#543726', '#8d6750'],
];
const APT = [
  ['#b9b2a3', '#a09887', '#d2ccbf'],
  ['#8fa3ad', '#768a94', '#b0c0c8'],
  ['#c7a98c', '#ab8d70', '#dcc3aa'],
];
const SHOP = [
  ['#d9a02b', '#b98419'],
  ['#c8503a', '#a63c28'],
  ['#3a7f5f', '#2b6349'],
];
const HANOK = [
  ['#5b4032', '#443025', '#7b5a48'],
  ['#6b4a2c', '#523720', '#8d6845'],
];
const pick = (a, n) => a[n % a.length];

function gate(n) {
  // 철대문 두 짝
  const [c, d, l] = pick(GATE, n);
  const leaf = (
    f,
  ) => `<svg viewBox="0 0 54 172" preserveAspectRatio="none" aria-hidden="true"><rect width="54" height="172" fill="${c}"/><rect x="3" y="3" width="48" height="166" fill="none" stroke="${d}" stroke-width="3"/>
<g stroke="${l}" stroke-width="2.4" fill="none"><path d="M10 10v52M18 10v52M27 10v52M36 10v52M44 10v52"/><path d="M6 24h42M6 50h42"/></g>
<path d="M27 74l15 20-15 20-15-20z" fill="${l}" stroke="${d}" stroke-width="2"/><path d="M27 83l8 11-8 11-8-11z" fill="${c}"/>
<rect x="8" y="124" width="38" height="38" fill="${d}"/><rect x="12" y="128" width="30" height="30" fill="${c}"/><circle cx="${f ? 45 : 9}" cy="100" r="4.6" fill="none" stroke="#e3c46b" stroke-width="2.4"/></svg>`;
  return { cls: 'two', leaves: [leaf(true), leaf(false)] };
}
function wood(n) {
  // 창이 달린 나무문
  const [c, d, l] = pick(WOOD, n);
  return {
    cls: 'one',
    leaves: [
      `<svg viewBox="0 0 108 172" preserveAspectRatio="none" aria-hidden="true"><rect width="108" height="172" fill="${c}"/><g fill="${d}"><rect x="26" width="2.4" height="172"/><rect x="53" width="2.4" height="172"/><rect x="80" width="2.4" height="172"/></g>
<rect x="24" y="20" width="60" height="50" rx="3" fill="${d}"/><rect x="29" y="25" width="50" height="40" fill="#f6dc9a"/><path d="M54 25v40M29 45h50" stroke="${d}" stroke-width="3.4"/><path d="M29 65l20-40h9l-20 40z" fill="#fff" opacity=".35"/>
<rect x="0" y="92" width="108" height="9" fill="${d}"/><rect x="0" y="150" width="108" height="9" fill="${d}"/><circle cx="94" cy="112" r="6" fill="#e9c25c"/><circle cx="92.4" cy="110.4" r="2" fill="#fff3c9"/><path d="M8 10v60M100 80v70" stroke="${l}" stroke-width="1.6" opacity=".6"/></svg>`,
    ],
  };
}
function apt(n) {
  // 아파트 현관문
  const [c, d, l] = pick(APT, n);
  const milk = n % 2;
  return {
    cls: 'one',
    leaves: [
      `<svg viewBox="0 0 108 172" preserveAspectRatio="none" aria-hidden="true"><rect width="108" height="172" fill="${c}"/><rect x="10" y="12" width="88" height="62" fill="none" stroke="${d}" stroke-width="3"/><rect x="10" y="86" width="88" height="72" fill="none" stroke="${d}" stroke-width="3"/><path d="M12 14h84" stroke="${l}" stroke-width="2"/><path d="M12 88h84" stroke="${l}" stroke-width="2"/>
<circle cx="54" cy="50" r="3.4" fill="#3a3a3a"/><rect x="83" y="78" width="13" height="38" rx="4" fill="#33373b"/><g fill="#a8d5ff"><circle cx="87" cy="86" r="1.3"/><circle cx="92" cy="86" r="1.3"/><circle cx="87" cy="91" r="1.3"/><circle cx="92" cy="91" r="1.3"/></g><rect x="78" y="104" width="16" height="4.6" rx="2" fill="#e9e9e4"/>
${milk ? '<path d="M18 104h26l-3 34H21z" fill="#3f7fb8"/><path d="M22 104q9-12 18 0" fill="none" stroke="#2f6291" stroke-width="3"/><rect x="25" y="113" width="12" height="14" rx="2" fill="#fff"/>' : '<rect x="16" y="98" width="34" height="22" fill="#fff" transform="rotate(-3 33 109)"/><path d="M20 105h24M20 110h18" stroke="#c8503a" stroke-width="2.4" transform="rotate(-3 33 109)"/>'}</svg>`,
    ],
  };
}
function shop(n) {
  // 가게 유리문
  const [c, d] = pick(SHOP, n);
  const leaf = (f) =>
    `<svg viewBox="0 0 54 172" preserveAspectRatio="none" aria-hidden="true"><rect width="54" height="172" fill="#dfe3e2"/><rect x="5" y="34" width="44" height="106" fill="#9fc3c6"/><path d="M5 140l30-106h10L15 140z" fill="#fff" opacity=".45"/><rect x="${f ? 42 : 5}" y="78" width="7" height="34" rx="3" fill="#7a8283"/><rect x="5" y="146" width="44" height="20" fill="#b9c0bf"/></svg>`;
  let a = '';
  for (let i = 0; i < 8; i++) a += `<path d="M${i * 15} 0h15v24q-7.5 9-15 0z" fill="${i % 2 ? '#fffaf0' : c}"/>`;
  return {
    cls: 'two',
    leaves: [leaf(true), leaf(false)],
    top: `<svg class="awn" viewBox="0 0 120 34" aria-hidden="true">${a}<rect width="120" height="5" fill="${d}"/></svg>`,
  };
}
function hanok(n) {
  // 한옥 대문
  const [c, d, l] = pick(HANOK, n);
  const leaf = (f) =>
    `<svg viewBox="0 0 54 172" preserveAspectRatio="none" aria-hidden="true"><rect width="54" height="172" fill="${c}"/><g fill="${d}"><rect x="17" width="2" height="172"/><rect x="35" width="2" height="172"/><rect y="40" width="54" height="8"/><rect y="124" width="54" height="8"/></g><g fill="${l}"><circle cx="9" cy="44" r="2.6"/><circle cx="26" cy="44" r="2.6"/><circle cx="44" cy="44" r="2.6"/><circle cx="9" cy="128" r="2.6"/><circle cx="26" cy="128" r="2.6"/><circle cx="44" cy="128" r="2.6"/></g><circle cx="${f ? 44 : 10}" cy="88" r="6.4" fill="#2e2620"/><circle cx="${f ? 44 : 10}" cy="93" r="7.4" fill="none" stroke="#caa65a" stroke-width="2.6"/></svg>`;
  let t = '';
  for (let i = 0; i < 9; i++)
    t += `<path d="M${i * 14 - 2} 22v-12h10v12z" fill="#5a6468"/><circle cx="${i * 14 + 3}" cy="23" r="4.6" fill="#49535a"/>`;
  return {
    cls: 'two',
    leaves: [leaf(true), leaf(false)],
    top: `<svg class="awn tile" viewBox="0 0 120 30" aria-hidden="true"><path d="M4 3h112l6 13H-2z" fill="#3f484c"/>${t}</svg>`,
  };
}
function arch(n) {
  // 부채꼴 창이 있는 문
  const [c, d, l] = pick(
    [
      ['#c8503a', '#a23d2a', '#e07c66'],
      ['#e0b23f', '#bd9128', '#f0cd74'],
      ['#4d7ea8', '#3a6488', '#7aa5c9'],
    ],
    n,
  );
  return {
    cls: 'one',
    leaves: [
      `<svg viewBox="0 0 108 172" preserveAspectRatio="none" aria-hidden="true"><rect width="108" height="172" fill="${c}"/><path d="M18 62a36 36 0 0 1 72 0z" fill="#fbe7b3" stroke="${d}" stroke-width="4"/><path d="M54 62V26M54 62L28 38M54 62l26-24" stroke="${d}" stroke-width="3"/><rect x="18" y="76" width="30" height="78" rx="2" fill="${d}"/><rect x="60" y="76" width="30" height="78" rx="2" fill="${d}"/><rect x="21" y="79" width="24" height="72" fill="${l}" opacity=".55"/><rect x="63" y="79" width="24" height="72" fill="${l}" opacity=".55"/><rect x="50" y="98" width="8" height="18" rx="3" fill="#f0d27a"/></svg>`,
    ],
  };
}
const KIND = [gate, wood, apt, shop, hanok, arch];
/** 문짝과 차양 그림만. 결과 그림(card.mjs)이 쓴다 */
export const face = (kind, tint) => KIND[kind](tint);

// ── 방: 벽지와 살림 하나. 한집이면 벽지도 살림도 같다 ──
const PAPER = [
  [
    '#f4d9c6',
    '#d9775e',
    (p) =>
      `<circle cx="9" cy="9" r="3.6" fill="${p}"/><circle cx="4.6" cy="9" r="2.6" fill="${p}" opacity=".7"/><circle cx="13.4" cy="9" r="2.6" fill="${p}" opacity=".7"/><circle cx="9" cy="4.6" r="2.6" fill="${p}" opacity=".7"/><circle cx="9" cy="13.4" r="2.6" fill="${p}" opacity=".7"/><circle cx="9" cy="9" r="1.7" fill="#fff"/>`,
    18,
  ],
  [
    '#dcebd9',
    '#5f9a68',
    (p) =>
      `<path d="M3 16C3 8 8 3 15 3 15 11 10 16 3 16z" fill="${p}" opacity=".75"/><path d="M4 15L13 5" stroke="#fff" stroke-width="1"/>`,
    18,
  ],
  ['#f7e7b0', '#d99a1f', (p) => `<rect width="6" height="16" fill="${p}" opacity=".55"/>`, 16],
  [
    '#d5e3f2',
    '#4e7fb5',
    (p) =>
      `<rect width="8" height="16" fill="${p}" opacity=".32"/><rect width="16" height="8" fill="${p}" opacity=".32"/>`,
    16,
  ],
  [
    '#f3d3da',
    '#c25670',
    (p) =>
      `<path d="M8 14S1.6 9.6 1.6 5.6A3.2 3.2 0 0 1 8 4.4a3.2 3.2 0 0 1 6.4 1.2C14.4 9.6 8 14 8 14z" fill="${p}" opacity=".7"/>`,
    20,
  ],
  ['#e4dcef', '#7f63a8', (p) => `<path d="M8 1l7 7-7 7-7-7z" fill="${p}" opacity=".45"/>`, 16],
  [
    '#cfeae6',
    '#2f8f88',
    (p) => `<path d="M0 10q4-6 8 0t8 0" fill="none" stroke="${p}" stroke-width="2.4" opacity=".7"/>`,
    16,
  ],
  ['#efe3d2', '#8a6238', (p) => `<path d="M8 2v12M2 8h12" stroke="${p}" stroke-width="2.2" opacity=".55"/>`, 16],
];
const THING = [
  '<path d="M30 78q-9-2-9-14 0-9 6-13l-1-9 7 5h8l7-5-1 9q6 4 6 13 0 12-9 14z" fill="#3b3330"/><circle cx="33" cy="58" r="1.8" fill="#ffe08a"/><circle cx="41" cy="58" r="1.8" fill="#ffe08a"/><path d="M52 74q12 0 10-14" fill="none" stroke="#3b3330" stroke-width="4" stroke-linecap="round"/>', // 고양이
  '<path d="M27 62h22l-3 18H30z" fill="#b5553c"/><path d="M38 62V40M38 52q-14-2-15-15 13 1 15 15zM38 46q14-3 15-16-14 2-15 16z" fill="#3f8f5c" stroke="#3f8f5c" stroke-width="2"/>', // 화분
  '<rect x="26" y="34" width="24" height="46" rx="3" fill="#8a5a36"/><circle cx="38" cy="47" r="8.4" fill="#fffaf0"/><path d="M38 47v-5M38 47h4" stroke="#3b3330" stroke-width="1.8"/><path d="M38 60v10" stroke="#e9c25c" stroke-width="2"/><circle cx="38" cy="72" r="3.4" fill="#e9c25c"/>', // 괘종시계
  '<circle cx="38" cy="54" r="15" fill="#eef5f3" stroke="#4d7ea8" stroke-width="3"/><path d="M38 54q-8-10 0-12 6 4 0 12 10-7 12 1-4 6-12-1 7 9 0 12-7-3 0-12-10 7-12-1 4-6 12 1" fill="#4d7ea8"/><path d="M38 69v8M28 79h20" stroke="#4d7ea8" stroke-width="4" stroke-linecap="round"/>', // 선풍기
  '<rect x="20" y="52" width="36" height="26" rx="4" fill="#c8503a"/><circle cx="30" cy="65" r="7" fill="#3b3330"/><rect x="42" y="58" width="10" height="4" fill="#fbe7b3"/><path d="M44 68h8M44 72h8" stroke="#fbe7b3" stroke-width="1.8"/><path d="M50 52l8-16" stroke="#3b3330" stroke-width="2"/>', // 라디오
  '<ellipse cx="38" cy="62" rx="18" ry="15" fill="#bfe3ec" stroke="#8fbfcb" stroke-width="2.4"/><path d="M28 63q8-7 15 0-7 7-15 0zM43 63l6-4v8z" fill="#e8772e"/><circle cx="32.6" cy="62" r="1.1" fill="#3b3330"/><path d="M26 49h24" stroke="#8fbfcb" stroke-width="3"/>', // 어항
  '<ellipse cx="38" cy="66" rx="21" ry="6" fill="#8a5a36"/><path d="M24 68v11M52 68v11" stroke="#6d4a34" stroke-width="4"/><path d="M29 63q0-8 9-8t9 8z" fill="#fff"/><path d="M34 52q-2-4 1-7M41 52q-2-4 1-7" stroke="#b9b2a3" stroke-width="1.8" fill="none"/>', // 밥상
  '<path d="M24 60q14-14 28 0l-3 5q-11-7-22 0z" fill="#3a7f5f"/><path d="M28 64h20l3 15H25z" fill="#4b9a75"/><circle cx="38" cy="71" r="5" fill="#fffaf0"/>', // 전화기
];
/** 방 그림. n 은 방 번호: 벽지 여덟 가지 x 살림 여덟 가지 */
export function room(n, id) {
  const [bg, p, f, s] = PAPER[(n >> 3) % 8];
  const t = THING[n % 8];
  const g = `w${id}`;
  return `<svg class="room" viewBox="0 0 108 172" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="${g}" width="${s}" height="${s}" patternUnits="userSpaceOnUse">${f(p)}</pattern></defs><rect width="108" height="172" fill="${bg}"/><rect width="108" height="172" fill="url(#${g})"/><path d="M54 0v20" stroke="#3b3330" stroke-width="2"/><path d="M42 32l5-13h14l5 13z" fill="#e0b23f"/><ellipse cx="54" cy="33" rx="9" ry="3" fill="#fffbe6"/><path d="M42 34L14 138h80L66 34z" fill="#fff6cf" opacity=".32"/><rect y="138" width="108" height="34" fill="#e6c98f"/><rect y="136" width="108" height="4" fill="#8a6238"/><g transform="translate(6 60) scale(1.26)">${t}</g></svg>`;
}
/** 한 장면의 배역. 집마다 벽지와 살림이 다르고, 문 모양도 되도록 겹치지 않는다. 이름 -> { room, kind, tint } */
export function cast(houses) {
  const P = new Set(),
    T = new Set(),
    used = new Set(),
    K = new Set(),
    out = new Map();
  const free = (set, i, n) => {
    if (set.size >= n) set.clear();
    while (set.has(i)) i = (i + 1) % n;
    set.add(i);
    return i;
  };
  for (const x of houses) {
    const h = hash(x.id);
    const p = free(P, h % 8, 8);
    let t = free(T, (h >>> 8) % 8, 8);
    while (used.has(p * 8 + t) && used.size < 64) t = (t + 1) % 8;
    used.add(p * 8 + t);
    for (const n of x.names) {
      const d = hash(n);
      out.set(n, { room: p * 8 + t, kind: free(K, d % KIND.length, KIND.length), tint: d >>> 4 });
    }
  }
  return out;
}
/** 한글은 1, 영문은 0.58 로 잰 글자 길이 */
const width = (text) => [...text].reduce((a, c) => a + (/[\x00-\x7f]/.test(c) ? 0.58 : 1), 0);

/** 없어진 집 문에 붙는 종이: 날짜와 한 줄 */
const paper = ({ d, paper: text }) =>
  `<span class="note${width(text) > 9 ? ' long' : ''}" aria-hidden="true"><small>${dots(d.slice(0, 7))}</small>${esc(text)}</span>`;

/** 문 하나. name 이름, room 방 번호, kind 문 모양, tint 색, id 겹치지 않는 번호, note 없어진 이름일 때 붙일 종이 */
export function door({ name, room: r, kind, tint, id, note }) {
  const k = KIND[kind](tint);
  const w = width(name);
  const size = w <= 4 ? 'a' : w <= 6 ? 'b' : w <= 8.2 ? 'c' : 'd';
  const leaves = k.leaves.map((leaf, i) => `<span class="leaf l${i}">${leaf}</span>`).join('');
  const plate = `<span class="plate p${size}"><b>${esc(name)}</b></span>`;
  return `<span class="door ${k.cls}"><span class="hole">${room(r, id)}${leaves}</span><span class="jamb"></span>${k.top || ''}${plate}${note ? paper(note) : ''}</span>`;
}

/** 두드릴 수 있는 문: 문 앞에 신발 털개가 있고, 두드리면 주인 이름이 적힌다. front 는 문 앞에 더 세울 것 */
export const knob = (name, id, look, note, front = '') =>
  `<button class="unit" type="button" data-name="${esc(name)}" data-kind="${look.kind}">${door({ name, ...look, id, note })}<span class="mat" aria-hidden="true"></span>${front}</button>`;
