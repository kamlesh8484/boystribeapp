alter table public.boystribe_stay_listings
 add column if not exists full_address text not null default '',
 add column if not exists location_url text,
 add column if not exists photo_url text;
alter table public.boystribe_stay_listings drop constraint if exists boystribe_stay_listings_listing_type_check;
alter table public.boystribe_stay_listings add constraint boystribe_stay_listings_listing_type_check check (listing_type = any (array['room','pg','hostel','roommate_space','mess']::text[]));
alter table public.boystribe_stay_listings add constraint boystribe_stay_listings_full_address_check check (char_length(trim(full_address)) <= 500);
alter table public.boystribe_stay_listings add constraint boystribe_stay_listings_location_url_check check (location_url is null or (location_url ~ '^https://[^[:space:]]+$' and char_length(location_url)<=2048));
alter table public.boystribe_stay_listings add constraint boystribe_stay_listings_photo_url_check check (photo_url is null or (photo_url ~ '^https://[^[:space:]]+$' and char_length(photo_url)<=2048));
create table if not exists public.boystribe_stay_reviews (
 id uuid primary key default gen_random_uuid(),
 listing_id uuid not null references public.boystribe_stay_listings(id) on delete cascade,
 reviewer_id uuid not null references public.student_profiles(id) on delete cascade,
 rating smallint not null check (rating between 1 and 5),
 review text not null default '' check (char_length(review)<=1000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(listing_id,reviewer_id)
);
alter table public.boystribe_stay_reviews enable row level security;
grant select, insert, update, delete on public.boystribe_stay_reviews to authenticated;
create policy "Students read reviews of published stay listings" on public.boystribe_stay_reviews for select to authenticated using (exists (select 1 from public.boystribe_stay_listings l where l.id=listing_id and (l.is_published=true or public.is_boystribe_master_admin())));
create policy "Students create own stay review" on public.boystribe_stay_reviews for insert to authenticated with check ((select auth.uid())=reviewer_id and exists (select 1 from public.student_profiles p where p.id=(select auth.uid()) and p.role='student' and p.is_active=true) and exists (select 1 from public.boystribe_stay_listings l where l.id=listing_id and l.is_published=true));
create policy "Students update own stay review" on public.boystribe_stay_reviews for update to authenticated using ((select auth.uid())=reviewer_id) with check ((select auth.uid())=reviewer_id and exists (select 1 from public.boystribe_stay_listings l where l.id=listing_id and l.is_published=true));
create policy "Students delete own stay review" on public.boystribe_stay_reviews for delete to authenticated using ((select auth.uid())=reviewer_id);
create index if not exists boystribe_stay_reviews_listing_created_idx on public.boystribe_stay_reviews(listing_id,created_at desc);