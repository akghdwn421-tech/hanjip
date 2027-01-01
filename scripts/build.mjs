// data/ 를 읽어 dist/ 에 정적인 쪽을 만든다. 키는 필요 없다.  node scripts/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { cast, hash } from '../src/doors.mjs';
import { figure, wardrobe } from '../src/folk.mjs';
import { alleys, BASE, old, owners, recordOf, shutOf, site, slugOf } from '../src/pages/context.mjs';
import { all, categories } from '../src/pages/areas.mjs';
import { everyday } from '../src/pages/day.mjs';
import { home } from '../src/pages/home.mjs';
import { brands, companies } from '../src/pages/homes.mjs';
import { alone, each, index } from '../src/pages/old.mjs';
import { about, check, missing, news } from '../src/pages/others.mjs';
import { unit } from '../src/pages/parts.mjs';
import { questions } from '../src/pages/question.mjs';
import { shell, slim } from '../src/pages/shell.mjs';
import { days, today } from '../src/pages/today.mjs';
import { versus } from '../src/pages/versus.mjs';
import { walks } from '../src/pages/walk.mjs';

if (site.fixture) throw new Error('연습 자료로는 배포본을 만들지 않는다');

// 브라우저로 보내는 파일
const SCRIPTS =
  'app ask bits board card check core day doors folk genrank gone houses keep notice phonedoor porch pose read result scene sound stroll tap today town ui voice walk'.split(
    ' ',
  );
const code = SCRIPTS.map((name) => [name, fs.readFileSync(`src/${name}.mjs`, 'utf8')]);
const css = slim(fs.readFileSync('src/page.css', 'utf8'));
const version = hash(css + code.map(([, text]) => text).join('')).toString(36);

const write = (file, text) => {
  const target = path.join('dist', file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
};
fs.rmSync('dist', { recursive: true, force: true });

// 쪽
const pages = [
  home(),
  today(),
  ...walks(),
  ...everyday(),
  ...questions(),
  ...categories(),
  all(),
  index(),
  ...each(),
  versus(),
  check(),
  news(),
  ...companies(),
  ...brands(),
  about(),
  missing(),
];
for (const page of pages) {
  write(page.url === '/404' ? '404.html' : page.url.slice(1) + 'index.html', shell(page, version));
}

// 브라우저가 나중에 받는 자료: 세어 보기의 회사 표, 지켜보는 골목의 지금 이름
const slug = Object.fromEntries(owners.flatMap((o) => o.members.map((m) => [m.n, slugOf(m.n)])));
const gone = old.map(({ n, d, find, only, knew, now, closed, paper, title, ask, href }) => ({
  n,
  d,
  find,
  only,
  knew,
  now,
  closed,
  paper,
  title,
  ask,
  href,
}));
const record = Object.fromEntries(
  Object.keys(slug)
    .map((n) => [n, recordOf(n)])
    .filter(([, url]) => url),
);
write('d/names.json', JSON.stringify({ owners, others: site.others, gone, slug, record }));
write(
  'd/now.json',
  JSON.stringify({ week: site.week, days, top: Object.fromEntries(alleys.map((a) => [a.slug, a.top])) }),
);

// 모양과 코드. 파일 이름이 그대로라 주소 뒤에 판 번호를 붙여 옛것이 남지 않게 한다
write('s.css', css);
for (const [name, text] of code)
  write(`j/${name}.mjs`, text.replace(/((?:from |import\()'\.\/\w+\.mjs)'/g, `$1?${version}'`));
fs.cpSync('static', 'dist', { recursive: true });

// 검색
const urls = pages.filter((p) => !p.noindex).map((p) => p.url);
const entry = (url) => `<url><loc>${BASE}${encodeURI(url)}</loc><lastmod>${site.week}</lastmod></url>`;
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(entry).join('\n')}\n</urlset>\n`,
);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);

// 공유 그림에 넣을 내용. scripts/og.py 가 그린다
function card({ title, names, houses, open, shut, times }) {
  const look = cast(houses || alone(names));
  const notes = shutOf(names);
  const doors = names.map((n, i) => {
    const closed = shut === true || shut === n;
    return unit(n, 'g' + i, look, {
      state: closed ? ' shut' : open || shut ? ' open' : ' ',
      note: closed ? notes[n] || old.find((g) => g.n === n) : undefined,
    });
  });
  if (times) return { t: title, n: names.length, day: true, h: wardrobe(site.ais) + dayRow(doors, times) };
  return { t: title, n: names.length, open: !!open, h: `<div class="street">${doors.join('')}</div>` };
}
/** 아침부터 밤까지 하늘빛이 다른 문 여섯 앞에 AI 여섯이 하나씩 서고, 나도 끼어 있다 */
function dayRow(doors, times) {
  const row = doors.map((html, i) => {
    const people = i === 2 ? [i, 'me'] : [i];
    const crowd = `<span class="crowd">${people.map((id) => `<i>${figure(id)}</i>`).join('')}</span>`;
    return `<div${times[i].dark ? ' class="dark"' : ''} style="--sky:${times[i].sky}"><p>${times[i].at}</p><div>${html}${crowd}</div></div>`;
  });
  return `<div class="days">${row.join('')}</div>`;
}
const cards = pages.filter((p) => p.share).map((p) => ({ f: (p.og || '/og/home.png').slice(4, -4), ...card(p.share) }));
fs.mkdirSync('tests/tmp', { recursive: true });
fs.writeFileSync('tests/tmp/og.json', JSON.stringify(cards));

console.log(
  `쪽 ${pages.length}, 색인 ${urls.length}, 골목 ${alleys.length}, 옛 이름 ${old.length}, 공유 그림 ${cards.length}`,
);
