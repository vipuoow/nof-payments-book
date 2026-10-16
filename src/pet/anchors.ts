import type { Pt } from "./path";

/**
 * 화면에 표시해 둔 자리(설계 고침 7장). DOM data-pet-anchor 이름과 같은 것도 있고 계산하는 것도 있다.
 * call: 부르기 버튼(홈에서 숨어 있는 자리) · browse: 둘러보는 동안 떠 있는 화면 자리 · tx-focus: 지금 멈춘 큰 결제 줄(오른쪽 위)
 * tx-focus-start: 그 줄의 왼쪽 끝(줄 전체에 불을 쓸 때 끝점)
 * list-end: 마지막 결제 줄 · card-left/right: 한도 카드 가장자리(끌어 넘기는 손 자리) · room-rest: 상태 보러가기 칸의 쉬는 자리
 * limit-end: 한도 막대 끝 · limit-card: 한도 카드
 */
export const ANCHORS = ["call", "browse", "tx-focus", "tx-focus-start", "list-end", "card-left", "card-right", "room-rest", "limit-end", "limit-card"] as const;
export type AnchorId = (typeof ANCHORS)[number];
export type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };
/** 화면 크기와 표시 자리의 위치(getBoundingClientRect 값, 화면 좌표) */
export type Measured = {
  w: number; h: number;
  limitEnd: Box | null; limitCard: Box | null; call: Box | null; focus: Box | null; listEnd: Box | null; room: Box | null;
};

/** 캐릭터 기준점(발 사이 바닥)이 놓일 화면 좌표. 없는 자리는 null */
export function spotOf(id: AnchorId, m: Measured): Pt | null {
  const rowSpot = (r: Box | null) => (r ? { x: r.right - 40, y: r.top + 6 } : null);
  switch (id) {
    case "call": return m.call ? { x: m.call.left + m.call.width / 2, y: m.call.top + m.call.height * 0.8 } : null;
    case "browse": return { x: m.w / 2, y: m.h / 3 };
    case "tx-focus": return rowSpot(m.focus);
    case "tx-focus-start": return m.focus ? { x: m.focus.left + 20, y: m.focus.top + m.focus.height / 2 } : null;
    case "list-end": return rowSpot(m.listEnd);
    case "card-left": return m.limitCard ? { x: m.limitCard.left + 8, y: m.limitCard.top + m.limitCard.height * 0.55 } : null;
    case "card-right": return m.limitCard ? { x: m.limitCard.right - 8, y: m.limitCard.top + m.limitCard.height * 0.55 } : null;
    case "room-rest": return m.room ? { x: m.room.left + m.room.width / 2, y: m.room.bottom - 24 } : null;
    case "limit-end": return m.limitEnd ? { x: m.limitEnd.right - 18, y: m.limitEnd.top + 3 } : null;
    case "limit-card": return m.limitCard ? { x: m.limitCard.right - 30, y: m.limitCard.top + 92 } : null;
  }
}
