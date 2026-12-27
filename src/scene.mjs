// 골목 장면: 문을 두드리고, 열고, 같은 회사끼리 한 지붕 아래로 모은다
import { group, index, josa, judge, pack, refill } from './core.mjs';
import { vacant } from './bits.mjs';
import { house } from './houses.mjs';
import { creak, knock } from './sound.mjs';
import { $, $$ } from './ui.mjs';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((done) => setTimeout(done, calm ? 0 : ms));

/** 자리를 바꾼 뒤, 문이 옛 자리에서 새 자리로 걸어가게 한다 */
function walk(elements, change) {
  const before = elements.map((e) => e.getBoundingClientRect());
  change();
  if (calm) return;
  elements.forEach((e, i) => {
    const after = e.getBoundingClientRect();
    const x = before[i].left - after.left;
    const y = before[i].top - after.top;
    const scale = before[i].width / after.width;
    if (Math.abs(x) + Math.abs(y) < 1 && Math.abs(scale - 1) < 0.01) return;
    const start = { transform: `translate(${x}px,${y}px) scale(${scale})`, transformOrigin: '0 0', zIndex: 5 };
    e.animate([start, { transform: 'none', transformOrigin: '0 0', zIndex: 5 }], {
      duration: 950,
      easing: 'cubic-bezier(.45,.05,.2,1)',
      delay: i * 35,
      fill: 'backwards',
    });
  });
}

/** 두드린 문이 맞았는지 한 문장으로 */
export function verdict(j, houses) {
  const others = houses.filter((h) => h.names.length > 1 && h !== j.house).map((h) => h.names.join(', '));
  const more = others.length ? ` 한집이 더 있었습니다: ${others.join(' / ')}.` : '';
  switch (j.kind) {
    case 'perfect':
      return '두드린 문이 전부 맞았습니다.';
    case 'pair':
      return `맞습니다. ${josa(j.house.names.join(', '), '은', '는')} 한집입니다.${more}`;
    case 'part':
      return `맞습니다. 그런데 그 집 문이 더 있습니다: ${j.miss.join(', ')}.${more}`;
    case 'mixed':
      return `${josa(j.house.names.join(', '), '은', '는')} 한집이 맞고, ${josa(j.stray.join(', ') || '나머지', '은', '는')} 다른 집입니다.`;
    case 'miss':
      return '두드린 문은 서로 다른 집이었습니다.';
    case 'all-different':
      return '모두 다른 회사입니다. 이대로 비교하셔도 됩니다.';
    default:
      return '';
  }
}

/**
 * 장면에 동작을 붙인다.
 * shut: 없어진 이름 -> { paper, title, ask }, links: 열린 문을 누르면 갈 주소
 */
export function mount(scene, { owners, more = [], shut = {}, links = {}, onResult }) {
  const units = $$('.unit', scene);
  const names = units.map((u) => u.dataset.name);
  const idx = index(owners);
  const houses = group(names, owners, idx);
  const picked = new Set();
  let done = false;

  function tap(unit) {
    const name = unit.dataset.name;
    if (done) {
      if (links[name]) location.href = links[name];
      return;
    }
    const on = !picked.has(name);
    if (on) picked.add(name);
    else picked.delete(name);
    unit.classList.toggle('knocked', on);
    unit.setAttribute('aria-pressed', on);
    if (on) {
      knock(2, 150 + ((name.length * 23) % 90));
      const shake = ['none', 'translateX(-2px) rotate(-.5deg)', 'translateX(2px) rotate(.5deg)', 'none'];
      if (!calm)
        unit.animate(
          shake.map((transform) => ({ transform })),
          { duration: 120, iterations: 2 },
        );
    }
    scene.dispatchEvent(new CustomEvent('pick', { detail: [...picked] }));
  }
  units.forEach((unit) => unit.addEventListener('click', () => tap(unit)));

  /** 같은 회사 문을 한 지붕 아래로 옮긴다 */
  async function gather() {
    const street = $('.street', scene);
    const homes = $('.homes', scene);
    const row = pack(houses, matchMedia('(min-width:700px)').matches ? 6 : 3);
    homes.innerHTML = row
      .map((h, i) =>
        house({
          id: h.id,
          name: h.owner?.name,
          n: h.names.length,
          no: i,
          href: h.owner ? `/h/${h.owner.id}/` : '',
          empty: vacant(h, shut),
        }),
      )
      .join('');
    const rooms = $$('.house .body', homes);
    walk(units, () => {
      row.forEach((h, i) => h.names.forEach((n) => rooms[i].append(units[names.indexOf(n)])));
      street.hidden = true;
      homes.hidden = false;
      scene.classList.add('gathered');
    });
    $$('.house', homes).forEach((h, i) => h.style.setProperty('--d', `${(calm ? 0 : 700) + i * 130}ms`));
    units.forEach((u) => u.classList.remove('knocked'));
    await wait(900 + houses.length * 130);
  }

  async function open() {
    if (done) return;
    done = true;
    knock(1, 120);
    creak();
    for (const unit of units) {
      unit.classList.add(shut[unit.dataset.name] ? 'shut' : 'open'); // 없어진 집은 열리지 않고 종이가 붙는다
      unit.removeAttribute('aria-pressed');
      await wait(110);
    }
    await wait(1100);
    await gather();
    const j = judge([...picked], houses);
    onResult?.({
      names,
      houses,
      shut,
      text: verdict(j, houses),
      refill: refill(names, more, owners, { n: names.length, idx, shut: Object.keys(shut) }),
    });
  }
  return { open, houses, names };
}
