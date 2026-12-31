// 길을 걷는 사람들: 나와 AI 여섯. 뒷모습 하나에 겉옷 색과 머리만 바꿔 그린다

const HAIR = '#3a2c26';
const SKIN = '#e8b893';
const CAP = 'M8.7 9.4a6.3 6.3 0 0 1 12.6 0v1.2H8.7z';
/** 머리 모양. 색만으로 가리지 않아도 누구인지 알아보게 저마다 다르다 */
const HEAD = {
  short: '',
  beret: (c) =>
    `<path d="M6.4 6.6Q8 .8 16 1.4T23.4 6q.4 2.2-3 2.2H9.6q-3 0-3.2-1.6z" fill="${c}"/><path d="M15.6 1.6l.6-1.8" stroke="${c}" stroke-width="1.8"/>`,
  buns: () => `<circle cx="9" cy="3.6" r="3.3" fill="${HAIR}"/><circle cx="21" cy="3.6" r="3.3" fill="${HAIR}"/>`,
  cap: (c) =>
    `<path d="${CAP}" fill="${c}"/><circle cx="15" cy="3" r="1.3" fill="${c}"/><path d="M12.4 10.6a2.6 2.6 0 0 1 5.2 0z" fill="${HAIR}"/>`,
  brim: (c) =>
    `<path d="M9.4 7V2.6q0-1.4 1.6-1.4h8q1.6 0 1.6 1.4V7z" fill="${c}"/><path d="M5.6 7.8h18.8" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`,
  tail: () =>
    `<path d="M15 7q4.4 4.4 1.4 15" fill="none" stroke="${HAIR}" stroke-width="4" stroke-linecap="round"/><path d="M12.6 7.6h4.8" stroke="#f2d36b" stroke-width="2"/>`,
  wool: (c) =>
    `<path d="${CAP}" fill="${c}"/><path d="M8.2 10.4h13.6" stroke="#ffd451" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="2" r="2.5" fill="#ffd451"/>`,
};
const person = (id, coat, head, dark) =>
  `<symbol id="f-${id}" viewBox="0 -1.5 30 52.5"><path d="M11.4 38v10.6M18.6 38v10.6" stroke="#2b2420" stroke-width="4.6" stroke-linecap="round"/><path d="M8.4 23.4L5.6 34M21.6 23.4L24.4 34" stroke="${coat}" stroke-width="4.4" stroke-linecap="round"/><path d="M6.6 41.6L8.4 22q.6-4.6 6.6-4.6t6.6 4.6l1.8 19.6z" fill="${coat}"/><path d="M15 21v20.6M9 33h12" stroke="${dark}" stroke-width="1.3" opacity=".5"/><path d="M12.4 12h5.2v6q-2.6 1.8-5.2 0z" fill="${SKIN}"/><circle cx="8.8" cy="10.2" r="1.6" fill="${SKIN}"/><circle cx="21.2" cy="10.2" r="1.6" fill="${SKIN}"/><path d="M8.7 9.4a6.3 6.3 0 0 1 12.6 0q0 5-3 5.8h-6.6q-3-.8-3-5.8z" fill="${HAIR}"/>${HEAD[head] && HEAD[head](dark)}</symbol>`;

/** 이름표에 쓸 짧은 이름, 겉옷 색, 머리. 측정에 새 판이 들어와도 이름 앞부분으로 알아본다 */
const KNOWN = [
  [/gpt/i, 'GPT', '#4a4e59', 'short', '#2b2e36'],
  [/claude/i, 'Claude', '#e0854c', 'beret', '#a4552a'],
  [/gemini/i, 'Gemini', '#4676d8', 'buns', '#2b4d96'],
  [/google/i, '구글', '#e9b52c', 'cap', '#a87b0d'],
  [/briefing/i, '브리핑', '#2f9c4b', 'brim', '#1d6a31'],
  [/tab\b/i, 'AI탭', '#a9cc48', 'tail', '#6f8f1e'],
];
const nth = (model) => KNOWN.findIndex(([is]) => is.test(model));

/** 답을 준 AI 를 늘 같은 차례로 세운다. 모르는 AI 는 맨 뒤에 붙는다 */
export const lineup = (models) =>
  [...new Set(models)].sort((a, b) => ((nth(a) + 99) % 99) - ((nth(b) + 99) % 99) || a.localeCompare(b));

/** 친구가 보낸 길에서 AI 들 뒤에 붙는 사람 */
export const PAL = '친구';

/** Claude Haiku 5.5 -> Claude */
export const nick = (model) => KNOWN[nth(model)]?.[1] || model;

/** 쪽에 한 번 넣어 두는 그림. 쓰는 곳에서는 figure 로 부른다 */
export const wardrobe = (models) =>
  `<svg class="wardrobe" aria-hidden="true">${person('me', '#d8432f', 'wool', '#9c2c1c')}${models
    .map((m, i) => person(i, ...(KNOWN[nth(m)] || [0, 0, '#8a7f74', 'short', '#5d5348']).slice(2)))
    .join('')}${person(models.length, '#2c8c86', 'wool', '#1c625d')}</svg>`;
export const figure = (id) => `<svg viewBox="0 -1.5 30 52.5" aria-hidden="true"><use href="#f-${id}"/></svg>`;
