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

/** 돌아다니기: 단계가 도는 동안 원래 자리에서 좌우로 x px, 위아래로 y px 안을 every ms마다 한 바퀴 누빈다 */
export type Roam = { x: number; y: number; every: number };

/**
 * 돌아다니기 자리 차이(u: 단계 진행 0~1, ms: 단계 길이). 처음과 끝은 0에서 부드럽게 시작·멈춰 앞뒤 움직임과 이어진다.
 * 좌우로 줄을 훑으며 위아래로 오르내리는 8자 모양에 작은 엇박을 섞어 기계처럼 보이지 않게 한다
 */
export function roamOffset(u: number, ms: number, r: Roam): Pt {
  const x = Math.min(1, Math.max(0, u));
  const k = Math.max(1, Math.round(ms / r.every));
  const env = ease("inOut", Math.min(1, x / 0.12, (1 - x) / 0.12));
  const a = 2 * Math.PI * k * x;
  return {
    x: r.x * env * (0.8 * Math.sin(a) + 0.2 * Math.sin(3 * a + 1)),
    y: r.y * env * (0.75 * Math.sin(2 * a) + 0.25 * Math.sin(a * 0.5 + 0.6)),
  };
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
