import { expect, test } from "@playwright/test";

test("동작 미리보기(개발 전용): 대본 버튼으로 재생하고, 성능 숫자와 그리기 멈춤을 보여 준다", async ({ page }) => {
  await page.goto("/dev/pet");
  const stage = page.locator(".pet-stage-room");
  await page.getByRole("button", { name: "egg-tap", exact: true }).first().click(); // 대본(앞)과 동작(뒤)에 같은 이름이 있다
  await expect(stage).toHaveAttribute("data-pet-script", "egg-tap");
  await expect(stage).toHaveAttribute("data-pet-script", "idle", { timeout: 10_000 });
  await expect(page.getByTestId("pet-lab-stats")).toContainText("멈춤");

  await page.getByRole("radio", { name: "아기" }).click();
  await page.getByRole("button", { name: "baby-caution-breath", exact: true }).click();
  await expect(stage).toHaveAttribute("data-pet-script", "baby-caution-breath");
  await expect(page.getByTestId("pet-lab-stats")).toContainText("초당");
  await page.getByRole("button", { name: "breath-fire", exact: true }).click();
  await expect(stage).toHaveAttribute("data-pet-script", "clip:breath-fire");
});
