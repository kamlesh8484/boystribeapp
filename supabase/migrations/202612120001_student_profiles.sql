-- BOYSTRIBE Phase 1: student profile foundation
-- Apply in Supabase SQL Editor after reviewing. No secrets belong in this file.

create table if not exists public.student_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  student_id text not null unique,
  full_name text not null,
  role text not null default 'student'
    check (role in ('student', 'master_admin')),
  preferred_language text not null default 'en'
    check (preferred_language in ('en', 'mr', 'hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists student_profiles_role_idx
  on public.student_profiles(role);

alter table public.student_profiles enable row level security;

-- Admin check is evaluated server-side and does not expose profile rows.
create or replace function public.is_boystribe_master_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.student_profiles p
    where p.id = (select auth.uid())
      and p.role = 'master_admin'
  );
$$;

revoke all on function public.is_boystribe_master_admin() from public;
grant execute on function public.is_boystribe_master_admin() to authenticated;

drop policy if exists "Students can read own profile" on public.student_profiles;
create policy "Students can read own profile"
  on public.student_profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or public.is_boystribe_master_admin());

-- Client users cannot insert profiles or alter student_id / role.
revoke all on public.student_profiles from anon, authenticated;
grant select on public.student_profiles to authenticated;
grant update (full_name, preferred_language) on public.student_profiles to authenticated;

drop policy if exists "Users can update permitted own profile fields" on public.student_profiles;
create policy "Users can update permitted own profile fields"
  on public.student_profiles
  for update
  to authenticated
  using (id = (select auth.uid()) or public.is_boystribe_master_admin())
  with check (id = (select auth.uid()) or public.is_boystribe_master_admin());

create or replace function public.set_student_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists student_profiles_updated_at on public.student_profiles;
create trigger student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.set_student_profile_updated_at();

-- Profile creation and role assignment must be performed by trusted server-side
-- provisioning (e.g. an Edge Function using a server secret), never by the client.
