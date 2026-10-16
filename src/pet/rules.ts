import type { PetStage } from "./data";

const EDGE_SPACE = /^[ \t\r\n 　]+|[ \t\r\n 　]+$/g;
const NICK_MAX = 10;
const DAY = 86_400_000;
const KST = 9 * 3_600_000;

/** 애칭: 앞뒤 공백(전각 포함)을 지운 1~10글자. DB의 pet_nickname과 같은 규칙(코드포인트로 센다) */
export function petNickname(raw: string): { ok: true; value: string } | { ok: false; reason: "pet_name_required" | "pet_name_too_long" } {
  const value = raw.replace(EDGE_SPACE, "");
  const n = [...value].length;
  if (n === 0) return { ok: false, reason: "pet_name_required" };
  if (n > NICK_MAX) return { ok: false, reason: "pet_name_too_long" };
  return { ok: true, value };
}

/** 캐릭터가 보이는 기분. 한도 카드 색 기준과 같고(50%·85%), 100% 넘음만 따로 나눈다 */
export type Mood = "none" | "ok" | "caution" | "bad" | "over";

export function moodOf(total: number, limit: number | null): Mood {
  if (!limit || limit <= 0) return "none";
  const r = total / limit;
  return r <= 0.5 ? "ok" : r < 0.85 ? "caution" : r <= 1 ? "bad" : "over";
}

/** 알의 금: 부화도 30·60·90%에서 한 단계씩 */
export function crackLevel(growth: number): 0 | 1 | 2 | 3 {
  return growth >= 90 ? 3 : growth >= 60 ? 2 : growth >= 30 ? 1 : 0;
}

/** 달력으로 1달 뒤(UTC). 말일은 그 달 마지막 날로(DB의 interval '1 month'와 같다) */
export function addOneMonth(d: Date): Date {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d.getUTCDate(), last));
  return t;
}

/** 부화할 수 있는 때까지 남은 날(올림). 지났으면 0 */
export function daysToHatch(metAt: string, now: Date): number {
  const left = addOneMonth(new Date(metAt)).getTime() - now.getTime();
  return left > 0 ? Math.ceil(left / DAY) : 0;
}

/** 알을 눌렀을 때 말풍선 */
export function eggBubble(pet: { growth: number; metAt: string }, now: Date): string {
  const d = daysToHatch(pet.metAt, now);
  return d > 0 ? `부화도 ${pet.growth}% · 부화까지 최소 ${d}일` : "부화도가 다 차면 태어나요";
}

/** 만난 날부터 며칠째(한국 날짜 기준, 만난 날이 1일째) */
export function daysMet(metAt: string, now: Date): number {
  const day = (t: number) => Math.floor((t + KST) / DAY);
  return day(now.getTime()) - day(new Date(metAt).getTime()) + 1;
}

/** 부화 장면을 틀어야 하나: 나는 알까지만 봤는데 가계부 캐릭터는 알을 지났다 */
export function needsHatch(pet: { stage: PetStage; seenStage: PetStage }): boolean {
  return pet.seenStage === "egg" && pet.stage !== "egg";
}

export const STAGE_LABEL: Record<PetStage, string> = { egg: "알", baby: "아기", teen: "청년", adult: "성체" };

/** 큰 결제(설계 고침 3장): 이번 달 한도의 이 비율 이상. 사용자가 나중에 바꿀 수 있게 여기 한곳에 둔다 */
export const BIG_TX_RATIO = 0.1;
/** 한도가 없을 때 큰 결제 기준(원) */
export const BIG_TX_FALLBACK = 100_000;
/** 둘러보며 멈추는 최대 건수 */
export const BIG_TX_MAX = 3;

export function bigTxThreshold(limit: number | null): number {
  return limit && limit > 0 ? limit * BIG_TX_RATIO : BIG_TX_FALLBACK;
}

/** 화면 순서의 금액 목록 → 멈출 줄 번호(기준 이상 중 금액이 큰 BIG_TX_MAX개, 화면 순서). 금액이 같으면 위쪽 줄 먼저 */
export function bigTxs(amounts: number[], limit: number | null): number[] {
  const min = bigTxThreshold(limit);
  return amounts
    .map((a, i) => ({ a, i }))
    .filter((x) => x.a >= min)
    .sort((p, q) => q.a - p.a || p.i - q.i)
    .slice(0, BIG_TX_MAX)
    .map((x) => x.i)
    .sort((p, q) => p - q);
}
