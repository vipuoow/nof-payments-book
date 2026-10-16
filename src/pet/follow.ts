import type { Pt } from "./path";

/** 부품별 스프링: k 굳기(1/s²), damp 흔들림 줄어듦(1/s), gain 몸 속도(px/s)당 기울 각도(도), gainY 세로 속도용, max 최대 각도 */
export type FollowSpec = Record<string, { k: number; damp: number; gain: number; gainY?: number; max: number }>;

const STEP = 4; // ms, 나눠서 계산(안정)
const MAX_DT = 64; // 앱을 나갔다 오면 큰 간격이 온다 — 이보다 크게는 계산하지 않는다

/**
 * 따라오는 움직임(설계 고침 5장): 몸(기준점)이 움직인 속도의 반대쪽으로 부품이 늦게 따라 돌고, 멈추면 출렁이며 0으로.
 * 순수 계산. 엔진이 매 장면 step을 불러 부품 회전에 더한다.
 */
export class Follow {
  private s: Record<string, { x: number; v: number }> = {};
  private last: Pt | null = null;

  constructor(private readonly spec: FollowSpec) {
    this.reset();
  }

  reset() {
    this.s = Object.fromEntries(Object.keys(this.spec).map((id) => [id, { x: 0, v: 0 }]));
    this.last = null;
  }

  step(dtMs: number, pos: Pt): Record<string, number> {
    const dt = Math.min(Math.max(dtMs, 0), MAX_DT);
    const prev = this.last ?? pos;
    this.last = pos;
    if (dt === 0) return this.values();
    const vx = ((pos.x - prev.x) / dt) * 1000; // px/s
    const vy = ((pos.y - prev.y) / dt) * 1000;
    for (const [id, p] of Object.entries(this.spec)) {
      const st = this.s[id];
      const goal = clamp(-(vx * p.gain + vy * (p.gainY ?? 0)), p.max);
      for (let t = 0; t < dt; t += STEP) {
        const h = Math.min(STEP, dt - t) / 1000;
        const a = p.k * (goal - st.x) - p.damp * st.v;
        st.v += a * h;
        st.x = clamp(st.x + st.v * h, p.max);
      }
    }
    return this.values();
  }

  settled(): boolean {
    return Object.values(this.s).every((st) => Math.abs(st.x) < 0.05 && Math.abs(st.v) < 0.5);
  }

  private values(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [id, st] of Object.entries(this.s)) out[id] = Math.abs(st.x) < 1e-3 ? 0 : st.x;
    return out;
  }
}

const clamp = (x: number, m: number) => Math.max(-m, Math.min(m, x));
