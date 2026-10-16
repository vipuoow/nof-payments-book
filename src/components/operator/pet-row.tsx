"use client";

import { useActionState, useState } from "react";
import { renamePetAction, type OpState } from "@/app/operator/actions";
import type { OperatorPet } from "@/pet/data";
import { STAGE_LABEL } from "@/pet/rules";

/** 그룹의 캐릭터: 애칭·단계·부화도, 이름 고치기(설계 드라코 2장. 앱 사용자는 바꿀 수 없다) */
export function PetRow({ groupId, pet }: { groupId: string; pet: OperatorPet }) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState<OpState, FormData>(async (prev, formData) => {
    const r = await renamePetAction(groupId, prev, formData);
    if (!r?.error) setEditing(false);
    return r;
  }, null);
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-line/40 p-3 text-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span>캐릭터 <b>{pet.nickname}</b> <span className="text-xs text-muted">{STAGE_LABEL[pet.stage]} · 부화도 {pet.growth}%</span></span>
        {!editing && <button type="button" onClick={() => setEditing(true)} className="shrink-0 text-accent">캐릭터 이름 고치기</button>}
      </div>
      {editing && (
        <form action={formAction} className="flex flex-col gap-2">
          <label className="flex flex-col gap-1">
            새 이름
            <input name="nickname" defaultValue={pet.nickname} autoComplete="off" className="rounded-lg bg-surface px-3 py-2 text-base" />
          </label>
          {state?.error && <p role="alert" className="text-danger">{state.error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setEditing(false)} className="rounded-xl bg-surface py-2.5">취소</button>
            <button disabled={pending} className="rounded-xl bg-accent py-2.5 font-semibold text-white disabled:opacity-40">저장</button>
          </div>
        </form>
      )}
    </div>
  );
}
