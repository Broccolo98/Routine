import { formatStopwatch } from '../trackers.js'

// The side menu with the list of life areas ("sfere").
// On a computer it is always visible; on a phone it slides in from the left
// when you tap ☰ (the "open" prop) and closes when you tap outside it.
export default function Sidebar({
  areas, tasks, projects, currentAreaId, currentView, running, now, open,
  onSelect, onOpenCalendar, onOpenTrackers, onOpenStats, onOpenTracker, onAddArea, onClose,
  userEmail, onSignOut,
}) {
  // Number of unfinished tasks in an area, shown next to its name.
  function openTaskCount(areaId) {
    const projectIds = new Set(projects.filter((p) => p.areaId === areaId).map((p) => p.id))
    return tasks.filter((t) => !t.done && projectIds.has(t.projectId)).length
  }

  return (
    <>
      <div className={open ? 'backdrop show' : 'backdrop'} onClick={onClose} />
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
          Routine
        </div>
        <nav className="side-views">
          <button
            className={currentView === 'calendar' ? 'side-item active' : 'side-item'}
            onClick={onOpenCalendar}
          >
            <span className="side-icon">📅</span>
            <span className="side-name">Calendario</span>
          </button>
          <button
            className={currentView === 'trackers' ? 'side-item active' : 'side-item'}
            onClick={onOpenTrackers}
          >
            <span className="side-icon">⏱️</span>
            <span className="side-name">Contatori</span>
          </button>
          <button
            className={currentView === 'stats' ? 'side-item active' : 'side-item'}
            onClick={onOpenStats}
          >
            <span className="side-icon">📊</span>
            <span className="side-name">Statistiche</span>
          </button>
          {running.map((t) => (
            <button key={t.id} className="side-item side-timer" onClick={() => onOpenTracker(t.id)}>
              <span className="side-icon">🔴</span>
              <span className="side-name">{t.name}</span>
              <span className="side-count">{formatStopwatch(now - t.timerStart)}</span>
            </button>
          ))}
        </nav>
        <p className="sidebar-heading">Le tue sfere</p>
        <nav>
          {areas.map((area) => {
            const count = openTaskCount(area.id)
            return (
              <button
                key={area.id}
                className={area.id === currentAreaId ? 'side-item active' : 'side-item'}
                onClick={() => onSelect(area.id)}
              >
                <span className="side-dot" style={{ background: area.color }} />
                <span className="side-icon">{area.icon}</span>
                <span className="side-name">{area.name}</span>
                {count > 0 && <span className="side-count">{count}</span>}
              </button>
            )
          })}
        </nav>
        <button className="side-add" onClick={onAddArea}>
          + Nuova sfera
        </button>
        {userEmail && (
          <div className="side-account">
            <span className="side-email">{userEmail}</span>
            <button className="side-signout" onClick={onSignOut}>
              Esci
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
