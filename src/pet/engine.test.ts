import { describe, expect, it } from "vitest";
import type { AnchorId } from "./anchors";
import type { Character } from "./character";
import type { PetStage } from "./data";
import { PetEngine } from "./engine";
import type { Pt } from "./path";
import type { Rig } from "./rig";

const rig: Rig = { id: "t", parts: [{ id: "body", at: [0, 0], pivot: [5, 10], size: [10, 10], z: 0, img: "b" }] };
const c: Character = {
  id: "draco", element: "fire", rigs: { egg: rig, baby: rig },
  clips: {
    lift: { ms: 100, tracks: { body: [{ t: 0, y: 0 }, { t: 100, y: -10, ease: "linear" }] } },
  },
  scripts: {
    up: { id: "up", steps: [{ do: "play", clip: "lift" }] },
    go: { id: "go", steps: [{ do: "fly", to: "card-right", ms: 100, clip: null }] },
    hi: { id: "hi", steps: [{ do: "say", text: "안녕 {name}" }, { do: "wait", ms: 50 }] },
    home: { id: "home", steps: [{ do: "fly", to: "rest", ms: 100, clip: null }] },
    chain: { id: "chain", then: "up", steps: [{ do: "wait", ms: 10 }] },
    grow: { id: "grow", steps: [{ do: "grow", to: "baby" }, { do: "signal", name: "hatched" }] },
    burn: { id: "burn", steps: [{ do: "fx", fx: "flame", ms: 200, at: "limit-end", wait: false }, { do: "wait", ms: 10 }] },
    lost: { id: "lost", steps: [{ do: "fly", to: "limit-card", ms: 100, clip: null }] },
    roam: { id: "roam", steps: [{ do: "fly", to: "card-right", ms: 1000, clip: null, arc: 0, wobble: 0, roam: { x: 100, y: 50, every: 500 } }] },
  },
  fx: { flame: { draw: () => null } },
  reactions: {}, shortReactions: {}, idles: {},
  lines: { none: "", ok: "", caution: "", bad: "", over: "" },
  returnTo: { baby: { home: "home", room: "home" } }, flyClip: {},
  rest: (stage: PetStage, _mood, room) =>
    stage === "egg" ? { to: "limit-end", scale: 1 } : room ? { to: "room-rest", scale: 1 } : { to: "call", scale: 0.5, hidden: true },
  restPose: () => ({}),
  placeholder: () => null,
};

function setup(stage: PetStage = "egg") {
  const spots: Partial<Record<AnchorId, Pt>> = { call: { x: 100, y: 40 }, "limit-end": { x: 300, y: 200 }, "card-right": { x: 500, y: 100 }, browse: { x: 200, y: 260 }, "room-rest": { x: 150, y: 300 } };
  const e = new PetEngine(c, stage, { name: "드라코" }, (id) => spots[id] ?? null, "ok", 0);
  return { e, spots };
}

describe("PetEngine", () => {
  it("roam: 날아가는 동안 곧은 길에서 벗어나 누비고, 도착하면 목표 자리, 끊기면 그 자리에서 이어 간다", () => {
    const { e, spots } = setup("baby");
    e.frame(0);
    e.play(["roam"], 0);
    const from = e.frame(0).pos;
    const to = spots["card-right"]!;
    // 곧은 길(from→to)에서 벗어난 정도
    let off = 0;
    const faces = new Set<number>();
    for (let t = 16; t < 1000; t += 16) {
      const f = e.frame(t);
      faces.add(f.facing);
      const u = (f.pos.x - from.x) / (to.x - from.x);
      off = Math.max(off, Math.abs(f.pos.y - (from.y + (to.y - from.y) * Math.min(1, Math.max(0, u)))));
    }
    expect(off).toBeGreaterThan(20);
    // 좌우로 오가며 보는 쪽도 바뀐다
    expect(faces.size).toBe(2);
    const done = e.frame(1016);
    expect(done.pos.x).toBeCloseTo(to.x, 0);
    expect(done.pos.y).toBeCloseTo(to.y, 0);

    e.play(["roam"], 2000);
    e.frame(2000);
    const mid = e.frame(2300).pos;
    e.play(["up"], 2300);
    const after = e.frame(2316).pos;
    expect(Math.hypot(after.x - mid.x, after.y - mid.y)).toBeLessThan(1);
  });

  it("tempo: 빠르기만큼 대본·말풍선이 느려진다(1.3이면 100ms 날기가 130ms)", () => {
    const spots: Partial<Record<AnchorId, Pt>> = { call: { x: 100, y: 40 }, "card-right": { x: 500, y: 100 }, "limit-end": { x: 300, y: 200 } };
    const e = new PetEngine({ ...c, tempo: 1.3 }, "baby", { name: "d" }, (id) => spots[id] ?? null, "ok", 0);
    e.play(["go"], 1000);
    expect(e.frame(1100).scriptId).toBe("go");
    expect(e.frame(1129).scriptId).toBe("go");
    expect(e.frame(1131).scriptId).not.toBe("go");
    e.say("안녕", 2000, 100);
    expect(e.frame(2129).bubble).toBe("안녕");
    expect(e.frame(2131).bubble).toBeNull();
  });
  it("뒤집혀도(facing -1) 세로 쏠림의 부품 회전은 그대로, 가로 쏠림은 거울처럼 뒤집힌다", () => {
    const wing = { body: { k: 200, damp: 13, gain: 0.02, gainY: 0.04, max: 18 } };
    const withWing: Character = {
      ...c, follow: wing,
      scripts: {
        ...c.scripts,
        down: { id: "down", steps: [{ do: "face", dir: 1 }, { do: "fly", to: "limit-card", ms: 100, clip: null }] },
        downL: { id: "downL", steps: [{ do: "face", dir: -1 }, { do: "fly", to: "limit-card", ms: 100, clip: null }] },
        left: { id: "left", steps: [{ do: "face", dir: -1 }, { do: "fly", to: "card-right", ms: 100, clip: null }] },
        right: { id: "right", steps: [{ do: "face", dir: 1 }, { do: "fly", to: "card-right", ms: 100, clip: null }] },
      },
    };
    // 부품 자체 회전각: 몸 행렬의 [m0,m1]에서 뒤집힘(facing)을 풀어 읽는다
    const rot = (id: string, from: Pt, to: Pt) => {
      const spots: Partial<Record<AnchorId, Pt>> = { "limit-end": from, "limit-card": to, "card-right": to };
      const e = new PetEngine(withWing, "egg", { name: "d" }, (a) => spots[a] ?? null, "ok", 0);
      e.frame(0);
      e.play([id], 0);
      let f = e.frame(0);
      for (let t = 16; t <= 64; t += 16) f = e.frame(t);
      return Math.atan2(f.placed[0].m[1], f.placed[0].m[0] * f.facing);
    };
    const v = rot("down", { x: 0, y: 0 }, { x: 0, y: 200 });
    const vL = rot("downL", { x: 0, y: 0 }, { x: 0, y: 200 });
    expect(Math.abs(v)).toBeGreaterThan(0.01);
    expect(vL).toBeCloseTo(v, 5);
    const h = rot("right", { x: 0, y: 0 }, { x: 200, y: 0 });
    const hL = rot("left", { x: 200, y: 0 }, { x: 0, y: 0 });
    expect(Math.abs(h)).toBeGreaterThan(0.01);
    expect(Math.abs(hL)).toBeGreaterThan(0.01);
  });
  it("follow가 있으면 날아가는 동안 그 부품에 회전이 더해지고, 출렁임이 끝날 때까지 busy", () => {
    const withFollow = { ...c, follow: { body: { k: 180, damp: 14, gain: 0.04, max: 25 } } };
    const spots: Partial<Record<AnchorId, Pt>> = { "limit-end": { x: 0, y: 200 }, "card-right": { x: 500, y: 200 } };
    const e = new PetEngine(withFollow, "egg", { name: "드라코" }, (id) => spots[id] ?? null, "ok", 0);
    e.frame(0);
    e.play(["go"], 0);
    let rotated = false;
    for (let t = 16; t <= 100; t += 16) {
      const m = e.frame(t).placed[0].m;
      if (Math.abs(m[1]) > 0.01) rotated = true;
    }
    expect(rotated).toBe(true);
    e.frame(116);
    expect(e.busy()).toBe(true);
  });
  it("일이 없으면 쉬는 자리에 있고 그리기를 멈춰도 된다", () => {
    const { e } = setup();
    expect(e.frame(0).pos).toEqual({ x: 300, y: 200 });
    expect(e.busy()).toBe(false);
  });

  it("쉬는 자리에 붙어 있으면 스크롤로 자리가 바뀌어도 따라간다", () => {
    const { e, spots } = setup();
    e.frame(0);
    spots["limit-end"] = { x: 300, y: 150 };
    expect(e.frame(16).pos).toEqual({ x: 300, y: 150 });
  });

  it("대본 줄을 차례로 실행하고 then으로 이어 간다", () => {
    const { e } = setup();
    e.play(["chain"], 0);
    expect(e.frame(0).scriptId).toBe("chain");
    expect(e.frame(15).scriptId).toBe("up");
    expect(e.frame(60).placed[0].m[5]).toBeLessThan(200 - 10);
    const end = e.frame(200);
    expect(end.scriptId).toBeNull();
    expect(e.busy()).toBe(false);
  });

  it("날아가는 동안 도착 자리를 매 장면 다시 잰다", () => {
    const { e, spots } = setup("baby");
    e.play(["go"], 0);
    const mid = e.frame(50).pos;
    expect(mid.x).toBeGreaterThan(100);
    expect(mid.x).toBeLessThan(500);
    spots["card-right"] = { x: 600, y: 100 };
    expect(e.frame(99).pos.x).toBeGreaterThan(550);
  });

  it("대본이 끝났는데 쉬는 자리가 아니면 돌아가기 대본으로 돌아간다", () => {
    const { e } = setup("baby");
    e.play(["go"], 0);
    e.frame(100);
    expect(e.frame(101).scriptId).toBe("home");
    const back = e.frame(250);
    expect(back.pos).toEqual({ x: 100, y: 40 });
    expect(back.scale).toBe(0.5);
    expect(back.scriptId).toBeNull();
    expect(e.atRest()).toBe(true);
  });

  it("끊고 이어 가기: 새 대본을 시작한 순간의 자세와 자리는 끊기 전과 같다", () => {
    const { e } = setup();
    e.play(["up"], 0);
    const before = e.frame(50);
    e.play(["go"], 50);
    const after = e.frame(50);
    expect(after.placed[0].m).toEqual(before.placed[0].m);
    expect(after.pos).toEqual(before.pos);
  });

  it("날던 중에 끊기면 그 자리에 멈춰 서고, 다음 날기는 거기서 출발한다", () => {
    const { e } = setup("baby");
    e.play(["go"], 0);
    const mid = e.frame(50).pos;
    e.play(["up"], 50);
    expect(e.frame(60).pos).toEqual(mid);
  });

  it("말풍선은 애칭을 채우고 1.8초 뒤 사라진다", () => {
    const { e } = setup();
    e.play(["hi"], 0);
    expect(e.frame(0).bubble).toBe("안녕 드라코");
    expect(e.frame(1900).bubble).toBeNull();
  });

  it("grow 단계는 단계와 쉬는 자리를 바꾸고, signal은 한 번만 꺼내진다", () => {
    const { e } = setup("egg");
    e.play(["grow"], 0);
    e.frame(0);
    expect(e.stage).toBe("baby");
    expect(e.takeSignals()).toEqual(["hatched"]);
    expect(e.takeSignals()).toEqual([]);
  });

  it("효과는 목표 자리를 매 장면 다시 재고, 끝나면 사라진다", () => {
    const { e, spots } = setup();
    e.play(["burn"], 0);
    expect(e.frame(5).fx[0].target).toEqual({ x: 300, y: 200 });
    spots["limit-end"] = { x: 300, y: 260 };
    expect(e.frame(8).fx[0].target).toEqual({ x: 300, y: 260 });
    e.frame(100);
    expect(e.busy()).toBe(true);
    expect(e.frame(201).fx).toEqual([]);
    expect(e.busy()).toBe(false);
  });

  it("없는 자리로 날아가면 쉬는 자리로 간다", () => {
    const { e } = setup();
    e.play(["lost"], 0);
    expect(e.frame(150).pos).toEqual({ x: 300, y: 200 });
  });

  it("정리하면(앱을 나갔다 옴·거래 화면) 하던 일을 버리고 쉬는 자리로", () => {
    const { e } = setup("baby");
    e.play(["go"], 0);
    e.frame(50);
    e.settle();
    const f = e.frame(50);
    expect(f.pos).toEqual({ x: 100, y: 40 });
    expect(f.scriptId).toBeNull();
    expect(e.busy()).toBe(false);
  });

  it("없는 대본 이름은 건너뛴다", () => {
    const { e } = setup();
    e.play(["nope", "up"], 0);
    expect(e.frame(0).scriptId).toBe("up");
  });
  it("홈 아기의 쉬는 자리는 부르기 버튼이고, 쉬는 동안 hidden", () => {
    const { e } = setup("baby");
    const f = e.frame(0);
    expect(f.pos).toEqual({ x: 100, y: 40 });
    expect(f.hidden).toBe(true);
    expect(e.out()).toBe(false);
    e.play(["go"], 0);
    expect(e.frame(10).hidden).toBe(false);
    expect(e.out()).toBe(true);
  });

  it("방에서는 쉬는 자리가 room-rest이고 숨지 않는다", () => {
    const e = new PetEngine(c, "baby", { name: "드라코" }, (id) => ({ "room-rest": { x: 150, y: 300 } } as Partial<Record<AnchorId, Pt>>)[id] ?? null, "ok", 0, { room: true });
    const f = e.frame(0);
    expect(f.pos).toEqual({ x: 150, y: 300 });
    expect(f.hidden).toBe(false);
  });

  it("scroll 단계: 거리/속도만큼(최대 maxMs) 걸리고, 그동안 scrollY가 from→to", () => {
    const focus: number[] = [];
    const e = new PetEngine(c, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0, {
      room: false,
      scrollRange: (to) => (to === "bottom" ? { from: 0, to: 1000 } : to === "top" ? { from: 1000, to: 0 } : null),
      focus: (i) => focus.push(i),
    });
    e.playScripts([{ id: "s", steps: [{ do: "focus", index: 2 }, { do: "scroll", to: "bottom" }, { do: "scroll", to: "top", speed: 2500, maxMs: 300 }] }], 0);
    expect(focus).toEqual([2]);
    expect(e.frame(0).scrollY).toBeCloseTo(0);
    expect(e.frame(1000).scrollY).toBeCloseTo(500, 0); // 500px/s → 2초 중 가운데
    expect(e.frame(2000 + 150).scrollY).toBeCloseTo(500, 0); // 위로: 2500px/s면 400ms지만 최대 300ms
    // 끝난 뒤 첫 장면은 목표 위치를 정확히 한 번 내보내고, 그다음부터 null
    expect(e.frame(2400).scrollY).toBe(0);
    expect(e.frame(2416).scrollY).toBeNull();
  });

  it("스크롤 단계가 중간 장면에서 끝나도 마지막에 목표 위치에 정확히 놓인다", () => {
    const e = new PetEngine(c, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0, {
      room: false, scrollRange: () => ({ from: 0, to: 1000 }),
    });
    e.playScripts([{ id: "s", steps: [{ do: "scroll", to: "bottom" }, { do: "wait", ms: 100 }] }], 0);
    expect(e.frame(1990).scrollY).toBeLessThan(1000);
    expect(e.frame(2010).scrollY).toBe(1000); // 다음 단계(기다림)로 넘어간 첫 장면
    expect(e.frame(2026).scrollY).toBeNull();
  });

  it("숨은 자리(버튼 안)에 들어가면 출렁임이 남아 있어도 그리기를 멈춘다", () => {
    const withFollow = { ...c, follow: { body: { k: 60, damp: 2, gain: 0.08, max: 25 } } };
    const spots: Partial<Record<AnchorId, Pt>> = { call: { x: 100, y: 40 }, "card-right": { x: 140, y: 80 } };
    const e = new PetEngine(withFollow, "baby", { name: "드라코" }, (id) => spots[id] ?? null, "ok", 0);
    e.frame(0);
    e.play(["go"], 0);
    for (let t = 16; t <= 112; t += 16) e.frame(t); // card-right 도착 → 돌아가기(home) 시작
    for (let t = 128; t <= 400; t += 16) e.frame(t); // 버튼으로 돌아와 숨음
    const f = e.frame(416);
    expect(f.hidden).toBe(true);
    expect(e.busy()).toBe(false);
  });

  it("enqueue: 하던 대본을 끊지 않고 뒤에 잇는다(하던 게 없으면 바로)", () => {
    const { e } = setup("baby");
    e.play(["go"], 0);
    e.enqueue(["hi", "nope"], 50);
    expect(e.frame(60).scriptId).toBe("go");
    expect(e.frame(101).scriptId).toBe("hi");
    const idle = setup("baby").e;
    idle.enqueue(["hi"], 0);
    expect(idle.frame(0).scriptId).toBe("hi");
  });

  it("scroll 목표가 없으면(초점 없음) 바로 다음 단계, 6초를 넘지 않는다", () => {
    const e = new PetEngine(c, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0, {
      room: false, scrollRange: (to) => (to === "bottom" ? { from: 0, to: 100_000 } : null),
    });
    e.playScripts([{ id: "s", steps: [{ do: "scroll", to: "focus" }, { do: "scroll", to: "bottom" }] }], 0);
    expect(e.frame(1).scrollY).not.toBeNull();
    expect(e.frame(6001).scrollY).toBe(100_000);
    expect(e.frame(6017).scrollY).toBeNull();
  });

  it("playScripts는 이름 있는 대본과 이름 없는 대본을 섞어 차례로 실행한다", () => {
    const { e } = setup("baby");
    e.playScripts(["chain", { id: "made", steps: [{ do: "wait", ms: 30 }] }], 0);
    expect(e.frame(0).scriptId).toBe("chain");
    expect(e.frame(15).scriptId).toBe("up");
    expect(e.frame(120).scriptId).toBe("made");
  });

  it("끊으면 스크롤도 멈춘다", () => {
    const e = new PetEngine(c, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0, {
      room: false, scrollRange: () => ({ from: 0, to: 1000 }),
    });
    e.playScripts([{ id: "s", steps: [{ do: "scroll", to: "bottom" }] }], 0);
    e.frame(100);
    e.play(["home"], 100);
    expect(e.frame(116).scrollY).toBeNull();
  });

  it("fx-stop: 이름이 그것으로 시작하는 켜진 효과를 끈다(대본이 바뀌어도 남는 효과를 끝낼 때)", () => {
    const withCard: Character = { ...c, fx: { flame: { draw: () => null }, "card-out": { draw: () => null }, "card-in": { draw: () => null } } };
    const e = new PetEngine(withCard, "baby", { name: "드라코" }, () => ({ x: 0, y: 0 }), "ok", 0);
    e.playScripts([{ id: "a", steps: [{ do: "fx", fx: "card-out", ms: 5000, wait: false }, { do: "fx", fx: "flame", ms: 5000, wait: false }] }], 0);
    expect(e.frame(10).fx.map((f) => f.fx)).toEqual(["card-out", "flame"]);
    e.playScripts([{ id: "b", steps: [{ do: "fx-stop", fx: "card-" }, { do: "fx", fx: "card-in", ms: 300, wait: false }, { do: "wait", ms: 50 }] }], 20);
    expect(e.frame(30).fx.map((f) => f.fx)).toEqual(["flame", "card-in"]);
  });

  it("after: 하던 대본은 끝까지 두고 남은 줄만 바꾼다(하던 게 없으면 바로)", () => {
    const { e } = setup("baby");
    e.play(["chain", "hi"], 0);
    e.after(["home"], 5);
    expect(e.frame(5).scriptId).toBe("chain");
    // chain의 then(up)은 남은 줄이라 버려진다
    expect(e.frame(15).scriptId).toBe("home");
    const idle = setup("baby").e;
    idle.after(["hi"], 0);
    expect(idle.frame(0).scriptId).toBe("hi");
  });
});
