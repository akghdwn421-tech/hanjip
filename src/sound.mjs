// 소리는 전부 그 자리에서 만든다. 파일이 없고 바깥에서 받는 것도 없다
let audio;
const store = (() => {
  try {
    return globalThis.localStorage;
  } catch {
    return null; // 저장을 막아 둔 브라우저
  }
})();
export const quiet = () => store?.getItem('sound') === 'off';
export const setQuiet = (off) => store?.setItem('sound', off ? 'off' : 'on');

/** 화면에 손이 닿은 적이 있는지. 폰 뒷면만 두드린 동안에는 브라우저가 소리와 떨림을 막는다 */
export const touched = () => globalThis.navigator?.userActivation?.hasBeenActive ?? true;
export const buzz = (pattern) => touched() && navigator.vibrate?.(pattern);

/** 소리를 낼 수 있으면 그 통로를, 껐거나 못 내는 브라우저면 null 을 준다 */
export function ready() {
  if (quiet() || !touched()) return null;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
    return audio;
  } catch {
    return null;
  }
}

/** 정해진 시각에 켜졌다가 사라지는 소리 하나 */
function strike(ctx, source, at, { gain, ring, through }) {
  const level = ctx.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + 0.003);
  level.gain.exponentialRampToValueAtTime(0.0001, at + ring);
  (through ? source.connect(through) : source).connect(level).connect(ctx.destination);
  source.start(at);
  source.stop(at + ring + 0.02);
}

const tone = (ctx, hz, type = 'sine') => new OscillatorNode(ctx, { frequency: hz, type });
/** 쉿 하는 소리. 손마디가 닿는 소리와 ㅅ, ㅊ 소리에 쓴다 */
export function hiss(ctx, at, { hz, gain, ring, q = 1.2 }) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (ring + 0.02)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = new AudioBufferSourceNode(ctx, { buffer });
  strike(ctx, source, at, {
    gain,
    ring,
    through: new BiquadFilterNode(ctx, { type: 'bandpass', frequency: hz, Q: q }),
  });
}

// 문 여섯 가지가 저마다 다르게 울린다. 차례는 doors.mjs 의 KIND 와 같다
const BODY = [
  { hz: [212, 397, 668, 1190], ring: 0.2 }, // 철대문
  { hz: [176, 322, 548], ring: 0.09 }, // 창 달린 나무문
  { hz: [150, 291, 476, 905], ring: 0.15 }, // 현관 철문
  { hz: [640, 1210, 2230], ring: 0.07 }, // 가게 유리문
  { hz: [121, 231, 384], ring: 0.12 }, // 한옥 대문
  { hz: [194, 361, 622], ring: 0.08 }, // 부채꼴 창 나무문
];

/** 똑똑: 문 재질대로 count 번 */
export function knock(kind = 1, count = 2, ctx = ready(), at = (ctx?.currentTime ?? 0) + 0.01) {
  if (!ctx) return;
  const { hz, ring } = BODY[kind % BODY.length];
  for (let i = 0; i < count; i++) {
    const t = at + i * 0.17;
    hz.forEach((f, n) => strike(ctx, tone(ctx, f), t, { gain: 0.42 / (n + 1), ring: ring / (1 + n * 0.45) }));
    hiss(ctx, t, { hz: 1900, gain: 0.3, ring: 0.022 });
  }
}

/** 문 여는 소리: 가게는 종이 울리고, 나머지는 걸쇠가 풀리고 경첩이 운다 */
export function creak(kind = 1, ctx = ready(), at = (ctx?.currentTime ?? 0) + 0.01) {
  if (!ctx) return;
  if (kind === 3) {
    for (const [i, f] of [2093, 2637, 3136].entries())
      strike(ctx, tone(ctx, f), at + i * 0.07, { gain: 0.05, ring: 0.7 });
    return;
  }
  hiss(ctx, at, { hz: 1300, gain: 0.16, ring: 0.03 });
  const hinge = tone(ctx, 74, 'sawtooth');
  hinge.frequency.linearRampToValueAtTime(128, at + 0.42);
  const through = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 720, Q: 7 });
  strike(ctx, hinge, at + 0.05, { gain: 0.9, ring: 0.45, through });
}
