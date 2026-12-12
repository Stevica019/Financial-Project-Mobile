# Personal Finance – mobile app

A React Native (Expo) app for the Personal Finance project. It uses the same Laravel API as the web app (in the separate `Financial Project` folder) and offers the same features. The backend is the source of truth for every financial rule. The app only shows data and sends requests; it never calculates balances, budgets or reports itself.

- [MOBILE.md](MOBILE.md) is the feature checklist. Tick an item only when it works on a phone.
- [Project.md](Project.md) is the project brief and the financial rules.

## Stack

- Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router (file-based routes in `src/app`)
- React Native Paper (Material 3) for UI, light and dark themes
- TanStack Query for loading, caching, refreshing and paging
- `expo-secure-store` for the login token, `expo-document-picker`, `expo-file-system` and `expo-sharing` for CSV files

## Backend: token login

Native apps can't use the web app's Sanctum session cookies. The app signs in with a Sanctum personal access token and sends it as `Authorization: Bearer <token>`:

| Method and path | Body | Answer |
| --- | --- | --- |
| `POST /api/mobile/register` | `name`, `email`, `password`, `password_confirmation`, `device_name` | `201 { "token": "…", "user": { … } }` |
| `POST /api/mobile/login` | `email`, `password`, `device_name` | `200 { "token": "…", "user": { … } }` |
| `POST /api/mobile/logout` | (Bearer token) | `204`, deletes the current token |

These endpoints are in the web project's backend (`MobileAuthController`, tested in `MobileAuthenticationTest`), on the branch `mobile-api-and-deploy`, which is not merged yet. The Activity tab also needs `GET /api/activity`, which lists income, expenses and transfers together and is already on that branch. Use a backend from that branch, either locally or deployed.

## Run it

Requirements: Node.js 24 and npm. To run on a phone, install **Expo Go** from the App Store or Google Play.

```powershell
npm.cmd install
```

Start Laravel so the phone can reach it on your network (from the web project's `backend` folder):

```powershell
php artisan serve --host=0.0.0.0 --port=8000
```

Start the app:

```powershell
npm.cmd start
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone). The phone and the computer must be on the same Wi-Fi network.

### API address

During development the app calls `http://<the computer serving the app>:8000`, so nothing needs configuring when Laravel runs on the same computer on port 8000. To use another address, create `.env.local` in this folder:

```
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000
```

Restart `npm.cmd start` after changing it. If Windows Firewall blocks port 8000, allow PHP on private networks.

To use the deployed API instead of this computer, set `EXPO_PUBLIC_API_URL=https://<your-service>.onrender.com`. On Render's free plan the server sleeps after 15 minutes without requests. The first request then takes about a minute, and the app waits up to 90 seconds and says so after 8.

## Install it without this computer (EAS Build)

Expo Go always needs `npm.cmd start` running on this computer. For an app that works on its own, build an Android APK in Expo's cloud. The free plan includes a limited number of builds per month.

1. Deploy the API first (`DEPLOY.md` in the web project).
2. In `eas.json`, set `EXPO_PUBLIC_API_URL` in the `preview` profile to your Render URL, exactly as Render shows it. It is built into the app, and `.env.local` is not used on Expo's servers.
3. EAS uploads the project from Git, so make this folder a repository with a first commit (`git init`, `git add .`, `git commit`).
4. Build:

   ```powershell
   npx eas-cli@latest login
   npx eas-cli@latest build --platform android --profile preview
   ```

   The first build links the project to your Expo account and asks for an Android application id (for example `com.yourname.personalfinance`). Both are saved in `app.json`. Commit that change.
5. When the build finishes, open its link on the phone (or the build page's **Install** button), download the APK and install it. Android asks you to allow installs from that source once.

Build again after app changes. Server changes don't need a new build. The `production` profile is for Play Store submission, which needs a Google Play developer account. iPhone installs need a paid Apple developer account, so use Expo Go on an iPhone.

## Checks

```powershell
npm.cmd run typecheck   # TypeScript
npm.cmd run lint        # ESLint (Expo config)
npm.cmd test            # Jest unit tests (money, dates, API errors)
```

`npx expo export --platform android` bundles the app, which catches build errors without a phone.

## Structure

```
src/app/                 Screens (Expo Router)
  _layout.tsx            Providers; shows login, first-run settings or the app
  (auth)/                Login and registration
  setup.tsx              Currency and timezone before first use
  (app)/(tabs)/          Overview, Activity, Accounts, Budgets, More
  (app)/*.tsx            Account history, reports, goals, recurring rules,
                         categories, CSV, settings, and the forms
src/components/          Shared UI: fields, activity browser, chart, states
src/lib/                 API client, auth, queries, money and date helpers
```

## Conventions

- **Money** stays a decimal string such as `"12.50"` from the API to the screen (`src/lib/money.ts`). Amounts are formatted and compared as text. Floats are used only for chart sizes and percentages.
- **Dates** are `YYYY-MM-DD` and months `YYYY-MM`. "Today" and month boundaries follow the timezone in the user's Settings (`src/lib/dates.ts`), not the phone's.
- **After any change**, all cached data is refreshed from the server (`useFinanceMutation`), because balances, budgets and reports all depend on each other.
- **Errors**: a 422 answer puts each message next to its field. A 401 answer signs the user out. 429, connection problems and timeouts get their own messages. Connection problems and 5xx answers are retried twice. Timeouts are not, because they already waited 90 seconds.
