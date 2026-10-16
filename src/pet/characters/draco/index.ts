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
  // 따라오는 움직임: 꼬리·하트가 가장 늦게, 날개는 위아래 움직임에도, 머리는 살짝(설계 고침 5장)
  follow: {
    tail: { k: 140, damp: 11, gain: 0.035, max: 22 },
    "tail-tip": { k: 110, damp: 9, gain: 0.05, max: 28 },
    "wing-l": { k: 200, damp: 13, gain: 0.02, gainY: 0.04, max: 18 },
    "wing-r": { k: 200, damp: 13, gain: 0.02, gainY: -0.04, max: 18 },
    head: { k: 260, damp: 18, gain: 0.012, max: 7 },
    egg: { k: 220, damp: 10, gain: 0.02, max: 10 },
  },
  placeholder: dracoPlaceholder,
};
