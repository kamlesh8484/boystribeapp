drop policy if exists "Owners and master admins can delete stay listings" on public.boystribe_stay_listings;
create policy "Only active master admins can delete stay listings"
on public.boystribe_stay_listings
for delete
to authenticated
using (private.is_boystribe_master_admin());