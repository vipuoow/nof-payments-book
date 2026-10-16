"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { PetView } from "@/pet/data";
import type { Mood } from "@/pet/rules";
import type { StageHandle } from "@/pet/stage";

const PetStage = dynamic(() => import("@/pet/stage"), { ssr: false });

type IdleWindow = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/**
 * 홈 맨 위 가운데 부르기 버튼과 그림판(설계 고침 2-1). 버튼은 홈과 함께 바로 보이고,
 * 그림판 코드와 그림은 홈이 다 뜬 뒤 쉬는 때에 불러온다. 그 전에 누르면 바로 불러와서 부른다.
 * 그림을 하나라도 못 받으면 그림판을 띄우지 않는다(버튼은 눌러도 아무 일 없음).
 */
export function PetLayer({ pet, mood, art, limit }: { pet: PetView; mood: Mood; art: Record<string, string> | null; limit: number | null }) {
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [callOnMount, setCallOnMount] = useState(false);
  const stage = useRef<StageHandle | null>(null);

  useEffect(() => {
    const w = window as IdleWindow; // 사파리 옛 버전에는 없다
    const start = () => setLoad(true);
    const idle = w.requestIdleCallback && w.cancelIdleCallback;
    const id = idle ? w.requestIdleCallback!(start, { timeout: 1500 }) : window.setTimeout(start, 300);
    return () => {
      if (idle) w.cancelIdleCallback!(id);
      else window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (!load) return;
    let off = false;
    const urls = art ? [...new Set(Object.values(art))] : [];
    Promise.all(urls.map((u) => {
      const img = new Image();
      img.src = u;
      return img.decode();
    })).then(() => { if (!off) setReady(true); }, () => {});
    return () => { off = true; };
  }, [load, art]);

  function press() {
    if (stage.current) {
      stage.current.call();
      return;
    }
    setCallOnMount(true);
    setLoad(true);
  }

  return (
    <>
      <button type="button" className="pet-call" data-pet-anchor="call" aria-label={`${pet.nickname} 부르기`} onClick={press}>
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
          <circle cx="15" cy="16" r="12" fill="#ff8a3d" />
          <path d="M7 7 L9 2 L11.5 6 M18.5 6 L21 2 L23 7" fill="#ffe9b8" />
          <circle cx="11" cy="15" r="2.4" fill="#1d3b8a" />
          <circle cx="19" cy="15" r="2.4" fill="#1d3b8a" />
          <circle cx="11.7" cy="14.3" r=".8" fill="#fff" />
          <circle cx="19.7" cy="14.3" r=".8" fill="#fff" />
          <path d="M12 20 Q15 22.5 18 20" stroke="#8a2a10" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </svg>
      </button>
      {ready && <PetStage ref={stage} pet={pet} mood={mood} art={art} place="home" limit={limit} callOnMount={callOnMount} />}
    </>
  );
}
