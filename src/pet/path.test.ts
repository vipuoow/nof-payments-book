import { describe, expect, it } from "vitest";
import { spotOf, type Box } from "./anchors";
import { facingFor, flightMs, flightPoint } from "./path";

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

describe("spotOf", () => {
  const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height, right: left + width, bottom: top + height });
  const m = { w: 390, h: 844, limitEnd: box(350, 200, 0, 22), limitCard: box(16, 60, 358, 180) };
  it("한도 막대 끝: 알이 막대 오른쪽 끝 위에 앉는 자리", () => {
    expect(spotOf("limit-end", m)).toEqual({ x: 332, y: 203 });
  });
  it("한도 카드: 오른쪽, 쓴 돈 줄 옆(달 링크와 겹치지 않게)", () => {
    expect(spotOf("limit-card", m)).toEqual({ x: 344, y: 152 });
  });
  it("대기 자리는 화면 맨 위 가운데, 화면 밖 자리는 양옆과 위", () => {
    expect(spotOf("perch", m)).toEqual({ x: 195, y: 44 });
    expect(spotOf("offscreen-left", m)!.x).toBeLessThan(0);
    expect(spotOf("offscreen-right", m)!.x).toBeGreaterThan(390);
    expect(spotOf("offscreen-top", m)!.y).toBeLessThan(0);
  });
  it("화면에 없는 자리는 null", () => {
    expect(spotOf("limit-end", { ...m, limitEnd: null })).toBeNull();
  });
});
