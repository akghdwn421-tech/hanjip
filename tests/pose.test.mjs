// 폰을 귀에 댔는지 알아듣기: 보던 자세에서 귀로 올렸다가 다시 내리는 움직임을 흉내 내어 잰다
import assert from 'node:assert/strict';
import test from 'node:test';
import { Pose } from '../src/pose.mjs';
import { between, held, lifted, random, restart, subway, walk } from './phone.mjs';

/** 값을 하나씩 들려주고, 귀에 댔다고 본 때와 뗐다고 본 때를 적는다 */
function follow(motion, seconds, hz = 60) {
  const pose = new Pose();
  const cut = random() < 0.5 ? (v) => Math.round(v * 10) / 10 : (v) => v;
  const flip = random() < 0.5 ? -1 : 1; // 아이폰은 부호가 거꾸로다
  const seen = [];
  let was = false;
  for (let t = between(0, 16); t < seconds * 1000; t += 1000 / hz) {
    const up = pose.add(5000 + t, ...motion(t).map((v) => cut(v) * flip));
    if (up !== was) seen.push([up, t]);
    was = up;
  }
  return seen;
}

test('폰을 귀에 대면 곧 알아채고, 다시 보면 뗀 줄 안다. 서서, 걸으며, 지하철에서', (t) => {
  for (const base of [held, subway, walk]) {
    restart(21);
    let right = 0;
    const late = [];
    for (let person = 0; person < 300; person++) {
      const { motion, there, leave, back } = lifted(base());
      const seen = follow(motion, back / 1000 + 1.5, [50, 60, 100][person % 3]);
      const [raised, lowered] = [seen.find(([up]) => up), seen.findLast(([up]) => !up)];
      if (!raised || !lowered || raised[1] > there + 900 || raised[1] > leave || lowered[1] > back + 700) continue;
      right++;
      late.push(raised[1] - there);
    }
    assert.ok(right >= 291, `${base.name} ${right}`);
    late.sort((a, b) => a - b);
    t.diagnostic(`${base.name}: 300번 가운데 ${right}번, 귀에 닿고 ${Math.round(late[late.length >> 1])}ms 뒤`);
  }
});

test('화면을 보는 동안에는 귀에 댄 것으로 듣지 않는다', () => {
  for (const base of [held, subway]) {
    restart(23);
    let wrong = 0;
    for (let person = 0; person < 60; person++) wrong += follow(base(), 30).length > 0;
    assert.ok(wrong <= 1, `${base.name} ${wrong}`);
  }
});
