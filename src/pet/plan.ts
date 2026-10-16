import type { Character } from "./character";
import { browseScripts } from "./characters/draco/scripts";
import type { PetStage } from "./data";
import { needsHatch, type Mood } from "./rules";
import { pick, type Script } from "./script";

/** 그림판에 일어나는 일 */
export type PetEvent =
  | { kind: "open" }
  | { kind: "tap" }
  | { kind: "call" }
  /** pull: 드라코가 카드를 끌어내 넘긴다(달 링크). 아니면 손가락으로 민 것 — 나와서 막대 위로만 */
  | { kind: "month-start"; dir: -1 | 1; pull?: boolean }
  /** pulled: 드라코가 끌어낸 카드를 새 달 카드로 들여온다 */
  | { kind: "month-end"; dir: -1 | 1; pulled?: boolean }
  | { kind: "idle" };

export type PlanCtx = {
  character: Character;
  pet: { stage: PetStage; seenStage: PetStage };
  /** 지금 화면에 보이는 단계(부화 장면 전에는 알) */
  stage: PetStage;
  mood: Mood;
  /** 상태 보러가기 칸(방)인가 */
  room: boolean;
  /** 지금 나와 있나(부르기 버튼 밖) */
  out: boolean;
  /** 부르기: 멈출 큰 결제 수, 화면을 스크롤할 수 있나, 결제 줄이 하나도 없나 */
  big?: number;
  scrollable?: boolean;
  empty?: boolean;
  rand?: () => number;
};

/**
 * 일 → 실행할 대본 줄(설계 고침 2~4장).
 * 홈(아기): 부르기 = 나옴 → 막대 위 반응 → 결제 둘러보기 → 버튼으로.
 * 달 넘기기(링크) = 버튼에서 바로 카드 가장자리로 날아가 끌어냄 → 새 달까지 붙잡음 → 새 카드 들여옴 → 짧은 반응 → 버튼으로.
 * 달 넘기기(손가락 밀기) = 나와서 막대 위로 → 새 달 짧은 반응 → 버튼으로.
 * 방: 열기 = 부화할 차례면 부화. 누르기 = 알은 톡, 아기는 반가워함. 대기 = 가끔 짧은 동작.
 * (browseScripts가 드라코 파일에 있어 이 파일이 드라코를 안다. 캐릭터가 늘면 Character에 browse 함수로 옮긴다)
 */
export function queueFor(ev: PetEvent, x: PlanCtx): Array<string | Script> {
  const rand = x.rand ?? Math.random;
  const one = (list: string[] | undefined) => (list && list.length ? [pick(list, rand)] : []);

  if (x.room) {
    switch (ev.kind) {
      case "open": return needsHatch(x.pet) ? ["hatch-egg"] : [];
      case "tap": return [x.stage === "egg" ? "egg-tap" : "room-hello"];
      case "idle": return one(x.character.idles[x.stage]);
      default: return [];
    }
  }
  switch (ev.kind) {
    case "call": {
      if (x.out) return [];
      const browse = x.empty ? [] : ["browse-in", ...browseScripts(x.big ?? 0, !!x.scrollable)];
      return ["pop-out", "hover-bar", ...one(x.character.reactions[x.stage]?.[x.mood]), ...browse, "go-home"];
    }
    case "month-start":
      if (ev.pull) return [ev.dir < 0 ? "month-grab-left" : "month-grab-right", "month-hold"];
      return [...(x.out ? [] : ["pop-out"]), "hover-bar"];
    case "month-end": return [
      ...(ev.pulled ? [ev.dir < 0 ? "month-in-right" : "month-in-left"] : []),
      ...one(x.character.shortReactions[x.stage]?.[x.mood]),
      "go-home",
    ];
    default: return [];
  }
}
