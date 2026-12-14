import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Languages, ShieldCheck, Users, Home, Bell, Search, UserRound, MoreHorizontal, SlidersHorizontal, Menu, FileUp, Download, FileSpreadsheet } from "lucide-react";
import {
  signInWithStudentId,
  sendPasswordResetEmail,
  updateStudentPassword,
} from "./lib/studentAuth";
import { supabase } from "./lib/supabase";
import { Capacitor } from "@capacitor/core";
import NoticeModule from "./NoticeModule";
import StayRoomModule from "./StayRoomModule";

type Language = "EN" | "MR" | "HI";
type Preferences = { appearance_preference: "light" | "dark" | "system"; profile_visibility: "public" | "students" | "private"; notification_preferences: { notices: boolean; study: boolean; stay: boolean; email: boolean }; bio: string };
type Screen = "home" | "login" | "register" | "forgot" | "reset" | "dashboard";

const copy = {
  EN: {
    tagline: "Your everyday companion in a new city.",
    intro: "Find everyday support, trusted local services, and a welcoming student community.",
    login: "Login", explore: "Explore MYTRIBE", community: "A life platform for every student",
    learning: "Everyday student support", connect: "Find your community", secure: "Safety and privacy first",
    note: "Foundation preview — authentication and student features will be added in upcoming phases.",
    studentId: "Login ID", password: "Password", enterId: "Enter your Login ID", enterPassword: "Enter your password",
    signIn: "Sign in", back: "Back to home", loginTitle: "Welcome back", loginIntro: "Sign in to your MYTRIBE account.",
    demoNotice: "Secure sign-in. Your dashboard opens according to your assigned account role.",
    required: "Please enter your Student ID and password."
  },
  MR: {
    tagline: "नव्या शहरात, रोजच्या आयुष्यात साथ.",
    intro: "दैनंदिन मदत, शहरातील सेवा आणि सुरक्षित समुदायासाठी विद्यार्थ्यांचे व्यासपीठ.",
    login: "लॉगिन", explore: "MYTRIBE पाहा", community: "विद्यार्थ्यांच्या दैनंदिन आयुष्यासाठी व्यासपीठ",
    learning: "दैनंदिन विद्यार्थी मदत", connect: "आपला समुदाय शोधा", secure: "सुरक्षा आणि गोपनीयता प्रथम",
    note: "प्रारंभिक preview — लॉगिन आणि विद्यार्थी सुविधा पुढील टप्प्यांत जोडल्या जातील.",
    studentId: "Login ID", password: "पासवर्ड", enterId: "Login ID टाका", enterPassword: "पासवर्ड टाका",
    signIn: "लॉगिन करा", back: "मुख्य पृष्ठावर परत", loginTitle: "पुन्हा स्वागत आहे", loginIntro: "आपल्या MYTRIBE खात्यात लॉगिन करा.",
    demoNotice: "सुरक्षित लॉगिन. तुमच्या खात्याच्या भूमिकेनुसार dashboard उघडेल.",
    required: "कृपया विद्यार्थी ID आणि पासवर्ड टाका."
  },
  HI: {
    tagline: "नए शहर में, रोज़मर्रा की ज़िंदगी में साथ.",
    intro: "रोज़मर्रा की मदद, स्थानीय सेवाओं और सुरक्षित समुदाय के लिए छात्रों का मंच.",
    login: "लॉगिन", explore: "MYTRIBE देखें", community: "छात्रों की रोज़मर्रा की ज़िंदगी के लिए मंच",
    learning: "दैनिक छात्र सहायता", connect: "अपना समुदाय खोजें", secure: "सुरक्षा और गोपनीयता पहले",
    note: "प्रारंभिक preview — लॉगिन और छात्र सुविधाएँ अगले चरणों में जोड़ी जाएँगी.",
    studentId: "Login ID", password: "पासवर्ड", enterId: "अपनी Login ID डालें", enterPassword: "अपना पासवर्ड डालें",
    signIn: "साइन इन", back: "होम पर वापस", loginTitle: "फिर से स्वागत है", loginIntro: "अपने MYTRIBE स्पेस में साइन इन करें.",
    demoNotice: "सुरक्षित लॉगिन. आपके account role के अनुसार dashboard खुलेगा.",
    required: "कृपया स्टूडेंट ID और पासवर्ड दर्ज करें."
  },
};


function parseStudentCsv(text: string): { headers: string[]; rows: string[][] } {
  const records: string[][] = []; let row: string[] = []; let cell = ""; let quoted = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
    else if (ch === '"') quoted = true; else if (ch === ',') { row.push(cell); cell = ""; }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, "")); if (row.some(v => v.trim())) records.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell.length || row.length) { row.push(cell.replace(/\r$/, "")); if (row.some(v => v.trim())) records.push(row); }
  const headers = (records.shift() ?? []).map(h => h.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  return { headers, rows: records };
}

export default function App() {
  const [language, setLanguage] = useState<Language>("EN");
  const [screen, setScreen] = useState<Screen>("home");
  const [isSessionRestoring, setIsSessionRestoring] = useState(true);
  const [activeDashTab, setActiveDashTab] = useState<"home" | "hostel" | "mess" | "study" | "account" | "settings">("home");
  const [studentId, setStudentId] = useState("");
  const [accountRole, setAccountRole] = useState<"student" | "master_admin" | null>(null);
  const [accountName, setAccountName] = useState("");
  const [password, setPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [adminStudents, setAdminStudents] = useState<Array<{id:string; student_id:string; full_name:string|null; role:string; preferred_language:string; created_at:string; is_active:boolean}>>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [csvImportFile, setCsvImportFile] = useState<File | null>(null);
  const [csvImportRows, setCsvImportRows] = useState<Array<{full_name:string;student_id:string;email:string;password:string;preferred_language:string}>>([]);
  const [csvImportErrors, setCsvImportErrors] = useState<string[]>([]);
  const [csvImportLoading, setCsvImportLoading] = useState(false);
  const [csvImportSummary, setCsvImportSummary] = useState("");
  const [studentsError, setStudentsError] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentId, setNewStudentId] = useState("");
  const [newStudentEmail, setNewStudentEmail] = useState("");
  const [newStudentPassword, setNewStudentPassword] = useState("");
  const [newStudentLanguage, setNewStudentLanguage] = useState("en");
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState("");
  const [editStudentName, setEditStudentName] = useState("");
  const [editStudentLoginId, setEditStudentLoginId] = useState("");
  const [editStudentLanguage, setEditStudentLanguage] = useState("en");
  const [studentPasswordTarget, setStudentPasswordTarget] = useState("");
  const [adminNewPassword, setAdminNewPassword] = useState("");
  const [studentActionLoading, setStudentActionLoading] = useState("");
  const [studentProfile, setStudentProfile] = useState<{student_id:string; full_name:string|null; email:string|null; preferred_language:string; created_at:string}|null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [selfNewPassword, setSelfNewPassword] = useState("");
  const [selfConfirmPassword, setSelfConfirmPassword] = useState("");
  const [selfPasswordLoading, setSelfPasswordLoading] = useState(false);
  const [preferences, setPreferences] = useState<Preferences>({ appearance_preference: "system", profile_visibility: "students", notification_preferences: { notices: true, study: true, stay: true, email: false }, bio: "" });
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [deletionReason, setDeletionReason] = useState("");
  const [deletionRequestStatus, setDeletionRequestStatus] = useState("");
  const [deletionRequestLoading, setDeletionRequestLoading] = useState(false);
  const [adminDeletionRequests, setAdminDeletionRequests] = useState<Array<{id:string;user_id:string;student_id:string;full_name:string|null;reason:string|null;status:string;requested_at:string}>>([]);
  const [deletionRequestsLoading, setDeletionRequestsLoading] = useState(false);
  const [deletionReviewLoading, setDeletionReviewLoading] = useState("");
  const t = copy[language];

  useEffect(() => {
    async function handleRecoveryLink() {
      const hash = window.location.hash;
      const params = new URLSearchParams(hash.replace(/^#/, ""));
      if (params.get("type") !== "recovery") return;

      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");

      const client = supabase;
      if (!accessToken || !refreshToken || !client) {
        setScreen("reset");
        setNotice("The recovery link is invalid or expired. Please request a new password reset email.");
        return;
      }

      const { error } = await client.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      window.history.replaceState({}, document.title, window.location.pathname + window.location.search);

      if (error) {
        setScreen("reset");
        setNotice("The recovery link is invalid or expired. Please request a new password reset email.");
        return;
      }

      setScreen("reset");
      setNotice("Verify your recovery link, then choose a new password.");
    }

    void handleRecoveryLink();
  }, []);

  // Restore the signed-in dashboard after a browser refresh; the Supabase session is persisted locally.
  useEffect(() => {
    const client = supabase;
    if (!client) { setIsSessionRestoring(false); return; }
    const recoveryParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (recoveryParams.get("type") === "recovery") { setIsSessionRestoring(false); return; }

    let active = true;
    // Keep the app shell visible during auth restoration, but never leave the
    // page hidden forever if the auth/profile request stalls.
    const restoreFallback = window.setTimeout(() => {
      if (active) setIsSessionRestoring(false);
    }, 7000);

    async function restoreSignedInScreen() {
      try {
        const { data: sessionData, error: sessionError } = await client!.auth.getSession();
        if (sessionError || !sessionData.session) return;
        const { data: authData, error: authError } = await client!.auth.getUser();
        if (!active || authError || !authData.user) return;
        const { data: profile, error: profileError } = await client!
          .from("student_profiles")
          .select("role, full_name, preferred_language, is_active")
          .eq("id", authData.user.id)
          .maybeSingle();
        if (!active || profileError || !profile || !profile.is_active || (profile.role !== "student" && profile.role !== "master_admin")) { if (active && profile?.is_active === false) await client!.auth.signOut(); return; }
        setAccountRole(profile.role);
        setAccountName(profile.full_name ?? "");
        if (profile.preferred_language === "mr") setLanguage("MR");
        else if (profile.preferred_language === "hi") setLanguage("HI");
        else setLanguage("EN");
        setScreen("dashboard");
      } catch {
        // If session restoration fails, show the public screen and allow sign-in.
      } finally {
        if (active) {
          window.clearTimeout(restoreFallback);
          setIsSessionRestoring(false);
        }
      }
    }
    void restoreSignedInScreen();
    return () => {
      active = false;
      window.clearTimeout(restoreFallback);
    };
  }, []);

  useEffect(() => {
    if (screen !== "dashboard" || accountRole !== "master_admin" || !supabase) return;
    let active = true;
    setStudentsLoading(true);
    setStudentsError("");
    supabase.from("student_profiles")
      .select("id, student_id, full_name, role, preferred_language, created_at, is_active")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setStudentsError("Could not load student profiles. Please refresh and try again.");
        else setAdminStudents(data ?? []);
        setStudentsLoading(false);
      });
    return () => { active = false; };
  }, [screen, accountRole]);

 
  useEffect(() => {
    const client = supabase;
    if (screen !== "dashboard" || accountRole !== "student" || !client) return;
    let active = true;
    setProfileLoading(true);
    client.auth.getUser().then(async ({ data: authData, error: authError }) => {
      if (authError || !authData.user) {
        if (active) { setNotice("Could not load your account profile. Please sign in again."); setProfileLoading(false); }
        return;
      }
      const { data, error } = await client.from("student_profiles").select("student_id, full_name, email, preferred_language, created_at, bio, appearance_preference, profile_visibility, notification_preferences").eq("id", authData.user.id).maybeSingle();
      if (!active) return;
      if (error || !data) setNotice("Could not load your profile details.");
      else { setStudentProfile(data); setPreferences({ bio: data.bio ?? "", appearance_preference: data.appearance_preference ?? "system", profile_visibility: data.profile_visibility ?? "students", notification_preferences: data.notification_preferences ?? { notices: true, study: true, stay: true, email: false } }); }
      setProfileLoading(false);
    });
    return () => { active = false; };
  }, [screen, accountRole]);
  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!studentId.trim() || !password) {
      setNotice(t.required);
      return;
    }
    setNotice('Signing in securely...');
    const result = await signInWithStudentId(studentId, password);
    if (!result.ok) { setNotice(result.message); return; }
    if (!supabase) { setNotice('Authentication configuration is missing.'); return; }
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) { setNotice('Could not verify your account. Please sign in again.'); return; }
    const { data: profile, error: profileError } = await supabase.from('student_profiles').select('role, full_name, is_active').eq('id', authData.user.id).maybeSingle();
    if (profileError || !profile || !profile.is_active || (profile.role !== 'student' && profile.role !== 'master_admin')) { await supabase.auth.signOut(); setNotice(profile?.is_active === false ? 'This account is inactive. Please contact the administrator.' : 'Your account role is not configured. Please contact the administrator.'); return; }
    setAccountRole(profile.role);
    setAccountName(profile.full_name ?? '');
    setNotice('');
    setScreen('dashboard');
  }

  async function handleRegisterStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setNotice("Authentication configuration is missing."); return; }
    const fullName = newStudentName.trim();
    const loginId = newStudentId.trim().toUpperCase();
    const email = newStudentEmail.trim().toLowerCase();
    if (fullName.length < 2 || loginId.length < 3 || !email || newStudentPassword.length < 8) {
      setNotice("Please enter your full name, a unique Login ID (at least 3 characters), email and password (at least 8 characters).");
      return;
    }
    if (newStudentPassword !== confirmPassword) {
      setNotice("Passwords do not match. Please re-enter them.");
      return;
    }
    setCreatingStudent(true);
    setNotice("Creating your student account...");
    const { data, error } = await supabase.auth.signUp({
      email,
      password: newStudentPassword,
      options: { data: { registration_kind: "student", student_id: loginId, full_name: fullName, preferred_language: newStudentLanguage } },
    });
    setCreatingStudent(false);
    if (error) {
      const msg = error.message.toLowerCase().includes("database error")
        ? "Registration could not be completed. Your Login ID may already be taken. Please try a different ID."
        : error.message;
      setNotice(msg);
      return;
    }
    if (!data.user) { setNotice("Registration did not complete. Please try again."); return; }
    setNewStudentName(""); setNewStudentId(""); setNewStudentEmail(""); setNewStudentPassword(""); setConfirmPassword(""); setNewStudentLanguage("en");
    setScreen("login"); setStudentId(loginId); setPassword("");
    setNotice("Registration successful! Please check your email and confirm your address before signing in. Your Login ID is " + loginId + ".");
  }

  async function handleCreateStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setStudentsError("Authentication configuration is missing."); return; }
    setCreatingStudent(true);
    setStudentsError("");
    const { data, error } = await supabase.functions.invoke("student-auth", {
      body: { action: "create_student", full_name: newStudentName, student_id: newStudentId, email: newStudentEmail, password: newStudentPassword, preferred_language: newStudentLanguage },
    });
    if (error || !data?.ok) {
      setStudentsError(data?.message ?? "Could not create student account. Please try again.");
      setCreatingStudent(false);
      return;
    }
    setNewStudentName("");
    setNewStudentId("");
    setNewStudentEmail("");
    setNewStudentPassword("");
    const { data: updated, error: loadError } = await supabase.from("student_profiles").select("id, student_id, full_name, role, preferred_language, created_at, is_active").order("created_at", { ascending: false });
    if (loadError) setStudentsError("Student created, but refreshing the list failed.");
    else setAdminStudents(updated ?? []);
    setNotice("Student account created successfully.");
    setCreatingStudent(false);
  }

 
  async function runStudentAdminAction(action: string, student: { id: string }, extra: Record<string, unknown> = {}) {
    if (!supabase) { setStudentsError("Authentication configuration is missing."); return false; }
    setStudentActionLoading(student.id);
    setStudentsError("");
    const { data, error } = await supabase.functions.invoke("student-auth", { body: { action, target_id: student.id, ...extra } });
    if (error || !data?.ok) {
      setStudentsError(data?.message ?? "Could not complete the student account action.");
      setStudentActionLoading("");
      return false;
    }
    const { data: updated, error: loadError } = await supabase.from("student_profiles").select("id, student_id, full_name, role, preferred_language, created_at, is_active").order("created_at", { ascending: false });
    if (loadError) setStudentsError("Action completed, but refreshing the student list failed.");
    else setAdminStudents(updated ?? []);
    setNotice(data.message ?? "Student account updated.");
    setStudentActionLoading("");
    return true;
  }

  async function handleEditStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await runStudentAdminAction("update_student", { id: editingStudentId }, { full_name: editStudentName, student_id: editStudentLoginId, preferred_language: editStudentLanguage });
    if (ok) setEditingStudentId("");
  }

  async function handleAdminPasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await runStudentAdminAction("change_student_password", { id: studentPasswordTarget }, { password: adminNewPassword });
    if (ok) { setStudentPasswordTarget(""); setAdminNewPassword(""); }
  }

  async function handleStudentStatus(student: { id: string }, isActive: boolean) {
    await runStudentAdminAction("set_student_active", student, { is_active: isActive });
  }



  async function handleCsvFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null; setCsvImportFile(file); setCsvImportRows([]); setCsvImportErrors([]); setCsvImportSummary("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") || file.size > 1024 * 1024) { setCsvImportErrors(["Choose a CSV file smaller than 1 MB."]); return; }
    const parsed = parseStudentCsv(await file.text());
    const required = ["full_name", "student_id", "email", "password"];
    const missing = required.filter(k => !parsed.headers.includes(k));
    if (missing.length) { setCsvImportErrors(["Missing required columns: " + missing.join(", ")]); return; }
    if (!parsed.rows.length || parsed.rows.length > 50) { setCsvImportErrors(["CSV must contain 1 to 50 student rows per import."]); return; }
    const idx = (key:string) => parsed.headers.indexOf(key);
    const mapped = parsed.rows.map(cols => ({ full_name:(cols[idx("full_name")]??"").trim(), student_id:(cols[idx("student_id")]??"").trim().toUpperCase(), email:(cols[idx("email")]??"").trim().toLowerCase(), password:cols[idx("password")]??"", preferred_language:(cols[idx("preferred_language")]??"en").trim().toLowerCase() }));
    const issues:string[]=[]; const ids=new Set<string>(); const emails=new Set<string>();
    mapped.forEach((r,i)=>{ const line=i+2; if(r.full_name.length<2||r.full_name.length>120)issues.push("Row "+line+": name must be 2–120 characters."); if(r.student_id.length<3||r.student_id.length>80)issues.push("Row "+line+": Login ID must be 3–80 characters."); if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(r.email))issues.push("Row "+line+": email format is invalid."); if(r.password.length<8||r.password.length>128)issues.push("Row "+line+": password must be 8–128 characters."); if(!["en","mr","hi"].includes(r.preferred_language))issues.push("Row "+line+": language must be en, mr, or hi."); if(ids.has(r.student_id))issues.push("Row "+line+": duplicate Login ID within this file."); if(emails.has(r.email))issues.push("Row "+line+": duplicate email within this file."); ids.add(r.student_id); emails.add(r.email); });
    setCsvImportRows(mapped); setCsvImportErrors(issues);
  }
  async function handleCsvImport() {
    if (!supabase || !csvImportRows.length || csvImportErrors.length) return;
    if (!window.confirm("Create " + csvImportRows.length + " student accounts? CSV passwords are used once for account creation and will not be saved in the import report.")) return;
    setCsvImportLoading(true); setCsvImportSummary(""); setStudentsError("");
    const { data, error } = await supabase.functions.invoke("student-auth", { body: { action: "bulk_create_students", students: csvImportRows } });
    if (error || !data?.ok) { setStudentsError(data?.message ?? "CSV import could not be completed."); setCsvImportLoading(false); return; }
    const results = Array.isArray(data.results) ? data.results : [];
    const success = results.filter((r:any)=>r.ok).length; const failed = results.length-success;
    setCsvImportSummary("Import finished: " + success + " successful, " + failed + " failed.");
    if (failed) { const failedRows=results.filter((r:any)=>!r.ok).map((r:any)=>[r.row,r.student_id,r.message]); const blob=new Blob(["row,student_id,error\n"+failedRows.map((r:any)=>r.map((v:any)=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n")],{type:"text/csv;charset=utf-8"}); const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download="boystribe-import-errors.csv";a.click();URL.revokeObjectURL(url); }
    const {data:updated,error:loadError}=await supabase.from("student_profiles").select("id, student_id, full_name, role, preferred_language, created_at, is_active").order("created_at",{ascending:false});
    if(loadError)setStudentsError("Import finished, but the student list refresh failed.");else setAdminStudents(updated??[]);
    if(success===csvImportRows.length){setCsvImportFile(null);setCsvImportRows([]);setCsvImportErrors([]);const input=document.getElementById("admin-student-csv") as HTMLInputElement|null;if(input)input.value="";}
    setCsvImportLoading(false);
  }
  function downloadStudentCsvTemplate() {
    const csv="full_name,student_id,email,password,preferred_language\nStudent One,BT001,student1@example.com,ChangeMe123,en\n";
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="boystribe-students-template.csv";a.click();URL.revokeObjectURL(url);
  }

  async function saveSettingsPatch(patch: Partial<Preferences>) {
    if (!supabase) { setNotice("Authentication configuration is missing."); return false; }
    if (settingsSaving) { setNotice("Please wait for the current setting to finish saving."); return false; }
    setSettingsSaving(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) { setNotice("Your session expired. Please sign in again."); return false; }
      const { data, error } = await supabase.from("student_profiles").update(patch).eq("id", authData.user.id).select("id").maybeSingle();
      if (error) { setNotice("Could not save this setting: " + error.message); return false; }
      if (!data) { setNotice("No profile row was updated. Check your account access and try again."); return false; }
      setPreferences(current => ({ ...current, ...patch }));
      setNotice("Setting saved successfully.");
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? "Save failed: " + error.message : "A network error occurred while saving. Please try again.");
      return false;
    } finally {
      setSettingsSaving(false);
    }
  }

  async function saveLanguageChoice(nextLanguage: Language) {
    if (!supabase || settingsSaving) { setNotice(settingsSaving ? "Please wait for the current setting to finish saving." : "Authentication configuration is missing."); return; }
    setSettingsSaving(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) { setNotice("Your session expired. Please sign in again."); return; }
      const { data, error } = await supabase.from("student_profiles").update({ preferred_language: nextLanguage.toLowerCase() }).eq("id", authData.user.id).select("id").maybeSingle();
      if (error) { setNotice("Could not save language: " + error.message); return; }
      if (!data) { setNotice("No profile row was updated. Check your account access and try again."); return; }
      setLanguage(nextLanguage);
      setStudentProfile(current => current ? { ...current, preferred_language: nextLanguage.toLowerCase() } : current);
      setNotice("Language saved successfully.");
    } catch (error) {
      setNotice(error instanceof Error ? "Save failed: " + error.message : "A network error occurred while saving language.");
    } finally {
      setSettingsSaving(false);
    }
  }


  useEffect(() => {
    if (screen !== "dashboard" || accountRole !== "master_admin" || !supabase) return;
    let active = true; setDeletionRequestsLoading(true);
    supabase.from("account_deletion_requests").select("id,user_id,student_id,full_name,reason,status,requested_at").eq("status","pending").order("requested_at",{ascending:false}).then(({data,error})=>{
      if(!active)return; if(error)setStudentsError("Could not load account deletion notifications."); else setAdminDeletionRequests(data??[]); setDeletionRequestsLoading(false);
    }); return ()=>{active=false;};
  },[screen,accountRole]);

  async function reviewAccountDeletion(request:{id:string}, action:"approve_account_deletion"|"reject_account_deletion"){
    if(!supabase)return; setDeletionReviewLoading(request.id); setStudentsError("");
    const {data,error}=await supabase.functions.invoke("student-auth",{body:{action,request_id:request.id}});
    if(error||!data?.ok){setStudentsError(data?.message??"Could not review account deletion request.");setDeletionReviewLoading("");return;}
    setNotice(data.message??"Deletion request reviewed.");
    const {data:pending,error:loadError}=await supabase.from("account_deletion_requests").select("id,user_id,student_id,full_name,reason,status,requested_at").eq("status","pending").order("requested_at",{ascending:false});
    if(loadError)setStudentsError("Action completed but notification list could not refresh.");else setAdminDeletionRequests(pending??[]);
    if(action==="approve_account_deletion"){const {data:students,error:studentErr}=await supabase.from("student_profiles").select("id, student_id, full_name, role, preferred_language, created_at, is_active").order("created_at",{ascending:false});if(!studentErr)setAdminStudents(students??[]);}
    setDeletionReviewLoading("");
  }
  async function submitAccountDeletionRequest() {
    if (!supabase) { setNotice("Authentication configuration is missing."); return; }
    setDeletionRequestLoading(true);
    const { data: authData } = await supabase.auth.getUser();
    const user = authData.user;
    if (!user || !studentProfile) { setDeletionRequestLoading(false); setNotice("Could not verify your account."); return; }
    const { data: existing } = await supabase.from("account_deletion_requests").select("id,status").eq("user_id", user.id).eq("status", "pending").maybeSingle();
    if (existing) { setDeletionRequestStatus("Your account deletion request is already pending admin review."); setDeletionRequestLoading(false); return; }
    const { error } = await supabase.from("account_deletion_requests").insert({ user_id: user.id, student_id: studentProfile.student_id, full_name: studentProfile.full_name, reason: deletionReason.trim() || null });
    setDeletionRequestLoading(false);
    if (error) { setNotice("Could not send deletion request. Please contact the administrator."); return; }
    setDeletionRequestStatus("Request sent to the administrator. Your account will be deleted immediately after admin approval.");
    setDeletionReason("");
  }

  async function handleSelfPasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selfNewPassword.length < 8) { setNotice("Password must be at least 8 characters."); return; }
    if (selfNewPassword !== selfConfirmPassword) { setNotice("Passwords do not match."); return; }
    if (!supabase) { setNotice("Authentication configuration is missing."); return; }
    setSelfPasswordLoading(true);
    setNotice("Updating your password...");
    const { error } = await supabase.auth.updateUser({ password: selfNewPassword });
    setSelfPasswordLoading(false);
    if (error) { setNotice(error.message); return; }
    setSelfNewPassword(""); setSelfConfirmPassword("");
    setNotice("Your password was changed successfully.");
  }
  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetEmail.trim()) {
      setNotice("Please enter your email address.");
      return;
    }
    setNotice("Sending password reset email...");
    const result = await sendPasswordResetEmail(resetEmail);
    setNotice(result.message);
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 6) {
      setNotice("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setNotice("Passwords do not match.");
      return;
    }
    setNotice("Updating password...");
    const result = await updateStudentPassword(newPassword);
    setNotice(result.message);
    if (result.ok) {
      setNewPassword("");
      setConfirmPassword("");
      setPassword("");
      setScreen("login");
      setNotice("Password updated successfully. Please sign in with your new password.");
    }
  }

  return (
    <main className={`${Capacitor.isNativePlatform() ? "app-shell native-app-shell" : "app-shell web-shell"}${isSessionRestoring ? " auth-restoring" : ""}`}>
      <header className="topbar">
        <button className="brand" onClick={() => { setScreen("home"); setNotice(""); }} aria-label="MYTRIBE home">
          <span className="brand-mark">B</span><span>MYTRIBE</span>
        </button>
        <div className="topbar-tools">{accountRole === "student" && screen === "dashboard" && <div className="student-actionbar"><button className="action-icon" aria-label="Open hostel options" title="Hostel" onClick={() => setActiveDashTab("hostel")}><Search size={18}/></button><button className="action-icon" aria-label="Open mess options" title="Mess" onClick={() => setActiveDashTab("mess")}><Users size={18}/></button><button className="action-icon" aria-label="Open account menu" title="Account" onClick={() => setActiveDashTab("account")}><MoreHorizontal size={18}/></button></div>}<div className="language-picker" aria-label="Choose language">
          <Languages size={16} />
          {(["EN", "MR", "HI"] as Language[]).map((lang) => (
            <button key={lang} className={language === lang ? "lang active" : "lang"} onClick={() => setLanguage(lang)}>{lang}</button>
          ))}
        </div></div>
      </header>

      {screen === "dashboard" ? (
        <section className="login-section">{accountRole === "master_admin" && <div className="login-card">
          <div className="login-mark"><ShieldCheck size={34} /></div>
          <div className="eyebrow">MYTRIBE ADMIN PORTAL</div>
          <h1>Admin Dashboard</h1>
          <p className="login-intro">Welcome{accountName ? ", " + accountName : ""}. You are signed in to your administrator account.</p>
          <div className="login-safety"><ShieldCheck size={16} /> Access is controlled by the role assigned securely in Supabase.</div>
          <button className="primary login-submit" type="button" onClick={async () => { if (supabase) await supabase.auth.signOut(); setAccountRole(null); setAccountName(""); setStudentId(""); setPassword(""); setScreen("home"); setNotice(""); }}>Sign out<ArrowRight size={18} /></button>
        </div>}

        {accountRole === "student" && <div className="student-workspace">
          <aside className="student-web-sidebar" aria-label="Web student navigation"><div className="sidebar-caption">STUDENT SPACE</div>
            {(["home","hostel","mess","study","account"] as const).map((tab) => <button key={tab} className={activeDashTab === tab ? "sidebar-nav-item active" : "sidebar-nav-item"} onClick={() => setActiveDashTab(tab)}>{tab === "home" ? <Home/> : tab === "hostel" ? <Search/> : tab === "mess" ? <Users/> : tab === "study" ? <BookOpen/> : <UserRound/>}<span>{tab === "home" ? "Home" : tab === "hostel" ? "Hostel" : tab === "mess" ? "Mess" : tab === "study" ? "Study Materials" : "Account"}</span></button>)}
            <div className="sidebar-footnote"><ShieldCheck size={15}/> Secure student access</div>
          </aside>
          <div className="student-main-content">
          {activeDashTab === "account" ? <div className="student-home-panel" style={{ textAlign: "left" }}>
          <div className="account-panel-heading"><div><div className="eyebrow">MY ACCOUNT</div><h2 style={{ marginTop: 8 }}>My Profile</h2></div><button className="account-settings-menu" type="button" aria-label="Open settings panel" title="Settings" onClick={() => setActiveDashTab("settings")}><Menu size={22}/><span>Settings</span></button></div>
          {profileLoading ? <p className="login-notice">Loading your profile...</p> : studentProfile ? <div className="account-identity-card"><div className="account-avatar"><UserRound size={28}/></div><div className="account-identity-main"><strong>{studentProfile.full_name || "Student"}</strong><span>Student account</span></div><div className="account-id-chip"><small>LOGIN ID</small><strong>{studentProfile.student_id}</strong></div></div> : null}
          {profileLoading ? null : studentProfile ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, margin: "18px 0" }}>
            <div><label>Full name</label><p style={{ marginTop: 6 }}>{studentProfile.full_name || "—"}</p></div><div><label>Login ID</label><p style={{ marginTop: 6 }}>{studentProfile.student_id}</p></div><div><label>Email</label><p style={{ marginTop: 6 }}>{studentProfile.email || "—"}</p></div><div><label>Preferred language</label><p style={{ marginTop: 6 }}>{studentProfile.preferred_language.toUpperCase()}</p></div><div><label>Account role</label><p style={{ marginTop: 6 }}>Student</p></div><div><label>Joined</label><p style={{ marginTop: 6 }}>{new Date(studentProfile.created_at).toLocaleDateString()}</p></div>
          </div> : <p className="login-notice">Profile details are not available right now.</p>}
          
        </div> : activeDashTab === "home" ? <div className="student-home-panel">
            <div className="student-home-heading"><div><div className="eyebrow">MYTRIBE STUDENT SPACE</div><h2>Your Student Dashboard</h2><p className="login-intro">Welcome{accountName ? ", " + accountName : ""}. Your student space is ready.</p></div><div className="student-welcome-mark"><GraduationCap size={30}/></div></div>
            <div className="module-status"><ShieldCheck size={17}/> Your account is securely connected.</div>
            <div className="student-home-grid">
              <button className="student-home-tile" onClick={() => setActiveDashTab("hostel")}><span className="tile-icon"><Search/></span><strong>Hostel</strong><small>Address, location, rent and student ratings</small><span className="tile-link">Explore hostels →</span></button>
              <button className="student-home-tile" onClick={() => setActiveDashTab("study")}><span className="tile-icon"><BookOpen/></span><strong>Study Materials</strong><small>Notes, PDFs and learning resources</small><span className="tile-link">Explore study →</span></button>
              <button className="student-home-tile" onClick={() => setActiveDashTab("mess")}><span className="tile-icon"><Users/></span><strong>Mess</strong><small>Monthly rates, food details, location and ratings</small><span className="tile-link">Explore mess options →</span></button>
              <button className="student-home-tile" onClick={() => setActiveDashTab("account")}><span className="tile-icon"><UserRound/></span><strong>My Account</strong><small>Profile and account settings</small><span className="tile-link">Open profile →</span></button>
              <div className="student-home-tile informational"><span className="tile-icon"><ShieldCheck/></span><strong>Student Support</strong><small>Helpful information and safe access</small><span className="tile-link">Coming in a future update</span></div>
              <div className="student-home-tile informational"><span className="tile-icon"><GraduationCap/></span><strong>Academic Overview</strong><small>Attendance, exams and events</small><span className="tile-link">Coming in a future update</span></div>
            </div>
            
          </div> : activeDashTab === "settings" ? <div className="student-settings-page"><div className="student-settings-heading"><div><div className="eyebrow">PREFERENCES</div><h2>Settings</h2><p className="login-intro">Customize your MYTRIBE student space.</p></div><div className="student-welcome-mark"><SlidersHorizontal size={28}/></div></div><section className="settings-group"><div className="settings-group-title"><Languages size={19}/><div><strong>Language</strong><small>Choose your preferred interface language</small></div></div><div className="settings-language-options">{(["EN","MR","HI"] as Language[]).map((lang) => <button key={lang} className={language === lang ? "settings-language active" : "settings-language"} onClick={() => saveLanguageChoice(lang)} disabled={settingsSaving}>{lang === "EN" ? "English" : lang === "MR" ? "मराठी" : "हिन्दी"}<span>{language === lang ? "Selected" : "Select"}</span></button>)}</div></section><section className="settings-group"><div className="settings-group-title"><UserRound size={19}/><div><strong>Bio & Personal Details</strong><small>Add a short introduction to your student profile</small></div></div><label htmlFor="student-bio">About me / Bio</label><textarea id="student-bio" rows={4} maxLength={300} value={preferences.bio} placeholder="Write a little about yourself (max 300 characters)" onChange={(e) => setPreferences(p => ({ ...p, bio: e.target.value }))} /><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",marginTop:10}}><small>{preferences.bio.length}/300 characters</small><button className="primary" type="button" disabled={settingsSaving} onClick={() => saveSettingsPatch({ bio: preferences.bio })}>{settingsSaving ? "Saving..." : "Save Bio"}</button></div></section>

<section className="settings-group"><div className="settings-group-title"><ShieldCheck size={19}/><div><strong>Privacy</strong><small>Control who can view your profile</small></div></div><select value={preferences.profile_visibility} onChange={(e) => saveSettingsPatch({profile_visibility:e.target.value as Preferences["profile_visibility"]})} disabled={settingsSaving}><option value="public">Public</option><option value="students">Only MYTRIBE students</option><option value="private">Private</option></select></section>
<section className="settings-group"><div className="settings-group-title"><Bell size={19}/><div><strong>Notification Preferences</strong><small>Choose the alerts you want to receive (preferences saved; live alerts connect later)</small></div></div>{(["notices","study","stay","email"] as const).map(k => <label key={k} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:"10px 0"}}>{k==="notices"?"Notices & announcements":k==="study"?"Study material updates":k==="stay"?"Stay & hostel updates":"Email notifications"}<input type="checkbox" checked={preferences.notification_preferences[k]} onChange={(e) => saveSettingsPatch({notification_preferences:{...preferences.notification_preferences,[k]:e.target.checked}})} disabled={settingsSaving} /></label>)}</section>
<section className="settings-group"><div className="settings-group-title"><ShieldCheck size={19}/><div><strong>Account & Security</strong><small>Account tools and protection</small></div></div><div className="settings-password-block"><h3>Change Password</h3><p className="login-intro">Keep password management in this single Settings panel. Use at least 8 characters.</p><form className="settings-password-form" onSubmit={handleSelfPasswordChange}><div className="password-field"><label htmlFor="self-new-password">New password</label><input id="self-new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={selfNewPassword} onChange={(event)=>setSelfNewPassword(event.target.value)}/></div><div className="password-field"><label htmlFor="self-confirm-password">Confirm new password</label><input id="self-confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={selfConfirmPassword} onChange={(event)=>setSelfConfirmPassword(event.target.value)}/></div><div className="password-submit-wrap"><button className="primary login-submit password-submit" type="submit" disabled={selfPasswordLoading}>{selfPasswordLoading?"Updating...":"Change Password"}<ArrowRight size={18}/></button></div></form></div><button className="settings-row-action" style={{marginTop:14}} onClick={async () => { if(supabase) await supabase.auth.signOut(); setAccountRole(null);setAccountName("");setStudentId("");setPassword("");setScreen("home");setNotice(""); }}><span><strong>Sign Out</strong><small>Sign out securely from this device</small></span><ArrowRight size={18}/></button></section>
<section className="settings-group"><div className="settings-group-title"><ShieldCheck size={19}/><div><strong>Delete Account</strong><small>Send a request to the MYTRIBE administrator</small></div></div><p className="settings-info-note">Your account will not be deleted on request. The admin must approve it; deletion is intended to happen immediately after approval.</p><label htmlFor="deletion-reason">Reason (optional)</label><textarea id="deletion-reason" rows={3} maxLength={500} value={deletionReason} onChange={(e)=>setDeletionReason(e.target.value)} placeholder="Tell us why you want to delete your account" />{deletionRequestStatus && <p className="login-notice" role="status">{deletionRequestStatus}</p>}<button className="secondary" type="button" disabled={deletionRequestLoading} onClick={submitAccountDeletionRequest} style={{marginTop:12}}>{deletionRequestLoading?"Sending request...":"Request Account Deletion"}</button></section></div> : activeDashTab === "hostel" ? <StayRoomModule role="student" kind="hostel" /> : activeDashTab === "mess" ? <StayRoomModule role="student" kind="mess" /> : <div className="login-card student-module-card" style={{ marginTop: 24, width: "100%" }}><div className="eyebrow">MYTRIBE STUDENT SPACE</div><h2 style={{marginTop:8}}>Learning Resources</h2><p className="login-intro">Access study materials, learning resources, and academic support here.</p><div className="module-status"><ShieldCheck size={17}/> This section is ready for its live data connection.</div></div>}
          </div>
          </div>}
        {accountRole === "student" && <nav className="student-bottom-nav" aria-label="Student navigation"><button className={activeDashTab === "home" ? "nav-item active" : "nav-item"} onClick={() => setActiveDashTab("home")}><Home/><span>Home</span></button><button className={activeDashTab === "hostel" ? "nav-item active" : "nav-item"} onClick={() => setActiveDashTab("hostel")}><Search/><span>Hostel</span></button><button className={activeDashTab === "mess" ? "nav-item active" : "nav-item"} onClick={() => setActiveDashTab("mess")}><Users/><span>Mess</span></button><button className={activeDashTab === "study" ? "nav-item active" : "nav-item"} onClick={() => setActiveDashTab("study")}><BookOpen/><span>Study</span></button><button className={activeDashTab === "account" ? "nav-item active" : "nav-item"} onClick={() => setActiveDashTab("account")}><UserRound/><span>Account</span></button></nav>}
        {accountRole === "master_admin" && <div className="login-card admin-dashboard-shell" style={{ marginTop: 24, width: "min(100%, 900px)" }}>
          <div className="eyebrow">ADMIN TOOLS</div>
          <NoticeModule role="master_admin" />
          <section aria-label="Account deletion notifications" style={{margin:"18px 0",padding:16,border:"1px solid var(--border,#ddd)",borderRadius:14,background:"var(--panel,#fff)",minWidth:0}}>
            <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}><Bell size={20}/><h2 style={{margin:0}}>Account Deletion Requests</h2><span style={{padding:"4px 10px",borderRadius:999,background:adminDeletionRequests.length?"#fff0d5":"var(--border,#ddd)",fontSize:13,fontWeight:700}}>{adminDeletionRequests.length} pending</span></div>
            <p style={{fontSize:13,lineHeight:1.6}}>Student accounts are not deleted until you approve. Approval deletes the Auth account immediately; Reject keeps the account active.</p>
            {deletionRequestsLoading?<p>Loading notifications…</p>:adminDeletionRequests.length===0?<p>No pending account deletion requests.</p>:<div style={{display:"grid",gap:10,marginTop:12}}>{adminDeletionRequests.map(req=><article key={req.id} style={{padding:12,border:"1px solid var(--border,#ddd)",borderRadius:12,minWidth:0,overflowWrap:"anywhere"}}><strong>{req.full_name||"Student"} · {req.student_id}</strong><p style={{margin:"6px 0",fontSize:13}}>Requested: {new Date(req.requested_at).toLocaleString()}</p><p style={{margin:"6px 0",fontSize:13}}>Reason: {req.reason||"Not provided"}</p><div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}><button type="button" className="primary" disabled={deletionReviewLoading===req.id} onClick={()=>{if(window.confirm("Approve and immediately delete this student account permanently?"))void reviewAccountDeletion(req,"approve_account_deletion");}}>{deletionReviewLoading===req.id?"Processing…":"Accept & Delete Account"}</button><button type="button" className="secondary" disabled={deletionReviewLoading===req.id} onClick={()=>void reviewAccountDeletion(req,"reject_account_deletion")}>Reject Request</button></div></article>)}</div>}
          </section>

          <StayRoomModule role="master_admin" kind="hostel" />
          <StayRoomModule role="master_admin" kind="mess" />

          <section aria-label="CSV student import center" style={{margin:"16px 0",padding:16,border:"1px solid var(--border,#ddd)",borderRadius:14,background:"var(--panel,#fff)",textAlign:"left"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h3 style={{margin:"0 0 5px"}}>Student CSV Import Center</h3><p className="login-intro" style={{margin:0}}>Bulk create up to 50 student accounts at a time. Preview and validation happen before import.</p></div><FileSpreadsheet size={26}/></div>
            <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",marginTop:14}}><label htmlFor="admin-student-csv" className="secondary" style={{display:"inline-flex",alignItems:"center",gap:8,padding:"10px 14px",borderRadius:10,cursor:"pointer"}}><FileUp size={17}/> Choose CSV file</label><input id="admin-student-csv" type="file" accept=".csv,text/csv" onChange={handleCsvFileChange} style={{position:"absolute",width:1,height:1,opacity:0,pointerEvents:"none"}}/><button type="button" className="secondary" onClick={downloadStudentCsvTemplate}><Download size={16}/> Download template</button>{csvImportFile&&<span style={{fontSize:13}}>{csvImportFile.name} · {csvImportRows.length} rows</span>}</div>
            {csvImportErrors.length>0&&<div role="alert" style={{marginTop:12,padding:10,borderRadius:9,background:"#fff1f2",color:"#9f1239"}}><strong>Fix these CSV issues:</strong><ul style={{margin:"6px 0 0",paddingLeft:20}}>{csvImportErrors.slice(0,12).map((e,i)=><li key={i}>{e}</li>)}</ul>{csvImportErrors.length>12&&<small>And {csvImportErrors.length-12} more issues.</small>}</div>}
            {csvImportRows.length>0&&csvImportErrors.length===0&&<><div style={{marginTop:12,overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr>{["Name","Login ID","Email","Language"].map(h=><th key={h} style={{padding:8,textAlign:"left",borderBottom:"1px solid var(--border,#ddd)"}}>{h}</th>)}</tr></thead><tbody>{csvImportRows.slice(0,8).map((r,i)=><tr key={i}>{[r.full_name,r.student_id,r.email,r.preferred_language].map((v,j)=><td key={j} style={{padding:8,borderBottom:"1px solid var(--border,#eee)"}}>{v}</td>)}</tr>)}</tbody></table></div><p style={{fontSize:12,margin:"8px 0"}}>{csvImportRows.length>8?"Showing 8 of "+csvImportRows.length+" rows.":"Previewing "+csvImportRows.length+" rows."} Passwords are intentionally hidden in preview.</p><button className="primary" type="button" disabled={csvImportLoading} onClick={handleCsvImport}>{csvImportLoading?"Importing accounts…":"Confirm Import · "+csvImportRows.length+" students"}<ArrowRight size={17}/></button></>}
            {csvImportSummary&&<p role="status" className="login-notice" style={{marginTop:10}}>{csvImportSummary}</p>}
          </section>

          <h2 style={{ marginTop: 8 }}>Student Management</h2>
          <p className="login-intro">Review student accounts and their assigned Login IDs.</p>
          <form onSubmit={handleCreateStudent} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, margin: "20px 0", textAlign: "left" }}>
            <div><label htmlFor="new-student-name">Student full name</label><input id="new-student-name" required maxLength={120} value={newStudentName} onChange={(event) => setNewStudentName(event.target.value)} placeholder="Full name" /></div>
            <div><label htmlFor="new-student-id">Student Login ID</label><input id="new-student-id" required maxLength={80} value={newStudentId} onChange={(event) => setNewStudentId(event.target.value)} placeholder="Unique Login ID" /></div>
            <div><label htmlFor="new-student-email">Student email</label><input id="new-student-email" type="email" required value={newStudentEmail} onChange={(event) => setNewStudentEmail(event.target.value)} placeholder="student@example.com" /></div>
            <div><label htmlFor="new-student-password">Initial password (8+ chars)</label><input id="new-student-password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={newStudentPassword} onChange={(event) => setNewStudentPassword(event.target.value)} placeholder="Set initial password" /></div>
            <div><label htmlFor="new-student-language">Preferred language</label><select id="new-student-language" value={newStudentLanguage} onChange={(event) => setNewStudentLanguage(event.target.value)}><option value="en">English</option><option value="mr">Marathi</option><option value="hi">Hindi</option></select></div>
            <div style={{ display: "flex", alignItems: "end" }}><button className="primary login-submit" type="submit" disabled={creatingStudent}>{creatingStudent ? "Creating account..." : "Add Student"}<ArrowRight size={18} /></button></div>
          </form>
          {studentsError && <p className="login-notice" role="alert">{studentsError}</p>}
          {notice && <p className="login-notice" role="status">{notice}</p>}
 
          {editingStudentId && <form onSubmit={handleEditStudent} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, margin: "16px 0", padding: 16, border: "1px solid var(--border, #ddd)", borderRadius: 12, textAlign: "left" }}>
            <h3 style={{ gridColumn: "1 / -1", margin: 0 }}>Edit student details</h3>
            <div><label htmlFor="edit-student-name">Full name</label><input id="edit-student-name" required maxLength={120} value={editStudentName} onChange={(event) => setEditStudentName(event.target.value)} /></div>
            <div><label htmlFor="edit-student-login">Login ID</label><input id="edit-student-login" required maxLength={80} value={editStudentLoginId} onChange={(event) => setEditStudentLoginId(event.target.value)} /></div>
            <div><label htmlFor="edit-student-language">Language</label><select id="edit-student-language" value={editStudentLanguage} onChange={(event) => setEditStudentLanguage(event.target.value)}><option value="en">English</option><option value="mr">Marathi</option><option value="hi">Hindi</option></select></div>
            <div style={{ display: "flex", gap: 8, alignItems: "end" }}><button className="primary" type="submit" disabled={studentActionLoading === editingStudentId}>{studentActionLoading === editingStudentId ? "Saving..." : "Save changes"}</button><button className="secondary" type="button" onClick={() => setEditingStudentId("")}>Cancel</button></div>
          </form>}
          {studentPasswordTarget && <form onSubmit={handleAdminPasswordChange} style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "16px 0", padding: 16, border: "1px solid var(--border, #ddd)", borderRadius: 12, textAlign: "left" }}>
            <div style={{ flex: "1 1 220px" }}><label htmlFor="admin-student-new-password">New password (8+ chars)</label><input id="admin-student-new-password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" value={adminNewPassword} onChange={(event) => setAdminNewPassword(event.target.value)} /></div>
            <button className="primary" type="submit" disabled={studentActionLoading === studentPasswordTarget}>{studentActionLoading === studentPasswordTarget ? "Updating..." : "Update password"}</button>
            <button className="secondary" type="button" onClick={() => { setStudentPasswordTarget(""); setAdminNewPassword(""); }}>Cancel</button>
          </form>}
          {studentsLoading ? <p className="login-notice">Loading student records...</p> : studentsError ? <p className="login-notice" role="alert">{studentsError}</p> : adminStudents.length === 0 ? <p className="login-notice">No student profiles found yet.</p> : <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead><tr>{["Full name", "Login ID", "Role", "Language", "Status", "Created", "Actions"].map((heading) => <th key={heading} style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #ddd)" }}>{heading}</th>)}</tr></thead>
              <tbody>{adminStudents.map((student) => <tr key={student.id}>
                <td style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #eee)" }}>{student.full_name || "—"}</td>
                <td style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #eee)" }}>{student.student_id || "—"}</td>
                <td style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #eee)" }}>{student.role}</td>
                <td style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #eee)" }}>{student.preferred_language.toUpperCase()}</td>
                <td style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #eee)" }}>{student.is_active ? "Active" : "Inactive"}</td>
                <td style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #eee)" }}>{new Date(student.created_at).toLocaleDateString()}</td>
                <td style={{ padding: "12px 8px", borderBottom: "1px solid var(--border, #eee)", minWidth: 260 }}><div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}><button className="secondary" type="button" onClick={() => { setEditingStudentId(student.id); setEditStudentName(student.full_name ?? ""); setEditStudentLoginId(student.student_id); setEditStudentLanguage(student.preferred_language); setStudentPasswordTarget(""); }}>Edit</button><button className="secondary" type="button" onClick={() => { setStudentPasswordTarget(student.id); setAdminNewPassword(""); setEditingStudentId(""); }}>Change password</button><button className="secondary" type="button" disabled={studentActionLoading === student.id} onClick={() => handleStudentStatus(student, !student.is_active)}>{student.is_active ? "Deactivate" : "Activate"}</button></div></td>
              </tr>)}</tbody>
            </table>
          </div>}
          <button className="secondary" type="button" style={{ marginTop: 16 }} onClick={() => { setStudentsLoading(true); setStudentsError(""); supabase?.from("student_profiles").select("id, student_id, full_name, role, preferred_language, created_at, is_active").order("created_at", { ascending: false }).then(({ data, error }) => { if (error) setStudentsError("Could not load student profiles."); else setAdminStudents(data ?? []); setStudentsLoading(false); }); }}>Refresh student list</button>
        </div>}
        </section>
      ) : screen === "register" ? (
        <section className="login-section">
          <button className="back-link" onClick={() => { setScreen("login"); setNotice(""); }}><ArrowLeft size={16} /> Back to sign in</button>
          <div className="login-card">
            <div className="login-mark"><GraduationCap size={34} /></div>
            <div className="eyebrow">MYTRIBE STUDENT REGISTRATION</div>
            <h1>Create your account</h1>
            <p className="login-intro">Register free to join MYTRIBE. Use a unique Login ID and a valid email address.</p>
            <form onSubmit={handleRegisterStudent}>
              <label htmlFor="register-full-name">Full name</label>
              <input id="register-full-name" autoComplete="name" required minLength={2} maxLength={120} value={newStudentName} onChange={(event) => setNewStudentName(event.target.value)} placeholder="Enter your full name" />
              <label htmlFor="register-login-id">Create Login ID</label>
              <input id="register-login-id" autoComplete="username" required minLength={3} maxLength={80} pattern="[A-Za-z0-9._-]+" value={newStudentId} onChange={(event) => setNewStudentId(event.target.value.toUpperCase())} placeholder="Example: STUDENT2026" />
              <p style={{margin:"-5px 0 8px",fontSize:12,opacity:.75}}>Login ID must be unique. Letters, numbers, dot, underscore and hyphen allowed.</p>
              <label htmlFor="register-email">Email address</label>
              <input id="register-email" type="email" autoComplete="email" required maxLength={254} value={newStudentEmail} onChange={(event) => setNewStudentEmail(event.target.value)} placeholder="Your email for verification" />
              <label htmlFor="register-language">Preferred language</label>
              <select id="register-language" value={newStudentLanguage} onChange={(event) => setNewStudentLanguage(event.target.value)}><option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिन्दी</option></select>
              <label htmlFor="register-password">Create password</label>
              <input id="register-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={newStudentPassword} onChange={(event) => setNewStudentPassword(event.target.value)} placeholder="At least 8 characters" />
              <label htmlFor="register-confirm-password">Confirm password</label>
              <input id="register-confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter the same password again" />
              <p className="login-notice" role="note">Self-registration is temporarily paused while age-appropriate and guardian-consent safety checks are being prepared. Please contact the administrator for access.</p><button className="primary login-submit" type="submit" disabled={true}>Registration paused for safety</button>
            </form>
            {notice && <p className="login-notice" role="status">{notice}</p>}
            <button type="button" className="back-link" onClick={() => { setScreen("login"); setNotice(""); }}>Already registered? Sign in</button>
          </div>
        </section>
      ) : screen === "login" ? (
        <section className="login-section">
          <button className="back-link" onClick={() => { setScreen("home"); setNotice(""); }}><ArrowLeft size={16} /> {t.back}</button>
          <div className="login-card">
            <div className="login-mark"><GraduationCap size={34} /></div>
            <div className="eyebrow">MYTRIBE SECURE PORTAL</div>
            <h1>{t.loginTitle}</h1>
            <p className="login-intro">{t.loginIntro}</p>\n            <button type="button" className="secondary" style={{width:"100%",marginBottom:14}} onClick={() => { setScreen("register"); setNotice(""); }}>New student? Register free</button>
            <form onSubmit={handleLogin}>
              <label htmlFor="login-id">{t.studentId}</label>
              <input id="login-id" autoComplete="username" value={studentId} onChange={(event) => setStudentId(event.target.value)} placeholder={t.enterId} />
              <label htmlFor="login-password">{t.password}</label>
              <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t.enterPassword} />
              <button className="primary login-submit" type="submit">{t.signIn}<ArrowRight size={18} /></button>
            </form>
            <button type="button" className="back-link" onClick={() => { setScreen("forgot"); setNotice(""); }}>Forgot password?</button>
            {notice && <p className="login-notice" role="status">{notice}</p>}
            <div className="login-safety"><ShieldCheck size={16} /> {t.demoNotice}</div>
          </div>
        </section>
      ) : screen === "forgot" ? (
        <section className="login-section">
          <button className="back-link" onClick={() => { setScreen("login"); setNotice(""); }}><ArrowLeft size={16} /> Back to sign in</button>
          <div className="login-card">
            <div className="login-mark"><ShieldCheck size={34} /></div>
            <div className="eyebrow">MYTRIBE ACCOUNT</div>
            <h1>Reset your password</h1>
            <p className="login-intro">Enter the email address connected to your student account. We will send you a recovery link.</p>
            <form onSubmit={handleForgotPassword}>
              <label htmlFor="reset-email">Email address</label>
              <input id="reset-email" type="email" autoComplete="email" required value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} placeholder="Enter your email address" />
              <button className="primary login-submit" type="submit">Send recovery link<ArrowRight size={18} /></button>
            </form>
            {notice && <p className="login-notice" role="status">{notice}</p>}
          </div>
        </section>
      ) : screen === "reset" ? (
        <section className="login-section">
          <div className="login-card">
            <div className="login-mark"><ShieldCheck size={34} /></div>
            <div className="eyebrow">MYTRIBE ACCOUNT</div>
            <h1>Choose a new password</h1>
            <p className="login-intro">Enter your new password below.</p>
            <form onSubmit={handleResetPassword}>
              <label htmlFor="new-password">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" required minLength={6} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 6 characters" />
              <label htmlFor="confirm-password">Confirm new password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" required minLength={6} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter new password" />
              <button className="primary login-submit" type="submit">Update password<ArrowRight size={18} /></button>
            </form>
            {notice && <p className="login-notice" role="status">{notice}</p>}
          </div>
        </section>
      ) : (
        <>
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><span className="pulse" /> COMMUNITY • CONNECTION • GROWTH</div>
              <h1>FIND YOUR TRIBE.<br /><span>BUILD YOUR CREW.</span></h1>
              <h2>{t.tagline}</h2>
              <p>{t.intro}</p>
              <div className="hero-actions">
                <button className="primary" onClick={() => { setScreen("login"); setNotice(""); }}>{t.login}<ArrowRight size={18} /></button>
                <button className="secondary" onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}>{t.explore}</button>
              </div>
              <div className="trust-line"><ShieldCheck size={16} /> Built with student safety in mind</div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="core"><GraduationCap size={76} strokeWidth={1.4} /></div>
              <div className="float-card card-top"><Users size={20} /><span>Community</span><b>01</b></div>
              <div className="float-card card-bottom"><BookOpen size={20} /><span>Daily Life</span><b>02</b></div>
              <div className="spark spark-a">✦</div><div className="spark spark-b">✧</div>
            </div>
          </section>
          <section id="features" className="features">
            <div className="section-heading"><span>THE MYTRIBE STUDENT LIFE EXPERIENCE</span><h2>{t.community}</h2></div>
            <div className="feature-grid">
              <article className="feature"><div className="feature-icon purple"><Users /></div><h3>{t.connect}</h3><p>Meet your community. Community messaging is disabled at launch.</p><span className="feature-number">01</span></article>
              <article className="feature"><div className="feature-icon blue"><BookOpen /></div><h3>{t.learning}</h3><p>Find everyday services, food, accommodation, and city guidance.</p><span className="feature-number">02</span></article>
              <article className="feature"><div className="feature-icon green"><ShieldCheck /></div><h3>{t.secure}</h3><p>Privacy controls, reporting, and safety-first design are priorities.</p><span className="feature-number">03</span></article>
            </div>
          </section>
        </>
      )}
      <footer><span className="brand-mark small">B</span><span>MYTRIBE</span><span className="footer-note">{t.note}</span></footer>
    </main>
  );
}
