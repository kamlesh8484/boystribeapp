-- Cache auth.uid() once per statement in deletion-request RLS checks.
DROP POLICY IF EXISTS "Students can create own deletion request"
  ON public.account_deletion_requests;
CREATE POLICY "Students can create own deletion request"
  ON public.account_deletion_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = user_id
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Users can read own deletion requests"
  ON public.account_deletion_requests;
CREATE POLICY "Users can read own deletion requests"
  ON public.account_deletion_requests
  FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR EXISTS (
      SELECT 1
      FROM public.student_profiles p
      WHERE p.id = (select auth.uid())
        AND p.role = 'master_admin'
    )
  );
