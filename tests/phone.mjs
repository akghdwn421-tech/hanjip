// 손에 든 폰이 두드림과 걸음에 어떻게 움직이는지 흉내 낸다. 시험은 늘 같은 값으로 돈다
let seed = 7;
export const restart = (n) => (seed = n);
export const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const between = (low, high) => low + (high - low) * random();
const wobble = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(6.2832 * random());

const TICK = 0.0005; // 0.5ms 씩 셈한다

/**
 * 폰은 손이라는 용수철에 매달린 물건이다. 두드리면 튀고, 손이 잡아 주는 만큼 출렁이다 멎는다.
 * hits: [두드린 때(ms), 폰이 얻는 빠르기(m/s)], hz: 손의 단단함, damp: 멎는 빠르기, touch: 닿아 있는 시간(ms)
 */
export function struck(hits, { hz, damp, touch, seconds }) {
  const w = 6.2832 * hz;
  const out = [];
  let place = 0;
  let speed = 0;
  for (let i = 0; i < seconds / TICK; i++) {
    let push = 0;
    for (const [at, gain] of hits) {
      const part = (i * TICK * 1000 - at) / touch;
      if (part >= 0 && part < 1) push += ((gain * Math.PI) / 2 / (touch / 1000)) * Math.sin(Math.PI * part);
    }
    const pull = push - 2 * damp * w * speed - w * w * place;
    speed += pull * TICK;
    place += speed * TICK;
    out.push(pull);
  }
  return out;
}

/** 센서는 빠른 떨림을 뭉갠다 */
export function blurred(motion, cut) {
  const part = 1 - Math.exp(-6.2832 * cut * TICK);
  let one = 0;
  let two = 0;
  return motion.map((v) => (two += ((one += (v - one) * part) - two) * part));
}
export const reading = (motion) => (t) => motion[Math.round(t / 1000 / TICK)] ?? 0;

/** 손에 들고 있기: 천천히 기울고 잘게 떨린다 */
export function held() {
  const [a, b, tilt, shiver] = [between(0, 6), between(0, 6), between(0.3, 1.2), between(0.02, 0.07)];
  return (t) => [
    0.3 * Math.sin(t / 900 + a) + wobble() * shiver,
    9.8 * Math.sin(tilt) + 0.3 * Math.sin(t / 1300 + b) + 0.08 * Math.sin(t / 17 + a) + wobble() * shiver,
    9.8 * Math.cos(tilt) + 0.3 * Math.sin(t / 1100) + 0.08 * Math.sin(t / 16 + b) + wobble() * shiver,
  ];
}
const over = (base, extra) => (t) => {
  const more = extra(t);
  return base(t).map((v, i) => v + more[i]);
};

/** 걷기: 몸이 오르내리고, 발이 닿을 때마다 덜컹한다 */
export function walk() {
  const [step, tilt, sway, jolt] = [between(420, 640), between(0.1, 1.3), between(1, 3.5), between(0.3, 2.2)];
  const [hz, fade] = [between(6, 16), between(40, 90)];
  return over(held(), (t) => {
    const past = t % step;
    const v =
      sway * Math.sin((6.2832 * t) / step) + jolt * Math.exp(-past / fade) * Math.cos((6.2832 * hz * past) / 1000);
    return [0.8 * Math.sin((3.1416 * t) / step), v * Math.sin(tilt), v * Math.cos(tilt)];
  });
}
/** 지하철: 잔 떨림과, 이음매를 지날 때의 덜컹 두 번 */
export function subway() {
  const [rough, jolt, hz, apart, every] = [
    between(0.1, 0.45),
    between(0.4, 2),
    between(4, 12),
    between(120, 220),
    between(900, 2400),
  ];
  const bump = (past) => (past < 0 ? 0 : jolt * Math.exp(-past / 70) * Math.sin((6.2832 * hz * past) / 1000));
  return over(held(), (t) => {
    const v = bump(t % every) + bump((t % every) - apart);
    return [0.3, 0.6, 0.7].map((part) => v * part + wobble() * rough);
  });
}
/** 흔들기: 가만히 있다가 흔들고 멈춘다 */
export function shake() {
  const [hz, size, rise] = [between(2, 7), between(4, 24), between(60, 500)];
  const way = [between(-1, 1), between(-1, 1), between(0.3, 1)];
  return over(held(), (t) => {
    const past = (t % 4000) - 800;
    const strength = past < 0 ? 0 : Math.min(1, past / rise) * Math.max(0, Math.min(1, (2500 - past) / 300));
    return way.map((part) => part * size * strength * Math.sin((6.2832 * hz * past) / 1000));
  });
}
/** 돌려 보기 */
export function turn() {
  const base = held();
  const pace = between(300, 700);
  return (t) => {
    const [x, y, z] = base(t);
    const a = Math.sin(t / pace) * 0.9;
    return [x + 9.8 * Math.sin(a), y * Math.cos(a), z * Math.cos(a * 0.7)];
  };
}
/** 고쳐 쥐기: 이따금 손 안에서 폰이 움직인다 */
export function regrip() {
  const hz = between(4, 10);
  const moves = Array.from({ length: 60 }, () => [between(0, 60000), between(0.3, 1.6)]);
  return over(held(), (t) => {
    let v = 0;
    for (const [at, size] of moves) {
      const past = t - at;
      if (past > 0 && past < 500)
        v += size * Math.sin((6.2832 * hz * past) / 1000) * Math.exp(-past / 90) * Math.min(1, past / 60);
    }
    return [0.7 * v, 0.5 * v, v];
  });
}

/** 값을 하나씩 귀에 들려주고, 몇 번 열렸는지와 그때를 준다. 휴대폰의 절반은 값을 0.1 단위로 끊어 준다 */
export function hear(ear, motion, seconds, hz = 60) {
  const cut = random() < 0.5 ? (v) => Math.round(v * 10) / 10 : (v) => v;
  const heard = { 1: 0, 2: 0, at: [] };
  for (let t = between(0, 16); t < seconds * 1000; t += 1000 / hz) {
    const hits = ear.add(9000 + t + wobble(), ...motion(t).map(cut));
    if (!hits) continue;
    heard[hits]++;
    if (hits === 2) {
      heard.at.push(t);
      ear.mute(9000 + t + 900);
    }
  }
  return heard;
}

/** 보던 폰을 귀로 올려 대고 있다가 다시 내린다. 기울이는 만큼도, 대는 귀도 사람마다 다르다. base 는 그동안의 흔들림 */
export function lifted(base) {
  const start = between(900, 1800);
  const there = start + between(350, 900);
  const leave = there + between(1500, 3000);
  const back = leave + between(350, 900);
  const [roll, lean] = [between(0.35, 1.2) * (random() < 0.5 ? -1 : 1), between(-0.26, 0.26)];
  const [look, push] = [1.5708 - between(0.3, 1.2), [between(-3, 3), between(-3, 3), between(-3, 3)]];
  const part = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  const ease = (p) => p * p * (3 - 2 * p);
  const mean = [0, 1, 2].map(
    (i) => Array.from({ length: 300 }, (_, k) => base(k * 37)[i]).reduce((a, b) => a + b) / 300,
  );
  const motion = (t) => {
    const [up, down] = [part(t, start, there), part(t, leave, back)];
    const near = ease(up) - ease(down);
    const [face, side] = [look * (1 - near) + lean * near, roll * near]; // 화면이 하늘을 보는 만큼, 옆으로 기운 만큼
    const pull = [Math.cos(face) * Math.sin(side), Math.cos(face) * Math.cos(side), Math.sin(face)];
    const swing = Math.sin(6.2832 * up) - Math.sin(6.2832 * down); // 팔이 움직이는 빠르기가 바뀐다
    return base(t).map((v, i) => v - mean[i] + 9.8 * pull[i] + push[i] * swing);
  };
  return { motion, there, leave, back };
}
