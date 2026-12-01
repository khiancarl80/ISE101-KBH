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
