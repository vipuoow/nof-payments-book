import { describe, expect, it } from "vitest";
import { ease, mix, sampleClip, sampleTrack, stack, type Clip } from "./anim";

describe("ease", () => {
  it("모든 이어짐은 0에서 시작해 1에서 끝난다", () => {
    for (const k of ["linear", "in", "out", "inOut", "back"] as const) {
      expect(ease(k, 0)).toBeCloseTo(0);
      expect(ease(k, 1)).toBeCloseTo(1);
    }
    expect(ease("step", 0.99)).toBe(0);
    expect(ease("linear", 2)).toBe(1);
  });
});

describe("sampleTrack", () => {
  it("같은 시각의 열쇠가 겹쳐도 모든 값이 유한한 수다", () => {
    const keys = [{ t: 0, rot: 0 }, { t: 100, rot: 10, ease: "out" as const }, { t: 100, rot: 12 }, { t: 200, rot: 0 }];
    for (let t = 0; t <= 200; t += 1) expect(Number.isFinite(sampleTrack(keys, t).rot)).toBe(true);
  });
  it("이어짐을 적지 않은 열쇠 사이는 곡선: 열쇠를 지날 때 멈추지 않는다", () => {
    const keys = [{ t: 0, y: 0 }, { t: 100, y: 10 }, { t: 200, y: 20 }];
    // 가운데 열쇠(100)에서 속도가 0이 아니다: 99와 101 사이 변화가 직선 속도(0.1/ms)에 가깝다
    const v = ((sampleTrack(keys, 101).y ?? 0) - (sampleTrack(keys, 99).y ?? 0)) / 2;
    expect(v).toBeGreaterThan(0.08);
    expect(sampleTrack(keys, 100).y).toBeCloseTo(10);
  });
  it("곡선은 열쇠 값을 넘지 않는다(오르내림이 바뀌는 열쇠에서 멈춘다)", () => {
    const keys = [{ t: 0, rot: 0 }, { t: 100, rot: 20 }, { t: 200, rot: 0 }];
    for (let t = 0; t <= 200; t += 5) expect(sampleTrack(keys, t).rot!).toBeLessThanOrEqual(20.0001);
  });
  it("이어짐을 적은 구간은 그 이어짐을 따른다", () => {
    const keys = [{ t: 0, x: 0 }, { t: 100, x: 10, ease: "step" as const }];
    expect(sampleTrack(keys, 99).x).toBe(0);
  });
  it("앞뒤 열쇠 사이를 다음 열쇠의 이어짐으로 채운다", () => {
    expect(sampleTrack([{ t: 0, rot: 0 }, { t: 100, rot: 10, ease: "linear" }], 50).rot).toBeCloseTo(5);
  });
  it("값이 없는 열쇠는 건너뛰고 그 값을 가진 열쇠끼리 잇는다", () => {
    const keys = [{ t: 0, x: 0, rot: 0 }, { t: 50, rot: 20, ease: "linear" as const }, { t: 100, x: 10, rot: 0, ease: "linear" as const }];
    const p = sampleTrack(keys, 50);
    expect(p.x).toBeCloseTo(5);
    expect(p.rot).toBeCloseTo(20);
  });
  it("처음 열쇠 앞과 마지막 열쇠 뒤는 그 값을 유지한다", () => {
    const keys = [{ t: 20, y: 3 }, { t: 80, y: 9 }];
    expect(sampleTrack(keys, 0).y).toBe(3);
    expect(sampleTrack(keys, 100).y).toBe(9);
  });
  it("그림 교체는 그 시각부터", () => {
    const keys = [{ t: 0, img: "eyes-open" }, { t: 100, img: "eyes-closed" }];
    expect(sampleTrack(keys, 99).img).toBe("eyes-open");
    expect(sampleTrack(keys, 100).img).toBe("eyes-closed");
  });
});

describe("sampleClip", () => {
  const clip: Clip = { ms: 100, tracks: { body: [{ t: 0, y: 0 }, { t: 100, y: -10, ease: "linear" }] } };
  it("반복 동작은 길이로 나눈 나머지 시각", () => {
    expect(sampleClip({ ...clip, loop: true }, 150).body.y).toBeCloseTo(-5);
  });
  it("한 번 동작은 끝 자세에 머문다", () => {
    expect(sampleClip(clip, 500).body.y).toBeCloseTo(-10);
    expect(sampleClip(clip, -20).body.y).toBeCloseTo(0);
  });
});

describe("stack · mix", () => {
  it("겹치기: 뒤의 자세가 같은 부품·같은 값을 덮고 나머지는 남긴다", () => {
    expect(stack({ body: { y: 1, rot: 5 } }, { body: { rot: 9 }, head: { x: 2 } })).toEqual({ body: { y: 1, rot: 9 }, head: { x: 2 } });
  });
  it("섞기: 한쪽에만 있는 값은 기본 자세와 섞는다", () => {
    const m = mix({ body: { rot: 10, img: "a" } }, { body: { y: 4, img: "b" } }, 0.5);
    expect(m.body.rot).toBeCloseTo(5);
    expect(m.body.y).toBeCloseTo(2);
    expect(m.body.img).toBe("b");
    expect(mix({ arm: { sx: 2 } }, {}, 0.5).arm.sx).toBeCloseTo(1.5);
  });
});
