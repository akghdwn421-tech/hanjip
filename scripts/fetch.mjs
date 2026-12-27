// 새로 끝난 주나 새로 고른 분야가 있으면 질문과 답을 받는다. 이미 받은 것은 다시 묻지 않는다.  node scripts/fetch.mjs
import fs from 'node:fs';
import { get, Quota } from './api.mjs';

const env = process.env;
const STATE = env.STATE || 'data/state.json'; // 어느 주의 어떤 질문을 받았는지
const ANSWERS = `${env.CACHE_DIR || 'data/cache'}/q`; // 질문마다 파일 하나
const STEP = Number(env.STEP || 25); // 한 번에 묻는 질문 수
const INTENTS = ['best', 'compare', 'choose']; // 이름을 추천받는 질문만

const read = (file, empty) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : empty);

const { runs } = await get('/runs', { weeks: 4 });
const finished = runs.filter((r) => r.status === 'completed' && r.scope === 'national');
const week = finished
  .map((r) => r.week_start)
  .sort()
  .at(-1);
if (!week) {
  console.log('끝난 측정이 아직 없습니다');
  process.exit(0);
}

const before = read(STATE, {});
const state = before.week === week ? before : { week, models: [], cats: [], questions: [] };
const wanted = read(env.CATS || 'data/categories.json', []).map((c) => c.key);
const missing = () =>
  state.questions.map((q) => q.slug).filter((s) => read(`${ANSWERS}/${s}.json`, {}).week_start !== week);
const save = () => fs.writeFileSync(STATE, JSON.stringify({ ...state, left: missing() }, null, 1));

if (state.models.length && !missing().length && wanted.every((k) => state.cats.includes(k))) {
  console.log('새로 받을 것이 없습니다:', week);
  process.exit(0);
}

/** 분야 하나의 질문 목록 */
async function questionsOf(category) {
  const { category: about, questions } = await get(`/categories/${category}/questions`, { limit: 200 });
  for (const q of questions) {
    const open = q.status === 'active' && INTENTS.includes(q.intent) && (q.gate?.published ?? true);
    if (!open || state.questions.some((x) => x.slug === q.slug)) continue;
    state.questions.push({ slug: q.slug, text: q.text, cat: category, name: about.name_ko, score: q.rank?.score ?? 0 });
  }
  state.cats.push(category);
  save();
}

try {
  if (!state.models.length)
    state.models = (await get('/models')).models.map((m) => ({ id: m.model_id ?? m.id, name: m.name }));
  for (const category of wanted) if (!state.cats.includes(category)) await questionsOf(category);

  fs.mkdirSync(ANSWERS, { recursive: true });
  const left = missing();
  while (left.length) {
    const { results } = await get('/questions/results', { slugs: left.splice(0, STEP).join(',') });
    for (const r of results) fs.writeFileSync(`${ANSWERS}/${r.question.slug}.json`, JSON.stringify(r));
    console.log('남은 질문', left.length);
  }
} catch (error) {
  if (!(error instanceof Quota)) throw error;
  save();
  console.log('오늘 몫을 다 썼습니다. 내일 다시 돌리면 이어서 받습니다. 남은 질문', missing().length);
  process.exit(0);
}
save();
console.log('받음:', week, '질문', state.questions.length);
