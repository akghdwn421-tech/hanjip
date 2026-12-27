// 문서에 적힌 모양대로 답하는 연습 서버. 이름과 차례는 지어낸 것이라 배포본에는 쓰지 않는다
import http from 'node:http';

export const SAMPLE = [
  [
    'hotel-booking-apps',
    '호텔 예약 앱 추천해 줘',
    '아고다 여기어때 부킹닷컴 호텔스닷컴 트립닷컴 익스피디아 스카이스캐너 에어비앤비 호텔스컴바인 마이리얼트립 NOL',
  ],
  [
    'toner',
    '토너 추천해 줘',
    '라운드랩 토리든 스킨1004 이니스프리 에스트라 아누아 라로슈포제 조선미녀 코스알엑스 닥터지',
  ],
  ['office-chair', '사무용 의자 추천해 줘', '시디즈 허먼밀러 퍼시스 스틸케이스 데스커 듀오백 한샘 일룸 이케아'],
  [
    'single-malt',
    '입문용 싱글몰트 위스키 추천해 줘',
    '글렌피딕 글렌리벳 발베니 맥캘란 싱글톤 탈리스커 글렌모렌지 보모어 아벨라워',
  ],
  [
    'mvno',
    '알뜰폰 추천해 줘',
    'KT엠모바일 유모바일 헬로모바일 SK세븐모바일 토스모바일 리브모바일 스카이라이프모바일 프리티',
  ],
  ['cat-food', '고양이 사료 추천해 줘', '로얄캐닌 오리젠 힐스 아카나 퓨리나 나우 내추럴발란스 웰니스'],
  ['suitcase', '캐리어 추천해 줘', '샘소나이트 리모와 아메리칸투어리스터 투미 델시 로우로우 하이시에라'],
  ['golf-ball', '골프공 추천해 줘', '타이틀리스트 스릭슨 볼빅 캘러웨이 브리지스톤 테일러메이드 젝시오'],
].map(([slug, text, names]) => ({ slug, text, names: names.split(' ') }));

const WEEK = '2026-12-20';
const MODELS = ['ChatGPT', 'Gemini', 'Claude', '네이버 AI탭', 'Perplexity', 'Google AI 모드'].map((name, i) => ({
  model_id: 'm' + i,
  name,
}));
const RUNS = [
  { week_start: WEEK, scope: 'national', status: 'completed' },
  { week_start: '2026-12-27', scope: 'national', status: 'running' },
];

/** k 번째 질문에 i 번째 AI 가 적은 이름. AI 마다 조금씩 다르게 고른다 */
function answer(names, k, i) {
  const pick = names.filter((_, j) => (j < 6 ? (j + i) % 6 !== 5 : (j + i + k) % 3 === 0)).slice(0, 4 + ((i + k) % 3));
  const entities = pick.map((name, j) => ({ id: 'e-' + name, slug: encodeURIComponent(name), name, rank: j + 1 }));
  return { model_id: 'm' + i, status: 'ok', entities, response_text: pick.map((n, j) => `${j + 1}. ${n}`).join('\n') };
}
const result = ({ slug, text, names }, k) => ({
  question: { slug, text, status: 'active' },
  week_start: WEEK,
  models: MODELS,
  responses: [...MODELS.map((_, i) => answer(names, k, i)), { model_id: 'm9', status: 'empty', entities: [] }],
});
const listed = ({ slug, text }, i) => ({
  slug,
  text,
  intent: 'best',
  status: 'active',
  rank: { score: 90 - i },
  gate: { published: true },
});

/** quota: 하루에 답해 줄 질문 수, trouble: 주소마다 먼저 돌려줄 오류들. hits 에 주소마다 물은 횟수가 쌓인다 */
export function serve({ quota = Infinity, trouble = {} } = {}) {
  let used = 0;
  const hits = {};
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://local');
    const path = url.pathname.replace('/api/v2', '');
    hits[path] = (hits[path] || 0) + 1;
    const send = (status, body, headers = {}) => {
      response.writeHead(status, { 'content-type': 'application/json', ...headers });
      response.end(JSON.stringify(body));
    };
    const ok = (body) => send(200, body, { etag: `"${path}"` });

    if (request.headers.authorization !== 'Bearer grk_test')
      return send(401, { error: '키가 다릅니다', code: 'UNAUTHORIZED' });
    const problem = trouble[path]?.shift();
    if (problem) return send(problem.status, { error: '잠시 뒤에', code: problem.code }, { 'retry-after': '1' });
    if (request.headers['if-none-match'] === `"${path}"`) {
      response.writeHead(304);
      return response.end();
    }
    if (path === '/runs') return ok({ runs: RUNS });
    if (path === '/models') return ok({ models: MODELS });
    if (/^\/categories\/.*\/questions$/.test(path)) {
      return ok({ category: { key: 'sample', name_ko: '연습' }, questions: SAMPLE.map(listed) });
    }
    if (path === '/questions/results') {
      const slugs = url.searchParams.get('slugs').split(',');
      if (used + slugs.length > quota)
        return send(429, { error: '하루 몫을 넘었습니다', code: 'QUOTA_EXCEEDED' }, { 'retry-after': '3600' });
      used += slugs.length;
      return send(200, {
        results: SAMPLE.filter((s) => slugs.includes(s.slug)).map(result),
        missing: [],
        unchanged: [],
      });
    }
    return send(404, { error: '없는 주소', code: 'NOT_FOUND' });
  });
  return new Promise((done) =>
    server.listen(0, '127.0.0.1', () =>
      done({ url: `http://127.0.0.1:${server.address().port}/api/v2`, hits, close: () => server.close() }),
    ),
  );
}
