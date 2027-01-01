// 문 앞에서 벌어지는 일: 두드림, 말풍선, 신발 털개. 골목, 하루, 놀이가 같이 쓴다
import { buzz, knock } from './sound.mjs';
import { $, $$, calm } from './ui.mjs';
import { wake } from './voice.mjs';

export const wait = (ms) => new Promise((done) => setTimeout(done, calm ? 0 : ms)); // 움직임을 기다린다
export const read = (ms) => new Promise((done) => setTimeout(done, ms)); // 읽을 틈을 준다

export function shake(unit) {
  if (calm) return;
  const steps = ['none', 'translateX(-2px) rotate(-.5deg)', 'translateX(2px) rotate(.5deg)', 'none'];
  unit.animate(
    steps.map((transform) => ({ transform })),
    { duration: 140, iterations: 2 },
  );
}

/** 똑똑 두드리고, 안에서 나올 때까지 기다린다. cover 는 그 문이 화면을 채웠을 때의 칸 */
export async function rap(unit, cover) {
  wake();
  knock(Number(unit.dataset.kind));
  buzz([25, 100, 25]);
  shake(cover ? $('.door', cover) : unit);
  unit.classList.add('knocked');
  await wait(480);
  unit.classList.remove('knocked');
}

/** 문 안에서 나온 말풍선. 장면에 하나만 떠 있다. 닫힌 문 너머의 말(shut)은 점선으로 두른다 */
export function talk(scene, unit, small, big, tail = '', shut = false) {
  $('.talk', scene)?.remove();
  $$('.unit', scene).forEach((u) => u.classList.toggle('talking', u === unit));
  const box = document.createElement('span');
  box.className = shut ? 'talk shut' : 'talk';
  box.ariaHidden = 'true'; // 같은 말을 장면 아래 글로도 적는다
  for (const [tag, text] of [
    ['small', small],
    ['b', big],
  ])
    if (text) box.append(Object.assign(document.createElement(tag), { textContent: text }));
  if (tail) box.lastChild.append(document.createElement('wbr'), tail);
  box.style.setProperty('--w', Math.max(...big.split(' ').map((word) => [...word].length))); // 가장 긴 낱말의 글자 수
  unit.append(box);
  clearTimeout(talk.timer);
  talk.timer = setTimeout(() => box.classList.add('gone'), 2600);
}

/** 신발 털개에 주인 이름을 적는다. color 를 주면 그 색으로 깐다 */
export function lay(unit, who, color) {
  const mat = $('.mat', unit);
  if (!mat) return;
  mat.textContent = who;
  mat.style.setProperty('--w', [...who].length);
  if (color) mat.style.setProperty('--mat', color);
  else mat.style.removeProperty('--mat');
  unit.setAttribute('aria-label', `${unit.dataset.name}, ${who}`);
  unit.classList.add('named');
}
