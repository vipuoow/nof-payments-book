"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { meetPetAction } from "@/app/pet/actions";
import { errorMessage } from "@/auth/messages";
import { CheckButton } from "@/components/ledger/check-button";
import { PetPreview } from "@/pet/preview";
import { petNickname } from "@/pet/rules";

/** 만나기(설계 드라코 2장): ① 캐릭터 소개 ② 애칭 짓기 ③ 확인. 정하면 홈으로 가서 알이 떨어진다 */
export function MeetFlow() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [already, setAlready] = useState(false);
  const nick = petNickname(name);
  if (already) return <AlreadyMet />;
  return (
    <section className="flex flex-1 flex-col">
      {/* 주 버튼 쪽에서 화면 위로 은은히 퍼지는 빛(공통 규칙) */}
      <div aria-hidden className="pet-meet-glow" />
      <div className="relative z-10 flex flex-1 flex-col">
        {step === 1 && (
          <>
            <h1 className="mt-2 px-1 text-2xl font-bold">우리 가계부 친구</h1>
            <div className="card mt-4 flex flex-col items-center gap-2 !py-6 text-center">
              <PetPreview characterId="draco" stage="baby" size={150} />
              <b className="text-lg">불 속성 아기 용</b>
              <p className="text-sm text-muted">아껴 쓰면 기뻐하며 불 묘기를 보여 주고, 많이 쓰면 걱정하거나 화를 내요. 처음에는 알로 만나요.</p>
            </div>
            <div className="mt-auto pt-6">
              <CheckButton key="s1" label="다음" run={() => setStep(2)} />
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h1 className="mt-2 px-1 text-2xl font-bold">이름을 지어 주세요</h1>
            <p className="mt-1 px-1 text-sm text-muted">두 사람이 함께 부를 이름이에요.</p>
            <label className="mt-5 flex flex-col gap-1.5 px-1 text-sm">
              애칭
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 드라코" autoComplete="off" autoFocus
                className="rounded-xl bg-surface px-4 py-3 text-base shadow-[var(--card-shadow)]" />
            </label>
            <p className={`mt-1.5 px-1 text-xs ${name && !nick.ok ? "text-danger" : "text-muted"}`}>
              {nick.ok ? `${[...nick.value].length}/10글자` : name ? errorMessage(nick.reason) : "1~10글자"}
            </p>
            <div className="mt-auto pt-6">
              <CheckButton key="s2" label="다음" disabled={!nick.ok} validate={() => nick.ok} run={() => setStep(3)} />
            </div>
          </>
        )}
        {step === 3 && nick.ok && (
          <>
            <h1 className="mt-2 px-1 text-2xl font-bold">‘{nick.value}’</h1>
            <p className="mt-3 px-1 text-[15px]">한 번 정하면 캐릭터와 이름을 바꿀 수 없어요. 이 이름으로 할까요?</p>
            {error && <p role="alert" className="mt-3 px-1 text-sm text-danger">{error}</p>}
            <div className="mt-auto grid grid-cols-[1fr_2fr] gap-2 pt-6">
              <button type="button" onClick={() => setStep(2)} className="rounded-2xl bg-surface py-3.5 text-[15px]">다시 짓기</button>
              <CheckButton key="s3" label="이 이름으로 정하기" keep run={async () => {
                const r = await meetPetAction(nick.value);
                if ("error" in r) {
                  setError(r.error);
                  return false;
                }
                if ("already" in r) setAlready(true);
                else router.push("/?met=1");
                return true;
              }} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/** 같이 쓰는 사람이 먼저 만났을 때 */
export function AlreadyMet({ nickname }: { nickname?: string }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-2xl font-bold">이미 만났어요</h1>
      <p className="text-sm text-muted">같이 쓰는 사람이 먼저 가계부 친구를 만났어요.</p>
      {nickname && <p className="text-lg">우리 가계부 친구 <b>{nickname}</b></p>}
      <Link href="/" className="mt-2 rounded-2xl bg-accent px-6 py-3 font-semibold text-white">홈으로</Link>
    </section>
  );
}
