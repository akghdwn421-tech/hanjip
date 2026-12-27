// 두드리는 소리와 문 여는 소리. 파일 없이 그 자리에서 만든다
let audio;
const store = globalThis.localStorage;
export const quiet = () => store?.getItem('sound') === 'off';
export const setQuiet = (off) => store?.setItem('sound', off ? 'off' : 'on');

function ready() {
  if (quiet()) return null;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
    return audio;
  } catch {
    return null; // 소리를 못 내는 브라우저
  }
}

/** 똑똑: 짧은 나무 소리 count 번 */
export function knock(count = 2, pitch = 190) {
  const ctx = ready();
  if (!ctx) return;
  for (let i = 0; i < count; i++) {
    const t = ctx.currentTime + 0.01 + i * 0.13;
    const wave = ctx.createOscillator();
    const gain = ctx.createGain();
    wave.type = 'triangle';
    wave.frequency.setValueAtTime(pitch * 1.5, t);
    wave.frequency.exponentialRampToValueAtTime(pitch * 0.7, t + 0.05);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.34, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    wave.connect(gain).connect(ctx.destination);
    wave.start(t);
    wave.stop(t + 0.13);
  }
}

/** 끼익: 문 여는 소리 */
export function creak() {
  const ctx = ready();
  if (!ctx) return;
  const t = ctx.currentTime;
  const wave = ctx.createOscillator();
  const band = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  wave.type = 'sawtooth';
  wave.frequency.setValueAtTime(70, t);
  wave.frequency.linearRampToValueAtTime(120, t + 0.5);
  band.type = 'bandpass';
  band.frequency.value = 700;
  band.Q.value = 7;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.05, t + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  wave.connect(band).connect(gain).connect(ctx.destination);
  wave.start(t);
  wave.stop(t + 0.6);
}
