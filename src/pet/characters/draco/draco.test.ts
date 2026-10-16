import { describe, expect, it } from "vitest";
import { ANCHORS } from "@/pet/anchors";
import { PET_STAGES } from "@/pet/data";
import type { Step } from "@/pet/script";
import { DRACO_IMGS } from "./imgs";
import { draco } from "./index";
import { browseScripts } from "./scripts";

const parts = new Set(Object.values(draco.rigs).flatMap((r) => r!.parts.map((p) => p.id)));
const imgs = new Set<string>(DRACO_IMGS);
const targets = new Set<string>([...ANCHORS, "rest"]);

describe("드라코 설정 검사(새 동작·대본을 더할 때 실수를 잡는다)", () => {
  it("뼈대: 부모가 있고, 기본 그림이 그림 이름 목록에 있다", () => {
    for (const rig of Object.values(draco.rigs)) {
      const ids = new Set(rig!.parts.map((p) => p.id));
      for (const p of rig!.parts) {
        if (p.parent) expect(ids.has(p.parent), `${rig!.id}/${p.id}의 부모`).toBe(true);
        expect(imgs.has(p.img), `${p.id}의 그림 ${p.img}`).toBe(true);
      }
    }
  });

  it("동작: 있는 부품만 움직이고, 열쇠는 시각 순서이며 길이 안에 있고, 교체 그림은 목록에 있다", () => {
    for (const [id, clip] of Object.entries(draco.clips)) {
      expect(clip.ms, id).toBeGreaterThan(0);
      for (const [part, keys] of Object.entries(clip.tracks)) {
        expect(parts.has(part), `${id}: 없는 부품 ${part}`).toBe(true);
        keys.forEach((k, i) => {
          expect(k.t, `${id}/${part}`).toBeGreaterThanOrEqual(i ? keys[i - 1].t : 0);
          expect(k.t, `${id}/${part}`).toBeLessThanOrEqual(clip.ms);
          if (k.img) expect(imgs.has(k.img), `${id}: 없는 그림 ${k.img}`).toBe(true);
        });
      }
    }
  });

  it("대본: 이름이 열쇠와 같고, 쓰는 동작·효과·자리·뼈대·다음 대본이 모두 있다", () => {
    const check = (id: string, s: Step) => {
      if (s.do === "play") expect(draco.clips[s.clip], `${id}: 동작 ${s.clip}`).toBeDefined();
      if (s.do === "layer" && s.clip) expect(draco.clips[s.clip], `${id}: 동작 ${s.clip}`).toBeDefined();
      if (s.do === "fly" && s.clip) expect(draco.clips[s.clip], `${id}: 동작 ${s.clip}`).toBeDefined();
      if (s.do === "fly" || s.do === "place") expect(targets.has(s.to), `${id}: 자리 ${s.to}`).toBe(true);
      if (s.do === "fx") {
        expect(draco.fx[s.fx], `${id}: 효과 ${s.fx}`).toBeDefined();
        if (s.at) expect(targets.has(s.at), `${id}: 자리 ${s.at}`).toBe(true);
      }
      if (s.do === "fx-stop") expect(Object.keys(draco.fx).some((k) => k.startsWith(s.fx)), `${id}: 끌 효과 ${s.fx}`).toBe(true);
      if (s.do === "grow") expect(draco.rigs[s.to], `${id}: 뼈대 ${s.to}`).toBeDefined();
    };
    for (const [id, script] of Object.entries(draco.scripts)) {
      expect(script.id).toBe(id);
      if (script.rig) expect(draco.rigs[script.rig]).toBeDefined();
      if (script.then) expect(draco.scripts[script.then], `${id}: 다음 ${script.then}`).toBeDefined();
      script.steps.forEach((s) => check(id, s));
    }
    for (const [big, scrollable] of [[3, true], [2, false], [0, true], [0, false]] as const) {
      for (const script of browseScripts(big, scrollable)) script.steps.forEach((s) => check(script.id, s));
    }
  });

  it("반응·짧은 반응·대기·돌아가기·나는 동작이 가리키는 것이 있다", () => {
    const lists = [draco.reactions, draco.shortReactions].flatMap((r) => Object.values(r).flatMap((m) => Object.values(m!).flat()));
    for (const id of [...lists, ...Object.values(draco.idles).flat(), ...Object.values(draco.returnTo).flatMap((r) => Object.values(r!))]) {
      expect(draco.scripts[id!], id).toBeDefined();
    }
    for (const id of Object.values(draco.flyClip)) expect(draco.clips[id!], id).toBeDefined();
    for (const stage of ["baby"] as const) {
      for (const mood of ["ok", "caution", "bad", "over"] as const) expect(draco.reactions[stage]![mood].length, `${stage}/${mood}`).toBeGreaterThan(0);
    }
  });

  it("쉬는 자리: 홈 아기는 부르기 버튼 안에 숨고, 알·방에서는 방 쉬는 자리", () => {
    expect(draco.rest("baby", "ok", false)).toEqual({ to: "call", scale: 0.5, hidden: true });
    expect(draco.rest("baby", "over", true).to).toBe("room-rest");
    expect(draco.rest("egg", "ok", false).to).toBe("room-rest");
  });

  it("1-1은 알과 아기 뼈대가 있다", () => {
    expect(PET_STAGES.filter((s) => draco.rigs[s])).toEqual(["egg", "baby"]);
  });
});

describe("달 넘기기 대본", () => {
  const steps = (id: string) => draco.scripts[id].steps;
  it.each([["month-grab-left", "card-left", "card-out-right"], ["month-grab-right", "card-right", "card-out-left"]] as const)(
    "%s: 카드 가장자리로 빠르게(0.3초 안) 날아가 잡고, 끌어내기 시작한 뒤 'flip' 신호를 보낸다",
    (id, edge, out) => {
      const s = steps(id);
      const fly = s.find((x) => x.do === "fly");
      expect(fly).toMatchObject({ to: edge });
      expect((fly as { ms?: number }).ms).toBeLessThanOrEqual(300);
      const fx = s.findIndex((x) => x.do === "fx" && x.fx === out);
      const flip = s.findIndex((x) => x.do === "signal" && x.name === "flip");
      expect(fx).toBeGreaterThan(-1);
      expect(flip).toBeGreaterThan(fx);
      // 신호까지(날기 + 끌기 시작) 0.5초 안
      const ms = s.slice(0, flip).reduce((sum, x) => sum + ("ms" in x && x.do !== "fx" ? x.ms ?? 0 : 0), 0);
      expect(ms).toBeLessThanOrEqual(500);
    },
  );
  it.each([["month-in-left", "card-in-left"], ["month-in-right", "card-in-right"]] as const)("%s: 끌어낸 효과를 끄고 새 카드를 들여온다", (id, fx) => {
    const s = steps(id);
    expect(s[0]).toEqual({ do: "fx-stop", fx: "card-" });
    expect(s.some((x) => x.do === "fx" && x.fx === fx)).toBe(true);
  });
});

describe("browseScripts", () => {
  it("큰 결제마다 초점→스크롤→내려가 화내고 불→다시 위로, 끝은 맨 아래→맨 위", () => {
    const s = browseScripts(2, true);
    expect(s.map((x) => x.id)).toEqual(["browse-big-0", "browse-big-1", "browse-end"]);
    expect(s[1].steps[0]).toEqual({ do: "focus", index: 1 });
    expect(s[1].steps.some((x) => x.do === "fx" && x.at === "tx-focus")).toBe(true);
    expect(s[2].steps.filter((x) => x.do === "scroll").map((x) => (x as { to: string }).to)).toEqual(["bottom", "top"]);
  });
  it("스크롤할 게 없으면 화면은 그대로 두고 마지막 줄까지 날아갔다 온다", () => {
    const end = browseScripts(0, false)[0];
    expect(end.id).toBe("browse-end");
    expect(end.steps.some((x) => x.do === "scroll")).toBe(false);
    expect(end.steps.some((x) => x.do === "fly" && x.to === "list-end")).toBe(true);
  });
});
