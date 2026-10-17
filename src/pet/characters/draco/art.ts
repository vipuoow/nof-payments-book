/**
 * 드라코 실제 그림 파일(그림 이름 → NAS media/characters/draco/ 아래 파일 이름).
 * 알(egg)은 모든 캐릭터가 함께 쓰는 그림이라 여기 말고 common-art.ts에 적는다.
 * 비어 있는 단계는 임시 그림(placeholder.tsx)을 쓴다. 그림이 오면 정리 도구(pnpm pet:assets) 결과를 보고 여기에 적는다.
 * 적은 파일이 하나라도 없으면 그 캐릭터는 홈에 뜨지 않는다(반쯤 깨진 캐릭터를 막는다).
 */
export const dracoArt: Partial<Record<"baby" | "teen" | "adult", Record<string, string>>> = {
  // pnpm pet:compose scripts/pet-compose/draco-baby.json media/characters/draco 결과(설계 아기 드라코 실제 그림 2장)
  baby: Object.fromEntries(
    [
      "body", "head", "arm-l", "arm-r", "leg-l", "leg-r", "wing-l", "wing-r", "tail", "tail-tip",
      "eyes-open", "eyes-closed", "eyes-happy", "eyes-angry", "eyes-tired",
      "mouth-smile", "mouth-open", "mouth-o", "mouth-grit",
    ].map((n) => [n, `${n}.webp`]),
  ),
};
