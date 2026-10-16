"use client";

import dynamic from "next/dynamic";
import type { PetView } from "@/pet/data";

const PetStage = dynamic(() => import("@/pet/stage"), { ssr: false, loading: () => <div className="pet-room" aria-hidden /> });

/** 상태 보러가기 칸(설계 고침 2-2): 알·부화 장면·쉬는 드라코. 기분은 쓰지 않는다(한도 반응은 홈에서) */
export function PetRoom({ pet, art }: { pet: PetView; art: Record<string, string> | null }) {
  return <PetStage pet={pet} mood="none" art={art} place="room" />;
}
