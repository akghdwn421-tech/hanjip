// 폰이 문이 된다: 두드린 문이 화면을 채우며 열리고, 엿들을 문은 폰을 귀에 대면 안에서 하는 말이 들린다
import { read } from './porch.mjs';
import { Pose } from './pose.mjs';
import { buzz } from './sound.mjs';
import { $, calm } from './ui.mjs';

const PATIENT = 3400; // 폰을 들지 않으면 이만큼 기다렸다가 그냥 들려준다
let patience = PATIENT;

/** 장면의 그 문이 있는 자리에서 다가오고, 그 자리로 물러난다 */
function aim(cover, unit) {
  const { left, top, width, height } = unit.getBoundingClientRect();
  cover.style.transformOrigin = `${left + width / 2}px ${top + height / 2}px`;
}

/** 고른 문이 다가와 화면을 채운다. 뺨이나 손가락이 닿아도 뒤에 눌리는 것이 없다 */
export function fill(unit) {
  const cover = document.createElement('div');
  cover.className = 'phonedoor';
  cover.ariaHidden = 'true'; // 같은 말을 장면 아래 글로도 적는다
  cover.append($('.door', unit).cloneNode(true), document.createElement('p'));
  aim(cover, unit);
  cover.style.background = getComputedStyle(unit.closest('.scene')).background;
  document.body.append(cover);
  return cover;
}

/** 문에서 물러난다 */
export function leave(cover, unit) {
  aim(cover, unit);
  cover.classList.add('gone');
  setTimeout(() => cover.remove(), calm ? 0 : 300);
}

/** 화면을 채운 문에 글을 적는다. big 은 크게, small 과 more 는 그 위와 아래에 작게 */
export function write(cover, how, big, small = '', more = '') {
  const line = $('p', cover);
  line.className = how;
  line.replaceChildren(
    ...[
      ['small', small],
      ['b', big],
      ['small', more],
    ]
      .filter(([, text]) => text)
      .map(([tag, textContent]) => Object.assign(document.createElement(tag), { textContent })),
  );
}

/** 폰을 귀에 대면 speak 로 안에서 하는 말을 들려주고, 다시 화면을 보면 그 말을 글로 보인 뒤 물러난다 */
export async function listenAt(unit, words, speak) {
  const cover = fill(unit);
  write(cover, 'ask', '폰을 귀에 대 보세요');
  const pose = new Pose();
  let moved = () => {};
  const feel = ({ accelerationIncludingGravity: a, timeStamp }) => {
    if (a?.z == null) return;
    pose.add(timeStamp, a.x, a.y, a.z);
    moved();
  };
  /** 폰을 귀에 댈 때까지(true), 또는 뗄 때까지(false) 기다린다. 그렇게 되면 'done', 눌렀으면 'press', 오래 걸리면 'late' */
  const until = (up, ms) =>
    new Promise((done) => {
      const end = (how) => {
        clearTimeout(timer);
        cover.onclick = null;
        done(how);
      };
      const timer = setTimeout(end, ms, 'late');
      if (up) cover.onclick = () => end('press'); // 들지 않고 바로 듣고 싶으면 누른다
      moved = () => pose.up === up && end('done');
    });
  addEventListener('devicemotion', feel);
  const how = await until(true, patience);
  if (how !== 'press') patience = how === 'late' ? 1500 : PATIENT; // 들지 않는 분은 다음부터 오래 세워 두지 않는다
  write(cover, 'ask', '쉿');
  speak();
  buzz([30, 70, 30]);
  await read(1100);
  if (how === 'done') await until(false, 5000);
  removeEventListener('devicemotion', feel);
  write(cover, 'shut', words);
  await read(1100);
  leave(cover, unit);
}
