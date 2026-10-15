import type { Pose } from "@/pet/anim";
import type { Character } from "@/pet/character";
import { fireFx } from "@/pet/fx/fire";
import { crackLevel } from "@/pet/rules";
import { clips } from "./clips";
import { dracoPlaceholder } from "./placeholder";
import { babyRig, eggRig } from "./rig";
import { scripts } from "./scripts";

/** 드라코: 불 속성 아기 용(설계 드라코 0·3장). 꼬리 끝은 분홍 하트이고 불은 동작 효과다 */
export const draco: Character = {
  id: "draco",
  element: "fire",
  rigs: { egg: eggRig, baby: babyRig },
  clips,
  scripts,
  fx: fireFx,
  reactions: {
    egg: { ok: ["egg-ok"], caution: ["egg-caution"], bad: ["egg-bad"], over: ["egg-over"], none: [] },
    baby: {
      ok: ["baby-ok-ring", "baby-ok-juggle", "baby-ok-fireworks"],
      caution: ["baby-caution-breath", "baby-caution-puff"],
      bad: ["baby-bad-big", "baby-bad-long"],
      over: ["baby-over-stomp", "baby-over-glare"],
      none: ["baby-none"],
    },
  },
  shortReactions: {
    egg: { ok: ["egg-ok"], caution: ["egg-caution"], bad: ["egg-bad"], over: ["egg-over"], none: [] },
    baby: { ok: ["baby-ok-short"], caution: ["baby-caution-short"], bad: ["baby-bad-short"], over: ["baby-over-short"], none: [] },
  },
  idles: { baby: ["idle-blink", "idle-tail"] },
  lines: {
    none: "한도를 정하면 같이 지켜볼게요.",
    ok: "이번 달 넉넉해요!",
    caution: "조금만 아껴 볼까요?",
    bad: "한도가 얼마 안 남았어요!",
    over: "한도를 넘었어요! 💢",
  },
  returnTo: { egg: "egg-home", baby: "go-perch" },
  flyClip: { baby: "fly" },
  rest: (stage, mood) => (stage === "egg" ? { to: mood === "none" ? "limit-card" : "limit-end", scale: 1 } : { to: "perch", scale: 0.62 }),
  restPose: (stage, growth): Pose => {
    if (stage !== "egg") return {};
    const level = crackLevel(growth);
    return { crack: { img: level ? `egg-crack-${level}` : "none" } };
  },
  placeholder: dracoPlaceholder,
};
