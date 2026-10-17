/**
 * 부품 합치기 계산(설계 아기 드라코 실제 그림 2장). scripts/pet-compose.ts가 sharp로 읽고 쓴다.
 * 명령줄 도구가 Node로 바로 불러오므로 다른 파일을 import하지 않는다(prep.ts와 같은 규칙).
 * 좌표는 기준 그림(ref-front.png) 1024×1024 위 [왼쪽, 위, 오른쪽, 아래].
 */
export type Box = [number, number, number, number];
export type Key = "chroma" | "lines" | "noskin";

/** 그림(srcW×srcH)을 상자에 놓을 자리와 크기. s: 비율 유지해 가운데, h: 높이 맞춤, 없으면 꽉 채움. sx: 가로만 배율(가운데 유지) */
export function fitBox(srcW: number, srcH: number, box: Box, fit?: "s" | "h", sx = 1): { left: number; top: number; w: number; h: number } {
  const bw = box[2] - box[0];
  const bh = box[3] - box[1];
  let w = bw;
  let h = bh;
  if (fit === "s") {
    const s = Math.min(bw / srcW, bh / srcH);
    w = srcW * s;
    h = srcH * s;
  } else if (fit === "h") {
    w = srcW * (bh / srcH);
    h = bh;
  }
  w = Math.max(1, Math.round(w * sx));
  h = Math.max(1, Math.round(h));
  return { left: Math.round((box[0] + box[2]) / 2 - w / 2), top: Math.round((box[1] + box[3]) / 2 - h / 2), w, h };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lum = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
const sat = (r: number, g: number, b: number) => {
  const mx = Math.max(r, g, b);
  return mx ? (mx - Math.min(r, g, b)) / mx : 0;
};
const isGreen = (r: number, g: number, b: number) => g > 150 && g > r * 1.4 && g > b * 1.4;

/** 초록 배경과 회색·흰 체크무늬(채도 낮음)를 지운다. 채도 0.18 아래 투명, 0.32 위 그대로, 사이는 반투명 */
export function chromaAlpha(r: number, g: number, b: number): number {
  if (isGreen(r, g, b)) return 0;
  return clamp01((sat(r, g, b) - 0.18) / 0.14);
}

/** 피부보다 진한 선(눈선·눈썹·입선)만 남긴다. 밝기 70 아래 그대로, 125 위 투명 */
export function lineAlpha(r: number, g: number, b: number): number {
  return clamp01((125 - lum(r, g, b)) / 55);
}

/** 주황·갈색 피부만 지운다(밝을수록 피부, 아주 진하면 선). 흰자·눈동자·이는 남는다 */
export function noSkinAlpha(r: number, g: number, b: number): number {
  if (isGreen(r, g, b)) return 0;
  const orange = r >= g && g >= b && sat(r, g, b) > 0.35;
  return orange ? clamp01((115 - lum(r, g, b)) / 35) : 1;
}

const KEYS: Record<Key, (r: number, g: number, b: number) => number> = { chroma: chromaAlpha, lines: lineAlpha, noskin: noSkinAlpha };

/** 배경 지우기: 원래 알파에 곱한다(px를 바꾼다) */
export function applyKey(px: Uint8Array, key: Key): void {
  const f = KEYS[key];
  for (let i = 0; i < px.length; i += 4) px[i + 3] = Math.round(px[i + 3] * f(px[i], px[i + 1], px[i + 2]));
}

/** 비율 사각형(0~1) 안을 투명으로(콧구멍 같은 작은 조각 지우기) */
export function clearFraction(px: Uint8Array, w: number, h: number, f: Box): void {
  for (let y = Math.floor(h * f[1]); y < Math.ceil(h * f[3]); y++) {
    for (let x = Math.floor(w * f[0]); x < Math.ceil(w * f[2]); x++) px[(y * w + x) * 4 + 3] = 0;
  }
}

/** 반쯤 감긴 눈: 흰자 상자마다 위쪽 ratio를 지우고, 자른 선 아래 4줄의 보이는 칸을 눈꺼풀색으로 */
export function lidCut(px: Uint8Array, w: number, boxes: Box[], ratio: number, color: [number, number, number]): void {
  for (const [x0, y0, x1, y1] of boxes) {
    const cut = Math.round(y0 + (y1 - y0) * ratio);
    for (let y = y0; y < cut + 4; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * 4;
        if (y < cut) px[i + 3] = 0;
        else if (px[i + 3] > 40) {
          px[i] = color[0];
          px[i + 1] = color[1];
          px[i + 2] = color[2];
          px[i + 3] = 255;
        }
      }
    }
  }
}

export function unionBox(boxes: Box[]): Box {
  return boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
}

/** 영역 좌표는 1024 기준이다. 정사각형이면 1024로 맞춰 쓰고, 아니면 쓰지 않는다 */
export function squareTo1024(w: number, h: number): "same" | "resize" | "reject" {
  if (w !== h) return "reject";
  return w === 1024 ? "same" : "resize";
}

export type RigSpec = { id: string; parent?: string; pivot: [number, number]; z: number; img: string };
export type RigNum = { id: string; parent?: string; at: [number, number]; pivot: [number, number]; size: [number, number]; z: number; img: string };

const r1 = (v: number) => Math.round(v * 10) / 10 + 0;

/** 뼈대 숫자: at = (내 회전점 − 부모 회전점(없으면 ground))×k, pivot = (내 회전점 − 그림 왼쪽 위)×k, size = 그림 크기×k */
export function rigNumbers(specs: RigSpec[], boxes: Record<string, Box>, ground: [number, number], k: number): RigNum[] {
  const piv = new Map(specs.map((s) => [s.id, s.pivot]));
  return specs.map((s) => {
    const b = boxes[s.img];
    const q = s.parent ? piv.get(s.parent)! : ground;
    return {
      id: s.id,
      ...(s.parent ? { parent: s.parent } : {}),
      at: [r1((s.pivot[0] - q[0]) * k), r1((s.pivot[1] - q[1]) * k)],
      pivot: [r1((s.pivot[0] - b[0]) * k), r1((s.pivot[1] - b[1]) * k)],
      size: [r1((b[2] - b[0]) * k), r1((b[3] - b[1]) * k)],
      z: s.z,
      img: s.img,
    };
  });
}
