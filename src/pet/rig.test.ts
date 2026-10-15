import { describe, expect, it } from "vitest";
import { apply, placeParts, type Mat, type Rig } from "./rig";

const I: Mat = [1, 0, 0, 1, 0, 0];

describe("placeParts", () => {
  it("부품은 붙는 자리에서 회전점만큼 당겨 놓인다", () => {
    const rig: Rig = { id: "t", parts: [{ id: "a", at: [10, 20], pivot: [5, 5], size: [10, 10], z: 0, img: "a" }] };
    const [a] = placeParts(rig, {}, I);
    expect(apply(a.m, 0, 0)).toEqual([5, 15]);
    expect(apply(a.m, 5, 5)).toEqual([10, 20]);
  });
  it("자식은 부모의 회전을 물려받는다", () => {
    const rig: Rig = { id: "t", parts: [
      { id: "arm", at: [0, 0], pivot: [0, 0], size: [10, 2], z: 0, img: "arm" },
      { id: "hand", parent: "arm", at: [10, 0], pivot: [0, 0], size: [2, 2], z: 1, img: "hand" },
    ] };
    const placed = placeParts(rig, { arm: { rot: 90 } }, I);
    const [x, y] = apply(placed.find((p) => p.id === "hand")!.m, 0, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(10);
  });
  it("기준 변환이 좌우를 뒤집으면(왼쪽 보기) 부품도 뒤집힌다", () => {
    const rig: Rig = { id: "t", parts: [{ id: "a", at: [10, 0], pivot: [0, 0], size: [1, 1], z: 0, img: "a" }] };
    const [a] = placeParts(rig, {}, [-1, 0, 0, 1, 100, 50]);
    expect(apply(a.m, 0, 0)).toEqual([90, 50]);
  });
  it("앞뒤 순서대로 돌려주고, 투명도는 부모와 곱하며, 기본 자세(rest)와 그림 교체를 반영한다", () => {
    const rig: Rig = { id: "t", parts: [
      { id: "front", parent: "back", at: [0, 0], pivot: [0, 0], size: [1, 1], z: 2, img: "f", rest: { opacity: 0.5 } },
      { id: "back", at: [0, 0], pivot: [0, 0], size: [1, 1], z: 1, img: "b" },
    ] };
    const placed = placeParts(rig, { back: { opacity: 0.5 }, front: { img: "f2" } }, I);
    expect(placed.map((p) => p.id)).toEqual(["back", "front"]);
    expect(placed[1].opacity).toBeCloseTo(0.25);
    expect(placed[1].img).toBe("f2");
    expect(placed[0].img).toBe("b");
  });
});
