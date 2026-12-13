import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, message: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ ok: false, message: "Authentication service is not configured." }, 500);
  }

  let body: { action?: unknown; student_id?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, message: "Invalid request." }, 400);
  }

  if (body.action !== "sign_in") {
    return jsonResponse({ ok: false, message: "Unsupported action." }, 400);
  }

  const studentId = typeof body.student_id === "string" ? body.student_id.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!studentId || studentId.length > 100 || !password || password.length > 256) {
    return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 400);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const publicClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Resolve admin aliases first; otherwise resolve a regular student ID.
  const { data: adminAlias, error: aliasError } = await adminClient
    .from("admin_login_aliases")
    .select("auth_user_id")
    .eq("admin_id", studentId)
    .maybeSingle();

  if (aliasError) {
    return jsonResponse({ ok: false, message: "Authentication service is not ready." }, 500);
  }

  let authUserId: string | null = adminAlias?.auth_user_id ?? null;

  if (!authUserId) {
    const { data: profile, error: profileError } = await adminClient
      .from("student_profiles")
      .select("id")
      .eq("student_id", studentId)
      .maybeSingle();

    if (profileError || !profile) {
      return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 401);
    }
    authUserId = profile.id;
  }

  // Enforce profile activation and role on the server before checking credentials.
  // This prevents deactivated accounts from signing in through the Student ID endpoint.
  const { data: profile, error: profileError } = await adminClient
    .from("student_profiles")
    .select("role, is_active")
    .eq("id", authUserId)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active || (profile.role !== "student" && profile.role !== "master_admin")) {
    return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 401);
  }

  const { data: userData, error: userError } = await adminClient.auth.admin.getUserById(authUserId);
  const email = userData.user?.email;
  if (userError || !email) {
    return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 401);
  }

  const { data: authData, error: authError } = await publicClient.auth.signInWithPassword({
    email,
    password,
  });

  if (authError || !authData.session) {
    return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 401);
  }

  return jsonResponse({
    ok: true,
    message: "Signed in successfully.",
    session: authData.session,
  });
});
