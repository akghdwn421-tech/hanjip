// 모든 쪽의 겉: 머리글, 제목과 공유 그림, 출처
import { escape as esc } from '../core.mjs';
import { BASE, GENRANK, NAME, REPO, WEEK } from './context.mjs';

const MENU = [
  ['/alleys/', '골목'],
  ['/gone/', '옛 이름'],
  ['/check/', '세어 보기'],
];
const FONT =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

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
 * page: { url, title, desc, body, data, og, trail, ld, noindex }
 * data 는 브라우저 코드가 읽을 자료, trail 은 [이름, 주소] 로 적은 위치다.
 */
export function shell(page, version) {
  const { url, desc, body, data, og = '/og/home.png', trail, noindex } = page;
  const title = page.fullTitle || `${page.title} | ${NAME}`;
  const here = BASE + encodeURI(url);
  const ld = page.ld || (trail && crumbs([[NAME, '/'], ...trail, [page.title, url]]));
  const icon = (n) => `<link rel="icon" type="image/png" sizes="${n}x${n}" href="/i/icon-${n}.png">`;
  const menu = MENU.map(
    ([to, name]) => `<a href="${to}"${url.startsWith(to) ? ' aria-current="page"' : ''}>${name}</a>`,
  );
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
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
<link rel="stylesheet" href="${FONT}">
<link rel="stylesheet" href="/s.css?${version}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<div class="w">
<header class="top"><a class="logo" href="/">${NAME}</a><nav aria-label="메뉴">${menu.join('')}</nav></header>
<main>
${body}
</main>
</div>
<footer><div class="w">
<p>출처: <a href="${GENRANK}">GenRank.com</a>, ${WEEK} 측정. 순위는 AI가 답에서 이름을 적은 결과이며 품질이나 판매 순위가 아닙니다.</p>
<p>회사 정보는 각 회사 공식 자료와 보도로 확인했고, 이름마다 근거와 확인 날짜를 적었습니다.</p>
<p><a href="/moves/">이사 소식</a> / <a href="/about/">자료와 기준</a> / <a href="${REPO}/issues">틀린 곳 알리기</a> / <button class="link" id="sound">소리 끄기</button></p>
</div></footer>
${data ? `<script type="application/json" id="d">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
<script type="module" src="/j/app.mjs?${version}"></script>
</body>
</html>
`;
}
