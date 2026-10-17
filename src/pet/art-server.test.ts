import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { petArt } from "./art-server";

const EGG_FILES = ["egg-base", "egg-crack-1", "egg-crack-2", "egg-crack-3", "egg-shell-top", "egg-shell-bottom", "egg-glow"];

describe("petArt", () => {
  let dir: string;
  const before = process.env.MEDIA_DIR;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "media-"));
    process.env.MEDIA_DIR = dir;
  });
  afterEach(() => {
    if (before === undefined) delete process.env.MEDIA_DIR;
    else process.env.MEDIA_DIR = before;
  });

  it("알 그림은 모든 캐릭터가 함께 쓰는 common 폴더에서 읽는다", async () => {
    mkdirSync(join(dir, "characters", "common"), { recursive: true });
    for (const f of EGG_FILES) writeFileSync(join(dir, "characters", "common", `${f}.webp`), "x");
    const art = await petArt("draco", ["egg"]);
    expect(art).not.toBe("missing");
    expect(art).not.toBeNull();
    const urls = art as Record<string, string>;
    expect(Object.keys(urls).sort()).toEqual([...EGG_FILES].sort());
    expect(urls["egg-crack-2"]).toMatch(/^\/media\/characters\/common\/egg-crack-2\.webp\?v=\d+$/);
    // 조각(egg-shell-bits)은 그림 이름 목록에 없어 적지 않는다(있어도 확인하지 않는다)
    expect(urls["egg-shell-bits"]).toBeUndefined();
  });

  it("적은 알 그림이 하나라도 없으면 missing(캐릭터를 띄우지 않는다)", async () => {
    mkdirSync(join(dir, "characters", "common"), { recursive: true });
    for (const f of EGG_FILES.slice(1)) writeFileSync(join(dir, "characters", "common", `${f}.webp`), "x");
    expect(await petArt("draco", ["egg"])).toBe("missing");
  });

  it("그림을 적지 않은 단계는 임시 그림(null)", async () => {
    expect(await petArt("draco", ["teen"])).toBeNull();
  });

  it("아기 드라코 그림이 하나라도 없으면 missing", async () => {
    expect(await petArt("draco", ["baby"])).toBe("missing");
  });
});
