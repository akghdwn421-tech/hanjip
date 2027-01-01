// 모든 쪽의 겉: 머리글, 제목과 공유 그림, 출처
import fs from 'node:fs';
import { escape as esc } from '../core.mjs';
import { checked, stalled } from '../notice.mjs';
import { api, BASE, GENRANK, NAME, REPO, WEEK } from './context.mjs';

const MENU = [
  ['/walk/', '놀이'],
  ['/alleys/', '골목'],
  ['/gone/', '옛 이름', 'more'], // 좁은 화면에서는 아래쪽 줄에만 둔다
  ['/check/', '세어 보기'],
];
const FONT =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

/** 주석과 빈칸을 뺀 모양 */
export const slim = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?([{};,]) ?/g, '$1')
    .replace(/: /g, ':')
    .replace(/;}/g, '}')
    .trim();
// 첫 화면을 그리는 모양(글자, 단추, 골목 장면)은 쪽마다 HTML 안에 넣어, 다른 파일을 기다리지 않고 바로 보이게 한다
const style = (...names) => slim(names.map((name) => fs.readFileSync(`src/${name}.css`, 'utf8')).join('\n'));
const FIRST = style('first', 'scene');
const WALK = style('walk'); // 또 만나면 끝이 있는 쪽에만

const crumbs = (list) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: list.map(([name, url], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: BASE + encodeURI(url),
  })),
});

/**
 * page: { url, title, desc, body, data, og, trail, ld, noindex, walk }
 * data 는 브라우저 코드가 읽을 자료, trail 은 [이름, 주소] 로 적은 위치, walk 는 또 만나면 끝이 있는 쪽인지다.
 */
export function shell(page, version) {
  const { url, desc, body, data, og = '/og/home.png', trail, noindex } = page;
  const title = page.fullTitle || `${page.title} | ${NAME}`;
  const here = BASE + encodeURI(url);
  const ld = page.ld || (trail && crumbs([[NAME, '/'], ...trail, [page.title, url]]));
  const icon = (n) => `<link rel="icon" type="image/png" sizes="${n}x${n}" href="/i/icon-${n}.png">`;
  const menu = MENU.map(
    ([to, name, more]) =>
      `<a href="${to}"${more ? ` class="${more}"` : ''}${url.startsWith(to) ? ' aria-current="page"' : ''}>${name}</a>`,
  );
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${here}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${here}">
<meta property="og:image" content="${BASE}${encodeURI(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico" sizes="48x48">
${[48, 96, 144, 192].map(icon).join('\n')}
<link rel="apple-touch-icon" href="/i/icon-180.png">
<link rel="preload" href="/f/dohyeon.woff2" as="font" type="font/woff2" crossorigin>
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="${FONT}">
<style>/* 첫 화면 모양. 폭 320부터 맞추고 700부터 한 줄에 문 여섯 */
${FIRST}${page.walk ? WALK : ''}</style>
<link rel="stylesheet" href="/s.css?${version}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<div class="w">
<header class="top"><a class="logo" href="/">${NAME}</a><nav aria-label="메뉴">${menu.join('')}</nav></header>
${api.ok ? '' : `<p class="stale" role="status">${esc(stalled(api, WEEK))}</p>\n`}<main>
${body}
</main>
</div>
<footer><div class="w">
<p>출처: <a href="${GENRANK}">GenRank.com</a>, ${WEEK} 측정${api.ok ? `(${checked(api)})` : ''}. 순위는 AI가 답에서 이름을 적은 결과이며 품질이나 판매 순위가 아닙니다.</p>
<p>회사 정보는 공식 자료, 보도, 위키백과로 확인했고, 이름마다 근거와 확인 날짜를 적었습니다.</p>
<p><a href="/walk/">또 만나면 끝</a>&nbsp;/ <a href="/today/">오늘의 골목</a>&nbsp;/ <a href="/day/">AI 말대로 보낸 하루</a>&nbsp;/ <a href="/versus/">비교하라더니 한집</a>&nbsp;/ <a href="/gone/">옛 이름</a>&nbsp;/ <a href="/moves/">이사 소식</a>&nbsp;/ <a href="/about/">자료와 기준</a>&nbsp;/ <a href="${REPO}/issues">틀린 곳 알리기</a>&nbsp;/ <button class="link" data-sound>소리 끄기</button></p>
</div></footer>
${data ? `<script type="application/json" id="d">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
<script type="module" src="/j/app.mjs?${version}"></script>
</body>
</html>
`;
}
