// 자료를 받아 줄이는 과정: 한도와 오류, 세는 법, 상표로 모으기, 옛 이름
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import { brand, lexicon } from '../src/brand.mjs';
import { index, key } from '../src/core.mjs';
import { alley, byModel, census, short, tally } from '../src/derive.mjs';
import { body, look, notice, pattern, quote } from '../src/gone.mjs';
import { serve } from './mock.mjs';

const run = (file, env) =>
  new Promise((done) => {
    const child = spawn(process.execPath, [file], { env: { ...process.env, ...env } });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => done({ code, out }));
  });
const reply = (model, ...names) => ({
  model_id: model,
  status: 'ok',
  entities: names.map((name, i) => ({ id: name, slug: name, name, rank: i + 1 })),
});
const RESULT = {
  question: { slug: 'q', text: '토너 추천해 줘' },
  week_start: 'w',
  models: [{ model_id: 'a', name: 'ChatGPT' }],
  responses: [
    reply('a', '가', '나'),
    reply('b', '나', '가', '다'),
    reply('c', '나', '라'),
    { model_id: 'd', status: 'failed', entities: [] },
  ],
};
const HOUSE = [{ id: 'h', name: '집', members: [{ n: '가' }, { n: '나' }] }];

test('많은 답에 나온 차례로, 수가 같으면 앞에 적힌 쪽을 먼저 놓는다', () => {
  const { answers, names } = tally(RESULT);
  assert.equal(answers, 3);
  assert.deepEqual(
    names.map((o) => [o.name, o.n]),
    [
      ['나', 3],
      ['가', 2],
      ['라', 1],
      ['다', 1],
    ],
  );
});

test('골목 하나로 줄이고 AI마다 한집을 센다. 답 원문은 남기지 않는다', () => {
  const a = alley(RESULT, { cat: 'c', name: '화장품' }, HOUSE);
  assert.deepEqual(a.top, ['나', '가', '라', '다']);
  assert.equal(a.by[0].m, 'ChatGPT');
  assert.equal(a.by[0].homes, 1);
  assert.deepEqual(
    byModel([a]).map((m) => m.twice),
    [1, 1, 0],
  );
  assert.ok(!JSON.stringify(a).includes('response_text'));
});

test('회사로 센 수: 답 하나에 이름이 둘 나와도 한 번이다', () => {
  const heard = [
    { cat: 'c', slug: 'q1', names: ['가', '나', '다'] },
    { cat: 'c', slug: 'q1', names: ['나'] },
    { cat: 'd', slug: 'q2', names: ['다'] },
  ];
  assert.deepEqual(census(heard, HOUSE), { h: { answers: 2, questions: 1, names: { 가: 1, 나: 2 }, cats: { c: 2 } } });
});

test('질문을 표지판 이름으로 줄인다', () => {
  assert.equal(short('호텔 예약 앱 추천해 줘'), '호텔 예약 앱');
  assert.equal(short('가성비 좋은 로봇청소기 추천해줘'), '가성비 좋은 로봇청소기');
  assert.equal(short('토너는 뭐가 좋아?'), '토너');
});

test('같은 이름의 다른 표기는 한 문으로 센다', () => {
  const owners = [{ id: 'k', name: '케링', members: [{ n: '구찌', a: ['Gucci'] }] }];
  const idx = index(owners);
  const responses = [
    reply('a', 'Gucci', '생로랑', '생로랑 (YSL)', 'Chanel'),
    reply('b', '구찌', '샤넬'),
    reply('c', '구찌', '생로랑'),
  ];
  const name = (n) => brand(n, { idx, alias: { chanel: '샤넬' } });
  const a = alley({ ...RESULT, responses }, { cat: 'c', name: '패션' }, owners, {
    idx,
    name,
    alias: (f) => f === 'Chanel',
  });
  assert.deepEqual(a.top, ['구찌', '생로랑', '샤넬']);
  assert.deepEqual(a.n, { 구찌: 3, 생로랑: 2, 샤넬: 2 });
  assert.deepEqual(a.by[0].names, ['구찌', '생로랑', '샤넬']);
  assert.deepEqual(a.item, {});
});

test('제품은 상표 하나로 모으고, 상표로 불린 적이 없으면 제품 이름을 남긴다', () => {
  const said =
    '라운드랩/라운드랩 자작나무 수분 선크림/토리든 다이브인 선크림/토리든 솔리드인 크림/토리든 밸런스풀 토너/더 좋은 선크림/더 밝은 크림/더 순한 크림'.split(
      '/',
    );
  const lex = lexicon(said.map((name) => ({ name })));
  const name = (n) => brand(n, { lex, alias: { roundlab: '라운드랩', 'jlindeberg*': '제이린드버그' } });
  assert.equal(name('라운드랩 자작나무 수분 선크림'), '라운드랩');
  assert.equal(name('ROUND LAB'), '라운드랩');
  assert.equal(name('토리든 다이브인 선크림'), '토리든');
  assert.equal(name('더 좋은 선크림'), '더 좋은 선크림');
  assert.equal(name('J. Lindeberg Golf Pants'), '제이린드버그');
  assert.equal(name('처음 보는 이름 (설명)'), '처음 보는 이름');
  const responses = [
    reply('a', '라운드랩', '토리든 다이브인 선크림', '토리든 솔리드인 크림'),
    reply('b', '라운드랩', '토리든 다이브인 선크림'),
  ];
  const a = alley({ ...RESULT, responses }, { cat: 'c', name: 'x' }, [], { idx: index([]), name });
  assert.deepEqual(a.n, { 라운드랩: 2, 토리든: 2 });
  assert.deepEqual(a.item, { 토리든: '토리든 다이브인 선크림' });
});

test('차 이름 앞의 연식과 올 뉴는 상표가 아니다', () => {
  const idx = index([
    {
      id: 'x',
      name: 'x',
      members: [
        { n: '디올', a: ['디 올*'] },
        { n: '현대자동차', a: ['그랜저*'] },
        { n: '기아', a: ['쏘렌토*'] },
      ],
    },
  ]);
  assert.equal(brand('디 올 뉴 그랜저', { idx }), '현대자동차');
  assert.equal(brand('2027 쏘렌토 하이브리드', { idx }), '기아');
  assert.equal(
    brand('디올 소바쥬', {
      idx: index([{ id: 'x', name: 'x', members: [{ n: '디올', a: ['디올*'] }, { n: '셀린느' }] }]),
    }),
    '디올',
  );
});

const BALAAN = {
  n: '발란',
  d: '2026-02-24',
  k: '폐업',
  e: '파산 선고를 받았습니다',
  paper: '파산 선고',
  find: '발란',
  knew: '파산|폐업',
  s: '법원 선고',
};
test('답 원문에서 옛 이름을 찾고, 바뀐 사실을 적은 답을 가른다', () => {
  const answers = [
    '1. 발란: 정품 검수가 장점입니다.',
    '발란은 2026년에 파산했습니다.',
    '[발란 기획전](https://a.b/c) 참고', // 링크 제목은 남이 쓴 글이다
    '트렌비를 추천해요.',
  ].map((text) => ({ question: '명품 앱', text: body(text) }));
  const { said, knew } = look(BALAAN, answers);
  assert.equal(said.length, 2);
  assert.equal(knew.length, 1);
  assert.equal(quote(BALAAN, said[0].text), '발란: 정품 검수가 장점입니다.');
  assert.equal(look({ ...BALAAN, only: '의자' }, answers).said.length, 0);
});

test('찾는 말: 다른 낱말의 일부는 이름으로 보지 않는다', () => {
  const name = pattern('(?<!카)발란(?!스|싱)');
  for (const other of ['뉴발란스', '카발란 위스키', '밸런싱']) assert.ok(!name.test(other), other);
  assert.ok(name.test('명품 앱 발란'));
});

test('회사 표에는 같은 이름이 두 번 나오지 않는다', () => {
  const owners = JSON.parse(fs.readFileSync('data/owners.json', 'utf8'));
  const seen = new Map();
  for (const o of owners) {
    for (const { n } of o.members) {
      assert.ok(!seen.has(key(n)), `${n}: ${seen.get(key(n))}, ${o.name}`);
      seen.set(key(n), o.name);
    }
  }
});

test('옛 이름을 적는 말: 폐업, 합침, 개명, 아직 오지 않은 날', () => {
  assert.equal(notice(BALAAN, '2026-12-28').title, '발란은 2026년 2월 파산 선고를 받았습니다');
  assert.equal(notice(BALAAN, '2026-12-28').ask, '발란은 2026년 2월에 파산 선고를 받았으니 빼 줘.');
  const merged = { n: '아시아나항공', d: '2026-12-17', k: '합침', now: '대한항공' };
  assert.equal(notice(merged, '2026-12-28').title, '아시아나항공은 2026년 12월 대한항공으로 합쳐졌습니다');
  const renamed = { n: '야놀자', d: '2025-04', k: '개명', now: 'NOL' };
  assert.equal(notice(renamed, '2026-12-28').ask, '야놀자는 이제 NOL이니 지금 이름으로 적어 줘.');
  const soon = { n: '솔드아웃', d: '2026-12-31', k: '폐업', e: '서비스를 끝냅니다', paper: '서비스 종료' };
  assert.equal(notice(soon, '2026-12-28').title, '솔드아웃은 2026년 12월 31일 서비스를 끝냅니다');
  assert.equal(notice(soon, '2027-01-02').title, '솔드아웃은 2026년 12월 서비스를 끝냈습니다');
});

test('받기: 막히면 기다리고, 몫을 다 쓰면 저장하고, 다음에 이어 받고, 받은 것은 다시 묻지 않는다', async () => {
  const dir = 'tests/tmp/fetch-' + process.pid;
  fs.mkdirSync(dir, { recursive: true });
  const cats = (...keys) => fs.writeFileSync(`${dir}/cats.json`, JSON.stringify(keys.map((key) => ({ key }))));
  const env = {
    GENRANK_API_KEY: 'grk_test',
    CACHE_DIR: `${dir}/cache`,
    STATE: `${dir}/state.json`,
    CATS: `${dir}/cats.json`,
    API_NOTE: `${dir}/api.json`,
    GAP: '0',
    STEP: '3',
  };
  const state = () => JSON.parse(fs.readFileSync(env.STATE, 'utf8'));
  const note = () => JSON.parse(fs.readFileSync(env.API_NOTE, 'utf8'));
  cats('sample');

  const busy = await serve({
    quota: 6,
    trouble: { '/runs': [{ status: 429, code: 'RATE_LIMITED' }], '/models': [{ status: 503, code: 'UNAVAILABLE' }] },
  });
  let r = await run('scripts/fetch.mjs', { ...env, GENRANK_API_BASE: busy.url });
  busy.close();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /오늘 몫을 다 썼습니다/);
  assert.equal(state().left.length, 2);
  assert.deepEqual([note().ok, note().code], [false, 429]);

  const calm = await serve();
  const again = () => run('scripts/fetch.mjs', { ...env, GENRANK_API_BASE: calm.url });
  assert.match((await again()).out, /받음: 2026-12-20 질문 8/);
  assert.match((await again()).out, /새로 받을 것이 없습니다/);
  assert.deepEqual([note().ok, note().code], [true, 200]);
  cats('sample', 'more');
  const asked = calm.hits['/questions/results'];
  r = await again();
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(state().cats, ['sample', 'more']);
  assert.equal(calm.hits['/questions/results'], asked, '이미 받은 질문은 다시 묻지 않는다');
  calm.close();

  r = await run('scripts/derive.mjs', { ...env, OUT: `${dir}/site.json`, FIXTURE: '1' });
  assert.equal(r.code, 0, r.out);
  const site = JSON.parse(fs.readFileSync(`${dir}/site.json`, 'utf8'));
  assert.equal(site.questions, 8);
  assert.equal(site.answers, 48);
  assert.equal(site.models.length, 6);
  assert.ok(site.twin >= 6);
});

test('API 가 멈추면 저장한 답을 그대로 두고, 그 사실을 적어 쪽 위에 보이게 한다', async () => {
  const dir = 'tests/tmp/down-' + process.pid;
  fs.mkdirSync(dir, { recursive: true });
  const env = {
    GENRANK_API_KEY: 'grk_test',
    CACHE_DIR: `${dir}/cache`,
    STATE: `${dir}/state.json`,
    API_NOTE: `${dir}/api.json`,
    GAP: '0',
  };
  const note = () => JSON.parse(fs.readFileSync(env.API_NOTE, 'utf8'));
  const down = await serve({ trouble: { '/runs': [{ status: 500, code: 'INTERNAL' }] } });
  const r = await run('scripts/fetch.mjs', { ...env, GENRANK_API_BASE: down.url });
  down.close();
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /저장한 답으로 쪽을 만듭니다/);
  assert.deepEqual([note().ok, note().code], [false, 500]);
  assert.ok(!fs.existsSync(env.STATE), '받은 것이 없으면 적지 않는다');

  const page = async (file) => {
    const script = `${dir}/page.mjs`;
    fs.writeFileSync(
      script,
      "import { shell } from '../../../src/pages/shell.mjs'; console.log(shell({ url: '/', title: 'x', desc: 'x', body: '' }, 1));",
    );
    return (await run(script, file ? { API_NOTE: file } : {})).out;
  };
  const broken = await page(env.API_NOTE);
  assert.match(
    broken,
    /<p class="stale" role="status">.*GenRank\.com API가 답하지 않아\(오류 500\) 새 답을 받지 못했습니다/,
  );
  assert.match(broken, /받아 둔 .* 주 답을 보여 드립니다/);
  const fine = await page();
  assert.ok(!fine.includes('class="stale"'));
  assert.match(fine, /API에서 새 주가 있는지 확인\)/);
});

test('키가 없으면 무엇을 해야 하는지 말한다', async () => {
  const env = {
    API_NOTE: 'tests/tmp/none-api.json',
    ENV_FILE: 'tests/tmp/none.env',
    CACHE_DIR: 'tests/tmp/none',
    STATE: 'tests/tmp/none.json',
    GENRANK_API_KEY: '',
  };
  const r = await run('scripts/fetch.mjs', env);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /\.env\.example/);
});
