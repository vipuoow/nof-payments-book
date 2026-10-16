import type { Key } from "./anim";

/** 정해진 씨앗으로 0~1 수열(같은 씨앗이면 같은 떨림 — 테스트와 화면이 같다) */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * 떨림 열쇠: 대략 every ms마다 좌우가 바뀐다. 간격(±30%)과 폭(60~100%)이 조금씩 다르고,
 * decay(기본)면 끝으로 갈수록 잦아든다. 처음과 끝은 0. 이어짐은 곡선(anim.ts)에 맡긴다.
 */
export function wobble(
  ms: number, every: number, amp: number | ((u: number) => number),
  opts: { field?: "rot" | "x"; seed?: number; decay?: boolean } = {},
): Key[] {
  const field = opts.field ?? "rot";
  const decay = opts.decay ?? true;
  const r = rng(opts.seed ?? 1);
  const key = (t: number, v: number): Key => (field === "rot" ? { t, rot: v } : { t, x: v });
  const keys: Key[] = [key(0, 0)];
  let sign = 1;
  for (let t = every * (0.7 + 0.6 * r()); t < ms - every * 0.5; t += every * (0.7 + 0.6 * r())) {
    const u = t / ms;
    const a = (typeof amp === "number" ? amp : amp(u)) * (0.6 + 0.4 * r()) * (decay ? Math.sqrt(1 - u) : 1);
    keys.push(key(Math.round(t), sign * a));
    sign = -sign;
  }
  keys.push(key(ms, 0));
  return keys;
}
