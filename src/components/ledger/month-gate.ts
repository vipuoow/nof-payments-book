/** 드라코에게 "카드를 넘겨 줘"를 부탁한다. 넘겨도 될 때 풀리는 Promise, 드라코가 못 하면 null(바로 바꾼다) */
export type Flipper = (dir: -1 | 1) => Promise<void> | null;
export type MonthReq = { href: string; label: string; dir?: -1 | 1 };
/** 드라코가 "넘겨도 돼"를 이 안에 주지 않으면 그냥 바꾼다 */
export const FLIP_WAIT_MS = 900;

/**
 * 달 바꾸기 문지기(설계 달 넘기기 2026-10-16). 달 링크를 누르면 드라코가 먼저 카드를 잡아 끌어내고,
 * "넘겨도 돼"가 오거나 0.9초가 지나면 그때 commit(달 바꾸기)을 부른다.
 * 드라코가 없거나 못 하면, 방향이 없거나 손가락으로 민 것(now)이면 바로 바꾼다.
 * 기다리는 동안 또 누르면 드라코를 다시 부르지 않고 마지막 것으로 바꾼다. 화면 그리기와 무관하다.
 */
export class MonthGate {
  private wait: { req: MonthReq; timer: ReturnType<typeof setTimeout> } | null = null;

  constructor(private readonly commit: (req: MonthReq) => void, private readonly ms = FLIP_WAIT_MS) {}

  go(req: MonthReq, flipper: Flipper | null, now = false) {
    if (this.wait) {
      if (!now) {
        this.wait.req = req;
        return;
      }
      this.cancel();
    }
    const asked = !now && req.dir && flipper ? flipper(req.dir) : null;
    if (!asked) {
      this.commit(req);
      return;
    }
    const w = { req, timer: setTimeout(() => this.finish(w), this.ms) };
    this.wait = w;
    asked.then(() => this.finish(w), () => this.finish(w));
  }

  /** 기다리던 것을 버린다(화면을 떠남) */
  cancel() {
    if (this.wait) clearTimeout(this.wait.timer);
    this.wait = null;
  }

  private finish(w: NonNullable<MonthGate["wait"]>) {
    if (this.wait !== w) return;
    this.cancel();
    this.commit(w.req);
  }
}
