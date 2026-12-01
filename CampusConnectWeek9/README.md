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
