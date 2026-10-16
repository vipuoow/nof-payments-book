import { describe, expect, it } from "vitest";
import { fileNameOf, fitSize, hasTransparency, isGreenBackdrop, keyOutGreen, keyOutWhite, opaqueBounds, unionRect } from "./prep";

const px = (...rgba: number[]) => new Uint8Array(rgba);

describe("keyOutGreen", () => {
  it("초록 배경은 투명, 캐릭터 색은 그대로, 가장자리는 반투명으로 하고 초록 번짐을 지운다", () => {
    const p = px(0, 255, 0, 255, 255, 148, 66, 255, 100, 150, 90, 255);
    keyOutGreen(p);
    expect(p[3]).toBe(0);
    expect([...p.slice(4, 8)]).toEqual([255, 148, 66, 255]);
    expect(p[11]).toBe(64);
    expect(p[9]).toBe(100);
  });
});

describe("isGreenBackdrop", () => {
  it("네 모서리가 초록이면 초록 배경, 흰색이면 아니다", () => {
    expect(isGreenBackdrop(new Uint8Array(4 * 4).map((_, i) => [0, 255, 0, 255][i % 4]), 2, 2)).toBe(true);
    expect(isGreenBackdrop(new Uint8Array(4 * 4).fill(255), 2, 2)).toBe(false);
  });
});

describe("keyOutWhite", () => {
  it("가장자리와 이어진 흰 칸만 투명으로 하고, 테두리로 둘러싸인 안쪽의 흰 칸은 남긴다", () => {
    const w = 5;
    const h = 5;
    const p = new Uint8Array(w * h * 4).fill(255);
    for (let y = 1; y <= 3; y++) {
      for (let x = 1; x <= 3; x++) {
        if (x === 2 && y === 2) continue; // 가운데는 흰색(알 안쪽 진주빛)
        p.set([200, 150, 120, 255], (y * w + x) * 4);
      }
    }
    keyOutWhite(p, w, h);
    expect(p[3]).toBe(0);
    expect(p[(4 * w + 4) * 4 + 3]).toBe(0);
    expect([...p.slice((1 * w + 1) * 4, (1 * w + 1) * 4 + 4)]).toEqual([200, 150, 120, 255]);
    expect([...p.slice((2 * w + 2) * 4, (2 * w + 2) * 4 + 4)]).toEqual([255, 255, 255, 255]);
  });

  it("흰 배경과 맞닿은 옅은 경계는 반투명으로 하고 흰 기운을 걷어 낸다", () => {
    const p = px(255, 255, 255, 255, 235, 235, 235, 255, 100, 50, 20, 255);
    keyOutWhite(p, 3, 1);
    expect(p[3]).toBe(0);
    expect(p[7]).toBeGreaterThan(0);
    expect(p[7]).toBeLessThan(255);
    expect(p[4]).toBeLessThan(235);
    expect([...p.slice(8, 12)]).toEqual([100, 50, 20, 255]);
  });
});

describe("hasTransparency", () => {
  it("투명한 칸이 있으면 초록 지우기를 건너뛴다", () => {
    expect(hasTransparency(px(1, 2, 3, 255, 1, 2, 3, 255))).toBe(false);
    expect(hasTransparency(px(1, 2, 3, 255, 1, 2, 3, 0))).toBe(true);
  });
});

describe("opaqueBounds", () => {
  it("보이는 칸을 감싸는 사각형(공통 캔버스 위치 기록용)", () => {
    const w = 4;
    const h = 3;
    const p = new Uint8Array(w * h * 4);
    p[(1 * w + 1) * 4 + 3] = 255;
    p[(1 * w + 2) * 4 + 3] = 255;
    expect(opaqueBounds(p, w, h)).toEqual({ x: 1, y: 1, w: 2, h: 1 });
    expect(opaqueBounds(new Uint8Array(w * h * 4), w, h)).toBeNull();
  });
});

describe("unionRect", () => {
  it("여러 그림의 보이는 영역을 모두 감싸는 사각형 하나(같은 캔버스 자르기)", () => {
    expect(unionRect([{ x: 165, y: 104, w: 693, h: 845 }, { x: 147, y: 110, w: 720, h: 800 }])).toEqual({ x: 147, y: 104, w: 720, h: 845 });
    expect(unionRect([])).toBeNull();
  });
});

describe("fitSize · fileNameOf", () => {
  it("긴 변을 최대 크기에 맞춰 줄이고, 작으면 그대로", () => {
    expect(fitSize(1024, 512, 256)).toEqual({ w: 256, h: 128 });
    expect(fitSize(100, 50, 256)).toEqual({ w: 100, h: 50 });
  });
  it("파일 이름은 영문 소문자·숫자·-만, 확장자는 .webp", () => {
    expect(fileNameOf("Egg Base.PNG")).toBe("egg-base.webp");
    expect(fileNameOf("pose_hatch.png")).toBe("pose-hatch.webp");
    expect(fileNameOf("eyes-open.webp")).toBe("eyes-open.webp");
  });
});
