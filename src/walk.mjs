// 또 만나면 끝: 시간마다 문 하나를 두드리고, 한 번 만난 주인을 또 만나면 하루가 끝난다.
// 화면을 모르는 셈만 둔다. 쪽을 만들 때와 브라우저, 시험이 같은 파일을 쓴다
import { josa } from './core.mjs';
import { clockText } from './day.mjs';
import { hash } from './doors.mjs';

/** 길 번호로 시간마다 질문을 하나씩 고른다. 번호가 같으면 누구에게나 같은 길이다 */
export const path = (hours, seed) =>
  hours.map(({ t, do: act, q }, i) => ({ t, act, ask: q[(hash(`${seed}/${i}`) >>> 9) % q.length] }));

/** 하루. homes 는 이름 -> 회사 번호 */
export function stroll(steps, homes) {
  const met = []; // 두드린 차례대로 { t, act, ask, name, home }
  let at = 0;
  return {
    met,
    now: () => steps[at],
    /** 문을 두드리지 않고 다음 시간으로 간다 */
    rest: () => at++,
    /** 문에 귀를 대 본다. 전에 만난 주인이면 그때 두드린 문을 돌려주고, 시간은 가지 않는다 */
    hear: (name) => met.find((m) => m.home === homes[name]),
    /** 문을 두드린다. 전에 만난 주인이면 그 문을 돌려준다 */
    knock(name) {
      const again = this.hear(name);
      met.push({ ...steps[at++], name, home: homes[name] });
      return again;
    },
  };
}

/** 이 질문의 답에서 그 AI 가 문 여섯 가운데 가장 먼저 적은 이름. 하나도 적지 않았으면 없다 */
export const favorite = (ask, ai) => ask.names[ask.first[ai]];

/**
 * AI 하나가 걷는 하루: 시간마다 자기가 가장 먼저 적은 문을 두드린다. 적은 이름이 없는 시간은 쉰다.
 * end 는 끝난 시간의 번호다. 밤까지 갔으면 시간의 수와 같다
 */
export function follow(steps, homes, ai) {
  const day = stroll(steps, homes);
  for (let end = 0; end < steps.length; end++) {
    const name = favorite(steps[end].ask, ai);
    const again = name ? day.knock(name) : void day.rest();
    if (again) return { ai, met: day.met, again, end };
  }
  return { ai, met: day.met, end: steps.length };
}

/** 같은 길을 걷는 AI 모두. 멀리 간 차례로 세우려면 ranked 를 쓴다 */
export const race = (steps, homes) => steps[0].ask.first.map((_, ai) => follow(steps, homes, ai));
export const ranked = (runners) => [...runners].sort((a, b) => b.end - a.end || a.ai - b.ai);

/** 걸은 하루를 문 번호로 적는다. 시간마다 한 글자라 주소에 실어 보낸다 */
export const trace = ({ met }) => met.map(({ ask, name }) => ask.names.indexOf(name)).join('');

/**
 * 친구가 걸은 하루(trace 로 적은 것)를 같은 길에 얹는다. 친구는 AI 들 뒤에 붙은 한 사람이 된다.
 * 그 길에 없는 문이거나 끝나기 전에 그친 기록이면 null
 */
export function together(steps, homes, doors) {
  const joined = steps.map((s, i) => ({ ...s, ask: { ...s.ask, first: [...s.ask.first, doors[i]] } }));
  const { met, again } = follow(joined, homes, steps[0].ask.first.length);
  const full = again ? met.length : steps.length;
  return met.length === full && doors.length === full ? joined : null;
}

/** 오늘 앞의 엿새, 먼저 지나간 날부터. 날마다 AI 여섯이 어디까지 갔는지 */
export const week = (hours, homes, today) =>
  [6, 5, 4, 3, 2, 1].map((ago) => {
    const date = new Date(Date.parse(today) - ago * 864e5).toISOString().slice(0, 10);
    const steps = path(hours, date);
    return { date, steps, runners: race(steps, homes) };
  });

/**
 * 하루를 runs 번 보내 본다. choose 는 질문에서 두드릴 이름을 고르고, 없으면 아무 문이나 두드린다.
 * ends 는 시간마다 거기서 끝난 횟수(마지막 칸은 밤까지 간 횟수), whom 은 또 만난 주인마다의 횟수다.
 * pairs 는 주인이 같았던 두 문이다: 먼저 두드린 문(first)과 끝난 문(last)의 [시간 번호, 이름], 많이 나온 차례
 * 만들 때마다 같은 수가 나오게 주사위를 정해 둔다
 */
export function odds(walkOf, homes, runs, choose) {
  let dice = 7;
  const random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  const any = ({ names }) => names[Math.floor(random() * names.length)];
  const ends = Array(walkOf(0).length + 1).fill(0);
  const whom = {};
  const pairs = {};
  for (let i = 0; i < runs; i++) {
    const steps = walkOf(i);
    const seen = new Map(); // 회사 -> 처음 두드린 문
    let at = 0;
    for (; at < steps.length; at++) {
      const name = (choose || any)(steps[at].ask);
      if (!name) continue;
      const home = homes[name];
      const first = seen.get(home);
      if (first) {
        whom[home] = (whom[home] || 0) + 1;
        (pairs[`${first}/${at}/${name}`] ||= { home, first, last: [at, name], n: 0 }).n++;
        break;
      }
      seen.set(home, [at, name]);
    }
    ends[at]++;
  }
  return { ends, whom, pairs: Object.values(pairs).sort((a, b) => b.n - a.n) };
}

/** 절반의 하루가 끝나는 시간의 번호. 밤까지 가는 날이 절반이 넘으면 시간의 수와 같다 */
export function middle(ends) {
  const half = ends.reduce((s, n) => s + n, 0) / 2;
  let sum = 0;
  return ends.findIndex((n) => (sum += n) >= half);
}

/**
 * 같은 주인을 두 번 만나지 않고 밤까지 가는 문들. 앞에서부터 많이 적힌 이름을 먼저 고르고,
 * 막히면 앞 시간의 문을 바꿔 자리를 낸다. 그런 길이 없으면 null
 */
export function route(steps, homes) {
  const held = new Map(); // 회사 -> 그 회사 문을 고른 시간
  const picks = [];
  const settle = (i, tried) => {
    for (const name of steps[i].ask.names) {
      const home = homes[name];
      if (tried.has(home)) continue;
      tried.add(home);
      if (held.has(home) && !settle(held.get(home), tried)) continue;
      held.set(home, i);
      picks[i] = name;
      return true;
    }
    return false;
  };
  return steps.every((_, i) => settle(i, new Set())) ? picks : null;
}

/** 문을 연 주인의 말. 아까 온 손님(again)이면 알아보고, 그때 그 문도 제 집이라고 한다 */
export function greet(owner, name, again) {
  if (!again) return { word: '네,', line: `네, ${owner}입니다`, before: '' };
  const word = '또 오셨네요,';
  const before =
    again.name === name
      ? '아까도 이 문으로 오셨습니다'
      : again.name === owner
        ? '아까도 저희 집에 오셨습니다'
        : `아까 ${again.name}도 저희 집입니다`;
  return { word, line: `${word} ${owner}입니다. ${before}`, before };
}

/** 문 너머에서 하는 말. 처음 만나는 주인은 누구냐고 묻는다 */
export const behind = (again) => (again ? '또 오셨어요?' : '누구세요?');

/** 귀를 대 보고 알게 된 것 */
export function overheard(owner, name, again) {
  const said = `${name} 안에서 '${behind(again)}'라고 합니다.`;
  if (!again) return `${said} 처음 만나는 주인입니다.`;
  const then = clockText(again.t);
  if (again.name === name) return `${said} ${then}에 두드린 문입니다.`;
  const same = [name, again.name].includes(owner) ? '같은 집' : `같은 ${owner} 집`;
  return `${said} ${then} ${josa(again.name, '과', '와')} ${same}입니다.`;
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

/** 두 이름이 한 회사라는 말. 한쪽이 곧 회사 이름이면 회사를 다시 적지 않는다 */
export const bond = (names, owner) => (names.includes(owner) ? '같은 회사' : `둘 다 ${owner}`);

/** 친구에게 보낼 첫 줄: 어떤 두 이름이 한 회사였는지 */
export function news({ met, again }, who) {
  if (!again) return `문 ${met.length}개의 주인이 모두 달라 밤까지 갔습니다.`;
  const last = met.at(-1);
  const when = clockText(last.t);
  if (last.name === again.name) return `${josa(last.name, '을', '를')} 두 번 골라 ${when}에 끝났습니다.`;
  return `${josa(again.name, '과', '와')} ${josa(last.name, '이', '가')} ${bond([again.name, last.name], who[last.home])}입니다. ${when}에 끝났습니다.`;
}
