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

/** 하루 앞. 2027-01-01 -> 2026-12-31 */
const before = (day) => new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);

/** 오늘의 골목 기록: 마지막 날, 이어 맞힌 날 수, 가장 긴 기록. 같은 날 두 번째부터는 세지 않는다 */
export const runs = {
  add(day, won) {
    const [last] = read('runs');
    if (last?.day === day) return last;
    const streak = won ? (last?.day === before(day) ? last.streak : 0) + 1 : 0;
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

/**
 * 날마다 걸은 길: [{ day, end: { work: 8 }, live }]. end 는 하루(work, trip, kid)마다 무사히 지난 문의 수이고,
 * live 는 그 길이 열린 날에 걸었다는 뜻이다. 지난 길을 나중에 걸으면 불은 켜지지만 이어 걸은 날로 세지 않는다
 */
export const walked = {
  get: (day, id) => read('walked').find((w) => w.day === day)?.end[id],
  add(day, id, doors, live) {
    const list = read('walked');
    const old = list.find((w) => w.day === day);
    const end = { ...old?.end, [id]: Math.max(doors, old?.end[id] || 0) };
    const now = { day, end, live: live || !!old?.live };
    write('walked', [now, ...list.filter((w) => w !== old)].slice(0, 90));
  },
  /** 이어 걸은 날의 수. 오늘 아직 걷지 않았으면 어제까지 센다 */
  streak(today) {
    const days = new Set(read('walked').flatMap((w) => (w.live ? [w.day] : [])));
    let n = 0;
    for (let day = days.has(today) ? today : before(today); days.has(day); day = before(day)) n++;
    return n;
  },
};

/** 불을 켠 집: [{ home, names, day }]. names 는 그 집인 줄 알게 해 준 문들이고, 방금 만난 집이 앞에 온다 */
export const lit = {
  all: () => read('lit'),
  /** 처음 만난 집이면 true */
  add(home, name, day) {
    const list = read('lit');
    const old = list.find((x) => x.home === home);
    const names = [...new Set([...(old?.names || []), name])];
    write('lit', [{ home, names, day: old?.day || day }, ...list.filter((x) => x !== old)]);
    return !old;
  },
};

/** 지난번에 본 이름과 지금 이름의 차이 */
export const change = (before, now) => ({
  come: now.filter((n) => !before.includes(n)),
  left: before.filter((n) => !now.includes(n)),
});
