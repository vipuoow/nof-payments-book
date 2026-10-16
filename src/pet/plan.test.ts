import { describe, expect, it } from "vitest";
import { draco } from "./characters/draco";
import { queueFor, type PlanCtx } from "./plan";
import type { Script } from "./script";

const base: PlanCtx = { character: draco, pet: { stage: "baby", seenStage: "baby" }, stage: "baby", mood: "ok", room: false, out: false, rand: () => 0 };
const ids = (q: Array<string | Script>) => q.map((x) => (typeof x === "string" ? x : x.id));

describe("queueFor — 홈", () => {
  it("부르기: 나옴 → 막대 위 → 반응 → 둘러보기(큰 결제마다 멈춤) → 끝 → 버튼으로", () => {
    expect(ids(queueFor({ kind: "call" }, { ...base, big: 2, scrollable: true }))).toEqual([
      "pop-out", "hover-bar", "baby-ok-ring", "browse-in", "browse-big-0", "browse-big-1", "browse-end", "go-home",
    ]);
  });
  it("한도가 없으면 반응 없이 둘러보기", () => {
    expect(ids(queueFor({ kind: "call" }, { ...base, mood: "none", big: 0, scrollable: false }))).toEqual([
      "pop-out", "hover-bar", "browse-in", "browse-end", "go-home",
    ]);
  });
  it("결제가 하나도 없으면(scrollable false, big 0, empty) 둘러보기를 건너뛴다", () => {
    expect(ids(queueFor({ kind: "call" }, { ...base, big: 0, scrollable: false, empty: true }))).toEqual([
      "pop-out", "hover-bar", "baby-ok-ring", "go-home",
    ]);
  });
  it("이미 나와 있으면 부르기는 무시", () => {
    expect(queueFor({ kind: "call" }, { ...base, out: true })).toEqual([]);
  });
  it("달 넘기기: 숨어 있으면 튀어나와서, 나와 있으면 바로 가장자리를 잡는다", () => {
    expect(ids(queueFor({ kind: "month-start", dir: 1 }, base))).toEqual(["pop-out", "month-grab-right"]);
    expect(ids(queueFor({ kind: "month-start", dir: -1 }, { ...base, out: true }))).toEqual(["month-grab-left"]);
    expect(ids(queueFor({ kind: "month-end", dir: 1 }, base))).toEqual(["baby-ok-short", "go-home"]);
    expect(ids(queueFor({ kind: "month-end", dir: 1 }, { ...base, mood: "none" }))).toEqual(["go-home"]);
  });
  it("홈에서는 열기·대기·누르기에 아무것도 하지 않는다", () => {
    expect(queueFor({ kind: "open" }, base)).toEqual([]);
    expect(queueFor({ kind: "idle" }, base)).toEqual([]);
    expect(queueFor({ kind: "tap" }, base)).toEqual([]);
  });
});

describe("queueFor — 상태 보러가기(방)", () => {
  const room = { ...base, room: true };
  it("부화할 차례면 열자마자 부화, 아니면 아무것도", () => {
    expect(ids(queueFor({ kind: "open" }, { ...room, pet: { stage: "baby", seenStage: "egg" }, stage: "egg" }))).toEqual(["hatch-egg"]);
    expect(queueFor({ kind: "open" }, room)).toEqual([]);
  });
  it("누르기: 알은 톡, 아기는 반가워함. 대기는 가끔 짧은 동작", () => {
    expect(ids(queueFor({ kind: "tap" }, { ...room, stage: "egg", pet: { stage: "egg", seenStage: "egg" } }))).toEqual(["egg-tap"]);
    expect(ids(queueFor({ kind: "tap" }, room))).toEqual(["room-hello"]);
    expect(ids(queueFor({ kind: "idle" }, room))).toEqual(["idle-blink"]);
    expect(ids(queueFor({ kind: "idle" }, { ...room, stage: "egg", pet: { stage: "egg", seenStage: "egg" } }))).toEqual(["egg-sway"]);
  });
});
