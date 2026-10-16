import { describe, expect, it } from "vitest";
import { spotOf, type Box, type Measured } from "./anchors";

const b = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height, right: left + width, bottom: top + height });
const m: Measured = {
  w: 390, h: 800,
  limitEnd: b(300, 200, 0, 10), limitCard: b(16, 120, 358, 160),
  call: b(173, 8, 44, 44), focus: b(16, 500, 358, 60), listEnd: b(16, 1400, 358, 60), room: b(16, 100, 358, 260),
};

describe("spotOf", () => {
  it("부르기 버튼 안(발이 버튼 아래쪽)", () => expect(spotOf("call", m)).toEqual({ x: 195, y: 8 + 44 * 0.8 }));
  it("둘러보기 자리는 화면 가운데 위쪽 3분의 1", () => expect(spotOf("browse", m)).toEqual({ x: 195, y: 800 / 3 }));
  it("초점 줄과 마지막 줄은 줄 오른쪽 위", () => {
    expect(spotOf("tx-focus", m)).toEqual({ x: 374 - 40, y: 506 });
    expect(spotOf("list-end", m)).toEqual({ x: 374 - 40, y: 1406 });
  });
  it("초점 줄의 왼쪽 끝(높이 가운데)", () => expect(spotOf("tx-focus-start", m)).toEqual({ x: 36, y: 530 }));
  it("카드 왼쪽·오른쪽 가장자리(높이 55%)", () => {
    expect(spotOf("card-left", m)).toEqual({ x: 24, y: 120 + 160 * 0.55 });
    expect(spotOf("card-right", m)).toEqual({ x: 366, y: 120 + 160 * 0.55 });
  });
  it("방 쉬는 자리는 칸 아래 가운데", () => expect(spotOf("room-rest", m)).toEqual({ x: 195, y: 100 + 260 - 24 }));
  it("한도 막대 끝과 한도 카드 자리", () => {
    expect(spotOf("limit-end", m)).toEqual({ x: 282, y: 203 });
    expect(spotOf("limit-card", m)).toEqual({ x: 344, y: 212 });
  });
  it("없는 요소는 null", () => expect(spotOf("tx-focus", { ...m, focus: null })).toBeNull());
});
