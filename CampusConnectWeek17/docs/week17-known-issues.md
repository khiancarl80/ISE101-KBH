# Campus Connect Week 17 Release Candidate

## Integrated journey

1. Start at the protected app entry point; restore or establish a Supabase Auth
   session.
2. Visit Home, Tasks, Local Tasks, Announcements, Profile, and protected
   announcement detail/routes.
3. Cloud tasks are stored in `campus_tasks`; local tasks and cached task copies
   are stored in SQLite.
4. Form actions validate required fields before creating or syncing records.
5. Loading, empty, success, validation, offline/pending, failure, and retry
   states are shown on the relevant task and announcement screens.
6. The announcement detail screen previews exactly what will be shared and
   provides cancellation and failure feedback.
7. Logout redirects protected routes to Login.

## Known limitations

- Manual credential, account-isolation, and physical-device testing is not
  represented as passed until those tests are run with real test accounts.
- Local synchronization is manual and has no background or connectivity monitor.
- Offline changes use last successful sync / last-write-wins behavior; there is
  no server version or merge prompt.
- Remote announcements use sample JSONPlaceholder data, not live campus data.
- Announcement submissions are a local form/context demonstration, not a
  Supabase-backed announcement CRUD feature.
- Share cancellation and availability depend on the operating system destination
  app; Campus Connect has no control over the receiving app.

## Release safeguards

- Keep `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env` or Expo environment variables.
- Never add a Supabase `service_role` or secret key to the app.
- Do not log session objects, passwords, access tokens, or private task data.
- Keep Supabase RLS enabled for `campus_tasks`.
- Use the account-isolated SQLite helpers; do not query or display another user's
  local rows.
