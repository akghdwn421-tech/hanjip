// 이 브라우저에만 남기는 것: 내 목록과 지켜보는 골목
const read = (name) => {
  try {
    return JSON.parse(localStorage.getItem(name)) || [];
  } catch {
    return [];
  }
};
const write = (name, value) => {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch {
    /* 저장을 막아 둔 브라우저. 이번 화면에서만 쓴다 */
  }
};

export const mine = {
  get: () => read('mine'),
  set: (names) => write('mine', names.slice(0, 12)),
};

/** 지켜보는 골목: [{ slug, label, week, top }] */
export const watch = {
  all: () => read('watch'),
  has: (slug) => read('watch').some((w) => w.slug === slug),
  toggle(alley) {
    const rest = read('watch').filter((w) => w.slug !== alley.slug);
    const on = rest.length === read('watch').length;
    write('watch', on ? [alley, ...rest].slice(0, 20) : rest);
    return on;
  },
};

/** 오늘의 골목 기록: 마지막 날, 이어 맞힌 날 수, 가장 긴 기록. 같은 날 두 번째부터는 세지 않는다 */
export const runs = {
  add(day, won) {
    const [last] = read('runs');
    if (last?.day === day) return last;
    const before = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
    const streak = won ? (last?.day === before ? last.streak : 0) + 1 : 0;
    const now = { day, streak, best: Math.max(last?.best || 0, streak) };
    write('runs', [now]);
    return now;
  },
};

/** 또 만나면 끝: 하루마다 가장 멀리 간 날 무사히 지난 문의 수 */
export const far = {
  get: (day) => read('far-' + day)[0] || 0,
  add: (day, doors) => write('far-' + day, [Math.max(doors, far.get(day))]),
};

/** 지난번에 본 이름과 지금 이름의 차이 */
export const change = (before, now) => ({
  come: now.filter((n) => !before.includes(n)),
  left: before.filter((n) => !now.includes(n)),
});
