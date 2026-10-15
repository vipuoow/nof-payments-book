import type { Character } from "../character";
import type { CharacterId } from "../data";
import { draco } from "./draco";

/** 캐릭터 목록. 캐릭터를 늘릴 때 여기에 하나 더한다(홈이 뜬 뒤 따로 불러오는 묶음에만 들어간다) */
export const CHARACTERS: Record<CharacterId, Character> = { draco };
