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

const validLanguage = (value: unknown): value is "en" | "mr" | "hi" =>
  value === "en" || value === "mr" || value === "hi";
const validUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ ok: false, message: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ ok: false, message: "Authentication service is not configured." }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, message: "Invalid request." }, 400);
  }

  const action = body.action;
  const studentId = typeof body.student_id === "string" ? body.student_id.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  if (action === "sign_in") {
    if (!studentId || studentId.length > 100 || !password || password.length > 256) {
      return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 400);
    }

    // Resolve admin aliases first; otherwise resolve a regular student ID.
    const { data: adminAlias, error: aliasError } = await adminClient
      .from("admin_login_aliases")
      .select("auth_user_id")
      .eq("admin_id", studentId)
      .maybeSingle();
    if (aliasError) return jsonResponse({ ok: false, message: "Authentication service is not ready." }, 500);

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
    if (userError || !email) return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 401);

    const publicClient = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: authError } = await publicClient.auth.signInWithPassword({ email, password });
    if (authError || !authData.session) {
      return jsonResponse({ ok: false, message: "Student ID or password is incorrect." }, 401);
    }
    return jsonResponse({ ok: true, message: "Signed in successfully.", session: authData.session });
  }

  // Every privileged account-management operation requires a real, active master-admin session.
  const authorization = req.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) {
    return jsonResponse({ ok: false, message: "Admin sign-in is required." }, 401);
  }
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  const caller = callerData.user;
  if (callerError || !caller) return jsonResponse({ ok: false, message: "Admin session is invalid." }, 401);

  const { data: callerProfile, error: callerProfileError } = await adminClient
    .from("student_profiles")
    .select("role, is_active")
    .eq("id", caller.id)
    .maybeSingle();
  if (callerProfileError || !callerProfile || callerProfile.role !== "master_admin" || callerProfile.is_active !== true) {
    return jsonResponse({ ok: false, message: "Only an active master admin can manage student accounts." }, 403);
  }

  if (action === "create_student") {
    const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
    const newStudentId = typeof body.student_id === "string" ? body.student_id.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const newPassword = typeof body.password === "string" ? body.password : "";
    const language = body.preferred_language;
    if (!fullName || fullName.length > 120 || !newStudentId || newStudentId.length > 80 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        newPassword.length < 8 || newPassword.length > 128 || !validLanguage(language)) {
      return jsonResponse({ ok: false, message: "Please check the student name, Login ID, email, password and language." }, 400);
    }

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email, password: newPassword, email_confirm: true, user_metadata: { full_name: fullName },
    });
    if (createError || !created.user) {
      return jsonResponse({ ok: false, message: "Could not create student account. Email may already be in use." }, 400);
    }
    const { error: profileInsertError } = await adminClient.from("student_profiles").insert({
      id: created.user.id, student_id: newStudentId, full_name: fullName, email,
      role: "student", preferred_language: language, is_active: true,
    });
    if (profileInsertError) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      return jsonResponse({ ok: false, message: "Could not save the student profile. Login ID or email may already be in use." }, 400);
    }
    return jsonResponse({ ok: true, message: "Student account created successfully." });
  }


  if (action === "bulk_create_students") {
    const students = body.students;
    if (!Array.isArray(students) || students.length < 1 || students.length > 50) return jsonResponse({ ok:false, message:"Provide 1 to 50 student rows per batch." },400);
    const seenIds = new Set<string>(); const seenEmails = new Set<string>();
    const results: Array<{row:number;student_id:string;ok:boolean;message:string}> = [];
    for (let i=0;i<students.length;i++) {
      const item = students[i] as Record<string,unknown>;
      const fullName = typeof item.full_name === "string" ? item.full_name.trim() : "";
      const newStudentId = typeof item.student_id === "string" ? item.student_id.trim().toUpperCase() : "";
      const email = typeof item.email === "string" ? item.email.trim().toLowerCase() : "";
      const newPassword = typeof item.password === "string" ? item.password : "";
      const language = item.preferred_language; const row = i+2;
      const invalid = !fullName || fullName.length>120 || newStudentId.length<3 || newStudentId.length>80 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || email.length>254 || newPassword.length<8 || newPassword.length>128 || !validLanguage(language);
      if (invalid) { results.push({row,student_id:newStudentId,ok:false,message:"Invalid name, Login ID, email, password, or language."}); continue; }
      if (seenIds.has(newStudentId) || seenEmails.has(email)) { results.push({row,student_id:newStudentId,ok:false,message:"Duplicate Login ID or email within this batch."}); continue; }
      seenIds.add(newStudentId); seenEmails.add(email);
      const {data:existing,error:lookupError}=await adminClient.from("student_profiles").select("id").eq("student_id",newStudentId).maybeSingle();
      if (lookupError) { results.push({row,student_id:newStudentId,ok:false,message:"Could not verify Login ID uniqueness."}); continue; }
      if (existing) { results.push({row,student_id:newStudentId,ok:false,message:"Login ID already exists."}); continue; }
      const {data:created,error:createError}=await adminClient.auth.admin.createUser({email,password:newPassword,email_confirm:true,user_metadata:{full_name:fullName}});
      if (createError || !created.user) { results.push({row,student_id:newStudentId,ok:false,message:"Could not create Auth user; email may already be registered."}); continue; }
      const {error:profileInsertError}=await adminClient.from("student_profiles").insert({id:created.user.id,student_id:newStudentId,full_name:fullName,email,role:"student",preferred_language:language,is_active:true});
      if (profileInsertError) { await adminClient.auth.admin.deleteUser(created.user.id); results.push({row,student_id:newStudentId,ok:false,message:"Profile insert failed; created Auth user was rolled back."}); continue; }
      results.push({row,student_id:newStudentId,ok:true,message:"Created"});
    }
    return jsonResponse({ok:true,message:"Bulk import processed.",results});
  }

  if (action === "approve_account_deletion" || action === "reject_account_deletion") {
    const requestId = body.request_id;
    if (!validUuid(requestId)) return jsonResponse({ ok: false, message: "Invalid deletion request." }, 400);
    const { data: request, error: requestError } = await adminClient.from("account_deletion_requests").select("id,user_id,status").eq("id",requestId).maybeSingle();
    if (requestError || !request || request.status !== "pending") return jsonResponse({ ok: false, message: "This request is no longer pending or was not found." }, 404);
    const { data: targetProfile, error: targetProfileError } = await adminClient.from("student_profiles").select("role").eq("id",request.user_id).maybeSingle();
    if (targetProfileError || !targetProfile || targetProfile.role !== "student") return jsonResponse({ ok: false, message: "The requested account is not an eligible student account." }, 400);
    const nextStatus = action === "approve_account_deletion" ? "approved" : "rejected";
    const { error: reviewError } = await adminClient.from("account_deletion_requests").update({ status: nextStatus, reviewed_at: new Date().toISOString(), reviewed_by: caller.id }).eq("id",requestId).eq("status","pending");
    if (reviewError) return jsonResponse({ ok: false, message: "Could not update request review status." }, 500);
    if (action === "reject_account_deletion") return jsonResponse({ ok: true, message: "Deletion request rejected. Student account remains active." });
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(request.user_id);
    if (deleteError) { await adminClient.from("account_deletion_requests").update({ status:"pending", reviewed_at:null, reviewed_by:null }).eq("id",requestId); return jsonResponse({ ok:false, message:"Could not delete the account. Request returned to pending for retry." },500); }
    return jsonResponse({ ok:true, message:"Admin approved. Student account has been deleted immediately." });
  }

  const targetId = body.target_id;
  if (!validUuid(targetId)) return jsonResponse({ ok: false, message: "Invalid student account." }, 400);
  const { data: target, error: targetError } = await adminClient
    .from("student_profiles")
    .select("role, is_active")
    .eq("id", targetId)
    .maybeSingle();
  if (targetError || !target || target.role !== "student") {
    return jsonResponse({ ok: false, message: "Student account not found or not eligible for this action." }, 404);
  }

  if (action === "update_student") {
    const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
    const newStudentId = typeof body.student_id === "string" ? body.student_id.trim() : "";
    const language = body.preferred_language;
    if (!fullName || fullName.length > 120 || !newStudentId || newStudentId.length > 80 || !validLanguage(language)) {
      return jsonResponse({ ok: false, message: "Please check the student name, Login ID and language." }, 400);
    }
    const { error } = await adminClient.from("student_profiles").update({
      full_name: fullName, student_id: newStudentId, preferred_language: language,
    }).eq("id", targetId);
    if (error) return jsonResponse({ ok: false, message: "Could not update student details. Login ID may already be in use." }, 400);
    return jsonResponse({ ok: true, message: "Student details updated." });
  }

  if (action === "change_student_password") {
    const newPassword = typeof body.password === "string" ? body.password : "";
    if (newPassword.length < 8 || newPassword.length > 128) {
      return jsonResponse({ ok: false, message: "Password must be between 8 and 128 characters." }, 400);
    }
    const { error } = await adminClient.auth.admin.updateUserById(targetId, { password: newPassword });
    if (error) return jsonResponse({ ok: false, message: "Could not change the student password." }, 400);
    return jsonResponse({ ok: true, message: "Student password updated." });
  }

  if (action === "set_student_active") {
    if (typeof body.is_active !== "boolean") return jsonResponse({ ok: false, message: "Invalid account status." }, 400);
    const { error } = await adminClient.from("student_profiles").update({ is_active: body.is_active }).eq("id", targetId);
    if (error) return jsonResponse({ ok: false, message: "Could not update student status." }, 400);
    // Ban inactive accounts at Auth as a second layer; profile status remains the source of truth.
    const { error: authStatusError } = await adminClient.auth.admin.updateUserById(targetId, {
      ban_duration: body.is_active ? "none" : "876000h",
    });
    if (authStatusError) {
      await adminClient.from("student_profiles").update({ is_active: target.is_active }).eq("id", targetId);
      return jsonResponse({ ok: false, message: "Could not apply account status to authentication. Status was reverted." }, 400);
    }
    return jsonResponse({ ok: true, message: body.is_active ? "Student account activated." : "Student account deactivated." });
  }

  return jsonResponse({ ok: false, message: "Unsupported action." }, 400);
});
