// 붙여 넣은 글에서 이름을 찾는지
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { index, key } from '../src/core.mjs';
import { read } from '../src/read.mjs';

const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const idx = index(json('data/owners.json'));
const gone = json('data/gone.json');
const others = new Map(['여기어때', '트렌비', '머스트잇'].map((n) => [key(n), { n, often: true }]));
const names = (text) => read(text, idx, { gone, others }).names;

test('번호 목록과 굵은 글씨에서 이름을 찾는다', () => {
  const text = `숙소 예약 앱을 추천해 드릴게요.

1. **아고다**: 동남아 숙소가 많고 앱 할인이 잦습니다.
2. **부킹닷컴** – 무료 취소가 되는 방이 많습니다.
3. **여기어때**: 국내 펜션과 모텔에 강합니다.
4. **Hotels.com** (호텔스닷컴): 열 밤을 자면 한 밤을 줍니다.

**추천 기준**
- 해외여행이라면 아고다와 부킹닷컴을 함께 비교해 보세요.`;
  assert.deepEqual(names(text), ['아고다', '부킹닷컴', '여기어때', '호텔스닷컴']);
});

test('쉼표로 적은 이름과 줄마다 적은 이름', () => {
  assert.deepEqual(names('카스, 테라, 켈리, 하이트'), ['카스', '테라', '켈리', '하이트']);
  assert.deepEqual(names('라로슈포제\n세라비\n닥터지'), ['라로슈포제', '세라비', '닥터지']);
});

test('화면에서 복사해 기호가 사라진 답', () => {
  const text = `입문용 백팩 브랜드
잔스포츠
가볍고 색이 많습니다. 대학생이 가장 많이 메는 브랜드입니다.
노스페이스
노트북 칸이 넉넉합니다.
이스트팩: 30년 보증을 내겁니다.
결론부터 말하면 잔스포츠가 무난합니다.`;
  assert.deepEqual(names(text), ['잔스포츠', '노스페이스', '이스트팩']);
});

test('흔한 말은 문장 속에 있으면 이름으로 보지 않는다', () => {
  assert.deepEqual(names('세탁이 끝나는 타임에 맞춰 예약 시스템을 쓰세요. 밝은 화이트 색이 자주 팔립니다.'), []);
  assert.deepEqual(names('- 타임: 출근용 코트\n- 시스템: 젊은 층'), ['타임', '시스템']);
});

test('제품 이름은 상표로 줄인다', () => {
  assert.deepEqual(names('1. 닥터지 레드 블레미쉬 시카 크림\n2. 라로슈포제 시카플라스트 밤 B5+'), [
    '닥터지',
    '라로슈포제',
  ]);
});

test('없어진 이름을 가려낸다', () => {
  const r = read('명품은 발란, 트렌비, 머스트잇에서 살 수 있습니다.\n야놀자도 쿠폰이 많아요.', idx, { gone });
  assert.deepEqual(r.old, ['발란', '야놀자']);
  assert.ok(r.names.includes('발란') && r.names.includes('야놀자'));
  assert.deepEqual(read('카발란 위스키와 나이키 발란스', idx, { gone }).old, []);
});

test('표에 없는 이름은 따로 내민다', () => {
  const r = read('1. 우리동네공방: 원목 책상\n2. 데스커: 학생 책상\n\n선택 기준: 높이', idx, { gone });
  assert.deepEqual(r.names, ['데스커']);
  assert.deepEqual(r.maybe, ['우리동네공방']);
});

test('표로 받은 답', () => {
  const text = '| 이름 | 장점 |\n|---|---|\n| 샘소나이트 | 가볍다 |\n| 투미 | 튼튼하다 |';
  assert.deepEqual(names(text), ['샘소나이트', '투미']);
});

test('빈 글과 이름 없는 글', () => {
  assert.deepEqual(read('', idx, { gone }), { names: [], maybe: [], old: [] });
  assert.deepEqual(names('오늘 날씨가 참 좋습니다. 산책하기 좋은 날이에요.'), []);
});
