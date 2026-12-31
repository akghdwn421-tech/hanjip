// 브라우저에서 함께 쓰는 작은 도구
export const $ = (selector, root = document) => root.querySelector(selector);
/** 움직임을 줄여 달라고 해 둔 기기 */
export const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const glide = calm ? 'auto' : 'smooth';
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function toast(text) {
  $('.toast')?.remove();
  const box = document.createElement('div');
  box.className = 'toast';
  box.role = 'status';
  box.textContent = text;
  document.body.append(box);
  setTimeout(() => box.remove(), 2200);
}

export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea'); // 카톡 안 브라우저처럼 권한이 없는 곳
    area.value = text;
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
  toast('복사했습니다');
}

/** 공유 창을 띄우고, 없으면 주소까지 복사한다 */
export async function share(text, url = location.href) {
  if (navigator.share) {
    try {
      await navigator.share({ title: text, text, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  copy(`${text}\n${url}`);
}

/** 앱 안에서 열린 브라우저. 파일을 내려받지 못한다 */
const INSIDE = /KAKAOTALK|NAVER\(|Instagram|FBAN|FBAV|\bLine\//i;

/**
 * 그림을 내보내는 단추를 켠다. 공유 창이 파일을 받으면 보내고, 아니면 저장한다.
 * 저장도 안 되는 앱 안 브라우저에서는 spot 에 그림을 펼쳐 길게 눌러 저장하게 한다
 */
export function picture(button, spot, canvas, blob, { name, alt }) {
  const file = new File([blob], name, { type: 'image/png' });
  const send = navigator.canShare?.({ files: [file] });
  const inside = !send && INSIDE.test(navigator.userAgent);
  button.textContent = send ? '그림 보내기' : inside ? '그림 보기' : '그림 저장';
  button.hidden = false;
  button.onclick = async () => {
    if (send) return navigator.share({ files: [file] }).catch(() => {});
    if (inside) {
      const image = Object.assign(new Image(), { src: canvas.toDataURL('image/png'), alt });
      const note = Object.assign(document.createElement('figcaption'), {
        textContent: '그림을 길게 누르면 저장할 수 있습니다.',
      });
      spot.replaceChildren(image, note);
      spot.hidden = false;
      return spot.scrollIntoView({ block: 'start', behavior: glide });
    }
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('그림을 저장했습니다');
  };
}

/**
 * 자료 파일을 받는다. 3초가 지나도 오지 않으면 slow 를 불러 느리다고 알리고,
 * 12초가 지나거나 끊기면 오류를 던져 화면이 다시 받기 단추를 보이게 한다
 */
export async function load(path, slow = () => {}) {
  const timer = setTimeout(slow, 3000);
  try {
    const response = await fetch(path, { signal: AbortSignal.timeout?.(12000) });
    if (!response.ok) throw new Error(`${path} ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
/** 받지 못한 까닭 */
export const why = () => (navigator.onLine === false ? '인터넷 연결이 끊겨 있습니다.' : '인터넷 연결을 확인해 주세요.');
