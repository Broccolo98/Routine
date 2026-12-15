// All app data lives here, in one object:
//   { areas, projects, tasks, events, trackers, entries } (each a list of items with an "id")
//
// Two ways of saving:
// - Without login (Firebase not configured): in this browser's localStorage.
// - With login: in Firestore, the online database, at users/<user id>/<list>/<item id>.
//   Every change is shown at once and sent online; changes made on other devices
//   arrive by themselves ("onSnapshot" listens for them). Firestore also keeps a copy
//   on the device, so the app works offline and catches up later.
import { useEffect, useRef, useState } from 'react'
import { collection, doc, getDoc, onSnapshot, writeBatch } from 'firebase/firestore'
import { cloud } from './firebase.js'
import { DEFAULT_AREAS } from './areas.js'
import { toISO } from './dates.js'
import { clockTime } from './trackers.js'

const STORAGE_KEY = 'routine-data-v1'
const MERGED_KEY = 'routine-local-merged' // device data already sent online (or ignored)
const LISTS = ['areas', 'projects', 'tasks', 'events', 'trackers', 'entries']

function emptyData() {
  const now = Date.now()
  return {
    areas: DEFAULT_AREAS.map((a, i) => ({ ...a, createdAt: now + i })),
    projects: [], tasks: [], events: [], trackers: [], entries: [],
  }
}

// The data saved on this device (before login, or without Firebase).
function loadLocal() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    // Older saves may miss some lists: fill them in.
    return { ...emptyData(), ...JSON.parse(saved) }
  } catch {
    return null
  }
}

// Does the device hold anything the user created (not just the starting areas)?
function hasOwnContent(d) {
  return !!d && (d.areas.length !== DEFAULT_AREAS.length ||
    ['projects', 'tasks', 'events', 'trackers', 'entries'].some((k) => d[k].length > 0))
}

// Creates a random unique id for each new item.
function newId() {
  return crypto.randomUUID()
}

// Replaces the item with this id by a changed copy.
function updateById(list, id, changes) {
  return list.map((item) => (item.id === id ? { ...item, ...changes } : item))
}

// Online lists arrive in no particular order: sort by creation time.
function byCreation(a, b) {
  return (a.createdAt ?? 0) - (b.createdAt ?? 0) || (a.pos ?? 0) - (b.pos ?? 0)
}

// Sends a list of writes in groups (Firestore accepts up to 500 per group).
async function commitWrites(uid, writes) {
  const { db } = cloud
  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db)
    for (const [kind, list, id, item] of writes.slice(i, i + 400)) {
      const ref = doc(db, 'users', uid, list, id)
      if (kind === 'set') batch.set(ref, item)
      else batch.delete(ref)
    }
    await batch.commit()
  }
}

// Compares the data before and after a change and writes only what changed.
// Unchanged items keep the very same object, so "!==" spots the changed ones.
function diffWrites(before, after) {
  const writes = []
  for (const list of LISTS) {
    const old = new Map(before[list].map((x) => [x.id, x]))
    const now = new Map(after[list].map((x) => [x.id, x]))
    for (const [id, item] of now) if (old.get(id) !== item) writes.push(['set', list, id, item])
    for (const id of old.keys()) if (!now.has(id)) writes.push(['delete', list, id])
  }
  return writes
}

// Every item of some data, as writes ("pos" keeps the original order).
function allWrites(d, skipIds = new Set()) {
  return LISTS.flatMap((list) =>
    d[list].filter((x) => !skipIds.has(x.id)).map((x, pos) => ['set', list, x.id, { ...x, pos }]),
  )
}

// First login of this account: put the device data (or the starting areas) online.
async function setUpAccount(uid) {
  const userRef = doc(cloud.db, 'users', uid)
  const snap = await getDoc(userRef)
  if (snap.exists() && snap.data().initialized) return false
  const local = loadLocal()
  await commitWrites(uid, allWrites(local ?? emptyData()))
  const batch = writeBatch(cloud.db)
  batch.set(userRef, { initialized: true, createdAt: Date.now() })
  await batch.commit()
  localStorage.setItem(MERGED_KEY, uid)
  return true
}

// A React "hook": a reusable piece of logic that components can use.
// It returns the current data, functions to change it, and the loading status.
// "user" is the logged-in Firebase user, or null to save on this device only.
export function useData(user) {
  const uid = user?.uid
  const [data, setData] = useState(() => (uid ? emptyData() : loadLocal() ?? emptyData()))
  // 'loading' | 'ready' | 'error'
  const [status, setStatus] = useState(uid ? 'loading' : 'ready')
  // Data found on this device that isn't online yet (offered to the user once).
  const [localToMerge, setLocalToMerge] = useState(null)
  const dataRef = useRef(data)

  function show(next) {
    dataRef.current = next
    setData(next)
  }

  // Applies a change: shown at once, then saved (on the device or online).
  function change(update) {
    const before = dataRef.current
    const after = update(before)
    if (after === before) return
    show(after)
    if (uid) commitWrites(uid, diffWrites(before, after)).catch((e) => console.error('Sync error', e))
  }

  // Without login: save on the device at every change.
  useEffect(() => {
    if (!uid) localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data, uid])

  // With login: set up the account if needed, then listen to every list.
  useEffect(() => {
    if (!uid) return
    let stopped = false
    const unsubscribe = []
    setStatus('loading')
    setUpAccount(uid)
      .then((justCreated) => {
        if (stopped) return
        const local = loadLocal()
        if (!justCreated && hasOwnContent(local) && localStorage.getItem(MERGED_KEY) !== uid) {
          setLocalToMerge(local)
        }
        const loaded = new Set()
        for (const list of LISTS) {
          unsubscribe.push(
            onSnapshot(
              collection(cloud.db, 'users', uid, list),
              (snap) => {
                show({ ...dataRef.current, [list]: snap.docs.map((d) => d.data()).sort(byCreation) })
                loaded.add(list)
                if (loaded.size === LISTS.length) setStatus('ready')
              },
              (e) => {
                console.error(e)
                setStatus('error')
              },
            ),
          )
        }
      })
      .catch((e) => {
        console.error(e)
        if (!stopped) setStatus('error')
      })
    return () => {
      stopped = true
      unsubscribe.forEach((stop) => stop())
    }
  }, [uid])

  // Adds this device's old data to the online data (items already online are skipped).
  function mergeLocal() {
    const current = dataRef.current
    const existing = new Set(LISTS.flatMap((list) => current[list].map((x) => x.id)))
    commitWrites(uid, allWrites(localToMerge, existing)).catch((e) => console.error('Sync error', e))
    localStorage.setItem(MERGED_KEY, uid)
    setLocalToMerge(null)
  }
  function ignoreLocal() {
    localStorage.setItem(MERGED_KEY, uid)
    setLocalToMerge(null)
  }

  const actions = {
    // --- Areas ---
    addArea({ name, icon, color }) {
      const area = { id: newId(), name, icon, color, createdAt: Date.now() }
      change((d) => ({ ...d, areas: [...d.areas, area] }))
      return area.id
    },
    updateArea(areaId, changes) {
      change((d) => ({ ...d, areas: updateById(d.areas, areaId, changes) }))
    },
    deleteArea(areaId) {
      // Deleting an area also deletes its projects (with their tasks) and its
      // counters (with their history). Its calendar events are kept, without an area.
      change((d) => {
        const projectIds = new Set(d.projects.filter((p) => p.areaId === areaId).map((p) => p.id))
        const trackerIds = new Set(d.trackers.filter((t) => t.areaId === areaId).map((t) => t.id))
        return {
          trackers: d.trackers.filter((t) => t.areaId !== areaId),
          entries: d.entries.filter((e) => !trackerIds.has(e.trackerId)),
          events: d.events.map((e) => (e.areaId === areaId ? { ...e, areaId: null } : e)),
          areas: d.areas.filter((a) => a.id !== areaId),
          projects: d.projects.filter((p) => p.areaId !== areaId),
          tasks: d.tasks.filter((t) => !projectIds.has(t.projectId)),
        }
      })
    },

    // --- Projects ---
    addProject(areaId, name) {
      const project = { id: newId(), areaId, name, createdAt: Date.now() }
      change((d) => ({ ...d, projects: [...d.projects, project] }))
    },
    renameProject(projectId, name) {
      change((d) => ({ ...d, projects: updateById(d.projects, projectId, { name }) }))
    },
    deleteProject(projectId) {
      // Deleting a project also deletes its tasks.
      change((d) => ({
        ...d,
        projects: d.projects.filter((p) => p.id !== projectId),
        tasks: d.tasks.filter((t) => t.projectId !== projectId),
      }))
    },

    // --- Tasks ---
    addTask(projectId, { title, dueDate, priority }) {
      const task = {
        id: newId(),
        projectId,
        title,
        dueDate: dueDate || null,
        priority: priority || 'medium',
        done: false,
        createdAt: Date.now(),
      }
      change((d) => ({ ...d, tasks: [...d.tasks, task] }))
    },
    toggleTask(taskId) {
      change((d) => ({
        ...d,
        // completedAt remembers WHEN a task was ticked (for the weekly chart).
        tasks: d.tasks.map((t) =>
          t.id === taskId ? { ...t, done: !t.done, completedAt: t.done ? null : Date.now() } : t,
        ),
      }))
    },
    deleteTask(taskId) {
      change((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== taskId) }))
    },

    // --- Calendar events ("impegni") ---
    // An event: { id, title, date "YYYY-MM-DD", startTime "HH:MM" or null (= all day),
    //   endTime "HH:MM" or null, areaId or null, notes, reminder (minutes before) or null }
    addEvent(values) {
      const event = { id: newId(), createdAt: Date.now(), ...values }
      change((d) => ({ ...d, events: [...d.events, event] }))
    },
    updateEvent(eventId, changes) {
      change((d) => ({ ...d, events: updateById(d.events, eventId, changes) }))
    },
    deleteEvent(eventId) {
      change((d) => ({ ...d, events: d.events.filter((e) => e.id !== eventId) }))
    },

    // --- Counters ("contatori") and their history ---
    // A counter: { id, areaId, name, icon, unit ('hours'|'count'|'money'),
    //   goal (base unit) or null, goalPeriod ('week'|'month'), timerStart (timestamp) or null }
    // An entry:  { id, trackerId, date "YYYY-MM-DD", value (base unit), note }
    addTracker(values) {
      const tracker = { id: newId(), createdAt: Date.now(), timerStart: null, ...values }
      change((d) => ({ ...d, trackers: [...d.trackers, tracker] }))
      return tracker.id
    },
    updateTracker(trackerId, changes) {
      change((d) => ({ ...d, trackers: updateById(d.trackers, trackerId, changes) }))
    },
    deleteTracker(trackerId) {
      change((d) => ({
        ...d,
        trackers: d.trackers.filter((t) => t.id !== trackerId),
        entries: d.entries.filter((e) => e.trackerId !== trackerId),
      }))
    },
    addEntry(trackerId, { date, value, note }) {
      const entry = { id: newId(), trackerId, date, value, note: note || '', createdAt: Date.now() }
      change((d) => ({ ...d, entries: [...d.entries, entry] }))
    },
    deleteEntry(entryId) {
      change((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== entryId) }))
    },
    // The stopwatch only remembers WHEN it started, so it keeps counting
    // even if the app is closed.
    startTimer(trackerId) {
      change((d) => ({ ...d, trackers: updateById(d.trackers, trackerId, { timerStart: Date.now() }) }))
    },
    cancelTimer(trackerId) {
      change((d) => ({ ...d, trackers: updateById(d.trackers, trackerId, { timerStart: null }) }))
    },
    // Stopping records the elapsed minutes as an entry on the day it started.
    stopTimer(trackerId) {
      change((d) => {
        const tracker = d.trackers.find((t) => t.id === trackerId)
        if (!tracker?.timerStart) return d
        const start = tracker.timerStart
        const now = Date.now()
        const minutes = Math.round((now - start) / 60000)
        const trackers = updateById(d.trackers, trackerId, { timerStart: null })
        if (minutes < 1) return { ...d, trackers } // under a minute: nothing to record
        const entry = {
          id: newId(),
          trackerId,
          date: toISO(new Date(start)),
          value: minutes,
          note: `Cronometro ${clockTime(start)}–${clockTime(now)}`,
          createdAt: now,
        }
        return { ...d, trackers, entries: [...d.entries, entry] }
      })
    },
  }

  return { data, actions, status, localToMerge, mergeLocal, ignoreLocal }
}
