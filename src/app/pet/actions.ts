"use server";

import { errorMessage } from "@/auth/messages";
import { loadMe } from "@/lib/session";
import { markPetSeen, meetPet, PET_STAGES, type PetStage } from "@/pet/data";
import { petNickname } from "@/pet/rules";

/** 부화 장면을 본 뒤 내 기록을 올린다(같은 가계부의 다른 사람은 따로 본다) */
export async function markPetSeenAction(stage: PetStage): Promise<void> {
  if (!(PET_STAGES as readonly string[]).includes(stage)) return;
  const { supabase, me } = await loadMe();
  await markPetSeen(supabase, me.userId, stage);
}

export type MeetResult = { ok: true } | { already: true } | { error: string };

/** 만나기: 이 가계부에 캐릭터가 없을 때만 정해진다. 늦으면 already */
export async function meetPetAction(nickname: string): Promise<MeetResult> {
  const n = petNickname(nickname);
  if (!n.ok) return { error: errorMessage(n.reason) };
  const { supabase } = await loadMe();
  const r = await meetPet(supabase, "draco", n.value);
  if (!r.ok) return { error: errorMessage(r.reason) };
  return r.value ? { ok: true } : { already: true };
}
