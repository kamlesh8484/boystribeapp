-- Add indexes to support FK joins and common admin ordering.
CREATE INDEX IF NOT EXISTS account_deletion_requests_reviewed_by_idx
  ON public.account_deletion_requests (reviewed_by)
  WHERE reviewed_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS boystribe_notices_created_by_idx
  ON public.boystribe_notices (created_by);

CREATE INDEX IF NOT EXISTS boystribe_stay_listings_owner_id_idx
  ON public.boystribe_stay_listings (owner_id);

CREATE INDEX IF NOT EXISTS boystribe_stay_requests_requester_id_idx
  ON public.boystribe_stay_requests (requester_id);

CREATE INDEX IF NOT EXISTS student_profiles_created_at_idx
  ON public.student_profiles (created_at DESC);
