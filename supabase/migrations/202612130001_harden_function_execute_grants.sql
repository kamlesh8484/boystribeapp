-- Restrict callable privileges for internal SECURITY DEFINER functions.
-- The admin-check function remains available to signed-in users for RLS policies.
REVOKE EXECUTE ON FUNCTION public.is_boystribe_master_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_boystribe_master_admin() TO authenticated, service_role;

-- This event-trigger function is invoked by PostgreSQL DDL events, not by client RPC.
-- Keep execution restricted to database/service operators.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
