import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BedDouble, Bell, BookOpen, GraduationCap, House, Languages, MapPin, MoreHorizontal, ShieldCheck, Users, UserRound, Settings, CircleHelp, LogOut } from "lucide-react";
import {
  signInWithStudentId,
  sendPasswordResetEmail,
  updateStudentPassword,
} from "./lib/studentAuth";
import { supabase } from "./lib/supabase";

type Language = "EN" | "MR" | "HI";
type Screen = "home" | "login" | "forgot" | "reset" | "dashboard";
type StayListing = { id: string; owner_id: string; listing_type: "room" | "pg" | "hostel" | "roommate_space"; title: string; city: string; area: string; monthly_rent: number; deposit: number; sharing_capacity: number; available_beds: number; description: string; contact_phone: string; no_broker: boolean; food_available: boolean; wifi_available: boolean; created_at: string };

const copy = {
  EN: {
    tagline: "Learn. Connect. Grow.",
    intro: "Your student community, your space to learn, connect, and move forward.",
    login: "Login", explore: "Explore", community: "A community built for students",
    learning: "Learning resources", connect: "Connect with your tribe", secure: "A safer student space",
    note: "Foundation preview — authentication and student features will be added in upcoming phases.",
    studentId: "Login ID", password: "Password", enterId: "Enter your Login ID", enterPassword: "Enter your password",
    signIn: "Sign in", back: "Back to home", loginTitle: "Welcome back", loginIntro: "Sign in to your account.",
    demoNotice: "Secure sign-in. Your dashboard opens according to your assigned account role.",
    required: "Please enter your Student ID and password."
  },
  MR: {
    tagline: "शिका. जोडा. प्रगती करा.",
    intro: "शिकण्यासाठी, जोडण्यासाठी आणि पुढे जाण्यासाठी विद्यार्थ्यांचे आपले व्यासपीठ.",
    login: "लॉगिन", explore: "समुदाय पाहा", community: "विद्यार्थ्यांसाठी समुदाय",
    learning: "अभ्यास साहित्य", connect: "आपल्या मित्रांशी जोडा", secure: "सुरक्षित विद्यार्थी व्यासपीठ",
    note: "प्रारंभिक preview — लॉगिन आणि विद्यार्थी सुविधा पुढील टप्प्यांत जोडल्या जातील.",
    studentId: "Login ID", password: "पासवर्ड", enterId: "Login ID टाका", enterPassword: "पासवर्ड टाका",
    signIn: "लॉगिन करा", back: "मुख्य पृष्ठावर परत", loginTitle: "पुन्हा स्वागत आहे", loginIntro: "आपल्या खात्यात लॉगिन करा.",
    demoNotice: "सुरक्षित लॉगिन. तुमच्या खात्याच्या भूमिकेनुसार dashboard उघडेल.",
    required: "कृपया विद्यार्थी ID आणि पासवर्ड टाका."
  },
  HI: {
    tagline: "सीखें. जुड़ें. बढ़ें.",
    intro: "सीखने, जुड़ने और आगे बढ़ने के लिए छात्रों का अपना मंच.",
    login: "लॉगिन", explore: "समुदाय देखें", community: "छात्रों के लिए समुदाय",
    learning: "अध्ययन सामग्री", connect: "अपने साथियों से जुड़ें", secure: "सुरक्षित छात्र मंच",
    note: "प्रारंभिक preview — लॉगिन और छात्र सुविधाएँ अगले चरणों में जोड़ी जाएँगी.",
    studentId: "Login ID", password: "पासवर्ड", enterId: "अपनी Login ID डालें", enterPassword: "अपना पासवर्ड डालें",
    signIn: "साइन इन", back: "होम पर वापस", loginTitle: "फिर से स्वागत है", loginIntro: "अपने स्पेस में साइन इन करें.",
    demoNotice: "सुरक्षित लॉगिन. आपके account role के अनुसार dashboard खुलेगा.",
    required: "कृपया स्टूडेंट ID और पासवर्ड दर्ज करें."
  },
};

export default function App() {
  const [language, setLanguage] = useState<Language>("EN");
  const [screen, setScreen] = useState<Screen>("home");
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
  const [currentAuthUserId, setCurrentAuthUserId] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [selfNewPassword, setSelfNewPassword] = useState("");
  const [selfConfirmPassword, setSelfConfirmPassword] = useState("");
  const [selfPasswordLoading, setSelfPasswordLoading] = useState(false);
  const [adminNotices, setAdminNotices] = useState<Array<{id:string; title:string; body:string; is_published:boolean; created_at:string}>>([]);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [noticeSaving, setNoticeSaving] = useState(false);
  const [studentTab, setStudentTab] = useState<"home" | "notices" | "stay" | "study" | "profile">("home");
  const [stayListings, setStayListings] = useState<StayListing[]>([]);
  const [stayLoading, setStayLoading] = useState(false);
  const [stayError, setStayError] = useState("");
  const [stayCity, setStayCity] = useState("");
  const [stayArea, setStayArea] = useState("");
  const [stayMaxRent, setStayMaxRent] = useState("");
  const [stayType, setStayType] = useState("all");
  const [stayFormOpen, setStayFormOpen] = useState(false);
  const [stayTitle, setStayTitle] = useState("");
  const [stayListingType, setStayListingType] = useState<StayListing["listing_type"]>("room");
  const [stayFormCity, setStayFormCity] = useState("");
  const [stayFormArea, setStayFormArea] = useState("");
  const [stayRent, setStayRent] = useState("");
  const [stayDeposit, setStayDeposit] = useState("0");
  const [stayBeds, setStayBeds] = useState("1");
  const [stayDescription, setStayDescription] = useState("");
  const [stayPhone, setStayPhone] = useState("");
  const [stayNoBroker, setStayNoBroker] = useState(true);
  const [stayFood, setStayFood] = useState(false);
  const [stayWifi, setStayWifi] = useState(false);
  const [staySaving, setStaySaving] = useState(false);
  const [stayRequestMessages, setStayRequestMessages] = useState<Record<string, string>>({});
  const [stayRequesting, setStayRequesting] = useState("");
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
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
      setCurrentAuthUserId(authData.user.id);
      const { data, error } = await client.from("student_profiles").select("student_id, full_name, email, preferred_language, created_at").eq("id", authData.user.id).maybeSingle();
      if (!active) return;
      if (error || !data) setNotice("Could not load your profile details.");
      else setStudentProfile(data);
      setProfileLoading(false);
    });
    return () => { active = false; };
  }, [screen, accountRole]);
  useEffect(() => {
    if (screen !== "dashboard" || !accountRole || !supabase) return;
    let active = true;
    const query = supabase.from("boystribe_notices").select("id, title, body, is_published, created_at").order("created_at", { ascending: false });
    (accountRole === "student" ? query.eq("is_published", true) : query).then(({ data, error }) => {
      if (!active) return;
      if (error) setNotice("Could not load announcements.");
      else setAdminNotices(data ?? []);
    });
    return () => { active = false; };
  }, [screen, accountRole]);

  useEffect(() => {
    if (screen !== "dashboard" || accountRole !== "student" || studentTab !== "stay" || !supabase) return;
    let active = true;
    setStayLoading(true);
    setStayError("");
    supabase.from("boystribe_stay_listings").select("id, owner_id, listing_type, title, city, area, monthly_rent, deposit, sharing_capacity, available_beds, description, contact_phone, no_broker, food_available, wifi_available, created_at").eq("is_published", true).order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setStayError("Room listings load होत नाहीत. कृपया पुन्हा प्रयत्न करा.");
        else setStayListings((data ?? []) as StayListing[]);
        setStayLoading(false);
      });
    return () => { active = false; };
  }, [screen, accountRole, studentTab]);

  async function handleCreateStayListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setStayError("Supabase configuration उपलब्ध नाही."); return; }
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) { setStayError("Listing टाकण्यासाठी पुन्हा login करा."); return; }
    setStaySaving(true); setStayError("");
    const payload = { owner_id: authData.user.id, listing_type: stayListingType, title: stayTitle.trim(), city: stayFormCity.trim(), area: stayFormArea.trim(), monthly_rent: Number(stayRent), deposit: Number(stayDeposit || 0), sharing_capacity: Number(stayBeds), available_beds: Number(stayBeds), description: stayDescription.trim(), contact_phone: stayPhone.trim(), no_broker: stayNoBroker, food_available: stayFood, wifi_available: stayWifi, is_published: true };
    const { error } = await supabase.from("boystribe_stay_listings").insert(payload);
    if (error) setStayError(error.message.includes("row-level security") ? "Listing प्रकाशित करण्याची permission नाही." : "Listing प्रकाशित झाली नाही. सर्व माहिती तपासा.");
    else {
      setStayTitle(""); setStayFormCity(""); setStayFormArea(""); setStayRent(""); setStayDeposit("0"); setStayBeds("1"); setStayDescription(""); setStayPhone(""); setStayNoBroker(true); setStayFood(false); setStayWifi(false); setStayFormOpen(false);
      setStayError("तुमची Room / PG listing प्रकाशित झाली!");
      const { data } = await supabase.from("boystribe_stay_listings").select("id, owner_id, listing_type, title, city, area, monthly_rent, deposit, sharing_capacity, available_beds, description, contact_phone, no_broker, food_available, wifi_available, created_at").eq("is_published", true).order("created_at", { ascending: false });
      setStayListings((data ?? []) as StayListing[]);
    }
    setStaySaving(false);
  }

  async function handleStayRequest(listingId: string) {
    if (!supabase) return;
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) { setStayError("Request पाठवण्यासाठी login करा."); return; }
    setStayRequesting(listingId); setStayError("");
    const { error } = await supabase.from("boystribe_stay_requests").insert({ listing_id: listingId, requester_id: authData.user.id, message: (stayRequestMessages[listingId] ?? "").trim() });
    if (error) setStayError(error.code === "23505" ? "या listing साठी Request आधीच पाठवली आहे." : "Request पाठवता आली नाही. पुन्हा प्रयत्न करा.");
    else setStayError("Room join request पाठवली. Owner response ची वाट पाहा.");
    setStayRequesting("");
  }

  async function handleCreateNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !noticeTitle.trim() || !noticeBody.trim()) return;
    setNoticeSaving(true);
    const { error } = await supabase.from("boystribe_notices").insert({ title: noticeTitle.trim(), body: noticeBody.trim(), is_published: true });
    if (error) setNotice("Could not publish notice. Please try again.");
    else {
      setNoticeTitle(""); setNoticeBody(""); setNotice("Notice published successfully.");
      const { data } = await supabase.from("boystribe_notices").select("id, title, body, is_published, created_at").order("created_at", { ascending: false });
      setAdminNotices(data ?? []);
    }
    setNoticeSaving(false);
  }

  async function handleDeleteNotice(id: string) {
    if (!supabase) return;
    const { error } = await supabase.from("boystribe_notices").delete().eq("id", id);
    if (error) setNotice("Could not delete notice.");
    else setAdminNotices((items) => items.filter((item) => item.id !== id));
  }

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
    const { data: profile, error: profileError } = await supabase.from('student_profiles').select('role, full_name').eq('id', authData.user.id).maybeSingle();
    if (profileError || !profile || (profile.role !== 'student' && profile.role !== 'master_admin')) { await supabase.auth.signOut(); setNotice('Your account role is not configured. Please contact the administrator.'); return; }
    setAccountRole(profile.role);
    setAccountName(profile.full_name ?? '');
    setNotice('');
    setScreen('dashboard');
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
    <main className="app-shell">
      <header className="topbar">
        <div className="language-picker" aria-label="Choose language">
          <Languages size={16} />
          {(["EN", "MR", "HI"] as Language[]).map((lang) => (
            <button key={lang} className={language === lang ? "lang active" : "lang"} onClick={() => setLanguage(lang)}>{lang}</button>
          ))}
        </div>
      </header>

      {screen === "dashboard" ? (
        <section className={`login-section ${accountRole === "student" ? "student-app student-tab-" + studentTab : "admin-app"}`}><div className="login-card dashboard-account-card">
          <div className="login-mark">{accountRole === "master_admin" ? <ShieldCheck size={34} /> : <GraduationCap size={34} />}</div>
          <div className="dashboard-account-copy"><div className="eyebrow">{accountRole === "master_admin" ? "ADMIN PORTAL" : "STUDENT PORTAL"}</div>
          <h1>{accountRole === "master_admin" ? "Admin Dashboard" : "Student Dashboard"}</h1>
          <p className="login-intro">Welcome{accountName ? ", " + accountName : ""}. You are signed in to your {accountRole === "master_admin" ? "administrator" : "student"} account.</p></div>
          <div className="login-safety"><ShieldCheck size={16} /> Access is controlled by the role assigned securely in Supabase.</div>
          <button className="primary login-submit" type="button" onClick={async () => { if (supabase) await supabase.auth.signOut(); setAccountRole(null); setAccountName(""); setStudentId(""); setPassword(""); setScreen("home"); setNotice(""); }}>Sign out<ArrowRight size={18} /></button>
        </div>

        {accountRole === "student" && <div className="login-card student-panel student-home-panel" style={{ marginTop: 24, width: "min(100%, 900px)", textAlign: "left" }}>
          <div className="eyebrow">STUDENT HOME</div>
          <h2 style={{ marginTop: 8 }}>Welcome, {accountName || "Student"}!</h2>
          <p className="login-intro">Welcome to your student dashboard. Your learning space starts here.</p>
          {profileLoading ? <p className="login-notice">Loading your account details...</p> : studentProfile ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, margin: "18px 0" }}>
            <div><label>Student Login ID</label><p style={{ marginTop: 6 }}>{studentProfile.student_id}</p></div>
            <div><label>Account name</label><p style={{ marginTop: 6 }}>{studentProfile.full_name || "Student"}</p></div>
          </div> : <p className="login-notice">Your account details are loading or unavailable.</p>}
          <div style={{ borderTop: "1px solid var(--border, #ddd)", paddingTop: 18, marginTop: 8 }}>
            <div className="eyebrow">NOTICES</div>
            <h3 style={{ marginTop: 8 }}>Today's Notices</h3>
            {adminNotices.length === 0 ? <p className="login-intro">No notices yet. New announcements from your admin will appear here.</p> : <div style={{ display: "grid", gap: 12, marginTop: 14 }}>{adminNotices.map((item) => <article key={item.id} style={{ padding: 14, border: "1px solid var(--border, #ddd)", borderRadius: 12 }}><h4 style={{ margin: "0 0 8px" }}>{item.title}</h4><p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{item.body}</p><p className="login-intro" style={{ marginTop: 8, fontSize: 12 }}>{new Date(item.created_at).toLocaleString()}</p></article>)}</div>}
          </div>
        </div>}
        {accountRole === "student" && <div className="login-card student-panel student-profile-panel" style={{ marginTop: 24, width: "min(100%, 900px)", textAlign: "left" }}>
          <div className="eyebrow">MY ACCOUNT</div>
          <h2 style={{ marginTop: 8 }}>My Profile</h2>
          {profileLoading ? <p className="login-notice">Loading your profile...</p> : studentProfile ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, margin: "18px 0" }}>
            <div><label>Full name</label><p style={{ marginTop: 6 }}>{studentProfile.full_name || "—"}</p></div>
            <div><label>Login ID</label><p style={{ marginTop: 6 }}>{studentProfile.student_id}</p></div>
            <div><label>Email</label><p style={{ marginTop: 6 }}>{studentProfile.email || "—"}</p></div>
            <div><label>Preferred language</label><p style={{ marginTop: 6 }}>{studentProfile.preferred_language.toUpperCase()}</p></div>
            <div><label>Account role</label><p style={{ marginTop: 6 }}>Student</p></div>
            <div><label>Joined</label><p style={{ marginTop: 6 }}>{new Date(studentProfile.created_at).toLocaleDateString()}</p></div>
          </div> : <p className="login-notice">Profile details are not available right now.</p>}
          <div style={{ borderTop: "1px solid var(--border, #ddd)", paddingTop: 18, marginTop: 8 }}>
            <h3>Change my password</h3>
            <p className="login-intro">Choose a new password with at least 8 characters.</p>
            <form onSubmit={handleSelfPasswordChange} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div><label htmlFor="self-new-password">New password</label><input id="self-new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={selfNewPassword} onChange={(event) => setSelfNewPassword(event.target.value)} /></div>
              <div><label htmlFor="self-confirm-password">Confirm new password</label><input id="self-confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={selfConfirmPassword} onChange={(event) => setSelfConfirmPassword(event.target.value)} /></div>
              <div style={{ display: "flex", alignItems: "end" }}><button className="primary login-submit" type="submit" disabled={selfPasswordLoading}>{selfPasswordLoading ? "Updating..." : "Change password"}<ArrowRight size={18} /></button></div>
            </form>
          </div>
        </div>}
        {accountRole === "student" && <div className="login-card student-panel student-stay-panel" style={{ marginTop: 20, width: "min(100%, 900px)", textAlign: "left" }}>
          {studentTab === "stay" && <>
            <div className="eyebrow">STAY</div>
            <h2 style={{ marginTop: 8 }}>Room, PG & Roommate Finder</h2>
            <p className="login-intro">नवीन शहरात राहण्यासाठी जागा शोधा. Broker शिवाय Student sharing आणि PG listings पाहा.</p>
            <button type="button" className="primary login-submit" onClick={() => setStayFormOpen((open) => !open)}><BedDouble size={18} /> {stayFormOpen ? "Close listing form" : "Add Room / PG"}</button>
            {stayFormOpen && <form onSubmit={handleCreateStayListing} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, margin: "18px 0", padding: 16, border: "1px solid var(--border, #ddd)", borderRadius: 12 }}>
              <div><label htmlFor="stay-title">Listing title</label><input id="stay-title" required minLength={5} maxLength={120} value={stayTitle} onChange={(e) => setStayTitle(e.target.value)} placeholder="e.g. One bed available in shared room" /></div>
              <div><label htmlFor="stay-kind">Type</label><select id="stay-kind" value={stayListingType} onChange={(e) => setStayListingType(e.target.value as StayListing["listing_type"])}><option value="room">Room</option><option value="pg">Boys PG</option><option value="hostel">Hostel</option><option value="roommate_space">Roommate / Bed vacancy</option></select></div>
              <div><label htmlFor="stay-city">City</label><input id="stay-city" required minLength={2} maxLength={80} value={stayFormCity} onChange={(e) => setStayFormCity(e.target.value)} placeholder="Pune" /></div>
              <div><label htmlFor="stay-area">Area</label><input id="stay-area" required minLength={2} maxLength={100} value={stayFormArea} onChange={(e) => setStayFormArea(e.target.value)} placeholder="Kothrud" /></div>
              <div><label htmlFor="stay-rent">Monthly rent (₹)</label><input id="stay-rent" type="number" required min={500} max={100000} value={stayRent} onChange={(e) => setStayRent(e.target.value)} /></div>
              <div><label htmlFor="stay-deposit">Deposit (₹)</label><input id="stay-deposit" type="number" min={0} max={500000} value={stayDeposit} onChange={(e) => setStayDeposit(e.target.value)} /></div>
              <div><label htmlFor="stay-beds">Sharing capacity / available beds</label><input id="stay-beds" type="number" required min={1} max={12} value={stayBeds} onChange={(e) => setStayBeds(e.target.value)} /></div>
              <div><label htmlFor="stay-phone">Contact phone</label><input id="stay-phone" type="tel" required minLength={8} maxLength={20} value={stayPhone} onChange={(e) => setStayPhone(e.target.value)} placeholder="Owner / student contact" /></div>
              <div style={{ gridColumn: "1 / -1" }}><label htmlFor="stay-description">Details (optional)</label><textarea id="stay-description" rows={3} maxLength={2000} value={stayDescription} onChange={(e) => setStayDescription(e.target.value)} placeholder="Room details, rules, nearby college..." style={{ width: "100%" }} /></div>
              <label><input type="checkbox" checked={stayNoBroker} onChange={(e) => setStayNoBroker(e.target.checked)} /> No broker / direct contact</label>
              <label><input type="checkbox" checked={stayFood} onChange={(e) => setStayFood(e.target.checked)} /> Food available</label>
              <label><input type="checkbox" checked={stayWifi} onChange={(e) => setStayWifi(e.target.checked)} /> Wi-Fi available</label>
              <div style={{ gridColumn: "1 / -1" }}><button className="primary login-submit" type="submit" disabled={staySaving}>{staySaving ? "Publishing..." : "Publish Room / PG Listing"}<ArrowRight size={18} /></button></div>
            </form>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, margin: "18px 0" }}>
              <div><label htmlFor="stay-search-city">Search city</label><input id="stay-search-city" value={stayCity} onChange={(e) => setStayCity(e.target.value)} placeholder="Pune" /></div>
              <div><label htmlFor="stay-search-area">Area</label><input id="stay-search-area" value={stayArea} onChange={(e) => setStayArea(e.target.value)} placeholder="Kothrud" /></div>
              <div><label htmlFor="stay-search-budget">Max rent ₹</label><input id="stay-search-budget" type="number" min={0} value={stayMaxRent} onChange={(e) => setStayMaxRent(e.target.value)} placeholder="6000" /></div>
              <div><label htmlFor="stay-search-type">Category</label><select id="stay-search-type" value={stayType} onChange={(e) => setStayType(e.target.value)}><option value="all">All types</option><option value="room">Room</option><option value="pg">Boys PG</option><option value="hostel">Hostel</option><option value="roommate_space">Roommate / Bed</option></select></div>
            </div>
            {stayError && <p className="login-notice" role="status">{stayError}</p>}
            {stayLoading ? <p className="login-notice">Loading available Rooms / PGs...</p> : (() => { const matches = stayListings.filter((item) => (!stayCity.trim() || item.city.toLowerCase().includes(stayCity.trim().toLowerCase())) && (!stayArea.trim() || item.area.toLowerCase().includes(stayArea.trim().toLowerCase())) && (!stayMaxRent || item.monthly_rent <= Number(stayMaxRent)) && (stayType === "all" || item.listing_type === stayType)); return matches.length === 0 ? <p className="login-intro">या filters मध्ये listings नाहीत. Search बदलून पाहा किंवा “Add Room / PG” मधून listing टाका.</p> : <div style={{ display: "grid", gap: 12 }}>{matches.map((item) => <article key={item.id} style={{ padding: 16, border: "1px solid var(--border, #ddd)", borderRadius: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}><h3 style={{ margin: "0 0 8px" }}>{item.title}</h3><strong style={{ fontSize: 18 }}>₹{item.monthly_rent.toLocaleString("en-IN")}/month</strong></div>
              <p style={{ display: "flex", alignItems: "center", gap: 5, margin: "6px 0" }}><MapPin size={16} /> {item.area}, {item.city}</p>
              <p className="login-intro" style={{ margin: "6px 0" }}>{item.listing_type.replace("_", " ")} · Deposit ₹{item.deposit.toLocaleString("en-IN")} · {item.available_beds} bed(s) available</p>
              {item.description && <p style={{ whiteSpace: "pre-wrap" }}>{item.description}</p>}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 13, margin: "8px 0" }}>{item.no_broker && <span>✓ No Broker</span>}{item.food_available && <span>✓ Food</span>}{item.wifi_available && <span>✓ Wi-Fi</span>}</div>
              {item.owner_id !== currentAuthUserId && <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, marginTop: 12 }}><input aria-label="Message to listing owner" value={stayRequestMessages[item.id] ?? ""} onChange={(e) => setStayRequestMessages((prev) => ({ ...prev, [item.id]: e.target.value }))} placeholder="Message owner (optional)" /><button type="button" className="primary" disabled={stayRequesting === item.id} onClick={() => handleStayRequest(item.id)}>{stayRequesting === item.id ? "Sending..." : "Request to Join"}</button></div>}
              <p className="login-intro" style={{ fontSize: 12, marginTop: 8 }}>Contact: {item.contact_phone} · Verify the room in person before paying deposit.</p>
            </article>)}</div>; })()}
          </>}
        </div>}
        {accountRole === "student" && <div className="login-card student-panel student-study-panel" style={{ marginTop: 20, width: "min(100%, 900px)", textAlign: "left" }}>
          <div className="eyebrow">STUDENT LEARNING SPACE</div><h2 style={{ marginTop: 8 }}>Study Hub</h2><p className="login-intro">Your learning resources and study tools will be organized here.</p>
          <div className="study-feature-grid"><article><BookOpen size={25}/><h3>Study Materials</h3><p>Notes and learning resources in one place.</p></article><article><GraduationCap size={25}/><h3>Student Resources</h3><p>Helpful academic resources for your journey.</p></article><article><Users size={25}/><h3>Study Together</h3><p>Find your student community and learn together.</p></article></div>
        </div>}
        {accountRole === "master_admin" && <div className="login-card" style={{ marginTop: 24, width: "min(100%, 900px)" }}>
          <div className="eyebrow">ADMIN TOOLS</div>
          <h2 style={{ marginTop: 8 }}>Notices & Announcements</h2>
          <p className="login-intro">Publish updates that appear on every student dashboard.</p>
          <form onSubmit={handleCreateNotice} style={{ display: "grid", gap: 12, margin: "16px 0 24px", textAlign: "left" }}>
            <div><label htmlFor="notice-title">Notice title</label><input id="notice-title" required maxLength={160} value={noticeTitle} onChange={(event) => setNoticeTitle(event.target.value)} placeholder="Enter announcement title" /></div>
            <div><label htmlFor="notice-body">Message</label><textarea id="notice-body" required maxLength={4000} rows={4} value={noticeBody} onChange={(event) => setNoticeBody(event.target.value)} placeholder="Write announcement details" style={{ width: "100%" }} /></div>
            <div><button className="primary login-submit" type="submit" disabled={noticeSaving}>{noticeSaving ? "Publishing..." : "Publish Notice"}<ArrowRight size={18} /></button></div>
          </form>
          {adminNotices.length > 0 && <div style={{ display: "grid", gap: 10, marginBottom: 24 }}>{adminNotices.map((item) => <article key={item.id} style={{ padding: 14, border: "1px solid var(--border, #ddd)", borderRadius: 12, textAlign: "left" }}><h3 style={{ margin: "0 0 8px" }}>{item.title}</h3><p style={{ whiteSpace: "pre-wrap" }}>{item.body}</p><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}><small>{new Date(item.created_at).toLocaleString()}</small><button className="secondary" type="button" onClick={() => handleDeleteNotice(item.id)}>Delete</button></div></article>)}</div>}
          <div style={{ borderTop: "1px solid var(--border, #ddd)", paddingTop: 20 }}>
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
          </div>
        </div>}
        {accountRole === "student" && <><nav className="student-bottom-nav" aria-label="Main navigation">
          <button type="button" className={studentTab === "home" ? "active" : ""} onClick={() => { setStudentTab("home"); setMoreMenuOpen(false); }}><House size={21}/><span>Home</span></button>
          <button type="button" className={studentTab === "notices" ? "active" : ""} onClick={() => { setStudentTab("notices"); setMoreMenuOpen(false); }}><Bell size={21}/><span>Notices</span></button>
          <button type="button" className={studentTab === "stay" ? "active" : ""} onClick={() => { setStudentTab("stay"); setMoreMenuOpen(false); }}><BedDouble size={21}/><span>Stay</span></button>
          <button type="button" className={studentTab === "study" ? "active" : ""} onClick={() => { setStudentTab("study"); setMoreMenuOpen(false); }}><BookOpen size={21}/><span>Study</span></button>
          <button type="button" className={studentTab === "profile" ? "active" : ""} onClick={() => { setStudentTab("profile"); setMoreMenuOpen(false); }}><UserRound size={21}/><span>Profile</span></button>
        </nav><button className="student-more-button" aria-label="More options" type="button" onClick={() => setMoreMenuOpen((open) => !open)}><MoreHorizontal size={24}/></button>
        {moreMenuOpen && <div className="student-more-menu"><div className="more-menu-heading">More options</div><button type="button" onClick={() => { setStudentTab("profile"); setMoreMenuOpen(false); }}><UserRound size={17}/> My Profile</button><button type="button" onClick={() => { setMoreMenuOpen(false); setNotice("Settings options will be added here."); }}><Settings size={17}/> Settings</button><button type="button" onClick={() => { setMoreMenuOpen(false); setNotice("Help & support will be available here."); }}><CircleHelp size={17}/> Help & Support</button><button type="button" onClick={async () => { if (supabase) await supabase.auth.signOut(); setAccountRole(null); setAccountName(""); setStudentId(""); setPassword(""); setScreen("home"); setNotice(""); setMoreMenuOpen(false); }}><LogOut size={17}/> Sign out</button></div>}
        </>}
        </section>
      ) : screen === "login" ? (
        <section className="login-section">
          <button className="back-link" onClick={() => { setScreen("home"); setNotice(""); }}><ArrowLeft size={16} /> {t.back}</button>
          <div className="login-card">
            <div className="login-mark"><GraduationCap size={34} /></div>
            <div className="eyebrow">SECURE PORTAL</div>
            <h1>{t.loginTitle}</h1>
            <p className="login-intro">{t.loginIntro}</p>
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
            <div className="eyebrow">ACCOUNT</div>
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
            <div className="eyebrow">ACCOUNT</div>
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
              <div className="bt-app-intro">
                <div className="bt-app-icon"><GraduationCap size={34} /></div>
                <span className="bt-app-kicker">STUDENT COMMUNITY PLATFORM</span>
                <h1>BOYSTRIBE</h1>
                <h2>Learn. Connect. Grow.</h2>
                <p className="bt-app-description">One student space for learning, campus updates, finding a stay, and growing together.</p>
                <div className="bt-app-features">
                  <div className="bt-float-card bt-float-one"><Bell size={19}/><span><strong>Notices & Updates</strong><small>Important student announcements</small></span></div>
                  <div className="bt-float-card bt-float-two"><BookOpen size={19}/><span><strong>Study Hub</strong><small>Learning resources in one place</small></span></div>
                  <div className="bt-float-card bt-float-three"><BedDouble size={19}/><span><strong>Room & PG Finder</strong><small>Explore student accommodation</small></span></div>
                  <div className="bt-float-card bt-float-four"><Users size={19}/><span><strong>Student Space</strong><small>Connect with your community</small></span></div>
                </div>
              </div>
              <div className="hero-actions">
                <button className="primary" onClick={() => { setScreen("login"); setNotice(""); }}>{t.login}<ArrowRight size={18} /></button>
                <button className="secondary" onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}>{t.explore}</button>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="core"><GraduationCap size={76} strokeWidth={1.4} /></div>
              <div className="spark spark-a">✦</div><div className="spark spark-b">✧</div>
            </div>
          </section>
          <section id="features" className="features">
            <div className="section-heading"><span>THE EXPERIENCE</span><h2>{t.community}</h2></div>
            <div className="feature-grid">
              <article className="feature"><div className="feature-icon purple"><Users /></div><h3>{t.connect}</h3><p>Find your peer circle and share the journey.</p><span className="feature-number">01</span></article>
              <article className="feature"><div className="feature-icon blue"><BookOpen /></div><h3>{t.learning}</h3><p>Keep useful learning tools close at hand.</p><span className="feature-number">02</span></article>
              <article className="feature"><div className="feature-icon green"><ShieldCheck /></div><h3>{t.secure}</h3><p>Designed around student access and trust.</p><span className="feature-number">03</span></article>
            </div>
          </section>
        </>
      )}
      <footer><span className="footer-note">{t.note}</span></footer>
    </main>
  );
}
