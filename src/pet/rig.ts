import type { PartPose, Pose } from "./anim";

/**
 * ① 뼈대(설계 드라코 4-1): 부품마다 부모·붙는 자리·회전점·앞뒤 순서. 그림 안내의 rig-map.json이 원본이다.
 * 좌표는 화면 표시 크기(px). 캐릭터 기준점은 발 사이 바닥(알은 알 바닥 가운데)이다.
 */
export type PartDef = {
  id: string;
  parent?: string;
  /** 부모 회전점 기준으로 이 부품의 회전점이 놓이는 자리. 부모가 없으면 캐릭터 기준점 기준 */
  at: [number, number];
  /** 이 부품 그림 안의 회전점(그림 왼쪽 위 기준) */
  pivot: [number, number];
  /** 그림 크기 */
  size: [number, number];
  /** 앞뒤 순서(클수록 앞) */
  z: number;
  /** 기본 그림 이름. 표정·교체 그림은 자세의 img로 바꾼다 */
  img: string;
  /** 기본 자세(예: 처음엔 안 보이는 빛 opacity 0) */
  rest?: Partial<PartPose>;
};
export type Rig = { id: string; parts: PartDef[] };
/** SVG matrix(a b c d e f) */
export type Mat = [number, number, number, number, number, number];
export type Placed = { id: string; m: Mat; opacity: number; img: string; size: [number, number] };

export const mul = (p: Mat, q: Mat): Mat => [
  p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5],
];
const translate = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
const rotate = (deg: number): Mat => {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [c, s, -s, c, 0, 0];
};
const scale = (x: number, y: number): Mat => [x, 0, 0, y, 0, 0];

export function apply(m: Mat, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/**
 * 자세 → 부품별 화면 변환. 자식은 부모의 움직임을 물려받는다.
 * 부품 = 부모 · 이동(at + x,y) · 회전 · 크기 · 이동(-회전점). origin은 캐릭터 기준점의 화면 변환(자리·크기·좌우 뒤집기).
 * 앞뒤 순서대로(뒤에서 앞으로) 돌려준다.
 */
export function placeParts(rig: Rig, pose: Pose, origin: Mat): Placed[] {
  const byId = new Map(rig.parts.map((p) => [p.id, p]));
  const frames = new Map<string, Mat>();
  const alpha = new Map<string, number>();
  const valueOf = (def: PartDef): Partial<PartPose> => ({ ...def.rest, ...pose[def.id] });
  const frame = (id: string): Mat => {
    const hit = frames.get(id);
    if (hit) return hit;
    const def = byId.get(id)!;
    const v = valueOf(def);
    const parent = def.parent ? frame(def.parent) : origin;
    const m = mul(mul(mul(parent, translate(def.at[0] + (v.x ?? 0), def.at[1] + (v.y ?? 0))), rotate(v.rot ?? 0)), scale(v.sx ?? 1, v.sy ?? 1));
    frames.set(id, m);
    alpha.set(id, (def.parent ? alpha.get(def.parent)! : 1) * (v.opacity ?? 1));
    return m;
  };
  return [...rig.parts]
    .sort((a, b) => a.z - b.z)
    .map((def) => ({
      id: def.id,
      m: mul(frame(def.id), translate(-def.pivot[0], -def.pivot[1])),
      opacity: alpha.get(def.id)!,
      img: valueOf(def).img ?? def.img,
      size: def.size,
    }));
}
