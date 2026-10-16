import { devices, expect, test, type Page } from "@playwright/test";
import { adminClient } from "../tests/helpers/db";
import { petGroup, readyGroupFixture, signIn } from "./support";

const db = adminClient();
const DAY = 86_400_000;
const room = (page: Page) => page.locator(".pet-stage-room");
const seenOf = async (userId: string) => (await db.from("profiles").select("pet_seen_stage").eq("user_id", userId).single()).data?.pet_seen_stage;

test("상태 보러가기: 메뉴에서 열면 알과 부화 상태를 보여 준다(홈에는 알이 없다)", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-room-egg", { growth: 40 });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.locator(".pet-stage")).toHaveCount(0);
  await page.getByLabel("메뉴", { exact: true }).click();
  await page.getByRole("link", { name: "상태 보러가기" }).click();
  await expect(page).toHaveURL(/\/pet$/);
  await expect(page.getByRole("heading", { name: "상태 보러가기" })).toBeVisible();
  await expect(page.getByTestId("pet-name")).toHaveText("드라코");
  await expect(page.getByRole("meter", { name: "부화도" })).toHaveAttribute("aria-valuenow", "40");
  await expect(page.getByText(/알 · 만난 지 \d+일째/)).toBeVisible();
  await expect(page.getByText(/부화까지 최소 \d+일/)).toBeVisible();
  await expect(room(page)).toHaveAttribute("data-pet-stage", "egg", { timeout: 15_000 });
  await page.getByRole("button", { name: "드라코 알" }).click();
  await expect(page.getByTestId("pet-bubble")).toContainText("부화도 40%");
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("부화: 조건을 채우면 메뉴에 점이 뜨고, 상태 보러가기에서 두 사람이 각자 한 번 부화 장면을 본 뒤 홈에 부르기 버튼이 생긴다", async ({ page, context, browser }) => {
  test.setTimeout(120_000);
  const g = await petGroup("e2e-pet-hatch", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "드라코 부르기" })).toHaveCount(0);
  await expect(page.getByLabel("메뉴 (새 소식)", { exact: true })).toBeVisible();

  await page.goto("/pet");
  await expect(room(page)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
  await expect(page.getByTestId("pet-bubble")).toContainText("안녕! 나는 드라코", { timeout: 20_000 });
  await expect.poll(() => seenOf(g.owner.userId), { timeout: 20_000 }).toBe("baby");
  await page.reload();
  await expect(room(page)).toHaveAttribute("data-pet-stage", "baby", { timeout: 15_000 });
  await page.waitForTimeout(800);
  await expect(room(page)).not.toHaveAttribute("data-pet-script", "hatch-egg");
  await page.goto("/");
  await expect(page.getByRole("button", { name: "드라코 부르기" })).toBeVisible();

  const other = await browser.newContext({ ...devices["iPhone 13"], baseURL: test.info().project.use.baseURL });
  try {
    await signIn(other, g.member.email);
    const p2 = await other.newPage();
    await p2.goto("/pet");
    await expect(room(p2)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
    await expect.poll(() => seenOf(g.member.userId), { timeout: 30_000 }).toBe("baby");
  } finally {
    await other.close();
  }
});

test("부화 장면을 보다가 나가면 기록이 남지 않아 다음에 다시 본다", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-hatch-leave", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
  await signIn(context, g.owner.email);
  await page.goto("/pet");
  await expect(room(page)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
  await page.goto("/");
  expect(await seenOf(g.owner.userId)).toBe("egg");
  await page.goto("/pet");
  await expect(room(page)).toHaveAttribute("data-pet-script", "hatch-egg", { timeout: 15_000 });
});

test("캐릭터가 없으면 상태 보러가기에서 만나기로 안내한다", async ({ page, context }) => {
  const g = await readyGroupFixture("e2e-pet-room-none");
  await signIn(context, g.owner.email);
  await page.goto("/pet");
  await expect(page.getByRole("link", { name: "우리 가계부 친구를 만나 보세요" })).toBeVisible();
});

test.describe("동작 줄이기", () => {
  test.use({ reducedMotion: "reduce" });
  test("부화 장면 없이 바로 아기로, 본 것으로 기록", async ({ page, context }) => {
    const g = await petGroup("e2e-pet-room-still", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
    await signIn(context, g.owner.email);
    await page.goto("/pet");
    // 부화 장면을 건너뛰었는지: 그림판이 뜬 직후부터 hatch-egg 대본이 한 번도 나오면 안 된다
    await expect(room(page)).toBeAttached({ timeout: 15_000 });
    await expect(room(page)).not.toHaveAttribute("data-pet-script", "hatch-egg");
    await expect(room(page)).toHaveAttribute("data-pet-stage", "baby", { timeout: 15_000 });
    await expect(room(page)).not.toHaveAttribute("data-pet-script", "hatch-egg");
    await expect.poll(() => seenOf(g.owner.userId)).toBe("baby");
  });
});
