// 제품 이름을 상표로 줄인다: "라운드랩 자작나무 수분 선크림" -> "라운드랩"
import { find, key } from './core.mjs';

const words = (name) =>
  String(name)
    .replace(/\(.*?\)/g, ' ')
    .split(/[\s\-–—:,/]+/)
    .filter(Boolean);
const bare = (name) =>
  String(name)
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim() || String(name);

// 차 이름 앞에 붙는 말과 연식. 떼지 않으면 '디 올 뉴 그랜저'가 디올이 되고 '2027 쏘렌토'의 상표가 2027이 된다
const NEW =
  /^\s*(?:20\d\d(?:\s*년형?)?\s+(?=\S))?(?:(?:(?:디|더)\s+올(?:\s*뉴)?|(?:디|더)\s+뉴|올\s*뉴|신형|(?:the\s+)?all[\s-]*new)\s+(?=\S))?/i;

// 상표가 아니라 흔한 말로 시작하는 이름은 첫 낱말로 묶지 않는다
const PLAIN = new Set(
  (
    '더 the new le la 라 르 데 레 엘 제주 한국 국산 유기농 호텔 그랜드 아메리칸 샤토 마이 오리지널 프리미엄 미니 아쿠아 내 혜자로운 ' +
    '서울 강원 전남 전북 경북 경남 충남 충북 부산 우리 디 이 그 원 올 굿 베스트 스마트 에어 홈 키즈 베이비 닥터 dr st san saint ' +
    'chateau domaine santa 산타 무선 휴대용 접이식 자동 전기 가정용 국내산 수제 생활 저당 제로 순 참 진 총각 옛날 우유 요거트 커피 콜드브루'
  ).split(' '),
);

/** 한 분야에 나온 이름 전부로 상표 사전을 만든다. one: 그 자체로 불린 이름, head: 같은 첫 낱말로 시작하는 이름들 */
export function lexicon(entities) {
  const one = new Map();
  const head = new Map();
  for (const entity of entities) {
    const k = key(entity.name);
    if (!k) continue;
    if (!one.has(k)) one.set(k, { name: bare(entity.name), n: 0 });
    one.get(k).n++;
    const parts = words(entity.name);
    if (parts.length < 2) continue;
    const first = key(parts[0]);
    if (!head.has(first)) head.set(first, new Set());
    head.get(first).add(k);
  }
  return { one, head };
}

/** 이름 하나의 상표. 분야에서만 쓰는 표기, 회사 표, 표기 표, 상표 사전 차례로 본다. 찾지 못하면 괄호만 뗀 제 이름이다 */
export function brand(full, { idx, alias = {}, lex } = {}) {
  const name = String(full).replace(NEW, '');
  const k = key(name);
  const parts = words(name);
  const heads = [];
  for (let i = Math.min(4, parts.length - 1); i > 0; i--) heads.push(key(parts.slice(0, i).join('')));
  const lookup = (table) => table && (table[k] || heads.map((h) => table[h + '*']).find(Boolean));

  const own = lookup(alias.first);
  if (own) return own;
  const known = idx && find(name, idx);
  if (known) return known.n;
  const listed = lookup(alias);
  if (listed) return listed;
  if (!lex) return bare(name);
  for (const h of heads) if (h.length > 1 && !PLAIN.has(h) && lex.one.has(h)) return alias[h] || lex.one.get(h).name;
  const first = parts.length > 1 ? key(parts[0]) : '';
  if (first.length > 1 && !PLAIN.has(first) && (lex.head.get(first)?.size || 0) >= 3) return alias[first] || parts[0];
  return bare(name);
}
