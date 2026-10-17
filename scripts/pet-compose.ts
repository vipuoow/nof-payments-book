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
