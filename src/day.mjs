// 하루: 시간마다 AI 답에 많이 나온 여섯 이름 가운데 한 회사 이름을 하나씩 골라 잇는다
import { find, plain } from './core.mjs';

/**
 * hours: [{ t, do, q: [{ slug, text, answers, top, n, gr }] }], id 는 회사 번호.
 * 그 시간의 질문들에서 이 회사 이름을 찾아, 이름만 봐서는 회사를 모르는 것부터, 앞에 적힌 것부터 고른다.
 * 한 번 쓴 이름은 다시 쓰지 않고, 없는 시간은 건너뛴다
 */
export function course(hours, id, owners, idx) {
  const owner = owners.find((o) => o.id === id);
  const obvious = (name) => plain({ owner, names: [name, name] });
  const used = new Set();
  const rest = new Set();
  const list = [];
  for (const { t, do: act, q } of hours) {
    const found = q.flatMap((ask) =>
      ask.top.flatMap((name, i) => {
        const hit = find(name, idx);
        return hit && owners[hit.h].id === id ? [{ t, act, ask, name, at: i, who: hit.n }] : [];
      }),
    );
    const pick = found
      .filter((x) => !used.has(x.who))
      .sort((a, b) => obvious(a.who) - obvious(b.who) || a.at - b.at)[0];
    found.forEach((x) => rest.add(x.who));
    if (!pick) continue;
    used.add(pick.who);
    list.push(pick);
  }
  return { list, rest: [...rest].filter((n) => !used.has(n)) };
}

/** 2026-12-29 -> 12월 29일 */
export const dayText = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;

/** 07:20 -> 오전 7시 20분 */
export function clockText(t) {
  const [h, m] = t.split(':').map(Number);
  if (Number.isNaN(h)) return t;
  const part = h < 12 ? '오전' : h === 12 ? '낮' : h < 18 ? '오후' : h < 21 ? '저녁' : '밤';
  return `${part} ${h > 12 ? h - 12 : h}시${m ? ` ${m}분` : ''}`;
}

/** 그 시각을 가리키는 시계 */
export function dial(t) {
  const [h, m] = t.split(':').map(Number);
  if (Number.isNaN(h)) return '';
  const hand = (turn, long) =>
    `M12 12L${(12 + long * Math.sin(turn * 2 * Math.PI)).toFixed(1)} ${(12 - long * Math.cos(turn * 2 * Math.PI)).toFixed(1)}`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4"/><path d="${hand(((h % 12) + m / 60) / 12, 4.6)}${hand(m / 60, 7.4)}"/></svg>`;
}

// 하늘빛: 시각과 색. 사이 시각은 섞어 쓴다
const SKY = [
  [5, 0x8d86ab],
  [6, 0xf3c7b1],
  [7, 0xf7dcc0],
  [8, 0xeee6d2],
  [9, 0xdae9e7],
  [10, 0xcde5ef],
  [13, 0xc3e2f1],
  [16, 0xd3e6e6],
  [17, 0xecdfc0],
  [18, 0xf2c795],
  [19, 0xe0a383],
  [19.5, 0xc98f86],
  [20, 0x655b80],
  [21, 0x474d76],
  [22.5, 0x2a3156],
];
/** 그 시각의 하늘빛과 글자색 */
export function sky(t) {
  const [h, m] = t.split(':').map(Number);
  if (Number.isNaN(h)) return { sky: '#2a3156', dark: true }; // 주말 밤
  const at = h + m / 60;
  const i = Math.max(
    SKY.findLastIndex(([x]) => x <= at),
    0,
  );
  const [from, to] = [SKY[i], SKY[i + 1] || SKY[i]];
  const part = to[0] > from[0] ? Math.min(Math.max((at - from[0]) / (to[0] - from[0]), 0), 1) : 0;
  const mix = [16, 8, 0].map((s) => Math.round(((from[1] >> s) & 255) * (1 - part) + ((to[1] >> s) & 255) * part));
  return { sky: '#' + mix.map((v) => v.toString(16).padStart(2, '0')).join(''), dark: at >= 20 || at < 5.5 };
}
