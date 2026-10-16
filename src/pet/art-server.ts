import { characterArt, mediaDir } from "@/lib/media";
import { stageArt } from "./characters/art";
import type { CharacterId, PetStage } from "./data";

/**
 * 그 캐릭터·단계들의 그림 주소(그림 이름 → 주소, 수정 시각 붙임). 알은 공통 폴더(common)에서 읽는다.
 * 적힌 그림 파일이 없으면 임시 그림을 쓰므로 null, 적힌 파일이 하나라도 NAS에 없으면 "missing"(캐릭터를 띄우지 않는다).
 * 적지 않은 그림(예: 아직 없는 알 빛)은 확인하지 않고 임시 그림을 쓴다.
 */
export async function petArt(character: CharacterId, stages: PetStage[]): Promise<Record<string, string> | null | "missing"> {
  const byFolder = new Map<string, Record<string, string>>();
  for (const s of stages) {
    const { folder, files } = stageArt(character, s);
    if (Object.keys(files).length) byFolder.set(folder, { ...byFolder.get(folder), ...files });
  }
  if (!byFolder.size) return null;
  const parts = await Promise.all(
    [...byFolder].map(async ([folder, files]) => {
      const urls = await characterArt(mediaDir(), folder, [...new Set(Object.values(files))]);
      return urls && Object.fromEntries(Object.entries(files).map(([k, f]) => [k, urls[f]]));
    }),
  );
  if (parts.some((p) => !p)) return "missing";
  return Object.assign({}, ...parts);
}
