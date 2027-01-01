// 또 만나면 끝: 길 뽑기, 만난 주인 세기, AI 가 걷는 하루, 확률, 밤까지 가는 길, 그리고 문에 쓴 이름
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { calendar, leaders } from '../src/board.mjs';
import { find, index, key, solo } from '../src/core.mjs';
import {
  ending,
  favorite,
  follow,
  greet,
  middle,
  news,
  odds,
  overheard,
  path,
  race,
  ranked,
  route,
  stroll,
  together,
  trace,
  week,
} from '../src/walk.mjs';

const read = (file) => JSON.parse(fs.readFileSync('data/' + file, 'utf8'));
const { walks, ais } = read('site.json');
const owners = read('owners.json');
const idx = index(owners);
const { alone, leave } = read('walk.json');
const homeOf = (name) => {
  const hit = find(name, idx);
  return hit ? owners[hit.h].id : solo(name);
};
const homesOf = (hours) => {
  const names = hours.flatMap((h) => h.q.flatMap((q) => q.names));
  return Object.fromEntries(names.map((n) => [n, homeOf(n)]));
};

// 두 시간짜리 하루. 갑1과 갑2는 한집이다. AI 는 셋: 갑만 적는 AI, 둘째 이름만 적는 AI, 첫 시간에 아무것도 적지 않은 AI
const HOMES = { 갑1: 'a', 을: 'b', 갑2: 'a', 병: 'c' };
const TWO = [
  { t: '07:00', ask: { names: ['갑1', '을'], first: [0, 1, -1] } },
  { t: '08:00', ask: { names: ['갑2', '병'], first: [0, 1, 0] } },
];

test('하루는 셋이고, 날마다 첫 시간은 질문이 하나라 서버가 그려 둔 문이 어느 길에서나 맞다', () => {
  assert.deepEqual(
    walks.map((w) => w.id),
    ['work', 'trip', 'kid'],
  );
  for (const { name, hours } of walks) {
    assert.equal(hours[0].q.length, 1, name);
    assert.equal(new Set(hours.map((h) => h.t)).size, hours.length, name);
    assert.deepEqual(
      [...hours].map((h) => h.t).sort(),
      [...hours].map((h) => h.t),
      name,
    ); // 시간 차례
  }
});

test('길 번호가 같으면 같은 길, 다르면 대개 다른 길이다', () => {
  const trace = (seed) =>
    path(walks[0].hours, seed)
      .map((s) => s.ask.slug)
      .join();
  assert.equal(trace('2026-12-28'), trace('2026-12-28'));
  const seen = new Set(Array.from({ length: 2000 }, (_, i) => trace(i)));
  assert.ok(seen.size > 1900, `2000번에 ${seen.size}가지`);
});

test('질문마다 고르게 뽑힌다', () => {
  for (const { hours } of walks) {
    hours.forEach(({ q }, i) => {
      const count = new Map(q.map((ask) => [ask.slug, 0]));
      for (let seed = 0; seed < 3000; seed++) {
        const { slug } = path(hours, seed)[i].ask;
        count.set(slug, count.get(slug) + 1);
      }
      for (const [slug, n] of count) assert.ok(Math.abs(n / 3000 - 1 / q.length) < 0.06, `${slug} ${n}`);
    });
  }
});

test('전에 만난 주인이면 그 문을 돌려준다', () => {
  const day = stroll(TWO, HOMES);
  assert.equal(day.knock('갑1'), undefined);
  assert.equal(day.now().t, '08:00');
  assert.equal(day.knock('갑2').name, '갑1');
});

test('엿듣기: 귀를 대 보아도 시간은 가지 않고, 아까 만난 주인이면 그 문을 알려 준다', () => {
  const day = stroll(TWO, HOMES);
  assert.equal(day.hear('갑1'), undefined);
  day.knock('갑1');
  assert.equal(day.hear('갑2').name, '갑1');
  assert.equal(day.hear('병'), undefined);
  assert.deepEqual([day.now().t, day.met.length], ['08:00', 1]);
});

test('주인은 아까 온 손님을 알아보고, 어느 문이 한집이었는지 말한다', () => {
  const first = { t: '10:00', name: '스타벅스' };
  assert.deepEqual(greet('신세계그룹', '스타벅스'), { word: '네,', line: '네, 신세계그룹입니다', before: '' });
  assert.equal(greet('신세계그룹', '피코크', first).before, '아까 스타벅스도 저희 집입니다');
  const again = (owner, name) => greet(owner, name, first).line;
  assert.equal(again('신세계그룹', '피코크'), '또 오셨네요, 신세계그룹입니다. 아까 스타벅스도 저희 집입니다');
  assert.equal(again('신세계그룹', '스타벅스'), '또 오셨네요, 신세계그룹입니다. 아까도 이 문으로 오셨습니다');
  assert.equal(again('스타벅스', '별다방'), '또 오셨네요, 스타벅스입니다. 아까도 저희 집에 오셨습니다');
  assert.equal(overheard('신세계그룹', '죽염'), "죽염 안에서 '누구세요?'라고 합니다. 처음 만나는 주인입니다.");
  const told = (owner, name) => overheard(owner, name, first).split('라고 합니다. ')[1];
  assert.equal(told('신세계그룹', '피코크'), '오전 10시 스타벅스와 같은 신세계그룹 집입니다.');
  assert.equal(told('신세계그룹', '스타벅스'), '오전 10시에 두드린 문입니다.');
  assert.equal(told('스타벅스', '별다방'), '오전 10시 스타벅스와 같은 집입니다.');
});

test('AI 는 가장 먼저 적은 문만 두드리고, 적은 이름이 없는 시간은 쉰다', () => {
  const [gap, second, late] = race(TWO, HOMES);
  assert.equal(favorite(TWO[0].ask, 2), undefined);
  assert.deepEqual([gap.end, gap.again.name], [1, '갑1']); // 둘째 시간에 또 만났다
  assert.deepEqual([second.end, second.again, second.met.length], [2, undefined, 2]); // 밤까지
  assert.deepEqual([late.end, late.met.length], [2, 1]); // 한 시간 쉬고 밤까지
  assert.deepEqual(
    ranked([gap, second, late]).map((r) => r.ai),
    [1, 2, 0],
  );
});

test('친구가 보낸 길: 고른 문을 번호로 적어 보내면, 받은 쪽에서 친구가 AI 들과 나란히 걷는다', () => {
  const walkBy = (...names) => {
    const day = stroll(TWO, HOMES);
    let again;
    for (const name of names) again = day.knock(name);
    return { met: day.met, again };
  };
  const lost = walkBy('갑1', '갑2');
  assert.equal(trace(lost), '00');
  const friend = race(together(TWO, HOMES, '00'), HOMES).at(-1);
  assert.deepEqual([friend.ai, friend.end, friend.again.name], [3, 1, '갑1']);
  assert.equal(race(together(TWO, HOMES, '01'), HOMES).at(-1).end, 2); // 밤까지 간 친구
  for (const broken of ['', '0', '09', '010', '가나']) assert.equal(together(TWO, HOMES, broken), null, broken);
  // 실제 길에서도 아무 문이나 고른 하루가 그대로 되살아난다
  for (const { hours } of walks) {
    const homes = homesOf(hours);
    for (let seed = 0; seed < 40; seed++) {
      const steps = path(hours, seed);
      const day = stroll(steps, homes);
      let again;
      for (let i = 0; i < steps.length && !again; i++) again = day.knock(steps[i].ask.names[(seed * 7 + i * 5) % 6]);
      const back = race(together(steps, homes, trace(day)), homes);
      assert.equal(back.length, ais.length + 1);
      assert.deepEqual(back.at(-1).met.map((m) => m.name), day.met.map((m) => m.name)); // prettier-ignore
      assert.deepEqual(back.slice(0, -1).map((r) => r.end), race(steps, homes).map((r) => r.end)); // prettier-ignore
    }
  }
});

test('보낼 글은 같은 회사였던 두 이름으로 시작한다', () => {
  const who = { a: '갑회사' };
  const [first, last] = [{ t: '07:00', name: '갑1', home: 'a' }, { t: '15:30', name: '갑2', home: 'a' }]; // prettier-ignore
  assert.equal(
    news({ met: [first, last], again: first }, who),
    '갑1과 갑2가 둘 다 갑회사입니다. 오후 3시 30분에 끝났습니다.',
  );
  const head = { ...first, name: '갑회사' }; // 한쪽 이름이 곧 회사 이름이면 회사를 다시 적지 않는다
  assert.equal(
    news({ met: [head, last], again: head }, who),
    '갑회사와 갑2가 같은 회사입니다. 오후 3시 30분에 끝났습니다.',
  );
  assert.equal(
    news({ met: [last, { ...last, t: '20:00' }], again: last }, who),
    '갑2를 두 번 골라 저녁 8시에 끝났습니다.',
  );
  assert.equal(news({ met: [first, last] }, who), '문 2개의 주인이 모두 달라 밤까지 갔습니다.');
});

test('확률은 손으로 센 값과 같고, 만들 때마다 같다', () => {
  const { ends, whom } = odds(() => TWO, HOMES, 40000);
  assert.equal(ends[0], 0);
  assert.ok(Math.abs(ends[1] / 40000 - 1 / 4) < 0.01, `네 번에 한 번 ${ends}`);
  assert.equal(ends[1] + ends[2], 40000);
  assert.equal(whom.a, ends[1]);
  assert.deepEqual(odds(() => TWO, HOMES, 40000).ends, ends);
  const said = (ai) =>
    odds(
      () => TWO,
      HOMES,
      10,
      (ask) => favorite(ask, ai),
    ).ends;
  assert.deepEqual([said(0), said(1), said(2)], [[0, 10, 0], [0, 0, 10], [0, 0, 10]]); // prettier-ignore
});

test('절반이 끝나는 시간', () => {
  assert.equal(middle([0, 6, 4]), 1);
  assert.equal(middle([0, 5, 5]), 1);
  assert.equal(middle([0, 4, 6]), 2);
});

test('밤까지 가는 길: 앞에서 고른 문 때문에 막히면 앞의 문을 바꾸고, 길이 없으면 없다고 한다', () => {
  const homes = { 갑1: 'a', 을: 'b', 갑2: 'a' };
  const stuck = [{ ask: { names: ['갑1', '을'] } }, { ask: { names: ['갑2'] } }];
  assert.deepEqual(route(stuck, homes), ['을', '갑2']);
  assert.equal(route([{ ask: { names: ['갑1'] } }, { ask: { names: ['갑2'] } }], homes), null);
  for (const { name, hours } of walks) {
    const real = homesOf(hours);
    for (let seed = 0; seed < 2000; seed++) {
      const steps = path(hours, 'r' + seed);
      const picks = route(steps, real);
      assert.ok(picks, `${name} ${seed}번 길에 밤까지 가는 길이 없다`);
      assert.equal(new Set(picks.map((n) => real[n])).size, hours.length);
      picks.forEach((n, i) => assert.ok(steps[i].ask.names.includes(n)));
    }
  }
});

test('이번 주 길: 지난 엿새는 그날의 길 그대로이고, 걸은 날에만 불이 켜진다', () => {
  const { hours } = walks[0];
  const homes = homesOf(hours);
  const today = '2027-01-02';
  const days = week(hours, homes, today);
  assert.deepEqual(
    days.map((d) => d.date),
    ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'],
  );
  assert.deepEqual(days[4].runners, race(path(hours, '2026-12-31'), homes));
  const top = leaders(days[4].runners);
  assert.ok(top.length && days[4].runners.every((r) => r.end <= top[0].end));

  const page = { url: '/', ais };
  const draw = (mine) => calendar(days, { date: today, steps: path(hours, today) }, page, mine);
  const cells = (html) => html.split('<li ').slice(1);
  const blank = cells(draw());
  assert.equal(blank.length, 8);
  assert.ok(!blank.some((li) => li.startsWith('class="lit') || li.includes('now lit')));
  assert.match(blank[4], /href="\/\?r=2026-12-31".*<b>31일<\/b>/);
  assert.match(blank[6], /class="now"><a href="\/">.*오늘/);
  assert.match(blank[7], /class="next"><span>.*내일/); // 내일 문은 눌리지 않는다
  const some = cells(draw((day) => ({ '2026-12-31': 3, [today]: hours.length })[day]));
  assert.match(some[4], /class="lit".*#f-me/);
  assert.match(some[6], /class="now lit".*밤<br>까지/);
  assert.equal(some.filter((li) => li.startsWith('class="lit"')).length, 1);
});

test('끝난 까닭을 적는다', () => {
  const who = { a: '갑그룹' };
  const met = [
    { t: '07:00', name: '갑1', home: 'a' },
    { t: '13:00', name: '갑2', home: 'a' },
  ];
  assert.deepEqual(ending({ met, again: met[0] }, who), {
    title: '오후 1시에 끝났습니다',
    text: '갑2 주인은 갑그룹입니다. 오전 7시 갑1 문에서 이미 만났습니다.',
  });
  const twice = [met[0], { ...met[1], name: '갑1' }];
  assert.equal(ending({ met: twice, again: twice[0] }, who).text, '오전 7시에 만난 갑1 문을 또 두드렸습니다.');
  assert.equal(ending({ met }, who).title, '오후 1시까지 왔습니다');
});

test('문은 늘 여섯이고, 주인을 확인하지 않은 이름은 쓰지 않는다. AI 마다 먼저 적은 문이 있다', () => {
  const sure = new Set(alone.map(key));
  const shut = new Set(
    read('gone.json')
      .filter((g) => g.k !== '개명')
      .map((g) => key(g.n)),
  );
  for (const name of alone) assert.ok(!find(name, idx), `${name} 은 회사 표에도 있다`);
  for (const { slug, names, n, answers, first } of walks.flatMap((w) => w.hours.flatMap((h) => h.q))) {
    assert.equal(new Set(names).size, 6, slug);
    for (const name of names) {
      assert.ok(find(name, idx) || sure.has(key(name)), `${slug} ${name}`);
      assert.ok(!shut.has(key(name)) && !leave.includes(name), `${slug} ${name}`);
      assert.ok(n[name] > 0 && n[name] <= answers, `${slug} ${name} ${n[name]}/${answers}`);
    }
    const counts = names.map((x) => n[x]);
    assert.deepEqual(
      [...counts].sort((a, b) => b - a),
      counts,
      slug,
    ); // 많이 적힌 차례
    assert.equal(first.length, ais.length, slug);
    names.forEach((name, i) => assert.ok(first.filter((f) => f === i).length <= n[name], `${slug} ${name}`));
  }
});

test('쪽에 적은 확률은 다른 주사위로 다시 셈해도 맞다', () => {
  for (const { id, name, hours } of walks) {
    // 출근하는 날의 놀이는 첫 화면에, 셈한 결과는 /walk/ 에 있다
    const [game, html] = (id === 'work' ? ['', 'walk/'] : [`walk/${id}/`, `walk/${id}/`]).map((at) =>
      fs.readFileSync(`dist/${at}index.html`, 'utf8'),
    );
    const { homes } = JSON.parse(game.match(/<script type="application\/json" id="d">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(homes, homesOf(hours));
    const night = (choose) => odds((i) => path(hours, 'x' + i * 7), homes, 20000, choose).ends.at(-1) / 200;
    const said = Number(html.match(/아무 문이나 두드리면 100번에 (\d+)번 밤까지 갑니다/)[1]);
    assert.ok(Math.abs(night() - said) < 1.6, `${name} 아무 문 ${night()} ${said}`);
    const lanes = [...html.matchAll(/<b>([^<]+)<\/b><span>밤까지 100번에 (\d+)번<\/span>/g)];
    assert.equal(lanes.length, ais.length, name);
    for (const [, ai, n] of lanes) {
      const mine = night((ask) => favorite(ask, ais.indexOf(ai)));
      assert.ok(Math.abs(mine - n) < 1.6, `${name} ${ai} ${mine} ${n}`);
    }
    // 첫 HTML 에 서 있는 AI 는 첫 질문의 답과 같다
    const [{ ask }] = path(hours, 'x');
    ais.forEach((_, ai) => assert.equal(follow([{ t: '07:00', ask }], homes, ai).met[0]?.name, favorite(ask, ai)));
  }
});
