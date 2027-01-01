// GenRank.com API v2 읽기. 받은 답은 data/cache 에 저장하고, 바뀌지 않았으면(304) 저장한 것을 쓴다
import { createHash } from 'node:crypto';
import fs from 'node:fs';

const BASE = process.env.GENRANK_API_BASE || 'https://www.genrank.com/api/v2';
const DIR = process.env.CACHE_DIR || 'data/cache';
const GAP = Number(process.env.GAP ?? 2.1); // 분당 30건을 넘지 않는 간격(초)
const TRIES = 6;

/** .env.local 에서 키를 읽는다. 키는 화면에 찍지도, 만든 파일에 넣지도 않는다 */
function secret() {
  if (process.env.GENRANK_API_KEY !== undefined) return process.env.GENRANK_API_KEY;
  const file = process.env.ENV_FILE || '.env.local';
  if (!fs.existsSync(file)) return '';
  const line = fs
    .readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith('GENRANK_API_KEY='));
  return line ? line.slice(line.indexOf('=') + 1).trim() : '';
}
const KEY = secret();
const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
let last = 0;

/** API 가 답하지 않은 때. code 는 돌아온 번호이고, 연결조차 되지 않았으면 0 이다 */
export class Down extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
/** 하루나 한 달 몫을 다 쓴 때. 받은 데까지는 저장돼 있어 다음에 이어서 받는다 */
export class Quota extends Down {}

async function ask(url, etag) {
  const wait = last + GAP * 1000 - Date.now();
  if (wait > 0) await sleep(wait / 1000);
  last = Date.now();
  const headers = { Authorization: `Bearer ${KEY}` };
  if (etag) headers['If-None-Match'] = etag;
  return fetch(url, { headers, signal: AbortSignal.timeout(30000) });
}

export async function get(path, query = {}) {
  const url = new URL(BASE + path);
  for (const [name, value] of Object.entries({ language: 'ko', ...query })) url.searchParams.set(name, value);
  const id = createHash('sha1')
    .update(url.pathname + url.search)
    .digest('hex')
    .slice(0, 20);
  const file = `${DIR}/${id}.json`;
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  if (!KEY) {
    if (old) return old.body;
    throw new Error('GENRANK_API_KEY 가 없습니다. .env.example 을 .env.local 로 복사해 키를 넣으세요');
  }

  let code = 0;
  for (let n = 0; n < TRIES; n++) {
    let response;
    try {
      response = await ask(url, old?.etag);
    } catch (error) {
      if (n === TRIES - 1) throw new Down(0, `연결되지 않습니다: ${error.message}`); // 끊긴 연결은 1, 2, 4초 쉬고 다시
      await sleep(2 ** n);
      continue;
    }
    if (response.status === 304) return old.body;
    if (response.ok) {
      const body = await response.json();
      fs.mkdirSync(DIR, { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ at: Date.now(), etag: response.headers.get('etag'), body }));
      return body;
    }
    const problem = await response.json().catch(() => ({}));
    code = response.status;
    if (problem.code === 'QUOTA_EXCEEDED') throw new Quota(code, problem.error);
    if (response.status !== 429 && response.status !== 503) {
      throw new Down(code, `${problem.code || ''} ${path}: ${problem.error || ''}`);
    }
    await sleep(Math.min(Number(response.headers.get('retry-after')) || 5, 65)); // 잠깐 막힌 것
  }
  throw new Down(code, '여러 번 물었지만 답이 없습니다: ' + path);
}
