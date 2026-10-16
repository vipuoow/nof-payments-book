/**
 * ② 동작(설계 드라코 4-1): 열쇠 장면(시각 → 부품별 값)과 그 사이의 부드러운 이어짐. 화면과 무관한 순수 계산.
 * 값: 위치(x, y px), 회전(rot 도), 크기(sx, sy), 투명도(opacity), 교체 그림(img).
 */
export type PartPose = { x: number; y: number; rot: number; sx: number; sy: number; opacity: number; img: string };
export type NumField = "x" | "y" | "rot" | "sx" | "sy" | "opacity";
export const NUM_FIELDS: readonly NumField[] = ["x", "y", "rot", "sx", "sy", "opacity"];
export const REST: Record<NumField, number> = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, opacity: 1 };
export type Pose = Record<string, Partial<PartPose>>;
export type Ease = "linear" | "in" | "out" | "inOut" | "back" | "step";
export type Key = { t: number; ease?: Ease } & Partial<PartPose>;
/** 동작 하나. tracks는 부품 id → 시각 순서로 놓인 열쇠 장면 */
export type Clip = { ms: number; loop?: boolean; tracks: Record<string, Key[]> };

export function ease(kind: Ease = "inOut", u: number): number {
  const x = Math.min(1, Math.max(0, u));
  switch (kind) {
    case "linear": return x;
    case "in": return x * x;
    case "out": return 1 - (1 - x) * (1 - x);
    case "back": {
      const c = 1.70158;
      return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
    }
    case "step": return x < 1 ? 0 : 1;
    default: return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }
}

/**
 * 한 부품의 t 시각 값. 값마다 그 값을 가진 열쇠끼리 잇는다.
 * 다음 열쇠에 이어짐(ease)을 적었으면 그 이어짐으로, 아니면 앞뒤 열쇠까지 보는 곡선(단조 3차)으로 잇는다.
 * 곡선은 열쇠를 지날 때 멈추지 않고, 오르내림이 바뀌는 열쇠에서는 넘치지 않게 멈춘다.
 */
export function sampleTrack(keys: Key[], t: number): Partial<PartPose> {
  const out: Partial<PartPose> = {};
  for (const f of NUM_FIELDS) {
    const ks = keys.filter((k) => k[f] !== undefined);
    if (!ks.length) continue;
    let i = -1;
    while (i + 1 < ks.length && ks[i + 1].t <= t) i++;
    if (i < 0) { out[f] = ks[0][f]; continue; }
    if (i >= ks.length - 1) { out[f] = ks[ks.length - 1][f]; continue; }
    const a = ks[i];
    const b = ks[i + 1];
    const u = (t - a.t) / (b.t - a.t);
    out[f] = b.ease ? a[f]! + (b[f]! - a[f]!) * ease(b.ease, u) : hermite(ks, f, i, u);
  }
  const imgs = keys.filter((k) => k.img !== undefined);
  const at = [...imgs].reverse().find((k) => k.t <= t) ?? imgs[0];
  if (at) out.img = at.img;
  return out;
}

/** 단조 3차 에르미트(Fritsch–Carlson). 끝 열쇠의 기울기는 0(부드럽게 출발·도착) */
function hermite(ks: Key[], f: NumField, i: number, u: number): number {
  const v = (j: number) => ks[j][f]!;
  const dt = (j: number) => ks[j + 1].t - ks[j].t;
  const d = (j: number) => (dt(j) > 0 ? (v(j + 1) - v(j)) / dt(j) : NaN);
  const slope = (j: number): number => {
    if (j <= 0 || j >= ks.length - 1) return 0;
    const l = d(j - 1);
    const r = d(j);
    if (!Number.isFinite(l) || !Number.isFinite(r) || l * r <= 0) return 0;
    const m = (l + r) / 2;
    return Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(l), 3 * Math.abs(r));
  };
  const h = dt(i);
  if (h <= 0) return v(i + 1);
  const m0 = slope(i) * h;
  const m1 = slope(i + 1) * h;
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v(i) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v(i + 1) + (u3 - u2) * m1;
}

/** 동작의 elapsed ms 시각 자세. 반복 동작은 길이로 나눈 나머지, 한 번 동작은 끝에서 멈춘다 */
export function sampleClip(clip: Clip, elapsed: number): Pose {
  const t = clip.loop ? ((elapsed % clip.ms) + clip.ms) % clip.ms : Math.min(Math.max(elapsed, 0), clip.ms);
  const pose: Pose = {};
  for (const [part, keys] of Object.entries(clip.tracks)) pose[part] = sampleTrack(keys, t);
  return pose;
}

/** 겹치기: 뒤에 오는 자세가 같은 부품·같은 값을 덮는다(날갯짓 위에 불 공 저글링) */
export function stack(...poses: Pose[]): Pose {
  const out: Pose = {};
  for (const p of poses) for (const [part, v] of Object.entries(p)) out[part] = { ...out[part], ...v };
  return out;
}

/** 끊고 이어 가기: a에서 b로 w(0~1)만큼. 한쪽에만 있는 값은 기본 자세와 섞는다 */
export function mix(a: Pose, b: Pose, w: number): Pose {
  const out: Pose = {};
  for (const part of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const pa = a[part] ?? {};
    const pb = b[part] ?? {};
    const v: Partial<PartPose> = {};
    for (const f of NUM_FIELDS) {
      if (pa[f] === undefined && pb[f] === undefined) continue;
      const x = pa[f] ?? REST[f];
      const y = pb[f] ?? REST[f];
      v[f] = x + (y - x) * w;
    }
    const img = w < 0.5 ? pa.img ?? pb.img : pb.img ?? pa.img;
    if (img !== undefined) v.img = img;
    out[part] = v;
  }
  return out;
}
