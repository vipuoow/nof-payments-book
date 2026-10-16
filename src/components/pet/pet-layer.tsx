"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { PetView } from "@/pet/data";
import type { Mood } from "@/pet/rules";

const PetStage = dynamic(() => import("@/pet/stage"), { ssr: false });

type IdleWindow = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/**
 * 홈의 가계부 친구(설계 드라코 4-2). 홈이 다 뜬 뒤 쉬는 때에 그림판 코드를 불러오고, 그림 파일을 미리 풀어 둔다(첫 동작에서 멈칫하지 않게).
 * 그림을 하나라도 못 받으면 띄우지 않는다.
 */
export function PetLayer({ pet, mood, art, intro }: { pet: PetView; mood: Mood; art: Record<string, string> | null; intro: "met" | null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let off = false;
    const start = () => {
      const urls = art ? [...new Set(Object.values(art))] : [];
      Promise.all(urls.map((u) => {
        const img = new Image();
        img.src = u;
        return img.decode();
      })).then(() => { if (!off) setReady(true); }, () => {});
    };
    const w = window as IdleWindow; // 사파리 옛 버전에는 없다
    const idle = w.requestIdleCallback && w.cancelIdleCallback;
    const id = idle ? w.requestIdleCallback!(start, { timeout: 1500 }) : window.setTimeout(start, 300);
    return () => {
      off = true;
      if (idle) w.cancelIdleCallback!(id);
      else window.clearTimeout(id);
    };
  }, [art]);
  return ready ? <PetStage pet={pet} mood={mood} art={art} intro={intro} /> : null;
}
