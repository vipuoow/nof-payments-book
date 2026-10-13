import { describe, expect, it } from "vitest";
import { APPROVAL as KB_APPROVAL } from "./__fixtures__/kb-card";
import {
  DEPOSIT, NOT_KAKAOBANK, UNKNOWN_KAKAOBANK, WITHDRAWAL, WITHDRAWAL_BIG,
} from "./__fixtures__/kakaobank";
import { kakaobankParser } from "./kakaobank";

const received = new Date("2026-10-12T08:43:00+09:00");

describe("kakaobankParser.canParse", () => {
  it("카카오뱅크 문자만 맡는다", () => {
    expect(kakaobankParser.canParse(WITHDRAWAL)).toBe(true);
    expect(kakaobankParser.canParse(DEPOSIT)).toBe(true);
    expect(kakaobankParser.canParse(UNKNOWN_KAKAOBANK)).toBe(true);
    expect(kakaobankParser.canParse(NOT_KAKAOBANK)).toBe(false);
    expect(kakaobankParser.canParse(KB_APPROVAL)).toBe(false);
  });
});

describe("kakaobankParser.parse", () => {
  it("체크카드 출금: 금액·가맹점(괄호 없이)·일시를 뽑는다", () => {
    expect(kakaobankParser.parse(WITHDRAWAL, received)).toEqual({
      kind: "approval",
      amount: 5200,
      merchant: "테스트약국",
      occurredAt: new Date("2026-10-12T08:42:00+09:00"),
      issuer: "kakaobank",
    });
  });

  it("쉼표가 여러 개인 금액과 공백 있는 가맹점", () => {
    expect(kakaobankParser.parse(WITHDRAWAL_BIG, received))
      .toMatchObject({ kind: "approval", amount: 1234500, merchant: "테스트전자 강남점" });
  });

  it("입금은 기록하지 않는다(ignore)", () => {
    expect(kakaobankParser.parse(DEPOSIT, received)).toEqual({ kind: "ignore", reason: "deposit" });
  });

  it("형식을 모르는 카카오뱅크 문자는 unknown", () => {
    expect(kakaobankParser.parse(UNKNOWN_KAKAOBANK, received)).toEqual({ kind: "unknown" });
  });

  it("[Web발신] 없음·CRLF·줄 끝 공백이어도 같은 결과", () => {
    const altered = WITHDRAWAL.replace("[Web발신]\n", "").replace(/\n/g, "  \r\n");
    expect(kakaobankParser.parse(altered, received)).toEqual(kakaobankParser.parse(WITHDRAWAL, received));
  });

  it("1월에 받은 12월 31일 문자는 전년도 거래", () => {
    const dec = WITHDRAWAL.replace("10/12 08:42", "12/31 23:50");
    expect(kakaobankParser.parse(dec, new Date("2027-01-01T00:05:00+09:00")))
      .toMatchObject({ occurredAt: new Date("2026-12-31T23:50:00+09:00") });
  });

  it("있을 수 없는 날짜·시각은 unknown", () => {
    expect(kakaobankParser.parse(WITHDRAWAL.replace("10/12 08:42", "02/30 10:00"), received)).toEqual({ kind: "unknown" });
    expect(kakaobankParser.parse(WITHDRAWAL.replace("10/12 08:42", "10/12 25:00"), received)).toEqual({ kind: "unknown" });
  });

  it("가맹점 줄이 없으면 unknown", () => {
    expect(kakaobankParser.parse(WITHDRAWAL.replace("\n(테스트약국)", ""), received)).toEqual({ kind: "unknown" });
  });
});
