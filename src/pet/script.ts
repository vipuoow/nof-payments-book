import type { AnchorId } from "./anchors";
import type { PetStage } from "./data";
import type { Roam } from "./path";

/** 날아갈 곳: 화면 자리 또는 지금 쉬는 자리 */
export type Target = AnchorId | "rest";

/**
 * ⑤ 행동 대본의 단계(설계 드라코 4-1).
 * - fly: 자리로 날아감(dx·dy는 자리에서 더 옮길 값, scale은 도착 크기, clip은 나는 동안의 동작. null이면 동작 없음)
 * - place: 그 자리로 바로 옮김
 * - play: 동작 재생(ms를 주면 그만큼, 반복 동작은 ms가 필요하다)
 * - layer: 계속 겹쳐 재생할 동작(정지 비행의 날갯짓). null이면 끔
 * - fx: 속성 효과(at은 효과가 향하는 자리). wait: false면 켜 두고 바로 다음 단계
 * - fx-stop: 이름이 fx로 시작하는 켜진 효과를 끈다(효과는 대본이 바뀌어도 남으므로 끝낼 때 쓴다)
 * - say: 말풍선({name}은 애칭). 기다리지 않는다
 * - face: 보는 쪽, grow: 단계 바꾸기(부화), signal: 화면에 알림, wait: 기다림
 * - scroll: 화면을 목표(bottom 맨 아래·top 맨 위·focus 초점 줄이 화면 45% 높이)까지 일정 속도로 스크롤(speed px/s 기본 500, 최대 maxMs 기본 6000)
 * - fly·scroll의 roam: 그 단계 동안 원래 자리 둘레를 자유롭게 누빈다(처음·끝은 원래 자리)
 * - focus: 큰 결제 줄 중 index번째를 초점으로(-1이면 초점 없음). 화면이 그 줄을 tx-focus 자리로 잰다
 */
export type Step =
  | { do: "fly"; to: Target; dx?: number; dy?: number; ms?: number; arc?: number; wobble?: number; scale?: number; clip?: string | null; roam?: Roam }
  | { do: "place"; to: Target; dx?: number; dy?: number; scale?: number }
  | { do: "play"; clip: string; ms?: number }
  | { do: "layer"; clip: string | null }
  | { do: "fx"; fx: string; ms: number; at?: AnchorId; wait?: boolean }
  | { do: "fx-stop"; fx: string }
  | { do: "say"; text: string; ms?: number }
  | { do: "face"; dir: 1 | -1 }
  | { do: "grow"; to: PetStage }
  | { do: "signal"; name: string }
  | { do: "wait"; ms: number }
  | { do: "scroll"; to: "bottom" | "top" | "focus"; speed?: number; maxMs?: number; roam?: Roam }
  | { do: "focus"; index: number };

/** 대본: 단계 목록. rig는 이 대본에서 쓸 뼈대(부화 중 알 → 아기), then은 끝나면 이어 갈 대본 */
export type Script = { id: string; steps: Step[]; rig?: PetStage; then?: string };

/** 단계의 길이(ms). 날기는 그때 거리를 재야 하므로 flyMs로 받는다 */
export function stepMs(step: Step, clipMs: (id: string) => number, flyMs: () => number): number {
  switch (step.do) {
    case "fly": return step.ms ?? flyMs();
    case "play": return step.ms ?? clipMs(step.clip);
    case "fx": return step.wait === false ? 0 : step.ms;
    case "wait": return step.ms;
    default: return 0;
  }
}

/**
 * 대본 실행기: 단계를 차례로 진행한다. 단계 길이는 단계를 시작할 때 정한다.
 * 늦게 불려도 단계 시작 시각은 앞 단계 끝에 맞춰 밀리지 않는다. 화면 그리기와 무관하다.
 */
export class ScriptRun {
  private index = -1;
  private start = 0;
  private ms = 0;

  constructor(
    readonly script: Script,
    private readonly msOf: (step: Step) => number,
    private readonly onEnter: (step: Step, index: number, at: number) => void,
  ) {}

  advance(now: number): { index: number; u: number; done: boolean } {
    const steps = this.script.steps;
    if (this.index < 0) this.enter(0, now);
    while (this.index < steps.length && now - this.start >= this.ms) this.enter(this.index + 1, this.start + this.ms);
    if (this.index >= steps.length) return { index: steps.length - 1, u: 1, done: true };
    return { index: this.index, u: (now - this.start) / this.ms, done: false };
  }

  private enter(i: number, at: number) {
    this.index = i;
    this.start = at;
    const step = this.script.steps[i];
    if (!step) return;
    this.onEnter(step, i, at);
    this.ms = Math.max(0, this.msOf(step));
  }
}

export function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => vars[k] ?? all);
}

/** 여러 대본 중 하나(같은 상태라도 매번 조금씩 다르게) */
export function pick<T>(list: readonly T[], rand: () => number = Math.random): T {
  return list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
}
