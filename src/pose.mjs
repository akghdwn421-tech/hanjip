// 폰을 귀에 댔는지 안다. 두드림과 같은 움직임 값만 보며, 값은 화면 밖으로 나가지 않는다
const SMOOTH = 220; // 걸음과 손 떨림을 뭉개는 시간(ms)

const size = (v) => Math.hypot(...v);
/** 두 자세 사이의 각(라디안) */
const between = (a, b) => Math.acos(Math.min(1, a.reduce((sum, v, i) => sum + v * b[i], 0) / size(a) / size(b)));

/** 폰이 귀에 있는지 안다. 얼굴을 보던 화면이 옆을 보게 서면 귀에 댄 것이고, 보던 자세로 돌아오면 뗀 것이다 */
export class Pose {
  up = false;
  /** 움직임 값을 하나씩 받아 귀에 있으면 true 를 준다 */
  add(at, ...pull) {
    const part = this.mean ? 1 - Math.exp((this.when - at) / SMOOTH) : 1;
    this.mean = pull.map((v, i) => (this.mean?.[i] ?? 0) * (1 - part) + v * part);
    this.when = at;
    this.start ??= at;
    if (at - this.start < 250) this.home = this.mean; // 화면을 보던 자세
    const turned = between(this.mean, this.home);
    const flat = Math.abs(this.mean[2]) / size(this.mean); // 화면이 하늘이나 땅을 보는 만큼
    if (this.up ? turned < 0.3 || flat > 0.5 : turned < 0.38 || flat > 0.38) {
      this.from = null;
      this.up = false;
    } else {
      this.from ??= at;
      this.up ||= at - this.from > 120;
    }
    return this.up;
  }
}
