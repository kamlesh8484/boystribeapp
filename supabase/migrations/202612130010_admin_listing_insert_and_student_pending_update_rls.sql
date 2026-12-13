drop policy if exists "Students can submit own unpublished stay listings" on public.boystribe_stay_listings;
create policy "Students can submit own unpublished stay listings"
on public.boystribe_stay_listings for insert to authenticated
with check (
 owner_id=(select auth.uid()) and private.is_boystribe_active_user()
 and exists(select 1 from public.student_profiles p where p.id=(select auth.uid()) and p.role='student' and p.is_active=true)
 and is_published=false
);
create policy "Active master admins can create stay listings"
on public.boystribe_stay_listings for insert to authenticated
with check (private.is_boystribe_master_admin() and owner_id=(select auth.uid()));

drop policy if exists "Owners and master admins can update stay listings" on public.boystribe_stay_listings;
create policy "Students update own pending stay listings and admins manage all"
on public.boystribe_stay_listings for update to authenticated
using (
 private.is_boystribe_master_admin()
 or (owner_id=(select auth.uid()) and private.is_boystribe_active_user()
     and exists(select 1 from public.student_profiles p where p.id=(select auth.uid()) and p.role='student' and p.is_active=true)
     and is_published=false)
)
with check (
 private.is_boystribe_master_admin()
 or (owner_id=(select auth.uid()) and private.is_boystribe_active_user()
     and exists(select 1 from public.student_profiles p where p.id=(select auth.uid()) and p.role='student' and p.is_active=true)
     and is_published=false)
);
