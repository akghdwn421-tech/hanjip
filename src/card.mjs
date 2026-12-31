// 걸은 하루를 그림 한 장으로 그린다. 문과 집은 화면에 쓰는 그림 그대로이고, 글자는 캔버스에 적는다.
// plan 은 화면을 모르는 셈이라 시험에서도 부르고, paint 만 브라우저에서 돈다
import { josa } from './core.mjs';
import { clockText, dayText, sky } from './day.mjs';
import { face, room } from './doors.mjs';
import { figure, wardrobe } from './folk.mjs';
import { roofOf, wallOf } from './houses.mjs';
import { bond } from './walk.mjs';

export const W = 1080;
export const H = 1350;
const GROUND = 1128; // 문이 서 있는 땅의 높이
const INK = '#2b2420';
const PAPER = '#fffdf7';
const RED = '#c23a28';

const r1 = (n) => Math.round(n * 10) / 10;
/** 화면에 쓰는 <svg> 조각을 그림 안 제자리에 놓는다 */
const put = (svg, x, y, w, h) =>
  svg.replace('<svg', `<svg x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"`);

/** 열린 문. (x, y) 는 왼쪽 위, w 는 너비다. 문짝은 안쪽으로 밀려나 좁게 보인다 */
function opened({ room: r, kind, tint }, id, x, y, w) {
  const { cls, leaves, top = '' } = face(kind, tint);
  const [far, dip] = cls === 'one' ? [27, 17] : [19, 10];
  const leaf = (svg, right) => {
    const at = right ? 108 - far : 0;
    const edge = right ? `M108 0L${at} ${dip}V${172 - dip}L108 172z` : `M0 0L${far} ${dip}V${172 - dip}L0 172z`;
    const clip = `l${id}${right}`;
    return `<clipPath id="${clip}"><path d="${edge}"/></clipPath><g clip-path="url(#${clip})">${put(svg, at, 0, far, 172)}</g><path d="${edge}" fill="#1e1612" opacity=".16"/>`;
  };
  const roof = top.includes('tile') ? put(top, -6, 12.4, 132, 26.6) : put(top, -6, 17, 132, 28.5);
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${(w / 120).toFixed(4)})"><g transform="translate(6 18)">${put(room(r, `c${id}`), 0, 0, 108, 172)}${leaves.map((svg, i) => leaf(svg, i)).join('')}</g><path d="M4 190V16h112v174" fill="none" stroke="#6e6154" stroke-width="4"/>${top && roof}</g>`;
}
/** 문 앞 발판 */
const mat = (x, w, color) =>
  `<path d="M${r1(x + w * 0.02)} ${GROUND + 4}h${r1(w * 0.96)}l${r1(w * 0.07)} 44H${r1(x - w * 0.05)}z" fill="${color}"/>`;
const height = (w) => (w * 190) / 120;

/**
 * 그림의 짜임: 밑그림(art)과 그 위에 적을 글(words).
 * me 는 내 하루, look 은 이름들의 문과 방 모양을 주는 함수, seed 는 길 번호
 */
export function plan(me, { name, who, homes }, look, seed) {
  const { met, again } = me;
  const last = met.at(-1);
  const twin = again && again.name !== last.name;
  const owner = who[last.home] || last.name;
  const air = sky(last.t);
  const ink = air.dark ? PAPER : INK;
  const words = [
    { kind: 'sign', text: '알고 보니 한집', x: 72, y: 66, size: 40 },
    {
      text: `${/^\d{4}-\d\d-\d\d$/.test(seed) ? `${dayText(seed)} ` : ''}${name}`,
      x: W - 72,
      y: 98,
      size: 36,
      align: 'right',
      max: 560,
      color: ink,
    },
  ];
  const big = (lines) =>
    lines.forEach((text, i) => words.push({ text, x: W / 2, y: 232 + i * 116, size: 104, max: 936, color: ink }));
  const small = (text) => words.push({ text, x: W / 2, y: 446, size: 38, max: 936, color: ink, font: 'body' });
  const parts = [];
  const door = (n, id, x, w) => {
    const y = GROUND - height(w);
    parts.push(opened(look([n])[0], id, x, y, w));
    words.push({ kind: 'plate', text: n, x: x + w / 2, y: y - w * 0.086, size: w * 0.15, w });
  };
  const bubble = (small, x, w) =>
    words.push({ kind: 'talk', small, text: `${owner}입니다`, x: x + w / 2, y: GROUND - height(w) * 0.5, w: w + 44 });
  const when = (text, x) => words.push({ text, x, y: GROUND + 92, size: 38, max: 420, color: PAPER });
  const stand = (x, s = 1) => parts.push(put(figure('me'), x - 60 * s, GROUND + 34 * s - 210 * s, 120 * s, 210 * s));

  if (again) {
    // 또 만난 집: 두 문이 한 지붕 아래에 있다
    const w = 264;
    const gap = 64;
    const wide = twin ? 2 * w + gap + 120 : w + 200;
    const left = (W - wide) / 2;
    const at = twin ? [left + 60, left + 60 + w + gap] : [left + 100];
    const top = GROUND - height(w) - 66;
    parts.push(
      `<path d="M${left} ${top}h${wide}V${GROUND}h-${wide}z" fill="${wallOf(last.home)}"/>`,
      put(roofOf(last.home, 'card'), left - 26, top - 112, wide + 52, 128),
    );
    words.push({ kind: 'name', text: owner, x: W / 2, y: top - 34, size: 40, max: wide - 60 });
    if (twin) {
      big([`${josa(again.name, '과', '와')} ${josa(last.name, '이', '가')}`, bond([again.name, last.name], owner)]);
      [again, last].forEach((m, i) => {
        door(m.name, i, at[i], w);
        parts.push(mat(at[i], w, i ? RED : '#5d5348'));
        when(clockText(m.t), at[i] + w / 2);
      });
    } else {
      big([`${last.name} 문을`, '두 번 두드렸습니다']);
      door(last.name, 0, at[0], w);
      parts.push(mat(at[0], w, RED));
      when(`${clockText(again.t)}, ${clockText(last.t)}`, W / 2);
    }
    small(`같은 회사를 또 만나 ${clockText(last.t)}에 끝났습니다.`);
    if (twin) bubble('네,', at[0], w);
    bubble('또', at.at(-1), w);
    stand(at.at(-1) + w * 0.78);
  } else {
    // 밤까지 간 날: 지나온 문이 층마다 열려 있다
    big([`문 ${met.length}개의 주인이`, '모두 달랐습니다']);
    small(`${clockText(last.t)}까지 왔습니다.`);
    const cols = 6;
    const w = 126;
    const pitch = 156;
    const rows = Math.ceil(met.length / cols);
    const step = Math.min(236, (GROUND - 504) / rows);
    const scale = Math.min(1, (step - 28) / height(w));
    const wide = w * scale;
    const looks = look(met.map((m) => m.name));
    const side = (W - cols * pitch) / 2 - 14;
    const top = GROUND - rows * step + 2;
    parts.push(`<path d="M${side} ${r1(top)}H${W - side}V${GROUND}H${side}z" fill="#ded4c4"/>`);
    for (let i = 0; i < rows; i++)
      parts.push(
        `<path d="M${side - 12} ${r1(GROUND - i * step)}h${W - 2 * side + 24}v9H${side - 12}z" fill="#b8ad9b"/>`,
      );
    parts.push(`<path d="M${side - 20} ${r1(top - 12)}h${W - 2 * side + 40}v14H${side - 20}z" fill="#94886f"/>`);
    met.forEach((m, i) => {
      const x = W / 2 + ((i % cols) - cols / 2) * pitch + (pitch - wide) / 2;
      const y = GROUND - (rows - 1 - Math.floor(i / cols)) * step - height(wide);
      parts.push(opened(looks[i], i, x, y, wide));
      words.push({ kind: 'plate', text: m.name, x: x + wide / 2, y: y - 12, size: 25, w: wide, max: pitch - 24 });
    });
    stand(W / 2 + (((met.length - 1) % cols) + 1 - cols / 2) * pitch - 30, 0.6);
  }
  words.push(
    { text: 'algoboni-hanjip.vercel.app', x: 72, y: 1281, size: 40, align: 'left', max: 600, color: INK },
    {
      text: '자료 출처: GenRank.com',
      x: W - 72,
      y: 1282,
      size: 25,
      align: 'right',
      max: 360,
      color: '#6a5f55',
      font: 'body',
    },
  );
  words.push({
    text: 'AI가 추천한 것만 쓰는 하루, 이름이 달라도 같은 회사면 끝',
    x: 72,
    y: 1323,
    size: 25,
    align: 'left',
    max: 900,
    color: '#6a5f55',
    font: 'body',
  });
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${air.sky}"/>${put(wardrobe([]), 0, 0, 0, 0)}<path d="M0 ${GROUND}h${W}v116H0z" fill="#8f8778"/><path d="M0 ${GROUND}h${W}v7H0z" fill="#b8ad9b"/><path d="M0 1244h${W}v106H0z" fill="#fff"/>${parts.join('')}</svg>`;
  return { art, words };
}

const FACE = { sign: 'DoHyeon, Pretendard, sans-serif', body: '"Pretendard Variable", Pretendard, sans-serif' };
const fontOf = (size, font) => (font === 'body' ? `600 ${size}px ${FACE.body}` : `400 ${size}px ${FACE.sign}`);

/** 글자를 칸에 맞춘다. 넘치면 그만큼 작게 적는다 */
function fit(c, text, size, max, font) {
  c.font = fontOf(size, font);
  const over = c.measureText(text).width / max;
  if (over > 1) c.font = fontOf(Math.floor(size / over), font);
  return Math.min(c.measureText(text).width, max);
}
function box(c, x, y, w, h, radius, fill, stroke, line) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, radius);
  else c.rect(x, y, w, h);
  c.fillStyle = fill;
  c.fill();
  if (!stroke) return;
  c.strokeStyle = stroke;
  c.lineWidth = line;
  c.stroke();
}
const draw = {
  /** 머리글의 이름표 */
  sign(c, { text, x, y, size }) {
    const wide = fit(c, text, size, 400) + 44;
    box(c, x, y, wide, 64, 5, PAPER, INK, 4);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.fillText(text, x + wide / 2, y + 34);
  },
  /** 문패 */
  plate(c, { text, x, y, size, w, max = w * 1.04 }) {
    const wide = Math.max(fit(c, text, size, max) + w * 0.1, w * 0.62);
    const high = Math.max(w * 0.228, size * 1.4);
    box(c, x - wide / 2, y + w * 0.018, wide, high, w * 0.014, 'rgba(43,36,32,.28)');
    box(c, x - wide / 2, y, wide, high, w * 0.014, PAPER, INK, w * 0.017);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.fillText(text, x, y + high * 0.54);
  },
  /** 지붕에 걸린 회사 이름 */
  name(c, { text, x, y, size, max }) {
    const wide = fit(c, text, size, max) + 44;
    box(c, x - wide / 2, y - 32, wide, 60, 6, INK);
    c.fillStyle = PAPER;
    c.textAlign = 'center';
    c.fillText(text, x, y - 1);
  },
  /** 주인의 대답 */
  talk(c, { small, text, x, y, w }) {
    const wide = Math.max(fit(c, text, 36, w - 40) + 44, 150);
    const font = c.font;
    box(c, x - wide / 2, y - 62, wide, 116, 24, '#fff', INK, 5);
    c.beginPath();
    c.moveTo(x - 16, y + 52);
    c.lineTo(x, y + 76);
    c.lineTo(x + 16, y + 52);
    c.fillStyle = '#fff';
    c.fill();
    c.stroke();
    c.fillRect(x - 13, y + 46, 26, 7);
    c.textAlign = 'center';
    c.fillStyle = small === '또' ? RED : '#6a5f55';
    c.font = fontOf(small === '또' ? 42 : 34);
    c.fillText(small, x, y - 28);
    c.fillStyle = INK;
    c.font = font;
    c.fillText(text, x, y + 20);
  },
  /** 그냥 적는 글 */
  line(c, { text, x, y, size, max, align = 'center', color, font }) {
    fit(c, text, size, max, font);
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(text, x, y);
  },
};

/** 짜임대로 그려 캔버스를 돌려준다 */
export async function paint({ art, words }) {
  const all = words.map((w) => w.text + (w.small || '')).join('');
  const image = new Image();
  await Promise.all([
    new Promise((done, fail) => {
      Object.assign(image, { onload: done, onerror: fail });
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art)}`;
    }),
    document.fonts.load(fontOf(40), all),
    document.fonts.load(fontOf(40, 'body'), all).catch(() => {}),
  ]);
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  c.drawImage(image, 0, 0, W, H);
  c.textBaseline = 'middle';
  for (const word of words) draw[word.kind || 'line'](c, word);
  return canvas;
}
