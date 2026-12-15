// The main component: the side menu plus the current screen.
// "screen" remembers where we are:
//   { name: 'calendar' }                   → the general calendar (start screen)
//   { name: 'area', areaId: '...' }        → list of projects in an area
//   { name: 'project', projectId: '...' }  → tasks of one project
import { useState } from 'react'
import { useData } from './storage.js'
import Sidebar from './components/Sidebar.jsx'
import AreaForm from './components/AreaForm.jsx'
import AreaPage from './pages/AreaPage.jsx'
import ProjectPage from './pages/ProjectPage.jsx'
import CalendarPage from './pages/CalendarPage.jsx'

export default function App() {
  const [data, actions] = useData()
  const [screen, setScreen] = useState({ name: 'calendar' })
  const [menuOpen, setMenuOpen] = useState(false) // side menu on phones
  // The area form: null = closed, 'new' = creating, or the area being edited.
  const [areaForm, setAreaForm] = useState(null)

  const project =
    screen.name === 'project' ? data.projects.find((p) => p.id === screen.projectId) : null
  // If the area we were looking at was deleted, fall back to the first one.
  const area =
    data.areas.find((a) => a.id === (project ? project.areaId : screen.areaId)) ?? data.areas[0]

  function openArea(areaId) {
    setScreen({ name: 'area', areaId })
    setMenuOpen(false)
  }

  function openCalendar() {
    setScreen({ name: 'calendar' })
    setMenuOpen(false)
  }

  function saveArea(values) {
    if (areaForm === 'new') {
      openArea(actions.addArea(values))
    } else {
      actions.updateArea(areaForm.id, values)
    }
    setAreaForm(null)
  }

  function deleteArea(target) {
    const ok = confirm(
      `Eliminare la sfera "${target.name}"? Verranno eliminati anche tutti i suoi progetti e compiti.`,
    )
    if (ok) actions.deleteArea(target.id)
  }

  return (
    <div className="app">
      <Sidebar
        areas={data.areas}
        projects={data.projects}
        tasks={data.tasks}
        currentAreaId={screen.name === 'calendar' ? null : area?.id}
        currentView={screen.name}
        open={menuOpen}
        onSelect={openArea}
        onOpenCalendar={openCalendar}
        onAddArea={() => {
          setAreaForm('new')
          setMenuOpen(false)
        }}
        onClose={() => setMenuOpen(false)}
      />

      <div className="main">
        {/* Top bar, only visible on phones (see styles.css) */}
        <header className="topbar">
          <button className="menu-button" aria-label="Apri menu" onClick={() => setMenuOpen(true)}>
            ☰
          </button>
          <span className="topbar-title">Routine</span>
        </header>

        <main className="content">
          {screen.name === 'calendar' ? (
            <CalendarPage
              data={data}
              actions={actions}
              onOpenProject={(id) => setScreen({ name: 'project', projectId: id })}
            />
          ) : !area ? (
            <div className="empty">
              <p>Non hai ancora nessuna sfera.</p>
              <button className="btn-primary" onClick={() => setAreaForm('new')}>
                + Crea la tua prima sfera
              </button>
            </div>
          ) : project ? (
            <ProjectPage
              project={project}
              area={area}
              tasks={data.tasks.filter((t) => t.projectId === project.id)}
              actions={actions}
              onBack={() => openArea(project.areaId)}
            />
          ) : (
            <AreaPage
              area={area}
              projects={data.projects.filter((p) => p.areaId === area.id)}
              tasks={data.tasks}
              actions={actions}
              onOpenProject={(id) => setScreen({ name: 'project', projectId: id })}
              onEditArea={() => setAreaForm(area)}
              onDeleteArea={() => deleteArea(area)}
            />
          )}
        </main>
      </div>

      {areaForm && (
        <AreaForm
          area={areaForm === 'new' ? null : areaForm}
          onSave={saveArea}
          onCancel={() => setAreaForm(null)}
        />
      )}
    </div>
  )
}
