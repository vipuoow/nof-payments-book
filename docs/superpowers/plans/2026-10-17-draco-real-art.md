# 아기 드라코 실제 그림 넣기 작업 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**목표:** 받은 부품(초안 + 제미나이)을 합쳐 지금 뼈대의 그림 19장을 만드는 도구를 만들고, 그 결과로 아기 드라코를 임시 도형에서 실제 그림으로 바꾼다.

**구조:** 순수 계산(상자 맞춤, 배경 지우기 알파, 눈꺼풀 자르기, 뼈대 숫자)은 `src/pet/assets/compose.ts`에 두고 vitest로 검사한다. 명령줄 도구 `scripts/pet-compose.ts`가 조립표 `scripts/pet-compose/draco-baby.json`을 읽어 `sharp`로 그림을 합치고 `media/characters/draco/`(git 제외)에 webp·뼈대 숫자·비교 그림을 쓴다. 그 숫자를 `rig.ts`에 옮기고 `art.ts`에 그림 표를 적는다.

**기술:** Node(TS 바로 실행, `node scripts/*.ts`), sharp, Vitest(`src`), Playwright(`e2e`, iPhone 13).

**설계:** `docs/superpowers/specs/2026-10-16-draco-real-art-design.md` 2장

## 전체 제약

- 생성 그림(`reference/`, `media/`)은 git에 올리지 않는다. 저장소에는 도구·조립표(좌표와 경로)·뼈대 숫자만.
- `src/pet/assets/*.ts`는 다른 파일을 import하지 않는다(명령줄 도구가 Node로 바로 불러온다. `prep.ts`와 같은 규칙).
- 좌표는 모두 기준 그림 `reference/draco/ref-front.png` 1024×1024 위 `[왼쪽, 위, 오른쪽, 아래]`.
- 크기 비율 K = 64 / 905, webp는 화면 px의 4배 크기, 품질 90.
- 뼈대의 부품 이름·부모·순서(z)는 바꾸지 않는다. 숫자(`at`·`pivot`·`size`)만 바꾼다.
- 적은 그림 파일이 NAS에 하나라도 없으면 캐릭터가 홈에 뜨지 않는 규칙은 그대로.
- 사용자에게 보이는 글·주석·커밋 메시지는 한국어.

## 검토 초점

1. **원본 그림이 하나 없을 때**: 도구가 반쯤 만든 결과를 남기지 말고, 없는 파일 경로를 말하며 멈춰야 한다(Task 2 Step 1의 "없는 파일" 검사).
2. **제미나이 그림을 다시 받았더니 1024가 아닐 때**(예: 1536×1536): 영역(`region`) 좌표가 1024 기준이라 어긋난다. 정사각형이면 1024로 맞춘 뒤 자르고, 정사각형이 아니면 멈춘다(Task 2 `loadSource`, Task 1 `squareTo1024` 검사).
3. **표정을 바꿀 때 눈·입이 움직여 보임**: 눈 5장·입 4장은 같은 크기여야 한다. 도구가 쓰기 전에 크기가 같은지 확인하고 다르면 멈춘다(Task 1 `unionBox` 검사 + Task 2 Step 3 확인 코드).
4. **체크무늬 배경 위 크림색(뿔·날개 막·배)이 지워짐**: 채도 기준이 너무 높으면 크림색이 사라진다. 크림색(#f5e3a0)은 남아야 한다(Task 1 `chromaAlpha` 검사).
5. **화면 테스트에서 드라코가 사라짐**: 아기 그림 표를 채우면 테스트 서버의 임시 그림 폴더에도 그 파일이 있어야 한다(Task 3 `playwright.config.ts`).

---

### Task 1: 합치기 계산(순수 함수)

**Files:**
- Create: `src/pet/assets/compose.ts`
- Test: `src/pet/assets/compose.test.ts`

**Interfaces:**
- Produces:
  - `type Box = [number, number, number, number]`
  - `fitBox(srcW: number, srcH: number, box: Box, fit?: "s" | "h", sx?: number): { left: number; top: number; w: number; h: number }`
  - `chromaAlpha(r: number, g: number, b: number): number` (0~1)
  - `lineAlpha(r: number, g: number, b: number): number`
  - `noSkinAlpha(r: number, g: number, b: number): number`
  - `type Key = "chroma" | "lines" | "noskin"`
  - `applyKey(px: Uint8Array, key: Key): void` (알파에 곱한다)
  - `clearFraction(px: Uint8Array, w: number, h: number, f: Box): void` (f는 0~1 비율 사각형)
  - `lidCut(px: Uint8Array, w: number, boxes: Box[], ratio: number, color: [number, number, number]): void`
  - `unionBox(boxes: Box[]): Box`
  - `squareTo1024(w: number, h: number): "same" | "resize" | "reject"`
  - `type RigSpec = { id: string; parent?: string; pivot: [number, number]; z: number; img: string }`
  - `type RigNum = { id: string; parent?: string; at: [number, number]; pivot: [number, number]; size: [number, number]; z: number; img: string }`
  - `rigNumbers(specs: RigSpec[], boxes: Record<string, Box>, ground: [number, number], k: number): RigNum[]`

- [ ] **Step 1: 실패하는 테스트 쓰기**

`src/pet/assets/compose.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { applyKey, chromaAlpha, clearFraction, fitBox, lidCut, lineAlpha, noSkinAlpha, rigNumbers, squareTo1024, unionBox } from "./compose";

describe("fitBox", () => {
  it("맞춤이 없으면 상자에 꽉 채운다", () => {
    expect(fitBox(50, 10, [100, 200, 300, 260])).toEqual({ left: 100, top: 200, w: 200, h: 60 });
  });
  it("s: 비율을 지켜 상자 안 가운데", () => {
    // 100×50 그림을 200×200 상자에: 가로에 맞춰 200×100, 세로 가운데
    expect(fitBox(100, 50, [0, 0, 200, 200], "s")).toEqual({ left: 0, top: 50, w: 200, h: 100 });
  });
  it("h: 높이에 맞추고 가로 가운데", () => {
    expect(fitBox(10, 20, [0, 0, 100, 40], "h")).toEqual({ left: 40, top: 0, w: 20, h: 40 });
  });
  it("sx: 가로만 늘리고 가운데는 그대로", () => {
    expect(fitBox(100, 100, [0, 0, 100, 100], "s", 1.2)).toEqual({ left: -10, top: 0, w: 120, h: 100 });
  });
});

describe("배경 지우기 알파", () => {
  it("chroma: 초록과 회색·흰 체크무늬는 투명, 주황·크림색은 남는다", () => {
    expect(chromaAlpha(0, 255, 0)).toBe(0);
    expect(chromaAlpha(204, 204, 204)).toBe(0);
    expect(chromaAlpha(255, 255, 255)).toBe(0);
    expect(chromaAlpha(240, 120, 60)).toBe(1);
    // 크림색(뿔·날개 막·배)이 지워지면 안 된다
    expect(chromaAlpha(245, 227, 160)).toBeGreaterThan(0.95);
  });
  it("lines: 진한 선은 남고 피부는 투명", () => {
    expect(lineAlpha(60, 30, 20)).toBe(1);
    expect(lineAlpha(240, 120, 60)).toBe(0);
  });
  it("noskin: 주황 피부는 지우고 흰자·눈동자·이·진한 선은 남긴다", () => {
    expect(noSkinAlpha(240, 120, 60)).toBe(0);
    expect(noSkinAlpha(250, 250, 250)).toBe(1);
    expect(noSkinAlpha(30, 60, 160)).toBe(1);
    expect(noSkinAlpha(80, 40, 20)).toBe(1);
    expect(noSkinAlpha(0, 255, 0)).toBe(0);
  });
  it("applyKey: 원래 알파에 곱한다", () => {
    const px = new Uint8Array([0, 255, 0, 255, 240, 120, 60, 128]);
    applyKey(px, "chroma");
    expect(px[3]).toBe(0);
    expect(px[7]).toBe(128);
  });
});

describe("clearFraction", () => {
  it("비율 사각형 안을 투명으로", () => {
    const w = 10;
    const h = 10;
    const px = new Uint8Array(w * h * 4).fill(255);
    clearFraction(px, w, h, [0.4, 0.8, 0.6, 1]);
    expect(px[(9 * w + 5) * 4 + 3]).toBe(0);
    expect(px[(9 * w + 1) * 4 + 3]).toBe(255);
    expect(px[(5 * w + 5) * 4 + 3]).toBe(255);
  });
});

describe("lidCut", () => {
  it("상자 위쪽 비율만큼 지우고, 자른 선 아래 보이는 칸은 눈꺼풀색으로 칠한다", () => {
    const w = 20;
    const px = new Uint8Array(w * 20 * 4).fill(255);
    lidCut(px, w, [[5, 5, 15, 15]], 0.5, [150, 62, 28]);
    const at = (x: number, y: number) => [...px.slice((y * w + x) * 4, (y * w + x) * 4 + 4)];
    expect(at(10, 6)[3]).toBe(0);
    expect(at(10, 10)).toEqual([150, 62, 28, 255]);
    expect(at(10, 14)).toEqual([255, 255, 255, 255]);
    expect(at(2, 6)[3]).toBe(255);
  });
});

describe("unionBox", () => {
  it("모두 감싸는 상자 하나", () => {
    expect(unionBox([[10, 20, 30, 40], [5, 25, 50, 35]])).toEqual([5, 20, 50, 40]);
  });
});

describe("squareTo1024", () => {
  it("1024 정사각형은 그대로, 다른 정사각형은 줄이거나 늘리고, 정사각형이 아니면 거부", () => {
    expect(squareTo1024(1024, 1024)).toBe("same");
    expect(squareTo1024(1536, 1536)).toBe("resize");
    expect(squareTo1024(1024, 768)).toBe("reject");
  });
});

describe("rigNumbers", () => {
  it("회전점·부모·그림 상자로 at·pivot·size를 낸다(K배, 0.1 반올림)", () => {
    const out = rigNumbers(
      [
        { id: "body", pivot: [500, 900], z: 3, img: "body" },
        { id: "head", parent: "body", pivot: [500, 600], z: 6, img: "head" },
      ],
      { body: [400, 600, 600, 920], head: [300, 100, 700, 640] },
      [500, 960],
      0.1,
    );
    expect(out).toEqual([
      { id: "body", at: [0, -6], pivot: [10, 30], size: [20, 32], z: 3, img: "body" },
      { id: "head", parent: "body", at: [0, -30], pivot: [20, 50], size: [40, 54], z: 6, img: "head" },
    ]);
  });
});
```

- [ ] **Step 2: 실패 확인**

Run: `npx vitest run src/pet/assets/compose.test.ts`
Expected: FAIL (`./compose`를 찾을 수 없음)

- [ ] **Step 3: 구현**

`src/pet/assets/compose.ts`:

```ts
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
```

(`+ 0`은 `-0`을 `0`으로 바꾼다. `toEqual`은 `-0`과 `0`을 다르게 본다.)

- [ ] **Step 4: 통과 확인**

Run: `npx vitest run src/pet/assets/compose.test.ts`
Expected: PASS (13 tests)

- [ ] **Step 5: 커밋**

```bash
git add src/pet/assets/compose.ts src/pet/assets/compose.test.ts
git commit -m "feat: 부품 합치기 계산 — 상자 맞춤, 배경·피부 지우기, 반쯤 감긴 눈, 뼈대 숫자"
```

---

### Task 2: 합치기 도구와 드라코 조립표

**Files:**
- Create: `scripts/pet-compose.ts`
- Create: `scripts/pet-compose/draco-baby.json`
- Modify: `package.json` (scripts에 `"pet:compose": "node scripts/pet-compose.ts"`)

**Interfaces:**
- Consumes: Task 1의 `fitBox`, `applyKey`, `clearFraction`, `lidCut`, `unionBox`, `squareTo1024`, `rigNumbers`, `Box`, `Key`, `RigSpec`. `src/pet/assets/prep.ts`의 `opaqueBounds`.
- Produces: `pnpm pet:compose <조립표> <출력 폴더>` → 출력 폴더에 `<그림 이름>.webp` 19장, `rig.json`(`RigNum[]`), `compare.png`, `faces.png`.

조립표 한 줄(`Layer`)의 뜻:

| 키 | 뜻 |
|---|---|
| `src` | 저장소 기준 원본 경로 |
| `key` | 배경 지우기 `"chroma"`·`"lines"`·`"noskin"`(초안은 없음) |
| `region` | 원본(1024로 맞춘 뒤)에서 오려 낼 상자 |
| `whole` | 오려 낸 영역을 자르지 않고 `box`에 그대로(표정끼리 자리 유지) |
| `keepTop` | (자른 뒤) 위에서 이 비율만 |
| `clear` | 투명으로 지울 비율 사각형 |
| `flip` / `flipY` | 좌우 / 위아래 뒤집기 |
| `box`, `fit`, `sx` | 놓을 상자와 맞춤(`fitBox`) |

- [ ] **Step 1: 도구 쓰기**

`scripts/pet-compose.ts`:

```ts
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { applyKey, clearFraction, fitBox, lidCut, rigNumbers, squareTo1024, unionBox, type Box, type Key, type RigSpec } from "../src/pet/assets/compose.ts";
import { opaqueBounds } from "../src/pet/assets/prep.ts";

/**
 * 부품 합치기(설계 아기 드라코 실제 그림 2-3). 개발 컴퓨터에서 실행한다.
 * 사용법: pnpm pet:compose <조립표.json> <출력 폴더>
 * 조립표대로 원본(reference/, git 제외)을 기준 그림 1024 캔버스에 놓아 그림 이름별로 합치고,
 * 보이는 부분만 잘라 webp(화면 px × res)로 쓴다. 뼈대 숫자 rig.json과 비교 그림(compare.png, faces.png)도 쓴다.
 */
type Layer = {
  src: string; key?: Key; region?: Box; whole?: boolean; keepTop?: number; clear?: Box;
  flip?: boolean; flipY?: boolean; box: Box; fit?: "s" | "h"; sx?: number;
};
type Table = {
  canvas: number; k: number; res: number; ground: [number, number]; ref: string;
  images: Record<string, Layer[]>;
  lidCut: { name: string; from: string; boxes: Box[]; ratio: number; color: [number, number, number] };
  shared: string[][];
  rig: RigSpec[];
  compare: { body: string[]; faces: [string, string][] };
};

const [tablePath, out] = process.argv.slice(2);
if (!tablePath || !out) {
  console.error("사용법: pnpm pet:compose <조립표.json> <출력 폴더>");
  process.exit(1);
}
const t: Table = JSON.parse(await readFile(tablePath, "utf8"));
const C = t.canvas;

// 원본이 하나라도 없으면 아무것도 쓰지 않고 멈춘다(반쯤 만든 결과를 남기지 않게)
const missing = [...new Set(Object.values(t.images).flat().map((l) => l.src))].filter((p) => !existsSync(p));
if (missing.length) {
  console.error(`원본 그림이 없어요:\n${missing.join("\n")}`);
  process.exit(1);
}

/** 원본 읽기. 영역을 오려 낼 때는 1024 정사각형으로 맞춘다 */
async function loadSource(l: Layer) {
  let img = sharp(l.src).ensureAlpha();
  if (l.region) {
    const m = await sharp(l.src).metadata();
    const fit = squareTo1024(m.width!, m.height!);
    if (fit === "reject") throw new Error(`정사각형이 아니라 영역을 오려 낼 수 없어요: ${l.src} (${m.width}×${m.height})`);
    if (fit === "resize") img = sharp(await img.resize(C, C).png().toBuffer()).ensureAlpha();
    const [x0, y0, x1, y1] = l.region;
    img = sharp(await img.extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).png().toBuffer()).ensureAlpha();
  }
  return img.raw().toBuffer({ resolveWithObject: true });
}

async function layer(l: Layer) {
  const { data, info } = await loadSource(l);
  const px = new Uint8Array(data.buffer, data.byteOffset, data.length);
  if (l.key) applyKey(px, l.key);
  if (l.clear) clearFraction(px, info.width, info.height, l.clear);
  let img = sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } });
  let w = info.width;
  let h = info.height;
  if (!l.whole) {
    const b = opaqueBounds(px, w, h, 20);
    if (!b) throw new Error(`보이는 부분이 없어요: ${l.src}`);
    img = sharp(await img.extract({ left: b.x, top: b.y, width: b.w, height: b.h }).png().toBuffer());
    w = b.w;
    h = b.h;
  }
  if (l.keepTop) {
    h = Math.round(h * l.keepTop);
    img = sharp(await img.extract({ left: 0, top: 0, width: w, height: h }).png().toBuffer());
  }
  const at = fitBox(w, h, l.box, l.fit, l.sx);
  img = img.resize(at.w, at.h, { fit: "fill" });
  if (l.flip) img = sharp(await img.png().toBuffer()).flop();
  if (l.flipY) img = sharp(await img.png().toBuffer()).flip();
  return { input: await img.png().toBuffer(), left: at.left, top: at.top };
}

const blank = () => sharp({ create: { width: C, height: C, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
const bufs: Record<string, Buffer> = {};
for (const [name, layers] of Object.entries(t.images)) {
  const comps = [];
  for (const l of layers) comps.push(await layer(l));
  bufs[name] = await blank().composite(comps).png().toBuffer();
}
// 반쯤 감긴 눈: 뜬 눈에서 위쪽을 지우고 눈꺼풀 선을 긋는다
{
  const { data, info } = await sharp(bufs[t.lidCut.from]).raw().toBuffer({ resolveWithObject: true });
  const px = new Uint8Array(data.buffer, data.byteOffset, data.length);
  lidCut(px, info.width, t.lidCut.boxes, t.lidCut.ratio, t.lidCut.color);
  bufs[t.lidCut.name] = await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

// 보이는 상자(바꿔 끼우는 무리는 합친 상자 하나로)
const boxes: Record<string, Box> = {};
for (const [name, buf] of Object.entries(bufs)) {
  const { data } = await sharp(buf).raw().toBuffer({ resolveWithObject: true });
  const b = opaqueBounds(new Uint8Array(data.buffer, data.byteOffset, data.length), C, C, 8);
  if (!b) throw new Error(`합친 그림이 비었어요: ${name}`);
  boxes[name] = [b.x, b.y, b.x + b.w, b.y + b.h];
}
for (const group of t.shared) {
  const u = unionBox(group.map((n) => boxes[n]));
  for (const n of group) boxes[n] = u;
}

await mkdir(out, { recursive: true });
const sizes = new Map<string, string>();
for (const [name, b] of Object.entries(boxes)) {
  const w = b[2] - b[0];
  const h = b[3] - b[1];
  const size: [number, number] = [Math.round(w * t.k * t.res), Math.round(h * t.k * t.res)];
  sizes.set(name, size.join("×"));
  await sharp(bufs[name]).extract({ left: b[0], top: b[1], width: w, height: h }).resize(size[0], size[1]).webp({ quality: 90, alphaQuality: 100 }).toFile(join(out, `${name}.webp`));
}
// 바꿔 끼우는 무리는 크기가 같아야 한다(표정이 바뀔 때 눈·입이 움직여 보이지 않게)
for (const group of t.shared) {
  const s = new Set(group.map((n) => sizes.get(n)));
  if (s.size !== 1) throw new Error(`같은 무리인데 크기가 달라요: ${group.join(", ")}`);
}
await writeFile(join(out, "rig.json"), JSON.stringify(rigNumbers(t.rig, boxes, t.ground, t.k), null, 1) + "\n");

// 비교 그림: 기준 그림 옆에 합친 전체, 표정별 얼굴
const white = () => sharp({ create: { width: C, height: C, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } });
const full = await white().composite(t.compare.body.map((n) => ({ input: bufs[n] }))).png().toBuffer();
const ref = await sharp(t.ref).resize(C, C).png().toBuffer();
await sharp({ create: { width: C * 2, height: C, channels: 3, background: "#ffffff" } })
  .composite([{ input: ref, left: 0, top: 0 }, { input: full, left: C, top: 0 }]).png().toFile(join(out, "compare.png"));
const base = t.compare.body.filter((n) => !t.shared.flat().includes(n));
const tiles = [];
for (let i = 0; i < t.compare.faces.length; i++) {
  const face = await white().composite([...base, ...t.compare.faces[i]].map((n) => ({ input: bufs[n] }))).png().toBuffer();
  tiles.push({ input: await sharp(face).extract({ left: 180, top: 40, width: 664, height: 600 }).resize(332, 300).png().toBuffer(), left: i * 332, top: 0 });
}
await sharp({ create: { width: 332 * tiles.length, height: 300, channels: 3, background: "#ffffff" } }).composite(tiles).png().toFile(join(out, "faces.png"));
console.log(`그림 ${Object.keys(boxes).length}장, rig.json, compare.png, faces.png → ${out}`);
```

- [ ] **Step 2: 조립표 쓰기**

`scripts/pet-compose/draco-baby.json` (설계 2-2 표 그대로. 오른쪽 상자는 512 기준으로 미러한 값):

```json
{
  "canvas": 1024,
  "k": 0.0707182,
  "res": 4,
  "ground": [512, 960],
  "ref": "reference/draco/ref-front.png",
  "images": {
    "body": [{ "src": "reference/draco/parts-direct/raw/front-torso.png", "box": [330, 555, 694, 910], "fit": "s", "sx": 1.12 }],
    "head": [{ "src": "reference/draco/gemini/front-head-base.png", "key": "chroma", "keepTop": 0.835, "box": [215, 60, 797, 625], "fit": "s" }],
    "arm-l": [{ "src": "reference/draco/gemini/front-arm-right.png", "key": "chroma", "box": [266, 548, 404, 775], "fit": "s" }],
    "arm-r": [{ "src": "reference/draco/gemini/front-arm-left.png", "key": "chroma", "flip": true, "box": [620, 548, 758, 775], "fit": "s" }],
    "wing-l": [{ "src": "reference/draco/gemini/front-wing-right-folded.png", "key": "chroma", "flip": true, "box": [236, 520, 400, 655], "fit": "s" }],
    "wing-r": [{ "src": "reference/draco/gemini/front-wing-right-folded.png", "key": "chroma", "box": [624, 520, 788, 655], "fit": "s" }],
    "leg-l": [
      { "src": "reference/draco/parts-direct/raw/front-thigh-right.png", "box": [340, 780, 440, 880], "fit": "h" },
      { "src": "reference/draco/parts-direct/raw/front-shin-right.png", "box": [350, 840, 430, 920], "fit": "h" },
      { "src": "reference/draco/parts-direct/raw/front-foot-right.png", "box": [320, 870, 460, 960] }
    ],
    "leg-r": [
      { "src": "reference/draco/parts-direct/raw/front-thigh-left.png", "box": [584, 780, 684, 880], "fit": "h" },
      { "src": "reference/draco/parts-direct/raw/front-shin-left.png", "box": [594, 840, 674, 920], "fit": "h" },
      { "src": "reference/draco/parts-direct/raw/front-foot-left.png", "box": [564, 870, 704, 960] }
    ],
    "tail": [
      { "src": "reference/draco/parts-direct/raw/front-tail-base.png", "box": [620, 790, 760, 880] },
      { "src": "reference/draco/parts-direct/raw/front-tail-middle.png", "box": [700, 740, 800, 830] },
      { "src": "reference/draco/parts-direct/raw/front-tail-tip.png", "box": [740, 700, 830, 770] }
    ],
    "tail-tip": [{ "src": "reference/draco/parts-direct/raw/tail-heart.png", "box": [760, 660, 860, 760], "fit": "s" }],
    "eyes-open": [
      { "src": "reference/draco/parts-direct/raw/front-eye-white-right.png", "box": [316, 306, 444, 450], "fit": "s" },
      { "src": "reference/draco/parts-direct/raw/front-pupil-right.png", "box": [326, 314, 434, 442], "fit": "s" },
      { "src": "reference/draco/parts-direct/raw/front-eyebrow-right.png", "box": [340, 238, 425, 262], "fit": "s" },
      { "src": "reference/draco/parts-direct/raw/front-eye-white-left.png", "box": [580, 306, 708, 450], "fit": "s" },
      { "src": "reference/draco/parts-direct/raw/front-pupil-left.png", "box": [590, 314, 698, 442], "fit": "s" },
      { "src": "reference/draco/parts-direct/raw/front-eyebrow-left.png", "box": [599, 238, 684, 262], "fit": "s" }
    ],
    "eyes-happy": [{ "src": "reference/draco/gemini/face-happy.png", "key": "lines", "region": [300, 220, 730, 405], "whole": true, "box": [273, 207, 742, 409] }],
    "eyes-closed": [
      { "src": "reference/draco/gemini/face-happy.png", "key": "lines", "region": [300, 215, 730, 285], "whole": true, "box": [273, 202, 742, 278] },
      { "src": "reference/draco/gemini/face-happy.png", "key": "lines", "region": [300, 320, 730, 418], "whole": true, "flipY": true, "box": [273, 328, 742, 435] }
    ],
    "eyes-angry": [{ "src": "reference/draco/gemini/face-angry.png", "key": "noskin", "region": [273, 207, 742, 440], "whole": true, "clear": [0.42, 0.8, 0.58, 1], "box": [273, 207, 742, 440] }],
    "mouth-open": [{ "src": "reference/draco/parts-direct/raw/front-mouth-open.png", "box": [445, 440, 579, 530], "fit": "s" }],
    "mouth-smile": [{ "src": "reference/draco/gemini/face-happy.png", "key": "lines", "region": [400, 455, 630, 535], "whole": true, "box": [382, 463, 633, 550] }],
    "mouth-grit": [{ "src": "reference/draco/gemini/face-angry.png", "key": "noskin", "region": [382, 440, 633, 550], "whole": true, "box": [382, 440, 633, 550] }],
    "mouth-o": [{ "src": "reference/draco/parts-direct/raw/front-mouth-open.png", "box": [445, 440, 579, 530], "fit": "s", "sx": 0.6 }]
  },
  "lidCut": { "name": "eyes-tired", "from": "eyes-open", "boxes": [[312, 300, 448, 450], [576, 300, 712, 450]], "ratio": 0.47, "color": [150, 62, 28] },
  "shared": [
    ["eyes-open", "eyes-happy", "eyes-closed", "eyes-angry", "eyes-tired"],
    ["mouth-open", "mouth-smile", "mouth-grit", "mouth-o"]
  ],
  "rig": [
    { "id": "wing-l", "parent": "body", "pivot": [385, 638], "z": 0, "img": "wing-l" },
    { "id": "wing-r", "parent": "body", "pivot": [639, 638], "z": 0, "img": "wing-r" },
    { "id": "tail", "parent": "body", "pivot": [650, 845], "z": 1, "img": "tail" },
    { "id": "tail-tip", "parent": "tail", "pivot": [800, 745], "z": 1, "img": "tail-tip" },
    { "id": "leg-l", "parent": "body", "pivot": [395, 830], "z": 2, "img": "leg-l" },
    { "id": "leg-r", "parent": "body", "pivot": [629, 830], "z": 2, "img": "leg-r" },
    { "id": "body", "pivot": [512, 880], "z": 3, "img": "body" },
    { "id": "arm-l", "parent": "body", "pivot": [372, 585], "z": 5, "img": "arm-l" },
    { "id": "arm-r", "parent": "body", "pivot": [652, 585], "z": 5, "img": "arm-r" },
    { "id": "head", "parent": "body", "pivot": [512, 600], "z": 6, "img": "head" },
    { "id": "eyes", "parent": "head", "pivot": [512, 378], "z": 7, "img": "eyes-open" },
    { "id": "mouth", "parent": "head", "pivot": [512, 485], "z": 7, "img": "mouth-smile" }
  ],
  "compare": {
    "body": ["wing-l", "wing-r", "tail", "tail-tip", "leg-l", "leg-r", "body", "arm-l", "arm-r", "head", "eyes-open", "mouth-smile"],
    "faces": [["eyes-open", "mouth-smile"], ["eyes-happy", "mouth-smile"], ["eyes-angry", "mouth-grit"], ["eyes-tired", "mouth-open"], ["eyes-closed", "mouth-smile"]]
  }
}
```

(`lidCut.boxes`는 흰자 상자 `[316,306,444,450]`·`[580,306,708,450]`을 가로 4px, 위 6px 넓힌 값이다. 흰자 가장자리 반투명 칸까지 지우기 위해서.)

`package.json`의 `scripts`에서 `"pet:assets"` 다음 줄에 더한다:

```json
    "pet:compose": "node scripts/pet-compose.ts",
```

- [ ] **Step 3: 실행과 확인**

Run: `pnpm pet:compose scripts/pet-compose/draco-baby.json media/characters/draco`
Expected: `그림 19장, rig.json, compare.png, faces.png → media/characters/draco`

확인:
1. `media/characters/draco/compare.png`를 연다. 오른쪽 합친 드라코가 왼쪽 기준 그림과 같은 자세·비율이고, 팔이 턱 밑에서 나오며 날개가 어깨 뒤로 보인다.
2. `media/characters/draco/faces.png`를 연다. 다섯 얼굴(기본·웃음·화남·지침·감음)에서 눈과 입 자리가 같다.
3. 없는 파일 검사: `mv reference/draco/gemini/face-angry.png /tmp/x.png && pnpm pet:compose scripts/pet-compose/draco-baby.json /tmp/pc-test; mv /tmp/x.png reference/draco/gemini/face-angry.png`
   Expected: `원본 그림이 없어요:` 다음 줄에 `reference/draco/gemini/face-angry.png`, `/tmp/pc-test`는 만들어지지 않음.

- [ ] **Step 4: 커밋**

```bash
git add scripts/pet-compose.ts scripts/pet-compose/draco-baby.json package.json
git commit -m "feat: 부품 합치기 도구(pnpm pet:compose)와 아기 드라코 조립표"
```

---

### Task 3: 아기 드라코에 실제 그림 연결

**Files:**
- Modify: `src/pet/characters/draco/rig.ts` (`babyRig`의 `parts` 숫자)
- Modify: `src/pet/characters/draco/art.ts` (`baby` 그림 표)
- Modify: `playwright.config.ts` (테스트용 그림 폴더에 아기 그림도 채움)
- Delete: `scripts/zz-spike/`, `e2e/zz-view.spec.ts` (품질 확인 때 쓴 임시 파일, 커밋된 적 없음)

**Interfaces:**
- Consumes: Task 2가 쓴 `media/characters/draco/rig.json`, `<이름>.webp` 19장.
- Produces: `dracoArt.baby: Record<string, string>`(그림 이름 → `<이름>.webp`).

- [ ] **Step 1: 품질 확인 때 남은 임시 변경 되돌리기**

```bash
git checkout -- src/pet/characters/draco/art.ts src/pet/characters/draco/rig.ts
rm -rf scripts/zz-spike e2e/zz-view.spec.ts media/characters/draco/spike-rig.json
git status --short
```
Expected: 변경 없음(`reference/`는 git 제외라 안 보임).

- [ ] **Step 2: 뼈대 숫자 옮기기**

`media/characters/draco/rig.json`의 값을 `src/pet/characters/draco/rig.ts`의 `babyRig.parts`에 옮긴다. 확인 때 값은 아래와 같다(도구 출력이 다르면 **출력 값을 쓴다**):

```ts
/** 아기(정면). 날개는 등 뒤(몸통보다 뒤), 팔·머리는 앞. 꼬리 끝은 분홍 하트(불 없음).
 * 숫자는 pnpm pet:compose(scripts/pet-compose/draco-baby.json)가 낸 rig.json 값이다. 그림을 바꾸면 다시 돌려 옮긴다 */
export const babyRig: Rig = {
  id: "draco-baby",
  parts: [
    { id: "wing-l", parent: "body", at: [-9, -17.1], pivot: [10.5, 7.9], size: [11.6, 8.7], z: 0, img: "wing-l" },
    { id: "wing-r", parent: "body", at: [9, -17.1], pivot: [1.1, 7.9], size: [11.6, 8.7], z: 0, img: "wing-r" },
    { id: "tail", parent: "body", at: [9.8, -2.5], pivot: [2.1, 10.3], size: [14.9, 12.7], z: 1, img: "tail" },
    { id: "tail-tip", parent: "tail", at: [10.6, -7.1], pivot: [2.8, 5.3], size: [7.1, 5.7], z: 1, img: "tail-tip" },
    { id: "leg-l", parent: "body", at: [-8.3, -3.5], pivot: [5.3, 3.5], size: [9.9, 12.7], z: 2, img: "leg-l" },
    { id: "leg-r", parent: "body", at: [8.3, -3.5], pivot: [4.6, 3.5], size: [9.9, 12.7], z: 2, img: "leg-r" },
    { id: "body", at: [0, -5.7], pivot: [14.4, 21.5], size: [28.9, 22.2], z: 3, img: "body" },
    { id: "arm-l", parent: "body", at: [-9.9, -20.9], pivot: [7.5, 1.9], size: [9.8, 14.7], z: 5, img: "arm-l" },
    { id: "arm-r", parent: "body", at: [9.9, -20.9], pivot: [2.3, 1.6], size: [9.8, 13.9], z: 5, img: "arm-r" },
    { id: "head", parent: "body", at: [0, -19.8], pivot: [21, 37.5], size: [41.2, 38.5], z: 6, img: "head" },
    { id: "eyes", parent: "head", at: [0, -15.7], pivot: [15.5, 12.1], size: [31.8, 17.2], z: 7, img: "eyes-open" },
    { id: "mouth", parent: "head", at: [0, -8.1], pivot: [9.2, 3.2], size: [17.4, 7.8], z: 7, img: "mouth-smile" },
  ],
};
```

(기존 `babyRig` 위 주석 한 줄을 이 주석으로 바꾼다. 알 뼈대 `eggRig`는 그대로.)

- [ ] **Step 3: 그림 표 적기**

`src/pet/characters/draco/art.ts`의 `baby: {},`를 바꾼다:

```ts
export const dracoArt: Partial<Record<"baby" | "teen" | "adult", Record<string, string>>> = {
  // pnpm pet:compose scripts/pet-compose/draco-baby.json media/characters/draco 결과(설계 아기 드라코 실제 그림 2장)
  baby: Object.fromEntries(
    [
      "body", "head", "arm-l", "arm-r", "leg-l", "leg-r", "wing-l", "wing-r", "tail", "tail-tip",
      "eyes-open", "eyes-closed", "eyes-happy", "eyes-angry", "eyes-tired",
      "mouth-smile", "mouth-open", "mouth-o", "mouth-grit",
    ].map((n) => [n, `${n}.webp`]),
  ),
};
```

- [ ] **Step 4: 화면 테스트용 그림 폴더에 아기 그림도 채우기**

`playwright.config.ts`: import에 `dracoArt`를 더하고, 알 그림을 채우는 반복 다음에 아기 그림을 채운다.

```ts
import { dracoArt } from "./src/pet/characters/draco/art";
```

```ts
// 아기 드라코 그림도 같은 식으로 채운다(적은 파일이 없으면 드라코가 홈에 뜨지 않는다)
mkdirSync(join(E2E_MEDIA, "characters", "draco"), { recursive: true });
for (const file of new Set(Object.values(dracoArt.baby ?? {}))) {
  const path = join(E2E_MEDIA, "characters", "draco", file);
  if (!existsSync(path)) writeFileSync(path, TINY_WEBP);
}
```

(위 주석 "화면 테스트용 그림 폴더: 공통 알 그림을…"의 끝에 "아기 드라코 그림도"를 더한다.)

- [ ] **Step 5: 검사**

Run: `npm test && npx tsc --noEmit && npx eslint src/pet scripts playwright.config.ts`
Expected: 모두 통과(`draco.test.ts`의 그림 이름·부모 검사 포함).

Run: `npx playwright test e2e/pet.spec.ts e2e/pet-page.spec.ts e2e/pet-lab.spec.ts e2e/pet-meet.spec.ts e2e/month-switch.spec.ts`
Expected: 모두 통과.

- [ ] **Step 6: 커밋**

```bash
git add src/pet/characters/draco/rig.ts src/pet/characters/draco/art.ts playwright.config.ts
git commit -m "feat: 아기 드라코를 실제 그림으로 — 합친 그림 19장의 뼈대 숫자와 그림 표"
```

---

### Task 4: 눈으로 최종 확인과 설계 상태 갱신

**Files:**
- Modify: `docs/superpowers/specs/2026-10-16-draco-real-art-design.md` (상태 줄)

- [ ] **Step 1: 캡처**

개발 서버가 저장소 `media/`를 읽는 상태에서(`pnpm dev`, 3100) 다음을 캡처한다(임시 Playwright 파일은 scratchpad나 `e2e/zz-*.spec.ts`로 만들고 끝나면 지운다).
- `/dev/pet`에서 "아기" 선택 후: 쉬기, `baby-ok-ring`, `baby-caution-breath`, `baby-over-stomp`, `baby-bad-big`, `idle-blink`, `hatch-baby`
- 홈(`e2e/pet.spec.ts`의 `babyHome`과 같은 계정 준비): 부르기 직후, 둘러보기 중, 큰 결제에 브레스, 화내기

확인: 품질 확인 때 캡처(설계 2장 머리말)와 같은 모양. 부품 틈·떠 보이는 부품·표정 바뀔 때 눈 튐이 없다.

- [ ] **Step 2: 설계 상태 갱신과 커밋**

설계 문서 첫 줄 아래 `상태:`를 `상태: 구현 완료(2026-10-17) · 계획: docs/superpowers/plans/2026-10-17-draco-real-art.md ·`로 바꾼다.

```bash
git add docs/superpowers/specs/2026-10-16-draco-real-art-design.md
git commit -m "docs: 아기 드라코 실제 그림 설계 상태 갱신"
```
