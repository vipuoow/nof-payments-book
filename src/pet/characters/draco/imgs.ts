/**
 * 드라코 그림 이름(그림 세트의 열쇠). 임시 그림과 실제 그림 파일(art.ts)이 모두 이 이름을 따른다.
 * "none"은 아무것도 그리지 않는다(금이 없는 알 등). 그림 안내(image-guide.md) 3-7·3-2·3-4의 이름과 맞춘다.
 */
export const DRACO_IMGS = [
  "none",
  "egg-base", "egg-crack-1", "egg-crack-2", "egg-crack-3", "egg-shell-top", "egg-shell-bottom", "egg-glow",
  "body", "head", "arm-l", "arm-r", "leg-l", "leg-r", "wing-l", "wing-r", "tail", "tail-tip",
  "eyes-open", "eyes-closed", "eyes-happy", "eyes-angry", "eyes-tired",
  "mouth-smile", "mouth-open", "mouth-o", "mouth-grit",
] as const;
export type DracoImg = (typeof DRACO_IMGS)[number];
