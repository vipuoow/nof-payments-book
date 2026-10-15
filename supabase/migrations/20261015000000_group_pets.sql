-- 가계부 친구(설계 2026-10-15 드라코 1-1): 가계부마다 캐릭터 한 마리.
-- 캐릭터와 애칭은 한 번 정하면 바꿀 수 없다. 만나기는 meet_pet 함수로만, 이름·부화도는 운영자 함수로만 바뀐다.
create table public.group_pets (
  group_id uuid primary key references public.groups(id) on delete cascade,
  character text not null constraint group_pets_character_check check (character in ('draco')),
  nickname text not null constraint group_pets_nickname_check
    check (nickname = btrim(nickname, E' \t\r\n 　') and char_length(nickname) between 1 and 10),
  met_at timestamptz not null default now(),
  stage text not null default 'egg' constraint group_pets_stage_check check (stage in ('egg', 'baby', 'teen', 'adult')),
  growth int not null default 0 constraint group_pets_growth_check check (growth between 0 and 100),
  stage_changed_at timestamptz not null default now()
);
alter table public.group_pets enable row level security;
create policy group_pets_read on public.group_pets
  for select to authenticated using (group_id = public.my_group_id());
revoke all on public.group_pets from anon, authenticated;
grant select on public.group_pets to authenticated;

-- 사람마다 마지막으로 본 단계(부화 장면을 각자 한 번씩). 본인만 고친다(행은 profiles_update_self 정책이 막는다)
alter table public.profiles add column pet_seen_stage text not null default 'egg'
  constraint profiles_pet_seen_stage_check check (pet_seen_stage in ('egg', 'baby', 'teen', 'adult'));
grant update (pet_seen_stage) on public.profiles to authenticated;

-- 애칭 확인: 앞뒤 공백(전각 포함)을 지운 1~10글자. 화면의 petNickname과 같은 규칙.
create function public.pet_nickname(p text) returns text
language plpgsql immutable set search_path = public
as $$
declare
  v text := btrim(coalesce(p, ''), E' \t\r\n 　');
begin
  if char_length(v) = 0 then raise exception 'pet_name_required'; end if;
  if char_length(v) > 10 then raise exception 'pet_name_too_long'; end if;
  return v;
end
$$;

-- 만나기: 이 가계부에 캐릭터가 없을 때만 넣는다. 동시에 두 번 오면 하나만 들어간다.
-- true = 내가 정함, false = 이미 정해져 있었음
create function public.meet_pet(p_character text, p_nickname text) returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  v_group uuid;
  v_name text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  v_group := public.my_group_id();
  if v_group is null then raise exception 'not_in_group'; end if;
  if p_character is null or p_character not in ('draco') then raise exception 'pet_unknown'; end if;
  v_name := public.pet_nickname(p_nickname);
  insert into public.group_pets (group_id, character, nickname) values (v_group, p_character, v_name)
  on conflict (group_id) do nothing;
  return found;
end
$$;

-- 홈을 열 때: 자랄 조건(알 + 만난 지 1달 + 부화도 100)이 되면 아기로 올리고, 내 본 장면 기록과 함께 돌려준다.
-- 여러 번 불려도 결과가 같다. 캐릭터가 없으면 null.
create function public.pet_for_home() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_group uuid := public.my_group_id();
begin
  if v_group is null then return null; end if;
  update public.group_pets set stage = 'baby', stage_changed_at = now()
  where group_id = v_group and stage = 'egg' and growth >= 100 and met_at + interval '1 month' <= now();
  return (
    select jsonb_build_object(
      'character', p.character, 'nickname', p.nickname, 'met_at', p.met_at, 'stage', p.stage, 'growth', p.growth,
      'seen_stage', (select pet_seen_stage from public.profiles where user_id = auth.uid()))
    from public.group_pets p where p.group_id = v_group
  );
end
$$;

-- 운영자: 캐릭터 목록(그룹 카드에 붙인다)
create function public.operator_pets() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.require_operator();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'group_id', p.group_id, 'character', p.character, 'nickname', p.nickname,
      'stage', p.stage, 'growth', p.growth, 'met_at', p.met_at))
    from public.group_pets p), '[]'::jsonb);
end
$$;

-- 운영자: 잘못 지은 이름 고치기(같은 애칭 규칙)
create function public.operator_rename_pet(p_group uuid, p_nickname text) returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_name text;
begin
  perform public.require_operator();
  v_name := public.pet_nickname(p_nickname);
  update public.group_pets set nickname = v_name where group_id = p_group;
  if not found then raise exception 'not_found'; end if;
end
$$;

-- 운영자: 부화도 정하기(1-1에서는 개발·검사용. 미션은 2에서 서버가 올린다)
create function public.operator_set_pet_growth(p_group uuid, p_growth int) returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.require_operator();
  if p_growth is null or p_growth < 0 or p_growth > 100 then raise exception 'pet_growth_range'; end if;
  update public.group_pets set growth = p_growth where group_id = p_group;
  if not found then raise exception 'not_found'; end if;
end
$$;

revoke execute on function public.pet_nickname(text) from public, anon, authenticated;
revoke execute on function public.meet_pet(text, text) from public, anon;
grant execute on function public.meet_pet(text, text) to authenticated;
revoke execute on function public.pet_for_home() from public, anon;
grant execute on function public.pet_for_home() to authenticated;
revoke execute on function public.operator_pets() from public, anon;
grant execute on function public.operator_pets() to authenticated;
revoke execute on function public.operator_rename_pet(uuid, text) from public, anon;
grant execute on function public.operator_rename_pet(uuid, text) to authenticated;
revoke execute on function public.operator_set_pet_growth(uuid, int) from public, anon;
grant execute on function public.operator_set_pet_growth(uuid, int) to authenticated;
