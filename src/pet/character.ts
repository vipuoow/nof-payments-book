import type { ReactNode } from "react";
import type { Clip, Pose } from "./anim";
import type { AnchorId } from "./anchors";
import type { FollowSpec } from "./follow";
import type { CharacterId, PetStage } from "./data";
import type { Pt } from "./path";
import type { Rig } from "./rig";
import type { Mood } from "./rules";
import type { Script } from "./script";

/** 효과 하나를 그릴 때 받는 값. 자리는 모두 화면 좌표 */
export type FxCtx = {
  /** 시작부터 지난 ms, 진행률(0~1), 길이 */
  t: number; u: number; ms: number;
  /** 지금 캐릭터 몸의 자리(입·머리·몸통 가운데)와 기준점 */
  mouth: Pt; head: Pt; body: Pt; pos: Pt;
  /** 효과가 시작될 때 캐릭터 기준점(그 자리에 남는 효과용) */
  start: Pt;
  /** 효과가 향하는 곳(대본의 at). 없으면 null */
  target: Pt | null;
  facing: 1 | -1;
  scale: number;
  /** 효과가 시작될 때 한도 카드가 있던 자리(--pet-pull). 끌기가 지금 자리에서 이어지게 할 때 쓴다 */
  pull0?: number;
  /** 캐릭터 그림 한 장 그리기(실제 그림 또는 임시 그림) */
  img: (key: string, w: number, h: number) => ReactNode;
};

/**
 * ④ 속성 효과(설계 드라코 4-1). 그림과 함께, 부딪힌 화면 요소에 줄 신호(막대 밀림 px·그을림 0~1)를 낸다.
 * 화면 요소는 신호만 받아 스스로 바뀐다.
 */
export type FxDef = {
  draw: (c: FxCtx) => ReactNode;
  /** pull: 한도 카드를 끄는 정도(카드 너비 비율, +오른쪽) */
  bar?: (c: FxCtx) => { push?: number; scorch?: number; pull?: number };
};

/** 캐릭터 하나의 설정. 캐릭터를 늘릴 때는 src/pet/characters/<id>/에 이것 하나를 더한다 */
export type Character = {
  id: CharacterId;
  element: "fire" | "water" | "wind";
  rigs: Partial<Record<PetStage, Rig>>;
  clips: Record<string, Clip>;
  scripts: Record<string, Script>;
  fx: Record<string, FxDef>;
  /** 상태별 한도 반응 대본 후보(매번 하나를 고른다) */
  reactions: Partial<Record<PetStage, Record<Mood, string[]>>>;
  /** 달을 넘긴 뒤의 짧은 반응 */
  shortReactions: Partial<Record<PetStage, Record<Mood, string[]>>>;
  /** 대기 중 가끔 하는 짧은 동작 */
  idles: Partial<Record<PetStage, string[]>>;
  /** 동작 줄이기에서 눌렀을 때 말풍선 */
  lines: Record<Mood, string>;
  /** 대본이 다 끝났는데 쉬는 자리가 아니면 실행할 돌아가기 대본 */
  returnTo: Partial<Record<PetStage, { home?: string; room?: string }>>;
  /** fly 단계에 clip이 없을 때 나는 동안의 동작 */
  flyClip: Partial<Record<PetStage, string>>;
  /** 쉬는 자리와 크기. hidden이면 그 자리에서 쉬는 동안 그리지 않는다(홈 부르기 버튼 안) */
  rest: (stage: PetStage, mood: Mood, room: boolean) => { to: AnchorId; scale: number; hidden?: boolean };
  /** 쉴 때 기본 자세 */
  restPose: (stage: PetStage) => Pose;
  /** 따라오는 움직임(꼬리·날개·머리 스프링). 없으면 쓰지 않는다 */
  follow?: FollowSpec;
  /** 빠르기: 1보다 크면 그만큼 모든 움직임(동작·날기·효과·말풍선·스크롤)이 느려진다. 없으면 1 */
  tempo?: number;
  /** 그림 파일이 없을 때 쓰는 임시 그림(코드로 그린 도형) */
  placeholder: (img: string, w: number, h: number) => ReactNode;
};
