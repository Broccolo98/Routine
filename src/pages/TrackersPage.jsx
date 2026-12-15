// All counters of all spheres in one place.
import TrackerCard from '../components/TrackerCard.jsx'

export default function TrackersPage({ data, now, actions, onOpenTracker, onAddTracker }) {
  return (
    <div>
      <header className="page-header calendar-header">
        <h1>⏱️ Contatori</h1>
        <button className="btn-primary small" onClick={onAddTracker} disabled={data.areas.length === 0}>
          + Contatore
        </button>
      </header>

      {data.trackers.length === 0 ? (
        <div className="empty">
          <p>Nessun contatore ancora.</p>
          <p className="hint">
            Usali per tenere traccia di ore di lavoro, allenamenti, spese… con lo storico e i totali.
          </p>
        </div>
      ) : (
        data.areas
          .filter((area) => data.trackers.some((t) => t.areaId === area.id))
          .map((area) => (
            <section key={area.id} className="tracker-group">
              <h2 className="section-title">
                {area.icon} {area.name}
              </h2>
              <div className="tracker-list">
                {data.trackers
                  .filter((t) => t.areaId === area.id)
                  .map((tracker) => (
                    <TrackerCard
                      key={tracker.id}
                      tracker={tracker}
                      area={area}
                      entries={data.entries.filter((e) => e.trackerId === tracker.id)}
                      now={now}
                      actions={actions}
                      onOpen={() => onOpenTracker(tracker.id)}
                    />
                  ))}
              </div>
            </section>
          ))
      )}
    </div>
  )
}
