import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { fileNameOf, fitSize, hasTransparency, isGreenBackdrop, keyOutGreen, keyOutWhite, opaqueBounds, unionRect, type Rect } from "../src/pet/assets/prep.ts";

/**
 * 캐릭터 그림 정리(설계 드라코 6장). 개발 컴퓨터에서 실행한다.
 * 사용법: pnpm pet:assets <원본 폴더> <출력 폴더> [최대 크기=256] [--shared] [--own=<이름>,<이름>]
 * 원본 PNG(공통 캔버스) → 배경 지우기(이미 투명이면 넘어감, 초록 배경이면 초록, 아니면 가장자리와 이어진 흰색)
 * → 보이는 영역만 자르고 원래 위치(sourceRect) 기록 → 줄이기 → .webp
 * --shared: 모든 그림을 가장 작은 캔버스 크기로 맞춘 뒤, 모든 그림의 보이는 영역을 합친 사각형 하나로 똑같이 잘라
 *   크기·위치를 같게 한다(알·금 간 알·껍데기처럼 겹쳐 바꿔 끼우는 그림).
 * --own=egg-glow,egg-shell-bits: 같은 캔버스 크기로는 맞추되, 합친 사각형에 넣지 않고 제 영역만큼 따로 자른다
 *   (알보다 넓게 퍼지는 빛·조각 때문에 알 6장의 자르는 사각형이 바뀌지 않게). 원래 위치는 sourceRect에 남는다.
 * 출력 폴더에 rig-assets.json(크기·원래 위치)을 함께 쓴다. 뼈대 설정(rig.ts)의 크기와 붙는 자리를 이 값으로 정한다.
 */
const args = process.argv.slice(2);
const shared = args.includes("--shared");
const own = new Set(args.filter((a) => a.startsWith("--own=")).flatMap((a) => a.slice("--own=".length).split(",")).map((n) => fileNameOf(n)));
const [input, output, maxArg = "256"] = args.filter((a) => !a.startsWith("--"));
if (!input || !output) {
  console.error("사용법: pnpm pet:assets <원본 폴더> <출력 폴더> [최대 크기=256] [--shared] [--own=<이름>,<이름>]");
  process.exit(1);
}
const max = Number(maxArg);
await mkdir(output, { recursive: true });

type Pic = { name: string; px: Uint8Array; w: number; h: number; box: Rect | null };
type Entry = { source: string; canvas: [number, number]; sourceRect: Rect; size: [number, number] };

const names = (await readdir(input)).filter((n) => /\.(png|jpe?g|webp)$/i.test(n)).sort();
const metas = await Promise.all(names.map((n) => sharp(join(input, n)).metadata()));
const canvas = shared ? Math.min(...metas.map((m) => Math.min(m.width, m.height))) : 0;

const pics: Pic[] = [];
for (const name of names) {
  let img = sharp(join(input, name)).ensureAlpha();
  if (shared) img = img.resize(canvas, canvas, { fit: "fill" });
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const px = new Uint8Array(data.buffer, data.byteOffset, data.length);
  if (!hasTransparency(px)) {
    if (isGreenBackdrop(px, info.width, info.height)) keyOutGreen(px);
    else keyOutWhite(px, info.width, info.height);
  }
  pics.push({ name, px, w: info.width, h: info.height, box: opaqueBounds(px, info.width, info.height) });
}

const isOwn = (name: string) => own.has(fileNameOf(name));
const common = shared ? unionRect(pics.flatMap((p) => (p.box && !isOwn(p.name) ? [p.box] : []))) : null;
if (common) console.log(`같은 캔버스 ${canvas}×${canvas}, 함께 자르는 사각형 ${JSON.stringify(common)}`);

const report: Record<string, Entry> = {};
for (const { name, px, w, h, box: ownBox } of pics) {
  const box = (!isOwn(name) && common) || ownBox;
  if (!ownBox || !box) {
    console.warn(`${name}: 보이는 부분이 없어 건너뜀`);
    continue;
  }
  const size = fitSize(box.w, box.h, max);
  const file = fileNameOf(name);
  await sharp(Buffer.from(px), { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: box.x, top: box.y, width: box.w, height: box.h })
    .resize(size.w, size.h)
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(join(output, file));
  report[file] = { source: name, canvas: [w, h], sourceRect: box, size: [size.w, size.h] };
  console.log(`${name} → ${file} (${size.w}×${size.h})`);
}
await writeFile(join(output, "rig-assets.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(`${Object.keys(report).length}개 정리함 → ${output}`);
