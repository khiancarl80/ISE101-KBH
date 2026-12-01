# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Announcement form

Open the Announcements tab and select **Submit an announcement**. The form validates a
non-empty title and a description of at least 10 characters, then shows field-level
feedback and the app-wide successful submission count. Reset clears the form and its
feedback.

The form uses `useEffect` only for a mount/unmount diagnostic log; the cleanup runs
when the route leaves the screen. Title, description, validation errors, and feedback
stay in local state because they belong only to this form. The successful submission
count uses React Context because it is shared app-wide.

## Remote announcements

From the Announcements tab, select **Browse sample remote announcements** to load
demonstration posts from JSONPlaceholder. The screen keeps its request in
`src/services/announcementApi.ts`, checks `response.ok` before parsing JSON, and
validates the returned post fields. It displays loading, data, empty, and recoverable
error states; use **Try again** after a failed request.

`fetch` is built in and requires checking `response.ok` because HTTP error statuses do
not normally reject the promise. Axios is an optional dependency that typically rejects
non-2xx responses and exposes parsed data as `response.data`. The JSONPlaceholder
content is sample data, not real campus announcements. Do not enter credentials or
private information. To manually test an HTTP error, temporarily use an invalid path
in the service URL and then restore `/posts`.

## Week 9 — Campus Connect data layer design

This is a data-design exercise in the existing Expo app; it does not add a database
dependency or change the current in-memory announcement behavior. The TypeScript
models are in `src/types/user.ts`, `src/types/task.ts`, and
`src/types/announcement.ts`. `sampleCampusTask` in `src/types/task.ts` is a valid
example record and uses fictional identifiers and content.

### Data dictionary

| Entity | Field | Type | Required | Key / meaning |
| --- | --- | --- | --- | --- |
| User | `userId` | string | Yes | Primary key |
| User | `displayName` | string | Yes | Name shown in the app |
| User | `email` | string | Yes | Contact and sign-in identifier; protect as personal data |
| User | `role` | `'student' \| 'staff' \| 'admin'` | Yes | Authorization role |
| User | `isActive` | boolean | Yes | Whether the account is active |
| User | `createdAt` | ISO 8601 string | Yes | Account creation time |
| User | `updatedAt` | ISO 8601 string | Yes | Most recent account update |
| Task | `taskId` | string | Yes | Primary key |
| Task | `ownerId` | string | Yes | Foreign key to `User.userId` |
| Task | `title` | string | Yes | Task title; validate as non-empty |
| Task | `description` | string | No | Optional task details |
| Task | `isCompleted` | boolean | Yes | Completion state |
| Task | `createdAt` | ISO 8601 string | Yes | Task creation time |
| Task | `updatedAt` | ISO 8601 string | Yes | Most recent task update |
| Announcement | `id` | string | Yes | Primary key; retains the app's existing field name |
| Announcement | `title` | string | Yes | Announcement title |
| Announcement | `category` | `AnnouncementCategory` | Yes | Academic, Community, Events, or Notice |
| Announcement | `details` | string | Yes | Announcement body |
| Announcement | `read` | boolean | Yes | Per-user read state in the current app model |
| Announcement | `authorId` | string | No | Foreign key to `User.userId` when author information is available |
| Announcement | `publishedAt` | ISO 8601 string | No | Publication time |
| Announcement | `updatedAt` | ISO 8601 string | No | Most recent announcement update |

`User` has a one-to-many relationship with `Task`: one user owns zero or more tasks,
and each task has one owner. `User` has a one-to-many relationship with
`Announcement`: one user may author many announcements, while an announcement has
zero or one identified author in this app model. In a relational database, `ownerId`
and `authorId` are foreign keys referencing `User.userId`; a document database would
still validate those identifiers and field shapes at the application boundary.

### Sample JSON task record

```json
{
  "taskId": "task-001",
  "ownerId": "user-001",
  "title": "Review biology notes",
  "description": "Prepare notes before the study group.",
  "isCompleted": false,
  "createdAt": "2026-12-01T09:00:00.000Z",
  "updatedAt": "2026-12-01T09:00:00.000Z"
}
```

### CRUD mapping

| CRUD | Campus Connect action | Common HTTP method |
| --- | --- | --- |
| Create | Validate and save a task for the signed-in user | POST |
| Read | Load the user's task list or one task by ID, then display it | GET |
| Update | Save edited fields or completion state and refresh `updatedAt` | PUT or PATCH |
| Delete | Ask for confirmation, delete the task, then remove it from the displayed list | DELETE |

CRUD describes the data operation, while HTTP methods describe request semantics;
these mappings are common conventions rather than a universal rule. For deletion,
canceling confirmation leaves the record and UI unchanged; after a successful delete,
the list is refreshed or the deleted item is removed, with failures surfaced rather
than shown as a successful deletion.

### Storage choice and offline behavior

**Choice: hybrid local relational storage plus a cloud relational source of truth.**
Tasks and users have structured fields and clear ownership relationships, which suit
relational tables, primary keys, foreign keys, and constraints. A local SQLite store
can keep a task list available and accept edits without connectivity, while a cloud
database lets the same signed-in user access shared data across devices. The app
should queue offline changes locally and synchronize them after reconnecting, rather
than claiming they have already reached the cloud. The cloud service should enforce
authentication, per-user authorization, and transport/storage protection, and the
local cache should avoid storing unnecessary sensitive data. This approach supports
the current modest feature set while leaving room to scale the shared service, but
requires explicit conflict handling and network-aware UI. If two devices edit one
task, compare server versions or `updatedAt`, then prompt or apply a documented
last-write-wins policy; never silently overwrite an unacknowledged offline edit.

### Concept answers and reflection

- **Relational vs. NoSQL:** Relational databases use tables, typed columns, keys, and
  relationships, commonly queried with SQL. NoSQL includes document, key-value,
  wide-column, and graph models; it may be useful for different access patterns, but
  still needs a validated application schema.
- **CRUD vs. HTTP:** CRUD names create/read/update/delete data actions. POST, GET,
  PUT/PATCH, and DELETE are HTTP request methods often used for those actions, but
  they are not synonyms and an API's documented contract takes precedence.
- **Offline and availability:** Local data lets a user read and edit tasks during an
  outage, but a pending edit is not yet a confirmed shared update. The UI should
  distinguish pending, synchronized, and failed changes and retry safely when
  connectivity returns.
- **Consistency and security risk:** Concurrent offline edits can conflict, and a
  client-side owner ID alone is not access control. Resolve conflicting versions
  explicitly and enforce authorization on the cloud service for every read and
  write.
- **Current implementation boundary:** The task type and example are design
  artifacts only. No task CRUD repository, database, offline queue, or persistence
  is implemented; the existing announcement context remains in memory and resets
  when the app restarts.

## Week 10 — Supabase Campus Tasks

The Tasks tab connects the existing Expo app to Supabase over HTTPS with the
Supabase JavaScript client. Supabase Auth identifies the signed-in student; the
Supabase API applies database grants and Row Level Security (RLS); PostgreSQL
stores the tasks. The app never connects directly to PostgreSQL. The client uses
AsyncStorage to persist Auth sessions and the React Native URL polyfill required
by the Supabase client.

### Configure Supabase

1. In the Supabase dashboard, copy the project URL and publishable key. A legacy
   `anon` key may be used instead, but do not use a `service_role` or secret key
   in this app.
2. Copy `.env.example` to `.env` in this project folder and set
   `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   Expo public variables are bundled into the client and are not secrets; database
   access must be protected by grants, Auth, and RLS. `.env` is ignored by Git.
3. Restart Expo after editing `.env`. If either variable is missing, the Tasks
   tab shows a configuration error. The client and its Auth session setup are in
   `src/lib/supabase.ts`.
4. In Supabase Auth, enable the instructor-approved sign-in provider (the app
   currently uses email/password) and create two test accounts.

### Create the table and policies

In the Supabase SQL Editor, first inspect whether the table and policies already
exist. Review and adapt existing objects instead of blindly rerunning `CREATE`
statements. To inspect policies:

For a new project setup, you can run [`supabase/setup-campus-tasks.sql`](./supabase/setup-campus-tasks.sql)
in the SQL Editor. It creates the table, grants, and any missing policies, then
requests a PostgREST schema-cache refresh. Existing same-named policies are left
unchanged; inspect their definitions before relying on them.

```sql
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'campus_tasks';
```

Create the table only if it does not already exist:

```sql
create table public.campus_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  is_complete boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.campus_tasks enable row level security;
grant select, insert, update, delete on public.campus_tasks to authenticated;
```

Create only policies that are missing (policy names must be unique on the table):

```sql
create policy "Users can read their own tasks"
on public.campus_tasks for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own tasks"
on public.campus_tasks for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own tasks"
on public.campus_tasks for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own tasks"
on public.campus_tasks for delete
to authenticated
using ((select auth.uid()) = user_id);
```

`USING` restricts which existing rows can be selected, updated, or deleted.
`WITH CHECK` validates rows inserted or produced by an update. The update policy
uses both so a user cannot change a task's `user_id` to another account. The
table grant allows the `authenticated` role to make these requests; RLS restricts
which task rows that role can access.

### Use and test the Tasks tab

Sign in with either test account. The tab supports creating a non-empty task,
listing and refreshing that user's tasks, toggling completion, deleting, and
signing out. The data functions in `src/data/tasks.ts` report API errors, and
updates/deletes require a returned row before displaying success. A zero-row
update or delete is reported as not found or not permitted.

Verify the ownership boundary with two accounts:

1. Sign in as User A, create a task, and record its UUID from the Supabase table
   editor.
2. Sign in as User B and refresh. User A's task must not appear.
3. To verify access even when the UUID is known, use the SQL Editor in a
   transaction with User B's UUID and User A's task UUID. `auth.uid()` is derived
   from the simulated JWT claims; inspect the `SELECT`, `UPDATE ... RETURNING`,
   and `DELETE ... RETURNING` results, then roll back:

```sql
begin;
set local role authenticated;
set local request.jwt.claims =
  '{"sub":"<USER_B_UUID>","role":"authenticated","email":"user-b@example.test"}';

select id, user_id, title
from public.campus_tasks
where id = '<USER_A_TASK_UUID>';

update public.campus_tasks
set is_complete = true
where id = '<USER_A_TASK_UUID>'
returning id;

delete from public.campus_tasks
where id = '<USER_A_TASK_UUID>'
returning id;

rollback;
```

Each cross-user statement should return zero rows. The transaction rollback
ensures test changes are not persisted. Record your observed result for both
accounts when submitting the lab; it cannot be verified without access to your
Supabase project and test credentials.

## Week 11 — Account access

CampusConnect now uses Supabase Auth for email/password registration and sign-in.
The public **Login** and **Register** screens are available while signed out; the
existing Home, Announcements, Tasks, Profile, and announcement detail/form routes
require a restored or newly established session. The root layout waits for
session restoration before choosing which routes are available. The Profile
screen shows the signed-in email (or user ID) and provides **Sign out**.

Authentication service calls are centralized in `src/services/authService.ts`.
`src/contexts/AuthContext.tsx` observes Auth state changes and shares the current
session with the navigation tree. The Supabase client in `src/lib/supabase.ts`
uses AsyncStorage persistence and token refresh; keep using only the public
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` values.
Never put a `service_role` or secret key in this app. Use test accounts, and
check the Supabase Auth email-confirmation setting: registration may require
confirming the email before sign-in.

Authentication verifies who the user is; authorization decides what that user
may access. Expo Router guards improve navigation and user experience, but are
not a security boundary. Keep RLS enabled and enforce per-user access in
Supabase policies for every private table and operation. Never log passwords,
session objects, or access/refresh tokens.

To check the workflow, try submitting each form with an empty field, register a
test account, complete email confirmation if enabled, sign in, and verify the
Profile identity. Sign out and confirm that protected routes return to Login.
Then sign in with a second test account and verify the Week 10 task ownership
policies still prevent access to the first account's rows.

## Week 13 — Offline-first local tasks

The **Local Tasks** tab now reads and writes SQLite first. New tasks and completion
changes are saved immediately with a stable client-generated UUID, an `updated_at`
timestamp, the signed-in user's ID, and a `pending` sync status. The screen shows
pending or failed sync state for each task. **Sync Now** uploads pending changes
only after checking that the current Supabase Auth user owns them, then refreshes
the user's cached cloud tasks in SQLite. Synced rows remain usable without a
network connection.

The SQLite upgrade is additive: it inspects `local_tasks` and adds missing columns
without dropping or recreating the table. Existing Week 12 rows are retained and
adopted by the first account that opens Local Tasks after the upgrade; rows are
then isolated by user ID and are never shown to another account. The cloud table
continues to use its existing `campus_tasks` schema and RLS policies.

### Sync behavior and limitations

- Sync is manual; there is no connectivity monitor or background retry loop.
  Failed writes are retained locally and retried by pressing **Sync Now**.
- Stable UUIDs plus Supabase upsert make a repeated create retry idempotent.
- Deletions use a local tombstone until the account-scoped cloud delete succeeds.
- If a task was edited offline on multiple devices, a pending local version
  overwrites the cloud version when that device syncs (last successful sync
  wins). A refresh replaces synced cache entries with the current cloud values,
  while pending local edits are preserved.
- The Week 10 cloud table has no `updated_at` or version column. There is no
  automatic conflict detection, merge, or user prompt, and this prototype does
  not provide robust multi-device synchronization.
- Local tasks and their cached cloud copies are partitioned by the authenticated
  user. Existing unowned Week 12 rows are assigned once to the first signed-in
  account that opens this screen; sign out/account switching does not expose
  another account's rows.

### Lab verification

1. Sign in, open **Local Tasks**, add a task, and toggle its completion. Confirm
   both show **Pending Sync** before synchronization.
2. With the app disconnected from the network, add or edit a task, close and
   reopen the app, and confirm the SQLite copy remains available.
3. Press **Sync Now** while offline and verify the failed/pending task remains
   local. Restore connectivity, press **Sync Now**, and confirm it becomes
   **Synced** and appears once in `campus_tasks`.
4. Delete a synced task offline, then sync online and confirm the cloud row is
   removed.
5. Sign out and sign in as a different test account. Confirm the first account's
   Local Tasks and cache are not shown.
6. Repeat the Week 10 CRUD/RLS checks and Week 11 login, logout, and protected
   route checks; this prototype does not replace those checks.

## Week 15 — Device sharing integration

The existing announcement detail screen includes a **Share Announcement** action.
This is selected because it helps students quickly distribute a campus update
from a relevant screen without requiring an unnecessary camera, location, photo,
or notification permission.

The implementation uses React Native's built-in `Share` API, so no additional
Expo package or app configuration is required. It shares only the announcement
title, category, and public details. It does not share the signed-in user's email,
task data, tokens, or private account information.

Privacy and behavior:

- The share sheet opens only after the user taps **Share Announcement**.
- The app does not request device permissions for sharing.
- Cancellation reports **Sharing cancelled** and leaves the announcement unchanged.
- Unsupported or failed share operations report a recoverable error.
- Shared data is passed to the operating system and handled by the destination app;
  Campus Connect does not store, upload, or track the outgoing message.
- Feedback uses an accessibility live region and the button has an explicit label.

Regression checklist:

- [ ] Login and registration still work.
- [ ] Logout returns protected routes to Login.
- [ ] Supabase task CRUD and Row Level Security still work.
- [ ] Local SQLite task persistence and Sync Now still work.
- [ ] Offline status and pending-task behavior remain usable.
- [ ] Announcement details and read/unread status remain usable.
- [ ] The share sheet opens on a physical device or supported emulator.
- [ ] Cancellation and share failure paths show clear feedback.

## Week 17 - Integration and release candidate

Week 17 brings the existing authentication, cloud task CRUD, SQLite offline
queue, announcement routes, responsive UI, and device sharing into a regression
candidate. The release candidate does not create a new Expo project or replace
the existing file-based routing structure.

### Release validation

- Run `npm run lint` and resolve configuration or source errors.
- Run `npm run web` for a local development check.
- Run `npm run android` or `npm run ios` for native validation when those
  toolchains and devices are available.
- Run every applicable row in
  [the Week 17 test matrix](docs/week17-test-cases.md) with two test accounts.
- Record real retest evidence in the matrix and remove all credentials before
  committing or sharing evidence.
- Review [known issues](docs/week17-known-issues.md) before the final demonstration.

### Demonstration sequence

1. Introduce Campus Connect and intended users.
2. Sign in and show protected navigation.
3. Create, update, and refresh a cloud task.
4. Create or edit a local task offline, close and reopen the app, then sync.
5. Sign out and demonstrate account isolation with a second account.
6. Open and share an announcement, including cancellation feedback.
7. Show responsive key screens and explain one limitation and backup demo plan.
