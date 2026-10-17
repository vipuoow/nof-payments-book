import { describe, expect, it } from "vitest";
import { applyKey, chromaAlpha, clearFraction, fitBox, lidCut, lineAlpha, noSkinAlpha, rigNumbers, squareTo1024, unionBox } from "./compose";

describe("fitBox", () => {
  it("맞춤이 없으면 상자에 꽉 채운다", () => {
    expect(fitBox(50, 10, [100, 200, 300, 260])).toEqual({ left: 100, top: 200, w: 200, h: 60 });
  });
  it("s: 비율을 지켜 상자 안 가운데", () => {
    // 100×50 그림을 200×200 상자에: 가로에 맞춰 200×100, 세로 가운데
    expect(fitBox(100, 50, [0, 0, 200, 200], "s")).toEqual({ left: 0, top: 50, w: 200, h: 100 });
  });
  it("h: 높이에 맞추고 가로 가운데", () => {
    expect(fitBox(10, 20, [0, 0, 100, 40], "h")).toEqual({ left: 40, top: 0, w: 20, h: 40 });
  });
  it("sx: 가로만 늘리고 가운데는 그대로", () => {
    expect(fitBox(100, 100, [0, 0, 100, 100], "s", 1.2)).toEqual({ left: -10, top: 0, w: 120, h: 100 });
  });
});

describe("배경 지우기 알파", () => {
  it("chroma: 초록과 회색·흰 체크무늬는 투명, 주황·크림색은 남는다", () => {
    expect(chromaAlpha(0, 255, 0)).toBe(0);
    expect(chromaAlpha(204, 204, 204)).toBe(0);
    expect(chromaAlpha(255, 255, 255)).toBe(0);
    expect(chromaAlpha(240, 120, 60)).toBe(1);
    // 크림색(뿔·날개 막·배)이 지워지면 안 된다
    expect(chromaAlpha(245, 227, 160)).toBeGreaterThan(0.95);
  });
  it("lines: 진한 선은 남고 피부는 투명", () => {
    expect(lineAlpha(60, 30, 20)).toBe(1);
    expect(lineAlpha(240, 120, 60)).toBe(0);
  });
  it("noskin: 주황 피부는 지우고 흰자·눈동자·이·진한 선은 남긴다", () => {
    expect(noSkinAlpha(240, 120, 60)).toBe(0);
    expect(noSkinAlpha(250, 250, 250)).toBe(1);
    expect(noSkinAlpha(30, 60, 160)).toBe(1);
    expect(noSkinAlpha(80, 40, 20)).toBe(1);
    expect(noSkinAlpha(0, 255, 0)).toBe(0);
  });
  it("applyKey: 원래 알파에 곱한다", () => {
    const px = new Uint8Array([0, 255, 0, 255, 240, 120, 60, 128]);
    applyKey(px, "chroma");
    expect(px[3]).toBe(0);
    expect(px[7]).toBe(128);
  });
});

describe("clearFraction", () => {
  it("비율 사각형 안을 투명으로", () => {
    const w = 10;
    const h = 10;
    const px = new Uint8Array(w * h * 4).fill(255);
    clearFraction(px, w, h, [0.4, 0.8, 0.6, 1]);
    expect(px[(9 * w + 5) * 4 + 3]).toBe(0);
    expect(px[(9 * w + 1) * 4 + 3]).toBe(255);
    expect(px[(5 * w + 5) * 4 + 3]).toBe(255);
  });
});

describe("lidCut", () => {
  it("상자 위쪽 비율만큼 지우고, 자른 선 아래 보이는 칸은 눈꺼풀색으로 칠한다", () => {
    const w = 20;
    const px = new Uint8Array(w * 20 * 4).fill(255);
    lidCut(px, w, [[5, 5, 15, 15]], 0.5, [150, 62, 28]);
    const at = (x: number, y: number) => [...px.slice((y * w + x) * 4, (y * w + x) * 4 + 4)];
    expect(at(10, 6)[3]).toBe(0);
    expect(at(10, 10)).toEqual([150, 62, 28, 255]);
    expect(at(10, 14)).toEqual([255, 255, 255, 255]);
    expect(at(2, 6)[3]).toBe(255);
  });
});

describe("unionBox", () => {
  it("모두 감싸는 상자 하나", () => {
    expect(unionBox([[10, 20, 30, 40], [5, 25, 50, 35]])).toEqual([5, 20, 50, 40]);
  });
});

describe("squareTo1024", () => {
  it("1024 정사각형은 그대로, 다른 정사각형은 줄이거나 늘리고, 정사각형이 아니면 거부", () => {
    expect(squareTo1024(1024, 1024)).toBe("same");
    expect(squareTo1024(1536, 1536)).toBe("resize");
    expect(squareTo1024(1024, 768)).toBe("reject");
  });
});

describe("rigNumbers", () => {
  it("회전점·부모·그림 상자로 at·pivot·size를 낸다(K배, 0.1 반올림)", () => {
    const out = rigNumbers(
      [
        { id: "body", pivot: [500, 900], z: 3, img: "body" },
        { id: "head", parent: "body", pivot: [500, 600], z: 6, img: "head" },
      ],
      { body: [400, 600, 600, 920], head: [300, 100, 700, 640] },
      [500, 960],
      0.1,
    );
    expect(out).toEqual([
      { id: "body", at: [0, -6], pivot: [10, 30], size: [20, 32], z: 3, img: "body" },
      { id: "head", parent: "body", at: [0, -30], pivot: [20, 50], size: [40, 54], z: 6, img: "head" },
    ]);
  });
});
