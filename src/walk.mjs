// 또 만나면 끝: 시간마다 문 하나를 두드리고, 한 번 만난 주인을 또 만나면 하루가 끝난다.
// 화면을 모르는 셈만 둔다. 쪽을 만들 때와 브라우저, 시험이 같은 파일을 쓴다
import { clockText } from './day.mjs';
import { hash } from './doors.mjs';

/** 길 번호로 시간마다 질문을 하나씩 고른다. 번호가 같으면 누구에게나 같은 길이다 */
export const path = (hours, seed) =>
  hours.map(({ t, do: act, q }, i) => ({ t, act, ask: q[(hash(`${seed}/${i}`) >>> 9) % q.length] }));

/** 하루. homes 는 이름 -> 회사 번호 */
export function stroll(steps, homes) {
  const met = []; // 두드린 차례대로 { t, act, ask, name, home }
  return {
    met,
    now: () => steps[met.length],
    /** 문을 두드린다. 전에 만난 주인이면 그 문을 돌려준다 */
    knock(name) {
      const again = met.find((m) => m.home === homes[name]);
      met.push({ ...steps[met.length], name, home: homes[name] });
      return again;
    },
  };
}

/** AI 가 가장 많이 적은 이름만 두드린 하루 */
export function obey(steps, homes) {
  const day = stroll(steps, homes);
  let again;
  while (!again && day.now()) again = day.knock(day.now().ask.names[0]);
  return { met: day.met, again };
}

/**
 * 하루를 runs 번 보내 본다. choose 가 없으면 아무 문이나 두드린다.
 * ends 는 문마다 거기서 끝난 횟수(마지막 칸은 밤까지 간 횟수), whom 은 또 만난 주인마다의 횟수다.
 * 만들 때마다 같은 수가 나오게 주사위를 정해 둔다
 */
export function odds(walkOf, homes, runs, choose) {
  let dice = 7;
  const random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  const ends = Array(walkOf(0).length + 1).fill(0);
  const whom = {};
  for (let i = 0; i < runs; i++) {
    const steps = walkOf(i);
    const seen = new Set();
    let at = 0;
    for (; at < steps.length; at++) {
      const { names } = steps[at].ask;
      const home = homes[choose ? choose(names) : names[Math.floor(random() * names.length)]];
      if (seen.has(home)) {
        whom[home] = (whom[home] || 0) + 1;
        break;
      }
      seen.add(home);
    }
    ends[at]++;
  }
  return { ends, whom };
}

/** 어떻게 끝났는지: 첫 줄과 까닭. who 는 회사 번호 -> 회사 이름 */
export function ending({ met, again }, who) {
  const last = met.at(-1);
  const when = clockText(last.t);
  if (!again) return { title: `${when}까지 왔습니다`, text: `문 ${met.length}개의 주인이 모두 달랐습니다.` };
  const title = `${when}에 끝났습니다`;
  const before = clockText(again.t);
  if (last.name === again.name) return { title, text: `${before}에 만난 ${last.name} 문을 또 두드렸습니다.` };
  return {
    title,
    text: `${last.name} 주인은 ${who[last.home]}입니다. ${before} ${again.name} 문에서 이미 만났습니다.`,
  };
}
