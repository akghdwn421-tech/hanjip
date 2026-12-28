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
    '컨디션 리스트 클리닉 온리원 코스 COS 트리플 웨이브 헤드 눈높이 브라운 대상 메신저 폴더 엔터프라이즈 스레드 아레나 빅터 보스 아이콘 샴페인 다이와 그로우어스 스탠리 아실 트렉 제트 버킷 모나리자 이글 콜롬비아 웨버',
);
// 두 글자여도 문장 속에서 이름으로 보는 것
const SURE = set('KT CU KB GS SK LG');

const TAIL =
  /(?:에서는|에서도|이라는|이라고|이라면|에서|으로는|이나|이랑|부터|까지|보다|처럼|에는|에게|으로|이고|하고|이며|은|는|이|가|을|를|과|와|도|의|로|에|나|랑|만|등)$/;

// 줄 머리에 오지만 이름이 아닌 말
const HEADING =
  /(추천|기준|이유|장점|단점|특징|가격|요약|결론|정리|참고|주의|비교|방법|용도|순위|총평|출처|질문|답변|예산|유의|안내|후기|종류|활용|대상|혜택|배송|할인|선택|포인트|한\s*줄|이런|때$|분$|분들|경우|다면|려면|으면|까요|니다|세요|어요|아요|해요|합니다|하기|위한|좋은|있는|없는|많은|쓰는)/;

// 이 말로 끝나면 이름이 아니라 묶음의 제목이다 (종합 채용 사이트, 결제 규모 관점)
const TOPIC =
  /(사이트|플랫폼|서비스|직군|직무|분야별|업체|브랜드|유형|지수|입장|관점|여부|체크|팁|특화|중심|위주|종합|목적|도구|순)$/;
// 표의 머리글로 쓰는 말
const COLUMN =
  /^(?:(?:주요|대표|국내|추천|상위)\s*)?(?:앱|어플|카드|상품|서비스|브랜드|제품|업체|회사|기업|플랫폼|솔루션|프로그램|통신사|증권사|항공사|보험사|은행|병원|호텔|숙소|매장|쇼핑몰|사이트|프랜차이즈|모델|도구|채널|리스트|구분|항목|유형|분류|번호|기타|상황|목적|조건|타입|스타일)(?:\s*(?:\/\s*사이트|이름|명|유형|종류|리스트|목록|별))?$/;

const MARKER = /^\s*(?:#{1,6}\s+|[-*•▪●○◆■>]\s+|\d{1,2}\s*[.)위]\s*:?\s*|[①-⑳]\s*|\|\s*)*/;

// 이름 사이에 오는 기호. 1,000 의 쉼표는 아니다
const BETWEEN = /\s*(?:,(?!\d{3})|[/、·&→])\s*/;
// 상표 뒤에 이런 말이 붙으면 상표를 고른 것이 아니라 항목 제목이다 (애플 사용자라면, 올리브영 샴푸 랭킹)
const NOTE =
  /(추천|기준|이유|순위|랭킹|어워즈|검색|사용자|이용자|후기|비교|경우|라면|려면|다면|으면|하기|까요|니다|[세어아해]요|때)$/;
// 파는 곳이나 채널로 스친 말 (올리브영에서, 네이버 예약, 쿠팡 등)
const VENUE = /(?:에서|에서도|에서는|에도)$/;
const VENUE_NEXT =
  /^(?:등|기준|판매|검색|블로그|카페|리뷰|영상|예약|랭킹|어워즈|상품|후기|채널|쇼츠|공식몰|온라인몰|신상)/;

// 고른 곳이 아니라 거쳐 가는 곳으로 자주 적히는 이름 (네이버 예약으로, 삼성 갤럭시에서, 인스타그램이나).
// 목록에 있거나 셋 이상 이어 적었을 때만 고른 이름으로 본다
const ROUTE = new Set(
  '네이버|네이버 지도|네이버 카페|네이버 예약|카카오맵|카카오톡|인스타그램|페이스북|유튜브|구글|애플|삼성전자|마이크로소프트'
    .split('|')
    .map(key),
);

const trim = (s) =>
  s
    .replace(MARKER, '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s순(?:서|으로)?(?:입니다|이에요|이며|이고)?\.?$/, '') // 쿠팡, 11번가, G마켓 순입니다
    .replace(/^[\s"'“”‘’「」『』:.\-–—]+|[\s"'“”‘’「」『』:.\-–—,!?]+$/g, '')
    .trim();
/** 이름만 이어 적은 것이면 나눈다. 앞에 붙은 '순위는' 같은 말은 뗀다 */
const split = (text) => {
  const parts = text.split(BETWEEN).filter(Boolean);
  const names = parts.length > 1 && parts.every((p) => p.length <= 16 && p.split(/\s+/).length <= 3);
  return names ? parts.map((p, i) => (i ? p : p.replace(/^.*[은는]\s+(?=\S)/, ''))) : [text];
};

/**
 * 줄에서 이름이 올 만한 자리를 뽑는다. heads 는 줄 머리(표에서는 첫 칸), row 는 줄 안의 굵은 글씨다.
 * look 은 줄 머리의 생김새(번호나 점, 굵은 글씨, 뒤에 오는 기호)다. 나란히 놓인 항목인지 볼 때 쓴다
 */
function seats(line) {
  const row = [...line.matchAll(/\*\*([^*]{1,40})\*\*/g)].flatMap((m) => split(m[1]));
  const listed = MARKER.exec(line)[0].trim() !== '';
  const rest = line.replace(MARKER, '');
  const plain = rest
    .replace(/^\[([^\]]+)\]\(https?:[^)]*\)/, '$1')
    .replace(/[*`]/g, '')
    .replace(/^\d+위?\s*\|\s*/, '')
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
  const head = plain.split(/\s*[:：|]\s*|\s+[-–—]\s+/)[0];
  const heads = split(head);
  if (!listed && head.length === plain.length && plain.length > 14 && heads.length < 2) return { heads: [], row };
  const mark = plain.slice(head.length).trim()[0] || '';
  return { heads, look: [listed, rest.startsWith('**'), mark].join(), row };
}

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

/** 문장 속에 쉼표로 이어 적은 이름. 셋 이상 이어졌으면 두 글자 이름이나 흔한 말도 이름으로 본다 */
function series(line, idx, others) {
  const parts = line.split(BETWEEN).map((part) => part.split(/[\s()]+/).filter(Boolean));
  const found = new Set();
  parts.forEach((words, i) => {
    const tail = i < parts.length - 1 ? [3, 2, 1].map((n) => words.slice(-n)) : [];
    const head = i > 0 ? [3, 2, 1].map((n) => words.slice(0, n)) : [];
    const name = [...tail, ...head].map((w) => match(w, idx, others)).find(Boolean);
    if (name) found.add(key(name));
  });
  return found.size > 2 ? found : new Set();
}

/**
 * 글에서 이름을 찾는다. idx 는 회사 표, others 는 회사 표에는 없지만 AI 가 적은 적이 있는 이름이다
 * (줄인 표기 -> { n: 이름, often: 여러 답에 나왔는지 }). 드물게 나온 이름은 이름 자리에 있을 때만 받는다.
 * gone 의 closed 는 문을 닫거나 합쳐진 곳이고, 아니면 이름만 바뀐 곳이다.
 * names: 찾은 이름, maybe: 이름일 수 있어 내밀어 볼 말, old: 찾은 이름 가운데 옛 이름.
 */
export function read(text, idx, { gone = [], others = new Map(), limit = 12 } = {}) {
  const listed = new Map(); // 목록에 적힌 이름 -> 처음 나온 자리
  const rows = new Map(); // 문장 속에 셋 이상 이어 적은 이름
  const passing = new Map(); // 문장에 스친 이름
  const venues = new Map(); // 파는 곳이나 채널로 스친 이름
  const maybe = new Map();
  const blocks = []; // 같은 생김새로 나란히 놓인 줄들
  const add = (map, name, pos) => map.has(name) || map.set(name, pos);
  const lines = String(text)
    .replace(/\b([A-Za-z])[·/](?=[A-Za-z])/g, '$1') // M·A·C, G/FORE
    .replace(/\t+/g, ' | ') // 표를 복사하면 칸 사이가 탭이 된다
    .split('\n');
  const clean = lines.map((l) => body(l.replace(/\*\*/g, '')));
  const place = (i, said) => i + Math.max(0, clean[i].indexOf(said)) / 1e4;

  // 없어진 이름을 먼저 찾아 둔다
  const whole = clean.join('\n');
  const old = gone.filter((g) => (!g.only || whole.includes(g.only)) && pattern(g.find).test(whole));
  const isOld = (name) => old.find((g) => key(g.n) === key(name) || name.search(pattern(g.find)) === 0);
  const oldAt = new Map(); // 옛 이름 -> 목록에서 처음 나온 자리
  const passed = (name, pos) => {
    const g = isOld(name);
    if (g) add(oldAt, g.n, pos);
    return !!g;
  };
  const lookup = (name) => {
    const bare = name.replace(TAIL, '');
    const hit = find(name, idx) || find(bare, idx);
    if (hit && (hit.exact || !NOTE.test(name))) return hit.n;
    return (others.get(key(name)) || others.get(key(bare)))?.n;
  };
  const strange = (name) =>
    name.length > 1 &&
    name.length <= 24 &&
    name.split(/\s+/).length <= 4 &&
    ![HEADING, TOPIC, COLUMN, /^[\d.,%위]+$/].some((no) => no.test(name));

  lines.forEach((line, i) => {
    if (!line.trim()) return;
    const { heads, look, row } = seats(line);
    if (look !== blocks.at(-1)?.look) blocks.push({ look, known: 0, strange: [] });
    const block = blocks.at(-1);
    for (const name of heads.map((h) => trim(body(h))).filter(Boolean)) {
      const pos = place(i, name);
      const known = lookup(name);
      if (known || isOld(name)) block.known++;
      if (passed(name, pos)) continue;
      if (known) add(listed, known, pos);
      else if (strange(name)) block.strange.push([name, pos]);
    }
    for (const name of row.map((b) => trim(body(b))).filter(Boolean)) {
      const pos = place(i, name);
      if (passed(name, pos)) continue;
      const known = lookup(name);
      if (known) add(listed, known, pos);
      else if (strange(name) && !heads.length) add(maybe, name, pos);
    }

    const near = series(clean[i], idx, others);
    const words = clean[i].split(/[\s,./:;()\[\]{}"'“”‘’「」|~!?&+=<>·→-]+/).filter(Boolean);
    let from = 0;
    for (let w = 0; w < words.length; w++) {
      from = Math.max(from, clean[i].indexOf(words[w], from));
      for (let len = Math.min(4, words.length - w); len > 0; len--) {
        const said = words.slice(w, w + len);
        const name = match(said, idx, others);
        if (!name) continue;
        const k = key(name);
        const short = len === 1 && key(words[w].replace(TAIL, '')).length < 3;
        const plain = key(said.join(' ').replace(TAIL, '')); // '대상은'은 청정원의 다른 이름이기 전에 흔한 말이다
        const weak = !SURE.has(k) && !near.has(k) && (EVERYDAY.has(k) || EVERYDAY.has(plain) || short);
        const venue = ROUTE.has(k) || VENUE.test(said.at(-1)) || VENUE_NEXT.test(words[w + len] || '');
        // 야놀자를 옛 이름으로 셌으면 지금 이름(NOL)으로 또 세지 않는다
        if (!isOld(said.join(' ')) && !isOld(name) && !weak) {
          add(near.has(k) ? rows : venue ? venues : passing, name, i + from / 1e4);
        }
        w += len - 1;
        break;
      }
    }
  });

  for (const g of old) {
    const i = clean.findIndex((l) => pattern(g.find).test(l));
    add(listed, g.n, oldAt.get(g.n) ?? i + clean[i].search(pattern(g.find)) / 1e4);
  }

  // 아는 이름 셋 이상과 나란히 놓인 처음 보는 말은 이름이고, 하나라도 있으면 내밀어 본다
  const names = new Map(listed);
  let items = listed.size;
  for (const { known, strange: list } of blocks) {
    const sure = known > 2 && list.length < known;
    if (known + list.length > 2) items += list.length;
    if (known || !listed.size) for (const [name, pos] of list) add(sure ? names : maybe, name, pos);
  }
  // 목록으로 적힌 이름이 모자라면 이어 적은 이름, 스친 이름, 파는 곳 차례로 채운다. 나머지는 내밀어만 본다
  const few = (min) => !names.size || Math.max(names.size, min) < 3;
  for (const [more, wanted] of [
    [rows, () => few(0)],
    [passing, () => few(items)],
    [venues, () => !names.size],
  ]) {
    const into = wanted() ? names : maybe;
    for (const [name, pos] of more) if (!names.has(name)) add(into, name, pos);
  }

  // 이름이 바뀐 것까지 적었거나(고용24(워크넷)) 두 이름이 함께 있으면(NOL, 구 야놀자) 지금 이름만 남긴다
  for (const g of old) {
    const now = idx.get(key(g.now || g.n))?.n || g.now;
    if (!now || key(now) === key(g.n) || !names.has(g.n)) continue;
    const told = g.knew && pattern(g.knew).test(whole);
    if (!told && (g.closed || !names.has(now))) continue;
    add(names, now, names.get(g.n));
    names.delete(g.n);
  }

  const sorted = (map) => [...map].sort((a, b) => a[1] - b[1]).map(([name]) => name);
  return {
    names: sorted(names).slice(0, limit),
    maybe: sorted(maybe)
      .filter((n) => !names.has(n))
      .slice(0, limit),
    old: old.map((g) => g.n).filter((n) => names.has(n)),
  };
}
