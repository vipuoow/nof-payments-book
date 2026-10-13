import { inferYear, isValidKstDateTime, kstDate } from "./kst";
import { smsLines as lines } from "./lines";
import type { CardSmsParser, ParseResult } from "./types";

// 체크카드 결제는 계좌 출금 문자로 온다:
// [카카오뱅크] MM/DD HH:mm / {이름}님({계좌 끝 4자리}) 계좌 / {출금|입금} {금액}원 / ({가맹점})
// 입금(받은 돈)은 지출이 아니라 기록하지 않는다.
const HEADER = /^\[카카오뱅크\]\s+(\d{2})\/(\d{2})\s+(\d{2}):(\d{2})$/;
const ACCOUNT = /\(\d{4}\)\s*계좌$/;
const MOVE = /^(출금|입금)\s+([\d,]+)원$/;
const MERCHANT = /^\((.+)\)$/;

export const kakaobankParser: CardSmsParser = {
  id: "kakaobank",

  canParse(body) {
    return (lines(body)[0] ?? "").startsWith("[카카오뱅크]");
  },

  parse(body, receivedAt): ParseResult {
    const ls = lines(body);
    const header = HEADER.exec(ls[0] ?? "");
    const move = MOVE.exec(ls[2] ?? "");
    if (!header || !ACCOUNT.test(ls[1] ?? "") || !move) return { kind: "unknown" };
    if (move[1] === "입금") return { kind: "ignore", reason: "deposit" };
    const merchant = MERCHANT.exec(ls[3] ?? "");
    if (!merchant) return { kind: "unknown" };

    const [month, day, hour, minute] = header.slice(1).map(Number);
    const year = inferYear(month, receivedAt);
    if (!isValidKstDateTime(year, month, day, hour, minute)) return { kind: "unknown" };
    return {
      kind: "approval",
      amount: Number(move[2].replaceAll(",", "")),
      merchant: merchant[1].trim(),
      occurredAt: kstDate(year, month, day, hour, minute),
      issuer: "kakaobank",
    };
  },
};
