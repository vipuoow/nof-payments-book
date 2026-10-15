import { describe, expect, it } from "vitest";
import { draco } from "./characters/draco";
import { queueFor, type PlanCtx } from "./plan";

const ctx = (over: Partial<PlanCtx> = {}): PlanCtx => ({
  character: draco, pet: { stage: "egg", seenStage: "egg" }, stage: "egg", mood: "ok", rand: () => 0, ...over,
});
const baby = (over: Partial<PlanCtx> = {}) => ctx({ pet: { stage: "baby", seenStage: "baby" }, stage: "baby", ...over });

describe("queueFor: 알", () => {
  it("홈 열기: 기분 반응. 막 만났으면 먼저 떨어져 굴러온다. 한도가 없으면 가만히", () => {
    expect(queueFor({ kind: "open", intro: null }, ctx())).toEqual(["egg-ok"]);
    expect(queueFor({ kind: "open", intro: null }, ctx({ mood: "over" }))).toEqual(["egg-over"]);
    expect(queueFor({ kind: "open", intro: "met" }, ctx())).toEqual(["egg-drop", "egg-ok"]);
    expect(queueFor({ kind: "open", intro: null }, ctx({ mood: "none" }))).toEqual([]);
  });
  it("부화할 차례면 부화 장면부터", () => {
    expect(queueFor({ kind: "open", intro: null }, ctx({ pet: { stage: "baby", seenStage: "egg" } }))).toEqual(["hatch-egg"]);
  });
  it("누르기·달 넘기기", () => {
    expect(queueFor({ kind: "tap" }, ctx())).toEqual(["egg-tap"]);
    expect(queueFor({ kind: "month-start", dir: -1 }, ctx())).toEqual(["egg-roll-left"]);
    expect(queueFor({ kind: "month-start", dir: 1 }, ctx())).toEqual(["egg-roll-right"]);
    expect(queueFor({ kind: "month-end", dir: 1 }, ctx({ mood: "caution" }))).toEqual(["egg-caution"]);
    expect(queueFor({ kind: "idle" }, ctx())).toEqual([]);
  });
});

describe("queueFor: 아기", () => {
  it("홈 열기: 위에서 내려와 한도 카드에서 반응하고 대기 자리로. 한도가 없으면 바로 대기 자리로", () => {
    expect(queueFor({ kind: "open", intro: null }, baby())).toEqual(["enter-top", "arrive", "baby-ok-ring", "go-perch"]);
    expect(queueFor({ kind: "open", intro: null }, baby({ mood: "none" }))).toEqual(["enter-top", "go-perch"]);
  });
  it("같은 상태라도 rand에 따라 다른 대본", () => {
    expect(queueFor({ kind: "open", intro: null }, baby({ rand: () => 0.99 }))[2]).toBe("baby-ok-fireworks");
  });
  it("누르면 불려 나와 반응하고 돌아간다. 한도가 없으면 그 자리에서", () => {
    expect(queueFor({ kind: "tap" }, baby({ mood: "bad" }))).toEqual(["arrive", "baby-bad-big", "go-perch"]);
    expect(queueFor({ kind: "tap" }, baby({ mood: "none" }))).toEqual(["baby-none"]);
  });
  it("달 넘기기: 지난달은 왼쪽으로 날아가 반대쪽에서 돌아와 짧게 반응", () => {
    expect(queueFor({ kind: "month-start", dir: -1 }, baby())).toEqual(["month-left"]);
    expect(queueFor({ kind: "month-end", dir: -1 }, baby({ mood: "over" }))).toEqual(["enter-right", "arrive", "baby-over-short", "go-perch"]);
    expect(queueFor({ kind: "month-end", dir: 1 }, baby({ mood: "none" }))).toEqual(["enter-left", "go-perch"]);
  });
  it("대기 중 가끔 짧은 동작", () => {
    expect(queueFor({ kind: "idle" }, baby())).toEqual(["idle-blink"]);
  });
});
