import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "@/components/icons";
import { MeetCard } from "@/components/pet/meet-card";
import { PetRoom } from "@/components/pet/pet-room";
import { loadMe } from "@/lib/session";
import { petArt } from "@/pet/art-server";
import { loadPet } from "@/pet/data";
import { daysMet, eggBubble, needsHatch, STAGE_LABEL } from "@/pet/rules";

/**
 * 상태 보러가기(설계 고침 2-2): 부화 전에는 알과 부화 상태, 조건을 채운 뒤 처음 열면 부화 장면, 부화 뒤에는 드라코가 쉬는 공간.
 * 보기 전용(애칭·캐릭터는 바꿀 수 없다). loadPet이 pet_for_home을 불러 이 화면을 처음 연 사람도 부화가 일어난다.
 */
export default async function PetPage() {
  const { supabase, me } = await loadMe();
  if (!me.groupId) redirect("/");
  const pet = await loadPet(supabase);
  // 부화 장면에는 알 그림과 아기 그림이 모두 필요하다
  const art = pet ? await petArt(pet.character, needsHatch(pet) ? ["egg", pet.stage] : [pet.stage]) : null;
  const now = new Date();
  return (
    <main className="mx-auto w-full max-w-[480px] px-4 pb-16">
      <header className="grid grid-cols-[44px_1fr_44px] items-center py-3">
        <Link href="/" aria-label="홈" className="nav-icon"><ChevronLeft /></Link>
        <h1 className="text-center font-semibold">상태 보러가기</h1>
      </header>
      {pet ? (
        <section className="card flex flex-col items-center gap-2 !py-6 text-center">
          {art !== "missing" && <PetRoom pet={pet} art={art} />}
          <b data-testid="pet-name" className="text-xl">{pet.nickname}</b>
          <p className="text-sm text-muted">{STAGE_LABEL[pet.stage]} · 만난 지 {daysMet(pet.metAt, now)}일째</p>
          {pet.stage === "egg" && (
            <div className="mt-3 w-full px-2 text-left">
              <div className="flex justify-between text-sm"><span>부화도</span><b className="tabular">{pet.growth}%</b></div>
              <div role="meter" aria-label="부화도" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pet.growth} className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line">
                <i className="block h-full rounded-full bg-accent" style={{ width: `${pet.growth}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted">{eggBubble(pet, now)}</p>
            </div>
          )}
        </section>
      ) : (
        <MeetCard />
      )}
    </main>
  );
}
