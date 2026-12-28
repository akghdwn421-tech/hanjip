// 결과를 보고 AI 에게 다시 물을 문장을 만든다
import { and, josa, key } from './core.mjs';

/** 닥터지와 라로슈포제는 로레알그룹 것이니까. 이름 가운데 회사 이름이 있으면 그 이름의 것이라고 적는다 */
const oneHouse = ({ names, owner }) => {
  const self = names.find((n) => key(n) === key(owner.name));
  const rest = names.filter((n) => n !== self);
  return `${josa(and(rest), '은', '는')} ${self || owner.name} 것이니까 한 곳으로 세어 줘.`;
};

/**
 * topic 이 있으면 그 질문을 다시 묻고, 없으면 남긴 이름끼리 비교해 달라고 한다.
 * shut 은 없어진 이름, renamed 는 이름만 바뀐 곳이고 둘 다 { ask } 에 할 말이 들어 있다.
 */
export function again({ topic, houses, shut = {}, renamed = {} }, keep) {
  const alive = houses.map((h) => ({ ...h, names: h.names.filter((n) => !shut[n]) }));
  const same = alive.filter((h) => h.names.length > 1);
  const gone = houses
    .flatMap((h) => h.names)
    .map((n) => (shut[n] || renamed[n])?.ask)
    .filter(Boolean);
  if (topic) {
    return [
      `${topic} 다시 추천해 줘.`,
      ...same.map(oneHouse),
      ...gone,
      '같은 회사가 운영하는 곳은 하나만 넣고, 이름마다 운영 회사를 같이 적어 줘.',
    ].join(' ');
  }
  const dropped = same.map((h) => {
    const stay = h.names.find((n) => keep.includes(n));
    return `${josa(and(h.names.filter((n) => n !== stay)), '은', '는')} ${josa(stay, '과', '와')} 같은 ${h.owner.name} 것이라 뺐어.`;
  });
  const start =
    keep.length > 1
      ? `${josa(and(keep), '을', '를')} 비교해 줘.`
      : `${josa(keep[0] || '', '과', '와')} 비교할 곳을 찾고 있어.`;
  return [start, ...dropped, ...gone, '이 회사들과 주인이 다른 곳을 두 곳 더 추천해 줘.'].join(' ');
}

/** 이미 쓰는 회사를 빼고 같은 것을 다시 추천받는 말. used 는 그 회사 것으로 먼저 고른 이름이다 */
export function instead({ text, owner, used }) {
  const ask = /[.?!]$/.test(text) ? text : text + '.';
  const why = key(used) === key(owner) ? '이미 쓰고 있어.' : `${josa(used, '을', '를')} 이미 쓰고 있어.`;
  return `${ask} ${owner} 것은 빼 줘. ${why} 이름마다 어느 회사 것인지도 같이 적어 줘.`;
}

/** 문장을 담아 바로 여는 주소. 누른 사람의 브라우저에서만 열린다 */
export const places = [
  ['ChatGPT', (text) => 'https://chatgpt.com/?q=' + encodeURIComponent(text)],
  ['Claude', (text) => 'https://claude.ai/new?q=' + encodeURIComponent(text)],
  ['구글 AI 모드', (text) => 'https://www.google.com/search?udm=50&q=' + encodeURIComponent(text)],
];
