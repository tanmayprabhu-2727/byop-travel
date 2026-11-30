-- BYOP Travel / Tinder For Travel — Supabase schema
-- Safe to run more than once.

-- ------------------------------------------------------------------
-- 1. Per-user app data (profile, trips, budget, places, chat, drafts)
--    One row per user per storage key. Only the owner can see or change it.
-- ------------------------------------------------------------------
create table if not exists public.user_state (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  key        text        not null check (key ~ '^tfl_[a-z_]{1,40}$'),
  value      jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_state enable row level security;

drop policy if exists "own rows: read"   on public.user_state;
drop policy if exists "own rows: insert" on public.user_state;
drop policy if exists "own rows: update" on public.user_state;
drop policy if exists "own rows: delete" on public.user_state;
create policy "own rows: read"   on public.user_state for select to authenticated using (user_id = auth.uid());
create policy "own rows: insert" on public.user_state for insert to authenticated with check (user_id = auth.uid());
create policy "own rows: update" on public.user_state for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows: delete" on public.user_state for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.user_state to authenticated;

-- ------------------------------------------------------------------
-- 2. Group trips (shared by link; friends can join without an account)
-- ------------------------------------------------------------------
create table if not exists public.groups (
  code                  text        primary key check (code ~ '^[A-Z0-9]{6}$'),
  owner_id              uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  trip_snapshot         jsonb       not null,
  leader_name           text        not null default 'Trip leader' check (char_length(leader_name) <= 60),
  status                text        not null default 'swiping' check (status in ('swiping','decided')),
  selected_itinerary_id text        check (char_length(selected_itinerary_id) <= 20),
  created_at            timestamptz not null default now()
);

create table if not exists public.members (
  id         uuid        primary key,
  group_code text        not null references public.groups(code) on delete cascade,
  name       text        not null check (char_length(name) between 1 and 60),
  is_leader  boolean     not null default false,
  finished   boolean     not null default false,
  created_at timestamptz not null default now()
);
create index if not exists members_group_code_idx on public.members(group_code);

create table if not exists public.swipes (
  member_id    uuid        not null references public.members(id) on delete cascade,
  group_code   text        not null references public.groups(code) on delete cascade,
  itinerary_id text        not null check (char_length(itinerary_id) <= 20),
  vote         text        not null check (vote in ('L','R')),
  created_at   timestamptz not null default now(),
  unique (member_id, itinerary_id)
);
create index if not exists swipes_group_code_idx on public.swipes(group_code);

alter table public.groups  enable row level security;
alter table public.members enable row level security;
alter table public.swipes  enable row level security;

-- groups: anyone with the code can read; only signed-in leaders create; only the owner updates
drop policy if exists "groups: read"   on public.groups;
drop policy if exists "groups: create" on public.groups;
drop policy if exists "groups: update" on public.groups;
create policy "groups: read"   on public.groups for select to anon, authenticated using (true);
create policy "groups: create" on public.groups for insert to authenticated with check (owner_id = auth.uid());
create policy "groups: update" on public.groups for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- members + swipes: open to people holding the link (no account needed to join)
drop policy if exists "members: read"   on public.members;
drop policy if exists "members: join"   on public.members;
drop policy if exists "members: update" on public.members;
create policy "members: read"   on public.members for select to anon, authenticated using (true);
create policy "members: join"   on public.members for insert to anon, authenticated with check (true);
create policy "members: update" on public.members for update to anon, authenticated using (true) with check (true);

drop policy if exists "swipes: read"   on public.swipes;
drop policy if exists "swipes: insert" on public.swipes;
drop policy if exists "swipes: update" on public.swipes;
create policy "swipes: read"   on public.swipes for select to anon, authenticated using (true);
create policy "swipes: insert" on public.swipes for insert to anon, authenticated with check (true);
create policy "swipes: update" on public.swipes for update to anon, authenticated using (true) with check (true);

grant select on public.groups to anon, authenticated;
grant insert, update on public.groups to authenticated;
grant select, insert, update on public.members, public.swipes to anon, authenticated;

-- live updates on the group results screen
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.groups;  exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.swipes;  exception when duplicate_object then null; end;
  end if;
end $$;
