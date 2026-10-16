/**
 * 그림 정리(설계 드라코 6장): 초록·흰 배경 지우기 → 보이는 영역 찾기(공통 캔버스 위치 기록) → 휴대폰 크기로 줄이기.
 * RGBA 바이트 배열을 다룬다. scripts/pet-assets.ts가 sharp로 읽고 쓴다(명령줄 도구가 Node로 바로 불러오므로 다른 파일을 import하지 않는다).
 */
export type Rect = { x: number; y: number; w: number; h: number };

/** 투명한 칸이 하나라도 있으면 이미 배경이 지워진 그림 */
export function hasTransparency(px: Uint8Array): boolean {
  for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true;
  return false;
}

/** 초록 배경을 투명으로. 초록이 강하면 투명, 조금이면 반투명 + 초록 번짐을 지운다(px를 바꾼다) */
export function keyOutGreen(px: Uint8Array): void {
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    const green = g - Math.max(r, b);
    if (green > 60) px[i + 3] = 0;
    else if (green > 20) {
      px[i + 3] = Math.round(px[i + 3] * (1 - (green - 20) / 40));
      px[i + 1] = Math.max(r, b);
    }
  }
}

/** 초록 배경인지(네 모서리가 모두 초록이 강하면) */
export function isGreenBackdrop(px: Uint8Array, w: number, h: number): boolean {
  return [0, w - 1, (h - 1) * w, h * w - 1].every((k) => px[k * 4 + 1] - Math.max(px[k * 4], px[k * 4 + 2]) > 60);
}

/** 흰색에서 먼 정도(0이면 흰색). 채도가 있으면 흰 배경이 아니다 */
const WHITE_BG = 12;
const WHITE_EDGE = 40;

/**
 * 흰 배경을 투명으로(px를 바꾼다). 가장자리에서 시작해 이어진 거의 흰 칸만 지운다(퍼져 나가는 채우기).
 * 테두리로 둘러싸인 안쪽의 밝은 칸(알의 진주빛)은 이어지지 않으므로 남는다.
 * 지운 칸과 맞닿은 옅은 경계 한 줄은 흰색에서 먼 정도만큼 반투명으로 하고, 섞인 흰색을 걷어 내 밝은 테두리 번짐을 막는다.
 */
export function keyOutWhite(px: Uint8Array, w: number, h: number): void {
  const far = (k: number) => 255 - Math.min(px[k * 4], px[k * 4 + 1], px[k * 4 + 2]);
  const chroma = (k: number) => Math.max(px[k * 4], px[k * 4 + 1], px[k * 4 + 2]) - Math.min(px[k * 4], px[k * 4 + 1], px[k * 4 + 2]);
  const isBg = (k: number) => far(k) <= WHITE_BG && chroma(k) <= WHITE_BG;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  const edge: number[] = [];
  while (stack.length) {
    const k = stack.pop()!;
    if (seen[k]) continue;
    seen[k] = 1;
    if (!isBg(k)) {
      edge.push(k);
      continue;
    }
    px[k * 4 + 3] = 0;
    const x = k % w;
    const y = (k - x) / w;
    if (x > 0) stack.push(k - 1);
    if (x < w - 1) stack.push(k + 1);
    if (y > 0) stack.push(k - w);
    if (y < h - 1) stack.push(k + w);
  }
  for (const k of edge) {
    const a = Math.min(1, (far(k) - 4) / (WHITE_EDGE - 4));
    if (a >= 1) continue;
    for (let c = 0; c < 3; c++) px[k * 4 + c] = Math.max(0, Math.min(255, Math.round((px[k * 4 + c] - (1 - a) * 255) / a)));
    px[k * 4 + 3] = Math.round(px[k * 4 + 3] * a);
  }
}

/** 투명도가 min보다 큰 칸을 감싸는 사각형. 없으면 null */
export function opaqueBounds(px: Uint8Array, w: number, h: number, min = 8): Rect | null {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] <= min) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** 사각형들을 모두 감싸는 사각형 하나(같은 캔버스 자르기). 없으면 null */
export function unionRect(rects: Rect[]): Rect | null {
  if (!rects.length) return null;
  const x0 = Math.min(...rects.map((r) => r.x));
  const y0 = Math.min(...rects.map((r) => r.y));
  const x1 = Math.max(...rects.map((r) => r.x + r.w));
  const y1 = Math.max(...rects.map((r) => r.y + r.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** 긴 변을 max에 맞춰 줄인다(키우지 않는다) */
export function fitSize(w: number, h: number, max: number): { w: number; h: number } {
  const s = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

/** 앱 주소 규칙에 맞는 파일 이름(영문 소문자·숫자·-, .webp) */
export function fileNameOf(name: string): string {
  return name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") + ".webp";
}
