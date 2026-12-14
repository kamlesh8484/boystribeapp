# BOYSTRIBE Advanced Development Roadmap

Repository: `kamlesh8484/boystribeapp`
Scope: BOYSTRIBE app and website only. Keep existing authentication, student/admin portals, StayRoom and Notice modules working.

## Development rule
Implement one feature at a time. Inspect existing schema and code first, protect admin actions with authenticated server-side checks, use RLS for user-facing data, never expose the Supabase service-role key in frontend code, and verify each change with a build/deployment check.

## Phase 0 — Stabilize the current foundation
- [ ] Audit Student ID login, self-registration, admin login aliases, active/inactive account checks.
- [ ] Verify the deployed `student-auth` Edge Function and existing `student_profiles` schema match repository assumptions.
- [ ] Resolve email-confirmation UX with safe project configuration.
- [ ] Check website and Android build workflows.

## Phase 1 — Student Management Advanced
- [ ] Admin student search and filters (name, Login ID, status, language).
- [ ] Compact student summary cards and responsive table.
- [ ] CSV Import Center: visible Upload CSV button, sample CSV download, file selection, preview, column validation, duplicate Student ID/email checks, import confirmation, progress, success/failure counts, downloadable error CSV, import history.
- [ ] CSV Export for student list with selected filters.
- [ ] Bulk import Auth accounts only through a protected server-side Edge Function; validate active master-admin caller; create Auth user and profile with rollback on profile failure; never include plaintext passwords in exported files or logs.
- [ ] Safe bulk status actions with confirmation.

## Phase 2 — Student Portal
- [ ] Student profile and preferences.
- [ ] Study material catalog with categories and secure file access.
- [ ] Notices/notifications with read/unread state.
- [ ] Courses and progress tracking.

## Phase 3 — Academic modules
- [ ] Course / chapter / lesson management.
- [ ] Assignments and submissions.
- [ ] Quizzes / exams, timer, scoring, result history.
- [ ] Attendance and class-wise reports.

## Phase 4 — Admin Analytics
- [ ] Dashboard counters and recent activity.
- [ ] Student, attendance, course and exam reports.
- [ ] CSV/PDF exports where practical on free tooling.
- [ ] Admin audit trail for privileged actions.

## Phase 5 — UI/UX and reliability
- [ ] Compact, consistent cards/buttons and responsive layouts.
- [ ] Loading, empty, validation and error states.
- [ ] Accessible labels and keyboard navigation.
- [ ] Marathi / English / Hindi interface completeness.
- [ ] Test desktop browser and Android WebView.

## Phase 6 — Free-tier deployment and release
- [ ] Use Supabase Free and GitHub Free/Pages/Actions within published limits.
- [ ] Avoid paid dependencies and never promise unlimited free production service.
- [ ] Confirm CI build passes before release.
- [ ] Verify website deployment and APK artifact.
- [ ] Keep secrets in GitHub/Supabase secret settings, never commit them.

## Suggested immediate next task
Complete Phase 0 schema/function audit, then implement the protected CSV Import Center end-to-end. CSV preview alone is not an account import; bulk Auth account creation requires the secured Edge Function.
