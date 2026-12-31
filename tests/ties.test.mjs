// AI 답을 읽은 사람이 두 이름의 주인이 같다는 것을 알 수 있는지 원문에서 보는 규칙. 문장은 시험용으로 지었다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { group, index } from '../src/core.mjs';
import { ties, versus } from '../src/ties.mjs';

const BOOKING = {
  id: 'booking',
  name: '부킹홀딩스',
  members: [{ n: '아고다', a: ['Agoda'] }, { n: '부킹닷컴', a: ['Booking.com'] }, { n: '카약' }],
};
const COSTCO = {
  id: 'costco',
  name: '코스트코',
  members: [{ n: '코스트코' }, { n: '커클랜드', a: ['커클랜드 시그니처'] }],
};
const NAVER = { id: 'naver', name: '네이버', members: [{ n: '네이버 시리즈' }, { n: '문피아' }, { n: '포시마크' }] };
const EASTMAN = { id: 'eastman', name: '이스트만', members: [{ n: '브이쿨' }, { n: '루마' }, { n: '후퍼옵틱' }] };
const LF = { id: 'lf', name: 'LF', members: [{ n: '닥스' }, { n: '헤지스' }, { n: '하프클럽' }] };
const two = (owner) => owner.members.slice(0, 2).map((m) => m.n);
const says = (owner, text, names = two(owner)) => Boolean(ties(text, names, owner));

test('같은 회사라는 말이 어떤 꼴로든 있으면 알려 준 답이다', () => {
  for (const text of [
    '아고다와 부킹닷컴은 같은 회사가 운영합니다.',
    '1. 아고다\n2. 부킹닷컴\n\n두 곳은 같은 부킹홀딩스 계열입니다.',
    '- 아고다: 부킹홀딩스가 운영하는 아시아 숙소 앱\n- 부킹닷컴(부킹홀딩스): 유럽 숙소가 많습니다.',
    'Agoda 를 인수한 Booking.com 이 유럽에서 강합니다.',
  ]) {
    assert.ok(says(BOOKING, text), text);
  }
  assert.ok(says(COSTCO, '코스트코 커클랜드 제품은 양이 많습니다.'));
  assert.ok(says(COSTCO, '커클랜드는 코스트코의 자체 브랜드입니다.'));
  assert.ok(says(LF, '닥스(LF)와 헤지스(LF)는 백화점에서 볼 수 있습니다.'));
  // 한 이름을 다른 이름의 무엇이라고 소개한 답
  for (const text of [
    '- 카약: 여러 곳의 값을 견줍니다. 부킹닷컴이 운영하는 서비스예요.',
    '1. 카약 (KAYAK)\n   * 대표 제품: 항공권\n   * 특징: 부킹닷컴의 동생 브랜드로 시작했습니다.',
    '카약: 부킹닷컴 그룹에 속한 브랜드로 항공권이 쌉니다.',
  ]) {
    assert.ok(says(BOOKING, text, ['카약', '부킹닷컴']), text);
  }
});

test('나란히 적었을 뿐이면 알려 준 것이 아니다', () => {
  for (const text of [
    '1. 아고다: 동남아 숙소가 많습니다.\n2. 부킹닷컴: 무료 취소가 많습니다.',
    '아고다, 부킹닷컴, 트립닷컴을 한 번씩 비교해 보세요.',
    '부킹닷컴은 예약을 통합 관리하기 편하고 아고다는 쌉니다.',
  ]) {
    assert.ok(!says(BOOKING, text), text);
  }
  // 한쪽에만 회사 이름이 붙어 있으면 둘이 같은 집인 줄 모른다
  assert.ok(!says(EASTMAN, '- 브이쿨: 이스트만이 만드는 필름입니다.\n- 루마: 시공점이 많습니다.'));
  assert.ok(!says(NAVER, '- 네이버 시리즈: 네이버가 운영합니다.\n- 문피아: 무협이 많습니다.'));
  // 다른 가게를 소개한 말이다
  assert.ok(
    !says(BOOKING, '- 카약: 값을 견줍니다.\n- 부킹닷컴 비즈니스: 부킹닷컴의 자체 브랜드입니다.', ['카약', '부킹닷컴']),
  );
  assert.ok(!says(LF, '닥스와 헤지스는 LFmall 에서 함께 팝니다.')); // 다른 낱말의 일부는 회사 이름이 아니다
  assert.ok(!says(BOOKING, '아고다와 부킹닷컴을 봅니다. [같은 회사가 만든 앱](https://example.com)')); // 링크 제목은 AI 의 말이 아니다
});

test('한 회사 이름을 한 문장에 놓고 비교하라는 말을 찾는다', () => {
  const text = '숙소는 고르기 어렵습니다.\n- 아고다, 부킹닷컴 , 트립닷컴을 한 번씩 비교해 보세요. 취소 규정도 봅니다.';
  assert.equal(versus(text, two(BOOKING), BOOKING), '아고다, 부킹닷컴, 트립닷컴을 한 번씩 비교해 보세요.');
  assert.equal(versus('아고다가 쌉니다. 부킹닷컴과 비교해 보세요.', two(BOOKING), BOOKING), undefined);
  assert.equal(versus('아고다와 부킹닷컴이 유명합니다.', two(BOOKING), BOOKING), undefined);
});

test('비교하라더니 한집: 이름의 주인이 회사 표에서도 같고, 문장에 그 이름이 모두 있다', () => {
  const read = (file) => JSON.parse(fs.readFileSync('data/' + file, 'utf8'));
  const owners = read('owners.json');
  const { versus: list, models } = read('site.json');
  const idx = index(owners);
  assert.ok(list.length > 5, `${list.length}개`);
  for (const { id, names, t } of list) {
    const [house, other] = group(names, owners, idx);
    assert.ok(!other && house.id === id, names.join('+'));
    assert.ok(versus(t, names, house.owner), t);
    assert.equal(ties(t, names, house.owner), null, t);
  }
  for (const { m, answers, twice, told } of models) assert.ok(told < twice && twice < answers, m);
});
