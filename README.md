<p align="center">
  <img src="docs/logo.png" width="140" alt="Task Streak logo — flame with 99">
</p>

# Task Streak — real task planner with a guided sample tour

![Task Streak UI design — Streak Tracking, Daily Tasks and Monthly Calendar](docs/ui-showcase.jpeg)

## Install (Android Beta)

1. Go to [Releases](https://github.com/karimtz999/Todo-App/releases/latest) and download the `.apk` file (also under **Assets** → `app-release.apk` on the release page).
2. Open it on your phone and allow **"Install from unknown sources"** when prompted.
3. Open the app and start your streak!

> The beta APK is built from `mobile/` with `eas build -p android --profile preview` (see [Build the Android APK (EAS)](#build-the-android-apk-eas)). A standalone build is not on the dev Wi-Fi, so it needs `EXPO_PUBLIC_API_URL` pointing at a reachable backend at build time.

## Send Feedback & Report Bugs

Found a bug or have an idea? Use the **Feedback** section right inside the app — the **Feedback** pill on the Account header, the **Report a bug / Send feedback** card on the Account tab, the **Feedback** pill / **Report a bug / Send feedback** button on the Streak screen, or the one-time **"You're on the beta!"** banner on first launch — or email **[abdelkarimelfar1@gmail.com](mailto:abdelkarimelfar1@gmail.com?subject=Task%20Streak%20beta%20feedback)** directly.

Every in-app feedback message is addressed straight to **`abdelkarimelfar1@gmail.com`**: the sheet opens Gmail (or the default mail app on Android/iOS, Gmail compose on web) with the subject and your message already filled in. Press **send** there and it lands in that Gmail inbox.

A full-stack mobile app you can actually use for your own days:

- **Guided sample tour first.** The 10 tasks, 50 tracked days and 35-day streak are tutorial data kept in their own sandbox — poke around freely, nothing there touches a real account.
- **Then it is yours — starting from zero.** Sign in with Google (after the tour, from the sample banner, or from the Account tab) and you get a private account with **0 tasks, 0 completed days, 0-day streak and 0 repeating plans**. The tutorial stays available to replay anytime.
- **Reset to zero whenever you want.** One button on the Account tab deletes all of *your* tasks, history and repeating plans while keeping your account and sign-in.
- **Repeating tasks that fit real life.** In **New tasks** choose **just once**, **every day**, **every week**, **every month** or **every year**. A daily habit lands every day, a weekly review every week on its start weekday, rent every month on its day (clamped in shorter months) and renewals every year (Feb 29 → Feb 28 in non-leap years). Every day's copy is checked off independently, and repeating plans can be stopped from Account.
- **Feedback that reaches your inbox.** A Feedback pill on Account and Streak, a "Report a bug / Send feedback" card on Account, and a one-time beta banner open a composer that hands the message straight to Gmail addressed to `abdelkarimelfar1@gmail.com`.
- **Five light, editorial tabs:** **Task management**, **New tasks**, **Calendar**, **Streak** and **Account** — Expo SDK 58 / React Native frontend, Node.js + Express 5 backend with a JSON-file database.

> ### Open it on your phone now
> While this computer keeps the two dev servers running and your phone is on the **same Wi-Fi**:
>
> - **Expo Go link:** [`exp://192.168.1.85:8081`](exp://192.168.1.85:8081)
> - **QR code:** [`expo-qr.png`](expo-qr.png) — scan it with Expo Go (Android) or the Camera app (iPhone)
> - **Browser link (phone or PC):** [`http://192.168.1.85:8081`](http://192.168.1.85:8081)
> - **Backend health:** [`http://192.168.1.85:4000/api/health`](http://192.168.1.85:4000/api/health)
>
> Step-by-step instructions are in [Install on your local phone](#install-on-your-local-phone). If your Wi-Fi IP changes, the links must change too — see [Quick start from scratch](#quick-start-from-scratch).

---

## Screenshots of the running app

All pictures below were captured from the real app (web preview at 390 × 844, zero console errors) on **26 Dec 2026**; every file lives in [`docs/screenshots/`](docs/screenshots).

### First launch: the sample tour

<table>
<tr>
<td align="center" width="33%"><img src="docs/screenshots/tutorial.png" width="240" alt="Tutorial slide 1: welcome to the sample tour"><br><b>1 · Sample tour</b><br><sub>Welcome slide over the tutorial data: 10 sample tasks, 35-day demo streak, 50 days of history.</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/tutorial-repeating.png" width="240" alt="Tutorial slide 3: habits that repeat"><br><b>2 · Repeating tasks</b><br><sub>Every day, every week, every month or every year — set once.</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/tutorial-signin.png" width="240" alt="Tutorial last slide: start from zero"><br><b>3 · Start from zero</b><br><sub>The last slide asks you to sign in; your own account starts completely empty.</sub></td>
</tr>
</table>

### The tutorial / sample tabs

<table>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/tasks.png" width="210" alt="Task management tab with sample tour banner"><br><b>Task management</b><br><sub>Banner says this is sample data; 7/10 done, 70%.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/new-task.png" width="210" alt="New task form with repeat chips"><br><b>New task</b><br><sub>Title, duration, priority and the repeat chips.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/calendar.png" width="210" alt="Calendar tab"><br><b>Calendar</b><br><sub>Month grid with done/open dots and a selected-day card.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/streak.png" width="210" alt="Streak tab with 35-day demo streak"><br><b>Streak</b><br><sub>Flame hero, Mon–Sun strip and status-dot month calendar.</sub></td>
</tr>
</table>

<table>
<tr>
<td align="center" width="33%"><img src="docs/screenshots/focus-timer.png" width="240" alt="Focus timer sheet running on a sample task"><br><b>Focus timer</b><br><sub>Dark countdown sheet with pause and complete.</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/streak-help.png" width="240" alt="Streak rules help sheet"><br><b>Streak rules</b><br><sub>Help sheet explaining green, orange, red and rest days.</sub></td>
<td align="center" width="33%"><img src="docs/screenshots/account-demo.png" width="240" alt="Signed-out Account tab"><br><b>Account before sign-in</b><br><sub>Sample-tour card: sign in with Google, replay the tutorial, see account perks.</sub></td>
</tr>
</table>

### Beta banner and in-app feedback (sent to `abdelkarimelfar1@gmail.com`)

<table>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/beta-banner.png" width="210" alt="One-time beta banner on first launch"><br><b>One-time beta banner</b><br><sub>“You're on the beta! Tap Feedback anytime to report a bug or share an idea.” Shown once after the tour.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/feedback-sheet.png" width="210" alt="Feedback bottom sheet addressed to abdelkarimelfar1@gmail.com"><br><b>Feedback sheet</b><br><sub>Bug / idea / other, optional message, and the Gmail address shown up front.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/streak-feedback.png" width="210" alt="Streak screen with Feedback pill and button"><br><b>Streak screen</b><br><sub>Feedback pill in the header, plus a Report a bug / Send feedback button below the calendar.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/feedback-account-card.png" width="210" alt="Account feedback card with the Gmail address"><br><b>Account feedback card</b><br><sub>Shows <b>abdelkarimelfar1@gmail.com</b> and opens the sheet with one tap.</sub></td>
</tr>
</table>

### Sign in → your empty account → repeating plans → reset

<table>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/sign-in.png" width="210" alt="Sign in sheet"><br><b>Sign in</b><br><sub>Google sign-in sheet. Quick-start mode (no OAuth client ID yet) asks for your Google email.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/empty-tasks.png" width="210" alt="Empty task day for a new account"><br><b>Your day starts at zero</b><br><sub>0/0 completed, 0% and no sample tasks.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/account-empty.png" width="210" alt="Account tab for a new account with zero stats"><br><b>Your account at zero</b><br><sub>Profile, all stats 0, no repeating plans yet.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/new-task-daily.png" width="210" alt="New task with every day selected"><br><b>Pick a repeat</b><br><sub>“Every day, starting sat dec 26.” explained before saving.</sub></td>
</tr>
<tr>
<td align="center" width="25%"><img src="docs/screenshots/task-repeating.png" width="210" alt="Task list with repeat pills"><br><b>Repeating tasks in your day</b><br><sub>Each copy carries its repeat pill (every day / month / year).</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/account.png" width="210" alt="Signed-in account with stats and repeating plans"><br><b>Your numbers</b><br><sub>Tasks, completed, open, current/best streak and repeating plans.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/account-plans.png" width="210" alt="Repeating plans and reset card"><br><b>Manage repeating plans</b><br><sub>Stop a plan, or reset everything to zero.</sub></td>
<td align="center" width="25%"><img src="docs/screenshots/reset-confirm.png" width="190" alt="Reset confirmation dialog"><br><b>Reset confirmation</b><br><sub>“keep my data” or “reset to zero”; the account and sign-in stay.</sub></td>
</tr>
</table>

---

## How the product works

### 1. The sample tour is separate tutorial data

- The backend keeps a dedicated `demo` record (`backend/data/db.json`). On the very first screen you are looking at that record, not an account.
- Sample contents for "today": **10 tasks (7 done → 70%)**, plus **49 days of history** before today = **50 tracked days** (39 green `done`, 8 orange `partial` including today, 3 red `missed`), **206 tasks** in total (178 completed, 28 open). The current streak and best streak are both **35 days**.
- Because the sample would go stale otherwise, the backend rebuilds it for the new date whenever the calendar day changes. The same 10/7/70% day, history and 35-day streak are always waiting as the tour.
- While signed out, every edit you make (completing, adding, deleting, stopping plans) only touches the sample. Signing in, signing out or resetting **never modifies the sample**, and signed-in users **never see** sample tasks.
- `POST /api/dev/reset` (or `npm run reset`) restores the sample immediately; with `{ "all": true }` it also removes all accounts and sessions (handy for a clean local demo or tests).

### 2. Sign in with Google → a private account from zero

- **Entry points:** the last slide of the tour (**Sign in with Google account** / **Continue with Google**), the green **sample tour data** banner on every sample tab, and **Account → sign in with Google**.
- **What the server does:** verifies the Google ID token (signature-backed token info from Google, checks audience against `GOOGLE_CLIENT_ID`, issuer, expiry, verified email and `sub`), finds the account by Google `sub` (or creates it), and returns a 30-day session token.
- **What a new account contains:** nothing. `0` tasks, `0` completed days, `0` current streak, `0` best streak, `0` repeating plans — and the Streak tab shows *“Finish a task to start your streak”*. The same Google account signing in again gets the **same** account and data back.
- **Sessions:** random 64-character token stored in AsyncStorage (`taskstreak.auth-token`) and sent as `Authorization: Bearer <token>`. Signing out revokes only that token and returns you to the sample tour; your account data stays saved. A bad or expired token gets `401`.
- **Account tab (signed in):** profile card (initials, name, email, Google/quick sign-in badge, join date), six stat boxes (tasks, completed, still open, current streak, best streak, repeating plans), all repeating plans with per-plan done/planned counts and **stop**, the **reset everything to zero** card, and **sign out**.
- **Reset to zero:** asks for confirmation (“reset your account?”), then calls `POST /api/account/reset`. It deletes every task, completion, streak day and repeating plan belonging to that account. The account, profile and active session stay, so you remain signed in and start again from an empty plan. Other accounts and the sample tour are untouched.

### 3. Quick-start sign-in vs. real Google OAuth

The Google flow is fully wired in the app and backend, but Google requires **your own OAuth client ID**; no client ID is committed to this repo.

| Mode | When it is on | What the user does | Good for |
| --- | --- | --- | --- |
| **Real Google OAuth** | `GOOGLE_CLIENT_ID` is set on the backend and a Google client ID is available to the app (`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_CLIENT_ID`, or the server value) | Picks a Google account in the Google consent/popup flow; backend verifies the returned ID token. | Real use, web preview, development/production builds |
| **Local quick sign-in** | `ALLOW_LOCAL_LOGIN` is not `false`, and `NODE_ENV` is not `production` (or `ALLOW_LOCAL_LOGIN=true` explicitly) and no Google client is configured — or you tap **Use local quick sign-in instead** | Types the **Google email** (and optional name) to open/create an account with that email. **The email is not verified.** | Trying the account/tutorial flow instantly, local development, Expo Go |

> **This machine right now:** no `GOOGLE_CLIENT_ID` is set, so the app is in **quick-start mode** — you enter your Google email, get your own empty account, and every account feature (reset, repeating tasks, sign-out, sign-in again) works. To turn on verified Google sign-in, follow [Enable real Google sign-in](#enable-real-google-sign-in). Use quick sign-in only for local development; never expose it publicly with `ALLOW_LOCAL_LOGIN=true`.

### 4. Repeating tasks

Choose a repeat in **New tasks → repeat?**:

| Chip | Rule | Example (start Dec 26, 2026) | Off days |
| --- | --- | --- | --- |
| `just once` | One task on the chosen day | Only on saturday, december 26. | — |
| `every day` | Every day from the start date onward | Every day, starting sat dec 26. | none |
| `every week` | Same weekday as the start date | Every saturday, starting sat dec 26. | other weekdays |
| `every month` | Same day-of-month as the start date, clamped to the last day of shorter months | Every month on day 26 (or the last day of shorter months), starting sat dec 26. | — |
| `every year` | Same month + day as the start date; Feb 29 falls on Feb 28 in non-leap years | Every year on december 26, starting sat dec 26. | — |

- The green line under the chips explains the exact rule before you save; the day stepper is labelled **start day** when repeating. The button label becomes **Repeating plan saved — every day / week / month / year** after saving.
- Each repeating plan is stored once (`series`) and **per-day task copies** are created lazily for the day/range you open (and through today for the streak). Every day has its own `completed` flag, so finishing today's copy does not finish tomorrow's.
- Task rows show a green repeat pill (`every day`, `every month`, …). Repeating copies cannot be moved to another date and their recurrence cannot be changed (the backend rejects both with `400`); **stop** the plan on the Account tab (confirmation warns that already-completed days from that plan are removed too) or create a new plan.
- Monthly clamping example: a plan started **Jan 31** lands on **Feb 28** (or Feb 29 in a leap year), then **Mar 31**, **Apr 30**, **May 31**, … A yearly plan started **Feb 29, 2024** lands on **Feb 28** in 2025–2027 and **Feb 29** again in 2028. Both rules are covered by backend tests.

### 5. Other things the app does

- **Task management:** week strip (7 days around the selected day), goal card (`X/Y completed`, big `%`, 10-dot grid), pending tasks first (optional orange `very important` pill, duration pill, black **start** button), then completed tasks (green `✓ done` pill, struck title, tap row to restore). The focus timer is a dark bottom sheet with countdown, pause/resume, progress and **complete** (auto-completes at `0:00`).
- **New tasks:** title, duration chips (15/30/50/90/120 min or custom 1–600), optional **very important**, repeat chips, start-day stepper with **today** shortcut, live footer summary, double-submit protection and inline errors.
- **Calendar:** full month grid (Sunday-first), done/open dots, month arrows, **today** pill, selected-day summary and **add a task** (prefills that date in New tasks) / **view task(s)**.
- **Streak:** week strip with hand-drawn SVG flame for a fully done day, orange `!` for a partial day (or today while still open), red `×` for a past day with nothing done, dashed circles for rest/future days; big flame hero with the streak count; month calendar dots; selected-day strip; **personal best**; help sheet explaining the rules.
- **Streak rules:** a day with ≥1 completed task counts (green or orange); a past day with planned tasks and 0 done breaks it; a day with nothing planned is a rest day and is skipped; today only starts counting once at least one task is done (otherwise the streak is measured up to yesterday and today stays orange, never red). `bestStreak` is the longest counting run. The streak is never stored — it is recomputed from tasks on every request.
- **Feedback (beta):** every feedback entry point (`Feedback` pills in the Streak and Account headers, the Account feedback card, the bottom Streak button, and the one-time dark **"You're on the beta! Tap Feedback anytime to report a bug or share an idea."** banner after the tour) opens a bottom sheet with a bug / idea / other picker, an optional message box and the address `abdelkarimelfar1@gmail.com` shown up front. Tapping **open Gmail & send** launches `mailto:abdelkarimelfar1@gmail.com?subject=…&body=…` on Android/iOS (Gmail or the default mail app) and Gmail compose in a new tab on web; the tester's message, app version, platform and account email are prefilled. The app never sends silently — the tester presses send in Gmail. The beta banner is stored in AsyncStorage (`taskstreak.beta-banner-seen`) so it appears once per device and disappears for good after Feedback is opened or the × is tapped.
- **Bottom navigation:** floating dark bar, horizontally scrollable, five tabs with live subtitles (e.g. `10 tasks today`, `no tasks yet · sign in`, `sample tour · sign in`, `sara's plan`, `35 days streak`).

---

## Install on your local phone

Links work while the two dev servers are running on this computer (`192.168.1.85`) and the phone is on the **same Wi-Fi**. The Expo dev server is in **LAN** mode on port `8081`; the backend listens on `0.0.0.0:4000`.

| What | Address |
| --- | --- |
| Expo Go URL | **`exp://192.168.1.85:8081`** |
| QR code | [`expo-qr.png`](expo-qr.png) (decodes to `exp://192.168.1.85:8081`) |
| Web preview (phone/PC browser) | **`http://192.168.1.85:8081`** |
| Backend API | `http://192.168.1.85:4000` (health: `/api/health`) |

![Expo Go QR code — scan with Expo Go or the phone Camera](expo-qr.png)

### Steps on your phone

1. Install **Expo Go** from Google Play / the App Store and make sure it is up to date (this project uses **Expo SDK 58**). On iPhone you can also simply point the system **Camera** at the QR code, which opens the link in Expo Go.
2. Connect the phone to the **same Wi-Fi** as this computer.
3. Scan [`expo-qr.png`](expo-qr.png):
   - **Android:** Expo Go → **Scan QR code**.
   - **iPhone:** Camera app → tap the banner.
   - Or copy **`exp://192.168.1.85:8081`** into Expo Go's **Enter URL manually** field (or open the link on the phone).
4. Wait for the JS bundle to download the first time (a few seconds on LAN), then:
   - **First screen = the 5-slide sample tour.** Swipe through or tap **skip**.
   - On the last slide tap **Sign in with Google account** (or **explore the sample first** and use the green **sign in** banner later).
   - In quick-start mode enter the Google email (and optional name) you want for your account → your own plan starts at **0 tasks / 0% / 0-day streak**, with no sample data and no sample banner.
   - Go to **New tasks**, add e.g. “Morning walk” and choose **every day** — it appears on today's list and on future days, with an `every day` pill.
   - Finish a task (or run the focus timer) to turn today green and start a 1-day streak.
   - On **Account** see your stats and repeating plans; use **reset everything to zero** → **reset to zero** to wipe your data and start over with the same account, or **sign out** to return to the sample tour.
5. To try it without Expo Go, open **`http://192.168.1.85:8081`** in Chrome/Safari on the phone (same Wi-Fi) or on this PC. The web preview talks to `http://<host>:4000` automatically.

> These are development servers running on this computer, not a hosted service. They stop when the computer sleeps/restarts or the terminals are closed. After a reboot, or if the Wi-Fi IP changes, follow the next section; links then use the new IP.

---

## Quick start from scratch

**Requirements:** Node.js **20+** and npm on the computer, a phone with **Expo Go (SDK 58)**, and both devices on the same Wi-Fi.

### Terminal 1 — backend (API on port 4000)

```powershell
cd backend
npm install
npm start          # or: npm run dev  (restarts on file changes)
```

Expected startup output (the middle line may show several network adapters; use the **Wi-Fi** one):

```
  Task Management API is running
  Local:    http://localhost:4000
  Phone:    http://<your-computer-ip>:4000  (use the Wi-Fi address below)
            http://192.168.1.85:4000  (Wi-Fi)
  Data:     ...\backend\data\db.json
  Auth:     local sign-in enabled · Google not configured (set GOOGLE_CLIENT_ID)
  Demo seed: enabled (tutorial data only: 10 sample tasks today + 49-day streak history)
  Accounts: each signed-in user starts with zero tasks.
```

### Terminal 2 — frontend (Expo dev server on port 8081)

```powershell
cd mobile
npm install
npx expo start --lan
```

- The terminal prints a fresh QR code and `exp://<your-computer-ip>:8081`; scan it with Expo Go.
- If your IP is not `192.168.1.85`, the links at the top of this README and `expo-qr.png` are for the old IP — use the QR/URL from this terminal instead. Find your IPv4 address with `ipconfig` (Wi-Fi adapter).
- From the repo root, the same thing is available as short scripts:

| Root script | Does |
| --- | --- |
| `npm run install:all` | `npm install` in `backend/` and `mobile/` |
| `npm run backend` | starts the API (`backend/`, port 4000) |
| `npm run mobile` | starts Expo (`mobile/`, LAN, port 8081) |
| `npm run web` | Expo web preview |
| `npm run reset` | calls `POST /api/dev/reset` if the backend is running, otherwise deletes the local DB so it reseeds on next start |
| `npm run typecheck` | `npx tsc --noEmit` in `mobile/` |
| `npm run doctor` | `npx expo-doctor` in `mobile/` |

### Run the checks

```powershell
cd backend
npm test                    # 12 API tests (tutorial, auth, repeats, reset, Google token verification)
cd ..\mobile
npx tsc --noEmit
npx expo-doctor
```

### How the phone finds the backend

Implemented in [`mobile/src/api/client.ts`](mobile/src/api/client.ts):

1. `EXPO_PUBLIC_API_URL` if set — use this for tunnel mode or a deployed backend.
2. Otherwise the computer's LAN IP is read from the Expo dev server (`hostUri`, e.g. `192.168.1.85:8081`) and the app calls **port 4000 on that same host**.
3. Fallbacks: Android emulator `10.0.2.2`, iOS simulator / web on localhost, web `window.location.hostname`.
4. `EXPO_PUBLIC_API_PORT` changes the assumed API port. Requests time out after 10 seconds with a friendly error that includes the API URL it tried.

For tunnel mode (`npx expo start --tunnel`), the JS bundle loads from anywhere but a private `192.168.x.x` API is still unreachable — expose the backend publicly and set `EXPO_PUBLIC_API_URL` in `mobile/.env.local`, then restart Expo.

---

## Enable real Google sign-in

The app already implements the whole flow: `SignInSheet` launches `expo-auth-session`'s Google ID-token request, sends the ID token to `POST /api/auth/google`, and the backend verifies it with Google before creating/reusing the account. You only need to supply your own Google OAuth credentials.

### 1. Create the OAuth client ID (Google Cloud Console)

1. Open <https://console.cloud.google.com/> → create or select a project.
2. Configure the **OAuth consent screen** (Google Auth Platform): External audience, app name, support email, developer contact. While the app is in **Testing**, add your Google account under **Test users**.
3. Go to **Credentials → Create credentials → OAuth client ID** and choose **Web application**.
   - **Authorized JavaScript origins:** `http://localhost:8081` and `http://192.168.1.85:8081` (add your current web origin if the IP changes).
   - **Authorized redirect URIs:** `http://localhost:8081` and `http://192.168.1.85:8081` (Expo's web auth redirects back to the page origin; if Google shows a `redirect_uri_mismatch`, copy the exact URI from the error into this list).
4. Copy the client ID (looks like `1234567890-abc123.apps.googleusercontent.com`).

### 2. Point the backend at it

The backend reads `GOOGLE_CLIENT_ID` from the environment (comma-separate several IDs if you need more than one allowed audience). In PowerShell, in the terminal that runs the backend:

```powershell
cd backend
$env:GOOGLE_CLIENT_ID = "1234567890-abc123.apps.googleusercontent.com"
# Optional: require verified Google sign-in and disable the unverified local form
$env:ALLOW_LOCAL_LOGIN = "false"
npm start
```

`GET /api/auth/config` should now report `"googleEnabled": true`. `NODE_ENV=production` disables both the dev reset route and (unless explicitly set to `true`) local quick sign-in. If you prefer an env file, Node 20.6+ can load it directly: `node --env-file=.env src/server.js` (this repo does not commit a `.env` and `.env*` is git-ignored).

### 3. Point the mobile app at it

Create `mobile/.env.local` (git-ignored) and restart Expo with a cleared cache:

```env
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=1234567890-abc123.apps.googleusercontent.com
# Optional aliases / native build IDs:
# EXPO_PUBLIC_GOOGLE_CLIENT_ID=...        (same as web client)
# EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...    (iOS OAuth client for development builds)
# EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=... (Android OAuth client for development builds)
```

```powershell
cd mobile
npx expo start --lan --clear
```

The sign-in sheet now shows **Continue with Google**; tapping it opens Google's account picker (the backend still accepts the ID token only if its audience matches `GOOGLE_CLIENT_ID`).

### Expo Go, web and native builds — what to expect

- **Web preview** (`http://localhost:8081` / LAN IP): the simplest place to try the full Google popup; it only needs the Web application client ID above.
- **Expo Go on the phone:** Google OAuth redirects in Expo Go are restricted, so the quick-start email form remains the practical path there (when local sign-in is enabled, the sheet also offers **Use local quick sign-in instead**). For verified Google sign-in on a phone, use a **development/production build** (`npx expo run:android` / `npx expo run:ios` or EAS Build) with the Android client (package `com.taskstreak.app` + your signing SHA-1) and/or iOS client (bundle ID `com.taskstreak.app`) added in Google Cloud Console and their IDs in `mobile/.env.local`. Expo Go cannot load custom native OAuth redirect schemes.
- **Before exposing a backend publicly:** turn off local quick sign-in, use HTTPS, keep `GOOGLE_CLIENT_ID` restricted to your origins, and consider replacing the JSON file/AsyncStorage session with a real database and secure storage. The current storage is ideal for a self-hosted personal planner, not for a public multi-tenant service.

## Build the Android APK (EAS)

By default Expo builds an `.aab` (for Google Play), which people cannot install directly on their phones. `mobile/eas.json` adds a `preview` profile that builds an installable **`.apk`** instead:

```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

1. Install the EAS CLI and log in once (a free Expo account is enough):
   ```powershell
   npm install -g eas-cli
   cd mobile
   eas login
   eas init        # links the project and writes extra.eas.projectId into app.json
   ```
2. Point the build at a backend the phone can reach. A standalone APK has no Expo dev server to discover your computer's LAN IP, so without `EXPO_PUBLIC_API_URL` it falls back to `http://10.0.2.2:4000` (emulator only):
   ```powershell
   $env:EXPO_PUBLIC_API_URL = "https://your-deployed-backend.example.com"
   # Optional, for real Google sign-in in the build:
   # $env:EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = "1234567890-abc123.apps.googleusercontent.com"
   ```
3. Build the APK:
   ```powershell
   eas build -p android --profile preview
   ```
   When it finishes, download the `.apk` from the link EAS prints in the terminal (or Expo dashboard → **Builds**).

### Build the APK with GitHub Actions (no Expo login needed)

`.github/workflows/android-apk.yml` builds the same release `.apk` on GitHub's Ubuntu runner (`npm ci` → `expo prebuild --platform android` → `gradlew assembleRelease`) and attaches it to a GitHub Release. Start it from **Actions → Build Android APK → Run workflow** (optionally filling in a backend URL and release tag), or from the CLI:

```powershell
gh workflow run android-apk.yml -f release_tag=v1.0.0-beta
```

The workflow bakes in `EXPO_PUBLIC_API_URL` from the `api_url` input, then the repository variable `EXPO_PUBLIC_API_URL` (**Settings → Secrets and variables → Actions → Variables**), and falls back to `http://192.168.1.85:4000` (the dev machine's LAN backend). `expo-build-properties` sets `android.usesCleartextTraffic: true` so the release APK can reach that plain-HTTP LAN backend (Android blocks cleartext HTTP by default; use an HTTPS backend URL in production to tighten this). Release builds are signed with the Android debug keystore, so the APK installs directly on a phone. The first successful run published tag **`v1.0.0-beta`** with the attached **`task-streak-beta.apk`** (arm64-v8a + armeabi-v7a, ~51 MB).

### Put the `.apk` on GitHub Releases

Don't commit the `.apk` into the normal Git history — attach it to a GitHub Release instead (up to 2 GiB per asset, free bandwidth for public repositories).

- **In the browser:** open the repository → **Releases** → **Draft a new release**, create the tag `v1.0.0-beta` and a title such as `Task Streak 1.0.0 – Public Beta`, drag the `.apk` into the assets box, add a short note about installing and where to send feedback, then **Publish release**.
- **With the GitHub CLI** (handy when the browser upload fails for files over 25 MB):
  ```powershell
  gh release create v1.0.0-beta app.apk --title "Task Streak 1.0.0 – Public Beta" --notes "Android beta. Download the APK, allow install from unknown sources, then send feedback from the app or to abdelkarimelfar1@gmail.com."
  ```
- Share the Releases page: <https://github.com/karimtz999/Todo-App/releases/latest>

---

## Project structure

```
Todo task app/
├── .github/workflows/android-apk.yml  GitHub Actions: build the release APK and attach it to a Release
├── mobile/                           FRONTEND — Expo SDK 58 + Expo Router (runs in Expo Go)
│   ├── app.json                      Expo config: name Task Streak, slug task-streak, scheme taskstreak
│   ├── eas.json                      EAS build profiles (preview → installable .apk)
│   ├── assets/                       App icon, Android adaptive icon + monochrome icon, splash, favicon (flame 99 logo)
│   ├── package.json                  expo, expo-router, expo-auth-session, expo-web-browser, async-storage, …
│   ├── .env.local                    (optional, git-ignored) EXPO_PUBLIC_* overrides
│   └── src/
│       ├── app/
│       │   ├── _layout.tsx           Fonts, StatusBar, Stack; waits for auth restore, mounts SignInSheet + FeedbackSheet + TutorialModal
│       │   └── (tabs)/
│       │       ├── _layout.tsx       Custom <Tabs> + floating BottomNav
│       │       ├── index.tsx         Task management (banner, week strip, goal card, tasks, focus timer)
│       │       ├── new-task.tsx      New task form with repeat chips and start-day stepper
│       │       ├── calendar.tsx      Month grid + selected-day card
│       │       ├── streak.tsx        Streak hero, week strip, month grid, help sheet
│       │       └── account.tsx       Account: signed-out tour card / profile, stats, repeating plans, reset, sign out
│       ├── api/client.ts             API base-URL resolution, bearer token, typed fetch helpers for every route
│       ├── components/               TutorialModal, SignInSheet, FeedbackSheet, FeedbackButton, BetaBanner, DemoBanner,
│       │                             ConfirmDialog, BottomNav, TaskRow, GoalCard, TimerSheet, Flame, StreakHelpSheet,
│       │                             TaskSkeleton, AppText
│       ├── constants/feedback.ts     FEEDBACK_EMAIL (abdelkarimelfar1@gmail.com), mailto + Gmail compose builders
│       ├── context/AuthContext.tsx   Session restore, tutorial + beta-banner flags, sign-in/out, reset, replay tutorial
│       ├── context/AppContext.tsx    Shared selected date, refresh counter, streak count, toasts, sign-in + feedback sheets
│       ├── hooks/useTasks.ts         Task loading, refresh, optimistic completion
│       ├── utils/recurrence.ts       Repeat options, labels, human descriptions
│       ├── utils/date.ts             Local YYYY-MM-DD helpers, week strip, month grids
│       ├── theme.ts                  Light palette, Inter fonts, soft shadows
│       └── types.ts                  Shared TypeScript types (Task, Series, AuthUser, AccountOverview, …)
├── backend/                          BACKEND — Node.js + Express 5 + JSON-file database
│   ├── package.json                  scripts: start, dev, reset, test
│   ├── data/db.json                  created at runtime, git-ignored (schema version 3)
│   ├── test/api.test.js              12 API tests via node:test
│   └── src/
│       ├── server.js                 starts Express on 0.0.0.0:4000, prints LAN URLs + auth/demo status
│       ├── app.js                    routes, validation, scope middleware, error handler
│       ├── store.js                  v3 database, accounts/sessions, tutorial data, recurrence, account reset, streak
│       ├── seed.js                   deterministic 10 sample tasks + 49-day history
│       ├── dates.js                  safe YYYY-MM-DD helpers
│       └── reset.js                  npm run reset
├── docs/screenshots/                 PNG screenshots of the running app (listed above)
├── docs/ui-showcase.jpeg             UI showcase image shown at the top of this README
├── docs/logo.png                     Flame + 99 logo shown at the top of this README
├── Icon/                             Source logo artwork (flame 99, 1024×1024 WebP)
├── UI/                               Source UI showcase artwork (three-phone design sheet)
├── expo-qr.png                       QR for exp://192.168.1.85:8081
├── package.json                      root convenience scripts
├── .gitignore                        ignores node_modules, .expo, dist, .run, backend/data, env files
└── README.md
```

### Database layout (`backend/data/db.json`, version 3)

```jsonc
{
  "version": 3,
  "demo": { "date": "2026-12-26", "tasks": [ /* tutorial tasks */ ], "series": [] },
  "users": [
    {
      "id": "usr_…", "email": "you@gmail.com", "name": "Your Name", "picture": null,
      "provider": "google" | "local", "googleSub": "…", "createdAt": "…",
      "tasks": [ /* only this user's tasks, starting empty */ ],
      "series": [ /* only this user's repeating plans, starting empty */ ]
    }
  ],
  "sessions": [ { "token": "…", "userId": "usr_…", "createdAt": "…", "expiresAt": 1790000000000 } ]
}
```

- Version 2 databases (old single-user demo) migrate automatically: their tasks become the tutorial `demo`, and no account is created. Older version 1 (Moments) databases are replaced with a fresh v3 tutorial.
- Override the file with `DATA_FILE=/path/to/file.json`; override session lifetime only in code (`SESSION_DAYS = 30`).

---

## Backend API

Base URL: `http://localhost:4000` (or `http://192.168.1.85:4000` from a phone). JSON in/out, CORS open.

**Scope rule for all task/series/streak routes**

| Request | Scope |
| --- | --- |
| No `Authorization` header | Shared **tutorial** data (`scope: "tutorial"`) |
| `Authorization: Bearer <valid token>` | That user's **account** (`scope: "account"`) |
| Invalid/expired token or malformed header | `401 { error }` |

### Auth + account endpoints

| Method | Path | Auth | What it does |
| --- | --- | --- | --- |
| `GET` | `/api/auth/config` | none | `{ googleEnabled, googleClientId, localLoginEnabled }` for the sign-in sheet |
| `POST` | `/api/auth/google` | none | Body `{ idToken }`. Verifies Google ID token, finds/creates user by `sub`, returns `{ token, user, created }`. `503` if `GOOGLE_CLIENT_ID` is not set, `401` if Google rejects/does not verify the token |
| `POST` | `/api/auth/local` | none | Body `{ email, name? }`. Development quick sign-in. Creates/reuses an account by email with zero tasks. `403` if local sign-in is disabled, `400` for invalid input |
| `GET` | `/api/auth/me` | Bearer | `{ user }` for the current session |
| `POST` | `/api/auth/logout` | Bearer | `{ ok: true }`; revokes only this token |
| `GET` | `/api/account/overview` | Bearer | `{ user, stats: { totalTasks, completedTasks, openTasks, seriesCount, currentStreak, bestStreak } }` |
| `POST` | `/api/account/reset` | Bearer | Wipes this user's tasks + series only; returns `{ ok, message, removed: { removedTasks, removedSeries }, overview }`. Account and session stay valid |

### Tasks, repeating plans and streak

| Method | Path | Auth | What it does |
| --- | --- | --- | --- |
| `GET` | `/api/tasks?date=YYYY-MM-DD` | scope | Tasks for one day (materializes any repeating plans landing on that day) + `summary` |
| `GET` | `/api/tasks?from=&to=` | scope | Tasks in a date range (used by Calendar; materializes repeating copies in range) |
| `GET` | `/api/tasks` | scope | All tasks (materializes repeating copies through today) + `summary` |
| `POST` | `/api/tasks` | scope | Body `{ title, durationMin, date, important?, recurrence? }` → `201 { task, series? }`. `recurrence` is one of `none` (default), `daily`, `weekly`, `monthly`, `yearly` |
| `GET` | `/api/tasks/:id` | scope | `{ task }` or `404` |
| `PATCH` | `/api/tasks/:id` | scope | Update any of `title`, `durationMin`, `important`, `completed`, `date` → `{ task }`. Recurring copies cannot be moved to another date and `recurrence` cannot be changed (`400`) |
| `DELETE` | `/api/tasks/:id` | scope | Deletes that single day's copy → `204` |
| `GET` | `/api/series` | scope | Repeating plans with `plannedCount` and `completedCount` |
| `DELETE` | `/api/series/:id` | scope | Stops the plan and deletes **all** of its task copies, including completed ones → `204` |
| `GET` | `/api/streak` | scope | `{ today, currentStreak, bestStreak, days }`; empty account → `{ today, currentStreak: 0, bestStreak: 0, days: [] }` |
| `GET` | `/api/health` | none | `{ ok: true, today, time }` |
| `POST` | `/api/dev/reset` | none, disabled in production | `{}` restores the tutorial data; `{ "all": true }` also wipes every account + session (tests/demo cleanup) |

**Task shape**

```json
{
  "id": "9c1d…",
  "title": "Morning walk",
  "durationMin": 20,
  "important": false,
  "completed": false,
  "completedAt": null,
  "date": "2026-12-26",
  "createdAt": "2026-12-26T08:00:00.000Z",
  "recurrence": "daily",
  "seriesId": "ser_4f2a…"
}
```

One-off tasks have `"recurrence": "none"` and `"seriesId": null`. A repeating plan looks like:

```json
{
  "id": "ser_4f2a…",
  "title": "Morning walk",
  "durationMin": 20,
  "important": false,
  "recurrence": "daily",
  "startDate": "2026-12-26",
  "createdAt": "2026-12-26T08:00:00.000Z",
  "plannedCount": 4,
  "completedCount": 2
}
```

(`plannedCount` / `completedCount` are added by `GET /api/series`.)

**Summary shape** (tasks responses): `{ total, completed, remaining, percent, minutesPlanned, minutesCompleted }` with `percent = total === 0 ? 0 : Math.round(completed / total * 100)`.

**Streak day shape:** `{ date, status, total, completed, percent }` for every calendar day from the account's earliest task through today (future dates and other users' tasks excluded). `status` is `done` (all tasks finished), `partial` (some finished — or today while still open), `missed` (past day with tasks planned and none finished), or `none` (rest day). The `days` array is empty for a fresh/reset account.

**Validation:** `title` required, 1–140 characters after trimming/collapsing spaces; `durationMin` whole number 1–600; `date` a real `YYYY-MM-DD`; `important` / `completed` booleans; `recurrence` one of `none, daily, weekly, monthly, yearly`; `from <= to`. Errors: `400 { error, details? }`; missing records: `404`; bad JSON body: `400`; body over 100 kB: `413`.

### Examples (PowerShell)

```powershell
# Health + tutorial data (no token = tutorial scope)
Invoke-RestMethod http://localhost:4000/api/health
Invoke-RestMethod http://localhost:4000/api/streak

# Quick-start sign-in (development) -> get a token
$session = Invoke-RestMethod -Method Post http://localhost:4000/api/auth/local `
  -ContentType 'application/json' -Body '{"email":"you@gmail.com","name":"Your Name"}'
$headers = @{ Authorization = "Bearer $($session.token)" }

# Confirm the new account is empty
Invoke-RestMethod http://localhost:4000/api/account/overview -Headers $headers

# Create a daily repeating task starting today
$today = Get-Date -Format 'yyyy-MM-dd'
$body = @{ title = 'Morning walk'; durationMin = 20; date = $today; recurrence = 'daily' } | ConvertTo-Json
$created = Invoke-RestMethod -Method Post http://localhost:4000/api/tasks -Headers $headers `
  -ContentType 'application/json' -Body $body
$created.task.id   # complete today's copy:
Invoke-RestMethod -Method Patch "http://localhost:4000/api/tasks/$($created.task.id)" -Headers $headers `
  -ContentType 'application/json' -Body '{"completed":true}'

# Check the account's repeating plans and 1-day streak
Invoke-RestMethod http://localhost:4000/api/series -Headers $headers
Invoke-RestMethod http://localhost:4000/api/streak -Headers $headers

# Reset only this account to zero (still signed in)
Invoke-RestMethod -Method Post http://localhost:4000/api/account/reset -Headers $headers `
  -ContentType 'application/json' -Body '{}'

# Sign out (revokes this token)
Invoke-RestMethod -Method Post http://localhost:4000/api/auth/logout -Headers $headers `
  -ContentType 'application/json' -Body '{}'
```

### Environment variables

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | backend | `4000` | API port |
| `HOST` | backend | `0.0.0.0` | Listen address |
| `DATA_FILE` | backend | `backend/data/db.json` | JSON database path |
| `GOOGLE_CLIENT_ID` | backend | unset | Google OAuth client ID(s), comma-separated; enables `POST /api/auth/google` + `googleEnabled` |
| `ALLOW_LOCAL_LOGIN` | backend | enabled unless `NODE_ENV=production` | Set `false` to require Google sign-in; `true` to force the local form even in production |
| `NODE_ENV` | backend | unset | `production` disables `POST /api/dev/reset` and local quick sign-in by default |
| `DEMO_SEED` | backend | enabled | `false` starts with an empty tutorial record |
| `LOG_REQUESTS` | backend | enabled | `false` silences per-request logs |
| `EXPO_PUBLIC_API_URL` | mobile | unset | Full backend URL override (tunnel, deployed API, or an `.apk` build — required for standalone builds) |
| `EXPO_PUBLIC_API_PORT` | mobile | `4000` | Backend port when auto-detecting the LAN host |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | mobile | unset | Web OAuth client ID (falls back to the server's `googleClientId`) |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | mobile | unset | Platform OAuth client IDs for development/production builds |

---

## Verification

Checked on this machine on **26 Dec 2026** (Windows, Node v25.2.1, system date 2026-12-26):

- **Backend tests — 12/12 pass** (`cd backend && npm test`): tutorial data (10 tasks, 7 done, 70%; 35-day streak; 50 days: 39 done, 8 partial, 3 missed), auth config, local sign-in validation + empty account + 401s, one-off task/streak, daily repeats, weekly/monthly (Jan 31 → Feb 28 → Mar 31 → Apr 30) / yearly (Feb 29 → Feb 28) repeats, stopping a plan, account reset isolation, logout, tutorial reset, and Google ID-token verification with a mocked `tokeninfo` response (audience, issuer, expiry, verified email; same `sub` reuses the account).
- **`npx tsc --noEmit`** in `mobile/` — clean (exit 0).
- **`npx expo-doctor`** — **20/20 checks passed**.
- **`npx expo export --platform android --output-dir .export-check`** — production Android bundle built (Hermes bytecode, ~3.4 MB JS bundle plus assets); folder removed after checking.
- **LAN delivery** — Expo manifest at `http://192.168.1.85:8081` with `expo-platform: android` returns `name: Task Streak`, `slug: task-streak`, `scheme: taskstreak`, `hostUri: 192.168.1.85:8081`, `sdkVersion: 58.0.0`; the Android bundle URL responds `200` (**7,241,382 bytes**). Backend `/api/health` answers on both `http://localhost:4000` and `http://192.168.1.85:4000`.
- **Browser end-to-end against the real backend** (Chrome, 390×844, zero console errors):
  - **Accounts / tutorial / repeating tasks — 72/72 checks passed:** first launch shows the 5-slide tour over sample data; slides, back/next, sign-in from the last slide, invalid-email error, Google-email quick sign-in → welcome toast → empty account (0 tasks, 0 streak, empty Calendar/Streak, zero Account stats, no sample banner, token + tutorial flag stored); repeat chips + explanations; daily and monthly tasks saved and shown with pills; focus timer completes the daily copy → 1/2, 50%, 1-day streak, 1 repeating plan done; reload keeps session + data; reset dialog cancel keeps data; confirm reset → zero stats/tasks/streak/plans with session still valid; one-off task after reset; sign out → sample data returns, token cleared, tour not shown again; replay tour, skip, close sign-in; sign in again with the same email → same account (`created: false`, same id) with “Remember me” still there.
  - **Task / timer / new-task / calendar regression — 23/23 checks passed:** complete from timer → 8/10, 80% → backend persisted → un-complete → 7/10; empty future day; Calendar opens on current month; next month keeps day-of-month; **today** pill; select tomorrow; add-from-Calendar prefills tomorrow; custom 75-min duration layout; new task persisted with duration 75, important, pending; appears on the chosen day.
  - **Streak regression — 32/32 checks passed:** 35-day hero; week strip statuses (partly done Monday, flames Tue–Fri, orange `!` today, dashed Sunday); month grid done/partial/today/upcoming labels for the current date; help sheet; select another day and future day; previous month with before-tracking/missed/partial/done labels; next month; down-arrow and selected-day strip navigate to the right day (3/5, 60%); finishing all 10 today → green flame, 10/10, 100%, still 35 days; un-completing all 10 → 0/10, orange `!` not red, streak counted to yesterday (34), best 34; reset restores 35/35 and 7/10.
  - **Feedback & beta banner — 12/12 checks passed** (Microsoft Edge headless, 390×844, real backend, zero console errors): first launch after **skip** shows the dark **“You're on the beta! Tap Feedback anytime to report a bug or share an idea.”** banner on Task management; its **Feedback** button opens the sheet showing **`abdelkarimelfar1@gmail.com`**; picking **idea**, typing a message and tapping **open Gmail & send** calls `window.open` with `https://mail.google.com/mail/?view=cm&fs=1&to=abdelkarimelfar1%40gmail.com&su=%5BTask%20Streak%20beta%5D%20Idea&body=…` (message + app version + platform prefilled); toast “Opening Gmail — press send to deliver your feedback”; the banner disappears and stays gone after reload (`taskstreak.beta-banner-seen`); **Feedback** pill in the Streak header and **Report a bug / Send feedback** button at the bottom of Streak; **Feedback** pill in the Account header and the Account feedback card with the Gmail address; the sheet closes from its × — also verified the native `mailto:abdelkarimelfar1@gmail.com?subject=…&body=…` builder used on Android/iOS.
- **Screenshots** in `docs/screenshots/` were all regenerated from the running app on 26 Dec 2026 (including the new tour, sign-in, empty account, daily-repeat form, repeating task list, account and reset-confirm pictures), and `beta-banner.png`, `feedback-sheet.png`, `streak-feedback.png`, `feedback-account-card.png` were added for the feedback UI.
- **QR** `expo-qr.png` decodes to `exp://192.168.1.85:8081`.
- **Live state left clean:** tutorial record for 2026-12-26 (10 tasks today, 7 done, 70%; 206 tasks total; 35-day streak), **0 user accounts / 0 sessions**.

**Not checked here**

- **Real Google OAuth against Google servers** — no OAuth client ID exists for this repo yet, so the live popup/consent flow has not been exercised end-to-end; it is implemented via `expo-auth-session` and the backend verification is unit-tested with mocked tokeninfo. Configure it with [Enable real Google sign-in](#enable-real-google-sign-in) and test with your own client ID.
- **Physical phone / emulator** — none attached to this machine, so the actual scan-QR-and-open in Expo Go on your phone is your step. LAN URLs and the Android bundle were verified from the computer, and the flows were exercised in the 390×844 browser preview.
- **Public hosting / app-store package** — the backend is not deployed. The links above are LAN development links. A standalone beta APK **was** built and attached to GitHub Release `v1.0.0-beta` (`task-streak-beta.apk`) by GitHub Actions (`.github/workflows/android-apk.yml`); `mobile/eas.json` is also ready for `eas build -p android --profile preview`. The APK has `EXPO_PUBLIC_API_URL=http://192.168.1.85:4000` baked in, so it only reaches the backend while the dev machine's backend is running and the phone is on the same Wi-Fi/LAN. Deploy the backend (HTTPS) and rebuild with `EXPO_PUBLIC_API_URL` set to that URL to use the app outside your Wi-Fi. The release is on a private repository, so only people with repository access can download it unless the repository is made public.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Phone can't open `exp://…` / stays on “Downloading…” | Phone and computer must be on the **same Wi-Fi** (not a guest/isolated network). Use `exp://<pc-ip>:8081` (LAN), never `localhost`. Restart Expo with `cd mobile && npx expo start --lan`. Check the IP with `ipconfig`. |
| Link/QR shows an old IP | The IP is baked into the current links and `expo-qr.png`. Use the QR/URL printed by the running `expo start --lan`, or regenerate them for the new IP. |
| App opens but shows **“Can't reach the server”** | Start the backend (`cd backend && npm start`), then open `http://<pc-ip>:4000/api/health` in the **phone's browser**. If that fails, allow Node.js through Windows Firewall on **Private** networks (or run the firewall rule as admin). Fallback: set `EXPO_PUBLIC_API_URL` to a reachable backend and restart Expo. |
| Google button does nothing / sign-in sheet only shows the email form | That is quick-start mode (no `GOOGLE_CLIENT_ID`). Either enter your Google email to create your account, or configure real Google sign-in — see [Enable real Google sign-in](#enable-real-google-sign-in). |
| `redirect_uri_mismatch` or Google says the app isn't verified | Add the exact authorized redirect URI/origin from the Google error to your Web OAuth client; while the consent screen is in Testing, add your Google account as a test user. |
| Google sign-in returns `503` | Backend has no `GOOGLE_CLIENT_ID`. Set it in the backend's environment and restart. |
| Want to require real Google only | Set `ALLOW_LOCAL_LOGIN=false` (or `NODE_ENV=production`) on the backend, then restart. Users can no longer use the email quick form. |
| Expo Go says the project needs a newer SDK | Update Expo Go from the store (SDK 58 required). |
| Port 4000 already in use | `$env:PORT="4001"; npm start` in `backend/`, then start Expo with `$env:EXPO_PUBLIC_API_PORT="4001"; npx expo start --lan`. |
| Port 8081 already in use | Stop the other Expo/Metro process or run `npx expo start --port 8082` and update the link/QR. |
| I want the sample data reset | `cd backend && npm run reset` (or `POST /api/dev/reset` with `{}`). Add `{ "all": true }` only if you also want to delete all accounts/sessions. |
| I reset my account — where did the sample tour go? | Reset to zero keeps you signed in with an empty account (that is the point). Sign out to see the sample tour again, or replay the tour from that signed-out Account screen. |
| Tunnel mode (`npx expo start --tunnel`) | Bundle loads anywhere, but the phone cannot reach private `192.168.x.x` APIs — expose the backend publicly and set `EXPO_PUBLIC_API_URL`. |
| Node prints `Engine`/deprecation warnings | Harmless on Node 25; the project targets Node ≥ 20. |

---

## Design notes

- **Task management** follows the light editorial reference: lowercase typography, warm off-white page, white cards with soft shadows, oversized percentage, 10-dot goal grid, black circular `start` buttons, floating dark bottom nav. The green **sample tour data** banner is the one addition in tutorial mode; it disappears for signed-in accounts.
- **Streak** follows the hand-drawn flame reference: near-white page, down arrow and `?` circle, bold `Streak` title, Mon–Sun strip with SVG flames / orange `!` / red `×` / dashed circles, glow behind the hero count, pale gray rounded month card with status dots and a dark selected pill. Selected-day strip, personal best and guide sheet are additions in the same style.
- **Tutorial, sign-in, account and confirm dialogs** reuse the same rounded cards, Inter type and green/ink accent palette so the new account system feels native to the original two references rather than bolted on.
- **Recurring plans never drift:** streaks and repeating copies are derived/materialized from real tasks, and account reset deletes data rather than keeping counters, so re-login, reset and day changes always leave consistent numbers.
