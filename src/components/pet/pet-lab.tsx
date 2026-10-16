"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { limitView } from "@/ledger/budget";
import { CHARACTERS } from "@/pet/characters";
import type { PetView } from "@/pet/data";
import { moodOf } from "@/pet/rules";
import type { StageHandle } from "@/pet/stage";

// 그림판은 처음 그릴 때 화면 정보(document·window)를 읽으므로 서버에서 그리지 않는다(홈 pet-layer.tsx와 같음)
const PetStage = dynamic(() => import("@/pet/stage"), { ssr: false });

const MET_AT = "2026-10-01T00:00:00Z";

/**
 * 동작 미리보기(개발 전용): 모든 대본·동작을 버튼으로 하나씩 재생하고, 쓴 비율·부화도·단계를 바꿔 본다.
 * 그림이 오면 관절과 움직임을 함께 보며 고치는 곳. 초당 장면 수·끊김(25ms 넘는 장면)·그리기 멈춤을 보여 준다.
 */
export function PetLab({ art }: { art: Record<string, string> | null }) {
  const character = CHARACTERS.draco;
  const [stage, setStage] = useState<"egg" | "baby">("egg");
  const [ratio, setRatio] = useState(30);
  const [growth, setGrowth] = useState(0);
  const [stats, setStats] = useState({ fps: 0, jank: 0, drawing: false });
  const ref = useRef<StageHandle>(null);
  // 그림판은 브라우저에서 늦게 불러오므로, 그림판이 붙기 전에는 재생 버튼을 막는다(누른 것이 사라지지 않게)
  const [ready, setReady] = useState(false);
  const attach = useCallback((h: StageHandle | null) => {
    ref.current = h;
    setReady(h !== null);
  }, []);
  const times = useRef<number[]>([]);
  const jank = useRef(0);
  const view = limitView(ratio, 100);
  const mood = moodOf(ratio, 100);
  const pet: PetView = useMemo(
    () => ({ character: "draco", nickname: "드라코", metAt: MET_AT, stage, growth, seenStage: stage }),
    [stage, growth],
  );

  function onFrame(now: number) {
    const t = times.current;
    const last = t[t.length - 1];
    if (last !== undefined && now - last > 25 && now - last < 500) jank.current += 1;
    t.push(now);
    while (t.length && now - t[0] > 1000) t.shift();
  }

  // 0.5초마다 숫자를 갱신한다. 마지막 장면이 0.3초보다 오래됐으면 그리기를 멈춘 것
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = times.current;
      const last = t[t.length - 1];
      const drawing = last !== undefined && performance.now() - last < 300;
      setStats({ fps: drawing ? t.length : 0, jank: jank.current, drawing });
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  // 홈에서만 쓰는 대본은 방 칸에 부르기·카드·둘러보기 자리가 없어 엉뚱한 곳으로 날아가므로 뺀다
  const HOME_ONLY = ["pop-out", "hover-bar", "browse-in", "go-home", "month-grab-left", "month-grab-right", "month-hold", "month-in-left", "month-in-right"];
  const scripts = Object.keys(character.scripts).filter((id) =>
    HOME_ONLY.includes(id) ? false : stage === "egg" ? id.startsWith("egg-") || id === "hatch-egg" : !id.startsWith("egg-") && id !== "hatch-egg");
  const clips = Object.keys(character.clips).filter((id) => (stage === "egg" ? id.startsWith("egg-") : !id.startsWith("egg-")));
  const chip = "rounded-lg bg-surface px-2.5 py-1.5 text-xs shadow-[var(--card-shadow)] active:opacity-60";

  return (
    <main className="mx-auto w-full max-w-[480px] px-4 pb-24">
      <header className="py-3">
        <h1 className="text-lg font-bold">동작 미리보기</h1>
        <p className="text-xs text-muted">개발 때만 열려요. 그림이 없으면 임시 그림으로 보여요.</p>
      </header>
      {/* 가짜 한도 카드: 홈과 같은 자리 표시를 단다 */}
      <section data-pet-anchor="limit-card" className="card spend-card !pb-4 !pt-4">
        <div className="spend" data-level={view.level}>
          <p className="spend-limit">한도 100원 중</p>
          <p className="spend-total tabular"><b>{ratio}원</b> 썼어요</p>
          <p className="spend-members tabular mt-1 text-xs text-muted">드라코 {ratio}원</p>
          <div data-pet-bar className={`spend-bar ${view.tight ? "tight" : ""}`} style={{ "--fill": `${view.fill * 100}%` } as CSSProperties}>
            <i style={{ width: `${view.fill * 100}%` }} />
            <span className="spend-rest">{view.label}</span>
            <span data-pet-anchor="limit-end" aria-hidden className="pointer-events-none absolute right-0 top-0 h-full w-0" />
          </div>
        </div>
      </section>

      <div className="card mt-3 flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">쓴 비율 {ratio}% ({mood})
          <input type="range" min={0} max={130} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} />
        </label>
        <label className="flex flex-col gap-1">부화도 {growth}%
          <input type="range" min={0} max={100} value={growth} onChange={(e) => setGrowth(Number(e.target.value))} />
        </label>
        <div role="radiogroup" aria-label="단계" className="flex gap-2">
          {(["egg", "baby"] as const).map((s) => (
            <button key={s} type="button" role="radio" aria-checked={stage === s} onClick={() => setStage(s)}
              className={`${chip} ${stage === s ? "!bg-accent text-white" : ""}`}>{s === "egg" ? "알" : "아기"}</button>
          ))}
        </div>
        <p data-testid="pet-lab-stats" className="tabular">
          {stats.drawing ? `그리는 중 · 초당 ${stats.fps}장면` : "멈춤(그리지 않음)"} · 끊김(25ms 넘음) {stats.jank}번
        </p>
      </div>

      <h2 className="mt-5 px-1 text-sm font-semibold">대본</h2>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {scripts.map((id) => <button key={id} type="button" disabled={!ready} className={chip} onClick={() => ref.current?.run([id])}>{id}</button>)}
      </div>
      <h2 className="mt-5 px-1 text-sm font-semibold">동작</h2>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {clips.map((id) => <button key={id} type="button" disabled={!ready} className={chip} onClick={() => ref.current?.play(id)}>{id}</button>)}
      </div>

      <PetStage key={`${stage}-${growth}`} ref={attach} pet={pet} mood={mood} art={art} place="room" lab onFrame={onFrame} />
    </main>
  );
}
