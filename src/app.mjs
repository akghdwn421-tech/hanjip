// 쪽마다 필요한 동작만 켠다
import { check } from './check.mjs';
import { escape as esc } from './core.mjs';
import { change, mine, watch } from './keep.mjs';
import { show } from './result.mjs';
import { mount } from './scene.mjs';
import { quiet, setQuiet } from './sound.mjs';
import { $, $$, copy, load, share, toast } from './ui.mjs';

const page = JSON.parse($('#d')?.textContent || '{}');

/** 골목: 두드리고 열기 */
function playAlley(stage) {
  const scene = mount(stage, {
    ...page,
    onResult(r) {
      show(r, page);
      $('#after').hidden = false;
    },
  });
  stage.addEventListener('pick', (event) => {
    $('#hint').textContent = event.detail.length ? `${event.detail.length}곳 두드림` : '';
  });
  $('#open').addEventListener('click', () => {
    $('#open').closest('.act').hidden = true;
    scene.open();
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
if (stage) playAlley(stage);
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

const sound = $('#sound');
if (sound) {
  const draw = () => (sound.textContent = quiet() ? '소리 켜기' : '소리 끄기');
  draw();
  sound.addEventListener('click', () => {
    setQuiet(!quiet());
    draw();
  });
}
