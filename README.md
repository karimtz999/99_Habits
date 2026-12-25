# Task Streak — Task Management + Streak

A real, full-stack mobile app built from the reference designs in this folder:

- **React Native + Expo SDK 58** frontend that runs in **Expo Go** on your physical phone.
- **Node.js + Express 5** backend with a JSON-file database that persists every task and completion. The streak is calculated by the backend from that real task history.
- Four tabs in one light, editorial visual language: **Task management**, **New tasks**, **Calendar** and **Streak** — an SVG flame with your current streak, a Mon–Sun week strip and a month calendar with per-day status dots.

| Reference | Screen in the app | Screenshot |
| --- | --- | --- |
| `76e5a97189e00b19b324cba80a1cacbc.jpg` — light "Task management" | **Task management** tab | `docs/screenshots/tasks.png` |
| `86ae360e77372a38370e1846dea78483.jpg` — light "Streak" | **Streak** tab | `docs/screenshots/streak.png` |
| — (own layout, borrowing the Streak reference's status dots) | **Calendar** tab | `docs/screenshots/calendar.png` |

Every screenshot of the running app is in [`docs/screenshots/`](docs/screenshots): task screen (`tasks.png`), focus timer (`focus-timer.png`), new-task form (`new-task.png`), calendar (`calendar.png`), streak (`streak.png`) and the streak guide sheet (`streak-help.png`).

> The old `fb97eb8865002ecd2b786e7f7e1229af.jpg` reference (dark "trove" mood wheel) went with the removed Moments/emotions feature. The file is still in the folder for history, but nothing in the app uses it.

---

## 1. Where is the frontend and where is the backend?

| Part | Folder | Stack | What it is |
| --- | --- | --- | --- |
| **Frontend** (mobile app) | **`mobile/`** | Expo SDK 58.1.5, React Native 0.88, React 19.3, Expo Router 58, TypeScript | The app your phone runs in **Expo Go**. All screens, navigation, animations, fonts and API calls live here. |
| **Backend** (API + database) | **`backend/`** | Node.js (≥ 20), Express 5, `cors`, JSON file storage | REST API on port **4000**. Validates requests, stores tasks in `backend/data/db.json` and computes the streak from them. |

> **Short version:** run the backend from **`backend/`**, run the Expo dev server from **`mobile/`**, then scan the QR code with **Expo Go** on your phone.

```
Todo task app/
├── mobile/                      ← FRONTEND (Expo React Native app, runs in Expo Go)
│   ├── app.json                 Expo config (name: Task Streak, slug: task-streak, scheme: taskstreak, SDK 58)
│   ├── package.json             expo, expo-router, react-native-svg, expo-font, …
│   ├── assets/                  App icons + splash assets
│   └── src/
│       ├── app/                 Expo Router routes (file-based)
│       │   ├── _layout.tsx      Fonts, StatusBar, root <Stack>
│       │   └── (tabs)/
│       │       ├── _layout.tsx  JS <Tabs> with the custom floating BottomNav
│       │       ├── index.tsx    Task management screen (week strip, goal card, tasks, timer)
│       │       ├── new-task.tsx New task form  →  POST /api/tasks
│       │       ├── calendar.tsx Month grid + selected-day summary
│       │       └── streak.tsx   Streak screen  →  GET /api/streak
│       ├── api/client.ts        API base-URL resolution + typed fetch helpers
│       ├── components/          BottomNav, GoalCard, TaskRow, TaskSkeleton, TimerSheet,
│       │                        Flame (Flame + StreakFlame), StreakHelpSheet, AppText
│       ├── constants/streak.ts  Streak palette + Monday-first weekday labels
│       ├── context/AppContext.tsx Shared selected date, refresh counter, streak count, toasts
│       ├── hooks/useTasks.ts    Task loading / refresh / optimistic completion
│       ├── utils/               date helpers, haptics
│       ├── theme.ts             Colors, fonts, shadows
│       └── types.ts             Shared TypeScript types
├── backend/                     ← BACKEND (Express REST API + JSON database)
│   ├── package.json             scripts: start, dev, reset
│   ├── data/db.json             Created automatically at runtime (tasks only)
│   └── src/
│       ├── server.js            Starts the API on 0.0.0.0:4000, prints LAN URLs
│       ├── app.js               Express routes, validation, error handling
│       ├── store.js             JSON-file persistence, demo seeding, streak calculation
│       ├── seed.js              10 demo tasks for today + 49 days of history
│       ├── dates.js             Safe YYYY-MM-DD helpers
│       └── reset.js             `npm run reset` — restores demo data
├── docs/screenshots/            Verified screenshots of the running app
├── expo-qr.png                  QR code for exp://192.168.1.85:8081 (scan with Expo Go)
├── package.json                 Root convenience scripts (backend / mobile / web / reset / typecheck / doctor)
├── .gitignore
├── 76e5a97189e00b19b324cba80a1cacbc.jpg   Reference: Task management screen
├── 86ae360e77372a38370e1846dea78483.jpg   Reference: Streak screen
├── fb97eb8865002ecd2b786e7f7e1229af.jpg   Older reference from the removed Moments tab (unused)
└── README.md                    ← you are here
```

---

## 2. Run it on your phone right now

The backend and Expo dev server were already started on this computer during setup. While they are still running and your phone is on the **same Wi-Fi**:

| What | Address |
| --- | --- |
| Backend API | `http://192.168.1.85:4000` |
| Expo dev server | `http://192.168.1.85:8081` |
| Expo Go URL | **`exp://192.168.1.85:8081`** |
| QR code | [`expo-qr.png`](expo-qr.png) (root of this folder) |

![Expo Go QR code](expo-qr.png)

### Steps on your phone

1. Install **Expo Go** from the Play Store / App Store and make sure it is up to date (this project uses **Expo SDK 58**, so Expo Go must support SDK 58).
2. Connect your phone to the **same Wi-Fi network** as this computer (`Wally 2`).
3. Open **Expo Go → Scan QR code** on Android (on iPhone, scan with the **Camera** app), then point it at `expo-qr.png`.
   - Alternatively, type `exp://192.168.1.85:8081` into Expo Go's "Enter URL manually" field.
4. The JS bundle loads (a few seconds the first time) and the **Task management** screen opens with today's 10 demo tasks (7 done = 70%) and 3 pending.
5. Swipe/tap the tabs at the bottom: **Task management**, **New tasks**, **Calendar**, **Streak** (the 4th tab shows a 35-day demo streak).

> **Important:** the two servers are normal background processes on this computer, not Windows services. They run until you stop them or reboot. After a reboot (or if your Wi-Fi IP changes), start them again with Section 3 — the QR code must then point at the new IP.
>
> Logs and PID files from the current live session are in `.run/` (`expo.out.log`, `backend.out.log`, `expo.pid`, `backend.pid`).

---

## 3. Quick start from scratch

Requirements: **Node.js 20+** and npm on the computer; **Expo Go (SDK 58)** and a phone on the same Wi-Fi.

### Terminal 1 — backend (API on port 4000)

```powershell
cd backend
npm install
npm start          # or: npm run dev   (restarts on file changes)
```

You should see:

```
  Task Management API is running
  Local:    http://localhost:4000
  Phone:    http://<your-computer-ip>:4000  (use the Wi-Fi address below)
            http://192.168.1.85:4000  (Wi-Fi)
  Data:     ...\backend\data\db.json
  Demo seed: enabled (demo tasks for today + 49-day streak history)
```

### Terminal 2 — frontend (Expo dev server on port 8081)

```powershell
cd mobile
npm install
npx expo start --lan
```

- The terminal prints a QR code and the URL `exp://<your-computer-ip>:8081`.
- Scan it with Expo Go as described above.
- Or, from the repo root: `npm run backend` and `npm run mobile` do the same thing.

### Optional — browser preview on the computer

```powershell
cd mobile
npm run web        # or press "w" in the Expo terminal → http://localhost:8081
```

The web preview calls the backend at `http://localhost:4000`. (Web support is included via `react-native-web`; the phone in Expo Go remains the primary target.)

---

## 4. How the phone finds the backend

Defined in [`mobile/src/api/client.ts`](mobile/src/api/client.ts):

1. **`EXPO_PUBLIC_API_URL`** — if set, it is used as-is. Use this for tunnel mode or a deployed backend.
2. **Otherwise, automatic LAN detection** — the app reads the computer's Wi-Fi IP from the Expo dev server (`Constants.expoConfig.hostUri` / `debuggerHost`, e.g. `192.168.1.85:8081`) and calls **port 4000 on that same computer**. On this machine that is `http://192.168.1.85:4000`, so no configuration is needed.
3. **Fallbacks** — Android emulator `10.0.2.2`, iOS simulator / web `localhost`.

Other details:

- `EXPO_PUBLIC_API_PORT` changes the assumed backend port (default `4000`).
- Requests time out after 10 s and show a friendly message on screen ("Can't reach the server. Make sure the backend is running and your phone is on the same Wi-Fi.").
- The API base URL is also shown in error states so it is easy to see what the phone tried.

### Override for tunnel mode / deployed API

Create `mobile/.env.local` (or set the variable in your shell before `npx expo start`):

```env
# Phone on another network / using `npx expo start --tunnel`:
EXPO_PUBLIC_API_URL=https://your-public-backend-url
```

With `--tunnel`, the phone can load the JS bundle from anywhere, but it still cannot reach a private `192.168.x.x` address — expose the backend publicly (ngrok, Cloudflare Tunnel, a VPS…) and point `EXPO_PUBLIC_API_URL` at it. Restart Expo after changing env variables.

---

## 5. What the app does

### Task management tab (`/`, `mobile/src/app/(tabs)/index.tsx`)

- Lowercase **month header** (`december`) with `<` / `>` chevrons that move the selected day by one week.
- **7-day strip** centered on the selected day, with month-wrapping dates, "today" emphasis and a dark active pill.
- **Goal card**: `today's tasks goal`, `X/Y completed`, large percentage and a 10-dot progress grid (done dots dark green).
- **Task list** — pending tasks first, completed ones after:
  - pending: optional orange `very important` pill, gray duration pill, title, black circular **start** button;
  - completed: green `✓ done` pill, struck + dimmed title, gray pill with a check icon; tap the row to move it back to pending.
- **Focus timer sheet** (tap **start**): dark bottom sheet with countdown (`durationMin × 60`), pause / resume, progress bar, auto-complete at `0:00`, **complete** button (`PATCH { completed: true }`), inline error handling. Completing updates the goal card, the list, the bottom-nav subtitle and the Calendar.
- Pull-to-refresh, skeleton loader, empty state ("nothing planned yet"), and an error state with the API URL and a retry button.
- Selecting a date elsewhere (Calendar, New tasks, Streak) updates `selectedDate` and the week strip recenters when the tab gains focus.

### New tasks tab (`/new-task`, `mobile/src/app/(tabs)/new-task.tsx`)

- Editorial form: title, duration chips (`15 / 30 / 50 / 90 / 120` min + custom whole number 1–600), `very important` toggle, and a day stepper with a tap-for-today shortcut.
- Submitting sends `POST /api/tasks`, bumps the shared data version so other screens refresh, selects the chosen date and returns to the Task management tab with a toast.
- Double-submit protection, inline validation and server-error display.

### Calendar tab (`/calendar`, `mobile/src/app/(tabs)/calendar.tsx`)

- 6-row, Sunday-first **month grid** with the selected day as a dark circle, today marked in green, legend for `done` (green dot) and `still open` (orange dot), up to 3 dots per day.
- Month arrows keep the day-of-month clamped to the target month's length; the **today** pill jumps back to the current date.
- Loads a range via `GET /api/tasks?from=&to=` and shows a **selected day** summary card: open tasks, completed count, percent ring, **add a task** (opens the form prefilled for that day) and **view task(s)** (jumps to the Task tab).
- Refresh on focus and after mutations (shared `dataVersion`).

### Streak tab (`/streak`, `mobile/src/app/(tabs)/streak.tsx`)

- The light **Streak** screen from `86ae360e…jpg`: down-arrow button top-left (returns to the Task tab), `?` circle top-right (opens the guide sheet), bold **Streak** title.
- **Mon–Sun week strip** for the week containing today:
  - green day (all tasks done) → hand-drawn SVG **flame**;
  - today while still open, or a day that was partly done → orange **`!`** circle;
  - a past day that was missed → red **`×`** circle;
  - future or rest days → **dashed circle with the date number**.
- **Hero**: a large hand-drawn SVG flame with the current streak count overlaid in bold Inter with a thick white outline, and the caption `N Days following your plan` (or "Finish a task to start your streak" when the count is 0).
- **Month calendar card** (soft gray, large radius): `←` / `→` month arrows, Monday-first `Mo Tu We Th Fr Sa Su` header, and a colored dot under every tracked day — green `done`, orange `partial`, red `missed`, none for rest days, before tracking started or future dates. The selected day is a dark pill with a white number and dot; today gets a subtle tint when another day is selected.
- **Selected-day strip** below the card: `today · friday, december 25` / `3 of 5 tasks done · 60%` (or `rest day · no tasks planned`, `upcoming · nothing planned yet`); tapping it opens that day on the Task tab. A `personal best · N days` line sits underneath.
- `?` opens the **StreakHelpSheet** bottom sheet ("how it works · your streak"), explaining all five markers: green day, orange day, red day, rest day and today, with a `got it` button.
- Pull-to-refresh, loading ("counting your days…"), error state with retry, inline refresh error, and automatic refetch on focus and whenever tasks change elsewhere (`dataVersion`). It reports `currentStreak` to the app context, which powers the bottom-nav subtitle.

**How the streak is counted** (all on the backend, `GET /api/streak`):

| Day status | When | Week strip | Calendar |
| --- | --- | --- | --- |
| `done` | every planned task is finished | flame | green dot |
| `partial` | some tasks finished, **or today while the day is still open** | orange `!` | orange dot |
| `missed` | a **past** day with tasks planned and none finished | red `×` | red dot |
| `none` | rest day — nothing planned | dashed date circle | no dot |

- A day with `completed > 0` (green **or** orange) counts toward the streak. A `missed` day breaks it. A `none` rest day is skipped — it neither adds to nor breaks it.
- **Today** starts counting as soon as at least one task is done. Until then the streak is measured up to yesterday, so an unfinished day never costs you, and today is never shown as missed (it stays orange `!`).
- `bestStreak` is the longest run of counting days in the tracked history.
- Future dates are not in `days`; the calendar shows them as upcoming with no dot.

### Bottom navigation (`mobile/src/components/BottomNav.tsx`)

- Floating dark rounded bar with the active tab larger and a live subtitle:
  - Task management: `10 tasks today`, `1 task for this day`, `no tasks planned`, `no tasks today yet`;
  - New tasks: `plan something new`;
  - Calendar: `pick any day`;
  - Streak: `35 days streak`, `1 day streak`, `no streak yet · start today`, `counting your days…`.
- Horizontally swipeable to reach all four tabs; auto-scrolls to the active one.

### Persistence

- Every action hits the real backend: new tasks, completions / un-completions from the timer or row taps, and they all survive an app reload. The streak is never stored on its own — it is recomputed from the task history on every `GET /api/streak`, so it responds immediately when you complete or un-complete tasks.
- Fonts: Inter (400/500/600/700) is bundled via `@expo-google-fonts/inter` and loaded with `expo-font`. The flames are vector SVG (`react-native-svg`), so they stay crisp on every screen density.

---

## 6. Backend API

Base URL: `http://localhost:4000` (or `http://192.168.1.85:4000` from the phone). JSON in/out. CORS is open for the Expo dev origins.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | API name, status, today's date and endpoint list |
| `GET` | `/api/health` | `{ ok, today, time }` |
| `GET` | `/api/tasks?date=YYYY-MM-DD` | `{ date, tasks, summary }` for one day |
| `GET` | `/api/tasks?from=&to=` | `{ from, to, tasks }` for a date range (Calendar) |
| `GET` | `/api/tasks` | All tasks + summary |
| `POST` | `/api/tasks` | Create — body `{ title, durationMin, date, important? }` → `201 { task }` |
| `GET` | `/api/tasks/:id` | One task → `{ task }` |
| `PATCH` | `/api/tasks/:id` | Update any of `title`, `durationMin`, `important`, `completed`, `date` → `{ task }` |
| `DELETE` | `/api/tasks/:id` | Delete → `204` |
| `GET` | `/api/streak` | `{ today, currentStreak, bestStreak, days }` — one `days` entry per calendar day from the first tracked day through today |
| `POST` | `/api/dev/reset` | Restore the demo data (disabled when `NODE_ENV=production`) |

**Task shape**

```json
{
  "id": "uuid",
  "title": "Complete project report",
  "durationMin": 50,
  "important": true,
  "completed": false,
  "completedAt": null,
  "date": "2026-12-25",
  "createdAt": "2026-12-25T10:00:00.000Z"
}
```

**Streak response shape** (`days` has one entry per calendar day, oldest first; future dates are omitted)

```json
{
  "today": "2026-12-25",
  "currentStreak": 35,
  "bestStreak": 35,
  "days": [
    { "date": "2026-11-06", "status": "done", "total": 4, "completed": 4, "percent": 100 },
    { "date": "2026-11-07", "status": "missed", "total": 3, "completed": 0, "percent": 0 },
    { "date": "2026-11-08", "status": "done", "total": 5, "completed": 5, "percent": 100 },
    { "date": "2026-11-09", "status": "partial", "total": 4, "completed": 2, "percent": 50 },
    "… one entry per calendar day …",
    { "date": "2026-12-25", "status": "partial", "total": 10, "completed": 7, "percent": 70 }
  ]
}
```

- `status`: `done` (all tasks finished), `partial` (some finished — or today while still open), `missed` (past day, tasks planned, none finished), `none` (rest day).
- `percent` is `Math.round(completed / total × 100)` (`0` when nothing was planned).
- `currentStreak` counts consecutive counting days (`completed > 0`) going back from today — or from yesterday when nothing is done today yet — skipping `none` days and stopping at a `missed` day. `bestStreak` is the longest such run in the tracked history.

Validation: `title` required, 1–140 chars; `durationMin` whole number 1–600; `date` must be a real `YYYY-MM-DD`; `important` / `completed` booleans. Errors return `{ "error": "message", "details": [...] }` with status `400`; missing task `404`.

**Examples**

```powershell
# Health
Invoke-RestMethod http://localhost:4000/api/health

# Create a task for today
Invoke-RestMethod -Method Post http://localhost:4000/api/tasks `
  -ContentType 'application/json' `
  -Body '{"title":"Plan weekend hike","durationMin":75,"important":true,"date":"2026-12-25"}'

# Complete it
Invoke-RestMethod -Method Patch http://localhost:4000/api/tasks/<id> `
  -ContentType 'application/json' -Body '{"completed":true}'

# Read the streak calendar computed from the task history
Invoke-RestMethod http://localhost:4000/api/streak

# Restore demo data
Invoke-RestMethod -Method Post http://localhost:4000/api/dev/reset `
  -ContentType 'application/json' -Body '{}'
```

### Data, seeding and reset

- Data is stored in **`backend/data/db.json`** (created automatically; override with `DATA_FILE=/path/to/file.json`). It holds only tasks — there is no emotions/moments data anymore. A database created by the old Moments version (`version: 1`) is replaced automatically with a fresh demo database (`version: 2`) the first time this backend starts.
- On first start (and once per new calendar day when that day has no tasks yet) the backend seeds **10 demo tasks for "today"**:
  - 7 completed — Morning inbox triage 20 min, Review sprint board 45 min, Team stand-up meeting 30 min, Update expense sheet 30 min, Reply to design feedback 45 min, Call Sarah about the venue 120 min, Plan tomorrow's top three 15 min;
  - 3 pending — **Complete project report** 50 min (`very important`), **Attend meeting with client** 90 min, **Call Sarah about the new project** 120 min → **7/10 = 70%**.
- A fresh database also gets **49 days of history** before today (`2026-11-06` → `2026-12-24` for the live demo on `2026-12-25`), built as:
  - **39 fully completed days** (3–5 tasks each, all green);
  - **7 partial days** (~60% of the day's tasks done, orange) at offsets 5, 12, 19, 26, 33, 40 and 46 days before today → `2026-12-20`, `12-13`, `12-06`, `11-29`, `11-22`, `11-15`, `11-09`;
  - **3 missed days** (planned tasks, none done, red) at offsets 35, 41 and 48 days before today → `2026-11-20`, `11-14`, `11-07`.
- The demo therefore contains **50 tracked days**: 39 green, 8 orange (7 past + today) and 3 red — **206 tasks** in total (178 completed, 28 open). Today is orange (`partial`, 7/10 = 70%); the current streak is **35 days** (`2026-11-21` → `2026-12-25`, broken earlier by the missed `2026-11-20`) and the best streak is also **35**.
- Because the streak is derived, changing tasks changes it right away: complete one of today's pending tasks → still 35 days; complete all 10 → today turns from the orange `!` into a flame (`done`, 100%), still 35 days; un-complete every task of today → the streak is measured up to yesterday (34 days) and today stays orange.
- `DEMO_SEED=false` starts with an empty database; `NODE_ENV=production` disables the dev reset route; `LOG_REQUESTS=false` silences request logging; `PORT` / `HOST` change the listen address (defaults `4000` / `0.0.0.0`).

**Reset to the demo state**

```powershell
cd backend
npm run reset
```

- If the backend is running, the script calls `POST /api/dev/reset` and restores the demo data immediately (no restart needed) and prints `Demo data restored on the running backend (10 tasks today, 35-day streak).`
- If it is not running, the script deletes `backend/data/db.json`; the next `npm start` reseeds it.
- From the repo root: `npm run reset`.

---

## 7. Verification

**Checked here**

- `npx tsc --noEmit` in `mobile/` — clean.
- `npx expo-doctor` — **20/20** checks passed.
- `npx expo export --platform android` — production Android bundle builds (Hermes bytecode + all fonts/assets).
- Expo dev server on `--lan --port 8081`: manifest at `http://192.168.1.85:8081` returns name `Task Streak`, `hostUri: 192.168.1.85:8081`, `sdkVersion: 58.0.0`; the Android bundle from the LAN `launchAsset` URL downloads successfully (6,976,255 bytes, HTTP 200).
- Backend reachable on `http://localhost:4000` and `http://192.168.1.85:4000`; `/api/health` → `{"ok":true,…}`; `/api/streak` → `today: 2026-12-25`, `currentStreak: 35`, `bestStreak: 35`, 50 days (39 `done`, 8 `partial`, 3 `missed`), today `partial 7/10 = 70%`; `GET /api/moments` now returns `404`.
- End-to-end UI run in Chrome (390×844) against the real backend — **32/32 checks passed**, zero console errors:
  - Streak tab opens with the 35-day hero, `Days following your plan`, week strip (flames Mon–Thu, orange `!` for today, dashed 26/27), December grid (green / orange dots, dark selected pill on 25), selected-day strip `7 of 10 tasks done · 70%`, `personal best · 35 days`, and bottom-nav subtitle `35 days streak`;
  - the `?` guide sheet opens with the five markers and closes via `got it`;
  - selecting other days updates the selected-day strip (Dec 20 → `3 of 5 tasks done · 60%`; a future day → `upcoming · nothing planned yet`);
  - month navigation: November (missed 7/14/20, partial 9/15/22/29, 1–5 before tracking) → December → January 2027 (upcoming, no dots) → back; the down arrow returns to the Task tab, and the selected-day strip opens the Task tab on that date (`3/5 completed`, `60%` on Dec 20);
  - finishing today's 3 remaining tasks changes today to `done` / green flame / `10 of 10 tasks done · 100%` (streak stays 35); un-completing all 10 makes the hero 34 days, keeps today orange `!` (never red `×`) with `0 of 10 tasks done · 0%`, and the bottom-nav subtitle follows to `34 days streak`;
  - `POST /api/dev/reset` restores 35 days and 7/10 tasks; after a reload the Task and Streak tabs show the demo state again.
- Regression run of the older task / timer / new-task / calendar flows after the Streak swap — **23/23 checks passed**, zero console errors: focus timer open → complete → `8/10 completed`, `80%` → persisted in backend → un-complete; empty day state; Calendar month navigation, **today** pill, day selection; add-a-task from Calendar; a new task with custom `75 min` + important stored in the backend and shown on the right day.
- Screenshots in `docs/screenshots/` were captured fresh from the running app (`tasks.png`, `focus-timer.png`, `new-task.png`, `calendar.png`, `streak.png`, `streak-help.png`).
- `expo-qr.png` decodes to `exp://192.168.1.85:8081` (re-checked with `jsqr`).
- Demo database restored to its initial state after testing (10 tasks today, 7 done; 206 tasks total; schema version 2; no moments data).

**Not checked here**

- There is no physical phone or Android emulator attached to this machine, so **the actual scan-and-open in Expo Go on your phone is yours to do**. The native bundle compiles and the LAN URLs respond; if your phone cannot reach the computer, see the next section.

---

## 8. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Phone stays on "Downloading…" or can't open the URL | Phone and computer must be on the **same Wi-Fi** (not a guest network). Use the **LAN** URL `exp://<pc-ip>:8081`, not `localhost`. Restart with `cd mobile && npx expo start --lan`. |
| App opens but shows **"Can't reach the server"** | Backend must be running and reachable from the phone. Open `http://192.168.1.85:4000/api/health` in the **phone's browser**. If it fails: allow Node.js through Windows Firewall (Private **and** Public profiles) or run `New-NetFirewallRule` as admin; make sure you're not on a network with client isolation. As a fallback set `EXPO_PUBLIC_API_URL` to a reachable URL and restart Expo. |
| The Streak tab shows an error | It needs `GET /api/streak` on the same backend; check `http://192.168.1.85:4000/api/streak` in the phone's browser, then pull to refresh or press `try again`. |
| It worked before, now it can't connect | Your Wi-Fi IP may have changed. Run `ipconfig` to find the new IPv4 address, restart both servers, and regenerate/open the QR for `exp://<new-ip>:8081`. |
| Expo Go says the project needs a newer SDK | Update Expo Go from the store (SDK 58 required). |
| Port 4000 already in use | `PORT=4001 npm start` in `backend/`, then start Expo with `EXPO_PUBLIC_API_PORT=4001` (or `EXPO_PUBLIC_API_URL=http://<ip>:4001`). |
| Port 8081 already in use | Stop the other Expo/Metro process, or `npx expo start --port 8082`. |
| I want the reference demo state back | `cd backend && npm run reset` (or `POST /api/dev/reset`). |
| The old Moments/emotions screen is gone — is that expected? | Yes. The mood wheel, its API and its data were removed and replaced by the Streak tab; an old `version: 1` database is reseeded automatically. |
| Node prints `Engine` / deprecation warnings on start | Harmless (seen on Node 25); the project targets Node ≥ 20. |
| Tunnel mode (`npx expo start --tunnel`) | The app loads, but the phone can't reach a private LAN IP for the API — point `EXPO_PUBLIC_API_URL` at a public backend URL. |

---

## 9. Design notes

- **Task management** follows `76e5a971…jpg`: lowercase typography, warm off-white page, white cards with soft shadows, oversized percentage, 10-dot goal grid, black circular `start` buttons, floating dark bottom nav with a large active title.
- **Streak** follows `86ae360e…jpg`: near-white page, down arrow top-left and `?` circle top-right, bold `Streak` title, Mon–Sun strip with hand-drawn SVG flames / orange `!` / red `×` / dashed numbered circles, a soft radial glow behind the hero flame with the streak count overlaid in heavy Inter outlined in white, the two-line caption, and the pale gray rounded month card (`Mo Tu We Th Fr Sa Su`, colored dots under the dates, selected day as a dark pill). The selected-day strip, `personal best` line and guide sheet are additions in the same light style.
- **Calendar** keeps its own full month layout in the same light visual language, using the same green / orange "done / still open" dot idea as the Streak card.
- Bottom navigation is intentionally horizontally scrollable so four tabs fit comfortably on narrow phones while still showing the big active tab + subtitle from the task reference.
- The streaks are always computed from real tasks — no separate streak counter is stored — so the demo history, live task edits and the reset button can never drift apart.
