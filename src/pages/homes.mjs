// 회사 하나(/h/)와 이름 하나(/b/)
import { proof } from '../bits.mjs';
import { escape as esc, josa, key, ro } from '../core.mjs';
import { cast } from '../doors.mjs';
import { house } from '../houses.mjs';
import { linkOf, old, oldOf, owners, recordOf, site, slugOf, WEEK } from './context.mjs';
import { alleysWith, bars, openUnit, signs } from './parts.mjs';

/** 이 회사 문을 모두 연 집 */
export function building(owner, names, href = '') {
  const look = cast([{ id: owner.id, names }]);
  // 한 쪽에 집을 여럿 세워도 벽지 무늬가 섞이지 않게 집마다 다른 번호를 쓴다
  const doors = names.map((n, i) => openUnit(n, owner.id + i, look, linkOf(n)));
  const inner = house({ id: owner.id, name: owner.name, n: names.length, no: 0, href, inner: doors.join('') });
  return `<div class="scene gathered" style="--m:${Math.max(3, names.length)}"><div class="homes">${inner}</div></div>`;
}

function company(owner) {
  const names = owner.members.map((m) => m.n);
  const heard = site.homes[owner.id];
  const here = alleysWith((n) => names.includes(n));
  return {
    url: `/h/${owner.id}/`,
    title: `${owner.name} 브랜드 ${names.length}개`,
    desc: `${names.join(', ')}. 모두 ${owner.name} 집입니다. 근거와 확인 날짜를 함께 적었습니다.`,
    og: `/og/h-${owner.id}.png`,
    share: {
      title: `${owner.name} 집`,
      names: names.slice(0, 6),
      houses: [{ id: owner.id, names: names.slice(0, 6) }],
      open: true,
    },
    body: `<section class="first"><h1>${esc(owner.name)} 집</h1><p class="lead">${esc(owner.what)}. 확인한 이름 ${names.length}개입니다. ${proof(owner)}</p></section>
${building(owner, names)}
${
  heard
    ? `<section><h2>AI 답 ${heard.answers}개에 이 집 이름이 나왔습니다</h2><p class="lead">질문 ${heard.questions}개의 답에서 이름마다 센 수입니다.</p>${bars(heard.names)}<p class="src">수를 누르면 GenRank.com의 이름별 기록이 열립니다 (${WEEK} 측정). 회사로 묶은 수는 이 사이트의 계산입니다.</p></section>`
    : ''
}
${here.length ? `<section><h2>이 집 이름이 나온 골목</h2>${signs(here)}</section>` : ''}`,
  };
}

function brand(owner, name) {
  const rest = owner.members.map((m) => m.n).filter((n) => n !== name);
  const count = site.homes[owner.id]?.names[name];
  const here = alleysWith((n) => n === name);
  const was = oldOf(name) || old.find((g) => g.k === '개명' && key(g.now) === key(name));
  const record = recordOf(name);
  const siblings = `${josa(rest.join(', '), '이', '가')} 같은 집 문입니다.`;
  return {
    url: `/b/${slugOf(name)}/`,
    title: `${josa(name, '과', '와')} 같은 회사 브랜드: ${rest.slice(0, 4).join(', ')}`,
    desc: `${josa(name, '은', '는')} ${owner.name} 집입니다. ${siblings}`,
    og: `/og/h-${owner.id}.png`,
    trail: [[owner.name, `/h/${owner.id}/`]],
    body: `<section class="first"><h1>${esc(josa(name, '은', '는'))} ${esc(owner.name)} 집</h1><p class="lead">${esc(siblings)} ${proof(owner)}</p>${was ? `<p class="box">${esc(was.title)}. <a href="${was.href}">자세히 보기</a></p>` : ''}</section>
${building(owner, [name, ...rest], `/h/${owner.id}/`)}
${count ? `<section><h2>AI 답 ${count}개가 ${esc(josa(name, '을', '를'))} 적었습니다</h2>${here.length ? signs(here) : '<p class="lead">여섯 곳 안에 든 골목은 없습니다.</p>'}<p class="src">출처: ${record ? `<a href="${record}">GenRank.com의 ${esc(name)} 기록</a>` : 'GenRank.com'} (${WEEK} 측정)</p></section>` : ''}
<section><h2>다른 이름과 같이 세어 보기</h2><p class="lead">비교하는 곳을 더 넣으면 몇 회사인지 세어 드립니다.</p><div class="bs"><a class="btn line" href="/check/?n=${encodeURIComponent([name, rest[0]].join(','))}">${esc(ro(name))} 시작하기</a></div></section>`,
  };
}

export const companies = () => owners.map(company);
export const brands = () => owners.flatMap((o) => o.members.map((m) => brand(o, m.n)));
