// All app data lives here, in one object:
//   { projects: [...], tasks: [...] }
// For now it is saved in the browser's "localStorage" (a small storage space
// on this device). In Step 3 we will replace this with Firebase so data syncs
// between phone and computer, and the rest of the app will not need to change.
import { useEffect, useState } from 'react'

const STORAGE_KEY = 'routine-data-v1'
const EMPTY_DATA = { projects: [], tasks: [] }

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...EMPTY_DATA, ...JSON.parse(saved) } : EMPTY_DATA
  } catch {
    return EMPTY_DATA
  }
}

// Creates a random unique id for each new project or task.
function newId() {
  return crypto.randomUUID()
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
    addProject(areaId, name) {
      const project = { id: newId(), areaId, name, createdAt: Date.now() }
      setData((d) => ({ ...d, projects: [...d.projects, project] }))
    },
    renameProject(projectId, name) {
      setData((d) => ({
        ...d,
        projects: d.projects.map((p) => (p.id === projectId ? { ...p, name } : p)),
      }))
    },
    deleteProject(projectId) {
      // Deleting a project also deletes its tasks.
      setData((d) => ({
        projects: d.projects.filter((p) => p.id !== projectId),
        tasks: d.tasks.filter((t) => t.projectId !== projectId),
      }))
    },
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
        tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
      }))
    },
    deleteTask(taskId) {
      setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== taskId) }))
    },
  }

  return [data, actions]
}
