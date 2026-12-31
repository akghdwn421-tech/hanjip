// 이름을 집(회사)으로 묶는 계산. 사이트를 만들 때와 브라우저, 시험이 같은 파일을 쓴다.

/** 견주기 쉬운 꼴로 줄인다: 괄호, 띄어쓰기, 기호, 대소문자를 없앤다 */
export const key = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/\(.*?\)/g, '')
    .replace(/[^0-9a-z가-힣]/g, '');

/**
 * owners.json 을 이름표로 바꾼다: 이름 -> { h: 집 번호, n: 대표 이름 }
 * 별표로 끝나는 표기(기아*)는 제품 이름 앞에 붙은 상표로도 찾는다. 그 목록이 pre 다.
 */
export function index(owners) {
  const map = new Map();
  map.pre = new Map();
  owners.forEach((house, h) => {
    for (const member of house.members) {
      for (const name of [member.n, ...(member.a || [])]) {
        const k = key(name);
        if (!k) continue;
        const value = { h, n: member.n };
        if (!map.has(k)) map.set(k, value);
        if (name.endsWith('*') && !map.pre.has(k)) map.pre.set(k, value);
      }
    }
  });
  return map;
}

/** 이름 하나가 어느 집인지. exact 가 거짓이면 제품 이름이다 (기아 EV3 -> 기아) */
export function find(name, idx) {
  const hit = idx.get(key(name));
  if (hit) return { ...hit, exact: true };
  const words = String(name)
    .replace(/\(.*?\)/g, ' ')
    .split(/[\s\-–—:,/]+/)
    .filter(Boolean);
  for (let i = Math.min(4, words.length - 1); i > 0; i--) {
    const k = key(words.slice(0, i).join(''));
    const head = idx.pre?.get(k) || (i > 1 && idx.get(k));
    if (head) return { ...head, exact: false };
  }
  return null;
}

/** 회사 표에 없는 이름이 혼자 사는 집의 번호. 한자뿐인 이름은 견줄 꼴이 비어서 이름 그대로 쓴다 */
export const solo = (name) => 'solo-' + (key(name) || name);

/** 이름 목록을 집별로 묶는다. 표에 없는 이름은 혼자 사는 집이 된다 */
export function group(names, owners, idx = index(owners)) {
  const houses = new Map();
  for (const name of names) {
    const hit = find(name, idx);
    const id = hit ? owners[hit.h].id : solo(name);
    if (!houses.has(id)) houses.set(id, { id, owner: hit ? owners[hit.h] : null, names: [] });
    houses.get(id).names.push(name);
  }
  return [...houses.values()].sort((a, b) => b.names.length - a.names.length);
}

/**
 * 이름만 봐도 아는 한집인지 (KT와 KT M모바일, 카카오뱅크와 카카오페이).
 * 묶인 이름이 모두 같은 낱말을 품고, 그 낱말이 회사 이름에도 있으면 그렇다고 본다.
 */
export function plain(house) {
  if (house.names.length < 2 || !house.owner) return false;
  const names = house.names.map(key);
  const owner = [house.owner.name, ...(house.owner.also || [])].map(key).join(' ');
  const short = names.reduce((a, b) => (a.length <= b.length ? a : b));
  for (let len = short.length; len > 1; len--) {
    for (let i = 0; i + len <= short.length; i++) {
      const word = short.slice(i, i + len);
      if (owner.includes(word) && names.every((n) => n.includes(word))) return true;
    }
  }
  return false;
}

/** 알고 보니 한집: 이름 둘 이상이 한 회사인데 이름만 봐서는 모르는 집 */
export const twins = (houses) => houses.filter((h) => h.names.length > 1 && !plain(h));

/** 두드린 문 채점 */
export function judge(picked, houses) {
  const multi = houses.filter((h) => h.names.length > 1);
  if (!picked.length) return { kind: 'none' };
  if (!multi.length) return { kind: 'all-different' };
  const homeOf = (name) => houses.find((h) => h.names.includes(name));
  const count = new Map();
  for (const name of picked) count.set(homeOf(name), (count.get(homeOf(name)) || 0) + 1);
  const [best, n] = [...count].sort((a, b) => b[1] - a[1])[0];
  const stray = picked.filter((name) => homeOf(name).names.length === 1);
  if (multi.every((h) => (count.get(h) || 0) === h.names.length) && !stray.length) return { kind: 'perfect' };
  if (count.size === 1 && n > 1) {
    if (n === best.names.length) return { kind: 'pair', house: best };
    return { kind: 'part', house: best, miss: best.names.filter((name) => !picked.includes(name)) };
  }
  if (n > 1) return { kind: 'mixed', house: best, stray };
  return { kind: 'miss' };
}

/** 집마다 하나씩 남기고, 순위 아래에서 다른 집으로 빈자리를 채운다. shut 에 든 이름(문 닫은 곳)은 남기지도 채우지도 않는다 */
export function refill(names, more, owners, { n = names.length, idx = index(owners), shut = [] } = {}) {
  const homeId = (name) => {
    const hit = find(name, idx);
    return hit ? owners[hit.h].id : solo(name);
  };
  const seen = new Set();
  const take = (name) => {
    const id = homeId(name);
    if (shut.includes(name) || seen.has(id)) return false;
    seen.add(id);
    return true;
  };
  const keep = names.filter(take);
  const add = [];
  for (const name of more) {
    if (keep.length + add.length >= n) break;
    if (take(name)) add.push(name);
  }
  return { keep, add, drop: names.filter((name) => !keep.includes(name)) };
}

/** 한 줄에 문 cap 개까지 들어가게 집을 줄 세운다. 큰 집부터 놓고 남는 자리에 맞는 집을 찾는다 */
export function pack(houses, cap) {
  const left = [...houses];
  const out = [];
  while (left.length) {
    let room = cap;
    for (let i = 0; i < left.length && room;) {
      const width = Math.min(left[i].names.length, cap);
      if (width > room) i++;
      else {
        room -= width;
        out.push(left.splice(i, 1)[0]);
      }
    }
  }
  return out;
}

// ── 우리말 다듬기 ──
const ALONE = ['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const BEFORE = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
for (let i = 1; i < 10; i++) [ALONE, BEFORE].forEach((list) => list.push('열' + list[i])); // 열하나, 열한
/** 하나, 둘, 셋 */
export const num = (n) => ALONE[n] ?? String(n);
/** 한 곳, 두 곳, 세 곳 */
export const cnt = (n) => BEFORE[n] ?? String(n);
/** 1,358 */
export const many = (n) => n.toLocaleString('ko');

/** 받침에 따라 은/는, 과/와, 이/가, 을/를 을 고른다 */
export function josa(word, withFinal, without) {
  const s = String(word).replace(/[)\]]+$/, '');
  const c = s.charCodeAt(s.length - 1);
  const final = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : /[013678lmnr]$/i.test(s);
  return word + (final ? withFinal : without);
}

/** 받침에 따라 ~로, ~으로 를 고른다. ㄹ 받침은 '로'다 */
export function ro(word) {
  const s = String(word).replace(/[)\]]+$/, '');
  const c = s.charCodeAt(s.length - 1);
  const final = (c - 0xac00) % 28;
  const hangul = c >= 0xac00 && c <= 0xd7a3;
  return word + ((hangul ? final > 0 && final !== 8 : /[036mn]$/i.test(s)) ? '으로' : '로');
}

/** 2026-12-17 -> 2026년 12월 17일. 2025-04 나 2024 처럼 짧아도 된다 */
export const day = (date) =>
  date
    .split('-')
    .map((x, i) => Number(x) + ['년', '월', '일'][i])
    .join(' ');

/** 2026-12-17 -> 2026. 12. 17 */
export const dots = (date) => date.split('-').map(Number).join('. ');

/** 가, 나와 다 */
export const and = (list) =>
  list.length < 2 ? String(list[0] ?? '') : `${josa(list.slice(0, -1).join(', '), '과', '와')} ${list.at(-1)}`;

export const escape = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
