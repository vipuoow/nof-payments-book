// 실제 카카오뱅크 체크카드 결제 문자 형식을 따르되 이름·계좌 끝자리·금액·가맹점은 가상 값이다.

export const WITHDRAWAL = `[Web발신]
[카카오뱅크] 10/12 08:42
홍*동님(1234) 계좌
출금 5,200원
(테스트약국)`;

export const WITHDRAWAL_BIG = `[Web발신]
[카카오뱅크] 10/11 19:05
홍*동님(1234) 계좌
출금 1,234,500원
(테스트전자 강남점)`;

export const DEPOSIT = `[Web발신]
[카카오뱅크] 10/12 09:00
홍*동님(1234) 계좌
입금 50,000원
(홍길동)`;

export const UNKNOWN_KAKAOBANK = `[Web발신]
[카카오뱅크] 인증번호 [123456]을 입력해 주세요.`;

export const NOT_KAKAOBANK = `[Web발신]
[테스트은행] 10/12 08:42
홍*동님(1234) 계좌
출금 5,200원
(테스트약국)`;
