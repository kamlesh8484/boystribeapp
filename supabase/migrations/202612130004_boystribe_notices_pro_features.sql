alter table public.boystribe_notices
 add column if not exists category text not null default 'general',
 add column if not exists priority text not null default 'normal',
 add column if not exists is_pinned boolean not null default false,
 add column if not exists expires_at timestamptz,
 add column if not exists attachment_url text;
do $$ begin
 if not exists (select 1 from pg_constraint where conname='boystribe_notices_category_check') then
  alter table public.boystribe_notices add constraint boystribe_notices_category_check check (category in ('exam','event','holiday','fees','timetable','general','urgent'));
 end if;
 if not exists (select 1 from pg_constraint where conname='boystribe_notices_priority_check') then
  alter table public.boystribe_notices add constraint boystribe_notices_priority_check check (priority in ('normal','important','urgent'));
 end if;
 if not exists (select 1 from pg_constraint where conname='boystribe_notices_attachment_url_check') then
  alter table public.boystribe_notices add constraint boystribe_notices_attachment_url_check check (attachment_url is null or (attachment_url ~ '^https://[^[:space:]]+$' and char_length(attachment_url)<=2048));
 end if;
end $$;
create table if not exists public.boystribe_notice_reads (
 notice_id uuid not null references public.boystribe_notices(id) on delete cascade,
 student_id uuid not null references public.student_profiles(id) on delete cascade,
 read_at timestamptz not null default now(),
 primary key (notice_id, student_id)
);
alter table public.boystribe_notice_reads enable row level security;
grant select, insert, update on public.boystribe_notice_reads to authenticated;
drop policy if exists "Students read own notice receipts" on public.boystribe_notice_reads;
create policy "Students read own notice receipts" on public.boystribe_notice_reads for select to authenticated using ((select auth.uid())=student_id or public.is_boystribe_master_admin());
drop policy if exists "Students mark own notices read" on public.boystribe_notice_reads;
create policy "Students mark own notices read" on public.boystribe_notice_reads for insert to authenticated with check ((select auth.uid())=student_id and exists (select 1 from public.boystribe_notices n where n.id=notice_id and n.is_published));
drop policy if exists "Students update own notice receipts" on public.boystribe_notice_reads;
create policy "Students update own notice receipts" on public.boystribe_notice_reads for update to authenticated using ((select auth.uid())=student_id) with check ((select auth.uid())=student_id);
create index if not exists boystribe_notices_priority_created_idx on public.boystribe_notices (is_pinned desc, created_at desc) where is_published;
create index if not exists boystribe_notice_reads_student_read_idx on public.boystribe_notice_reads (student_id, read_at desc);