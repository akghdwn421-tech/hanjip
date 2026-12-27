// AI 답 원문에서 이미 없어진 이름(폐업, 합침, 개명)을 찾는다. 목록과 근거는 data/gone.json 에 있다.
import { day, josa, ro } from './core.mjs';

/** 표에 적은 찾는 말. iOS 16.3 이하는 앞말 조건 (?<!…) 을 몰라서, 그때는 그 조건만 떼고 쓴다 */
export function pattern(source) {
  try {
    return new RegExp(source);
  } catch {
    return new RegExp(source.replace(/\(\?<[!=][^)]*\)/g, ''));
  }
}

/** 링크와 꾸밈 기호를 걷어 낸 본문. 링크 제목은 남이 쓴 글이라 AI 가 적은 말로 치지 않는다 */
export const body = (text) =>
  String(text || '')
    .replace(/!?\[(?:[^\[\]]|\[[^\]]*\])*\]\(https?:[^)\s]*\)/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\[[\d,\s]+\]|\(\s*\)/g, ' ')
    .replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, '')
    .replace(/[*#`]+/g, '')
    .replace(/[^\S\n]+/g, ' ');

/**
 * 없어진 이름 하나를 답 전부에서 찾는다.
 * answers: [{ slug, question, model, text }]
 * said 는 그 이름을 적은 답, knew 는 그 가운데 바뀐 사실까지 적은 답이다.
 */
export function look(item, answers) {
  const name = pattern(item.find);
  const known = pattern(item.knew);
  const said = answers.filter((a) => (!item.only || a.question.includes(item.only)) && name.test(a.text));
  return { said, knew: said.filter((a) => known.test(a.text)) };
}

/** 그 이름이 나온 문장. 화면에 근거로 보인다. 문장이 길면 이름이 있는 데서 자른다 */
export function quote(item, text, size = 78) {
  const name = pattern(item.find);
  const line = text.split('\n').find((l) => name.test(l)) || '';
  const flat = line
    .replace(/^\s*(?:[-•]|\d+[.)])\s*/, '')
    .replace(/^\s*\|\s*|\s*\|\s*$/g, '')
    .replace(/\s*\|\s*/g, ', ')
    .replace(/\s+([,.:)])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const sentence =
    flat
      .replace(/([다요]\.)\s+/g, '$1\n')
      .split('\n')
      .find((s) => name.test(s)) || flat;
  if (sentence.length <= size) return sentence;
  const at = sentence.search(name);
  const from = at > 26 ? sentence.lastIndexOf(' ', at - 8) + 1 : 0;
  const cut = sentence.slice(from, from + size);
  const end = from + size < sentence.length ? cut.replace(/\s\S*$/, '') + ' …' : cut;
  return (from ? '… ' : '') + end;
}

/** 근거로 보일 문장의 점수: 온전한 문장, 권하는 문장일수록 높다 */
export const clarity = (text) =>
  (/^…/.test(text) ? 0 : 2) +
  (/[다요]\.$/.test(text) ? 2 : 0) +
  (/추천|보세요|좋|꼽|무난|강점|장점|특징|편이|살펴/.test(text) ? 2 : 0) -
  (/…$/.test(text) ? 1 : 0) -
  (/어렵|포함되지|없/.test(text) ? 4 : 0) -
  (/·/.test(text) ? 1 : 0);

const month = (date) => day(date.slice(0, 7));

/**
 * 옛 이름 하나를 화면에 적을 말로 바꾼다. today 가 닫는 날보다 앞이면 '끝냅니다'가 된다.
 * paper 는 문에 붙는 종이, title 은 한 문장, ask 는 AI 에게 다시 물을 때 덧붙일 말이다.
 */
export function notice(item, today) {
  const { n, d, k, now } = item;
  const later = d > today;
  const when = later ? day(d) : month(d);
  const who = josa(n, '은', '는');
  if (k === '개명') {
    return {
      paper: `${ro(now)} 바꿨습니다`,
      title: `${who} ${when} ${ro(now)} 이름을 바꿨습니다`,
      ask: `${who} 이제 ${josa(now, '이니', '니')} 지금 이름으로 적어 줘.`,
      what: item.s,
    };
  }
  if (k === '합침') {
    return {
      paper: `${ro(now)} 합쳤습니다`,
      title: `${who} ${when} ${ro(now)} 합쳐졌습니다`,
      ask: `${who} ${when}에 ${ro(now)} 합쳐졌으니 빼 줘.`,
      what: item.s,
    };
  }
  const event = later ? item.e : item.e.replace('끝냅니다', '끝냈습니다');
  return {
    paper: item.paper,
    title: `${who} ${when} ${event}`,
    ask: `${who} ${when}에 ${event.replace(/습니다$/, '으니').replace(/냅니다$/, '내니')} 빼 줘.`,
    what: later ? item.s : item.after || item.s,
  };
}
