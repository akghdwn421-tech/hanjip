// 휴대폰 뒷면을 똑똑 두드리면 알아챈다. 마이크는 쓰지 않고 움직임 값만 보며, 값은 화면 밖으로 나가지 않는다

/** 놀이를 하는 동안: 지하철의 흔들림을 두드림으로 듣지 않는다 */
export const PLAY = { floor: 0.6, ratio: 4.6 };
/** 묻지 않고 바로 듣는 안드로이드의 첫 화면: 첫 문이 열릴 때까지는 또렷한 두드림만 듣는다 */
export const CAREFUL = { floor: 0.9, ratio: 5.5, table: true, later: PLAY };

const WAIT = 600; // 두 번째 '똑'을 기다리는 시간(ms)
const BRISK = 300; // 이보다 빨리 이어진 둘은 걸음일 리 없다
const STEP = 1300; // 걸음이 멎고 이만큼 지나야 다시 듣는다

/**
 * 움직임 값을 하나씩 받아 '똑'이면 1, 이어서 '똑똑'이면 2 를 준다. 아니면 0.
 * 손에 든 폰을 두드리면 한 번 튀고 잠깐 출렁인다. 조용하다가 갑자기 튄 것만 두드림이고 뒤따르는 출렁임은 아니다.
 */
export class Knocks {
  constructor(how = {}) {
    Object.assign(this, { floor: 0.6, ratio: 4, ...how });
    this.noise = 0.2; // 평소 떨림
    this.pace = 17; // 값이 오는 사이(ms)
    this.recent = []; // 방금 지나간 값들이 튄 크기
    this.first = this.second = 0; // 두드린 시각
    this.deaf = -1e9; // 이때까지는 듣지 않는다
  }
  /** 화면을 누르는 진동을 두드림으로 잘못 듣지 않게 잠깐 귀를 막는다 */
  mute(until) {
    this.deaf = Math.max(this.deaf, until);
    this.first = this.second = 0;
    this.walking = false;
  }
  /** 요 몇 밀리초 사이에 가장 크게 튄 값 */
  loudest(at, within) {
    return this.recent.reduce((most, [when, jump]) => (at - when < within ? Math.max(most, jump) : most), 0);
  }
  add(at, x, y, z) {
    const { before, when } = this;
    this.before = [x, y, z];
    this.when = at;
    if (!before) return 0;
    // 화면이 잠깐 멈춰 값이 빠졌으면 그 사이의 차이는 두드림인지 알 수 없다
    const missed = at - when > this.pace * 3;
    this.pace += (Math.min(at - when, 100) - this.pace) * 0.05;
    if (missed) return 0;
    const jump = Math.hypot(x - before[0], y - before[1], z - before[2]);
    const limit = Math.max(this.floor, this.noise * this.ratio); // 평소 떨림보다 또렷한 것만
    const loud = jump > limit;
    this.noise += (Math.min(jump, limit) - this.noise) * (loud ? 0.02 : 0.06);
    const sudden = loud && jump > this.loudest(at, 80) * 1.5; // 출렁이던 끝이 아니라 새로 튀었다
    this.recent = [...this.recent.filter(([t]) => at - t < 80), [at, jump]];
    if (at < this.deaf) {
      if (this.walking && loud) this.deaf = at + STEP;
      return 0;
    }
    if (this.second) return this.settle(at, jump);
    const straight = Math.abs(z - before[2]) > jump * 0.7; // 뒷면을 두드리면 앞뒤로 튄다
    const since = at - this.first;
    if (!sudden || !straight || since < 85) return 0;
    if (since > WAIT) {
      this.first = at;
      return 1;
    }
    this.second = at;
    this.peak = jump;
    this.calm = false;
    return 0;
  }
  /** 두 번째 '똑' 뒤에 가라앉으면 똑똑이다. 튄 채로 이어지면 흔들기, 같은 사이로 셋째가 이어지면 걸음이다 */
  settle(at, jump) {
    const past = at - this.second;
    const gap = this.second - this.first;
    if (past < 60) this.peak = Math.max(this.peak, jump);
    if (past < 90) return 0;
    this.calm ||= this.loudest(at, 75) < this.peak / 2;
    if (!this.calm) {
      if (past > 200) this.mute(at + 220);
      return 0;
    }
    if (gap > BRISK && past < gap * 1.25) {
      if (jump > this.peak * 0.4) {
        this.mute(at + STEP);
        this.walking = true;
      }
      return 0;
    }
    this.mute(at + 220);
    const [x, y, z] = this.before;
    if (this.table && z > 9.4 && Math.hypot(x, y) < 1) return 0; // 책상에 내려놓으며 튄 것이다
    Object.assign(this, this.later);
    return 2;
  }
}

/** 두드려 볼 만한 기기인지: 손가락으로 쓰고 움직임을 아는 기기 */
export const canFeel = () => 'DeviceMotionEvent' in window && matchMedia('(pointer: coarse)').matches;

/** 움직임 값을 보려면 먼저 허락을 받아야 하는 기기인지 (아이폰) */
export const asks = () => typeof DeviceMotionEvent.requestPermission === 'function';

/**
 * 듣기 시작한다. 아이폰은 여기서 허락을 묻는다. 단추를 누른 자리에서 불러야 한다.
 * 'on' 듣는 중, 'denied' 허락하지 않음, 'silent' 움직임 값이 오지 않는 브라우저
 */
export async function listen(onKnock, how) {
  try {
    const answer = await DeviceMotionEvent.requestPermission?.();
    if (answer === 'denied') return 'denied';
  } catch {
    return 'denied';
  }
  const ear = new Knocks(how);
  return new Promise((done) => {
    const timer = setTimeout(() => done('silent'), 900);
    addEventListener('devicemotion', ({ accelerationIncludingGravity: a, timeStamp }) => {
      if (a?.z == null) return;
      clearTimeout(timer);
      done('on');
      const hits = ear.add(timeStamp, a.x, a.y, a.z);
      if (hits === 2) ear.mute(timeStamp + 900); // 문이 열리는 동안의 떨림은 듣지 않는다
      if (hits) onKnock(hits);
    });
    // 화면을 누르거나 밀 때의 흔들림은 두드림이 아니다
    for (const kind of ['pointerdown', 'pointerup', 'scroll']) {
      addEventListener(kind, (event) => ear.mute(event.timeStamp + 320), { capture: true, passive: true });
    }
  });
}
