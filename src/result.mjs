// 문을 연 뒤에 나오는 것: 몇 집인지, 무엇을 남길지, AI 에게 다시 물을 말, 어느 회사인지
import { cnt, escape as esc } from './core.mjs';
import { again, places } from './ask.mjs';
import { countLine, proof, vacant } from './bits.mjs';
import { mine } from './keep.mjs';
import { $, $$, copy, glide, share, toast } from './ui.mjs';

/** 남길 이름 한 칸. 한집이면 그 안에서 고를 수 있다 */
function keepItem({ now, house, choices }, i) {
  if (choices.length < 2) return `<li>${esc(now)}</li>`;
  const buttons = choices.map(
    (n) => `<button aria-pressed="${n === now}" data-row="${i}" data-name="${esc(n)}">${esc(n)}</button>`,
  );
  return `<li class="or"><div role="group" aria-label="${esc(house.owner.name)}에서 하나">${buttons.join('')}</div></li>`;
}

function keepSection(keep, add, gone) {
  const total = cnt(keep.length + add.length);
  const why = [
    keep.some((k) => k.choices.length > 1) &&
      '한집은 하나만 남겼습니다. 같은 칸에서 다른 이름을 누르면 남길 곳이 바뀝니다.',
    gone.length && `없어진 곳은 뺐습니다.`,
    add.length && `노란 ${cnt(add.length)} 곳은 AI 답에 그다음으로 많이 나온 다른 회사입니다.`,
  ].filter(Boolean);
  return `<section class="first">
<h2>${add.length ? `다시 짠 ${total} 곳` : `실제로 비교할 ${total} 곳`}</h2>
<p class="lead">${why.join(' ')}</p>
<ul class="keep">${keep.map(keepItem).join('')}${add.map((n) => `<li class="new">${esc(n)}</li>`).join('')}</ul>
<div class="bs"><button class="btn" id="copy-list">이 목록 복사</button><button class="btn line" id="save-list">내 목록에 담기</button></div>
</section>`;
}

const askSection = `<section>
<h2>AI에게 다시 물을 말</h2>
<p class="box" id="say"></p>
<div class="bs"><button class="btn line" id="copy-say">문장 복사</button></div>
<p class="src">바로 묻기: ${places.map(([name], i) => `<a data-place="${i}" href="#" target="_blank" rel="noopener">${name}</a>`).join(', ')}</p>
</section>`;

function row(house, { shut, links = {}, items = {}, old = {}, renamed = {}, records = {} }) {
  const names = house.names.map((n) => {
    const link = links[n] ? `<a href="${links[n]}">${esc(n)}</a>` : esc(n);
    return shut[n] ? `<s>${link}</s>` : link;
  });
  const notes = [
    ...house.names
      .map((n) => shut[n] || renamed[n])
      .filter(Boolean)
      .map((g) => `${esc(g.title)}. <a href="${g.href}">근거 보기</a>`),
    ...house.names
      .filter((n) => old[n])
      .map((n) => `답 ${old[n].un}개는 옛 이름 <a href="${old[n].href}">${esc(old[n].name)}</a>로 적었습니다`),
    ...house.names.filter((n) => items[n]).map((n) => `AI가 적은 상품: ${esc(items[n])}`),
    house.names.some((n) => records[n]) &&
      `GenRank.com 기록: ${house.names
        .filter((n) => records[n])
        .map((n) => `<a href="${records[n]}">${esc(n)}</a>`)
        .join(', ')}`,
    house.owner ? proof(house.owner) : !vacant(house, shut) && '같은 회사로 확인된 이름이 이 표에 없습니다',
  ].filter(Boolean);
  const title = house.owner
    ? `<a href="/h/${house.owner.id}/">${esc(house.owner.name)}</a>`
    : vacant(house, shut)
      ? '빈집'
      : '단독주택';
  return `<li><b>${title}</b><span>${names.join(', ')}${notes.map((n) => `<small>${n}</small>`).join('')}</span></li>`;
}

/** 결과를 그리고 단추를 잇는다. r 은 장면이 돌려준 결과, page 는 그 쪽의 자료다 */
export function show(r, page) {
  const { shut } = r;
  const houseOf = (name) => r.houses.find((h) => h.names.includes(name));
  const keep = r.refill.keep.map((now) => {
    const house = houseOf(now);
    return { now, house, choices: house.names.filter((n) => !shut[n]) };
  });
  const gone = r.names.filter((n) => shut[n]);
  const useful = gone.length || keep.some((k) => k.choices.length > 1);
  const list = () => [...keep.map((k) => k.now), ...r.refill.add];

  const head = $('#head');
  head.innerHTML = `<p class="count">${countLine(r.houses, shut)}</p>${r.text ? `<p class="say">${esc(r.text)}</p>` : ''}`;
  const box = $('#result');
  box.innerHTML = `${useful ? keepSection(keep, r.refill.add, gone) + askSection : ''}
<section${useful ? '' : ' class="first"'}><h2>어느 회사 집인가</h2>
<ul class="rows">${r.houses.map((h) => row(h, { shut, ...page })).join('')}</ul>
<div class="bs"><button class="btn line" id="send">결과 보내기</button></div></section>`;
  box.hidden = false;

  function draw() {
    if (!useful) return;
    const text = again({ topic: page.topic, houses: r.houses, shut, renamed: page.renamed }, list());
    $('#say').textContent = text;
    $$('[data-place]', box).forEach((a) => (a.href = places[a.dataset.place][1](text)));
  }
  draw();

  box.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.row) {
      keep[button.dataset.row].now = button.dataset.name;
      $$('button', button.parentNode).forEach((b) => b.setAttribute('aria-pressed', b === button));
      draw();
    } else if (button.id === 'copy-list') copy(list().join(', '));
    else if (button.id === 'copy-say') copy($('#say').textContent);
    else if (button.id === 'save-list') {
      mine.set(list());
      toast('내 목록에 담았습니다');
    } else if (button.id === 'send') {
      const homes = r.houses.filter((h) => !vacant(h, shut)).length;
      share(`${page.label} ${r.names.length}곳, 알고 보니 ${homes}개 회사`);
    }
  };
  head.tabIndex = -1; // 단추가 사라졌으니 읽는 자리를 결과로 옮긴다
  head.focus({ preventScroll: true });
  head.scrollIntoView({ block: 'start', behavior: glide });
}
