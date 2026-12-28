// 쪽마다 필요한 동작만 켠다
import { told } from './bits.mjs';
import { check } from './check.mjs';
import { escape as esc } from './core.mjs';
import { change, mine, watch } from './keep.mjs';
import { show } from './result.mjs';
import { mount } from './scene.mjs';
import { quiet, setQuiet } from './sound.mjs';
import { playWalk } from './stroll.mjs';
import { canFeel, listen } from './tap.mjs';
import { bringToday, keepScore } from './today.mjs';
import { $, $$, copy, glide, load, share, toast } from './ui.mjs';
import { hush, wake } from './voice.mjs';

const page = JSON.parse($('#d')?.textContent || '{}');
// 예전에 친구가 보낸 길은 /walk/ 주소로 되어 있다. 지금은 첫 화면에서 걷는다
if (location.pathname === '/walk/' && location.search.includes('r=')) location.replace('/' + location.search);
/** 장면 아래 글. 글 자리가 없는 쪽에서는 잠깐 띄운다 */
const say = (text) => ($('#told') ? ($('#told').textContent = text) : toast(text));

/** 골목: 문을 두드리면 주인이 대답하고, 다 열면 같은 회사끼리 모인다 */
function playAlley(stage) {
  let near = false;
  const scene = mount(stage, {
    ...page,
    onKnock() {
      if (!near) stage.scrollIntoView({ block: 'nearest', behavior: glide }); // 아래 단추에 가린 문까지 보이게
      near = true;
    },
    onStep: (step) => say(told(step)),
    onResult(r) {
      $('.act').hidden = $('.told').hidden = true;
      show(r, page);
      $('#after').hidden = false;
    },
  });
  knockButton($('#knock'), scene);
  $('#open').addEventListener('click', () => {
    wake();
    scene.open();
  });
}

/** 두드리는 단추. 움직임을 아는 휴대폰에서는 뒷면을 두드려 여는 단추가 된다 */
function knockButton(button, scene) {
  let ask = canFeel();
  if (ask) button.textContent = '폰 두드려 열기';
  button.addEventListener('click', async () => {
    wake();
    if (!ask) return scene.next();
    ask = false;
    const state = await listen((hits) => (hits > 1 ? scene.next() : scene.half()));
    if (state === 'on') {
      button.textContent = '폰 뒷면을 똑똑';
      button.classList.add('ear');
      say('듣고 있습니다. 휴대폰 뒷면을 손가락으로 똑똑 두드려 보세요.');
      return;
    }
    button.textContent = '문 두드리기';
    scene.next();
    if (state === 'denied') toast('움직임 사용을 허락하지 않아 단추로 두드립니다');
  });
}

/** 오늘의 골목: 대답을 듣기 전에 한집을 골라 본다 */
async function playToday() {
  const now = await bringToday(page);
  const scene = mount($('.scene[data-play]'), {
    ...now,
    guess: true,
    onStep: ({ picked }) =>
      say(picked.length ? `${picked.length}곳을 골랐습니다.` : '같은 회사 같은 문을 눌러 고른 뒤, 문을 열어 보세요.'),
    onResult(r) {
      show(r, now);
      keepScore(now, r.judged);
      $('#after').hidden = false;
    },
  });
  $('#open').addEventListener('click', () => {
    wake();
    $('.act').hidden = $('.told').hidden = true;
    scene.open();
  });
}

/** 하루: 시간마다 문 하나. 단추를 누르면 아침부터 밤까지 차례로 두드리며 내려간다 */
function playDay(stage) {
  const go = $('#open');
  const scene = mount(stage, {
    ...page,
    hours: true,
    onStep: ({ heard }) => ($('#tally').innerHTML = `문 <b>${heard.length}</b> 집 <b>1</b>`),
    onResult() {
      $('.act').hidden = true;
      $('#after').hidden = false;
      $('#after').scrollIntoView({ behavior: glide });
    },
  });
  knockButton($('#knock'), scene);
  go.addEventListener('click', async () => {
    wake();
    if (scene.riding()) return scene.stop();
    go.textContent = '멈추기';
    await scene.ride();
    go.textContent = '이어서 보내기';
  });
}

/** 지켜보기 단추 */
function watchButton(button) {
  const draw = (on) => {
    button.textContent = on ? '지켜보는 중' : '이 골목 지켜보기';
    button.setAttribute('aria-pressed', on);
  };
  draw(watch.has(page.slug));
  button.addEventListener('click', () => {
    const on = watch.toggle({ slug: page.slug, label: page.label, week: page.week, top: page.top });
    draw(on);
    toast(on ? '다시 오시면 달라진 이름을 보여 드립니다' : '그만 지켜봅니다');
  });
}

/** 첫 화면: 지난번 목록과, 지켜보던 골목에서 달라진 이름 */
async function memory(box) {
  const names = mine.get();
  if (names.length) {
    $('#my-list').hidden = false;
    $('#my-list .keep').innerHTML = names.map((n) => `<li>${esc(n)}</li>`).join('');
    $('#my-list a').href = '/check/?n=' + encodeURIComponent(names.join(','));
  }
  const saved = watch.all();
  box.hidden = !names.length && !saved.length;
  if (!saved.length) return;
  const list = $('#my-watch');
  list.hidden = false;
  const line = (w, text) => `<li><b><a href="/q/${esc(w.slug)}/">${esc(w.label)}</a></b><span>${text}</span></li>`;
  const draw = async () => {
    list.innerHTML = saved.map((w) => line(w, '불러오는 중입니다')).join('');
    try {
      const now = await load('/d/now.json');
      list.innerHTML = saved
        .map((w) => {
          const top = now.top[w.slug];
          if (!top) return line(w, '이번 측정에서 빠진 질문입니다');
          if (now.week === w.week) return line(w, '새로 측정한 주가 아직 없습니다');
          const { come, left } = change(w.top, top);
          const parts = [
            come.length && `새로 들어온 이름 ${esc(come.join(', '))}`,
            left.length && `빠진 이름 ${esc(left.join(', '))}`,
          ];
          return line(w, parts.filter(Boolean).join(' / ') || '지난번과 이름이 같습니다');
        })
        .join('');
    } catch {
      list.innerHTML =
        saved.map((w) => line(w, '불러오지 못했습니다')).join('') +
        '<li><button class="link" id="again">다시 불러오기</button></li>';
      $('#again').onclick = draw;
    }
  };
  await draw();
}

/** 골목 전부: 낱말로 거르기 */
function filterSigns(input) {
  const groups = $$('.area');
  input.addEventListener('input', () => {
    const q = input.value.replace(/\s/g, '').toLowerCase();
    let shown = 0;
    for (const area of groups) {
      const items = $$('.signs li', area);
      items.forEach((li) => (li.hidden = !li.textContent.replace(/\s/g, '').toLowerCase().includes(q)));
      const left = items.filter((li) => !li.hidden).length;
      area.hidden = !left;
      shown += left;
    }
    $('#none').hidden = shown > 0;
  });
}

const stage = $('.scene[data-play]');
if ($('#topic')) playToday();
else if (stage) playAlley(stage);
if ($('.hours')) playDay($('.hours'));
if ($('.walk')) playWalk($('.walk'), page);
if ($('#watch')) watchButton($('#watch'));
if ($('#check')) check();
if ($('#memory')) memory($('#memory'));
if ($('#filter')) filterSigns($('#filter'));
$('#bring')?.addEventListener('click', () => {
  sessionStorage.setItem('answer', $('#answer').value); // 글은 주소에 싣지 않는다
  location.href = '/check/';
});
$$('[data-copy]').forEach((b) => b.addEventListener('click', () => copy($(b.dataset.copy).textContent)));
$$('[data-share]').forEach((b) => b.addEventListener('click', () => share(b.dataset.share)));

const sounds = $$('[data-sound]');
const drawSound = () => sounds.forEach((b) => (b.textContent = quiet() ? '소리 켜기' : '소리 끄기'));
drawSound();
sounds.forEach((b) =>
  b.addEventListener('click', () => {
    setQuiet(!quiet());
    hush();
    drawSound();
  }),
);
