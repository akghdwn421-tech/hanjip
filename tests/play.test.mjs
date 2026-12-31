// 두드리고 대답하는 놀이: 휴대폰 두드림 알아듣기, 집마다 다른 목소리, 문이 한 말, 오늘의 골목, 하루
import assert from 'node:assert/strict';
import test from 'node:test';
import { story, told } from '../src/bits.mjs';
import { group, index } from '../src/core.mjs';
import { clockText, course, sky } from '../src/day.mjs';
import { runs, walked } from '../src/keep.mjs';
import { CAREFUL, Knocks, PLAY } from '../src/tap.mjs';
import { kst, order, pick } from '../src/today.mjs';
import { voices } from '../src/voice.mjs';

const OWNERS = [
  { id: 'bh', name: '부킹홀딩스', members: [{ n: '부킹닷컴' }, { n: '아고다' }, { n: '카약' }] },
  { id: 'kt', name: 'KT', members: [{ n: 'KT' }, { n: 'KT M모바일' }] },
];

// ── 60Hz 로 읽은 움직임 값을 흉내 낸다 (m/s²) ──
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(6.2832 * random());
/** 손에 들고 있을 때: 천천히 기울고 잘게 떨린다 */
const hold = (t) => [
  0.3 * Math.sin(t / 900) + noise() * 0.06,
  4 + 0.5 * Math.sin(t / 1300) + 0.14 * Math.sin(t / 16) + noise() * 0.06,
  8.5 + 0.4 * Math.sin(t / 1100) + 0.14 * Math.sin(t / 17 + 1) + noise() * 0.07,
];
/** 뒷면을 두드린 순간부터 울림이 잦아든다 */
const hit = (t, at, force, hz, fade) =>
  t < at ? 0 : force * Math.exp((at - t) / fade) * Math.cos((6.2832 * hz * (t - at)) / 1000);
const listen = (seconds, motion, how) => {
  const ear = new Knocks(how);
  const heard = { 1: 0, 2: 0 };
  const start = random() * 16;
  for (let i = 0; i < seconds * 60; i++) {
    const t = start + (i * 1000) / 60;
    const n = ear.add(t, ...motion(t));
    if (n) heard[n]++;
  }
  return heard;
};
const push = ([x, y, z], v, side = 0.2) => [x + v * side, y + v * side, z + v];

test('휴대폰 뒷면을 똑똑 두드리면 한 번 열린다', () => {
  let right = 0;
  let all = 0;
  for (const force of [6, 9, 14]) {
    for (const gap of [120, 180, 260, 380, 500]) {
      for (let k = 0; k < 20; k++) {
        const hz = 25 + random() * 70;
        const fade = 14 + random() * 20;
        const heard = listen(3, (t) =>
          push(hold(t), hit(t, 1200, force, hz, fade) + hit(t, 1200 + gap, force * 0.9, hz, fade)),
        );
        all++;
        if (heard[2] === 1) right++;
      }
    }
  }
  assert.ok(right / all > 0.88, `${right}/${all}`);
});

test('들고 있기, 걷기, 흔들기, 돌려 보기로는 열리지 않는다', () => {
  const walk = (t) => {
    const step = 3 * Math.exp(-(t % 520) / 60) * Math.cos((t % 520) / 14);
    const [x, y, z] = hold(t);
    const sway = Math.sin(t / 83);
    return [x + step * 0.4 + 1.2 * sway, y + step + 2 * sway, z + step * 0.5 + 1.4 * Math.sin(t / 83 + 1)];
  };
  const shake = (t) => {
    const v = 14 * Math.sin(t / 48);
    const [x, y, z] = hold(t);
    return [x + v, y + v * 0.6, z + v * 0.8];
  };
  const turn = (t) => {
    const a = Math.sin(t / 420) * 0.9;
    const [x, y, z] = hold(t);
    return [x + 9.8 * Math.sin(a), y * Math.cos(a), z * Math.cos(a * 0.7)];
  };
  assert.equal(listen(180, hold)[2], 0, '들고 있기 3분');
  assert.equal(listen(180, walk)[2], 0, '걷기 3분');
  assert.equal(listen(60, shake)[2], 0, '흔들기 1분');
  assert.equal(listen(60, turn)[2], 0, '돌려 보기 1분');
});

test('묻지 않고 듣는 첫 화면은 또렷한 두드림만 듣는다. 지하철과 책상에서는 저절로 열리지 않는다', () => {
  const tapping = (base, force) => (t) =>
    push(base(t), hit(t, 1200, force, 45, 20) + hit(t, 1400, force * 0.9, 45, 20));
  const opened = (motion, how) => Array.from({ length: 60 }, () => listen(3, motion, how)[2]).filter(Boolean).length;
  assert.ok(opened(tapping(hold, 12), CAREFUL) > 52, '또렷한 두드림');
  assert.ok(opened(tapping(hold, 1.2), CAREFUL) < 6, '스치거나 고쳐 쥔 것');
  assert.ok(opened(tapping(hold, 5), PLAY) > 45, '첫 문이 열린 뒤의 두드림');
  const subway = (t) => {
    const [x, y, z] = hold(t);
    return [x + noise() * 0.25, y + noise() * 0.3, z + noise() * 0.35 + (t % 1900 < 40 ? 2.2 * Math.cos(t / 9) : 0)];
  };
  assert.equal(listen(600, subway, CAREFUL)[2], 0, '지하철 10분');
  const flat = () => [noise() * 0.02, noise() * 0.02, 9.8 + noise() * 0.02];
  const down = (t) => push(t < 1450 ? hold(t) : flat(), hit(t, 1500, 12, 30, 40) + hit(t, 1700, 6, 30, 40));
  assert.equal(opened(down, CAREFUL), 0, '책상에 내려놓기');
});

test('한 번만 두드리면 똑 하고 듣기만 한다. 화면을 누른 진동은 듣지 않는다', () => {
  const once = (t) => push(hold(t), hit(t, 1200, 9, 45, 18));
  assert.deepEqual(listen(3, once), { 1: 1, 2: 0 });
  const ear = new Knocks();
  let heard = 0;
  for (let t = 0; t < 3000; t += 1000 / 60) {
    if (Math.abs(t - 1190) < 9) ear.mute(t + 320);
    heard += ear.add(t, ...once(t));
  }
  assert.equal(heard, 0);
  // 한 번 두드린 뒤 화면이 0.14초 멈춰 울림을 놓쳤다. 제자리로 돌아온 것을 두 번째 두드림으로 듣지 않는다
  const slow = new Knocks();
  let twice = 0;
  for (let t = 0; t < 3000; t += 1000 / 60) {
    if (t > 1210 && t < 1350) continue;
    if (slow.add(t, ...once(t)) === 2) twice++;
  }
  assert.equal(twice, 0);
});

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
