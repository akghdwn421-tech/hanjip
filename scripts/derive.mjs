// data/cache 에 받아 둔 답을 data/site.json 으로 줄인다.  node scripts/derive.mjs [-v]
import fs from 'node:fs';
import { alley, byModel, census, short } from '../src/derive.mjs';
import { find, group, index, josa, key, twins } from '../src/core.mjs';
import { brand, lexicon } from '../src/brand.mjs';
import { body, clarity, look, quote } from '../src/gone.mjs';
import { lineup } from '../src/folk.mjs';
import { alias } from '../src/table.mjs';
import { ties, versus } from '../src/ties.mjs';

const env = process.env;
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
const json = (file, empty) => (read(file) ? JSON.parse(read(file)) : empty);
const CACHE = (env.CACHE_DIR || 'data/cache') + '/q/';
const state = json(env.STATE || 'data/state.json');
const owners = json(env.OWNERS || 'data/owners.json');
const gone = json(env.GONE || 'data/gone.json', []);
const labels = json('data/labels.json', {}); // 사람이 다듬은 표지판 이름
const skip = json('data/skip.json', {}); // 이름을 견줄 수 없는 질문
const idx = index(owners);

const wanted = new Set(json(env.CATS || 'data/categories.json').map((c) => c.key)); // 작품 제목이 답인 웹툰, 웹소설은 뺀다
const raw = state.questions
  .filter((q) => wanted.has(q.cat) && fs.existsSync(CACHE + q.slug + '.json'))
  .map((q) => ({ q, result: json(CACHE + q.slug + '.json') }));
const good = (result) => (result.responses || []).filter((r) => r.status === 'ok');

// 제품을 파는 분야에서만 제품 이름을 상표로 줄인다. 호텔이나 식당은 이름이 곧 고르는 곳이라 그대로 둔다
const lexicons = new Map();
for (const cat of new Set(raw.map((r) => r.q.cat))) {
  if (!cat.startsWith('products-')) continue;
  const said = raw.filter((r) => r.q.cat === cat).flatMap((r) => good(r.result).flatMap((a) => a.entities || []));
  lexicons.set(cat, lexicon(said));
}
const ALIAS = read('data/alias.txt');
const heardNames = []; // 답 하나에 나온 상표 전부
const records = new Map(); // 상표 -> GenRank.com 기록 주소마다 나온 횟수
function toAlley({ q, result }) {
  const table = alias(ALIAS, q.cat, q.slug);
  const name = (n) => brand(n, { idx, alias: table, lex: lexicons.get(q.cat) });
  const same = (form) => find(form, idx)?.exact || !!table[key(form)]; // 제품이 아니라 상표의 다른 표기
  const a = alley(result, q, owners, { idx, name, alias: same });
  for (const { entities = [] } of good(result)) {
    if (entities.length) heardNames.push({ cat: q.cat, slug: q.slug, names: entities.map((e) => name(e.name)) });
    for (const e of entities) {
      const own = find(name(e.name), idx);
      if (!own || !e.slug) continue;
      if (!records.has(own.n)) records.set(own.n, new Map());
      const list = records.get(own.n);
      const weight = find(e.name, idx)?.exact ? 100 : 1; // 제품 기록보다 상표 기록을 먼저 건다
      list.set(e.slug, (list.get(e.slug) || 0) + weight);
    }
  }
  a.label = labels[a.slug]?.label || short(a.text);
  a.topic = labels[a.slug]?.topic || josa(a.label, '을', '를');
  return a;
}
const all = raw.map((r) => ({ ...toAlley(r), score: r.q.score })).filter((a) => a.top.length > 3 && a.answers > 1);

// ── 없어진 이름 ──
const answers = raw.flatMap(({ q, result }) =>
  good(result).map((r) => ({
    slug: q.slug,
    question: q.text,
    model: result.models?.find((m) => m.model_id === r.model_id)?.name || r.model_id,
    text: body(r.response_text),
  })),
);
// 규칙(ties)이 놓친 답: 하나씩 읽고 같은 회사라는 단서가 있는 것을 그 문장과 함께 data/told.json 에 적어 두었다. 답이 바뀌면 빠진다
for (const { slug, m, t } of json('data/told.json', [])) {
  const said = answers.find((a) => a.slug === slug && a.model === m)?.text.includes(t);
  const row = all.find((a) => a.slug === slug)?.by.find((b) => b.m === m);
  if (said && row?.twice && !row.told) row.told = true;
  else console.log('단서 문장이 없거나 이미 셌음', slug, m);
}
const heard = new Set(); // 없어진 이름이 나온 답
const missed = new Set(); // 그 가운데 바뀐 사실을 적지 않은 이름이 하나라도 있는 답
const names = gone.map(({ find: _, knew: __, only, ...item }, i) => {
  const { said, knew } = look(gone[i], answers);
  const un = said.filter((a) => !knew.includes(a));
  said.forEach((a) => heard.add(a));
  un.forEach((a) => missed.add(a));
  const slugs = [...new Set(said.map((a) => a.slug))];
  return {
    ...item,
    said: said.length,
    un: un.length,
    at: slugs.map((slug) => ({
      slug,
      text: said.find((a) => a.slug === slug).question,
      un: un.filter((a) => a.slug === slug).map((a) => a.model),
      knew: knew.filter((a) => a.slug === slug).map((a) => a.model),
    })),
    quotes: un
      .map((a) => ({ m: a.model, slug: a.slug, t: quote(gone[i], a.text) }))
      .sort((a, b) => clarity(b.t) - clarity(a.t))
      .slice(0, 3),
  };
});

// ── 비교하라더니 한집: 규칙으로 찾은 문장을 하나씩 읽어 보고 맞는 것만 data/versus.json 에 적어 두었다.
// 답이 바뀌어 그 문장이 없어졌거나 이름의 주인이 달라졌으면 싣지 않는다 ──
const pairs = json('data/versus.json', []).flatMap(({ slug, m, names: list, from }) => {
  const text = answers.find((a) => a.slug === slug && a.model === m)?.text;
  const [house, other] = group(list, owners, idx);
  const line = text && !other && house.owner && !ties(text, list, house.owner) && versus(text, list, house.owner);
  if (!line) {
    console.log('비교하라는 문장이 없음', slug, m, list.join('+'));
    return [];
  }
  const at = from ? line.indexOf(from) : 0;
  return [{ slug, m, names: list, id: house.owner.id, t: at > 0 ? `… ${line.slice(at)}` : line }];
});

// ── 보여 줄 골목: 한집이 있는 질문 전부와, 모두 다른 회사인 질문 몇 개 ──
const shut = new Set(gone.filter((g) => g.k !== '개명').map((g) => key(g.n)));
const stale = new Set(names.flatMap((g) => g.at.filter((q) => q.un.length).map((q) => q.slug))); // 옛 이름이 그대로 적힌 질문
for (const a of all) {
  const houses = group(a.top, owners, idx);
  a.twins = twins(houses).reduce((s, h) => s + h.names.length - 1, 0);
  a.shut = a.top.filter((n) => shut.has(key(n))).length;
  a.known = a.top.filter((n) => find(n, idx)).length;
  a.plain = houses.length < a.top.length && !a.twins;
}
const open = all.filter((a) => !skip[a.slug]);
const interesting = open.filter((a) => a.twins || a.shut || stale.has(a.slug));
interesting.sort((a, b) => b.twins + b.shut - a.twins - a.shut || b.score - a.score);
// 모두 다른 회사인 질문은 사람이 표지판 이름을 붙인 것만 싣는다
const apart = open.filter(
  (a) => !interesting.includes(a) && !a.plain && a.known > 2 && (labels[a.slug] || env.FIXTURE),
);
apart.sort((a, b) => b.known - a.known || b.score - a.score);
const picked = [...interesting, ...apart];

// ── 분야마다: 질문 수, 한집이 있는 질문 수, 이름이 가장 많이 나온 회사 ──
const homes = census(heardNames, owners, idx);
const cats = [...new Set(all.map((a) => a.cat))].map((cat) => {
  const here = open.filter((a) => a.cat === cat);
  const top = Object.entries(homes)
    .filter(([, h]) => h.cats[cat])
    .sort((a, b) => b[1].cats[cat] - a[1].cats[cat])
    .slice(0, 5)
    .map(([id, h]) => ({ id, answers: h.cats[cat] }));
  return {
    key: cat,
    name: here[0]?.catName,
    questions: here.length,
    answers: here.reduce((s, a) => s + a.answers, 0),
    twin: here.filter((a) => a.twins).length,
    top,
  };
});

// 회사 표에는 없지만 AI 답 둘 이상에 나온 이름. 붙여 넣은 글에서 이름을 찾을 때 쓴다.
// 넷 이상에 나온 이름만 문장 속에서도 찾고, 나머지는 목록에 적힌 것만 본다
const others = new Map();
for (const { names: list } of heardNames) {
  for (const n of new Set(list)) if (!find(n, idx) && n.length < 16) others.set(n, (others.get(n) || 0) + 1);
}

// 하루: 시간마다 볼 질문은 사람이 data/day.json 에 적어 두고, 이번 주 여섯 이름은 여기서 붙인다
const few = (o, top) => Object.fromEntries(top.map((n) => [n, o[n]]));
const hours = json('data/day.json', []).map(({ q, ...hour }) => ({
  ...hour,
  q: q
    .flatMap((slug) => all.filter((a) => a.slug === slug))
    .map(({ slug, text, answers, top, n, gr }) => ({ slug, text, answers, top, n: few(n, top), gr: few(gr, top) })),
}));

// 또 만나면 끝: 하루마다 시간이 있고, 시간마다 질문 후보가 몇 개씩 있고, 문은 여섯이다.
// 회사 표에 있거나 다른 회사 것이 아님을 사람이 확인한(alone) 이름만 많이 적힌 차례로 세운다.
// 문 닫은 곳과, 두 회사가 반씩 가져 주인을 하나로 적기 어려운 곳(leave)은 뺀다.
// first 는 AI 마다 그 답에서 문 여섯 가운데 가장 먼저 적은 문의 번호다. 여섯을 하나도 적지 않았으면 -1
const { alone = [], leave = [], days = [] } = json('data/walk.json', {});
const sure = new Set(alone.map(key));
const out = new Set([...shut, ...leave.map(key)]);
const doors = (a) =>
  [...a.top, ...a.more].filter((n) => !out.has(key(n)) && (find(n, idx) || sure.has(key(n)))).slice(0, 6);
const ais = lineup(all.flatMap((a) => a.by.map((b) => b.m)));
const door = (a, names, m) => names.indexOf(a.by.find((b) => b.m === m)?.names.find((n) => names.includes(n)));
const walks = days.map(({ hours: slots, ...day }) => ({
  ...day,
  hours: slots
    .map(({ q, ...hour }) => ({
      ...hour,
      q: q
        .flatMap((slug) => all.filter((a) => a.slug === slug))
        .map((a) => ({ a, names: doors(a) }))
        .filter(({ names: six }) => six.length === 6)
        .map(({ a, names: six }) => ({
          slug: a.slug,
          text: a.text,
          answers: a.answers,
          names: six,
          n: few(a.n, six),
          gr: few(a.gr, six),
          first: ais.map((m) => door(a, six, m)),
        })),
    }))
    .filter((h) => h.q.length),
}));

const site = {
  ...(env.FIXTURE ? { fixture: true } : {}),
  week: state.week,
  questions: all.length,
  answers: all.reduce((s, a) => s + a.answers, 0),
  twin: open.filter((a) => a.twins).length,
  models: byModel(all),
  cats: cats.filter((c) => c.name),
  homes: Object.fromEntries(Object.entries(homes).map(([id, { cats: _, ...h }]) => [id, h])),
  gone: { names: names.filter((g) => g.said), answers: heard.size, missed: missed.size },
  versus: pairs,
  others: [...others]
    .filter(([n, count]) => count > 1 && key(n).length > 1)
    .sort((a, b) => b[1] - a[1])
    .map(([n, count]) => [n, count > 3 && n.length > 2]),
  records: Object.fromEntries([...records].map(([n, list]) => [n, [...list].sort((a, b) => b[1] - a[1])[0][0]])),
  hours,
  ais,
  walks,
  alleys: picked.map(({ score, known, plain, twins: _, shut: __, ...a }) => a),
};
fs.writeFileSync(env.OUT || 'data/site.json', JSON.stringify(site, null, 1));
if (!env.OUT) {
  // 다음 주에 견줄 수 있게 주마다 여섯 이름만 남긴다
  fs.mkdirSync('data/weeks', { recursive: true });
  const top = Object.fromEntries(all.map((a) => [a.slug, a.top]));
  fs.writeFileSync(`data/weeks/${state.week}.json`, JSON.stringify(top));
}
console.log('질문', site.questions, '한집 있음', site.twin, '골목', picked.length);
console.log('없어진 이름', site.gone.names.length, '답', heard.size, '바뀐 것을 안 적은 답', missed.size);

if (process.argv.includes('-v')) {
  // 새 주를 받으면 여기 나온 문장을 읽어 보고 data/versus.json 에 더한다
  for (const a of all) {
    for (const { m, names: list } of a.by.filter((b) => b.twice && !b.told)) {
      const text = answers.find((x) => x.slug === a.slug && x.model === m).text;
      for (const h of twins(group(list, owners, idx))) {
        const two = h.names.flatMap((x, i) => h.names.slice(i + 1).map((y) => [x, y]));
        const hit = two.map((pair) => [pair, versus(text, pair, h.owner)]).find(([, t]) => t);
        if (hit) console.log(`비교 ${a.slug} | ${m} | ${hit[0].join('+')} | ${hit[1]}`);
      }
    }
  }
  for (const a of interesting) {
    const list = twins(group(a.top, owners, idx)).map((h) =>
      h.names.map((n) => n + (a.item[n] ? `(${a.item[n]})` : '')).join('+'),
    );
    console.log(
      `-${a.twins}${a.shut ? ` 빈집 ${a.shut}` : ''} ${a.cat} ${a.slug} | ${a.label} | ${list.join(' / ')} || ${a.top.join(', ')}`,
    );
  }
}
