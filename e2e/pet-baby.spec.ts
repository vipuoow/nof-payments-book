import { devices, expect, test, type Page } from "@playwright/test";
import { adminClient } from "../tests/helpers/db";
import { petGroup, petSettled, petStage, signIn } from "./support";

const db = adminClient();
const DAY = 86_400_000;
const seenOf = async (userId: string) => (await db.from("profiles").select("pet_seen_stage").eq("user_id", userId).single()).data?.pet_seen_stage;
const call = (page: Page) => page.getByRole("button", { name: "드라코 부르기" });
const skipHint = (page: Page) => page.addInitScript(() => { try { localStorage.setItem("pet-call-hint", "1"); } catch { /* 없음 */ } });

test("부화: 조건을 채운 뒤 처음 홈을 열면 두 사람이 각자 한 번씩 부화 장면을 본다", async ({ page, context, browser }) => {
  test.setTimeout(90_000);
  const g = await petGroup("e2e-pet-hatch", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
  await skipHint(page);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(petStage(page)).toHaveAttribute("data-pet-first", "hatch-egg", { timeout: 15_000 });
  await expect(page.getByTestId("pet-bubble")).toContainText("안녕! 나는 드라코", { timeout: 15_000 });
  await petSettled(page);
  await expect(call(page)).toBeVisible();
  await expect.poll(() => seenOf(g.owner.userId)).toBe("baby");
  expect((await db.from("group_pets").select("stage").eq("group_id", g.groupId).single()).data?.stage).toBe("baby");

  await page.reload();
  await expect(petStage(page)).toHaveAttribute("data-pet-first", "enter-top", { timeout: 15_000 });

  // 같은 가계부의 다른 사람도 처음 한 번은 부화를 보고, 그 뒤로는 다시 보지 않는다
  const other = await browser.newContext({ ...devices["iPhone 13"], baseURL: test.info().project.use.baseURL });
  try {
    await signIn(other, g.member.email);
    const spouse = await other.newPage();
    await skipHint(spouse);
    await spouse.goto("/");
    await expect(petStage(spouse)).toHaveAttribute("data-pet-first", "hatch-egg", { timeout: 15_000 });
    // 부화가 끝나야(마지막 hatched 신호) 본 것으로 기록된다
    await petSettled(spouse);
    await expect.poll(() => seenOf(g.member.userId)).toBe("baby");
    await spouse.reload();
    await expect(petStage(spouse)).toHaveAttribute("data-pet-first", "enter-top", { timeout: 15_000 });
  } finally {
    await other.close();
  }
});

test("아기 드라코: 내려와 반응하고 대기 자리(맨 위 가운데)로, 누르면 불려 나오고, 달을 넘겨도 대기 자리로 돌아온다", async ({ page, context }) => {
  test.setTimeout(90_000);
  const g = await petGroup("e2e-pet-baby", { stage: "baby", growth: 100 });
  await db.from("profiles").update({ pet_seen_stage: "baby" }).eq("user_id", g.owner.userId);
  await skipHint(page);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(petStage(page)).toHaveAttribute("data-pet-first", "enter-top", { timeout: 15_000 });
  await petSettled(page);

  const vw = page.viewportSize()!.width;
  const perched = async () => {
    const b = (await call(page).boundingBox())!;
    return Math.abs(b.x + b.width / 2 - vw / 2) < 6 && b.y < 60;
  };
  await expect.poll(perched).toBe(true);

  await call(page).click();
  await expect(petStage(page)).toHaveAttribute("data-pet-script", /arrive|baby-/);
  await petSettled(page);
  await expect.poll(perched).toBe(true);

  await page.getByRole("link", { name: "이전 달" }).click();
  await expect(petStage(page)).not.toHaveAttribute("data-pet-script", "idle");
  await petSettled(page);
  await expect.poll(perched).toBe(true);
});

test("처음 대기 자리에 앉으면 '눌러서 드라코 부르기' 안내가 한 번만 나온다", async ({ page, context }) => {
  test.setTimeout(90_000);
  const g = await petGroup("e2e-pet-hint", { stage: "baby", growth: 100 });
  await db.from("profiles").update({ pet_seen_stage: "baby" }).eq("user_id", g.owner.userId);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("pet-bubble")).toContainText("눌러서 드라코 부르기", { timeout: 20_000 });
  await page.reload();
  await petSettled(page);
  await page.waitForTimeout(1000);
  await expect(page.getByTestId("pet-bubble")).toHaveCount(0);
});

test.describe("동작 줄이기", () => {
  test.use({ reducedMotion: "reduce" });
  test("부화 장면 없이 바로 아기로 대기 자리에 있고, 본 것으로 기록한다. 누르면 말풍선만", async ({ page, context }) => {
    const g = await petGroup("e2e-pet-hatch-still", { met_at: new Date(Date.now() - 35 * DAY).toISOString(), growth: 100 });
    await signIn(context, g.owner.email);
    await page.goto("/");
    await expect(petStage(page)).toHaveAttribute("data-pet-motion", "still", { timeout: 15_000 });
    await expect(petStage(page)).toHaveAttribute("data-pet-first", "none");
    await expect(call(page)).toBeVisible();
    await expect.poll(() => seenOf(g.owner.userId)).toBe("baby");
    await call(page).click();
    await expect(page.getByTestId("pet-bubble")).toContainText("이번 달 넉넉해요!");
    await expect(petStage(page)).toHaveAttribute("data-pet-script", "idle");
  });
});
