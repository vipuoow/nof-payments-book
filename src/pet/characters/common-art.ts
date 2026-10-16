/**
 * 모든 캐릭터가 함께 쓰는 알 그림(그림 이름 → NAS media/characters/common/ 아래 파일 이름).
 * 정리 도구를 같은 캔버스 자르기로 돌린 결과다(pnpm pet:assets <원본> media/characters/common --shared --own=egg-glow,egg-shell-bits):
 * 알·금 간 알·껍데기 6장은 크기·위치가 같아 알 부품과 같은 자리·같은 크기로 겹친다.
 * 빛(egg-glow)은 알보다 넓게 퍼져 따로 자른다(정사각형). 뼈대에서는 알 가운데에 알보다 크게 놓는다.
 */
export const COMMON_FOLDER = "common";

export const commonEggArt: Record<string, string> = {
  "egg-base": "egg-base.webp",
  "egg-crack-1": "egg-crack-1.webp",
  "egg-crack-2": "egg-crack-2.webp",
  "egg-crack-3": "egg-crack-3.webp",
  "egg-shell-top": "egg-shell-top.webp",
  "egg-shell-bottom": "egg-shell-bottom.webp",
  "egg-glow": "egg-glow.webp",
};
