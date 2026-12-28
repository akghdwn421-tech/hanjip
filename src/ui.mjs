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
