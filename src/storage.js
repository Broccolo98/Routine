// All app data lives here, in one object:
//   { areas, projects, tasks, events, trackers, entries } (each a list)
// For now it is saved in the browser's "localStorage" (a small storage space
// on this device). In Step 3 we will replace this with Firebase so data syncs
// between phone and computer, and the rest of the app will not need to change.
import { useEffect, useState } from 'react'
import { DEFAULT_AREAS } from './areas.js'
import { toISO } from './dates.js'
import { clockTime } from './trackers.js'

const STORAGE_KEY = 'routine-data-v1'

function emptyData() {
  return { areas: DEFAULT_AREAS.map((a) => ({ ...a, createdAt: Date.now() })), projects: [], tasks: [], events: [], trackers: [], entries: [] }
}

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return emptyData()
    const data = JSON.parse(saved)
    // Data saved before areas were customizable has no "areas" list:
    // give it the starting areas, so existing projects keep their place.
    return { ...emptyData(), ...data }
  } catch {
    return emptyData()
  }
}

// Creates a random unique id for each new item.
function newId() {
  return crypto.randomUUID()
}

// Replaces the item with this id by a changed copy.
function updateById(list, id, changes) {
  return list.map((item) => (item.id === id ? { ...item, ...changes } : item))
}

// A React "hook": a reusable piece of logic that components can use.
// It returns the current data plus functions to change it.
export function useData() {
  const [data, setData] = useState(load)

  // Every time data changes, save it.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  const actions = {
    // --- Areas ---
    addArea({ name, icon, color }) {
      const area = { id: newId(), name, icon, color, createdAt: Date.now() }
      setData((d) => ({ ...d, areas: [...d.areas, area] }))
      return area.id
    },
    updateArea(areaId, changes) {
      setData((d) => ({ ...d, areas: updateById(d.areas, areaId, changes) }))
    },
    deleteArea(areaId) {
      // Deleting an area also deletes its projects (with their tasks) and its
      // counters (with their history). Its calendar events are kept, without an area.
      setData((d) => {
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
      setData((d) => ({ ...d, projects: [...d.projects, project] }))
    },
    renameProject(projectId, name) {
      setData((d) => ({ ...d, projects: updateById(d.projects, projectId, { name }) }))
    },
    deleteProject(projectId) {
      // Deleting a project also deletes its tasks.
      setData((d) => ({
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
      setData((d) => ({ ...d, tasks: [...d.tasks, task] }))
    },
    toggleTask(taskId) {
      setData((d) => ({
        ...d,
        // completedAt remembers WHEN a task was ticked (for the weekly chart).
        tasks: d.tasks.map((t) =>
          t.id === taskId ? { ...t, done: !t.done, completedAt: t.done ? null : Date.now() } : t,
        ),
      }))
    },
    deleteTask(taskId) {
      setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== taskId) }))
    },

    // --- Calendar events ("impegni") ---
    // An event: { id, title, date "YYYY-MM-DD", startTime "HH:MM" or null (= all day),
    //   endTime "HH:MM" or null, areaId or null, notes, reminder (minutes before) or null }
    addEvent(values) {
      const event = { id: newId(), createdAt: Date.now(), ...values }
      setData((d) => ({ ...d, events: [...d.events, event] }))
    },
    updateEvent(eventId, changes) {
      setData((d) => ({ ...d, events: updateById(d.events, eventId, changes) }))
    },
    deleteEvent(eventId) {
      setData((d) => ({ ...d, events: d.events.filter((e) => e.id !== eventId) }))
    },

    // --- Counters ("contatori") and their history ---
    // A counter: { id, areaId, name, icon, unit ('hours'|'count'|'money'),
    //   goal (base unit) or null, goalPeriod ('week'|'month'), timerStart (timestamp) or null }
    // An entry:  { id, trackerId, date "YYYY-MM-DD", value (base unit), note }
    addTracker(values) {
      const tracker = { id: newId(), createdAt: Date.now(), timerStart: null, ...values }
      setData((d) => ({ ...d, trackers: [...d.trackers, tracker] }))
      return tracker.id
    },
    updateTracker(trackerId, changes) {
      setData((d) => ({ ...d, trackers: updateById(d.trackers, trackerId, changes) }))
    },
    deleteTracker(trackerId) {
      setData((d) => ({
        ...d,
        trackers: d.trackers.filter((t) => t.id !== trackerId),
        entries: d.entries.filter((e) => e.trackerId !== trackerId),
      }))
    },
    addEntry(trackerId, { date, value, note }) {
      const entry = { id: newId(), trackerId, date, value, note: note || '', createdAt: Date.now() }
      setData((d) => ({ ...d, entries: [...d.entries, entry] }))
    },
    deleteEntry(entryId) {
      setData((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== entryId) }))
    },
    // The stopwatch only remembers WHEN it started, so it keeps counting
    // even if the app is closed.
    startTimer(trackerId) {
      setData((d) => ({ ...d, trackers: updateById(d.trackers, trackerId, { timerStart: Date.now() }) }))
    },
    cancelTimer(trackerId) {
      setData((d) => ({ ...d, trackers: updateById(d.trackers, trackerId, { timerStart: null }) }))
    },
    // Stopping records the elapsed minutes as an entry on the day it started.
    stopTimer(trackerId) {
      setData((d) => {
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

  return [data, actions]
}
