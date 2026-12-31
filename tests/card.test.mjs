// 결과 그림: 어떤 하루든 짜임이 온전하고, 그림 안에 두 이름과 주소와 출처가 적힌다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { looks } from '../src/board.mjs';
import { H, plan, W } from '../src/card.mjs';
import { path, stroll } from '../src/walk.mjs';

const DAYS = ['', 'walk/trip/', 'walk/kid/'].map((at) => {
  const html = fs.readFileSync(`dist/${at}index.html`, 'utf8');
  return JSON.parse(html.match(/<script type="application\/json" id="d">([\s\S]*?)<\/script>/)[1]);
});
/** 하루를 걷는다. twin 이면 이름이 다른 한집이 나오는 대로, same 이면 같은 이름이 나오는 대로 두드리고, 아니면 처음 만나는 주인만 고른다 */
function walk({ hours, homes }, seed, how) {
  const steps = path(hours, seed);
  const day = stroll(steps, homes);
  const met = new Map();
  let again;
  for (const { ask } of steps) {
    const old = ask.names.find((n) => met.has(homes[n]) && (met.get(homes[n]) === n) === (how === 'same'));
    const name = (how !== 'night' && old) || ask.names.find((n) => !met.has(homes[n])) || ask.names[0];
    again = day.knock(name);
    if (again) break;
    met.set(homes[name], name);
  }
  return { met: day.met, again, end: day.met.length - (again ? 1 : 0) };
}
const drawn = (page, seed, how) => {
  const me = walk(page, seed, how);
  return { me, ...plan(me, page, (names) => looks(names, page.homes), seed) };
};

test('어떤 하루를 걸어도 그림의 짜임이 온전하다', () => {
  for (const page of DAYS)
    for (const how of ['twin', 'same', 'night'])
      for (let i = 0; i < 40; i++) {
        const { art, words } = drawn(page, i % 2 ? `길${i}` : `2027-01-${10 + (i % 20)}`, how);
        const open = [];
        for (const [, end, tag, , alone] of art.matchAll(/<(\/?)(\w+)((?:"[^"]*"|[^>"])*?)(\/?)>/g)) {
          if (end) assert.equal(open.pop(), tag);
          else if (!alone) open.push(tag);
        }
        assert.deepEqual(open, []);
        assert.ok(!/NaN|undefined|null/.test(art + JSON.stringify(words)), how);
        for (const { x, y, text } of words)
          assert.ok(text && x >= 0 && x <= W && y >= 0 && y <= H, `${text} ${x} ${y}`);
      }
});

test('그림에 같은 회사였던 두 이름, 회사, 시각, 주소, 출처가 적힌다', () => {
  for (const page of DAYS) {
    const { me, words } = drawn(page, '2027-01-02', 'twin');
    const text = words.map((w) => w.text).join('\n');
    const last = me.met.at(-1);
    for (const part of [
      me.again.name,
      last.name,
      page.who[last.home],
      page.name,
      '1월 2일',
      'algoboni-hanjip.vercel.app',
    ])
      assert.ok(text.includes(part), `${part}\n${text}`);
    assert.ok(text.includes('자료 출처: GenRank.com') && text.includes('에 끝났습니다.'));
  }
});

test('밤까지 간 날의 그림에는 지나온 문이 모두 있다', () => {
  const { me, words } = drawn(DAYS[0], '2026-12-31', 'night');
  assert.equal(me.again, undefined);
  assert.deepEqual(
    words.filter((w) => w.kind === 'plate').map((w) => w.text),
    me.met.map((m) => m.name),
  );
});
