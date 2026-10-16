import { devices, expect, test } from "@playwright/test";
import { meetPet } from "@/pet/data";
import { adminClient } from "../tests/helpers/db";
import { petSettled, petStage, readyGroupFixture, signIn } from "./support";

const db = adminClient();
const meetLink = /우리 가계부 친구를 만나 보세요/;
const nicknameOf = async (groupId: string) => (await db.from("group_pets").select("nickname").eq("group_id", groupId).single()).data?.nickname;

test("만나기: 소개 → 애칭(앞뒤 공백 지움) → 확인 → 알이 홈에 떨어진다. 같이 쓰는 사람은 '이미 만났어요'", async ({ page, context, browser }) => {
  const g = await readyGroupFixture("e2e-pet-meet");
  await signIn(context, g.owner.email);
  await page.goto("/");
  await page.getByRole("link", { name: meetLink }).click();

  await expect(page.getByRole("heading", { name: "우리 가계부 친구" })).toBeVisible();
  await page.getByRole("button", { name: "다음" }).click();

  const input = page.getByLabel("애칭");
  await input.fill("가나다라마바사아자차카");
  await expect(page.getByText("애칭은 10글자까지 쓸 수 있어요.")).toBeVisible();
  await expect(page.getByRole("button", { name: "다음" })).toBeDisabled();
  await input.fill("  드라코  ");
  await expect(page.getByText("3/10글자")).toBeVisible();
  await page.getByRole("button", { name: "다음" }).click();

  await expect(page.getByText("한 번 정하면 캐릭터와 이름을 바꿀 수 없어요. 이 이름으로 할까요?")).toBeVisible();
  await page.getByRole("button", { name: "이 이름으로 정하기" }).click();

  await expect(petStage(page)).toHaveAttribute("data-pet-first", "egg-drop", { timeout: 15_000 });
  await expect(page).toHaveURL("http://127.0.0.1:3100/");
  await petSettled(page);
  await expect(page.getByRole("button", { name: "드라코 알" })).toBeVisible();
  await expect(page.getByRole("link", { name: meetLink })).toHaveCount(0);
  expect(await nicknameOf(g.groupId)).toBe("드라코");

  const other = await browser.newContext({ ...devices["iPhone 13"] });
  await signIn(other, g.member.email);
  const spouse = await other.newPage();
  await spouse.goto("http://127.0.0.1:3100/pet/meet");
  await expect(spouse.getByRole("heading", { name: "이미 만났어요" })).toBeVisible();
  await expect(spouse.getByText("드라코")).toBeVisible();
  await spouse.goto("http://127.0.0.1:3100/");
  await expect(spouse.getByRole("link", { name: meetLink })).toHaveCount(0);
  await other.close();
});

test("늦게 정한 사람은 '이미 만났어요'를 보고, 먼저 정한 이름이 남는다", async ({ page, context }) => {
  const g = await readyGroupFixture("e2e-pet-late");
  await signIn(context, g.member.email);
  await page.goto("/pet/meet");
  await page.getByRole("button", { name: "다음" }).click();
  await page.getByLabel("애칭").fill("늦은이름");
  await page.getByRole("button", { name: "다음" }).click();
  expect(await meetPet(g.owner.client, "draco", "먼저")).toEqual({ ok: true, value: true });
  await page.getByRole("button", { name: "이 이름으로 정하기" }).click();
  await expect(page.getByRole("heading", { name: "이미 만났어요" })).toBeVisible();
  expect(await nicknameOf(g.groupId)).toBe("먼저");
});
