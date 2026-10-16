import { expect, test } from "@playwright/test";
import { petGroup, readyGroupFixture, signIn } from "./support";

test("우리 캐릭터: 메뉴에서 열면 애칭·단계·부화도·만난 날을 보여 준다(보기 전용)", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-page", { growth: 40 });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await page.getByLabel("메뉴", { exact: true }).click();
  await page.getByRole("link", { name: "우리 캐릭터" }).click();
  await expect(page.getByRole("heading", { name: "우리 캐릭터" })).toBeVisible();
  await expect(page.getByTestId("pet-name")).toHaveText("드라코");
  await expect(page.getByText("알 · 만난 지 1일째")).toBeVisible();
  await expect(page.getByRole("meter", { name: "부화도" })).toHaveAttribute("aria-valuenow", "40");
  await expect(page.getByText(/부화까지 최소 \d+일/)).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("캐릭터가 없으면 우리 캐릭터 화면에서 만나기로 안내한다", async ({ page, context }) => {
  const g = await readyGroupFixture("e2e-pet-page-none");
  await signIn(context, g.owner.email);
  await page.goto("/pet");
  await page.getByRole("link", { name: /우리 가계부 친구를 만나 보세요/ }).click();
  await expect(page).toHaveURL(/\/pet\/meet$/);
});
