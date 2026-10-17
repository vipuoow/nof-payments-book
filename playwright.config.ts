import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { COMMON_FOLDER, commonEggArt } from "./src/pet/characters/common-art";
import { dracoArt } from "./src/pet/characters/draco/art";

// 로컬 Supabase 주소·키(.env.local)를 테스트 도우미와 개발 서버가 함께 쓴다
process.loadEnvFile(".env.local");

// 화면 테스트용 그림 폴더: 공통 알 그림을 1칸짜리 투명 webp로 채운다. 아기 드라코 그림도.
// 저장소의 media/(NAS 그림, 커밋하지 않음)가 없는 컴퓨터에서도 알이 "그림 없음"으로 사라지지 않게 한다.
const E2E_MEDIA = join(tmpdir(), "nof-e2e-media");
const TINY_WEBP = Buffer.from("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==", "base64");
// 설정 파일은 일꾼(worker)마다 다시 읽히므로, 없는 파일만 만든다(이미 있으면 수정 시각도 그대로)
mkdirSync(join(E2E_MEDIA, "characters", COMMON_FOLDER), { recursive: true });
for (const file of new Set(Object.values(commonEggArt))) {
  const path = join(E2E_MEDIA, "characters", COMMON_FOLDER, file);
  if (!existsSync(path)) writeFileSync(path, TINY_WEBP);
}
// 아기 드라코 그림도 같은 식으로 채운다(적은 파일이 없으면 드라코가 홈에 뜨지 않는다)
mkdirSync(join(E2E_MEDIA, "characters", "draco"), { recursive: true });
for (const file of new Set(Object.values(dracoArt.baby ?? {}))) {
  const path = join(E2E_MEDIA, "characters", "draco", file);
  if (!existsSync(path)) writeFileSync(path, TINY_WEBP);
}
// 테스트 코드(landing.spec 등)도 같은 폴더를 쓰도록 알린다
process.env.MEDIA_DIR = E2E_MEDIA;

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: { ...devices["iPhone 13"], baseURL: "http://127.0.0.1:3100" },
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:3100/login",
    // 이미 켜 둔 개발 서버(pnpm dev)가 있으면 그것을 그대로 쓰므로 아래 env(MEDIA_DIR 포함)가 적용되지 않는다.
    // 그때는 그 서버가 저장소의 media/를 읽는다: 영상 테스트(landing.spec)는 두 폴더에 모두 넣어 어느 쪽이든 맞고,
    // 알 그림은 저장소 media/characters/common/에 실제 그림이 있어야 한다(없으면 서버를 끄고 테스트가 직접 켜게 한다).
    reuseExistingServer: true,
    timeout: 120_000,
    // 화면 테스트에서 실제 jev를 부르지 않는다
    // 화면 테스트에서 실제 환율 API를 부르지 않는다
    // 공통 알 그림은 위에서 만든 테스트용 폴더에서 읽는다
    env: { TYPESAFE_API_KEY: "", FX_SCHEDULE: "off", MEDIA_DIR: E2E_MEDIA },
  },
});
