// GenRank 의 답 모음 하나를 골목 하나로 줄인다. 원문은 옮기지 않고 이름과 횟수만 남긴다.
import { find, group, index, key, twins } from './core.mjs';
import { ties } from './ties.mjs';

const usable = (result) => (result.responses || []).filter((r) => r.status === 'ok' && r.entities?.length);
const inOrder = (entities) => [...entities].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));

/**
 * 질문 하나의 답들 -> 이름마다 몇 개의 답에 나왔는지(n)와 평균 차례(at).
 * result 는 /questions/results 의 results[] 한 칸, name 은 표기를 하나로 모으는 함수다.
 * 제품 이름으로만 불렸으면 가장 많이 불린 제품을 item 에 남긴다. alias 는 상표의 다른 표기(Chanel)인지 가려 준다.
 */
export function tally(result, name = (n) => n, alias = () => false) {
  const all = new Map();
  const answers = usable(result);
  for (const answer of answers) {
    const seen = new Set();
    inOrder(answer.entities).forEach((entity, i) => {
      const brand = name(entity.name);
      const k = key(brand) || entity.id;
      if (!all.has(k)) all.set(k, { name: brand, n: 0, at: 0, forms: new Map() });
      const row = all.get(k);
      const form = row.forms.get(entity.name) || { slug: entity.slug, count: 0 };
      form.count++;
      row.forms.set(entity.name, form);
      if (seen.has(k)) return;
      seen.add(k);
      row.n++;
      row.at += entity.rank ?? i + 1;
    });
  }
  const names = [...all.values()].map(({ forms, name: brand, n, at }) => {
    const list = [...forms].sort((a, b) => b[1].count - a[1].count || a[0].length - b[0].length);
    const self = list.find(([form]) => key(form) === key(brand) || alias(form));
    const item = self
      ? null
      : list[0][0]
          .replace(/\s*\(.*?\)/g, '')
          .replaceAll('·', ', ')
          .trim();
    return { name: brand, n, at: at / n, slug: (self || list[0])[1].slug, item };
  });
  names.sort((a, b) => b.n - a.n || a.at - b.at || a.name.localeCompare(b.name, 'ko'));
  return { answers: answers.length, names };
}

/**
 * 골목 하나. top 은 가장 많은 답에 나온 여섯 이름, more 는 그다음 이름들이다.
 * by 는 AI 하나가 적은 이름과, 그 이름들을 회사로 센 수(homes), 알고 보니 한집인 이름이 있는지(twice),
 * 있다면 같은 회사라는 것을 그 답을 읽고 알 수 있는지(told).
 */
export function alley(result, meta, owners, { idx = index(owners), max = 6, name, alias } = {}) {
  const toBrand = name || ((n) => (find(n, idx)?.exact ? find(n, idx).n : n));
  const { answers, names } = tally(result, toBrand, alias);
  const known = names.slice(0, max * 3);
  const model = new Map((result.models || []).map((m) => [m.model_id, m.name]));
  const shown = new Map(names.map((o) => [key(o.name), o.name]));
  const by = usable(result).map((answer) => {
    const list = inOrder(answer.entities).map((e) => shown.get(key(toBrand(e.name))) || toBrand(e.name));
    const unique = [...new Set(list)].slice(0, 10);
    const houses = group(unique, owners, idx);
    const same = twins(houses);
    return {
      m: model.get(answer.model_id) || answer.model_id,
      names: unique,
      homes: houses.length,
      twice: same.length > 0,
      told: same.some((h) => ties(answer.response_text, h.names, h.owner)),
    };
  });
  return {
    slug: result.question.slug,
    text: result.question.text,
    cat: meta.cat,
    catName: meta.name,
    week: result.week_start,
    answers,
    top: names.slice(0, max).map((o) => o.name),
    more: names.slice(max, max * 3).map((o) => o.name),
    n: Object.fromEntries(known.map((o) => [o.name, o.n])),
    gr: Object.fromEntries(known.map((o) => [o.name, o.slug])),
    item: Object.fromEntries(known.filter((o) => o.item).map((o) => [o.name, o.item])),
    by,
  };
}

/** AI 마다 답이 몇 개이고, 한 회사의 이름을 둘 이상 적은 답이 몇 개이고(twice), 그 사실을 알려 준 답이 몇 개인지(told) */
export function byModel(alleys) {
  const all = new Map();
  for (const a of alleys) {
    for (const answer of a.by) {
      if (!all.has(answer.m)) all.set(answer.m, { m: answer.m, answers: 0, twice: 0, told: 0 });
      const row = all.get(answer.m);
      row.answers++;
      if (answer.twice) row.twice++;
      if (answer.told) row.told++;
    }
  }
  return [...all.values()].sort((a, b) => b.twice / b.answers - a.twice / a.answers);
}

/**
 * 회사로 묶어 센 횟수: 답 하나에 그 집 이름이 하나라도 나오면 1.
 * heard: [{ cat, slug, names }] 답 하나가 한 칸이다. 돌려주는 값은 회사 번호 -> { answers, questions, names, cats }
 */
export function census(heard, owners, idx = index(owners)) {
  const all = new Map();
  for (const { cat, slug, names } of heard) {
    const homes = new Map();
    for (const name of names) {
      const hit = find(name, idx);
      if (!hit) continue;
      const id = owners[hit.h].id;
      if (!homes.has(id)) homes.set(id, new Set());
      homes.get(id).add(hit.n);
    }
    for (const [id, set] of homes) {
      if (!all.has(id)) all.set(id, { answers: 0, asked: new Set(), names: {}, cats: {} });
      const row = all.get(id);
      row.answers++;
      row.asked.add(slug);
      row.cats[cat] = (row.cats[cat] || 0) + 1;
      for (const n of set) row.names[n] = (row.names[n] || 0) + 1;
    }
  }
  const out = {};
  for (const [id, { asked, ...row }] of all) out[id] = { ...row, questions: asked.size };
  return out;
}

/** 질문을 표지판에 쓸 짧은 이름으로 */
export const short = (text) =>
  text
    .replace(/[?!.]+$/, '')
    .replace(
      /\s*(을|를|은|는|이|가)?\s*(추천\s*(해|좀|부탁).*|골라\s*줘|알려\s*줘|뭐가\s*(좋|나|괜).*|어디가\s*(좋|나|괜).*|추천)$/,
      '',
    )
    .trim();
