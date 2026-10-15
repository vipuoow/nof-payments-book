import type { SupabaseClient } from "@supabase/supabase-js";
import { callRpc, type Result } from "@/auth/result";

/** 성장 단계(설계 0장). 1-1은 알·아기까지 쓴다 */
export const PET_STAGES = ["egg", "baby", "teen", "adult"] as const;
export type PetStage = (typeof PET_STAGES)[number];
export const CHARACTER_IDS = ["draco"] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export type PetView = { character: CharacterId; nickname: string; metAt: string; stage: PetStage; growth: number; seenStage: PetStage };
export type OperatorPet = { groupId: string; character: CharacterId; nickname: string; stage: PetStage; growth: number; metAt: string };

type HomeRow = { character: CharacterId; nickname: string; met_at: string; stage: PetStage; growth: number; seen_stage: PetStage };
type OperatorRow = { group_id: string; character: CharacterId; nickname: string; stage: PetStage; growth: number; met_at: string };

/** 홈을 열 때: 자랄 조건이 되면 서버가 단계를 올린 뒤 돌려준다. 캐릭터가 없으면 null, 실패하면 예외 */
export async function loadPet(db: SupabaseClient): Promise<PetView | null> {
  const { data, error } = await db.rpc("pet_for_home");
  if (error) throw new Error(error.message);
  if (!data) return null;
  const r = data as HomeRow;
  return { character: r.character, nickname: r.nickname, metAt: r.met_at, stage: r.stage, growth: r.growth, seenStage: r.seen_stage };
}

/** 만나기: 이 가계부에 캐릭터가 없을 때만 정해진다. true = 내가 정함, false = 이미 정해져 있었음 */
export async function meetPet(db: SupabaseClient, character: string, nickname: string): Promise<Result<boolean>> {
  return callRpc(db.rpc("meet_pet", { p_character: character, p_nickname: nickname }), (d) => d === true);
}

/** 내가 본 단계 기록(부화 장면을 본 뒤). 바뀐 줄이 있으면 true */
export async function markPetSeen(db: SupabaseClient, userId: string, stage: PetStage): Promise<boolean> {
  const { data, error } = await db.from("profiles").update({ pet_seen_stage: stage }).eq("user_id", userId).select("user_id");
  return !error && (data?.length ?? 0) > 0;
}

/** 운영자: 모든 가계부의 캐릭터. 운영자가 아니면 예외 */
export async function operatorPets(db: SupabaseClient): Promise<OperatorPet[]> {
  const { data, error } = await db.rpc("operator_pets");
  if (error) throw new Error(error.message);
  return (data as OperatorRow[]).map((p) => ({
    groupId: p.group_id, character: p.character, nickname: p.nickname, stage: p.stage, growth: p.growth, metAt: p.met_at,
  }));
}

export async function operatorRenamePet(db: SupabaseClient, groupId: string, nickname: string): Promise<Result<null>> {
  return callRpc(db.rpc("operator_rename_pet", { p_group: groupId, p_nickname: nickname }), () => null);
}

export async function operatorSetPetGrowth(db: SupabaseClient, groupId: string, growth: number): Promise<Result<null>> {
  return callRpc(db.rpc("operator_set_pet_growth", { p_group: groupId, p_growth: growth }), () => null);
}
