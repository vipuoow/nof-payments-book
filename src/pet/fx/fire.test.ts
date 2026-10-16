import { describe, expect, it } from "vitest";
import type { FxCtx } from "@/pet/character";
import { fireFx } from "./fire";

const p = { x: 0, y: 0 };
const ctx = (t: number, ms: number, pull0?: number): FxCtx => ({ t, u: Math.min(1, t / ms), ms, mouth: p, head: p, body: p, pos: p, start: p, target: null, facing: 1, scale: 1, pull0, img: () => null });
const pull = (fx: string, t: number, ms: number, pull0?: number) => fireFx[fx].bar!(ctx(t, ms, pull0)).pull!;

describe("한도 카드 넘기기 효과(--pet-pull: 카드 너비 비율, +오른쪽)", () => {
  it("card-out: 0에서 시작해 점점 빠르게 카드 너비만큼 나가고, 끝까지 가면 그 자리에 머문다", () => {
    expect(pull("card-out-left", 0, 8000)).toBeCloseTo(0);
    expect(pull("card-out-right", 0, 8000)).toBeCloseTo(0);
    const a = pull("card-out-right", 100, 8000);
    const b = pull("card-out-right", 200, 8000);
    expect(a).toBeGreaterThan(0);
    // 가속: 뒤 구간에 더 많이 간다
    expect(b - a).toBeGreaterThan(a);
    expect(pull("card-out-right", 400, 8000)).toBe(1);
    expect(pull("card-out-right", 7000, 8000)).toBe(1);
    expect(pull("card-out-left", 7000, 8000)).toBe(-1);
  });
  it("card-out: 카드가 들어오던 중이면 그 자리에서 이어서 끌어낸다", () => {
    expect(pull("card-out-left", 0, 8000, 0.3)).toBeCloseTo(0.3);
    expect(pull("card-out-left", 0, 8000, -0.3)).toBeCloseTo(-0.3);
    expect(pull("card-out-left", 400, 8000, 0.3)).toBe(-1);
  });
  it("card-out: 새 달이 너무 늦으면 끝나 갈 때 나간 쪽에서 감속하며 제자리로 돌아온다", () => {
    expect(pull("card-out-right", 7600, 8000)).toBe(1);
    const a = pull("card-out-right", 7750, 8000);
    const b = pull("card-out-right", 7900, 8000);
    expect(a).toBeLessThan(1);
    expect(b).toBeLessThan(a);
    expect(b).toBeGreaterThan(0);
    expect(pull("card-out-right", 8000, 8000)).toBeCloseTo(0);
  });
  it("card-in: 반대쪽(±1)에서 들어와 감속하며 0에 멈춘다", () => {
    expect(pull("card-in-left", 0, 350)).toBe(1);
    expect(pull("card-in-right", 0, 350)).toBe(-1);
    const a = pull("card-in-left", 100, 350);
    expect(1 - a).toBeGreaterThan(a - pull("card-in-left", 200, 350));
    expect(pull("card-in-left", 350, 350)).toBe(0);
    expect(pull("card-in-right", 350, 350)).toBe(0);
  });
});
