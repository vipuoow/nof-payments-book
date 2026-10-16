import { describe, expect, it } from "vitest";
import { addOneMonth, bigTxs, bigTxThreshold, crackLevel, daysMet, daysToHatch, eggBubble, moodOf, needsHatch, petNickname } from "./rules";

describe("petNickname", () => {
  it("앞뒤 공백(전각·줄바꿈 포함)을 지운 1~10글자", () => {
    expect(petNickname("  드라코 ")).toEqual({ ok: true, value: "드라코" });
    expect(petNickname("　드라 코\n")).toEqual({ ok: true, value: "드라 코" });
    expect(petNickname(" 　\t ")).toEqual({ ok: false, reason: "pet_name_required" });
    expect(petNickname("가나다라마바사아자차")).toEqual({ ok: true, value: "가나다라마바사아자차" });
    expect(petNickname("가나다라마바사아자차카")).toEqual({ ok: false, reason: "pet_name_too_long" });
  });
  it("이모지는 DB(char_length)처럼 코드포인트 하나를 한 글자로 센다", () => {
    expect(petNickname("🐉".repeat(10))).toEqual({ ok: true, value: "🐉".repeat(10) });
    expect(petNickname("🐉".repeat(11)).ok).toBe(false);
  });
});

describe("moodOf", () => {
  it("50% 이하 ok · 85% 미만 caution · 100%까지 bad · 넘으면 over · 한도 없으면 none", () => {
    expect(moodOf(50, 100)).toBe("ok");
    expect(moodOf(50.1, 100)).toBe("caution");
    expect(moodOf(84.9, 100)).toBe("caution");
    expect(moodOf(85, 100)).toBe("bad");
    expect(moodOf(100, 100)).toBe("bad");
    expect(moodOf(100.1, 100)).toBe("over");
    expect(moodOf(10, null)).toBe("none");
    expect(moodOf(10, 0)).toBe("none");
    expect(moodOf(-500, 100)).toBe("ok");
  });
});

describe("crackLevel", () => {
  it("30·60·90%에서 한 단계씩", () => {
    expect([0, 29, 30, 59, 60, 89, 90, 100].map(crackLevel)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
});

describe("부화까지", () => {
  it("1달은 달력으로, 말일은 그 달 마지막 날로", () => {
    expect(addOneMonth(new Date("2026-01-31T03:00:00Z")).toISOString()).toBe("2026-02-28T03:00:00.000Z");
    expect(addOneMonth(new Date("2028-01-31T03:00:00Z")).toISOString()).toBe("2028-02-29T03:00:00.000Z");
    expect(addOneMonth(new Date("2026-12-15T00:00:00Z")).toISOString()).toBe("2027-01-15T00:00:00.000Z");
  });
  it("남은 날은 올림, 지났으면 0", () => {
    const met = "2026-10-01T00:00:00Z";
    expect(daysToHatch(met, new Date("2026-10-20T12:00:00Z"))).toBe(12);
    expect(daysToHatch(met, new Date("2026-10-31T23:59:00Z"))).toBe(1);
    expect(daysToHatch(met, new Date("2026-11-01T00:00:00Z"))).toBe(0);
  });
  it("알 말풍선: 1달 전에는 남은 날, 지나면 부화도 안내", () => {
    const now = new Date("2026-10-20T12:00:00Z");
    expect(eggBubble({ growth: 40, metAt: "2026-10-01T00:00:00Z" }, now)).toBe("부화도 40% · 부화까지 최소 12일");
    expect(eggBubble({ growth: 40, metAt: "2026-09-01T00:00:00Z" }, now)).toBe("부화도가 다 차면 태어나요");
  });
  it("만난 날부터 며칠째(한국 날짜)", () => {
    expect(daysMet("2026-10-01T00:00:00Z", new Date("2026-10-01T10:00:00Z"))).toBe(1);
    expect(daysMet("2026-10-01T00:00:00Z", new Date("2026-10-03T00:00:01Z"))).toBe(3);
    // 10/01 23:00 KST에 만나고 10/02 01:00 KST에 보면 이틀째
    expect(daysMet("2026-10-01T14:00:00Z", new Date("2026-10-01T16:00:00Z"))).toBe(2);
  });
  it("부화 장면은 내가 알만 봤고 가계부가 알을 지났을 때만", () => {
    expect(needsHatch({ stage: "baby", seenStage: "egg" })).toBe(true);
    expect(needsHatch({ stage: "baby", seenStage: "baby" })).toBe(false);
    expect(needsHatch({ stage: "egg", seenStage: "egg" })).toBe(false);
  });
});

describe("큰 결제", () => {
  it("기준: 한도의 10%(같으면 포함), 한도가 없거나 0이면 10만 원", () => {
    expect(bigTxThreshold(1_000_000)).toBe(100_000);
    expect(bigTxThreshold(null)).toBe(100_000);
    expect(bigTxThreshold(0)).toBe(100_000);
    expect(bigTxThreshold(3_000_000)).toBe(300_000);
  });
  it("기준 이상인 줄 중 금액이 큰 3개를 화면 순서로", () => {
    const amounts = [50_000, 120_000, 300_000, 99_999, 100_000, 500_000, 150_000];
    expect(bigTxs(amounts, 1_000_000)).toEqual([2, 5, 6]);
  });
  it("금액이 같으면 위쪽 줄이 먼저 뽑힌다, 없으면 빈 목록", () => {
    expect(bigTxs([200_000, 200_000, 200_000, 200_000], 1_000_000)).toEqual([0, 1, 2]);
    expect(bigTxs([1_000, 2_000], null)).toEqual([]);
    expect(bigTxs([], 1_000_000)).toEqual([]);
  });
});
