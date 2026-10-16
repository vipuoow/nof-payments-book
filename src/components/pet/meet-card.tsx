import Link from "next/link";

/** 홈 맨 위(한도 카드 위): 가계부에 캐릭터가 아직 없을 때(설계 드라코 2장) */
export function MeetCard() {
  return (
    <Link href="/pet/meet" className="card mb-3 flex items-center gap-3 !py-3.5">
      <svg viewBox="0 0 34 42" className="h-10 w-8 shrink-0" aria-hidden>
        <path d="M17 0C32 0 34 23 34 29C34 38 27 42 17 42C7 42 0 38 0 29C0 23 2 0 17 0Z" fill="#fff3dc" stroke="#e9c89a" />
        <circle cx="10" cy="26" r="3" fill="#ffb574" />
        <circle cx="24" cy="19" r="2.4" fill="#ffb574" />
      </svg>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px]">우리 가계부 친구를 만나 보세요</b>
        <span className="text-xs text-muted">함께 아껴 쓰면 알이 자라서 태어나요</span>
      </span>
      <span aria-hidden className="text-muted">›</span>
    </Link>
  );
}
