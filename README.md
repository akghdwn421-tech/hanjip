# 알고 보니 한집

https://algoboni-hanjip.vercel.app

**폰이 문입니다. 화면을 누르지 않고 폰 뒤를 똑똑 두드리면, AI가 추천한 문이 열리고 그 이름의 주인 회사가 목소리로 대답합니다.** 한 길에서 같은 회사는 문이 달라도 같은 목소리입니다. 아침 치약부터 야식까지 시간마다 문 여섯 가운데 하나를 두드리며 오늘 하루를 먼저 걸어 보고, 이름이 달라도 한 번 만난 회사를 또 만나면 그 자리에서 끝납니다. 결과는 오늘 몇 시까지 갔는지입니다. 같은 길을 걸은 AI 여섯과 차례를 견줍니다. 길은 0시마다 바뀌고, 같은 날에는 누구나 같은 길입니다.

**친구와 같이 걷기**: 결과를 보내면 글이 "스타벅스와 W컨셉이 둘 다 신세계그룹입니다. 오전 11시에 끝났습니다."로 시작합니다. 그 주소를 연 사람의 길에는 내가 고른 문마다 내가 서 있어, 어디서 갈렸는지 보며 걷습니다. 결과는 두 이름의 문이 한 지붕 아래 선 [그림 한 장](docs/card.png)으로도 보냅니다.

**찾은 사실**: AI 답 7,485개 가운데 811개가 한 회사의 이름을 둘 이상 적었고, 그중 **693개에는 같은 회사라고 알아챌 말이 없었습니다.** 주인이 같은 두 곳을 서로 비교해 보라고 적은 답도 있습니다([비교하라더니 한집](https://algoboni-hanjip.vercel.app/versus/)).

> 마음에 드는 호텔을 찾았다면 **아고다**, **부킹닷컴**, 네이버 예약 등을 한 번씩 교차 비교해 보세요. (Gemini 3.5 Flash-Lite)
>
> 둘 다 부킹홀딩스 집입니다.

**쓰는 사람과 순간**: 아침마다 AI에게 살 것을 물어보는 직장인이 지하철에서 오늘 길을 한 판 걷습니다. 견적이나 예약을 비교하기 직전에도 엽니다. 이사할 집을 찾으며 직방과 호갱노노로 시세를 견주려는 사람(호갱노노도 직방 집), 여행 전날 밤 숙소 앱 여섯 개를 번갈아 여는 사람(실제로는 다섯 곳), 선팅 견적을 셋 받으려는 사람(브이쿨, 후퍼옵틱, 루마는 셋 다 이스트만)입니다.

![휴대폰 다섯 장면: '똑똑'이 붙은 문이 선 첫 화면, 폰 뒤를 두드려 문이 열리고 주인이 대답한 때, 같은 회사를 또 만나 끝난 때, 걸은 날에 불이 켜진 이번 주 길, 숙박 예약 앱 여섯 곳이 다섯 집으로 모인 때](docs/phone.png)

## 폰 두드리기

앱도 마이크도 쓰지 않습니다. 움직임 센서의 값이 앞뒤로 짧게 두 번 튀면 '똑똑'입니다. 안드로이드는 열자마자 듣고, 아이폰은 단추를 한 번 누르면 듣습니다. 센서가 없으면 문을 누릅니다.

```js
// src/tap.mjs 에서
const limit = Math.max(this.floor, this.noise * this.ratio); // 평소 떨림보다 또렷한 것만
const sudden = loud && jump > this.loudest(at, 80) * 1.5; // 출렁이던 끝이 아니라 새로 튀었다
const straight = Math.abs(z - before[2]) > jump * 0.7; // 뒷면을 두드리면 앞뒤로 튄다
```

시험은 두드린 뒤 폰이 손 안에서 출렁이는 것까지 셈해 만든 센서 값으로 합니다(`tests/phone.mjs`). 그 값으로 똑똑 2,000번 가운데 1,989번이 열리고, 한 번만 두드린 1,200번에는 열리지 않습니다. 셈해 만든 걷기, 지하철, 흔들기 40분씩에도 저절로 열리지 않습니다.

## 모양과 휴대폰

타일 담, 나무문, 파란 길 표지판에 간판 글씨(도현)입니다. 문과 사람은 그림 파일이 아니라 코드로 그린 SVG이고, 하늘빛은 시각에 맞춰 바뀝니다. 열네 쪽을 폭 여섯에서 열어 잰 값입니다(`scripts/widths.py`, px). 가로 넘침은 어느 폭에서도 0입니다.

| 화면 폭 | 320 | 360 | 390 | 412 | 768 | 1280 |
|---|---|---|---|---|---|---|
| 한 줄에 놓는 문, 문 너비 | 3개, 70 | 3개, 83 | 3개, 93 | 3개, 101 | 6개, 89 | 6개, 114 |
| 가장 낮은 단추 | 44 | 44 | 44 | 44 | 44 | 44 |
| 가장 작은 글자 | 12.5 | 12.5 | 12.5 | 12.5 | 13 | 13 |

```css
/* src/first.css, src/scene.css 에서. 쪽마다 HTML 안의 <style> 에 들어갑니다 */
:root  { --ink: #2b2420; --sub: #6a5f55; --line: #e4ddd2; --red: #d8432f; --sign: #1d5fa8 }
body   { background: #fff; font: 400 16px/1.65 'Pretendard Variable'; word-break: keep-all }
h1     { font: 400 clamp(27px, 7.2vw, 44px)/1.2 DoHyeon }
.scene { background: #ded4c4; --c: min(var(--m), 3); --g: 12px;  /* 휴대폰은 한 줄에 문 셋 */
         --u: min(128px, calc((100vw - 86px - (var(--c) - 1) * var(--g)) / var(--c))) }
.btn   { min-height: 50px; padding: 0 22px; border-radius: 4px; font-size: 17px }
@media (min-width: 700px) { .scene { --c: min(var(--m), 6); --g: 18px } }  /* PC는 한 줄에 여섯 */
```

## 못 찾을 때, 느릴 때, 끊겼을 때

![휴대폰 네 장면: 아는 이름이 없는 글을 넣은 때, 회사 표가 느리게 오는 때, 끊겨서 '다시 불러오기'가 나온 때, 표에 없는 이름이 단독주택으로 선 때](docs/states.png)

```js
// src/check.mjs 에서. load() 는 src/ui.mjs 에 있고 자료를 받는 쪽이 모두 씁니다
const data = await load('/d/names.json', () => { // 3초가 지나면
  status.textContent = '회사 표가 느리게 오고 있습니다. 조금만 더 기다려 주세요.';
});
// 12초가 지나거나 끊기면
status.innerHTML = `회사 표를 불러오지 못했습니다. ${why()} <button class="link" id="retry">다시 불러오기</button>`;
// 붙여 넣은 글에 아는 이름이 없으면
status.textContent = '아는 이름을 찾지 못했습니다. 이름만 쉼표로 적어 주시거나 아래 칸에 하나씩 넣어 주세요.';
```

표에 없는 이름은 '단독주택'으로 세우고 확인된 이름이 없다고 적습니다(`src/result.mjs`). 오늘의 골목을 받지 못하면 지난 골목을 대신 엽니다(`src/today.mjs`). 받는 쪽은 API 한도(429)와 중단(503)에서 `Retry-After` 만큼 쉬고 저장한 데서 이어 받습니다(`scripts/api.mjs`).

## 돌리기

Node 20 이상이면 됩니다. 설치할 꾸러미가 없고, 만들기와 시험에는 키가 필요 없습니다.

```sh
npm run build                # data/site.json 으로 dist/ 를 만듭니다 (쪽 2,065개)
npm test                     # 계산, 놀이, 두드림, 받기, 만들어진 쪽 검사
cp .env.example .env.local   # 새 주를 받을 때만: GENRANK_API_KEY 를 넣습니다
npm run refresh              # 새 주가 있으면 받아서 계산하고 쪽을 다시 만듭니다
```

## 쓴 API 경로

GenRank.com API v2 를 `scripts/api.mjs` 와 `scripts/fetch.mjs` 가 읽어 저장합니다. 브라우저는 API 를 부르지 않고, 키는 `.env.local` 에만 있습니다.

| 경로 | 쓰임 |
|---|---|
| `GET /questions/results?slugs=` | 질문마다 AI가 적은 이름, 차례, 답 원문. 문 여섯 개, AI마다 여섯 가운데 먼저 적은 문, 답마다 센 회사 수, 같은 회사라고 알려 준 답, 비교하라는 문장, 옛 이름이 모두 여기서 나옵니다 |
| `GET /categories/{key}/questions` | 분야의 질문 목록 |
| `GET /models`, `GET /runs` | AI 여섯 곳의 이름, 새로 끝난 측정 주가 있는지 |

## 쪽마다 파일 하나, 제목과 공유 그림도 하나씩

질문, 이름, 회사마다 HTML 파일을 따로 만듭니다. 주소를 바로 열어도 글이 들어 있습니다.

```js
// scripts/build.mjs 에서 (pages 는 쪽 2,065개)
for (const page of pages) write(page.url.slice(1) + 'index.html', shell(page, version));
// src/pages/shell.mjs 의 shell() 이 쪽마다 넣는 것
`<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${here}">
 <meta property="og:title" content="${title}"><meta property="og:image" content="${BASE}${og}">`
```

| 주소 | `<title>` | `og:image` |
|---|---|---|
| `/q/travel-booking-best-general/` (질문 208쪽) | 숙박 예약 앱 6곳은 5개 회사 | `/og/q-travel-booking-best-general.png` |
| `/b/jbl/` (이름 1,475쪽) | JBL과 같은 회사 브랜드: 삼성전자, 하만카돈, AKG, 바워스앤윌킨스 | `/og/h-sec.png` |
| `/h/booking/` (회사 312쪽) | 부킹홀딩스 브랜드 7개 | `/og/h-booking.png` |
| `/gone/발란/` (없어진 이름 21쪽) | 발란은 2026년 2월 파산 선고를 받았습니다 | `/og/g-발란.png` |

확인: `curl -s https://algoboni-hanjip.vercel.app/q/travel-booking-best-general/ | grep -E '<title>|og:'`. 제목이나 설명이 겹치거나 공유 그림이 없으면 `tests/site.test.mjs` 가 실패합니다. 공유 그림 588장은 `scripts/og.py` 가 그 쪽의 문을 그려 만듭니다.

## 무엇이 어디에 있나

| 무엇 | 어떻게 되나 | 파일 |
|---|---|---|
| 놀이 | 첫 화면 제목 바로 아래가 문입니다. 끝나면 두 문이 한 지붕 아래 모이고, 그 회사를 빼고 AI에게 다시 물을 문장과 같은 회사 없이 밤까지 가는 길이 나옵니다 | `src/stroll.mjs`, `src/walk.mjs` |
| 다시 오는 날 | 지난 엿새, 오늘, 내일의 문이 나란히 섭니다. 걸은 날에 불이 켜지고 이어 걸은 날을 셉니다 | `src/board.mjs`, `src/keep.mjs` |
| 친구와 같이 걷기 | 주소에 고른 문 번호가 실립니다(`/?r=2026-12-31&d=000004`). 받은 쪽은 친구를 AI 여섯 옆에 세우고 같은 셈으로 걷게 합니다 | `src/walk.mjs` 의 `trace`, `together` |
| 결과 그림 | 끝난 때 브라우저가 문과 집을 SVG로 짜고 캔버스에 글자를 적어 PNG로 만듭니다. 서버로 보내지 않습니다 | `src/card.mjs` |
| 같은 회사라고 알려 준 답 | 같은 회사라는 말, 어느 회사의 브랜드라는 말, 이름마다 붙은 회사 이름을 답 원문에서 찾습니다. 규칙이 놓친 답은 읽고 더했습니다 | `src/ties.mjs`, `data/told.json` |
| GenRank.com 링크와 측정 주 | 질문, 이름, 분야를 누르면 그 기록이 열립니다. 표지판마다 측정 주를 적습니다 | `src/genrank.mjs`, `src/board.mjs` |
| 새 주 | 새 측정이 끝나면 바뀐 답만 받고(`ETag`), 들어온 이름과 빠진 이름을 알려 줍니다 | `scripts/fetch.mjs`, `scripts/derive.mjs` |

## 이번 주에 찾은 것 (2026년 12월 27일 주)

- 한 회사의 이름을 둘 이상 적은 답 811개 가운데 같은 회사라고 알아챌 말이 있는 답은 118개입니다. 직방과 호갱노노, 다나와와 에누리, 아고다와 부킹닷컴처럼 주인이 같은 이름을 비교하라며 적은 문장 9개를 `/versus/` 에 그대로 옮겼습니다.
- 아무 문이나 두드리며 하루를 10만 번 보내 보니, 출근하는 날은 100번에 90번이 밤이 되기 전에 끝났습니다. 여행 가는 날은 50번, 아이와 보내는 날은 44번입니다. 오전 10시 스타벅스와 저녁 7시 피코크가 둘 다 신세계그룹인 식입니다.
- 하루 열한 칸이 전부 롯데그룹일 수도 있습니다. 아침 파스퇴르부터 세븐일레븐, 트레비, 롯데마트, 밤 시그니엘까지 저마다 그 시간의 여섯 문 안에 있습니다(`/day/`).
- AI 답 85개가 없어진 이름을 적었고, 59개는 그 사실을 적지 않았습니다. 2026년 2월에 파산 선고를 받은 발란, 12월에 대한항공으로 합쳐진 아시아나항공이 그렇습니다(`/gone/`).

회사로 묶어 센 수는 이 사이트의 계산이고 GenRank.com의 발표가 아닙니다. 순위는 AI가 답에서 이름을 적은 결과이며 품질 순위가 아닙니다. 회사 312곳과 이름 1,475개의 표(`data/owners.txt`)에는 회사마다 근거로 삼은 주소(공식 자료, 보도, 위키백과)가 있고, `scripts/evidence.py` 가 그 주소를 열어 이름이 실제로 적혀 있는지 대조합니다.

쪽마다 하는 일, 링크, 휴대폰에서 잰 값, 자료와 짜임, 라이선스는 [docs/notes.md](docs/notes.md)에 있습니다.
