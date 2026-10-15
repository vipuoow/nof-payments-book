import { ease } from "./anim";

export type Pt = { x: number; y: number };

/**
 * ③ 비행 경로(설계 드라코 4-1): 위로 둥글게 휘는 곡선 + 살짝 흔들림(양 끝에서는 0). u(0~1) → 자리.
 * arc: 거리 대비 휘는 정도(0이면 직선), wobble: 흔들림 폭(px).
 */
export function flightPoint(from: Pt, to: Pt, u: number, opts: { arc?: number; wobble?: number } = {}): Pt {
  const arc = opts.arc ?? 0.35;
  const wobble = opts.wobble ?? 4;
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const cx = (from.x + to.x) / 2;
  const cy = (from.y + to.y) / 2 - dist * arc;
  const e = ease("inOut", u);
  const a = (1 - e) * (1 - e);
  const b = 2 * (1 - e) * e;
  const c = e * e;
  const w = Math.sin(u * Math.PI * 3) * wobble * Math.sin(u * Math.PI);
  return { x: a * from.x + b * cx + c * to.x, y: a * from.y + b * cy + c * to.y + w };
}

/** 나는 시간: 초당 약 450px, 0.35~1.4초 */
export function flightMs(from: Pt, to: Pt): number {
  return Math.min(1400, Math.max(350, Math.hypot(to.x - from.x, to.y - from.y) / 0.45));
}

/** 가는 쪽을 본다(1 오른쪽, -1 왼쪽). 거의 제자리면 보던 쪽 그대로 */
export function facingFor(from: Pt, to: Pt, current: 1 | -1): 1 | -1 {
  const dx = to.x - from.x;
  return Math.abs(dx) < 4 ? current : dx > 0 ? 1 : -1;
}
