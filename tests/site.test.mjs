// 만들어진 dist 를 통째로 본다: 제목과 설명, 공유 그림, 끊어진 링크, 키 노출, 출처 표기, 숫자
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { many } from '../src/core.mjs';

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const file = path.join(dir, e.name).replaceAll('\\', '/');
    return e.isDirectory() ? walk(file) : [file];
  });
const files = walk('dist');
const exists = new Set(files);
const pages = files.filter((f) => f.endsWith('.html')).map((file) => ({ file, html: fs.readFileSync(file, 'utf8') }));
const site = JSON.parse(fs.readFileSync('data/site.json', 'utf8'));

const one = (html, pattern) => html.match(pattern)?.[1];
const fileOf = (url) => {
  const p = decodeURI(url.split(/[?#]/)[0]);
  return 'dist' + (p.endsWith('/') ? p + 'index.html' : p);
};
const words = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ');
const hidden = (html) => /name="robots" content="noindex"/.test(html);

test('쪽마다 제목과 설명이 있고 겹치지 않으며 h1 은 하나다', () => {
  const titles = new Map();
  const texts = new Map();
  for (const { file, html } of pages) {
    const title = one(html, /<title>([^<]+)/);
    const text = one(html, /name="description" content="([^"]+)/);
    assert.ok(title && text, file);
    assert.ok(!titles.has(title), `${file} = ${titles.get(title)}: ${title}`);
    assert.ok(!texts.has(text), `${file} = ${texts.get(text)}`);
    titles.set(title, file);
    texts.set(text, file);
    assert.equal(html.match(/<h1/g)?.length, 1, file);
  }
});

test('안쪽 링크와 그림이 전부 살아 있다', () => {
  for (const { file, html } of pages) {
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"/][^"]*|\/)"/g))
      assert.ok(exists.has(fileOf(url)), `${file} -> ${url}`);
  }
});

test('공유 그림과 대표 주소가 실제 파일을 가리킨다', () => {
  for (const { file, html } of pages) {
    const image = one(html, /property="og:image" content="([^"]+)/);
    assert.ok(exists.has(fileOf(new URL(image).pathname)), `${file} -> ${image}`);
    if (!hidden(html)) assert.equal(fileOf(new URL(one(html, /rel="canonical" href="([^"]+)/)).pathname), file);
  }
});

test('출처와 측정 주가 모든 쪽에 있다', () => {
  for (const { file, html } of pages) {
    assert.match(html, /출처: <a[^>]+>GenRank\.com/, file);
    assert.match(html, /\d+월 \d+일 주/, file);
  }
});

test('키와 답 원문은 배포본 어디에도 없다', () => {
  for (const file of files.filter((f) => /\.(html|mjs|css|xml|txt|json)$/.test(f))) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(!/grk_[A-Za-z0-9]/.test(text), file);
    assert.ok(!text.includes('response_text'), file);
  }
});

test('첫 HTML 에 문패, 회사 수, AI마다 적은 이름, GenRank 링크가 글로 들어 있다', () => {
  const alleys = pages.filter((p) => p.file.startsWith('dist/q/'));
  assert.equal(alleys.length, site.alleys.length);
  for (const { file, html } of alleys) {
    assert.ok(html.match(/class="plate/g)?.length >= 4, file);
    assert.match(html, /<noscript>/, file);
    assert.match(html, /AI마다 적은 이름/, file);
    assert.match(html, /genrank\.com\/ko-kr\/q\//, file);
    assert.match(html, /genrank\.com\/ko-kr\/c\//, file);
  }
});

test('옛 이름은 날짜, 근거, AI가 적은 말을 함께 보인다', () => {
  const list = pages.filter((p) => p.file.startsWith('dist/gone/') && p.file !== 'dist/gone/index.html');
  assert.equal(list.length, site.gone.names.length);
  for (const { file, html } of list) {
    assert.match(html, /\d{4}년/, file);
    assert.match(html, /<a href="https:\/\/[^"]+" target="_blank" rel="noopener">/, file);
    assert.match(html, /<blockquote>|이 이름을 적었습니다/, file);
  }
});

test('놀이가 있는 쪽은 제목과 한 줄 바로 아래가 문이다', () => {
  for (const at of ['', 'walk/trip/', 'walk/kid/']) {
    const { html } = pages.find((p) => p.file === `dist/${at}index.html`);
    const before = html.slice(html.indexOf('</h1>'), html.indexOf('class="walk hint"'));
    const text = words(before).replace(/\s+/g, ' ').trim();
    assert.ok(text.length < 60 && !/<(a|button|ul|h2)\b/.test(before), `${at} ${text}`);
  }
});

test('화면의 수는 자료의 수와 같다', () => {
  const home = words(pages.find((p) => p.file === 'dist/index.html').html);
  assert.ok(home.includes(`질문 ${many(site.questions)}개 가운데 ${site.twin}개에 한집이 있습니다`));
  assert.ok(home.includes(`AI 답 ${site.gone.answers}개가 없어진 이름을 적었습니다`));
  const alleys = words(pages.find((p) => p.file === 'dist/alleys/index.html').html);
  const [answers, twice, told] = ['answers', 'twice', 'told'].map((k) => site.models.reduce((s, m) => s + m[k], 0));
  assert.ok(alleys.includes(`AI 답 ${many(answers)}개 가운데 ${twice}개가 한 회사를 두 번 적었습니다`));
  assert.ok(home.includes(`답 ${many(answers)}개 가운데 ${many(twice)}개가 한 회사의 이름을 둘 이상`));
  assert.ok(home.includes(`그중 ${twice - told}개는 같은 회사라는 말을 한마디도 적지 않았습니다`));
  assert.ok(alleys.includes(`알아챌 말이 한마디라도 있는 답은 ${told}개입니다`));
});

test('비교하라더니 한집: AI 가 적은 문장이 글자 그대로 실려 있고 질문 원문으로 이어진다', () => {
  const { html } = pages.find((p) => p.file === 'dist/versus/index.html');
  const said = [...html.matchAll(/<blockquote>([\s\S]*?)<cite>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  assert.deepEqual([...said].sort(), site.versus.map((v) => v.t).sort());
  for (const { slug } of site.versus) assert.ok(html.includes(`/q/${slug}"`), slug);
});

test('사이트맵은 색인할 쪽과 같다', () => {
  const listed = [...fs.readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)/g)];
  const open = pages.filter((p) => !hidden(p.html)).map((p) => p.file);
  assert.deepEqual(listed.map((m) => fileOf(new URL(m[1]).pathname)).sort(), open.sort());
  assert.match(fs.readFileSync('dist/robots.txt', 'utf8'), /Sitemap: https:/);
});

test('빈 자리표가 없고, 우리가 쓴 말에는 가운뎃점이 없다', () => {
  for (const { file, html } of pages) {
    const text = words(html);
    assert.ok(
      !/undefined|NaN|\[object|null/.test(text),
      `${file}: ${text.match(/.{0,30}(undefined|NaN|\[object|null).{0,20}/)?.[0]}`,
    );
    const ours = words(html.replace(/<blockquote>[\s\S]*?<\/blockquote>/g, ' ')); // AI 가 적은 말은 그대로 옮긴다
    assert.ok(!ours.includes('·'), `${file}: ${ours.match(/.{0,30}·.{0,20}/)?.[0]}`);
  }
});
