"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import { markPetSeenAction } from "@/app/pet/actions";
import { useMonthSwitch } from "@/components/ledger/month-switch";
import { spotOf, type AnchorId } from "./anchors";
import { CHARACTERS } from "./characters";
import type { PetStage, PetView } from "./data";
import { drawImg, fxCtx, Parts } from "./draw";
import { PetEngine, type Frame } from "./engine";
import { queueFor, type PetEvent } from "./plan";
import type { Script } from "./script";
import { eggBubble, needsHatch, type Mood } from "./rules";

export type StageHandle = { run: (ids: string[]) => void; play: (clip: string) => void };

type Props = {
  pet: PetView;
  mood: Mood;
  art: Record<string, string> | null;
  intro?: "met" | null;
  /** 동작 미리보기 화면: 저절로 움직이지 않고 버튼으로만 */
  lab?: boolean;
  onFrame?: (now: number) => void;
  ref?: Ref<StageHandle>;
};
type View = { frame: Frame; stage: PetStage; first: string | null; bubble: { x: number; y: number } };

const HINT_KEY = "pet-call-hint";

function measure(id: AnchorId) {
  const q = (a: string) => document.querySelector(`[data-pet-anchor="${a}"]`)?.getBoundingClientRect() ?? null;
  return spotOf(id, { w: window.innerWidth, h: window.innerHeight, limitEnd: q("limit-end"), limitCard: q("limit-card"), call: q("call"), focus: null, listEnd: null, room: null });
}
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const zoomed = () => document.documentElement.classList.contains("lx-zoomed");
function hintSeen(): boolean {
  try { return window.localStorage.getItem(HINT_KEY) === "1"; } catch { return false; }
}
function saveHint() {
  try { window.localStorage.setItem(HINT_KEY, "1"); } catch { /* 저장 못 해도 이번에만 한 번 보인다 */ }
}

/**
 * 홈 위 투명 그림판(설계 드라코 4-2). 화면 전체에 고정하고 캐릭터 자리만 누를 수 있다.
 * 움직이는 동안에만 그리고 일이 없으면 그리기를 멈춘다. 아기는 대기 중 가끔 짧은 동작만 한다.
 * main이 작아질 때(거래 화면) transform 때문에 고정 위치가 틀어지지 않도록 body에 붙이고, 그동안은 숨는다.
 */
export default function PetStage({ pet, mood, art, intro = null, lab = false, onFrame, ref }: Props) {
  const character = CHARACTERS[pet.character];
  const supported = !!character?.rigs[pet.stage] && !!character.rigs.egg;
  const { pending, dir } = useMonthSwitch();
  const [view, setView] = useState<View | null>(null);
  const [hidden, setHidden] = useState(zoomed);
  const [still, setStill] = useState(reduced);
  const engine = useRef<PetEngine | null>(null);
  const raf = useRef(0);
  const idleTimer = useRef(0);
  const first = useRef<string | null>(null);
  const hinted = useRef(false);
  const monthDir = useRef<-1 | 0 | 1>(0);
  const live = useRef({ mood, still, hidden });
  const img = (key: string, w: number, h: number) => drawImg(character, art, key, w, h);

  const ctx = () => ({ character, pet, stage: engine.current!.stage, mood: live.current.mood, room: false, out: false });
  const plan = (ev: PetEvent) => queueFor(ev, ctx());

  function writeBar(f: Frame | null) {
    const bar = document.querySelector<HTMLElement>("[data-pet-bar]");
    if (!bar) return;
    let push = 0;
    let scorch = 0;
    for (const a of f?.fx ?? []) {
      const s = character.fx[a.fx]?.bar?.(fxCtx(f!, a, img));
      push = Math.max(push, s?.push ?? 0);
      scorch = Math.max(scorch, s?.scorch ?? 0);
    }
    bar.style.setProperty("--pet-push", push.toFixed(1));
    if (scorch > 0) {
      bar.dataset.petScorching = "";
      bar.style.setProperty("--pet-scorch", scorch.toFixed(2));
    } else if (bar.dataset.petScorching !== undefined) {
      delete bar.dataset.petScorching;
      bar.style.setProperty("--pet-scorch", "0");
    }
  }

  /** 본 장면 기록. 서버에 못 남겨도 다음에 다시 보일 뿐이라 조용히 넘긴다 */
  function markSeen(stage: PetStage) {
    markPetSeenAction(stage).catch(() => {});
  }

  function onSignal(name: string) {
    if (name === "hatched") markSeen(engine.current!.stage);
  }

  function scheduleIdle() {
    window.clearTimeout(idleTimer.current);
    const e = engine.current;
    if (!e || lab || live.current.still || live.current.hidden || !character.idles[e.stage]?.length) return;
    idleTimer.current = window.setTimeout(() => run(plan({ kind: "idle" })), 4000 + Math.random() * 4000);
  }

  function loop(now: number) {
    raf.current = 0;
    const e = engine.current;
    if (!e) return;
    const f = e.frame(now);
    for (const s of e.takeSignals()) onSignal(s);
    writeBar(f);
    const head = f.points.head;
    // 말풍선(가운데 맞춤, 최대 너비 min(240px, 화면−32px))이 화면 양옆 16px 안에 들게
    const half = Math.min(240, window.innerWidth - 32) / 2 + 16;
    setView({
      frame: f, stage: e.stage, first: first.current,
      bubble: { x: Math.min(Math.max(head.x, half), window.innerWidth - half), y: head.y - 22 * f.scale },
    });
    onFrame?.(now);
    if (e.busy()) {
      raf.current = requestAnimationFrame(loop);
      return;
    }
    writeBar(null);
    // 아기가 처음 대기 자리에 앉으면 한 번만: 누르면 불려 나온다는 안내
    if (!lab && !live.current.still && !live.current.hidden && e.stage !== "egg" && e.atRest() && !hinted.current && !hintSeen()) {
      hinted.current = true;
      saveHint();
      e.say("눌러서 {name} 부르기", now, 3200);
      raf.current = requestAnimationFrame(loop);
      return;
    }
    scheduleIdle();
  }

  function kick() {
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  }

  // 임시(Task 6에서 그림판을 다시 쓴다): 이름 없는 대본도 받는다
  function run(ids: Array<string | Script>) {
    window.clearTimeout(idleTimer.current);
    if (ids.length && first.current === null) first.current = typeof ids[0] === "string" ? ids[0] : ids[0].id;
    if (ids.length) engine.current?.playScripts(ids, performance.now());
    kick();
  }

  function tap() {
    const e = engine.current;
    if (!e || live.current.hidden) return;
    const now = performance.now();
    if (e.stage === "egg") {
      e.say(eggBubble(pet, new Date()), now, 2600);
      if (live.current.still || lab) kick();
      else run(plan({ kind: "tap" }));
      return;
    }
    if (live.current.still) {
      e.say(character.lines[live.current.mood], now, 2600);
      kick();
      return;
    }
    if (!e.atRest()) return;
    run(plan({ kind: "tap" }));
  }

  useImperativeHandle(ref, () => ({
    run: (ids) => run(ids),
    play: (clip) => {
      engine.current?.playScript({ id: `clip:${clip}`, steps: [{ do: "play", clip }] }, performance.now());
      kick();
    },
  }));

  // 처음 한 번: 움직임 관리자를 만들고 첫 행동, 화면 바뀜(스크롤·거래 화면·앱 나감·동작 줄이기)에 맞춘다
  useEffect(() => {
    if (!supported) return;
    const e = new PetEngine(character, needsHatch(pet) ? "egg" : pet.stage, { name: pet.nickname }, measure, live.current.mood, pet.growth, { room: !!lab });
    engine.current = e;
    if (intro) window.history.replaceState(window.history.state, "", window.location.pathname);
    if (lab || live.current.hidden) kick();
    else if (live.current.still) {
      // 동작 줄이기: 부화 장면 없이 바로 아기로, 본 것으로 기록
      if (needsHatch(pet)) {
        e.grow(pet.stage);
        markSeen(pet.stage);
      }
      kick();
    } else run(plan({ kind: "open" }));

    const onScroll = () => kick();
    const onVisibility = () => {
      if (!document.hidden) return;
      e.settle();
      kick();
    };
    const root = document.documentElement;
    const zoom = new MutationObserver(() => {
      const z = zoomed();
      if (z === live.current.hidden) return;
      live.current.hidden = z;
      setHidden(z);
      if (z) {
        window.clearTimeout(idleTimer.current);
        e.settle();
      }
      kick();
    });
    zoom.observe(root, { attributes: true, attributeFilter: ["class"] });
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      live.current.still = mq.matches;
      setStill(mq.matches);
      if (mq.matches) e.settle();
      kick();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onMotion);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      window.clearTimeout(idleTimer.current);
      zoom.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onMotion);
      writeBar(null);
    };
    // 처음 한 번만 만든다(애칭·단계가 바뀌면 홈이 새로 그려지며 다시 만들어진다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 보고 있는 달이 바뀜: 넘기기 시작하면 그쪽으로, 새 달이 뜨면 그 달 기분으로
  useEffect(() => {
    live.current.mood = mood;
    const e = engine.current;
    if (!e) return;
    e.setMood(mood);
    if (lab || live.current.still || live.current.hidden) {
      kick();
      return;
    }
    if (pending && dir) {
      monthDir.current = dir;
      run(plan({ kind: "month-start", dir }));
    } else if (!pending && monthDir.current) {
      const d = monthDir.current;
      monthDir.current = 0;
      run(plan({ kind: "month-end", dir: d }));
    } else kick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, dir, mood]);

  if (!supported || !view) return null;
  const f = view.frame;
  const label = view.stage === "egg" ? `${pet.nickname} 알` : `${pet.nickname} 부르기`;
  return createPortal(
    <div className="pet-stage" hidden={hidden} data-pet-script={f.scriptId ?? "idle"} data-pet-motion={still ? "still" : "on"} data-pet-first={view.first ?? "none"}>
      <svg>
        <Parts placed={f.placed} character={character} art={art} />
        {f.fx.map((a) => <g key={a.id}>{character.fx[a.fx]?.draw(fxCtx(f, a, img))}</g>)}
        <circle
          className="pet-hit" role="button" tabIndex={0} aria-label={label}
          cx={f.points.body.x} cy={f.points.body.y} r={Math.max(22, 26 * f.scale)} fill="transparent"
          onClick={tap}
          onKeyDown={(ev) => {
            if (ev.key !== "Enter" && ev.key !== " ") return;
            ev.preventDefault();
            tap();
          }}
        />
      </svg>
      {f.bubble && (
        <div data-testid="pet-bubble" className="pet-bubble" style={{ left: view.bubble.x, top: view.bubble.y }}>
          <b>{pet.nickname}</b>
          {f.bubble}
        </div>
      )}
    </div>,
    document.body,
  );
}
