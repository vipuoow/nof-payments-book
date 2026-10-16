import type { ReactNode } from "react";
import type { Character, FxCtx } from "./character";
import type { ActiveFx, Frame } from "./engine";
import type { Placed } from "./rig";

/** 그림 한 장: 실제 그림 파일이 있으면 그것을, 없으면 임시 그림을. "none"은 그리지 않는다 */
export function drawImg(c: Character, art: Record<string, string> | null, key: string, w: number, h: number): ReactNode {
  if (key === "none") return null;
  const href = art?.[key];
  return href ? <image href={href} width={w} height={h} /> : c.placeholder(key, w, h);
}

/** 부품들을 앞뒤 순서대로 */
export function Parts({ placed, character, art }: { placed: Placed[]; character: Character; art: Record<string, string> | null }) {
  return (
    <>
      {placed.map((p) =>
        p.opacity <= 0.001 || p.img === "none" ? null : (
          <g key={p.id} transform={`matrix(${p.m.map((v) => Math.round(v * 1000) / 1000).join(" ")})`} opacity={p.opacity < 1 ? p.opacity : undefined}>
            {drawImg(character, art, p.img, p.size[0], p.size[1])}
          </g>
        ),
      )}
    </>
  );
}

export function fxCtx(f: Frame, a: ActiveFx, img: FxCtx["img"]): FxCtx {
  const t = f.now - a.start;
  return { t, u: Math.min(1, t / a.ms), ms: a.ms, ...f.points, pos: f.pos, start: a.origin, target: a.target, facing: f.facing, scale: f.scale, img };
}
