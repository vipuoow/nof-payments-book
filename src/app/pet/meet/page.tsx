import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "@/components/icons";
import { AlreadyMet, MeetFlow } from "@/components/pet/meet-flow";
import { loadMe } from "@/lib/session";
import { loadPet } from "@/pet/data";

export default async function MeetPage() {
  const { supabase, me } = await loadMe();
  if (!me.groupId) redirect("/");
  const pet = await loadPet(supabase);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center py-3">
        <Link href="/" aria-label="홈" className="nav-icon"><ChevronLeft /></Link>
      </header>
      {pet ? <AlreadyMet nickname={pet.nickname} /> : <MeetFlow />}
    </main>
  );
}
