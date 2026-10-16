import { describe, expect, it } from "vitest";
import { Follow } from "./follow";

const spec = { tail: { k: 180, damp: 14, gain: 0.04, max: 25 } };

describe("Follow", () => {
  it("몸이 오른쪽으로 움직이면 꼬리는 반대쪽(음수)으로 늦게 돈다", () => {
    const f = new Follow(spec);
    let off = 0;
    for (let i = 0; i <= 30; i++) off = f.step(16, { x: i * 8, y: 0 }).h.tail; // 초당 500px
    expect(off).toBeLessThan(-5);
    expect(off).toBeGreaterThanOrEqual(-25);
  });
  it("멈추면 출렁이다 제자리(0)로 돌아오고 settled가 된다", () => {
    const f = new Follow(spec);
    for (let i = 0; i <= 30; i++) f.step(16, { x: i * 8, y: 0 });
    expect(f.settled()).toBe(false);
    let off = 0;
    for (let i = 0; i < 120; i++) off = f.step(16, { x: 240, y: 0 }).h.tail;
    expect(Math.abs(off)).toBeLessThan(0.05);
    expect(f.settled()).toBe(true);
  });
  it("큰 시간 간격(앱을 나갔다 옴)에도 튀지 않고, reset이면 바로 0", () => {
    const f = new Follow(spec);
    f.step(16, { x: 0, y: 0 });
    const off = f.step(5000, { x: 2000, y: 0 }).h.tail;
    expect(Math.abs(off)).toBeLessThanOrEqual(25);
    f.reset();
    expect(f.step(16, { x: 2000, y: 0 }).h.tail).toBe(0);
    expect(f.settled()).toBe(true);
  });
  it("오래 쉬었다 크게 뛰어도 속도로 치지 않아 꼬리가 튀지 않는다", () => {
    const f = new Follow(spec);
    f.step(16, { x: 0, y: 0 });
    const off = f.step(5000, { x: 300, y: 0 }).h.tail;
    expect(Math.abs(off)).toBeLessThan(2);
    const small = new Follow(spec);
    small.step(16, { x: 0, y: 0 });
    expect(Math.abs(small.step(16, { x: 300, y: 0 }).h.tail)).toBeLessThan(2);
  });
  it("가로·세로 쏠림을 따로 돌려준다", () => {
    const f = new Follow({ w: { k: 200, damp: 13, gain: 0.02, gainY: 0.04, max: 18 } });
    let s = f.step(16, { x: 0, y: 0 });
    for (let i = 1; i <= 10; i++) s = f.step(16, { x: 0, y: i * 8 });
    expect(s.h.w).toBe(0);
    expect(s.v.w).toBeLessThan(0);
  });
});
