
create schema if not exists private;
alter function public.is_boystribe_master_admin() set schema private;

create or replace function private.is_boystribe_master_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.student_profiles p
    where p.id = (select auth.uid())
      and p.role = 'master_admin'
      and p.is_active = true
  );
$function$;

create or replace function private.is_boystribe_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.student_profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role in ('student', 'master_admin')
  );
$function$;

revoke usage on schema private from public, anon;
grant usage on schema private to authenticated, service_role;
revoke execute on function private.is_boystribe_master_admin() from public, anon;
revoke execute on function private.is_boystribe_active_user() from public, anon;
grant execute on function private.is_boystribe_master_admin() to authenticated, service_role;
grant execute on function private.is_boystribe_active_user() to authenticated, service_role;

drop policy if exists "Users can read own deletion requests" on public.account_deletion_requests;
create policy "Users can read own deletion requests"
on public.account_deletion_requests for select
to authenticated
using ((user_id = (select auth.uid())) or private.is_boystribe_master_admin());

drop policy if exists "Students mark own notices read" on public.boystribe_notice_reads;
create policy "Students mark own notices read"
on public.boystribe_notice_reads for insert
to authenticated
with check (
  (student_id = (select auth.uid()))
  and private.is_boystribe_active_user()
  and exists (select 1 from public.boystribe_notices n where n.id = notice_id and n.is_published)
);

drop policy if exists "Students read own notice receipts" on public.boystribe_notice_reads;
create policy "Students read own notice receipts"
on public.boystribe_notice_reads for select
to authenticated
using ((student_id = (select auth.uid()) and private.is_boystribe_active_user()) or private.is_boystribe_master_admin());

drop policy if exists "Students update own notice receipts" on public.boystribe_notice_reads;
create policy "Students update own notice receipts"
on public.boystribe_notice_reads for update
to authenticated
using ((student_id = (select auth.uid())) and private.is_boystribe_active_user())
with check ((student_id = (select auth.uid())) and private.is_boystribe_active_user());

drop policy if exists "Only master admins create notices" on public.boystribe_notices;
create policy "Only master admins create notices"
on public.boystribe_notices for insert
to authenticated
with check (private.is_boystribe_master_admin() and created_by = (select auth.uid()));

drop policy if exists "Only master admins delete notices" on public.boystribe_notices;
create policy "Only master admins delete notices"
on public.boystribe_notices for delete
to authenticated
using (private.is_boystribe_master_admin());

drop policy if exists "Only master admins update notices" on public.boystribe_notices;
create policy "Only master admins update notices"
on public.boystribe_notices for update
to authenticated
using (private.is_boystribe_master_admin())
with check (private.is_boystribe_master_admin());

drop policy if exists "Published notices visible to signed-in users" on public.boystribe_notices;
create policy "Published notices visible to signed-in users"
on public.boystribe_notices for select
to authenticated
using ((is_published and private.is_boystribe_active_user()) or private.is_boystribe_master_admin());

drop policy if exists "Owners and master admins can delete stay listings" on public.boystribe_stay_listings;
create policy "Owners and master admins can delete stay listings"
on public.boystribe_stay_listings for delete
to authenticated
using (((owner_id = (select auth.uid())) and private.is_boystribe_active_user()) or private.is_boystribe_master_admin());

drop policy if exists "Owners and master admins can update stay listings" on public.boystribe_stay_listings;
create policy "Owners and master admins can update stay listings"
on public.boystribe_stay_listings for update
to authenticated
using (((owner_id = (select auth.uid())) and private.is_boystribe_active_user()) or private.is_boystribe_master_admin())
with check (((owner_id = (select auth.uid())) and private.is_boystribe_active_user()) or private.is_boystribe_master_admin());

drop policy if exists "Published stay listings visible to signed in students" on public.boystribe_stay_listings;
create policy "Published stay listings visible to signed in students"
on public.boystribe_stay_listings for select
to authenticated
using ((is_published and private.is_boystribe_active_user()) or ((owner_id = (select auth.uid())) and private.is_boystribe_active_user()) or private.is_boystribe_master_admin());

drop policy if exists "Students can create own stay listings" on public.boystribe_stay_listings;
create policy "Students can create own stay listings"
on public.boystribe_stay_listings for insert
to authenticated
with check ((owner_id = (select auth.uid())) and private.is_boystribe_active_user());

drop policy if exists "Listing owners can update request status" on public.boystribe_stay_requests;
create policy "Listing owners can update request status"
on public.boystribe_stay_requests for update
to authenticated
using (private.is_boystribe_active_user() and ((exists (select 1 from public.boystribe_stay_listings l where l.id = listing_id and l.owner_id = (select auth.uid()))) or private.is_boystribe_master_admin()))
with check (private.is_boystribe_active_user() and ((exists (select 1 from public.boystribe_stay_listings l where l.id = listing_id and l.owner_id = (select auth.uid()))) or private.is_boystribe_master_admin()));

drop policy if exists "Requesters and listing owners can view stay requests" on public.boystribe_stay_requests;
create policy "Requesters and listing owners can view stay requests"
on public.boystribe_stay_requests for select
to authenticated
using (private.is_boystribe_active_user() and ((requester_id = (select auth.uid())) or exists (select 1 from public.boystribe_stay_listings l where l.id = listing_id and l.owner_id = (select auth.uid())) or private.is_boystribe_master_admin()));

drop policy if exists "Students can send own stay requests" on public.boystribe_stay_requests;
create policy "Students can send own stay requests"
on public.boystribe_stay_requests for insert
to authenticated
with check ((requester_id = (select auth.uid())) and private.is_boystribe_active_user() and exists (select 1 from public.boystribe_stay_listings l where l.id = listing_id and l.is_published = true and l.owner_id <> (select auth.uid())));

drop policy if exists "Students create own stay review" on public.boystribe_stay_reviews;
create policy "Students create own stay review"
on public.boystribe_stay_reviews for insert
to authenticated
with check (
  (reviewer_id = (select auth.uid()))
  and private.is_boystribe_active_user()
  and exists (select 1 from public.student_profiles p where p.id = (select auth.uid()) and p.role = 'student' and p.is_active = true)
  and exists (select 1 from public.boystribe_stay_listings l where l.id = listing_id and l.is_published = true)
);

drop policy if exists "Students delete own stay review" on public.boystribe_stay_reviews;
create policy "Students delete own stay review"
on public.boystribe_stay_reviews for delete
to authenticated
using ((reviewer_id = (select auth.uid())) and private.is_boystribe_active_user() and exists (select 1 from public.student_profiles p where p.id = (select auth.uid()) and p.role = 'student' and p.is_active = true));

drop policy if exists "Students read reviews of published stay listings" on public.boystribe_stay_reviews;
create policy "Students read reviews of published stay listings"
on public.boystribe_stay_reviews for select
to authenticated
using ((private.is_boystribe_active_user() and exists (select 1 from public.boystribe_stay_listings l where l.id = listing_id and l.is_published = true)) or private.is_boystribe_master_admin());

drop policy if exists "Students update own stay review" on public.boystribe_stay_reviews;
create policy "Students update own stay review"
on public.boystribe_stay_reviews for update
to authenticated
using ((reviewer_id = (select auth.uid())) and private.is_boystribe_active_user() and exists (select 1 from public.student_profiles p where p.id = (select auth.uid()) and p.role = 'student' and p.is_active = true))
with check ((reviewer_id = (select auth.uid())) and private.is_boystribe_active_user() and exists (select 1 from public.student_profiles p where p.id = (select auth.uid()) and p.role = 'student' and p.is_active = true) and exists (select 1 from public.boystribe_stay_listings l where l.id = listing_id and l.is_published = true));

drop policy if exists "Users can update permitted own profile fields" on public.student_profiles;
create policy "Users can update permitted own profile fields"
on public.student_profiles for update
to authenticated
using (((id = (select auth.uid())) and private.is_boystribe_active_user()) or private.is_boystribe_master_admin())
with check (((id = (select auth.uid())) and private.is_boystribe_active_user()) or private.is_boystribe_master_admin());
