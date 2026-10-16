import { notFound } from "next/navigation";
import { PetLab } from "@/components/pet/pet-lab";
import { petArt } from "@/pet/art-server";

/** 동작 미리보기(설계 드라코 8장): 개발 때만 열린다. 실제 앱에서는 404 */
export default async function PetLabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const art = await petArt("draco", ["egg", "baby"]);
  return <PetLab art={art === "missing" ? null : art} />;
}
