// AI 답을 읽은 사람이 두 이름의 주인이 같다는 것을 알 수 있는지 원문에서 본다
import { body } from './gone.mjs';

const flat = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^0-9a-z가-힣]/g, '');
const safe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 띄어쓰기와 대소문자가 달라도 찾는 말. 한 글자 이름(려)과 짧은 영문(LF)은 낱말로 떨어져 있을 때만 찾는다 */
const word = (s) => {
  const loose = [...s.replace(/\s+/g, '')].map(safe).join('\\s*');
  if ([...s].length < 2) return `(?<![가-힣a-z])${loose}(?=[은는이가와과의,\\s(]|$)`;
  return /^[a-z&]{2,3}$/i.test(s) ? `(?<![a-z])${loose}(?![a-z])` : loose;
};
const any = (list) =>
  list.length
    ? `(?:${[...new Set(list)]
        .sort((a, b) => b.length - a.length)
        .map(word)
        .join('|')})`
    : '(?!)';

/** 회사를 흔히 줄여 부르는 말 */
const TAIL = /\s*(그룹|홀딩스|홀딩그룹|컴퍼니즈|코퍼레이션|패션부문|교육|비즈온)$/;
/** 회사 표의 이름과 다르게 부르는 말 */
const CALLED = {
  킴벌리클라크: ['유한킴벌리'],
  현대백화점그룹: ['한섬'],
  '스와치 그룹': ['Swatch Group'],
  아머스포츠: ['Amer Sports'],
  케링: ['Kering'],
  리치몬트: ['Richemont', '리치몽'],
  로레알그룹: ["L'Oreal"],
  '에스티로더 컴퍼니즈': ['Estee Lauder'],
};

/** 이름을 적을 때 쓰는 여러 꼴. 별표는 회사 표에서 앞말로도 찾는다는 표시라 뗀다 */
const forms = (owner, name) => {
  const member = owner.members.find((m) => m.n === name);
  return [name, ...(member?.a || [])].map((x) => x.replace(/\*$/, '').replace(/\s*\(.*?\)/g, '')).filter(Boolean);
};

const sentences = (text) => body(text).split(/\n+|(?<=[.!?。])\s+/);

/** 견주거나 함께 보라고 권하는 말 */
const COMPARE = /비교|교차|견주|견줘|번갈아|(두|세|네|\d)\s*(곳|개|가지)/;
/** 이름 전부를 한 문장에 놓고 비교해 보라고 적은 문장. 없으면 undefined */
export function versus(text, names, owner) {
  const spots = names.map((n) => new RegExp(any(forms(owner, n)), 'i'));
  return sentences(text)
    .find((line) => COMPARE.test(line) && spots.every((s) => s.test(line)))
    ?.replace(/^\s*(?:[-•]|\d+[.)])\s*/, '')
    .replace(/\s+([,.:)])/g, '$1')
    .trim();
}

/** 특징, 대표 모델처럼 딱지로 시작하는 줄. 바로 위에서 이름을 적은 줄에 딸려 있다 */
const LABEL = /^(?:[-•*]\s*)?(?:주요 |추천 |대표 )?(?:특징|설명|소개|장점|강점|이유|모델|제품|가격대?)\s*[:：]/;
/** 한 이름을 다른 이름의 무엇이라고 소개한 줄. 점핏: 사람인이 운영하는 서비스, 탐사: 쿠팡의 PB 브랜드, 튜더: 롤렉스의 동생 브랜드 */
function kin(text, each) {
  let head = '';
  for (const line of body(text).split(/\n+/)) {
    if (!line.trim()) continue;
    if (!LABEL.test(line.trim())) head = line;
    for (const a of each) {
      const named = new RegExp(any(a), 'i').exec(head.slice(0, 40));
      const rest = named && (head === line ? line.slice(named.index + named[0].length) : line);
      if (!rest) continue;
      const other = any(each.filter((b) => b !== a).flat());
      const run = `(?:이|가|에서)\\s*(?:직접\\s*)?(?:운영|만든|만드는|내놓은|선보인|개발)`;
      const own = `(?:의|에\\s*속한)\\s*(?:[가-힣]+\\s+){0,2}(?:PB|세컨드|서브|동생|하위|자체)?\\s*(?:브랜드|버전)`;
      if (new RegExp(`${other}(?:사|\\s*그룹)?\\s*(?:${run}|${own})`, 'i').test(rest)) return line.trim();
    }
  }
  return null;
}

/**
 * text 는 답 원문, names 는 그 답이 적은 한 회사의 이름들, owner 는 회사 표의 그 회사다.
 * 같은 회사라는 말이 있거나, 한 이름이 다른 이름에 딸려 적혔거나, 이름 둘 이상에 저마다 회사 이름이 붙었으면
 * 그 대목을 준다. 없으면 null.
 */
export function ties(text, names, owner) {
  const lines = sentences(text);
  const each = names.map((n) => forms(owner, n));
  const others = owner.members.filter((m) => !names.includes(m.n)).map((m) => flat(m.n));
  const full = [owner.name, ...(owner.also || []), ...(CALLED[owner.name] || [])];
  // 줄여 부른 말이 다른 상표이기도 하면(폭스바겐그룹의 폭스바겐) 쓰지 않는다
  const own = [
    ...full,
    ...full.map((x) => x.replace(TAIL, '')).filter((x) => x.length > 1 && !others.includes(flat(x))),
  ];
  const re = (source) => new RegExp(source, 'i');
  const spots = each.map((f) => re(any(f)));
  const first = (test) => lines.find(test)?.trim();
  const all = any([...each.flat(), ...own]);

  // 같은 회사, 형제차, ○○을 자회사로, 합쳤다
  const same = re(
    `같은\\s*(${all}\\s*)?(회사|그룹|계열|모회사|모기업|운영사|제조사)|형제\\s*(차|브랜드|모델)|자매\\s*(브랜드|회사)|통신\\s*3?사\\s*(계열|자회사)|${all}\\s*(을|를)\\s*자회사`,
  );
  const merged = /통합(?!\s*(관리|검색|조회|회원|보안))|합병|합쳐|인수/;
  const plainly =
    first((l) => same.test(l)) || first((l) => merged.test(l) && spots.filter((s) => s.test(l)).length > 1);
  if (plainly) return plainly;
  const kind = kin(text, each);
  if (kind) return kind;

  // 한 이름이 다른 이름에 딸려 있다: 카카오VX (프렌즈 스크린), 코스트코 커클랜드, CJ제일제당의 해찬들
  for (const a of each) {
    for (const b of each) {
      if (a === b) continue;
      const of = re(`${any(a)}\\s*(계열|자회사|산하|(를|을)\\s*만든)`);
      const pair = re(
        `${any(a)}([\\s'"‘“–—-]{1,4}|의\\s+([가-힣]+\\s*){0,2})${any(b)}|${any(a)}[^\\n()|,]{0,14}\\((?!또는|혹은)[^()\\n]{0,24}${any(b)}|${any(b)}(은|는|\\s고추장은)\\s*${any(a)}의`,
      );
      const hit = first((l) => pair.test(l) || (of.test(l) && re(any(b)).test(l)));
      if (hit) return hit;
    }
  }

  // 이름마다 회사 이름이 붙어 있다: 이름 안에 들었거나(카카오T) 같은 줄이나 다음 줄에 따로 적혀 있다
  const boss = re(any(own));
  const run = re(
    `${any(own)}[)\\s]*(그룹)?(이|가|에서|의)?\\s*(직접\\s*)?(운영|만든|만드는|내놓은|브랜드|계열|자회사|산하|소속)`,
  );
  const inside = (f) => f.some((x) => own.some((o) => flat(x).includes(flat(o)) || flat(o).includes(flat(x))));
  // 이름에 회사 이름이 든 문(네이버 시리즈)이 있으면, 나란히 적힌 회사 이름은 그 문을 가리킨다. 바로 붙어 있을 때만 친다
  const brand = each.some((f) => f.some((x) => own.some((o) => flat(x).includes(flat(o)))));
  const beside = (f) =>
    re(`${any(own)}[\\s'"‘“–—-]{1,4}${any(f)}|${any(f)}[^\\n()|,]{0,14}\\((?!또는|혹은)[^()\\n]{0,24}${any(own)}`);
  const doors = new RegExp(any(each.flat().filter((x) => !own.some((o) => flat(o).includes(flat(x))))), 'gi');
  let shown = '';
  const tied = each.filter((f, i) => {
    if (inside(f)) return true;
    if (!lines.some((l) => spots[i].test(l))) return !!shown; // 원문에 다르게 적힌 이름은 앞선 이름을 따른다
    const hit = lines.findIndex(
      (l, k) =>
        spots[i].test(l) &&
        (run.test(l) || run.test(lines[k + 1] || '') || (brand ? beside(f).test(l) : boss.test(l.replace(doors, ' ')))),
    );
    if (hit >= 0) shown ||= lines[hit].trim();
    return hit >= 0;
  });
  return (tied.length > 1 && shown) || null;
}
