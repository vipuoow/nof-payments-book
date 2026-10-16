import type { Pt } from "./path";

/** 부품별 스프링: k 굳기(1/s²), damp 흔들림 줄어듦(1/s), gain 몸 속도(px/s)당 기울 각도(도), gainY 세로 속도용, max 최대 각도 */
export type FollowSpec = Record<string, { k: number; damp: number; gain: number; gainY?: number; max: number }>;

const STEP = 4; // ms, 나눠서 계산(안정)
const MAX_DT = 64; // 앱을 나갔다 오면 큰 간격이 온다 — 이보다 크게는 계산하지 않는다

const JUMP_PX = 60; // 한 번에 이보다 멀리 옮겨 갔으면 움직임이 아니라 순간이동으로 본다

type Axis = { x: number; v: number };
/** 가로 속도로 생긴 회전(h, 몸이 뒤집히면 같이 뒤집힘)과 세로 속도로 생긴 회전(v, 화면 기준 그대로) */
export type Swing = { h: Record<string, number>; v: Record<string, number> };

/**
 * 따라오는 움직임(설계 고침 5장): 몸(기준점)이 움직인 속도의 반대쪽으로 부품이 늦게 따라 돌고, 멈추면 출렁이며 0으로.
 * 순수 계산. 엔진이 매 장면 step을 불러 부품 회전에 더한다.
 */
export class Follow {
  private s: Record<string, { h: Axis; v: Axis }> = {};
  private last: Pt | null = null;

  constructor(private readonly spec: FollowSpec) {
    this.reset();
  }

  reset() {
    this.s = Object.fromEntries(Object.keys(this.spec).map((id) => [id, { h: { x: 0, v: 0 }, v: { x: 0, v: 0 } }]));
    this.last = null;
  }

  /** 순간이동(자리 바꿈 등): 다음 장면에 속도로 치지 않도록 기준 자리만 새로 잡는다 */
  reseed(pos: Pt) {
    this.last = pos;
  }

  step(dtMs: number, pos: Pt): Swing {
    const dt = Math.min(Math.max(dtMs, 0), MAX_DT);
    const prev = this.last ?? pos;
    this.last = pos;
    if (dt === 0) return this.values();
    const dx = pos.x - prev.x;
    const dy = pos.y - prev.y;
    // 오래 쉬었다 왔거나 한 번에 멀리 뛴 경우는 속도를 주지 않는다(스프링만 이어서 계산)
    const jumped = dtMs > MAX_DT || Math.hypot(dx, dy) > JUMP_PX;
    const vx = jumped ? 0 : (dx / dt) * 1000; // px/s
    const vy = jumped ? 0 : (dy / dt) * 1000;
    for (const [id, p] of Object.entries(this.spec)) {
      const st = this.s[id];
      const gh = -vx * p.gain;
      const gv = -vy * (p.gainY ?? 0);
      // 합이 max를 넘지 않게 목표를 함께 줄인다
      const total = Math.abs(gh + gv);
      const k = total > p.max ? p.max / total : 1;
      integrate(st.h, gh * k, p, dt);
      integrate(st.v, gv * k, p, dt);
    }
    return this.values();
  }

  settled(): boolean {
    return Object.values(this.s).every((st) => [st.h, st.v].every((a) => Math.abs(a.x) < 0.05 && Math.abs(a.v) < 0.5));
  }

  private values(): Swing {
    const h: Record<string, number> = {};
    const v: Record<string, number> = {};
    for (const [id, st] of Object.entries(this.s)) {
      h[id] = Math.abs(st.h.x) < 1e-3 ? 0 : st.h.x;
      v[id] = Math.abs(st.v.x) < 1e-3 ? 0 : st.v.x;
    }
    return { h, v };
  }
}

function integrate(a: Axis, goal: number, p: FollowSpec[string], dt: number) {
  for (let t = 0; t < dt; t += STEP) {
    const h = Math.min(STEP, dt - t) / 1000;
    a.v += (p.k * (goal - a.x) - p.damp * a.v) * h;
    a.x = clamp(a.x + a.v * h, p.max);
  }
}

const clamp = (x: number, m: number) => Math.max(-m, Math.min(m, x));
