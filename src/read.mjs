// 붙여 넣은 글(AI 답, 견적 받은 곳 목록)에서 이름을 찾는다. 글은 브라우저 안에서만 읽는다.
import { find, key } from './core.mjs';
import { body, pattern } from './gone.mjs';

const set = (text) => new Set(text.split(/\s+/).map(key));

// 상표이면서 흔한 말이기도 한 이름. 줄 머리나 굵은 글씨, 쉼표 목록에 있을 때만 이름으로 본다
const EVERYDAY = set(
  '타임 시스템 마인 시리즈 자주 새로 화이트 크림 밴드 당근 캐치 연작 어뮤즈 우리 하나 토스 오아시스 테라 맥스 비트 노트 ' +
    '카스 하이트 켈리 클라우드 로얄 메디안 테크 맥 려 놀 도브 다방 비츠 샤프 레이 스타일 멀티 이솝 망고 자라 포스트 리츠 ' +
    '미니 원 다시다 백설 마이 스파크 샤크 닌자 캐리어 에피소드 스위트홈 빅토리아 아이리스 블루밍 플렉스 오브제 프리티 ' +
    '블라인드 그라펜 무빙 미생 클린 카멜 디스코 트롤리 솔리드 레토 네모 나드 머지 반디 버튼 스타 쇼트 그립 스파클 크로스오버 ' +
    '아레나 빅터 보스 아이콘 샴페인 다이와 그로우어스 스탠리 아실 트렉 제트 버킷 모나리자 이글 콜롬비아 웨버',
);
// 두 글자여도 문장 속에서 이름으로 보는 것
const SURE = set('KT CU KB GS SK LG');

const TAIL =
  /(?:에서는|에서도|이라는|이라고|이라면|에서|으로는|이나|이랑|부터|까지|보다|처럼|에는|에게|으로|이고|하고|이며|은|는|이|가|을|를|과|와|도|의|로|에|나|랑|만|등)$/;

// 줄 머리에 오지만 이름이 아닌 말
const HEADING =
  /(추천|기준|이유|장점|단점|특징|가격|요약|결론|정리|참고|주의|비교|방법|용도|순위|총평|출처|질문|답변|예산|유의|안내|후기|종류|활용|대상|혜택|배송|할인|선택|포인트|한\s*줄|이런|때$|분$|분들|경우|다면|려면|으면|까요|니다|세요|어요|아요|해요|합니다|하기|위한|좋은|있는|없는|많은|쓰는)/;

const MARKER = /^\s*(?:#{1,6}\s+|[-*•▪●○◆■>]\s+|\d{1,2}\s*[.)위]\s*:?\s*|[①-⑳]\s*|\|\s*)*/;

/** 줄에서 이름이 올 만한 자리를 뽑는다: 굵은 글씨, 줄 머리, 표의 첫 칸, 쉼표로만 이어진 목록 */
function seats(line) {
  const out = [...line.matchAll(/\*\*([^*]{1,40})\*\*/g)].map((m) => m[1]);
  const listed = MARKER.exec(line)[0].trim() !== '';
  const plain = line.replace(MARKER, '').replace(/[*`]/g, '').trim();
  const parts = plain.split(/\s*[,/、]\s*/).filter(Boolean);
  if (parts.length > 1 && parts.every((p) => p.length <= 16 && p.split(/\s+/).length <= 3)) return [...out, ...parts];
  const head = plain.split(/\s*[:：|]\s*|\s+[-–—]\s+|\s*\(/)[0];
  if ((listed || head.length < plain.length || plain.length <= 14) && head.split(/\s+/).length <= 4) out.push(head);
  return out;
}

const trim = (s) =>
  s
    .replace(/\(.*?\)/g, '')
    .replace(/^[\s"'“”‘’「」『』:.\-–—]+|[\s"'“”‘’「」『』:.\-–—,!?]+$/g, '')
    .trim();

/** 낱말 묶음이 사전에 있는지. 조사는 떼고 본다 */
function match(words, idx, others) {
  const joined = words.join(' ');
  for (const form of [joined, joined.replace(TAIL, '')]) {
    const k = key(form);
    if (k.length < 2) continue;
    const name = idx.get(k)?.n || (others.get(k)?.often && others.get(k).n);
    if (name) return name;
  }
  return null;
}

/**
 * 글에서 이름을 찾는다. idx 는 회사 표, others 는 회사 표에는 없지만 AI 가 적은 적이 있는 이름이다
 * (줄인 표기 -> { n: 이름, often: 여러 답에 나왔는지 }). 드물게 나온 이름은 이름 자리에 있을 때만 받는다.
 * gone 의 closed 는 문을 닫거나 합쳐진 곳이고, 아니면 이름만 바뀐 곳이다.
 * names: 찾은 이름, maybe: 이름 자리에 있지만 처음 보는 말, old: 그 가운데 옛 이름
 */
export function read(text, idx, { gone = [], others = new Map(), limit = 12 } = {}) {
  const at = new Map(); // 이름 -> 처음 나온 자리
  const maybe = new Map();
  const add = (map, name, pos) => map.has(name) || map.set(name, pos);
  const lines = String(text).split('\n');
  const clean = lines.map((l) => body(l.replace(/\*\*/g, '')));

  // 없어진 이름을 먼저 찾아 표시해 둔다
  const whole = clean.join('\n');
  const old = gone.filter((g) => (!g.only || whole.includes(g.only)) && pattern(g.find).test(whole));
  const isOld = (name) => old.find((g) => key(g.n) === key(name) || name.search(pattern(g.find)) === 0);
  for (const g of old) {
    const pos = whole.search(pattern(g.find));
    add(at, g.n, whole.slice(0, pos).split('\n').length - 1 + pos / 1e6);
  }

  lines.forEach((line, i) => {
    seats(line).forEach((seat, j) => {
      const name = trim(body(seat));
      if (!name || name.length > 24 || isOld(name)) return;
      const hit = find(name, idx) || find(name.replace(TAIL, ''), idx);
      const known = hit?.n || others.get(key(name))?.n || others.get(key(name.replace(TAIL, '')))?.n;
      if (known) add(at, known, i + j / 100);
      else if (name.length > 1 && !HEADING.test(name) && !/^\d+$/.test(name)) add(maybe, name, i + j / 100);
    });
    const words = clean[i].split(/[\s,./:;()\[\]{}"'“”‘’「」|~!?&+=<>-]+/).filter(Boolean);
    for (let w = 0; w < words.length; w++) {
      for (let len = Math.min(4, words.length - w); len > 0; len--) {
        const said = words.slice(w, w + len);
        const name = match(said, idx, others);
        if (!name) continue;
        if (isOld(said.join(' '))) {
          w += len - 1; // 야놀자를 옛 이름으로 셌으면 지금 이름(NOL)으로 또 세지 않는다
          break;
        }
        const k = key(name);
        const weak = !SURE.has(k) && (EVERYDAY.has(k) || (len === 1 && key(words[w].replace(TAIL, '')).length < 3));
        if (!weak && !isOld(name)) add(at, name, i + 0.5 + w / 1000);
        w += len - 1;
        break;
      }
    }
  });

  // 한 글에 옛 이름과 지금 이름이 함께 있으면(NOL, 구 야놀자) 지금 이름만 남긴다
  for (const g of old) {
    const now = idx.get(key(g.n))?.n;
    if (!g.closed && now && key(now) !== key(g.n) && at.has(now)) at.delete(g.n);
  }

  const sorted = (map) => [...map].sort((a, b) => a[1] - b[1]).map(([name]) => name);
  return {
    names: sorted(at).slice(0, limit),
    maybe: sorted(maybe).slice(0, limit),
    old: old.map((g) => g.n).filter((n) => at.has(n)),
  };
}
