import type { Character } from "./character";
import type { PetStage } from "./data";
import { needsHatch, type Mood } from "./rules";
import { pick } from "./script";

/** 그림판에 일어나는 일 */
export type PetEvent =
  | { kind: "open"; intro: "met" | null }
  | { kind: "tap" }
  | { kind: "month-start"; dir: -1 | 1 }
  | { kind: "month-end"; dir: -1 | 1 }
  | { kind: "idle" };

export type PlanCtx = {
  character: Character;
  pet: { stage: PetStage; seenStage: PetStage };
  /** 지금 화면에 보이는 단계(부화 장면 전에는 알) */
  stage: PetStage;
  mood: Mood;
  rand?: () => number;
};

/**
 * 일 → 실행할 대본 줄(설계 드라코 3장).
 * 알: 홈 열기 = 기분 반응(막 만났으면 떨어져 굴러온 뒤), 부화할 차례면 부화 장면. 누르기 = 톡 흔들림. 달 넘기기 = 그쪽으로 굴렀다 돌아옴.
 * 아기: 홈 열기 = 위에서 내려와 한도 카드에서 반응 → 대기 자리. 누르기 = 불려 나와 반응 → 대기 자리.
 *       달 넘기기 = 그쪽으로 날아가 나갔다가 새 달이 뜨면 반대쪽에서 들어와 짧게 반응 → 대기 자리. 한도가 없으면 반응 없이 대기.
 */
export function queueFor(ev: PetEvent, x: PlanCtx): string[] {
  const rand = x.rand ?? Math.random;
  const one = (list: string[] | undefined) => (list && list.length ? [pick(list, rand)] : []);
  const react = () => one(x.character.reactions[x.stage]?.[x.mood]);
  const short = () => one(x.character.shortReactions[x.stage]?.[x.mood]);

  if (x.stage === "egg") {
    switch (ev.kind) {
      case "open":
        if (needsHatch(x.pet)) return ["hatch-egg"];
        return ev.intro === "met" ? ["egg-drop", ...react()] : react();
      case "tap": return ["egg-tap"];
      case "month-start": return [ev.dir < 0 ? "egg-roll-left" : "egg-roll-right"];
      case "month-end": return react();
      case "idle": return one(x.character.idles.egg);
    }
  }
  const none = x.mood === "none";
  switch (ev.kind) {
    case "open": return none ? ["enter-top", "go-perch"] : ["enter-top", "arrive", ...react(), "go-perch"];
    case "tap": return none ? react() : ["arrive", ...react(), "go-perch"];
    case "month-start": return [ev.dir < 0 ? "month-left" : "month-right"];
    case "month-end": {
      const enter = ev.dir < 0 ? "enter-right" : "enter-left";
      return none ? [enter, "go-perch"] : [enter, "arrive", ...short(), "go-perch"];
    }
    case "idle": return one(x.character.idles[x.stage]);
  }
}
