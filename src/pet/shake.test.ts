import { describe, expect, it } from "vitest";
import { wobble } from "./shake";

describe("wobble", () => {
  it("처음과 끝은 0, 좌우가 번갈아 바뀐다", () => {
    const k = wobble(1000, 80, 6);
    expect(k[0]).toMatchObject({ t: 0, rot: 0 });
    expect(k.at(-1)).toMatchObject({ t: 1000, rot: 0 });
    const mid = k.slice(1, -1).map((x) => x.rot!);
    for (let i = 1; i < mid.length; i++) expect(Math.sign(mid[i])).toBe(-Math.sign(mid[i - 1]));
  });
  it("간격과 폭이 조금씩 다르지만 폭은 amp를 넘지 않는다", () => {
    const k = wobble(1000, 80, 6).slice(1, -1);
    const gaps = k.slice(1).map((x, i) => x.t - k[i].t);
    expect(new Set(gaps.map((g) => Math.round(g))).size).toBeGreaterThan(1);
    for (const x of k) expect(Math.abs(x.rot!)).toBeLessThanOrEqual(6);
  });
  it("씨앗이 같으면 같은 결과, 잦아듦이 기본(뒤쪽 폭이 앞쪽보다 작다)", () => {
    expect(wobble(800, 70, 4, { seed: 7 })).toEqual(wobble(800, 70, 4, { seed: 7 }));
    const k = wobble(2000, 80, 10).slice(1, -1);
    const avg = (a: typeof k) => a.reduce((s, x) => s + Math.abs(x.rot!), 0) / a.length;
    expect(avg(k.slice(-4))).toBeLessThan(avg(k.slice(0, 4)));
  });
  it("decay: false면 잦아들지 않고, field: x면 x 값을 쓴다", () => {
    const k = wobble(1000, 100, (u) => 2 + 10 * u, { decay: false, field: "x" });
    expect(k[0]).toMatchObject({ t: 0, x: 0 });
    expect(Math.abs(k.at(-2)!.x!)).toBeGreaterThan(Math.abs(k[1].x!));
  });
});
