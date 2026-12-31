// 휴대폰 뒷면 두드림 알아듣기: 손에 든 폰의 출렁임까지 흉내 낸 값으로 잰다
import assert from 'node:assert/strict';
import test from 'node:test';
import { CAREFUL, Knocks, PLAY } from '../src/tap.mjs';
import {
  between,
  blurred,
  hear,
  held,
  random,
  reading,
  regrip,
  restart,
  shake,
  struck,
  subway,
  turn,
  walk,
} from './phone.mjs';

/** 2초 동안 가만히 들고 있다가 두드린다. 느슨하게 쥔 손부터 꽉 쥔 손까지, 스치듯부터 세게까지 */
function knock(how, { gaps = [between(130, 560)], hz = 60, gain = between(0.05, 0.4) } = {}) {
  const hits = [[2000, gain]];
  for (const gap of gaps) hits.push([hits.at(-1)[0] + gap, gain * between(0.7, 1.35)]);
  const hand = { hz: between(5, 28), damp: between(0.15, 0.7), touch: between(4, 9), seconds: 4.5 };
  const felt = reading(blurred(struck(hits, hand), between(30, 90)));
  const [base, dx, dy] = [held(), between(-0.3, 0.3), between(-0.3, 0.3)];
  const motion = (t) => {
    const [x, y, z] = base(t);
    const v = felt(t);
    return [x + v * dx, y + v * dy, z + v];
  };
  return { ...hear(new Knocks(how), motion, 4.4, hz), last: hits.at(-1)[0] };
}
const share = (times, right) => Array.from({ length: times }, right).filter(Boolean).length / times;

test('뒷면을 똑똑 두드리면 한 번 열린다. 값을 1초에 50번 주는 폰부터 200번 주는 폰까지', (t) => {
  let all = 0;
  for (const how of [CAREFUL, PLAY]) {
    for (const hz of [50, 60, 100, 200]) {
      restart(hz);
      const right = share(250, () => {
        const { 2: opened, at, last } = knock(how, { hz });
        return opened === 1 && at[0] > last;
      });
      assert.ok(right > 0.97, `${hz}Hz ${right}`);
      all += Math.round(right * 250);
    }
  }
  t.diagnostic(`2,000번 가운데 ${all}번 열림`);
});

test('한 번만 두드리면 열리지 않는다. 뒤따르는 출렁임을 두 번째 두드림으로 듣지 않는다', (t) => {
  for (const how of [CAREFUL, PLAY]) {
    restart(3);
    const opened = share(600, () => knock(how, { gaps: [] })[2] > 0);
    assert.ok(opened < 0.01, `${opened}`);
    t.diagnostic(`600번 가운데 ${Math.round(opened * 600)}번 열림`);
  }
});

test('한 번 두드리고 말았다가 다시 똑똑 두드려도 열린다', () => {
  restart(5);
  const right = share(200, () => knock(PLAY, { gaps: [between(700, 950), between(130, 420)] })[2] === 1);
  assert.ok(right > 0.95, `${right}`);
});

test('들고 있기, 걷기, 지하철, 흔들기, 돌려 보기, 고쳐 쥐기로는 저절로 열리지 않는다', () => {
  for (const how of [CAREFUL, PLAY]) {
    for (const move of [held, walk, subway, shake, turn, regrip]) {
      restart(11);
      for (let person = 0; person < 20; person++) {
        assert.equal(hear(new Knocks(how), move(), 60)[2], 0, `${move.name} ${person}`);
      }
    }
  }
});

test('책상에 내려놓기, 화면을 누른 진동, 화면이 멈춘 틈은 두드림이 아니다', () => {
  restart(13);
  for (let k = 0; k < 60; k++) {
    const base = held();
    const drop = reading(blurred(struck([[2000, 0.3], [2000 + between(120, 260), 0.15]], { hz: 30, damp: 0.3, touch: 4, seconds: 4 }), 60)); // prettier-ignore
    const down = (t) => (t < 1950 ? base(t) : [0, 0, 9.8 + drop(t)]);
    assert.equal(hear(new Knocks(CAREFUL), down, 3.8)[2], 0, '책상에 내려놓기');
  }
  const twice = reading(blurred(struck([[2000, 0.2], [2200, 0.2]], { hz: 12, damp: 0.4, touch: 6, seconds: 4 }), 60)); // prettier-ignore
  const base = held();
  const motion = (t) => [base(t)[0], base(t)[1], base(t)[2] + twice(t)];
  const pressed = new Knocks(PLAY);
  const stalled = new Knocks(PLAY);
  let opened = 0;
  for (let t = random() * 16; t < 3800; t += 1000 / 60) {
    if (Math.abs(t - 1990) < 9) pressed.mute(t + 320);
    opened += pressed.add(t, ...motion(t)) === 2;
    if (t < 2190 || t > 2330) opened += stalled.add(t, ...motion(t)) === 2;
  }
  assert.equal(opened, 0);
});
