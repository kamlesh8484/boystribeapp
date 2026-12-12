import { supabase, isSupabaseConfigured } from "./supabase";

export type StudentLoginResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export async function signInWithStudentId(
  studentId: string,
  password: string,
): Promise<StudentLoginResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      message: "Supabase is not configured yet. Add the project URL and publishable key to local environment settings.",
    };
  }

  // Student IDs are resolved securely on the server; never map them to identities in the client.
  const { data, error } = await supabase.functions.invoke("student-auth", {
    body: {
      action: "sign_in",
      student_id: studentId.trim(),
      password,
    },
  });

  if (error) {
    return {
      ok: false,
      message: "Student authentication service is not ready yet. The secure server function must be deployed first.",
    };
  }

  if (!data?.ok) {
    return {
      ok: false,
      message: data?.message ?? "Sign in failed. Check your Student ID and password.",
    };
  }

  return {
    ok: true,
    message: data?.message ?? "Sign in request completed.",
  };
}
