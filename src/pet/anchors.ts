import type { Pt } from "./path";

/** 화면에 표시해 둔 자리(설계 드라코 4-1 ③). DOM의 data-pet-anchor 이름과 같다(화면 밖·대기 자리는 계산으로) */
export const ANCHORS = ["perch", "limit-end", "limit-card", "offscreen-left", "offscreen-right", "offscreen-top"] as const;
export type AnchorId = (typeof ANCHORS)[number];
export type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };
/** 화면 크기와 표시 자리의 위치(getBoundingClientRect 값) */
export type Measured = { w: number; h: number; limitEnd: Box | null; limitCard: Box | null };

/**
 * 캐릭터 기준점(발 사이 바닥)이 놓일 화면 좌표. 그림판이 화면에 고정돼 있으므로 화면 좌표를 그대로 쓴다. 없는 자리는 null.
 * - perch: 화면 맨 위 가운데(메뉴와 + 버튼 사이)
 * - limit-end: 한도 막대 오른쪽 끝(한도 선) 바로 위. 알이 앉는 자리
 * - limit-card: 한도 카드 오른쪽, 쓴 돈 줄 옆(한도가 없을 때 알 자리). 맨 위 달 링크를 가리지 않게 내려 둔다
 */
export function spotOf(id: AnchorId, m: Measured): Pt | null {
  switch (id) {
    case "perch": return { x: m.w / 2, y: 44 };
    case "offscreen-left": return { x: -70, y: m.h * 0.3 };
    case "offscreen-right": return { x: m.w + 70, y: m.h * 0.3 };
    case "offscreen-top": return { x: m.w / 2, y: -90 };
    case "limit-end": return m.limitEnd ? { x: m.limitEnd.right - 18, y: m.limitEnd.top + 3 } : null;
    case "limit-card": return m.limitCard ? { x: m.limitCard.right - 30, y: m.limitCard.top + 92 } : null;
  }
}
