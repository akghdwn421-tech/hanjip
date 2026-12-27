// 사람이 글로 쓴 표(owners.txt, alias.txt)를 읽는다. '#' 로 시작하는 줄은 설명이다
import { key } from './core.mjs';

const lines = (text) => text.split(/\r?\n/).filter((l) => l.trim() && l[0] !== '#');
const split = (text, mark) =>
  text
    .split(mark)
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * 회사 표. 한 줄이 회사 하나다.
 *   번호 | 회사 = 다른 이름 | 무엇 | 근거 주소(빈칸으로 여러 개) | 이름=다른 표기=... ; 이름 ; ...
 * 물결표로 시작하는 표기는 근거 쪽을 대조할 때만 쓴다.
 */
export function owners(text) {
  return lines(text).map((line) => {
    const [id, company, what, src, list = ''] = line.split('|').map((s) => s.trim());
    const [name, ...also] = split(company, '=');
    const members = split(list, ';').map((one) => {
      const [n, ...a] = split(one, '=').filter((s) => s[0] !== '~');
      return n.endsWith('*') ? { n: n.slice(0, -1), a: [n, ...a] } : { n, a };
    });
    return { id, name, ...(also.length ? { also } : {}), what, src: split(src, /\s+/), members };
  });
}

/**
 * 회사 표에 없는 상표의 다른 표기: 대표 이름=다른 표기=...  ->  { 줄인 표기: 대표 이름 }
 * 별표로 끝나면 제품 이름 앞에 붙은 것도 묶는다.
 * '@분야' 나 '@#질문 주소 일부' 로 시작하는 줄은 거기서만 쓰고, 회사 표보다 먼저 본다(first).
 */
export function alias(text, category = '', slug = '') {
  const common = {};
  const first = {};
  for (const line of lines(text)) {
    const scoped = line.match(/^@(\S+)\s+(.*)$/);
    if (scoped) {
      const [, scope] = scoped;
      const here = scope[0] === '#' ? slug.includes(scope.slice(1)) : category.split('-').includes(scope);
      if (!here) continue;
    }
    const forms = split(scoped ? scoped[2] : line, '=');
    const into = scoped ? first : common;
    for (const form of forms) {
      const k = key(form);
      if (!k) continue;
      into[k] ??= forms[0];
      if (form.endsWith('*')) into[k + '*'] ??= forms[0];
    }
  }
  return { ...common, ...first, first };
}
