import { describe, expect, it } from "vitest";
import { adminClient, createGroupFixture, createLoneUser, makeOperator } from "../helpers/db";
import { loadPet, markPetSeen, meetPet, operatorPets, operatorRenamePet, operatorSetPetGrowth } from "@/pet/data";

const db = adminClient();
const row = async (groupId: string) => (await db.from("group_pets").select("*").eq("group_id", groupId).maybeSingle()).data;
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

describe("가계부 친구 만나기", () => {
  it("먼저 정한 사람의 결정으로 정해지고, 늦은 쪽은 false", async () => {
    const g = await createGroupFixture("pet-meet");
    expect(await meetPet(g.owner.client, "draco", "  드라코  ")).toEqual({ ok: true, value: true });
    expect(await meetPet(g.member.client, "draco", "용용")).toEqual({ ok: true, value: false });
    expect(await row(g.groupId)).toMatchObject({ character: "draco", nickname: "드라코", stage: "egg", growth: 0 });
    expect(await loadPet(g.member.client)).toMatchObject({ character: "draco", nickname: "드라코", stage: "egg", growth: 0, seenStage: "egg" });
  });

  it("동시에 정해도 하나만 성공한다", async () => {
    const g = await createGroupFixture("pet-race");
    const [a, b] = await Promise.all([meetPet(g.owner.client, "draco", "하나"), meetPet(g.member.client, "draco", "둘")]);
    const wins = [a, b].filter((r) => r.ok && r.value);
    expect(wins).toHaveLength(1);
    expect((await row(g.groupId))!.nickname).toBe(a.ok && a.value ? "하나" : "둘");
  });

  it("애칭: 앞뒤 공백(전각 포함)을 지운 1~10글자, 정해진 캐릭터만", async () => {
    const g = await createGroupFixture("pet-name");
    expect(await meetPet(g.owner.client, "draco", " 　 ")).toEqual({ ok: false, reason: "pet_name_required" });
    expect(await meetPet(g.owner.client, "draco", "가나다라마바사아자차카")).toEqual({ ok: false, reason: "pet_name_too_long" });
    expect(await meetPet(g.owner.client, "pikachu", "피카")).toEqual({ ok: false, reason: "pet_unknown" });
    expect(await meetPet(g.owner.client, "draco", "　🐉드라코🔥　")).toEqual({ ok: true, value: true });
    expect((await row(g.groupId))!.nickname).toBe("🐉드라코🔥");
  });

  it("가계부가 없으면 만날 수 없고 캐릭터도 없다", async () => {
    const lone = await createLoneUser("pet-lone");
    expect(await meetPet(lone.client, "draco", "드라코")).toEqual({ ok: false, reason: "not_in_group" });
    expect(await loadPet(lone.client)).toBeNull();
  });

  it("만나기 전에는 null", async () => {
    const g = await createGroupFixture("pet-none");
    expect(await loadPet(g.owner.client)).toBeNull();
  });

  it("사용자는 표를 직접 고칠 수 없고, 다른 가계부 줄은 못 읽는다", async () => {
    const g = await createGroupFixture("pet-rls");
    const other = await createGroupFixture("pet-rls-other");
    await meetPet(g.owner.client, "draco", "드라코");
    await g.owner.client.from("group_pets").update({ nickname: "바꿈", growth: 100 }).eq("group_id", g.groupId);
    await g.owner.client.from("group_pets").delete().eq("group_id", g.groupId);
    expect(await row(g.groupId)).toMatchObject({ nickname: "드라코", growth: 0 });
    expect((await other.owner.client.from("group_pets").insert({ group_id: other.groupId, character: "draco", nickname: "몰래" })).error).not.toBeNull();
    expect((await other.owner.client.from("group_pets").select("*").eq("group_id", g.groupId)).data ?? []).toEqual([]);
    expect(await loadPet(other.owner.client)).toBeNull();
  });
});

describe("자라기(홈을 열 때 서버가 판단)", () => {
  it("만난 지 1달 + 부화도 100%면 아기가 되고, 여러 번 불러도 결과가 같다", async () => {
    const g = await createGroupFixture("pet-grow");
    await meetPet(g.owner.client, "draco", "드라코");
    await db.from("group_pets").update({ met_at: daysAgo(32), growth: 100 }).eq("group_id", g.groupId);
    expect((await loadPet(g.owner.client))!.stage).toBe("baby");
    const changed = (await row(g.groupId))!.stage_changed_at;
    expect((await loadPet(g.member.client))!.stage).toBe("baby");
    expect((await row(g.groupId))!.stage_changed_at).toBe(changed);
  });

  it("부화도가 모자라거나 1달이 안 됐으면 알", async () => {
    const a = await createGroupFixture("pet-grow-a");
    await meetPet(a.owner.client, "draco", "하나");
    await db.from("group_pets").update({ met_at: daysAgo(40), growth: 99 }).eq("group_id", a.groupId);
    expect((await loadPet(a.owner.client))!.stage).toBe("egg");
    const b = await createGroupFixture("pet-grow-b");
    await meetPet(b.owner.client, "draco", "둘");
    await db.from("group_pets").update({ met_at: daysAgo(20), growth: 100 }).eq("group_id", b.groupId);
    expect((await loadPet(b.owner.client))!.stage).toBe("egg");
  });
});

describe("본 장면 기록(사람마다)", () => {
  it("처음은 egg, 본인만 정해진 값으로 고친다", async () => {
    const g = await createGroupFixture("pet-seen");
    await meetPet(g.owner.client, "draco", "드라코");
    expect(await markPetSeen(g.owner.client, g.owner.userId, "baby")).toBe(true);
    expect((await loadPet(g.owner.client))!.seenStage).toBe("baby");
    expect((await loadPet(g.member.client))!.seenStage).toBe("egg");
    expect(await markPetSeen(g.owner.client, g.member.userId, "baby")).toBe(false);
    expect((await g.owner.client.from("profiles").update({ pet_seen_stage: "dragon" }).eq("user_id", g.owner.userId)).error).not.toBeNull();
  });
});

describe("운영자: 이름·부화도 고치기", () => {
  it("운영자만, 같은 애칭 규칙으로", async () => {
    const g = await createGroupFixture("pet-op");
    await meetPet(g.owner.client, "draco", "드라코");
    expect(await operatorRenamePet(g.owner.client, g.groupId, "용용")).toEqual({ ok: false, reason: "not_allowed" });
    expect(await operatorSetPetGrowth(g.owner.client, g.groupId, 100)).toEqual({ ok: false, reason: "not_allowed" });
    await expect(operatorPets(g.owner.client)).rejects.toThrow();

    const op = await createLoneUser("pet-op-op");
    await makeOperator(op.userId);
    expect(await operatorRenamePet(op.client, g.groupId, " 용용 ")).toEqual({ ok: true, value: null });
    expect(await operatorRenamePet(op.client, g.groupId, "")).toEqual({ ok: false, reason: "pet_name_required" });
    expect(await operatorSetPetGrowth(op.client, g.groupId, 40)).toEqual({ ok: true, value: null });
    expect(await operatorSetPetGrowth(op.client, g.groupId, 101)).toEqual({ ok: false, reason: "pet_growth_range" });
    expect(await row(g.groupId)).toMatchObject({ nickname: "용용", growth: 40 });

    const empty = await createGroupFixture("pet-op-empty");
    expect(await operatorRenamePet(op.client, empty.groupId, "용용")).toEqual({ ok: false, reason: "not_found" });
    expect((await operatorPets(op.client)).find((p) => p.groupId === g.groupId))
      .toMatchObject({ character: "draco", nickname: "용용", stage: "egg", growth: 40 });
  });
});
