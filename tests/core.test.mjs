// 이름을 집으로 묶는 계산과 우리말 다듬기
import assert from 'node:assert/strict';
import test from 'node:test';
import { again } from '../src/ask.mjs';
import { countLine } from '../src/bits.mjs';
import { and, day, dots, find, group, index, josa, judge, key, pack, plain, refill, ro, twins } from '../src/core.mjs';
import { cast } from '../src/doors.mjs';
import { change } from '../src/keep.mjs';
import { alias, owners as table } from '../src/table.mjs';

const OWNERS = [
  {
    id: 'bh',
    name: '부킹홀딩스',
    members: [
      { n: '부킹닷컴', a: ['Booking.com'] },
      { n: '아고다', a: ['Agoda'] },
    ],
  },
  { id: 'eg', name: '익스피디아그룹', members: [{ n: '익스피디아' }, { n: '호텔스닷컴', a: ['Hotels.com'] }] },
];
const CARS = [
  {
    id: 'hd',
    name: '현대차그룹',
    members: [
      { n: '기아', a: ['기아*', 'Kia*'] },
      { n: '현대자동차', a: ['현대', '현대 그랜저*'] },
    ],
  },
  { id: 'bmw', name: 'BMW그룹', members: [{ n: '미니', a: ['MINI'] }, { n: 'BMW' }] },
  { id: 'el', name: '에스티로더 컴퍼니즈', members: [{ n: '조말론', a: ['조 말론*'] }, { n: '맥' }] },
];

test('표기가 달라도 같은 집으로 묶는다', () => {
  const houses = group(['Booking.com', '아고다', '여기어때', '호텔스닷컴'], OWNERS);
  assert.equal(houses.length, 3);
  assert.deepEqual(houses[0].names, ['Booking.com', '아고다']);
  assert.equal(houses.find((h) => h.names[0] === '여기어때').owner, null);
});

test('한자뿐인 이름 둘은 서로 다른 집이다', () => {
  const houses = group(['無印良品', '資生堂', '아고다'], OWNERS);
  assert.equal(houses.length, 3);
  assert.equal(new Set(houses.map((h) => h.id)).size, 3);
});

test('괄호, 띄어쓰기, 기호는 견줄 때 무시한다', () => {
  assert.equal(key('놀 (구 야놀자)'), key('놀'));
  assert.equal(key('Booking . com'), 'bookingcom');
});

test('제품 이름은 앞에 붙은 상표로 집을 찾는다. 별표가 없는 이름은 제품에 쓰지 않는다', () => {
  const idx = index(CARS);
  assert.deepEqual(find('기아 EV3', idx), { h: 0, n: '기아', exact: false });
  assert.equal(find('기아', idx).exact, true);
  assert.equal(find('Kia-EV6 (전기차)', idx).h, 0);
  assert.equal(find('현대 그랜저 하이브리드', idx).h, 0);
  assert.equal(find('조 말론 (Jo Malone) Wood Sage & Sea Salt', idx).h, 2);
  for (const other of ['현대해상', '현대 백화점', '미니 건조기', '기아대책'])
    assert.equal(find(other, idx), null, other);
});

test('이름만 봐도 아는 한집은 알고 보니 한집으로 세지 않는다', () => {
  const kt = { id: 'kt', name: 'KT', members: [{ n: 'KT' }, { n: 'KT M모바일' }] };
  const lotte = {
    id: 'lt',
    name: '롯데그룹',
    also: ['롯데칠성'],
    members: [{ n: '롯데칠성음료' }, { n: '칠성사이다' }],
  };
  assert.equal(plain(group(['KT', 'KT M모바일'], [kt])[0]), true);
  assert.equal(plain(group(['롯데칠성음료', '칠성사이다'], [lotte])[0]), true);
  assert.equal(twins(group(['부킹닷컴', '아고다', 'KT', 'KT M모바일'], [...OWNERS, kt])).length, 1);
});

test('채점: 전부 맞힘, 한 짝만, 하나 빠짐, 섞임, 빗나감, 안 두드림, 모두 다름', () => {
  const houses = group(['부킹닷컴', '아고다', '익스피디아', '호텔스닷컴', '여기어때'], OWNERS);
  const kind = (...picked) => judge(picked, houses).kind;
  assert.equal(kind('부킹닷컴', '아고다', '익스피디아', '호텔스닷컴'), 'perfect');
  assert.equal(kind('부킹닷컴', '아고다'), 'pair');
  assert.equal(kind('부킹닷컴', '여기어때'), 'miss');
  assert.equal(kind('부킹닷컴', '아고다', '여기어때'), 'mixed');
  assert.equal(kind(), 'none');
  assert.equal(judge(['가', '나'], group(['가', '나'], OWNERS)).kind, 'all-different');
});

test('빈자리는 다른 집으로만 채우고, 문 닫은 곳은 남기지도 채우지도 않는다', () => {
  const plan = refill(['부킹닷컴', '아고다', '익스피디아'], ['호텔스닷컴', '여기어때', '에어비앤비'], OWNERS);
  assert.deepEqual(plan, { keep: ['부킹닷컴', '익스피디아'], add: ['여기어때'], drop: ['아고다'] });
  const shut = refill(['부킹닷컴', '아고다', '발란'], ['여기어때', '에어비앤비'], OWNERS, {
    shut: ['발란', '부킹닷컴', '여기어때'],
  });
  assert.deepEqual(shut, { keep: ['아고다'], add: ['에어비앤비'], drop: ['부킹닷컴', '발란'] });
});

test('집은 한 줄에 문 세 짝씩 빈틈없이 놓인다', () => {
  const houses = [2, 2, 1, 1].map((n, i) => ({ id: 'h' + i, names: Array.from({ length: n }, (_, k) => `${i}-${k}`) }));
  assert.deepEqual(
    pack(houses, 3).map((h) => h.names.length),
    [2, 1, 2, 1],
  );
  assert.equal(pack(houses, 6).length, 4);
  assert.equal(pack([{ id: 'big', names: Array(9).fill('x') }], 3).length, 1);
});

test('다른 집은 벽지와 살림이 다르고 같은 집은 같다', () => {
  for (let k = 0; k < 400; k++) {
    const houses = Array.from({ length: 1 + (k % 12) }, (_, i) => ({
      id: `집${k}-${i}`,
      names: i ? [`가${k}-${i}`] : [`가${k}`, `나${k}`, `다${k}`],
    }));
    const look = cast(houses);
    const rooms = houses.map((h) => look.get(h.names[0]).room);
    assert.equal(new Set(rooms).size, houses.length);
    assert.equal(look.get(`가${k}`).room, look.get(`나${k}`).room);
    if (houses.length <= 8) {
      assert.equal(new Set(rooms.map((r) => r >> 3)).size, houses.length, '벽지');
      assert.equal(new Set(rooms.map((r) => r % 8)).size, houses.length, '살림');
    }
    const kinds = houses.flatMap((h) => h.names.map((n) => look.get(n).kind));
    if (kinds.length <= 6) assert.equal(new Set(kinds).size, kinds.length, '문 모양');
  }
});

test('회사 표를 읽는다: 회사의 다른 이름, 제품에도 쓰는 표기, 대조용 표기', () => {
  const [o] = table(
    '# 설명\nlt | 롯데그룹 = 롯데칠성 | 식품 | https://a https://b | 빈츠*=빈츠 초코 ; 자일리톨=~롯데 자일리톨',
  );
  assert.deepEqual(o.also, ['롯데칠성']);
  assert.deepEqual(o.src, ['https://a', 'https://b']);
  assert.deepEqual(o.members, [
    { n: '빈츠', a: ['빈츠*', '빈츠 초코'] },
    { n: '자일리톨', a: [] },
  ]);
});

test('표기 표는 적힌 분야와 질문에서만 먼저 쓴다', () => {
  const text = '샤넬=Chanel*\n@fashion 디올=블루 드\n@#ecommerce- 인터파크쇼핑=인터파크';
  assert.equal(alias(text, 'products-beauty').chanel, '샤넬');
  assert.equal(alias(text, 'products-beauty')['chanel*'], '샤넬');
  assert.equal(alias(text, 'products-beauty')['블루드'], undefined);
  assert.equal(alias(text, 'products-fashion')['블루드'], '디올');
  assert.equal(alias(text, 'services-x', 'ecommerce-best').first['인터파크'], '인터파크쇼핑');
  assert.equal(alias(text, 'services-x', 'travel-best').first['인터파크'], undefined);
});

test('다시 물을 말: 한집은 한 곳으로, 없어진 곳은 빼 달라고 적는다', () => {
  const houses = group(['부킹닷컴', '아고다', '여기어때', '발란'], OWNERS);
  const shut = { 발란: { ask: '발란은 2026년 2월에 파산 선고를 받았으니 빼 줘.' } };
  const asked = again({ topic: '숙박 앱을', houses, shut }, []);
  assert.match(asked, /^숙박 앱을 다시 추천해 줘\. 부킹닷컴과 아고다는 부킹홀딩스 것이니까 한 곳으로 세어 줘\. 발란은/);
  const compared = again({ houses, shut }, ['아고다', '여기어때']);
  assert.match(compared, /^아고다와 여기어때를 비교해 줘\. 부킹닷컴은 아고다와 같은 부킹홀딩스 것이라 뺐어\. 발란은/);
  assert.match(countLine(houses, { 발란: {} }).replace(/<[^>]+>/g, ''), /문은 넷 집은 둘 빈집 하나/);
});

test('지난번과 달라진 이름', () => {
  assert.deepEqual(change(['가', '나'], ['나', '다']), { come: ['다'], left: ['가'] });
});

test('조사와 날짜', () => {
  assert.equal(josa('아고다', '은', '는'), '아고다는');
  assert.equal(josa('부킹닷컴', '은', '는'), '부킹닷컴은');
  assert.equal(josa('G마켓 (지마켓)', '과', '와'), 'G마켓 (지마켓)과');
  assert.deepEqual(['고용24', 'NOL', '대한항공', '세븐일레븐', '우버 택시'].map(ro), [
    '고용24로',
    'NOL로',
    '대한항공으로',
    '세븐일레븐으로',
    '우버 택시로',
  ]);
  assert.equal(and(['가', '나', '문']), '가, 나와 문');
  assert.equal(day('2026-12-07'), '2026년 12월 7일');
  assert.equal(day('2024'), '2024년');
  assert.equal(dots('2026-12-07'), '2026. 12. 7');
});
