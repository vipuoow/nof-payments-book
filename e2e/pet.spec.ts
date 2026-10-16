import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { eggBubble } from "@/pet/rules";
import { adminClient } from "../tests/helpers/db";
import { petGroup, petSettled as settled, petStage as stage, readyGroupFixture, signIn } from "./support";

const db = adminClient();
const egg = (page: Page) => page.getByRole("button", { name: "드라코 알" });
/** 로컬 media/에 공통 알 그림이 있으면 실제 그림으로 그린다(그림이 없는 컴퓨터에서는 이 확인을 건너뛴다) */
const hasEggArt = existsSync(join(process.cwd(), "media", "characters", "common", "egg-base.webp"));

/** 알이 한도 막대 오른쪽 끝 바로 위에 있다 */
async function expectEggOnBarEnd(page: Page) {
  await expect.poll(async () => {
    const bar = await page.getByTestId("budget-total").boundingBox();
    const e = await egg(page).boundingBox();
    if (!bar || !e) return "없음";
    const dx = Math.abs(e.x + e.width / 2 - (bar.x + bar.width - 18));
    const cy = e.y + e.height / 2;
    return dx < 12 && cy > bar.y - 40 && cy < bar.y + 4 ? "막대 끝" : `dx=${dx.toFixed(1)} cy=${cy.toFixed(1)} bar.y=${bar.y.toFixed(1)}`;
  }).toBe("막대 끝");
}

test("캐릭터가 없으면 홈에 그림판이 없다", async ({ page, context }) => {
  const g = await readyGroupFixture("e2e-pet-none");
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("family-total")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(stage(page)).toHaveCount(0);
  expect(await page.locator("main").getAttribute("data-pet")).toBeNull();
});

test("알은 한도 막대 끝에 놓이고, 스크롤해도 막대 끝에 붙어 있다", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-egg");
  const now = Date.now();
  await db.from("transactions").insert(Array.from({ length: 30 }, (_, i) => ({
    group_id: g.groupId, user_id: g.owner.userId, kind: "manual", amount: 1000, merchant: `가게 ${i}`,
    occurred_at: new Date(now - (i + 1) * 60_000).toISOString(),
  })));
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.locator("main")).toHaveAttribute("data-pet", "");
  await settled(page);
  await expect(stage(page)).toHaveAttribute("data-pet-first", "egg-ok");
  if (hasEggArt) await expect(stage(page).locator('image[href^="/media/characters/common/egg-base.webp?v="]')).toHaveCount(1);
  await expectEggOnBarEnd(page);
  // 휴대폰 WebKit은 마우스 휠을 못 쓴다: 실제 스크롤 이벤트가 나는 scrollBy로
  await page.evaluate(() => window.scrollBy(0, 160));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  await expectEggOnBarEnd(page);
});

test("알을 누르면 부화도와 남은 날을 말풍선으로 알려 준다", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-tap", { growth: 40 });
  const { data } = await db.from("group_pets").select("met_at").eq("group_id", g.groupId).single();
  await signIn(context, g.owner.email);
  await page.goto("/");
  await settled(page);
  await egg(page).click();
  await expect(page.getByTestId("pet-bubble")).toContainText(eggBubble({ growth: 40, metAt: data!.met_at }, new Date()));
  await expect(page.getByTestId("pet-bubble")).toContainText("드라코");
  // 오른쪽 끝의 알이어도 말풍선은 화면 안에, 좁게 접히지 않는다
  const b = (await page.getByTestId("pet-bubble").boundingBox())!;
  const vw = page.viewportSize()!.width;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(vw);
  expect(b.width).toBeGreaterThan(160);
});

test("그림판이 달 넘기기·거래 열기를 막지 않고, 거래 화면 동안 숨는다", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-through");
  await db.from("transactions").insert({
    group_id: g.groupId, user_id: g.owner.userId, kind: "manual", amount: 4500, merchant: "드라코 카페",
    occurred_at: new Date(Date.now() - 60_000).toISOString(),
  });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await settled(page);

  await page.getByText("드라코 카페").click();
  const detail = page.getByRole("dialog", { name: "거래 상세" });
  await expect(detail).toBeVisible();
  await expect(stage(page)).toBeHidden();
  await detail.getByRole("button", { name: "닫기", exact: true }).click();
  await expect(detail).toHaveCount(0);
  await expect(stage(page)).toBeVisible();
  await expectEggOnBarEnd(page);

  // 달을 연달아 넘겨도 알은 막대 끝으로 돌아온다
  const label = page.locator(".spend-card h1");
  const before = (await label.textContent())!;
  await page.getByRole("link", { name: "이전 달" }).click();
  await expect(label).not.toHaveText(before);
  await page.getByRole("link", { name: "다음 달" }).click();
  await expect(label).toHaveText(before);
  await settled(page);
  await expectEggOnBarEnd(page);
});

test("한도가 없으면 알은 카드 오른쪽에 놓이고 반응하지 않는다", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-nolimit");
  await db.from("budgets").insert({ group_id: g.groupId, category_id: null, month: "2001-01-01", amount: 0 });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("budget-total")).toHaveCount(0);
  await settled(page);
  await expect(stage(page)).toHaveAttribute("data-pet-first", "none");
  const card = (await page.locator(".spend-card").boundingBox())!;
  const e = (await egg(page).boundingBox())!;
  expect(e.x + e.width).toBeLessThanOrEqual(card.x + card.width + 4);
  expect(e.y).toBeGreaterThan(card.y + 40);
  await page.getByRole("link", { name: "이전 달" }).click();
  await expect(page.locator(".spend-card h1")).not.toHaveText("");
});

test.describe("동작 줄이기", () => {
  test.use({ reducedMotion: "reduce" });
  test("움직이지 않고 막대 끝에 가만히 있고, 누르면 말풍선만", async ({ page, context }) => {
    const g = await petGroup("e2e-pet-still");
    await signIn(context, g.owner.email);
    await page.goto("/");
    await expect(stage(page)).toHaveAttribute("data-pet-motion", "still", { timeout: 15_000 });
    await expect(stage(page)).toHaveAttribute("data-pet-first", "none");
    await expectEggOnBarEnd(page);
    await egg(page).click();
    await expect(page.getByTestId("pet-bubble")).toContainText("부화도 0%");
    await expect(stage(page)).toHaveAttribute("data-pet-script", "idle");
  });
});
