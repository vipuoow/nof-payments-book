import type { CharacterId, PetStage } from "../data";
import { COMMON_FOLDER, commonEggArt } from "./common-art";
import { dracoArt } from "./draco/art";

export const ART: Record<CharacterId, Partial<Record<PetStage, Record<string, string>>>> = { draco: dracoArt };

/** 그 캐릭터·단계의 그림 폴더와 파일 표. 알은 모든 캐릭터가 common 폴더의 같은 그림을 쓴다 */
export function stageArt(character: CharacterId, stage: PetStage): { folder: string; files: Record<string, string> } {
  if (stage === "egg") return { folder: COMMON_FOLDER, files: commonEggArt };
  return { folder: character, files: ART[character]?.[stage] ?? {} };
}
