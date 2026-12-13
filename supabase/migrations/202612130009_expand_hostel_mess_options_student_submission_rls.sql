alter table public.boystribe_stay_listings
  add column if not exists gender_preference text not null default 'Any',
  add column if not exists room_type text not null default 'Standard',
  add column if not exists meal_type text not null default 'Veg',
  add column if not exists meal_timings text not null default '',
  add column if not exists weekly_menu text not null default '',
  add column if not exists amenities text[] not null default '{}';

alter table public.boystribe_stay_listings
  add constraint boystribe_stay_gender_preference_check check (gender_preference in ('Any','Boys','Girls')),
  add constraint boystribe_stay_room_type_check check (room_type in ('Standard','AC','Non-AC','Single','Shared','Dormitory')),
  add constraint boystribe_stay_meal_type_check check (meal_type in ('Veg','Non-Veg','Both','Jain','Other'));

drop policy if exists "Students can create own stay listings" on public.boystribe_stay_listings;
create policy "Students can submit own unpublished stay listings"
on public.boystribe_stay_listings for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and private.is_boystribe_active_user()
  and exists (select 1 from public.student_profiles p where p.id=(select auth.uid()) and p.role='student' and p.is_active=true)
  and is_published = false
);
