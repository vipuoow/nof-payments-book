"use client";

import { useEffect, useState } from "react";
import { sampleClip, stack, type Pose } from "./anim";
import { CHARACTERS } from "./characters";
import type { CharacterId, PetStage } from "./data";
import { Parts } from "./draw";
import { placeParts } from "./rig";

/** 미리보기에서 반복할 동작(every ms마다 처음부터. 0이면 반복 동작 그대로) */
const LOOPS: Partial<Record<PetStage, Array<{ clip: string; every: number }>>> = {
  egg: [{ clip: "egg-bounce", every: 2600 }],
  baby: [{ clip: "flap", every: 0 }, { clip: "blink", every: 3200 }],
};

/** 작은 움직이는 미리보기(만나기·우리 캐릭터). 동작 줄이기면 멈춘 그림 */
export function PetPreview({ characterId, stage, growth = 0, art = null, size = 120 }: {
  characterId: CharacterId; stage: PetStage; growth?: number; art?: Record<string, string> | null; size?: number;
}) {
  const c = CHARACTERS[characterId];
  const rig = c.rigs[stage];
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      setT(now - t0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (!rig) return null;
  const poses: Pose[] = [c.restPose(stage, growth)];
  for (const { clip, every } of LOOPS[stage] ?? []) {
    if (c.clips[clip]) poses.push(sampleClip(c.clips[clip], every ? t % every : t));
  }
  const s = size / 80;
  const placed = placeParts(rig, stack(...poses), [s, 0, 0, s, size / 2, size * 0.88]);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="overflow-visible">
      <Parts placed={placed} character={c} art={art} />
    </svg>
  );
}
