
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

  const { data, error } = await supabase.functions.invoke("student-auth", {
    body: {
      action: "sign_in",
      student_id: studentId.trim(),
      password,
    },
  });

  if (error) {
    // Edge Functions can return expected 4xx responses (e.g. wrong Login ID/password).
    // Read the response body so those are not mislabeled as a deployment failure.
    let message = "Could not reach the student authentication service. Please try again.";
    try {
      const context = error.context;
      if (context instanceof Response) {
        const payload = await context.clone().json();
        if (typeof payload?.message === "string" && payload.message.trim()) {
          message = payload.message;
        }
      }
    } catch {
      // Keep the safe fallback when the response body is unavailable.
    }
    return { ok: false, message };
  }

  if (!data?.ok || typeof data.session?.access_token !== "string" || typeof data.session?.refresh_token !== "string") {
    return {
      ok: false,
      message: data?.message ?? "Sign in failed. Check your Student ID and password.",
    };
  }

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });

  if (sessionError) {
    return { ok: false, message: "Sign in could not be completed. Please try again." };
  }

  return {
    ok: true,
    message: data?.message ?? "Signed in successfully.",
  };
}

export async function sendPasswordResetEmail(email: string) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      message: "Supabase is not configured.",
    };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: "https://kamlesh8484.github.io/boystribeapp/",
  });

  if (error) {
    return {
      ok: false,
      message: error.message,
    };
  }

  return {
    ok: true,
    message: "Password reset email sent. Please check your inbox.",
  };
}

export async function updateStudentPassword(password: string) {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      message: "Supabase is not configured.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password,
  });

  if (error) {
    return {
      ok: false,
      message: error.message,
    };
  }

  return {
    ok: true,
    message: "Password updated successfully.",
  };
}
