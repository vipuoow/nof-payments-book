import { characterArt, mediaDir } from "@/lib/media";
import { ART } from "./characters/art";
import type { CharacterId, PetStage } from "./data";

/**
 * 그 캐릭터·단계들의 그림 주소(그림 이름 → 주소, 수정 시각 붙임).
 * 적힌 그림 파일이 없으면 임시 그림을 쓰므로 null, 적힌 파일이 하나라도 NAS에 없으면 "missing"(캐릭터를 띄우지 않는다).
 */
export async function petArt(character: CharacterId, stages: PetStage[]): Promise<Record<string, string> | null | "missing"> {
  const files: Record<string, string> = Object.assign({}, ...stages.map((s) => ART[character]?.[s] ?? {}));
  const keys = Object.keys(files);
  if (!keys.length) return null;
  const urls = await characterArt(mediaDir(), character, [...new Set(Object.values(files))]);
  if (!urls) return "missing";
  return Object.fromEntries(keys.map((k) => [k, urls[files[k]]]));
}
