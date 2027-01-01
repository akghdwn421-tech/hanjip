// /check/ : 붙여 넣은 답이나 적은 이름을 세어 본다
import { escape as esc, find, group, index, josa, key } from './core.mjs';
import { cast, knob } from './doors.mjs';
import { mine } from './keep.mjs';
import { broken, slow } from './notice.mjs';
import { read } from './read.mjs';
import { show } from './result.mjs';
import { mount } from './scene.mjs';
import { $, glide, load, online } from './ui.mjs';

const MOST = 12;

export async function check() {
  const status = $('#status');
  const area = $('#answer');
  const input = $('#name');
  let table; // 회사 표와 옛 이름. 처음 쓸 때 한 번 받는다
  let names = [];
  let maybe = [];

  async function ready() {
    if (table) return table;
    status.textContent = '회사 표를 불러오는 중입니다';
    const data = await load('/d/names.json', () => {
      status.textContent = slow('회사 표');
    });
    const others = new Map(data.others.map(([n, often]) => [key(n), { n, often }]));
    table = { ...data, idx: index(data.owners), others, old: new Map(data.gone.map((g) => [key(g.n), g])) };
    status.textContent = '';
    return table;
  }

  /** 받지 못했을 때: 이유와 다시 하기 단추 */
  function failed(again) {
    status.innerHTML = `${broken('회사 표', online())} <button class="link" id="retry">다시 불러오기</button>`;
    $('#retry').onclick = again;
  }
  const guard = (work) =>
    async function run(...args) {
      try {
        await ready();
      } catch {
        return failed(() => run(...args));
      }
      work(...args);
    };

  function draw() {
    const chip = (n) => {
      const old = table.old.get(key(n));
      return `<li><button class="chip on${old ? ' old' : ''}" data-out="${esc(n)}" aria-label="${esc(n)} 빼기">${esc(n)}${old ? (old.closed ? ' (없어진 곳)' : ' (옛 이름)') : ''} ×</button></li>`;
    };
    $('#picked').innerHTML = names.map(chip).join('');
    $('#maybe').innerHTML = maybe
      .filter((n) => !names.some((x) => key(x) === key(n)))
      .map((n) => `<li><button class="chip" data-in="${esc(n)}">${esc(n)} 넣기</button></li>`)
      .join('');
    $('#go').disabled = names.length < 2;
    $('#need').textContent =
      names.length > 1
        ? `${names.length}곳`
        : names.length
          ? '한 곳 더 넣으면 셀 수 있습니다'
          : '두 곳부터 셀 수 있습니다';
    $('#list').hidden = false;
  }
  function add(name) {
    const n = name.trim();
    if (n && names.length < MOST && !names.some((x) => key(x) === key(n))) names.push(n);
    draw();
  }

  /** 글에서 이름을 찾아 칩으로 늘어놓는다 */
  const take = guard((text) => {
    const found = read(text, table.idx, { gone: table.gone, others: table.others, limit: MOST });
    names = found.names;
    maybe = found.maybe;
    draw();
    if (names.length) {
      const old = found.old.map((n) => table.old.get(key(n)));
      status.textContent = [`이름 ${names.length}개를 찾았습니다.`, ...old.map((g) => `${g.title}.`)].join(' ');
    } else {
      status.textContent = text.trim()
        ? '아는 이름을 찾지 못했습니다. 이름만 쉼표로 적어 주시거나 아래 칸에 하나씩 넣어 주세요.'
        : '먼저 글을 붙여 넣어 주세요.';
    }
    $('#list').scrollIntoView({ block: 'nearest', behavior: glide });
  });

  /** 이름 칸: 치는 대로 비슷한 이름을 내민다 */
  const suggest = guard((typed) => {
    const q = key(typed);
    const hit = q
      ? table.owners.flatMap((o) => o.members).filter((m) => [m.n, ...(m.a || [])].some((a) => key(a).includes(q)))
      : [];
    const more = q ? [...table.others.values()].filter((o) => o.often && key(o.n).includes(q)) : [];
    $('#like').innerHTML = [...hit, ...more]
      .slice(0, 8)
      .map(({ n }) => `<li><button class="chip" data-in="${esc(n)}">${esc(n)}</button></li>`)
      .join('');
  });

  const open = guard(() => {
    mine.set(names);
    const old = names.map((n) => [n, table.old.get(key(n))]).filter(([, g]) => g);
    const shut = Object.fromEntries(old.filter(([, g]) => g.closed));
    const renamed = Object.fromEntries(old.filter(([, g]) => !g.closed));
    const houses = cast(group(names, table.owners, table.idx));
    const doors = names.map((n, i) => knob(n, 'm' + i, houses.get(n), shut[n]));
    const stage = $('#stage');
    stage.innerHTML = `<div class="scene" style="--m:${names.length}"><div class="street">${doors.join('')}</div><div class="homes" hidden></div></div>`;
    stage.hidden = false;
    $('#head').innerHTML = '';
    $('#result').hidden = true;
    history.replaceState(null, '', '?n=' + encodeURIComponent(names.join(',')));
    const links = Object.fromEntries(
      names.filter((n) => find(n, table.idx)).map((n) => [n, `/b/${table.slug[find(n, table.idx).n]}/`]),
    );
    const records = Object.fromEntries(
      names.filter((n) => table.record[find(n, table.idx)?.n]).map((n) => [n, table.record[find(n, table.idx).n]]),
    );
    const scene = mount($('.scene', stage), {
      owners: table.owners,
      shut,
      links,
      onResult(r) {
        show(r, { label: '비교하던', links, renamed, records });
        const unknown = names.filter((n) => !find(n, table.idx) && !shut[n]);
        if (unknown.length) $('#result').insertAdjacentHTML('beforeend', unsure(unknown));
      },
    });
    stage.scrollIntoView({ block: 'center', behavior: glide });
    setTimeout(scene.open, 700);
  });
  const unsure = (list) =>
    `<section><h2>회사를 확인하지 못한 이름</h2><p class="lead">${esc(josa(list.join(', '), '은', '는'))} 이 표에 없어 단독주택으로 세웠습니다. 누리집 맨 아래에 적힌 상호를 <a href="https://dart.fss.or.kr/" target="_blank" rel="noopener">전자공시</a>에서 찾으면 지배회사가 나옵니다.</p></section>`;

  $('#paste').addEventListener('submit', (event) => {
    event.preventDefault();
    take(area.value);
  });
  $('#sample').addEventListener('click', () => {
    area.value = $('#sample').dataset.text;
    $('#from').hidden = false;
    take(area.value);
  });
  area.addEventListener('input', () => ($('#from').hidden = true));
  input.addEventListener('input', () => suggest(input.value));
  $('#add').addEventListener('submit', (event) => {
    event.preventDefault();
    const typed = input.value;
    input.value = '';
    guard(() => typed.split(/[,\n]/).forEach(add))();
    $('#like').innerHTML = '';
    input.focus();
  });
  $('#check').addEventListener('click', (event) => {
    const { in: into, out } = event.target.closest('[data-in],[data-out]')?.dataset || {};
    if (into) {
      add(into);
      input.value = '';
      $('#like').innerHTML = '';
    }
    if (out) {
      names = names.filter((n) => n !== out);
      draw();
    }
  });
  $('#go').addEventListener('click', open);

  // 첫 화면에서 붙여 넣은 글, 주소에 적힌 이름, 지난번 목록 차례로 본다
  const brought = sessionStorage.getItem('answer');
  sessionStorage.removeItem('answer');
  const listed = new URLSearchParams(location.search).get('n');
  if (brought) {
    area.value = brought;
    take(brought);
  } else {
    const start = listed ? listed.split(',') : mine.get();
    if (start.length) guard(() => start.slice(0, MOST).forEach(add))();
  }
}
