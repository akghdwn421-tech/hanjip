// 또 만나면 끝: 길 뽑기, 만난 주인 세기, 확률, 끝난 까닭, 그리고 문에 쓴 이름
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { find, index, key } from '../src/core.mjs';
import { ending, obey, odds, path, stroll } from '../src/walk.mjs';

const read = (file) => JSON.parse(fs.readFileSync('data/' + file, 'utf8'));
const { walk: hours } = read('site.json');
const owners = read('owners.json');
const idx = index(owners);
const { alone, leave } = read('walk.json');

// 두 시간짜리 하루. 갑1과 갑2는 한집이다
const HOMES = { 갑1: 'a', 을: 'b', 갑2: 'a', 병: 'c' };
const TWO = [
  { t: '07:00', ask: { names: ['갑1', '을'] } },
  { t: '08:00', ask: { names: ['갑2', '병'] } },
];

test('길 번호가 같으면 같은 길, 다르면 대개 다른 길이다', () => {
  const trace = (seed) =>
    path(hours, seed)
      .map((s) => s.ask.slug)
      .join();
  assert.equal(trace('2026-12-28'), trace('2026-12-28'));
  const seen = new Set(Array.from({ length: 2000 }, (_, i) => trace(i)));
  assert.ok(seen.size > 1900, `2000번에 ${seen.size}가지`);
});

test('질문마다 고르게 뽑힌다', () => {
  hours.forEach(({ q }, i) => {
    const count = new Map(q.map((ask) => [ask.slug, 0]));
    for (let seed = 0; seed < 3000; seed++) {
      const { slug } = path(hours, seed)[i].ask;
      count.set(slug, count.get(slug) + 1);
    }
    for (const [slug, n] of count) assert.ok(Math.abs(n / 3000 - 1 / q.length) < 0.06, `${slug} ${n}`);
  });
});

test('첫 시간은 질문이 하나라 서버가 그려 둔 문이 어느 길에서나 맞다', () => {
  assert.equal(hours[0].q.length, 1);
});

test('전에 만난 주인이면 그 문을 돌려준다', () => {
  const day = stroll(TWO, HOMES);
  assert.equal(day.knock('갑1'), undefined);
  assert.equal(day.now().t, '08:00');
  assert.equal(day.knock('갑2').name, '갑1');
  assert.deepEqual(
    obey(TWO, HOMES).met.map((m) => m.name),
    ['갑1', '갑2'],
  ); // 첫 이름만 따라가면 끝난다
});

test('확률은 손으로 센 값과 같고, 만들 때마다 같다', () => {
  const { ends, whom } = odds(() => TWO, HOMES, 40000);
  assert.equal(ends[0], 0);
  assert.ok(Math.abs(ends[1] / 40000 - 1 / 4) < 0.01, `네 번에 한 번 ${ends}`);
  assert.equal(ends[1] + ends[2], 40000);
  assert.equal(whom.a, ends[1]);
  assert.deepEqual(odds(() => TWO, HOMES, 40000).ends, ends);
  assert.deepEqual(
    odds(
      () => TWO,
      HOMES,
      10,
      (names) => names[0],
    ).ends,
    [0, 10, 0],
  );
});

test('끝난 까닭을 적는다', () => {
  const who = { a: '갑그룹' };
  const met = [
    { t: '07:00', name: '갑1', home: 'a' },
    { t: '13:00', name: '갑2', home: 'a' },
  ];
  assert.deepEqual(ending({ met, again: met[0] }, who), {
    title: '오후 1시에 끝났습니다',
    text: '갑2 주인은 갑그룹입니다. 오전 7시 갑1 문에서 이미 만났습니다.',
  });
  const twice = [met[0], { ...met[1], name: '갑1' }];
  assert.equal(ending({ met: twice, again: twice[0] }, who).text, '오전 7시에 만난 갑1 문을 또 두드렸습니다.');
  assert.equal(ending({ met }, who).title, '오후 1시까지 왔습니다');
});

test('문은 늘 여섯이고, 주인을 확인하지 않은 이름은 쓰지 않는다', () => {
  const sure = new Set(alone.map(key));
  const shut = new Set(
    read('gone.json')
      .filter((g) => g.k !== '개명')
      .map((g) => key(g.n)),
  );
  assert.equal(new Set(hours.map((h) => h.t)).size, hours.length);
  for (const { t, q } of hours) {
    assert.ok(q.length, t);
    for (const { slug, names, n, answers } of q) {
      assert.equal(new Set(names).size, 6, slug);
      for (const name of names) {
        assert.ok(find(name, idx) || sure.has(key(name)), `${slug} ${name}`);
        assert.ok(!shut.has(key(name)) && !leave.includes(name), `${slug} ${name}`);
        assert.ok(n[name] > 0 && n[name] <= answers, `${slug} ${name} ${n[name]}/${answers}`);
      }
      assert.deepEqual(
        [...names].sort((a, b) => n[b] - n[a]).map((x) => n[x]),
        names.map((x) => n[x]),
        slug,
      ); // 많이 적힌 차례
    }
  }
});

test('쪽에 적은 확률은 다른 주사위로 다시 셈해도 맞다', () => {
  const html = fs.readFileSync('dist/walk/index.html', 'utf8');
  const { homes } = JSON.parse(html.match(/<script type="application\/json" id="d">([\s\S]*?)<\/script>/)[1]);
  const said = Number(html.match(/아무 문이나 두드리면 100번에 (\d+)번은 또 만납니다/)[1]);
  const led = Number(html.match(/이름만 두드려도 100번에 (\d+)번은/)[1]);
  const other = (i) => path(hours, 'x' + i * 7);
  const lost = (choose) => 100 - odds(other, homes, 20000, choose).ends.at(-1) / 200;
  assert.ok(Math.abs(lost() - said) < 1.5, `${lost()} ${said}`);
  assert.ok(Math.abs(lost((names) => names[0]) - led) < 1.5);
  for (const name of Object.keys(homes)) {
    const hit = find(name, idx);
    assert.equal(homes[name], hit ? owners[hit.h].id : 'solo-' + key(name));
  }
});
