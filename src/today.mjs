// 오늘의 골목을 고르고, 며칠째 맞혔는지 이 브라우저에 적어 둔다
import { hash } from './doors.mjs';
import { runs } from './keep.mjs';
import { $, load, share, why } from './ui.mjs';

/** 한국 날짜 */
export const kst = (now = Date.now()) => new Date(now + 9 * 3600e3).toISOString().slice(0, 10);
/** 날짜를 하루에 1씩 커지는 수로 */
const nth = (date) => Math.round(Date.parse(date) / 864e5);
export const order = (slugs) => [...slugs].sort((a, b) => hash('day ' + a) - hash('day ' + b));
export const pick = (days, date) => days[nth(date) % days.length];
export const dayText = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;

/**
 * 쪽은 하루에 한 번 만들지 않으므로, 날짜가 바뀌었으면 오늘 골목의 장면을 그 골목 쪽에서 가져와 바꿔 끼운다.
 * 바뀐 자료를 돌려준다. 받지 못하면 그대로 두고 다시 받기 단추를 낸다.
 */
export async function bringToday(page) {
  const date = kst();
  $('#day').textContent = dayText(date);
  if (page.day === date) return page;
  const ask = $('#told').textContent;
  $('.scene[data-play]').ariaBusy = 'true'; // 지난 골목이 잠깐 비치지 않게 흐려 둔다
  $('#told').textContent = '오늘 골목을 불러오는 중입니다.';
  try {
    const { days } = await load('/d/now.json', () => {
      $('#told').textContent = '오늘 골목이 느리게 오고 있습니다. 조금만 더 기다려 주세요.';
    });
    const slug = pick(days, date);
    if (slug === page.slug) {
      $('.scene[data-play]').ariaBusy = null;
      $('#told').textContent = ask;
      return { ...page, day: date };
    }
    const response = await fetch(`/q/${slug}/`, { signal: AbortSignal.timeout?.(12000) });
    if (!response.ok) throw new Error(response.status);
    const other = new DOMParser().parseFromString(await response.text(), 'text/html');
    const data = JSON.parse($('#d', other).textContent);
    for (const part of ['.scene[data-play]', '#src']) $(part).replaceWith(document.adoptNode($(part, other)));
    $('#topic').textContent = data.label;
    $('#told').textContent = ask;
    return { ...data, day: date };
  } catch {
    $('.scene[data-play]').ariaBusy = null;
    $('#told').innerHTML =
      `오늘 골목을 불러오지 못해 지난 골목을 보여 드립니다. ${why()} <button class="link" id="again">다시 불러오기</button>`;
    $('#again').onclick = () => location.reload();
    return page;
  }
}

/** 결과를 적어 두고 며칠째인지 보여 준다 */
export function keepScore({ day, label }, judged) {
  const won = judged.kind === 'perfect';
  const { streak, best } = runs.add(day, won);
  $('#streak').textContent = won
    ? `${streak}일째 전부 맞혔습니다.${best > streak ? ` 가장 길게는 ${best}일입니다.` : ''}`
    : '오늘은 다 맞히지 못했습니다. 이어 맞힌 날은 내일부터 다시 셉니다.';
  $('#tell').onclick = () =>
    share(`${dayText(day)} 오늘의 골목(${label}), ${won ? '한집을 전부 맞혔습니다' : '한집을 다 맞히지 못했습니다'}`);
}
