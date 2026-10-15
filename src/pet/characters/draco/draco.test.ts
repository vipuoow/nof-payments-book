import { describe, expect, it } from "vitest";
import { ANCHORS } from "@/pet/anchors";
import { PET_STAGES } from "@/pet/data";
import type { Step } from "@/pet/script";
import { DRACO_IMGS } from "./imgs";
import { draco } from "./index";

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
      if (s.do === "grow") expect(draco.rigs[s.to], `${id}: 뼈대 ${s.to}`).toBeDefined();
    };
    for (const [id, script] of Object.entries(draco.scripts)) {
      expect(script.id).toBe(id);
      if (script.rig) expect(draco.rigs[script.rig]).toBeDefined();
      if (script.then) expect(draco.scripts[script.then], `${id}: 다음 ${script.then}`).toBeDefined();
      script.steps.forEach((s) => check(id, s));
    }
  });

  it("반응·짧은 반응·대기·돌아가기·나는 동작이 가리키는 것이 있다", () => {
    const lists = [draco.reactions, draco.shortReactions].flatMap((r) => Object.values(r).flatMap((m) => Object.values(m!).flat()));
    for (const id of [...lists, ...Object.values(draco.idles).flat(), ...Object.values(draco.returnTo)]) {
      expect(draco.scripts[id!], id).toBeDefined();
    }
    for (const id of Object.values(draco.flyClip)) expect(draco.clips[id!], id).toBeDefined();
    for (const stage of ["egg", "baby"] as const) {
      for (const mood of ["ok", "caution", "bad", "over"] as const) expect(draco.reactions[stage]![mood].length, `${stage}/${mood}`).toBeGreaterThan(0);
    }
  });

  it("쉬는 자리: 알은 한도 선(한도 없으면 카드 오른쪽 위), 아기는 대기 자리에 작게", () => {
    expect(draco.rest("egg", "ok")).toEqual({ to: "limit-end", scale: 1 });
    expect(draco.rest("egg", "none")).toEqual({ to: "limit-card", scale: 1 });
    expect(draco.rest("baby", "over").to).toBe("perch");
    expect(draco.rest("baby", "ok").scale).toBeLessThan(0.7);
  });

  it("알의 금은 부화도를 따른다", () => {
    expect(draco.restPose("egg", 10)).toEqual({ crack: { img: "none" } });
    expect(draco.restPose("egg", 65)).toEqual({ crack: { img: "egg-crack-2" } });
  });

  it("1-1은 알과 아기 뼈대가 있다", () => {
    expect(PET_STAGES.filter((s) => draco.rigs[s])).toEqual(["egg", "baby"]);
  });
});
