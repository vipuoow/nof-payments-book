"use server";

import { loadMe } from "@/lib/session";
import { markPetSeen, PET_STAGES, type PetStage } from "@/pet/data";

/** 부화 장면을 본 뒤 내 기록을 올린다(같은 가계부의 다른 사람은 따로 본다) */
export async function markPetSeenAction(stage: PetStage): Promise<void> {
  if (!(PET_STAGES as readonly string[]).includes(stage)) return;
  const { supabase, me } = await loadMe();
  await markPetSeen(supabase, me.userId, stage);
}
