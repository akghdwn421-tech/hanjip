// 다시 오는 이유(동네에 불 켜기)와, 자료가 없거나 늦거나 끊긴 때 화면에 적는 말
import assert from 'node:assert/strict';
import test from 'node:test';
import { lit } from '../src/keep.mjs';
import { broken, checked, empty, slow, stalled } from '../src/notice.mjs';
import { known, lights, size, town } from '../src/town.mjs';

const shelf = new Map();
globalThis.localStorage = { getItem: (k) => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) };

const page = {
  hours: [
    { t: '07:00', q: [{ names: ['가', '나'] }, { names: ['다', '가'] }] },
    { t: '21:00', q: [{ names: ['라', '나', '마'] }] },
  ],
  homes: { 가: 'x', 나: 'y', 다: 'x', 라: 'z', 마: '_마' },
  who: { x: '엑스', y: '와이', z: '제트' },
  links: { 마: '/b/ma/' },
};

test('동네에는 길에 나오는 회사가 한 번씩, 아침부터 밤까지 선다', () => {
  assert.equal(size(page), 4); // 가와 다는 한집
  const html = town(page);
  assert.equal(html.match(/<li/g).length, 4);
  assert.ok(!html.includes('lit'));
  const [morning, , night] = [...html.matchAll(/--sky:(#\w+)/g)].map((m) => m[1]);
  assert.notEqual(morning, night);
});

test('문을 열면 그 집에 불이 켜지고, 다음에 와도 켜져 있다', () => {
  assert.equal(lit.add('x', '가', '2027-01-02'), true);
  assert.equal(lit.add('y', '나', '2027-01-02'), true);
  assert.equal(lit.add('x', '다', '2027-01-03'), false, '이름이 달라도 같은 집이면 새 집이 아니다');
  assert.deepEqual(lit.all()[0], { home: 'x', names: ['가', '다'], day: '2027-01-02' });
  assert.equal(town(page, lit.all(), 'x').match(/class="lit/g).length, 2);
  assert.match(town(page, lit.all(), 'x'), /class="lit now"/);
  assert.match(lights(page, lit.all()), /집 4곳 가운데 2곳에 불을 켜셨습니다/);
  assert.match(known(page, lit.all()), /<a href="\/h\/x\/"><b>엑스<\/b><small>가, 다<\/small><\/a>/);
});

test('처음에는 왜 다시 오는지, 다 켜면 다 켰다고 적는다', () => {
  assert.match(lights(page), /길 하나에서 많아야 2곳이라, 날마다 바뀌는 길을 걸을수록 동네가 밝아집니다/);
  const all = ['x', 'y', 'z', '_마'].map((home) => ({ home, names: [home] }));
  assert.equal(lights(page, all), '집 4곳에 모두 불을 켜셨습니다.');
  assert.match(known(page, [{ home: '_마', names: ['마'] }]), /<a href="\/b\/ma\/"><b>마<\/b><\/a>/);
  assert.equal(known(page, [{ home: 'elsewhere', names: ['바'] }]), '', '다른 하루에서 켠 집은 그 동네에만 적는다');
});

test('빈 답, 느린 응답, 끊긴 응답, API 오류를 까닭과 함께 적는다', () => {
  assert.match(empty('12월 27일 주'), /12월 27일 주 측정에 답이 없거나/);
  assert.equal(slow('회사 표'), '회사 표가 느리게 오고 있습니다. 조금만 더 기다려 주세요.');
  assert.match(broken('오늘 골목', false), /오늘 골목을 불러오지 못했습니다\. 인터넷 연결이 끊겨 있습니다\./);
  const on = { at: '2027-01-03' };
  const week = '2026년 12월 27일 주';
  assert.match(stalled({ ...on, code: 503 }, week), /^1월 3일, GenRank\.com API가 답하지 않아\(오류 503\)/);
  assert.match(stalled({ ...on, code: 429 }, week), /오늘 한도를 다 써\(오류 429\)/);
  assert.match(stalled({ ...on, code: 401 }, week), /키를 받아 주지 않아\(오류 401\)/);
  assert.match(
    stalled({ ...on, code: 0 }, week),
    /답하지 않아 새 답을 받지 못했습니다\. 받아 둔 2026년 12월 27일 주 답을/,
  );
  assert.equal(checked(on), '1월 3일 API에서 새 주가 있는지 확인');
});
