// Screen showing all projects of one area (e.g. "Lavoro"),
// with a form to create a new project.
import { useState } from 'react'

export default function AreaPage({ area, projects, tasks, actions, onOpenProject, onEditArea, onDeleteArea }) {
  const [name, setName] = useState('')

  function handleSubmit(e) {
    e.preventDefault() // stop the browser from reloading the page
    if (!name.trim()) return
    actions.addProject(area.id, name.trim())
    setName('')
  }

  return (
    <div style={{ '--area-color': area.color }}>
      <header className="page-header">
        <h1>
          {area.icon} {area.name}
        </h1>
        <div className="header-actions">
          <button className="link" onClick={onEditArea}>
            Modifica sfera
          </button>
          <button className="link danger" onClick={onDeleteArea}>
            Elimina
          </button>
        </div>
      </header>

      <form className="add-form" onSubmit={handleSubmit}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nuovo progetto…"
        />
        <button type="submit" disabled={!name.trim()}>
          Aggiungi
        </button>
      </form>

      {projects.length === 0 ? (
        <p className="empty">Nessun progetto. Creane uno qui sopra!</p>
      ) : (
        <ul className="card-list">
          {projects.map((project) => {
            const projectTasks = tasks.filter((t) => t.projectId === project.id)
            const done = projectTasks.filter((t) => t.done).length
            const total = projectTasks.length
            const percent = total ? Math.round((done / total) * 100) : 0
            return (
              <li key={project.id}>
                <button className="card" onClick={() => onOpenProject(project.id)}>
                  <span className="card-title">{project.name}</span>
                  <span className="card-meta">
                    {total === 0 ? 'Nessun compito' : `${done} di ${total} completati`}
                  </span>
                  <span className="progress">
                    <span className="progress-bar" style={{ width: `${percent}%` }} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
