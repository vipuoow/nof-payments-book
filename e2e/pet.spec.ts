import { expect, test, type Page } from "@playwright/test";
import { adminClient } from "../tests/helpers/db";
import { petGroup, petStage as stage, readyGroupFixture, signIn } from "./support";

const db = adminClient();
const call = (page: Page) => page.getByRole("button", { name: "드라코 부르기" });
const monthStart = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; };

/** 부화를 본 아기 드라코 + 이번 달 한도 100만 원 + 결제(amounts, 위에서부터 최근 순) */
async function babyHome(label: string, amounts: number[]) {
  const g = await petGroup(label, { stage: "baby", growth: 100, met_at: new Date(Date.now() - 40 * 86_400_000).toISOString() });
  await db.from("profiles").update({ pet_seen_stage: "baby" }).in("user_id", [g.owner.userId, g.member.userId]);
  await db.from("budgets").insert({ group_id: g.groupId, category_id: null, month: monthStart(), amount: 1_000_000 });
  const now = Date.now();
  if (amounts.length) {
    await db.from("transactions").insert(amounts.map((amount, i) => ({
      group_id: g.groupId, user_id: g.owner.userId, kind: "manual", amount, merchant: `가게 ${i}`,
      occurred_at: new Date(now - (i + 1) * 60_000).toISOString(),
    })));
  }
  return g;
}
const out = (page: Page) => stage(page).getAttribute("data-pet-out");
const homeIn = (page: Page) => expect(stage(page)).toHaveAttribute("data-pet-out", "no", { timeout: 30_000 });

test("캐릭터가 없거나 알이면 홈에 부르기 버튼도 그림판도 없다", async ({ page, context }) => {
  const none = await readyGroupFixture("e2e-pet-none");
  await signIn(context, none.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("family-total")).toBeVisible();
  await expect(call(page)).toHaveCount(0);
  await page.waitForTimeout(1200);
  await expect(stage(page)).toHaveCount(0);

  const egg = await petGroup("e2e-pet-egg-home");
  await context.clearCookies();
  await signIn(context, egg.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("family-total")).toBeVisible();
  await expect(call(page)).toHaveCount(0);
});

test("부화 조건을 채웠는데 아직 장면을 안 봤으면 메뉴와 '상태 보러가기'에 점, 부르기 버튼은 아직 없다", async ({ page, context }) => {
  const g = await petGroup("e2e-pet-dot", { stage: "baby", growth: 100, met_at: new Date(Date.now() - 40 * 86_400_000).toISOString() });
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(page.getByTestId("family-total")).toBeVisible();
  await expect(call(page)).toHaveCount(0);
  // <summary>는 Playwright에서 정해진 역할이 없어 접근 이름(aria-label)으로 찾는다
  await page.getByLabel("메뉴 (새 소식)", { exact: true }).click();
  const room = page.getByRole("link", { name: "상태 보러가기", exact: true });
  await expect(room).toBeVisible();
  await expect(room.locator(".notice-dot")).toHaveCount(1);
});

test("부르기: 나와서 반응하고, 먼저 맨 아래까지 내려간 뒤 올라오며 큰 결제에서 멈춰 불을 뿜고 화내고, 맨 위로 돌아와 버튼에 들어간다", async ({ page, context }) => {
  test.setTimeout(90_000);
  // 큰 결제(10만 원 이상) 2건을 목록 가운데쯤에 둔다
  const amounts = Array.from({ length: 24 }, (_, i) => (i === 6 ? 300_000 : i === 15 ? 150_000 : 3_000));
  const g = await babyHome("e2e-pet-call", amounts);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await expect(call(page)).toBeVisible();
  await homeIn(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes");
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-down", { timeout: 15_000 });
  // 먼저 결제 목록 위를 누비며 천천히 맨 아래까지 내려간다(좌우로 오가며)
  const xs = new Set<number>();
  await expect.poll(async () => {
    const x = await stage(page).evaluate((el) => Number((el as HTMLElement).dataset.petX ?? NaN));
    if (!Number.isNaN(x)) xs.add(Math.round(x / 40));
    return page.evaluate(() => Math.round(document.documentElement.scrollHeight - window.innerHeight - window.scrollY));
  }, { timeout: 25_000, intervals: [200] }).toBeLessThan(4);
  // 한가운데 일직선이 아니라 좌우로 넓게 오갔다(40px 칸 3개 이상)
  expect(xs.size).toBeGreaterThanOrEqual(3);
  // 올라오면서 아래쪽 큰 결제부터
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-big-1", { timeout: 15_000 });
  await expect(page.locator("[data-pet-tx][data-pet-scorching]")).toHaveCount(1, { timeout: 10_000 });
  await expect(page.locator("[data-pet-tx][data-pet-scorching]")).toContainText("150,000");
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-big-0", { timeout: 15_000 });
  await expect(page.locator("[data-pet-tx][data-pet-scorching]")).toContainText("300,000", { timeout: 10_000 });
  // 끝으로 맨 위로 올라가(짧은 단계라 이름은 확인하지 않는다) 버튼에 들어간다
  await homeIn(page);
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(4);
  await expect(page.locator("[data-pet-scorching]")).toHaveCount(0);
});

test("둘러보는 중 화면을 직접 만지면 자동 스크롤이 멈추고 드라코는 버튼으로 돌아간다(화면은 그 자리)", async ({ page, context }) => {
  test.setTimeout(60_000);
  const g = await babyHome("e2e-pet-touch", Array.from({ length: 30 }, () => 2_000));
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-script", "browse-down", { timeout: 15_000 });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  await page.evaluate(() => window.dispatchEvent(new Event("touchstart")));
  const y = await page.evaluate(() => window.scrollY);
  await expect(stage(page)).toHaveAttribute("data-pet-script", "go-home", { timeout: 3_000 });
  await homeIn(page);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(40);
});

test("결제가 하나도 없으면 둘러보지 않고 반응만 한 뒤 버튼으로", async ({ page, context }) => {
  const g = await babyHome("e2e-pet-empty", []);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes");
  await expect(stage(page)).toHaveAttribute("data-pet-script", "go-home", { timeout: 15_000 });
  await homeIn(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

const pullOf = (page: Page) => page.locator('[data-pet-anchor="limit-card"]').evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--pet-pull") || "0"));
/** 달 링크를 누르고, 자리표시가 처음 보인 순간의 드라코 대본·카드 끌기 값·누른 뒤 지난 ms를 잰다 */
async function clickAndWatch(page: Page, name: string) {
  await page.evaluate(() => {
    const w = window as unknown as { __flip?: unknown; __clickAt?: number };
    w.__flip = null;
    const seen = () => {
      if (w.__flip || !document.querySelector('[data-testid="month-skeleton"]')) return false;
      const card = document.querySelector('[data-pet-anchor="limit-card"]')!;
      w.__flip = {
        script: document.querySelector(".pet-stage")?.getAttribute("data-pet-script") ?? null,
        pull: Number(getComputedStyle(card).getPropertyValue("--pet-pull") || "0"),
        ms: performance.now() - (w.__clickAt ?? 0),
      };
      return true;
    };
    const mo = new MutationObserver(() => { if (seen()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", () => { w.__clickAt = performance.now(); }, { capture: true, once: true });
  });
  await page.getByRole("link", { name, exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __flip?: unknown }).__flip), { timeout: 5_000 }).toBeTruthy();
  return page.evaluate(() => (window as unknown as { __flip: { script: string | null; pull: number; ms: number } }).__flip);
}

test("달 넘기기: 링크를 누르면 드라코가 먼저 카드를 잡아 끌어낸 뒤 달이 바뀌고, 새 카드가 들어와 제자리", async ({ page, context }) => {
  test.setTimeout(60_000);
  const g = await babyHome("e2e-pet-month", [5_000]);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  const flip = await clickAndWatch(page, "이전 달");
  // 자리표시가 보이기 전에 드라코가 이미 왼쪽 가장자리를 잡고 카드를 오른쪽으로 끌어내는 중
  expect(flip.script).toBe("month-grab-left");
  expect(flip.pull).toBeGreaterThan(0);
  expect(flip.ms).toBeLessThan(1500);
  // 새 달이 오면 카드는 제자리로 돌아오고 드라코는 버튼으로
  await expect(page.getByTestId("month-skeleton")).toHaveCount(0, { timeout: 10_000 });
  await homeIn(page);
  expect(await pullOf(page)).toBe(0);
});

test("달 넘기기: 연달아 넘겨도 매번 드라코가 넘기고, 끝에는 버튼에 들어가 있고 카드는 제자리", async ({ page, context }) => {
  test.setTimeout(60_000);
  const g = await babyHome("e2e-pet-month-many", [5_000]);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  for (const name of ["이전 달", "이전 달", "다음 달"]) {
    const flip = await clickAndWatch(page, name);
    expect(flip.script).toBe(name === "이전 달" ? "month-grab-left" : "month-grab-right");
    expect(Math.abs(flip.pull)).toBeGreaterThan(0);
    await expect(page.getByTestId("month-skeleton")).toHaveCount(0, { timeout: 10_000 });
  }
  await homeIn(page);
  expect(await pullOf(page)).toBe(0);
});

test("그림판 코드가 불러지기 전에 눌러도 부르기가 버려지지 않는다", async ({ page, context }) => {
  const g = await babyHome("e2e-pet-early", [5_000]);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await call(page).click(); // 홈이 뜨자마자
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes", { timeout: 10_000 });
});

test("그림판이 결제 줄·달 링크 누르기를 막지 않고, 거래 화면 동안 숨는다", async ({ page, context }) => {
  const g = await babyHome("e2e-pet-through", [4_500]);
  await signIn(context, g.owner.email);
  await page.goto("/");
  await homeIn(page);
  await call(page).click();
  await expect(stage(page)).toHaveAttribute("data-pet-out", "yes");
  await page.getByTestId("tx-row").first().click({ trial: true }); // 다른 요소가 가로채면 실패
  await page.getByTestId("tx-row").first().click();
  await expect(page.getByRole("dialog", { name: "거래 상세" })).toBeVisible();
  await expect(stage(page)).toBeHidden();
});

test.describe("동작 줄이기", () => {
  test.use({ reducedMotion: "reduce" });
  test("부르기는 말풍선만(큰 결제 수), 스크롤하지 않는다", async ({ page, context }) => {
    const g = await babyHome("e2e-pet-still", [300_000, 2_000, 150_000]);
    await signIn(context, g.owner.email);
    await page.goto("/");
    await expect(stage(page)).toHaveAttribute("data-pet-motion", "still", { timeout: 15_000 });
    await call(page).click();
    await expect(page.getByTestId("pet-bubble")).toContainText("이번 달 큰 결제 2건이 있어요");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await out(page)).toBe("no");
  });
  test("달 링크를 누르면 드라코를 기다리지 않고 바로 자리표시(드라코는 나오지 않음)", async ({ page, context }) => {
    const g = await babyHome("e2e-pet-still-month", [5_000]);
    await signIn(context, g.owner.email);
    await page.goto("/");
    await expect(stage(page)).toHaveAttribute("data-pet-motion", "still", { timeout: 15_000 });
    const flip = await clickAndWatch(page, "이전 달");
    expect(flip.ms).toBeLessThan(300);
    expect(flip.pull).toBe(0);
    expect(await out(page)).toBe("no");
  });
});
