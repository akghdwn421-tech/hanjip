// 휴대폰 뒷면을 똑똑 두드리면 알아챈다. 마이크는 쓰지 않고 움직임 값만 보며, 값은 화면 밖으로 나가지 않는다

/** 놀이를 하는 동안: 지하철의 흔들림을 두드림으로 듣지 않는다 */
export const PLAY = { floor: 0.8, ratio: 4.6 };
/** 묻지 않고 바로 듣는 안드로이드의 첫 화면: 첫 문이 열릴 때까지는 또렷한 두드림만 듣는다 */
export const CAREFUL = { floor: 1.1, ratio: 5.5, table: true, later: PLAY };

/**
 * 움직임 값을 하나씩 받아 '똑'이면 1, 이어서 '똑똑'이면 2 를 준다. 아니면 0.
 * 두드림은 앞뒤로 튀었다가 바로 가라앉는다. 걷기는 천천히 바뀌고, 흔들기는 튄 채로 이어진다.
 */
export class Knocks {
  constructor(how = {}) {
    Object.assign(this, { floor: 0.6, ratio: 4, gap: 620, fade: 45, shake: 0.65, along: 0.7, ...how });
    this.noise = 0.2; // 평소 떨림
    this.pace = 17; // 값이 오는 사이(ms)
    this.tail = 0; // 앞선 두드림이 남긴 울림
    this.busy = 0; // 요즘 튄 비율. 흔드는 중이면 1 에 가깝다
    this.first = this.second = 0; // 두드린 시각
    this.deaf = -1e9; // 이때까지는 듣지 않는다
  }
  /** 화면을 누르는 진동을 두드림으로 잘못 듣지 않게 잠깐 귀를 막는다 */
  mute(until) {
    this.deaf = Math.max(this.deaf, until);
    this.first = this.second = 0;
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
    const limit = Math.max(this.floor, this.noise * this.ratio);
    const rest = this.tail * Math.exp((when - at) / this.fade);
    this.tail = Math.max(jump, rest);
    const loud = jump > limit;
    this.busy += (loud - this.busy) * 0.09;
    if (!loud) this.noise += (jump - this.noise) * 0.06;
    if (at < this.deaf) return 0;
    if (this.busy > this.shake) {
      this.first = this.second = 0;
      return 0;
    }
    if (this.second) {
      if (at - this.second < 90) return 0; // 흔들기의 시작일 수 있어 잠깐 더 본다
      this.mute(at + 220);
      if (this.table && z > 9.4 && Math.hypot(x, y) < 1) return 0; // 책상에 내려놓으며 튄 것이다
      Object.assign(this, this.later);
      return 2;
    }
    const straight = Math.abs(z - before[2]) > jump * this.along; // 뒷면을 두드리면 앞뒤로 튄다
    const since = at - this.first;
    if (!loud || !straight || jump < rest * 1.6 || since < 85) return 0;
    if (since <= this.gap) {
      this.second = at;
      return 0;
    }
    this.first = at;
    return 1;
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
