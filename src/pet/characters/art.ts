import type { CharacterId, PetStage } from "../data";
import { dracoArt } from "./draco/art";

export const ART: Record<CharacterId, Partial<Record<PetStage, Record<string, string>>>> = { draco: dracoArt };
