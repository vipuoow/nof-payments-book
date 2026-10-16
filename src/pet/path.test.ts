import { describe, expect, it } from "vitest";
import { facingFor, flightMs, flightPoint, roamOffset } from "./path";

describe("flightPoint", () => {
  const a = { x: 0, y: 100 };
  const b = { x: 200, y: 100 };
  it("출발과 도착은 정확히 그 자리", () => {
    expect(flightPoint(a, b, 0)).toEqual(a);
    const end = flightPoint(a, b, 1);
    expect(end.x).toBeCloseTo(200);
    expect(end.y).toBeCloseTo(100);
  });
  it("가운데는 위로 둥글게 휜다", () => {
    expect(flightPoint(a, b, 0.5).y).toBeLessThan(100 - 20);
    expect(flightPoint(a, b, 0.5, { arc: 0, wobble: 0 }).y).toBeCloseTo(100);
  });
});

describe("flightMs · facingFor", () => {
  it("거리에 비례하되 너무 짧거나 길지 않게", () => {
    expect(flightMs({ x: 0, y: 0 }, { x: 1, y: 0 })).toBe(350);
    expect(flightMs({ x: 0, y: 0 }, { x: 5000, y: 0 })).toBe(1400);
    expect(flightMs({ x: 0, y: 0 }, { x: 300, y: 0 })).toBeCloseTo(300 / 0.45, 0);
  });
  it("가는 쪽을 본다. 거의 제자리면 보던 쪽 그대로", () => {
    expect(facingFor({ x: 0, y: 0 }, { x: -50, y: 0 }, 1)).toBe(-1);
    expect(facingFor({ x: 0, y: 0 }, { x: 50, y: 0 }, -1)).toBe(1);
    expect(facingFor({ x: 0, y: 0 }, { x: 2, y: 80 }, -1)).toBe(-1);
  });
});

describe("roamOffset", () => {
  const r = { x: 120, y: 70, every: 1800 };
  it("처음과 끝은 원래 자리(0), 그 사이는 좌우·위아래로 넓게 누빈다", () => {
    expect(roamOffset(0, 9000, r)).toEqual({ x: 0, y: 0 });
    const end = roamOffset(1, 9000, r);
    expect(Math.abs(end.x) + Math.abs(end.y)).toBeLessThan(1e-9);
    const pts = Array.from({ length: 200 }, (_, i) => roamOffset(i / 199, 9000, r));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    expect(Math.max(...xs)).toBeGreaterThan(80);
    expect(Math.min(...xs)).toBeLessThan(-80);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(70);
    for (const p of pts) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(r.x);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(r.y);
    }
  });
  it("툭 튀지 않는다: 촘촘한 장면 사이 이동이 작다", () => {
    let prev = roamOffset(0, 9000, r);
    for (let t = 16; t <= 9000; t += 16) {
      const p = roamOffset(t / 9000, 9000, r);
      expect(Math.hypot(p.x - prev.x, p.y - prev.y)).toBeLessThan(12);
      prev = p;
    }
  });
  it("길수록 더 여러 번 왕복한다(짧아도 한 번은)", () => {
    const turns = (ms: number) => {
      let n = 0;
      let prev = 0;
      for (let i = 1; i <= 400; i++) {
        const p = roamOffset(i / 400, ms, r).x - roamOffset((i - 1) / 400, ms, r).x;
        if (prev && Math.sign(p) !== Math.sign(prev)) n++;
        if (p) prev = p;
      }
      return n;
    };
    expect(turns(300)).toBeGreaterThanOrEqual(1);
    expect(turns(9000)).toBeGreaterThan(turns(1800));
  });
});
