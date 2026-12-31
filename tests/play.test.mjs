// 두드리고 대답하는 놀이: 집마다 다른 목소리, 문이 한 말, 오늘의 골목, 하루
import assert from 'node:assert/strict';
import test from 'node:test';
import { story, told } from '../src/bits.mjs';
import { group, index } from '../src/core.mjs';
import { clockText, course, sky } from '../src/day.mjs';
import { runs, walked } from '../src/keep.mjs';
import { kst, order, pick } from '../src/today.mjs';
import { voices } from '../src/voice.mjs';

const OWNERS = [
  { id: 'bh', name: '부킹홀딩스', members: [{ n: '부킹닷컴' }, { n: '아고다' }, { n: '카약' }] },
  { id: 'kt', name: 'KT', members: [{ n: 'KT' }, { n: 'KT M모바일' }] },
];

test('같은 회사는 어느 쪽에서나 같은 목소리, 한 골목 안에서 다른 회사는 다른 목소리', () => {
  const alone = voices([{ id: 'bh' }]).get('bh');
  for (let k = 0; k < 300; k++) {
    const houses = [{ id: 'bh' }, ...Array.from({ length: k % 6 }, (_, i) => ({ id: `집${k}-${i}` }))];
    const map = voices(houses);
    assert.equal(map.get('bh'), alone);
    assert.equal(new Set(map.values()).size, houses.length);
  }
});

test('문이 열릴 때마다 장면 아래에 적는 말', () => {
  const names = ['아고다', '여기어때', '부킹닷컴', 'KT', 'KT M모바일', '발란'];
  const houses = group(names, OWNERS);
  const shut = { 발란: { title: '발란은 2026년 2월에 파산 선고를 받았습니다' } };
  const heard = [];
  const lines = names.map((name) => {
    heard.push(name);
    return told({ name, house: houses.find((h) => h.names.includes(name)), heard, shut });
  });
  assert.deepEqual(lines, [
    '아고다는 부킹홀딩스 집입니다.',
    '여기어때는 같은 회사로 확인된 이름이 없습니다.',
    '아고다, 부킹닷컴은 한집입니다. 주인은 부킹홀딩스입니다.',
    'KT는 회사 이름도 KT입니다.',
    'KT M모바일은 KT 집입니다.',
    '발란은 2026년 2월에 파산 선고를 받았습니다.',
  ]);
  assert.match(story(houses, shut), /^아고다, 부킹닷컴은 부킹홀딩스 집입니다\. .*발란은 2026년 2월에/);
  assert.match(story(group(['가', '나'], OWNERS)), /^두 곳이 모두 다른 회사입니다/);
});

test('오늘의 골목은 한국 시간 자정에 바뀌고, 한 바퀴를 돌 때까지 겹치지 않는다', () => {
  assert.equal(kst(Date.parse('2026-12-28T14:59:59Z')), '2026-12-28');
  assert.equal(kst(Date.parse('2026-12-28T15:00:00Z')), '2026-12-29');
  const days = order(Array.from({ length: 114 }, (_, i) => 'q' + i));
  const shown = days.map((_, i) => pick(days, kst(Date.UTC(2026, 11, 1 + i))));
  assert.equal(new Set(shown).size, days.length);
});

/** 비어 있는 브라우저 저장소 */
function freshStore() {
  const kept = new Map();
  const value = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true });
}

test('이어 걸은 날을 센다. 오늘 아직이면 어제까지 세고, 지난 길을 나중에 걸은 날은 세지 않는다', () => {
  freshStore();
  assert.equal(walked.streak('2027-01-01'), 0);
  walked.add('2026-12-30', 'work', 5, true);
  walked.add('2026-12-31', 'trip', 3, true); // 어느 하루를 걸어도 그날은 걸은 날이다
  assert.equal(walked.streak('2027-01-01'), 2);
  walked.add('2027-01-01', 'work', 2, true);
  assert.equal(walked.streak('2027-01-01'), 3);
  assert.equal(walked.streak('2027-01-03'), 0); // 하루를 거르면 다시 처음부터
  walked.add('2027-01-02', 'work', 9, false);
  walked.add('2027-01-03', 'work', 1, true);
  assert.equal(walked.streak('2027-01-03'), 1);
  assert.equal(walked.get('2027-01-02', 'work'), 9);
});

test('같은 길을 여러 번 걸으면 가장 멀리 간 것이 남고, 하루마다 따로 적는다', () => {
  freshStore();
  walked.add('2027-01-01', 'work', 7, true);
  walked.add('2027-01-01', 'work', 4, false);
  walked.add('2027-01-01', 'kid', 2, false);
  assert.equal(walked.get('2027-01-01', 'work'), 7);
  assert.equal(walked.get('2027-01-01', 'kid'), 2);
  assert.equal(walked.get('2027-01-01', 'trip'), undefined);
  assert.equal(walked.streak('2027-01-01'), 1);
});

test('이어 맞힌 날을 센다. 같은 날 두 번은 세지 않고, 하루를 거르면 다시 하루다', () => {
  freshStore();
  const add = (day, won) => runs.add(day, won).streak;
  assert.equal(add('2026-12-30', true), 1);
  assert.equal(add('2026-12-31', true), 2);
  assert.equal(add('2026-12-31', false), 2);
  assert.equal(add('2027-01-01', true), 3);
  assert.equal(add('2027-01-03', true), 1);
  assert.equal(add('2027-01-04', false), 0);
  assert.equal(runs.add('2027-01-05', true).best, 3);
});

test('하루: 시간마다 그 회사 이름을 하나씩, 이름만 봐서는 모르는 것부터 고르고 같은 이름은 다시 쓰지 않는다', () => {
  const owners = [
    { id: 'lotte', name: '롯데그룹', members: ['롯데웰푸드', '빈츠', '칠성사이다', '롯데마트'].map((n) => ({ n })) },
    { id: 'sg', name: '신세계그룹', members: [{ n: 'SSG닷컴' }] },
  ];
  const ask = (slug, ...top) => ({ slug, top });
  const hours = [
    { t: '09:00', do: '가', q: [ask('a', '가게', '롯데웰푸드', '빈츠')] },
    { t: '12:00', do: '나', q: [ask('b', '빈츠'), ask('c', '가게', '칠성사이다')] },
    { t: '15:00', do: '다', q: [ask('d', '빈츠', '칠성사이다')] },
    { t: '18:00', do: '라', q: [ask('e', 'SSG닷컴', '롯데마트')] },
  ];
  const { list, rest } = course(hours, 'lotte', owners, index(owners));
  assert.deepEqual(
    list.map((x) => [x.t, x.who, x.ask.slug, x.at]),
    [
      ['09:00', '빈츠', 'a', 2],
      ['12:00', '칠성사이다', 'c', 1],
      ['18:00', '롯데마트', 'e', 1],
    ],
  );
  assert.deepEqual(rest, ['롯데웰푸드']);
});

test('하루: 시각을 읽는 말과 하늘빛', () => {
  assert.deepEqual(['07:20', '12:00', '15:00', '19:30', '21:30', '주말 밤'].map(clockText), [
    '오전 7시 20분',
    '낮 12시',
    '오후 3시',
    '저녁 7시 30분',
    '밤 9시 30분',
    '주말 밤',
  ]);
  for (const t of ['04:00', '06:00', '07:00', '08:30', '13:00', '19:59', '23:00', '주말 밤'])
    assert.match(sky(t).sky, /^#[0-9a-f]{6}$/);
  assert.deepEqual(
    ['19:30', '20:00', '주말 밤'].map((t) => sky(t).dark),
    [false, true, true],
  );
});
