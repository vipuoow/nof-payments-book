import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "@/components/icons";
import { MeetCard } from "@/components/pet/meet-card";
import { loadMe } from "@/lib/session";
import { petArt } from "@/pet/art-server";
import { loadPet } from "@/pet/data";
import { PetPreview } from "@/pet/preview";
import { daysMet, eggBubble, STAGE_LABEL } from "@/pet/rules";

/** 우리 캐릭터(보기 전용, 설계 드라코 2장): 움직이는 미리보기, 애칭, 단계, 부화도, 만난 날부터 며칠째. 꾸미기가 들어갈 자리 */
export default async function PetPage() {
  const { supabase, me } = await loadMe();
  if (!me.groupId) redirect("/");
  const pet = await loadPet(supabase);
  const art = pet ? await petArt(pet.character, [pet.stage]) : null;
  const now = new Date();
  return (
    <main className="mx-auto w-full max-w-[480px] px-4 pb-16">
      <header className="grid grid-cols-[44px_1fr_44px] items-center py-3">
        <Link href="/" aria-label="홈" className="nav-icon"><ChevronLeft /></Link>
        <h1 className="text-center font-semibold">우리 캐릭터</h1>
      </header>
      {pet ? (
        <section className="card flex flex-col items-center gap-2 !py-6 text-center">
          {art !== "missing" && <PetPreview characterId={pet.character} stage={pet.stage} growth={pet.growth} art={art} size={160} />}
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
