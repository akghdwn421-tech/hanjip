// 쪽을 만들 때 함께 쓰는 자료와 주소
import fs from 'node:fs';
import { vacant } from '../bits.mjs';
import { day, find, group, index, key, twins } from '../core.mjs';
import { notice } from '../gone.mjs';

const read = (file) => JSON.parse(fs.readFileSync('data/' + file, 'utf8'));

export const NAME = '알고 보니 한집';
export const BASE = process.env.BASE_URL || 'https://algoboni-hanjip.vercel.app';
export const REPO = process.env.REPO_URL || 'https://github.com/akghdwn421-tech/hanjip';
export const GENRANK = 'https://www.genrank.com/ko-kr';
export const TODAY = process.env.TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

export const site = read('site.json');
export const owners = read('owners.json');
export const moves = read('moves.json').sort((a, b) => b.d.localeCompare(a.d));
export const idx = index(owners);
export const WEEK = `${day(site.week)} 주`;

// ── GenRank.com 주소 ──
const plain = (slug) => {
  try {
    return decodeURIComponent(slug);
  } catch {
    return String(slug);
  }
};
export const genrank = {
  question: (slug) => `${GENRANK}/q/${slug}`,
  category: (key_) => `${GENRANK}/c/${key_}`,
  brand: (slug) => `${GENRANK}/e/${encodeURIComponent(plain(slug))}`,
};

// ── 이름마다 우리 쪽 주소 ──
const used = new Map(); // 이름 -> 주소 조각
const taken = new Set();
/** 이름을 주소에 쓸 꼴로 바꾼다. 겹치면 -2 를 붙인다 */
export function slugOf(name) {
  if (!used.has(name)) {
    const base = name
      .toLowerCase()
      .normalize('NFC')
      .replace(/[^0-9a-z가-힣]+/g, '-')
      .replace(/^-|-$/g, '');
    let slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
    taken.add(slug);
    used.set(name, slug);
  }
  return used.get(name);
}
export const ownerOf = (name) => {
  const hit = find(name, idx);
  return hit ? owners[hit.h] : null;
};
/** 회사 표에 있는 이름만 제 쪽이 있다 */
export const linkOf = (name) => {
  const hit = find(name, idx);
  return hit ? `/b/${slugOf(hit.n)}/` : null;
};

// ── 없어진 이름 ──
const facts = new Map(read('gone.json').map((g) => [g.n, g]));
export const old = site.gone.names.map((g) => ({
  ...facts.get(g.n),
  ...g,
  ...notice({ ...facts.get(g.n), ...g }, TODAY),
  slug: slugOf(g.n),
  href: `/gone/${slugOf(g.n)}/`,
  closed: g.k !== '개명', // 이름만 바뀐 곳은 문이 열린다
}));
const byName = new Map(old.map((g) => [key(g.n), g]));
export const oldOf = (name) => byName.get(key(name));
/** 장면에 넘길 것: 이 이름들 가운데 문이 닫힌 곳 */
export const shutOf = (names) =>
  Object.fromEntries(
    names
      .filter((n) => oldOf(n)?.closed)
      .map((n) => {
        const { d, paper, title, ask, href } = oldOf(n);
        return [n, { d, paper, title, ask, href }];
      }),
  );

// ── 골목 ──
export const alleys = site.alleys.map((a) => {
  const houses = group(a.top, owners, idx);
  const shut = shutOf(a.top);
  const empty = houses.filter((h) => vacant(h, shut)).length;
  // 이 질문의 답이 옛 이름으로 적은 이름: 지금 이름 -> { name, un, href }
  const renamed = old.filter((g) => g.k === '개명' && g.at.some((q) => q.slug === a.slug && q.un.length));
  const was = {};
  for (const g of renamed) {
    const now = a.top.find((n) => find(n, idx)?.n === find(g.n, idx)?.n || key(n) === key(g.now));
    if (now) was[now] = { name: g.n, un: g.at.find((q) => q.slug === a.slug).un.length, href: g.href };
  }
  return { ...a, houses, shut, empty, homes: houses.length - empty, twins: twins(houses).length, was };
});
export const alleyOf = new Map(alleys.map((a) => [a.slug, a]));
/** GenRank.com 의 그 이름 기록. 표에 없는 이름이면 null */
export const recordOf = (name) => (site.records[name] ? genrank.brand(site.records[name]) : null);

// ── 지난주 ──
const weeks = fs.existsSync('data/weeks') ? fs.readdirSync('data/weeks').map((f) => f.slice(0, -5)) : [];
const before = weeks
  .filter((w) => w < site.week)
  .sort()
  .at(-1);
const lastTop = before ? read(`weeks/${before}.json`) : {};
/** 지난번 측정에서 이 골목에 있던 이름. 처음 재는 질문이면 null */
export const lastWeek = (slug) => (lastTop[slug] ? { week: `${day(before)} 주`, top: lastTop[slug] } : null);

/** 볼거리가 많은 차례: 문과 집의 수가 많이 다른 골목부터 */
export const ordered = [...alleys].sort(
  (a, b) => b.top.length - b.homes + b.twins - (a.top.length - a.homes + a.twins) || b.answers - a.answers,
);
