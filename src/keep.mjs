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

/** 지난번에 본 이름과 지금 이름의 차이 */
export const change = (before, now) => ({
  come: now.filter((n) => !before.includes(n)),
  left: before.filter((n) => !now.includes(n)),
});
