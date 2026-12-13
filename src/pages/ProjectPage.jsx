// Screen showing the tasks of one project, with a form to add tasks.
import { useState } from 'react'
import { getArea, PRIORITIES } from '../areas.js'

// Turns "2026-12-13" into "13 dic" (Italian date format).
function formatDate(isoDate) {
  return new Date(isoDate + 'T00:00').toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'short',
  })
}

function todayISO() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

// Order: tasks to do first, then by due date (no date last), then high priority first.
const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }
function sortTasks(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1
  if (a.dueDate !== b.dueDate) {
    if (!a.dueDate) return 1
    if (!b.dueDate) return -1
    return a.dueDate < b.dueDate ? -1 : 1
  }
  return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
}

export default function ProjectPage({ project, tasks, actions, onBack }) {
  const area = getArea(project.areaId)
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState('medium')
  const today = todayISO()

  function handleSubmit(e) {
    e.preventDefault()
    if (!title.trim()) return
    actions.addTask(project.id, { title: title.trim(), dueDate, priority })
    setTitle('')
    setDueDate('')
    setPriority('medium')
  }

  function handleRename() {
    const name = prompt('Nuovo nome del progetto:', project.name)
    if (name && name.trim()) actions.renameProject(project.id, name.trim())
  }

  function handleDelete() {
    if (confirm(`Eliminare il progetto "${project.name}" e tutti i suoi compiti?`)) {
      actions.deleteProject(project.id)
      onBack()
    }
  }

  return (
    <div style={{ '--area-color': area.color }}>
      <header className="page-header">
        <button className="back" onClick={onBack}>
          ‹ {area.label}
        </button>
        <h1>{project.name}</h1>
        <div className="header-actions">
          <button className="link" onClick={handleRename}>
            Rinomina
          </button>
          <button className="link danger" onClick={handleDelete}>
            Elimina
          </button>
        </div>
      </header>

      <form className="add-form task-form" onSubmit={handleSubmit}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nuovo compito…"
        />
        <div className="form-row">
          <label>
            Scadenza
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
          <label>
            Priorità
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              {PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" disabled={!title.trim()}>
          Aggiungi compito
        </button>
      </form>

      {tasks.length === 0 ? (
        <p className="empty">Nessun compito ancora.</p>
      ) : (
        <ul className="task-list">
          {[...tasks].sort(sortTasks).map((task) => {
            const overdue = !task.done && task.dueDate && task.dueDate < today
            return (
              <li key={task.id} className={task.done ? 'task done' : 'task'}>
                <label className="task-main">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => actions.toggleTask(task.id)}
                  />
                  <span className="task-text">
                    <span className="task-title">{task.title}</span>
                    <span className="task-meta">
                      <span className={`badge ${task.priority}`}>
                        {PRIORITIES.find((p) => p.id === task.priority)?.label}
                      </span>
                      {task.dueDate && (
                        <span className={overdue ? 'due overdue' : 'due'}>
                          {task.dueDate === today ? 'Oggi' : formatDate(task.dueDate)}
                          {overdue && ' · in ritardo'}
                        </span>
                      )}
                    </span>
                  </span>
                </label>
                <button
                  className="delete"
                  aria-label="Elimina compito"
                  onClick={() => actions.deleteTask(task.id)}
                >
                  ✕
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
