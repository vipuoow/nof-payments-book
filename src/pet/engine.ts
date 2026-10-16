import { ease, mix, sampleClip, stack, type Pose } from "./anim";
import type { AnchorId } from "./anchors";
import type { Character } from "./character";
import type { PetStage } from "./data";
import { Follow } from "./follow";
import { facingFor, flightMs, flightPoint, roamOffset, type Pt, type Roam } from "./path";
import { apply, placeParts, type Mat, type Placed, type Rig } from "./rig";
import type { Mood } from "./rules";
import { fill, ScriptRun, stepMs, type Script, type Step, type Target } from "./script";

const BLEND_MS = 180;
const BUBBLE_MS = 1800;
const SCROLL_SPEED = 500;
const SCROLL_MAX_MS = 6000;

export type EngineIO = {
  /** 상태 보러가기 칸(방)에서 도는가. 쉬는 자리·돌아가기 대본이 달라진다 */
  room: boolean;
  /** 스크롤 단계의 시작·목표(문서 위치 px). 목표가 없으면 null */
  scrollRange?: (to: "bottom" | "top" | "focus") => { from: number; to: number } | null;
  /** 큰 결제 줄 index번째를 초점으로(-1이면 없음) */
  focus?: (index: number) => void;
};

export type ActiveFx = { id: string; fx: string; start: number; ms: number; target: Pt | null; origin: Pt; at: AnchorId | null };
export type Frame = {
  now: number;
  rig: Rig;
  placed: Placed[];
  pos: Pt;
  facing: 1 | -1;
  scale: number;
  fx: ActiveFx[];
  bubble: string | null;
  scriptId: string | null;
  points: { mouth: Pt; head: Pt; body: Pt };
  /** 스크롤 단계 중이면 이번 장면의 문서 스크롤 위치(px), 아니면 null */
  scrollY: number | null;
  /** 숨은 쉬는 자리(홈 부르기 버튼 안)에서 쉬는 중이라 그리지 않는다 */
  hidden: boolean;
};
type Attach = { to: AnchorId; dx: number; dy: number };
type Fly = { from: Pt; fromScale: number; to: Attach; toScale: number; arc?: number; wobble?: number };

/**
 * 캐릭터 한 마리의 움직임 관리자(화면 그리기와 무관). 대본 줄을 차례로 실행하고 매 장면의 자세·자리·효과·말풍선을 계산한다.
 * - 새 대본이 오면 하던 것을 끊고 지금 자세에서 180ms 동안 부드럽게 이어 간다. 날던 중이면 그 자리에 멈춰 선다.
 * - 대본이 다 끝났는데 쉬는 자리가 아니면 캐릭터의 돌아가기 대본으로 돌아간다(없으면 바로 쉬는 자리).
 * - 자리에 붙어 있는 동안과 날아가는 동안에는 매 장면 그 자리를 다시 재서 스크롤과 화면 크기를 따라간다.
 */
export class PetEngine {
  private _stage: PetStage;
  private rigStage: PetStage;
  private mood: Mood;
  private rest: { to: AnchorId; scale: number; hidden?: boolean };
  private queue: Array<string | Script> = [];
  private scroll: { from: number; to: number; start: number; ms: number } | null = null;
  /** 스크롤 단계가 끝까지 갔으면 다음 장면에 목표 위치를 정확히 한 번 내보낸다(중간 장면 값으로 끝나지 않게) */
  private scrollLanded: number | null = null;
  private run: ScriptRun | null = null;
  private runId: string | null = null;
  private lastId: string | null = null;
  private stepClip: { clip: string; start: number } | null = null;
  private layerClip: string | null = null;
  private fly: Fly | null = null;
  /** 돌아다니기 중인 단계(fly·scroll의 roam)와 이번 장면의 자리 차이 */
  private roam: { r: Roam; start: number; ms: number } | null = null;
  private roamOff: Pt = { x: 0, y: 0 };
  private flyU = 0;
  private attach: Attach | null;
  private pos: Pt = { x: 0, y: 0 };
  private scale: number;
  private facing: 1 | -1 = 1;
  private fx: { id: string; fx: string; start: number; ms: number; at: AnchorId | null; origin: Pt }[] = [];
  private bubble: { text: string; until: number } | null = null;
  private blend: { from: Pose; start: number } | null = null;
  private lastPose: Pose = {};
  private signals: string[] = [];
  private seq = 0;
  private follow: Follow;
  private lastNow: number | null = null;

  constructor(
    private readonly c: Character,
    stage: PetStage,
    private readonly vars: Record<string, string>,
    private readonly spot: (id: AnchorId) => Pt | null,
    mood: Mood,
    private readonly growth: number,
    private readonly io: EngineIO = { room: false },
  ) {
    this._stage = stage;
    this.rigStage = stage;
    this.mood = mood;
    this.rest = c.rest(stage, mood, io.room);
    this.attach = { to: this.rest.to, dx: 0, dy: 0 };
    this.scale = this.rest.scale;
    this.follow = new Follow(c.follow ?? {});
  }

  get stage(): PetStage {
    return this._stage;
  }

  /** 대본 줄을 바꾼다(하던 것은 끊는다). 없는 이름은 건너뛴다 */
  play(ids: string[], now: number) {
    this.playScripts(ids, now);
  }

  /** 이름 있는 대본과 이름 없는 대본(그때 만든 것)을 섞은 줄로 바꾼다. 없는 이름은 건너뛴다 */
  playScripts(list: Array<string | Script>, now: number) {
    this.replace(list.filter((x) => typeof x !== "string" || this.c.scripts[x]), null, this.clock(now));
  }

  /** 하던 대본을 끊지 않고 줄 끝에 더한다(하던 게 없으면 바로 시작). 없는 이름은 건너뛴다 */
  enqueue(list: Array<string | Script>, now: number) {
    const ok = list.filter((x) => typeof x !== "string" || this.c.scripts[x]);
    if (!this.run) this.playScripts(ok, now);
    else this.queue.push(...ok);
  }

  /** 하던 대본은 끝까지 두고 남은 줄(then으로 이어질 것 포함)을 이것으로 바꾼다(하던 게 없으면 바로 시작). 없는 이름은 건너뛴다 */
  after(list: Array<string | Script>, now: number) {
    const ok = list.filter((x) => typeof x !== "string" || this.c.scripts[x]);
    if (!this.run) this.playScripts(ok, now);
    else this.queue = ok;
  }

  /** 미리보기 화면용: 이름 없는 대본 하나 */
  playScript(script: Script, now: number) {
    this.replace([], script, this.clock(now));
  }

  say(text: string, now: number, ms = BUBBLE_MS) {
    this.sayAt(text, this.clock(now), ms);
  }

  /** 단계 바꾸기(부화). 뼈대와 쉬는 자리가 바뀐다 */
  grow(stage: PetStage) {
    this._stage = stage;
    this.rigStage = stage;
    this.rest = this.c.rest(stage, this.mood, this.io.room);
  }

  /** 보고 있는 달의 기분이 바뀜. 쉬던 중이면 새 쉬는 자리로 옮겨 붙는다 */
  setMood(mood: Mood) {
    const resting = this.atRest() && !this.run;
    this.mood = mood;
    this.rest = this.c.rest(this._stage, mood, this.io.room);
    if (resting) {
      this.attach = { to: this.rest.to, dx: 0, dy: 0 };
      this.scale = this.rest.scale;
    }
  }

  /** 하던 일을 모두 버리고 쉬는 자리의 기본 자세로(앱을 나갔다 옴·거래 화면·동작 줄이기) */
  settle() {
    this.queue = [];
    this.run = null;
    this.runId = null;
    this.fly = null;
    this.stepClip = null;
    this.layerClip = null;
    this.fx = [];
    this.bubble = null;
    this.blend = null;
    this.scroll = null;
    this.scrollLanded = null;
    this.endRoam();
    this.rigStage = this._stage;
    this.attach = { to: this.rest.to, dx: 0, dy: 0 };
    this.scale = this.rest.scale;
    this.follow.reset();
  }

  /** 계속 그려야 하나(대본·효과·말풍선·이어 가기 중) */
  busy(): boolean {
    return this.run !== null || this.fx.length > 0 || this.bubble !== null || this.blend !== null || !this.follow.settled();
  }

  /** 숨은 자리에서 나와 있나(대본 중이거나 쉬는 자리가 아님) */
  out(): boolean {
    return this.run !== null || !this.atRest();
  }

  atRest(): boolean {
    return !this.fly && !!this.attach && this.attach.to === this.rest.to && this.attach.dx === 0 && this.attach.dy === 0;
  }

  takeSignals(): string[] {
    const s = this.signals;
    this.signals = [];
    return s;
  }

  frame(real: number): Frame {
    const now = this.clock(real);
    for (let guard = 0; this.run && guard < 16; guard++) {
      const r = this.run.advance(now);
      if (!r.done) {
        this.flyU = r.u;
        break;
      }
      this.land();
      this.next(now);
    }
    if (this.roam) {
      const prev = this.roamOff.x;
      this.roamOff = roamOffset((now - this.roam.start) / Math.max(1, this.roam.ms), this.roam.ms, this.roam.r);
      // 누비는 쪽을 본다(날기 중이면 가는 쪽과 더해서)
      const vx = this.roamOff.x - prev + (this.fly ? Math.sign(this.where(this.fly.to).x - this.fly.from.x) : 0);
      if (Math.abs(vx) > 0.5) this.facing = vx > 0 ? 1 : -1;
    }
    const pos = this.here();
    const hidden = !!this.rest.hidden && !this.run && !this.blend && this.atRest();
    const scale = this.fly ? this.fly.fromScale + (this.fly.toScale - this.fly.fromScale) * ease("inOut", this.flyU) : this.scale;

    const layers: Pose[] = [this.c.restPose(this.rigStage)];
    const layer = this.layerClip ? this.c.clips[this.layerClip] : undefined;
    if (layer) layers.push(sampleClip(layer, now));
    const clip = this.stepClip ? this.c.clips[this.stepClip.clip] : undefined;
    if (clip && this.stepClip) layers.push(sampleClip(clip, now - this.stepClip.start));
    let pose = stack(...layers);
    if (this.blend) {
      const w = (now - this.blend.start) / BLEND_MS;
      if (w >= 1) this.blend = null;
      else pose = mix(this.blend.from, pose, Math.max(0, w));
    }
    // 따라오는 움직임: 몸 속도의 반대쪽으로 부품이 늦게 돌고 멈추면 출렁이다 가라앉는다
    const dt = this.lastNow === null ? 0 : now - this.lastNow;
    this.lastNow = now;
    // 숨은 자리(버튼 안)에서는 그리지 않으므로 출렁임도 버린다(그리기를 멈출 수 있게)
    if (hidden) this.follow.reset();
    const swing = hidden ? { h: {}, v: {} } : this.follow.step(dt, pos);
    for (const part of Object.keys(swing.h)) {
      // 가로 쏠림은 몸이 뒤집히면 같이 뒤집고, 세로 쏠림은 화면 기준 그대로 둔다
      const deg = swing.h[part] * this.facing + swing.v[part];
      if (!deg) continue;
      pose = { ...pose, [part]: { ...pose[part], rot: (pose[part]?.rot ?? 0) + deg } };
    }
    this.lastPose = pose;

    this.fx = this.fx.filter((f) => now - f.start < f.ms);
    if (this.bubble && now >= this.bubble.until) this.bubble = null;

    const rig = this.c.rigs[this.rigStage]!;
    const origin: Mat = [scale * this.facing, 0, 0, scale, pos.x, pos.y];
    const placed = placeParts(rig, pose, origin);
    return {
      now, rig, placed, pos, facing: this.facing, scale,
      fx: this.fx.map((f) => ({ id: f.id, fx: f.fx, start: f.start, ms: f.ms, origin: f.origin, at: f.at, target: f.at ? this.spot(f.at) : null })),
      bubble: this.bubble?.text ?? null,
      scriptId: this.runId,
      points: pointsOf(placed, pos),
      scrollY: this.scrollY(now),
      hidden,
    };
  }

  /**
   * 바깥 시간(performance.now) → 캐릭터 시간. 빠르기(tempo)만큼 느리게 흐른다.
   * 바깥에서 받는 now는 모두 여기를 한 번만 거치고, 안쪽(대본·효과·Frame.now)은 캐릭터 시간만 쓴다
   */
  private clock(now: number): number {
    return now / (this.c.tempo ?? 1);
  }

  private sayAt(text: string, now: number, ms = BUBBLE_MS) {
    this.bubble = { text: fill(text, this.vars), until: now + ms };
  }

  private scrollY(now: number): number | null {
    if (this.scroll) {
      this.scrollLanded = null;
      return this.scroll.from + (this.scroll.to - this.scroll.from) * ease("inOut", Math.min(1, (now - this.scroll.start) / Math.max(1, this.scroll.ms)));
    }
    const landed = this.scrollLanded;
    this.scrollLanded = null;
    return landed;
  }

  private replace(ids: Array<string | Script>, script: Script | null, now: number) {
    this.blend = { from: this.lastPose, start: now };
    this.interrupt();
    this.queue = ids;
    if (script) this.begin(script, now);
    else this.next(now);
  }

  /** 하던 대본을 그 자리에서 멈춘다(날던 중이면 지금 자리에 멈춰 선다) */
  private interrupt() {
    if (this.fly || this.roam) {
      this.pos = this.here();
      this.fly = null;
      this.attach = null;
    }
    this.endRoam();
    this.run = null;
    this.runId = null;
    this.stepClip = null;
    this.scroll = null;
    this.scrollLanded = null;
  }

  /** 돌아다니기 끝(끝에는 자리 차이가 거의 0이라 원래 자리로 이어진다) */
  private endRoam() {
    this.roam = null;
    this.roamOff = { x: 0, y: 0 };
  }

  /** 스크롤 단계가 다 끝났다: 목표 위치를 남겨 다음 장면에 내보낸다 */
  private endScroll() {
    if (this.scroll) this.scrollLanded = this.scroll.to;
    this.scroll = null;
  }

  private next(now: number) {
    const done = this.runId;
    if (done) this.lastId = done;
    // 대본이 끝나면 스크롤 단계도 끝난다(마지막 단계가 스크롤이면 목표 위치에 정확히 둔다)
    this.endScroll();
    this.endRoam();
    const item = this.queue.shift();
    if (item) {
      this.begin(typeof item === "string" ? this.c.scripts[item] : item, now);
      return;
    }
    this.run = null;
    this.runId = null;
    this.stepClip = null;
    this.layerClip = null;
    if (this.atRest()) return;
    const back = this.c.returnTo[this._stage]?.[this.io.room ? "room" : "home"];
    if (back && this.lastId !== back && this.c.scripts[back]) {
      this.begin(this.c.scripts[back], now);
      return;
    }
    this.attach = { to: this.rest.to, dx: 0, dy: 0 };
    this.scale = this.rest.scale;
    this.pos = this.where(this.attach);
  }

  /** 대본을 now에 시작한다(첫 단계에 들어간다) */
  private begin(s: Script, now: number) {
    if (s.rig && this.c.rigs[s.rig]) this.rigStage = s.rig;
    if (s.then) this.queue.unshift(s.then);
    this.runId = s.id;
    this.run = new ScriptRun(s, (step) => this.msOf(step), (step, _i, at) => this.enter(step, at));
    this.run.advance(now);
  }

  private msOf(step: Step): number {
    // 스크롤 길이는 단계에 들어갈 때(enter) 거리로 정해 둔다. ScriptRun은 onEnter 다음에 msOf를 부른다
    if (step.do === "scroll") return this.scroll?.ms ?? 0;
    return stepMs(step, (id) => this.c.clips[id]?.ms ?? 0, () => (this.fly ? flightMs(this.fly.from, this.where(this.fly.to)) : 0));
  }

  private target(to: Target, dx = 0, dy = 0): Attach {
    return { to: to === "rest" ? this.rest.to : to, dx, dy };
  }

  private enter(step: Step, at: number) {
    this.land();
    this.endScroll();
    this.endRoam();
    this.stepClip = null;
    switch (step.do) {
      case "fly": {
        const from = this.here();
        const to = this.target(step.to, step.dx, step.dy);
        const toScale = step.scale ?? (step.to === "rest" ? this.rest.scale : this.scale);
        this.pos = from;
        this.attach = null;
        this.flyU = 0;
        this.fly = { from, fromScale: this.scale, to, toScale, arc: step.arc, wobble: step.wobble };
        this.facing = facingFor(from, this.where(to), this.facing);
        const clip = step.clip === undefined ? this.c.flyClip[this.rigStage] : step.clip;
        if (clip) this.stepClip = { clip, start: at };
        if (step.roam) this.roam = { r: step.roam, start: at, ms: step.ms ?? flightMs(from, this.where(to)) };
        break;
      }
      case "place":
        this.follow.reseed(this.where(this.target(step.to, step.dx, step.dy)));
        this.attach = this.target(step.to, step.dx, step.dy);
        if (step.scale !== undefined) this.scale = step.scale;
        break;
      case "play":
        this.stepClip = { clip: step.clip, start: at };
        break;
      case "layer":
        this.layerClip = step.clip;
        break;
      case "fx":
        this.fx.push({ id: `fx${this.seq++}`, fx: step.fx, start: at, ms: step.ms, at: step.at ?? null, origin: this.here() });
        break;
      case "fx-stop":
        this.fx = this.fx.filter((f) => !f.fx.startsWith(step.fx));
        break;
      case "say":
        this.sayAt(step.text, at, step.ms);
        break;
      case "face":
        this.facing = step.dir;
        break;
      case "grow":
        this.grow(step.to);
        break;
      case "signal":
        this.signals.push(step.name);
        break;
      case "wait":
        break;
      case "scroll": {
        const r = this.io.scrollRange?.(step.to) ?? null;
        // 바로 앞 스크롤 단계가 막 끝났으면 화면은 아직 그 목표로 옮겨지기 전이다 — 목표에서 출발한다
        const from = this.scrollLanded ?? r?.from ?? 0;
        if (r && Math.abs(r.to - from) >= 1) {
          const ms = Math.min(step.maxMs ?? SCROLL_MAX_MS, (Math.abs(r.to - from) / (step.speed ?? SCROLL_SPEED)) * 1000);
          this.scroll = { from, to: r.to, start: at, ms };
          if (step.roam) this.roam = { r: step.roam, start: at, ms };
        }
        break;
      }
      case "focus":
        this.io.focus?.(step.index);
        break;
    }
  }

  /** 날던 중이면 도착한 것으로 정리하고 그 자리에 붙는다 */
  private land() {
    if (!this.fly) return;
    this.attach = this.fly.to;
    this.scale = this.fly.toScale;
    this.fly = null;
  }

  private here(): Pt {
    const p = this.fly
      ? flightPoint(this.fly.from, this.where(this.fly.to), this.flyU, { arc: this.fly.arc, wobble: this.fly.wobble })
      : this.attach ? this.where(this.attach) : this.pos;
    return { x: p.x + this.roamOff.x, y: p.y + this.roamOff.y };
  }

  /** 자리 → 화면 좌표. 화면에 없는 자리면 쉬는 자리, 그것도 없으면 지금 자리 */
  private where(a: Attach): Pt {
    const p = this.spot(a.to) ?? this.spot(this.rest.to) ?? this.pos;
    return { x: p.x + a.dx, y: p.y + a.dy };
  }
}

function center(p: Placed): Pt {
  const [x, y] = apply(p.m, p.size[0] / 2, p.size[1] / 2);
  return { x, y };
}

/** 효과가 나오는 몸의 자리. 부품이 없으면 몸통 → 기준점 순으로 대신한다 */
function pointsOf(placed: Placed[], pos: Pt): Frame["points"] {
  const by = (id: string) => placed.find((p) => p.id === id);
  const body = by("body") ?? by("egg");
  const head = by("head") ?? body;
  const mouth = by("mouth") ?? head;
  const at = (p?: Placed) => (p ? center(p) : pos);
  return { mouth: at(mouth), head: at(head), body: at(body) };
}
