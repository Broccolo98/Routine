# Routine — personal life-management app

## About the owner
- Very little coding experience: explain every change in simple terms (what, which files, how it works, how to try it).
- Plan first and get approval before big changes.

## Conventions
- Code, comments, file names: **English**.
- Everything shown to the user in the app: **Italian**.
- Phone-first design (mainly used on a phone, also on a computer).
- Green theme (colors are CSS variables at the top of `src/styles.css`). Side menu: always visible on wide screens (≥900px), slide-in with ☰ on phones.

## Tech
- React + Vite. Run locally with `npm install` then `npm run dev`; `npm run build` makes the `dist/` folder.
- Data: `src/storage.js` (`useData(user)` hook). With login: Firestore at `users/{uid}/{list}/{itemId}` (lists: areas, projects, tasks, events, trackers, entries) + `users/{uid}` doc `{initialized}`. Actions are pure updaters; `change()` shows the result at once and writes only the diff (object identity) in batches; `onSnapshot` per list brings remote changes. Persistent local cache = offline support. First login uploads the device's localStorage data; later logins on a device with own local data show a merge banner. Without Firebase config it falls back to localStorage.
- Firebase: `src/firebase.js` (`firebaseConfig` of project `routine-2f88a`; email/password + Google enabled, `broccolo98.github.io` authorized; `?emulator` in the URL uses local emulators for tests). Auth: Google popup + email/password (Google may fail in the iOS home-screen app). Security rules in `firestore.rules` (owner pasted the same in the console). Test with `firebase emulators:start --only auth,firestore --project demo-routine`.
- Areas ("sfere") are user data: the user can add, edit and delete them. `src/areas.js` holds the starting areas (Lavoro, Progetti di vita, Hobby, ids work/life/hobby) and the icon/color choices.
- Data model: `areas: {id, name, icon, color, createdAt}`, `projects: {id, areaId, name, createdAt}`, `tasks: {id, projectId, title, dueDate (YYYY-MM-DD|null), priority (low|medium|high), done, createdAt}`, `events: {id, title, date, startTime (HH:MM|null = all day), endTime, areaId|null, notes, reminder (minutes before start; negative = after midnight for all-day)|null, createdAt}`.
- Date helpers in `src/dates.js` (dates stored as "YYYY-MM-DD" text). Reminders (`src/reminders.js`, 🔔 `ReminderButton`): on Apple devices opens `shortcuts://run-shortcut?name=Routine Promemoria&input=text&text={"titolo","quando":"YYYY-MM-DD HH:MM","note"}`; the owner's shortcut creates an Apple Reminders item with an alert (this is how they get notifications now). Other devices download an `.ics` (`src/ics.js`). The iOS data:-URL .ics approach did NOT work on the owner's iPhone (Safari) — don't reintroduce it.
- The calendar (`src/pages/CalendarPage.jsx`) is the start screen.
- Counters: `trackers: {id, areaId, name, icon, unit (hours|count|money), goal (base unit)|null, goalPeriod (week|month), timerStart (timestamp)|null, createdAt}`, `entries: {id, trackerId, date, value, note, createdAt}`. Values are integers in a base unit: hours→minutes, count→times, money→euro cents. Logic in `src/trackers.js`; weeks start on Monday.
- Statistics page `src/pages/StatsPage.jsx`; charts are hand-made SVG (`src/components/charts/ColumnChart.jsx`, no chart library), following the dataviz rules: thin columns, dashed goal line, tap tooltip, table view. Tasks store `completedAt` (set when ticked) for the weekly chart.
- The stopwatch stores only `timerStart`, so it survives closing the app; stopping records an entry dated on the start day.

## Roadmap
1. ✅ Skeleton: 3 areas, projects, tasks (local storage)
   - ✅ Green theme, side menu, custom life areas
2. ✅ Publish on GitHub Pages + installable on phone (PWA) — https://broccolo98.github.io/Routine/
   - ✅ Phase A: calendar + events (with "add to phone calendar" .ics export)
   - ✅ Phase B: counters/trackers + history + start/stop timer. Units wanted: hours (ore di lavoro), workouts/times (volte), money (€)
   - ✅ Phase C: charts (completion per sphere, tasks per week, tracker totals vs goal)
3. ✅ Sync with Firebase + login
   - Then: import the owner's existing commitments (they paste them in chat) + real push notifications
   - Owner uses an **iPhone**: web push only works for the PWA installed on the home screen (iOS 16.4+) and needs a server.
4. "Oggi" dashboard (everything due today)
5. Area extras: milestones (life projects), time logging (hobbies), weekly view (work)
6. Polish: icons, dark mode

## Publishing
- `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
- PWA files live in `public/` (manifest, icons, `sw.js` network-first service worker). Bump `CACHE` in `sw.js` if caching ever needs a reset.
