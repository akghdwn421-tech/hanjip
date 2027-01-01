// 문 안에서 나는 대답. 같은 회사면 어느 문을 두드려도 같은 목소리다
import { hash } from './doors.mjs';
import { hiss, quiet, ready, touched } from './sound.mjs';

// 목소리 여섯: 높낮이와 빠르기. hz 와 size 는 직접 만드는 목소리의 목청 높이와 입 크기다
export const TONES = [
  { pitch: 0.6, rate: 0.95, hz: 104, size: 0.9 },
  { pitch: 1.75, rate: 1.1, hz: 268, size: 1.18 },
  { pitch: 1.05, rate: 1, hz: 158, size: 1 },
  { pitch: 1.4, rate: 0.95, hz: 212, size: 1.1 },
  { pitch: 0.8, rate: 1.15, hz: 128, size: 0.94 },
  { pitch: 2, rate: 1.2, hz: 334, size: 1.26 },
];

/** 집마다 목소리 하나: 회사로 정하고, 한 골목에서 겹치면 옆 번호를 쓴다. 집 id -> 번호 */
export function voices(houses) {
  const out = new Map();
  for (const { id } of houses) {
    let no = hash('voice ' + id) % TONES.length;
    const used = new Set(out.values());
    while (used.has(no) && used.size < TONES.length) no = (no + 1) % TONES.length;
    out.set(id, no);
  }
  return out;
}

/** 이 기기에 든 한국어 목소리. 처음 부르면 비어 있을 수 있어 미리 한 번 불러 둔다 */
function korean() {
  const list = (globalThis.speechSynthesis?.getVoices() || []).filter((v) => /^ko/i.test(v.lang));
  const here = list.filter((v) => v.localService); // 인터넷 없이도 나는 목소리가 먼저다
  return here.length ? here : list;
}
korean();
let list; // 첫 누름 때 정한다. 도중에 바뀌면 같은 회사인데 목소리가 달라진다

/** 첫 누름에서 소리를 깨운다. 아이폰은 누른 그 자리에서 한 번 불러야 나중에도 말할 수 있다 */
export function wake() {
  if (list || !touched()) return;
  list = korean();
  ready();
  if (list.length) speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(' '), { volume: 0 }));
}

/** 하던 말을 멈춘다 */
export const hush = () => globalThis.speechSynthesis?.cancel();

/** no 번 목소리로 말한다. shut 이면 닫힌 문 너머라 작게 들린다 */
export function say(text, no, shut = false) {
  wake();
  if (quiet() || !list) return;
  const tone = TONES[no % TONES.length];
  if (!list.length) return babble(text, tone, undefined, undefined, shut);
  const line = new SpeechSynthesisUtterance(text);
  Object.assign(line, { lang: 'ko-KR', voice: list[no % list.length], pitch: tone.pitch, rate: tone.rate });
  if (shut) line.volume = 0.55;
  speechSynthesis.cancel();
  setTimeout(() => speechSynthesis.speak(line), 40); // 끊자마자 한 말은 버리는 브라우저가 있다
}

// 모음 스물하나의 입 모양: 울림 두 자리(Hz). 차례는 유니코드 중성 순서
const [a, ae, eo, e, o, oe, u, wi, eu, i] = [
  [780, 1260],
  [560, 1840],
  [590, 1020],
  [500, 1900],
  [410, 800],
  [450, 1680],
  [340, 860],
  [310, 1980],
  [380, 1400],
  [290, 2260],
];
const MOUTH = [a, ae, a, ae, eo, e, eo, e, o, a, ae, oe, o, u, eo, e, wi, u, eu, eu, i];
// 첫소리 가운데 바람 소리가 나는 것: ㅅ ㅆ ㅈ ㅉ ㅊ ㅋ ㅌ ㅍ ㅎ
const WIND = { 9: 5200, 10: 5600, 12: 4300, 13: 4400, 14: 4700, 15: 2300, 16: 3400, 17: 1500, 18: 1800 };

/**
 * 한국어 목소리가 없는 브라우저(카톡 안 브라우저 등)에서 쓰는 목소리.
 * 글자마다 모음의 입 모양을 따라 울림을 옮긴다. 걸린 시간(초)을 돌려준다.
 * shut 이면 문에 막혀 높은 소리와 바람 소리가 들리지 않는다.
 */
export function babble(text, tone, ctx = ready(), at = (ctx?.currentTime ?? 0) + 0.02, shut = false) {
  if (!ctx) return 0;
  const letters = [...text].filter((c) => /[0-9a-z가-힣]/i.test(c));
  const beat = 0.13 / tone.rate;
  const throat = new OscillatorNode(ctx, { type: 'sawtooth', frequency: tone.hz });
  const level = new GainNode(ctx, { gain: 0.0001 });
  const bands = [5, 9].map((Q) => new BiquadFilterNode(ctx, { type: 'bandpass', Q }));
  bands.forEach((band) => throat.connect(band).connect(level));
  const wood = shut && new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 620, Q: 0.8 });
  (wood ? level.connect(wood) : level).connect(ctx.destination);
  letters.forEach((letter, n) => {
    const t = at + n * beat;
    const code = letter.charCodeAt(0) - 0xac00;
    const mouth = MOUTH[code >= 0 ? Math.floor((code % 588) / 28) : letter.charCodeAt(0) % MOUTH.length];
    bands.forEach((band, k) => band.frequency.setTargetAtTime(mouth[k] * tone.size, t, 0.014));
    const tune = 1 + 0.07 * Math.sin(n * 1.9) - (0.2 * n) / letters.length; // 말끝을 내린다
    throat.frequency.setTargetAtTime(tone.hz * tune, t, 0.02);
    const wind = !shut && WIND[Math.floor(code / 588)];
    if (wind) hiss(ctx, t, { hz: wind, gain: 0.07, ring: 0.05, q: 1.6 });
    level.gain.setTargetAtTime(0.85, t + (wind ? 0.035 : 0.01), 0.01);
    level.gain.setTargetAtTime(0.06, t + beat * 0.76, 0.013);
  });
  const end = at + letters.length * beat;
  level.gain.setTargetAtTime(0.0001, end, 0.02);
  throat.start(at);
  throat.stop(end + 0.2);
  return end - at;
}
