import { describe, expect, it } from "vitest";
import { APPROVAL as HYUNDAI_APPROVAL } from "./__fixtures__/hyundai-card";
import { WITHDRAWAL as KAKAOBANK_WITHDRAWAL } from "./__fixtures__/kakaobank";
import { APPROVAL, NOT_KB } from "./__fixtures__/kb-card";
import { parseSms } from "./index";

const received = new Date("2026-09-23T08:27:00+09:00");

describe("parseSms", () => {
  it("맞는 분석기의 id와 결과를 돌려준다", () => {
    const { parserId, result } = parseSms(APPROVAL, received);
    expect(parserId).toBe("kb-card");
    expect(result.kind).toBe("approval");
  });

  it("현대카드 문자는 현대카드 분석기가 맡는다", () => {
    const { parserId, result } = parseSms(HYUNDAI_APPROVAL, received);
    expect(parserId).toBe("hyundai-card");
    expect(result).toMatchObject({ kind: "approval", amount: 2600, issuer: "hyundai" });
  });

  it("카카오뱅크 출금 문자는 카카오뱅크 분석기가 맡는다", () => {
    const { parserId, result } = parseSms(KAKAOBANK_WITHDRAWAL, received);
    expect(parserId).toBe("kakaobank");
    expect(result).toMatchObject({ kind: "approval", amount: 5200, issuer: "kakaobank" });
  });

  it("맡을 분석기가 없으면 parserId null, unknown", () => {
    expect(parseSms(NOT_KB, received)).toEqual({ parserId: null, result: { kind: "unknown" } });
  });
});
