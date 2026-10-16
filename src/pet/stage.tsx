"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { createPortal } from "react-dom";
import { markPetSeenAction } from "@/app/pet/actions";
import { useMonthSwitch } from "@/components/ledger/month-switch";
import { spotOf, type AnchorId, type Box } from "./anchors";
import { CHARACTERS } from "./characters";
import type { PetStage, PetView } from "./data";
import { drawImg, fxCtx, Parts } from "./draw";
import { PetEngine, type Frame } from "./engine";
import { queueFor, type PetEvent } from "./plan";
import { bigTxs, eggBubble, needsHatch, type Mood } from "./rules";
import type { Script } from "./script";

export type StageHandle = { run: (ids: string[]) => void; play: (clip: string) => void; call: () => void };

type Props = {
  pet: PetView;
  mood: Mood;
  art: Record<string, string> | null;
  /** home: 홈 위 화면 고정 그림판(부르기·둘러보기·달 넘기기). room: 상태 보러가기 칸 안(부화·쉬기) */
  place: "home" | "room";
  /** 동작 미리보기 화면: 저절로 움직이지 않고 버튼으로만(room 칸에 그린다) */
  lab?: boolean;
  /** 이번 달 한도(큰 결제 기준). 없으면 null */
  limit?: number | null;
  /** 붙자마자 부르기(그림판을 불러오기 전에 버튼을 누름) */
  callOnMount?: boolean;
  onFrame?: (now: number) => void;
  ref?: Ref<StageHandle>;
};
/** 렌더에 쓰는 마지막 장면(렌더 중에는 ref를 읽지 않도록 loop에서 담는다). out: 숨은 자리 밖에 나와 있나 */
type View = { frame: Frame; stage: PetStage; out: boolean; offset: { x: number; y: number }; bubble: { x: number; y: number } };

const box = (el: Element | null | undefined): Box | null => (el ? el.getBoundingClientRect() : null);
const q = (sel: string) => document.querySelector(sel);
const txRows = () => [...document.querySelectorAll<HTMLElement>("[data-pet-tx]")];
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const zoomed = () => document.documentElement.classList.contains("lx-zoomed");
const STILL_MS = 2600;

/**
 * 가계부 친구 그림판(설계 고침 2~4장).
 * home: 화면 전체에 고정(body에 붙임 — 거래 화면의 main transform 때문). 평소엔 부르기 버튼 안에 숨어 그리지 않는다.
 *   부르기·달 넘기기 때만 나와 움직이고, 둘러보기 동안 화면을 스크롤한다. 사용자가 화면을 만지면 멈추고 버튼으로 돌아간다.
 * room: 상태 보러가기 칸 안. 부화할 차례면 부화 장면, 아니면 쉬며 가끔 짧은 동작(이 화면에서는 계속 그린다).
 * 움직임이 없으면 그리기를 멈춘다.
 */
export default function PetStage({ pet, mood, art, place, lab = false, limit = null, callOnMount = false, onFrame, ref }: Props) {
  const character = CHARACTERS[pet.character];
  const room = place === "room";
  const startStage: PetStage = needsHatch(pet) ? "egg" : pet.stage;
  const supported = !!character?.rigs[startStage] && !!character.rigs[pet.stage];
  const { pending, dir, setFlipper } = useMonthSwitch();
  const [view, setView] = useState<View | null>(null);
  const [hidden, setHidden] = useState(() => !room && zoomed());
  const [still, setStill] = useState(reduced);
  const roomEl = useRef<HTMLDivElement>(null);
  const engine = useRef<PetEngine | null>(null);
  const raf = useRef(0);
  const idleTimer = useRef(0);
  const focus = useRef<HTMLElement | null>(null);
  const big = useRef<HTMLElement[]>([]);
  const monthDir = useRef<-1 | 0 | 1>(0);
  /** 달 링크 넘기기: 드라코가 시작했나(바뀌는 중 effect가 대본을 다시 틀지 않게), 카드를 끌어냈나, "넘겨도 돼"를 기다리는 문지기 */
  const flipOwned = useRef(false);
  const pulled = useRef(false);
  const flipDone = useRef<(() => void) | null>(null);
  /** 한도 카드의 지금 자리(--pet-pull)와, 켜진 효과마다 시작할 때의 자리 */
  const cardPull = useRef(0);
  const pullFrom = useRef(new Map<string, number>());
  const live = useRef<{ mood: Mood; still: boolean; hidden: boolean; script: string | null }>({ mood, still, hidden, script: null });
  const img = (key: string, w: number, h: number) => drawImg(character, art, key, w, h);

  const measure = (id: AnchorId) => spotOf(id, {
    w: window.innerWidth, h: window.innerHeight,
    limitEnd: box(q('[data-pet-anchor="limit-end"]')),
    limitCard: box(q('[data-pet-anchor="limit-card"] .spend-slide') ?? q('[data-pet-anchor="limit-card"]')),
    call: box(q('[data-pet-anchor="call"]')),
    focus: box(focus.current),
    listEnd: box(txRows().at(-1)),
    room: box(roomEl.current),
  });

  const plan = (ev: PetEvent, extra: { big?: number; scrollable?: boolean; empty?: boolean } = {}) => {
    const e = engine.current!;
    return queueFor(ev, { character, pet, stage: e.stage, mood: live.current.mood, room, out: e.out(), ...extra });
  };

  function setScorch(el: HTMLElement | null, scorch: number) {
    if (!el) return;
    if (scorch > 0) {
      el.dataset.petScorching = "";
      el.style.setProperty("--pet-scorch", scorch.toFixed(2));
    } else if (el.dataset.petScorching !== undefined) {
      delete el.dataset.petScorching;
      el.style.setProperty("--pet-scorch", "0");
    }
  }

  /** 효과가 화면 요소에 주는 신호: 막대(밀림·그을림), 초점 결제 줄(그을림), 한도 카드(끌기) */
  function writeSignals(f: Frame | null) {
    let push = 0;
    let barScorch = 0;
    let rowScorch = 0;
    let pull = 0;
    const from = pullFrom.current;
    const on = new Set<string>();
    for (const a of f?.fx ?? []) {
      on.add(a.id);
      if (!from.has(a.id)) from.set(a.id, cardPull.current);
      const s = character.fx[a.fx]?.bar?.({ ...fxCtx(f!, a, img), pull0: from.get(a.id) });
      if (!s) continue;
      if (a.at?.startsWith("tx-focus")) rowScorch = Math.max(rowScorch, s.scorch ?? 0);
      else {
        push = Math.max(push, s.push ?? 0);
        barScorch = Math.max(barScorch, s.scorch ?? 0);
      }
      if (Math.abs(s.pull ?? 0) > Math.abs(pull)) pull = s.pull!;
    }
    for (const id of from.keys()) if (!on.has(id)) from.delete(id);
    cardPull.current = pull;
    const bar = q("[data-pet-bar]") as HTMLElement | null;
    bar?.style.setProperty("--pet-push", push.toFixed(1));
    setScorch(bar, barScorch);
    for (const row of txRows()) setScorch(row, row === focus.current ? rowScorch : 0);
    (q('[data-pet-anchor="limit-card"]') as HTMLElement | null)?.style.setProperty("--pet-pull", pull.toFixed(3));
  }

  /** 본 장면 기록. 서버에 못 남겨도 다음에 다시 보일 뿐이라 조용히 넘긴다 */
  function markSeen(stage: PetStage) {
    markPetSeenAction(stage).catch(() => {});
  }

  function scheduleIdle() {
    window.clearTimeout(idleTimer.current);
    const e = engine.current;
    if (!e || !room || lab || live.current.still || !character.idles[e.stage]?.length) return;
    idleTimer.current = window.setTimeout(() => run(plan({ kind: "idle" })), 3000 + Math.random() * 3000);
  }

  function loop(now: number) {
    raf.current = 0;
    const e = engine.current;
    if (!e) return;
    const f = e.frame(now);
    live.current.script = f.scriptId;
    for (const s of e.takeSignals()) {
      if (s === "hatched" && !lab) markSeen(e.stage);
      if (s === "flip") releaseFlip();
    }
    if (f.scrollY !== null) window.scrollTo(0, f.scrollY);
    writeSignals(f);
    const r = room ? roomEl.current?.getBoundingClientRect() : null;
    const offset = r ? { x: r.left, y: r.top } : { x: 0, y: 0 };
    const head = f.points.head;
    // 말풍선(가운데 맞춤, 최대 너비 min(240px, 화면−32px))이 화면 양옆 16px 안에 들게
    const half = Math.min(240, window.innerWidth - 32) / 2 + 16;
    const bubbleY = f.hidden ? (box(q('[data-pet-anchor="call"]'))?.bottom ?? 60) + 46 : head.y - 22 * f.scale;
    setView({
      frame: f, stage: e.stage, out: e.out(), offset,
      bubble: { x: Math.min(Math.max(head.x, half), window.innerWidth - half) - offset.x, y: bubbleY - offset.y },
    });
    onFrame?.(now);
    if (e.busy()) {
      raf.current = requestAnimationFrame(loop);
      return;
    }
    writeSignals(null);
    scheduleIdle();
  }

  function kick() {
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  }

  function run(list: Array<string | Script>) {
    window.clearTimeout(idleTimer.current);
    if (list.length) engine.current?.playScripts(list, performance.now());
    kick();
  }

  /**
   * 문지기에게 "넘겨도 돼"(드라코가 카드를 끌어내기 시작함, 또는 못 하게 됨).
   * 문지기가 0.9초 안전장치로 먼저 넘겼으면 아무도 기다리지 않는 약속이 남지만, 다음 flip이나 정리 때 여기서 풀린다
   */
  function releaseFlip() {
    flipDone.current?.();
    flipDone.current = null;
  }

  /** 달 링크(홈): 드라코가 카드를 잡아 끌어낸 뒤 넘기게 한다. 못 하면(동작 줄이기·거래 화면) null → 바로 넘어간다 */
  function flip(d: -1 | 1): Promise<void> | null {
    const e = engine.current;
    if (!e || room || lab || live.current.still || live.current.hidden) return null;
    releaseFlip();
    monthDir.current = d;
    flipOwned.current = true;
    pulled.current = true;
    run(plan({ kind: "month-start", dir: d, pull: true }));
    return new Promise((res) => { flipDone.current = res; });
  }

  /** 부르기(홈): 보이는 결제 줄에서 큰 결제를 골라 둘러보기 줄을 만든다 */
  function call() {
    const e = engine.current;
    if (!e || room || live.current.hidden) return;
    const rows = txRows();
    big.current = bigTxs(rows.map((el) => Number(el.dataset.amount)), limit).map((i) => rows[i]);
    if (live.current.still) {
      const n = big.current.length;
      e.say(n ? `이번 달 큰 결제 ${n}건이 있어요` : character.lines[live.current.mood], performance.now(), STILL_MS);
      kick();
      return;
    }
    const scrollable = document.documentElement.scrollHeight - window.innerHeight > 40;
    run(plan({ kind: "call" }, { big: big.current.length, scrollable, empty: rows.length === 0 }));
  }

  function tap() {
    const e = engine.current;
    if (!e || !room) return;
    const now = performance.now();
    if (e.stage === "egg") e.say(eggBubble(pet, new Date()), now, STILL_MS);
    if (live.current.still || lab) {
      if (e.stage !== "egg") e.say(character.lines[live.current.mood], now, STILL_MS);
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
    call: () => call(),
  }));

  // 처음 한 번: 움직임 관리자를 만들고, 화면 바뀜(스크롤·거래 화면·앱 나감·동작 줄이기·사용자 만짐)에 맞춘다
  useEffect(() => {
    if (!supported) return;
    const e = new PetEngine(character, startStage, { name: pet.nickname }, measure, live.current.mood, pet.growth, {
      room: room || lab,
      focus: (i) => {
        focus.current = i >= 0 ? big.current[i] ?? null : null;
      },
      scrollRange: (to) => {
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const from = window.scrollY;
        if (to === "top") return { from, to: 0 };
        if (to === "bottom") return { from, to: max };
        const el = focus.current;
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { from, to: Math.min(max, Math.max(0, from + r.top + r.height / 2 - window.innerHeight * 0.45)) };
      },
    });
    engine.current = e;
    if (room && !lab) {
      if (live.current.still) {
        // 동작 줄이기: 부화 장면 없이 바로 아기로, 본 것으로 기록
        if (needsHatch(pet)) {
          e.grow(pet.stage);
          markSeen(pet.stage);
        }
        kick();
      } else run(plan({ kind: "open" }));
    } else kick();
    if (!room && callOnMount) call();
    if (!room && !lab) setFlipper(flip);

    const onScroll = () => {
      if (!room && !e.busy() && !e.out()) return;
      kick();
    };
    // 사용자가 화면을 만지면(스크롤·누르기·키) 하던 것을 멈추고 버튼으로. 달 넘기기 중이면 그대로 둔다
    const onUser = () => {
      if (room || !e.out() || monthDir.current) return;
      // 마지막 장면의 대본 이름(여기서 e.frame을 부르면 엔진 시간이 앞당겨진다)
      const id = live.current.script;
      if (id === "go-home" || id?.startsWith("month-grab")) return;
      run(["go-home"]);
    };
    const onMouseDown = (ev: MouseEvent) => {
      if ((ev.target as Element | null)?.closest?.('[data-pet-anchor="call"]')) return;
      onUser();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(ev.key)) onUser();
    };
    const onVisibility = () => {
      if (!document.hidden) return;
      e.settle();
      releaseFlip();
      kick();
    };
    const zoom = new MutationObserver(() => {
      if (room) return;
      const z = zoomed();
      if (z === live.current.hidden) return;
      live.current.hidden = z;
      setHidden(z);
      if (z) {
        e.settle();
        releaseFlip();
      }
      kick();
    });
    zoom.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      live.current.still = mq.matches;
      setStill(mq.matches);
      if (mq.matches) {
        e.settle();
        releaseFlip();
      }
      kick();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("touchstart", onUser, { passive: true });
    window.addEventListener("wheel", onUser, { passive: true });
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onMotion);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      window.clearTimeout(idleTimer.current);
      zoom.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("touchstart", onUser);
      window.removeEventListener("wheel", onUser);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onMotion);
      if (!room && !lab) setFlipper(null);
      releaseFlip();
      writeSignals(null);
    };
    // 처음 한 번만 만든다(애칭·단계가 바뀌면 key가 바뀌어 다시 만들어진다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 보고 있는 달이 바뀜(홈). 달 링크는 드라코가 이미 카드를 끌어내는 중(flip)이라 그대로 두고, 손가락으로 민 것은 나와서 막대 위로.
  // 새 달이 뜨면 (끌어냈으면 새 카드를 들여오고) 짧게 반응하고 버튼으로
  useEffect(() => {
    live.current.mood = mood;
    const e = engine.current;
    if (!e) return;
    e.setMood(mood);
    if (room || lab || live.current.still || live.current.hidden) {
      // 드라코가 시작한 넘기기였어도 지금은 못 하므로 다음 바뀜을 막지 않게 지운다
      if (pending) flipOwned.current = false;
      else {
        // 넘기기가 끝났으면 기다리던 달 넘기기도 끝낸다(남아 있으면 만져도 둘러보기를 멈추지 못한다)
        monthDir.current = 0;
        pulled.current = false;
      }
      kick();
      return;
    }
    if (pending && dir) {
      if (flipOwned.current) {
        flipOwned.current = false;
        kick();
      } else {
        monthDir.current = dir;
        pulled.current = false;
        run(plan({ kind: "month-start", dir }));
      }
    } else if (!pending && monthDir.current) {
      const d = monthDir.current;
      monthDir.current = 0;
      // 카드가 너무 오래 기다려 이미 제자리로 돌아왔으면 다시 들여오지 않는다
      const p = pulled.current && Math.abs(cardPull.current) > 0.01;
      pulled.current = false;
      const next = plan({ kind: "month-end", dir: d, pulled: p });
      const id = live.current.script;
      if (p && id?.startsWith("month-grab")) {
        // 끌어내기는 끝까지 보여 주고, 붙잡고 기다리기(month-hold)는 건너뛰어 바로 새 카드를 들여온다
        e.after(next, performance.now());
        kick();
      } else if (!p && (id === "pop-out" || id === "hover-bar")) {
        // 손가락으로 민 뒤 막대 위로 가는 중이면 도착해서 반응한다
        e.enqueue(next, performance.now());
        kick();
      } else run(next);
    } else kick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, dir, mood]);

  if (!supported) return null;
  const f = view?.frame;
  const label = (view?.stage ?? startStage) === "egg" ? `${pet.nickname} 알` : `${pet.nickname}`;
  const scene = f && !f.hidden && (
    <g transform={`translate(${-view!.offset.x} ${-view!.offset.y})`}>
      <Parts placed={f.placed} character={character} art={art} />
      {f.fx.map((a) => <g key={a.id}>{character.fx[a.fx]?.draw(fxCtx(f, a, img))}</g>)}
      {room && (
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
      )}
    </g>
  );
  const bubble = f?.bubble && (
    <div data-testid="pet-bubble" className="pet-bubble" style={{ left: view!.bubble.x, top: view!.bubble.y }}>
      <b>{pet.nickname}</b>
      {f.bubble}
    </div>
  );
  const attrs = {
    "data-pet-script": f?.scriptId ?? "idle",
    "data-pet-out": view?.out ? "yes" : "no",
    "data-pet-motion": still ? "still" : "on",
    "data-pet-stage": view?.stage ?? startStage,
    // 캐릭터 가로 자리(화면 px, 확인용)
    "data-pet-x": f ? Math.round(f.pos.x) : undefined,
  };
  if (room) {
    return (
      <div ref={roomEl} className="pet-room pet-stage-room" {...attrs}>
        <svg>{scene}</svg>
        {bubble}
      </div>
    );
  }
  return createPortal(
    <div className="pet-stage" hidden={hidden} {...attrs}>
      <svg>{scene}</svg>
      {bubble}
    </div>,
    document.body,
  );
}
