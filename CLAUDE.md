# Routine — personal life-management app

## About the owner
- Very little coding experience: explain every change in simple terms (what, which files, how it works, how to try it).
- Plan first and get approval before big changes.

## Conventions
- Code, comments, file names: **English**.
- Everything shown to the user in the app: **Italian**.
- Phone-first design (mainly used on a phone, also on a computer).

## Tech
- React + Vite. Run locally with `npm install` then `npm run dev`; `npm run build` makes the `dist/` folder.
- Data: `src/storage.js` (`useData` hook). Currently localStorage; will move to Firebase (Firestore + Google login) for phone/computer sync.
- Areas (Lavoro, Progetti di vita, Hobby) are defined in `src/areas.js`.
- Data model: `projects: {id, areaId, name, createdAt}`, `tasks: {id, projectId, title, dueDate (YYYY-MM-DD|null), priority (low|medium|high), done, createdAt}`.

## Roadmap
1. ✅ Skeleton: 3 areas, projects, tasks (local storage)
2. ✅ Publish on GitHub Pages + installable on phone (PWA) — https://broccolo98.github.io/routine/
3. Sync with Firebase + login
4. "Oggi" dashboard (everything due today)
5. Area extras: milestones (life projects), time logging (hobbies), weekly view (work)
6. Polish: icons, dark mode

## Publishing
- `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
- PWA files live in `public/` (manifest, icons, `sw.js` network-first service worker). Bump `CACHE` in `sw.js` if caching ever needs a reset.
