// owners.txt 와 evidence.json 을 합쳐 owners.json 을 만든다.
// 근거 쪽에서 이름을 찾지 못했으면 그 이름은 싣지 않고 무엇을 뺐는지 알려 준다
import fs from 'node:fs';
import { owners } from '../src/table.mjs';

const evidence = JSON.parse(fs.readFileSync('data/evidence.json', 'utf8'));
const table = [];
const dropped = [];
for (const { src, members, ...house } of owners(fs.readFileSync('data/owners.txt', 'utf8'))) {
  const seen = evidence[house.id];
  const found = new Set(Object.values(seen?.page || {}).flat());
  const proven = members.filter((m) => found.has(m.n));
  dropped.push(...members.filter((m) => !found.has(m.n)).map((m) => `${house.id}:${m.n}`));
  if (proven.length < 2) {
    dropped.push(house.id);
    continue;
  }
  table.push({ ...house, src: src.filter((url) => seen.page[url]?.length), checked: seen.date, members: proven });
}
fs.writeFileSync('data/owners.json', JSON.stringify(table, null, 1));
const names = table.reduce((s, o) => s + o.members.length, 0);
console.log(`회사 ${table.length}, 이름 ${names}, 뺀 것 ${dropped.join(', ') || '없음'}`);
