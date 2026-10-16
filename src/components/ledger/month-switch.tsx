"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useRef, useState, useTransition, type ReactNode, type RefObject } from "react";
import { MonthGate, type Flipper } from "./month-gate";

type Switch = {
  /** 바꾸는 중인 달 이름(예: "2026년 9월"). 바꾸는 중이 아니면 null */
  pending: string | null;
  /** 바꾸는 중인 방향: -1 지난달, 1 다음 달, 0 모름(바꾸는 중이 아니면 0). 가계부 친구가 그쪽으로 날아간다 */
  dir: -1 | 0 | 1;
  /** 달 바꾸기. now: 손가락으로 민 것 — 드라코를 기다리지 않고 바로 */
  go: (href: string, label: string, dir?: -1 | 1, opts?: { now?: boolean }) => void;
  /** 홈 드라코가 달 링크 넘기기를 맡는다(그림판이 붙을 때 등록, 떨어질 때 null) */
  setFlipper: (fn: Flipper | null) => void;
};

const Ctx = createContext<Switch>({ pending: null, dir: 0, go: () => {}, setFlipper: () => {} });
export const useMonthSwitch = () => use(Ctx);

/**
 * 홈에서 달을 바꾼다(한도 카드 밀기·달 링크). 새 달 데이터를 받는 동안 카드와 목록이
 * 함께 알 수 있게 한다: 카드는 새 달 이름과 자리표시를, 목록은 자리표시를 보인다.
 * 빠르게 여러 번 바꾸면 마지막 달로 간다.
 * 드라코가 붙어 있으면 달 링크는 드라코가 먼저 카드를 잡아 끌어낸 뒤에 바꾼다(month-gate).
 */
export function MonthSwitch({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isPending, start] = useTransition();
  const [target, setTarget] = useState<string | null>(null);
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const flipper = useRef<Flipper | null>(null);
  const [gate] = useState(() => new MonthGate((r) => {
    setTarget(r.label);
    setDir(r.dir ?? 0);
    start(() => router.push(r.href, { scroll: false }));
  }));
  useEffect(() => () => gate.cancel(), [gate]);
  const setFlipper = useCallback((fn: Flipper | null) => {
    flipper.current = fn;
  }, []);
  const go = (href: string, label: string, d?: -1 | 1, opts?: { now?: boolean }) => {
    gate.go({ href, label, dir: d }, flipper.current, !!opts?.now);
  };
  return <Ctx value={{ pending: isPending ? target : null, dir: isPending ? dir : 0, go, setFlipper }}>{children}</Ctx>;
}

/** 바꾸던 달의 데이터가 도착하면 그 요소를 부드럽게 나타나게 한다 */
export function useArrive(ref: RefObject<HTMLElement | null>, pending: string | null) {
  const was = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (was.current && !pending && el?.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    }
    was.current = !!pending;
  }, [pending, ref]);
}

/** 한도 카드 아래(분류별 예산·거래 목록). 바꾸는 중에는 숨겨 두고(상태는 유지) 자리표시를 보인다. */
export function MonthBody({ children }: { children: ReactNode }) {
  const { pending } = useMonthSwitch();
  const body = useRef<HTMLDivElement>(null);
  useArrive(body, pending);
  return (
    <>
      {pending && (
        <div data-testid="month-skeleton" aria-hidden className="card skel mt-3 flex flex-col gap-3.5 !py-5">
          <i style={{ width: "38%" }} />
          <i style={{ width: "92%" }} />
          <i style={{ width: "74%" }} />
          <i style={{ width: "84%" }} />
        </div>
      )}
      <div ref={body} hidden={!!pending}>{children}</div>
    </>
  );
}
