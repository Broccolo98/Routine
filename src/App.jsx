// The main component: the side menu plus the current screen.
// "screen" remembers where we are:
//   { name: 'calendar' }                   → the general calendar (start screen)
//   { name: 'trackers' }                   → all counters
//   { name: 'stats' }                      → statistics and charts
//   { name: 'area', areaId: '...' }        → one sphere: its counters and projects
//   { name: 'project', projectId: '...' }  → tasks of one project
//   { name: 'tracker', trackerId: '...' }  → one counter with its history
import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { useData } from './storage.js'
import { cloud } from './firebase.js'
import { useAuth } from './useAuth.js'
import LoginPage from './pages/LoginPage.jsx'
import { useNow } from './useNow.js'
import { formatStopwatch } from './trackers.js'
import Sidebar from './components/Sidebar.jsx'
import AreaForm from './components/AreaForm.jsx'
import TrackerForm from './components/TrackerForm.jsx'
import AreaPage from './pages/AreaPage.jsx'
import ProjectPage from './pages/ProjectPage.jsx'
import CalendarPage from './pages/CalendarPage.jsx'
import TrackersPage from './pages/TrackersPage.jsx'
import TrackerPage from './pages/TrackerPage.jsx'
import StatsPage from './pages/StatsPage.jsx'

// Decides what to show: the app directly (no Firebase yet), or the login first.
export default function App() {
  const user = useAuth()
  if (!cloud) return <MainApp user={null} />
  if (user === undefined) return <Splash />
  if (user === null) return <LoginPage />
  // "key": a different account gets a completely fresh app.
  return <MainApp key={user.uid} user={user} />
}

function Splash({ text = 'Caricamento…' }) {
  return (
    <div className="splash">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
      <p>{text}</p>
    </div>
  )
}

function MainApp({ user }) {
  const { data, actions, status, localToMerge, mergeLocal, ignoreLocal } = useData(user)
  const [screen, setScreen] = useState({ name: 'calendar' })
  const [menuOpen, setMenuOpen] = useState(false) // side menu on phones
  // Pop-up forms: null = closed, 'new' (or { areaId } for counters) = creating, or the item being edited.
  const [areaForm, setAreaForm] = useState(null)
  const [trackerForm, setTrackerForm] = useState(null)

  // Running stopwatches, and a clock that ticks every second while one runs.
  const running = data.trackers.filter((t) => t.timerStart != null)
  const now = useNow(running.length > 0)

  const project = screen.name === 'project' ? data.projects.find((p) => p.id === screen.projectId) : null
  const tracker = screen.name === 'tracker' ? data.trackers.find((t) => t.id === screen.trackerId) : null
  const shownAreaId = project?.areaId ?? tracker?.areaId ?? screen.areaId
  // If the sphere we were looking at was deleted, fall back to the first one.
  const area = data.areas.find((a) => a.id === shownAreaId) ?? data.areas[0]
  // A page for something that was deleted falls back to the calendar.
  const view =
    (screen.name === 'project' && !project) || (screen.name === 'tracker' && !tracker) ? 'calendar' : screen.name

  function go(newScreen) {
    setScreen(newScreen)
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }
  const openArea = (areaId) => go({ name: 'area', areaId })
  const openProject = (projectId) => go({ name: 'project', projectId })
  const openTracker = (trackerId) => go({ name: 'tracker', trackerId })

  function saveArea(values) {
    if (areaForm === 'new') openArea(actions.addArea(values))
    else actions.updateArea(areaForm.id, values)
    setAreaForm(null)
  }

  function deleteArea(target) {
    const ok = confirm(
      `Eliminare la sfera "${target.name}"? Verranno eliminati anche tutti i suoi progetti, compiti e contatori.`,
    )
    if (ok) actions.deleteArea(target.id)
  }

  function saveTracker(values) {
    if (trackerForm.id) actions.updateTracker(trackerForm.id, values)
    else openTracker(actions.addTracker(values))
    setTrackerForm(null)
  }

  function renderPage() {
    if (view === 'calendar') {
      return <CalendarPage data={data} actions={actions} onOpenProject={openProject} />
    }
    if (view === 'stats') {
      return <StatsPage data={data} />
    }
    if (view === 'trackers') {
      return (
        <TrackersPage
          data={data}
          now={now}
          actions={actions}
          onOpenTracker={openTracker}
          onAddTracker={() => setTrackerForm({})}
        />
      )
    }
    if (!area) {
      return (
        <div className="empty">
          <p>Non hai ancora nessuna sfera.</p>
          <button className="btn-primary" onClick={() => setAreaForm('new')}>
            + Crea la tua prima sfera
          </button>
        </div>
      )
    }
    if (view === 'project') {
      return (
        <ProjectPage
          project={project}
          area={area}
          tasks={data.tasks.filter((t) => t.projectId === project.id)}
          actions={actions}
          onBack={() => openArea(project.areaId)}
        />
      )
    }
    if (view === 'tracker') {
      return (
        <TrackerPage
          key={tracker.id}
          tracker={tracker}
          area={area}
          entries={data.entries.filter((e) => e.trackerId === tracker.id)}
          now={now}
          actions={actions}
          onBack={() => openArea(tracker.areaId)}
          onEdit={() => setTrackerForm(tracker)}
        />
      )
    }
    return (
      <AreaPage
        area={area}
        projects={data.projects.filter((p) => p.areaId === area.id)}
        tasks={data.tasks}
        trackers={data.trackers.filter((t) => t.areaId === area.id)}
        entries={data.entries}
        now={now}
        actions={actions}
        onOpenProject={openProject}
        onOpenTracker={openTracker}
        onAddTracker={() => setTrackerForm({ areaId: area.id })}
        onEditArea={() => setAreaForm(area)}
        onDeleteArea={() => deleteArea(area)}
      />
    )
  }

  if (status === 'loading') return <Splash text="Carico i tuoi dati…" />
  if (status === 'error') {
    return (
      <div className="splash">
        <p>Non riesco a caricare i dati. Al primo accesso serve internet.</p>
        <button className="btn-primary" onClick={() => location.reload()}>
          Riprova
        </button>
      </div>
    )
  }

  return (
    <div className="app">
      <Sidebar
        areas={data.areas}
        projects={data.projects}
        tasks={data.tasks}
        currentAreaId={['calendar', 'trackers', 'stats'].includes(view) ? null : area?.id}
        currentView={view}
        running={running}
        now={now}
        open={menuOpen}
        onSelect={openArea}
        onOpenCalendar={() => go({ name: 'calendar' })}
        onOpenTrackers={() => go({ name: 'trackers' })}
        onOpenStats={() => go({ name: 'stats' })}
        onOpenTracker={openTracker}
        onAddArea={() => {
          setAreaForm('new')
          setMenuOpen(false)
        }}
        onClose={() => setMenuOpen(false)}
        userEmail={user?.email}
        onSignOut={() => confirm('Vuoi uscire dal tuo account?') && signOut(cloud.auth)}
      />

      <div className="main">
        {/* Top bar, only visible on phones (see styles.css) */}
        <header className="topbar">
          <button className="menu-button" aria-label="Apri menu" onClick={() => setMenuOpen(true)}>
            ☰
          </button>
          <span className="topbar-title">Routine</span>
          {running[0] && (
            <button className="timer-chip" onClick={() => openTracker(running[0].id)}>
              {running[0].icon} {formatStopwatch(now - running[0].timerStart)}
            </button>
          )}
        </header>

        <main className="content">
          {localToMerge && (
            <div className="merge-banner">
              <p>
                Su questo dispositivo ci sono dati salvati prima dell'accesso. Vuoi aggiungerli al tuo account?
              </p>
              <div className="merge-actions">
                <button className="btn-secondary" onClick={ignoreLocal}>
                  No, ignora
                </button>
                <button className="btn-primary" onClick={mergeLocal}>
                  Sì, aggiungili
                </button>
              </div>
            </div>
          )}
          {renderPage()}
        </main>
      </div>

      {areaForm && (
        <AreaForm
          area={areaForm === 'new' ? null : areaForm}
          onSave={saveArea}
          onCancel={() => setAreaForm(null)}
        />
      )}
      {trackerForm && (
        <TrackerForm
          tracker={trackerForm.id ? trackerForm : null}
          areas={data.areas}
          defaultAreaId={trackerForm.areaId}
          onSave={saveTracker}
          onCancel={() => setTrackerForm(null)}
        />
      )}
    </div>
  )
}
