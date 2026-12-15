// A compact card for one counter: this week's (or month's) total, the goal
// bar, and a quick button (▶ start / ⏹ stop for hours, +1 for times).
import { formatValue, totals, goalProgress, formatStopwatch } from '../trackers.js'
import { todayISO } from '../dates.js'

export default function TrackerCard({ tracker, area, entries, now, actions, onOpen }) {
  const t = totals(entries, todayISO())
  const goal = goalProgress(tracker, t)
  const monthly = tracker.goalPeriod === 'month' && tracker.goal
  const running = tracker.timerStart != null

  return (
    <div className="tracker-card" style={{ '--area-color': area?.color }}>
      <button className="tracker-main" onClick={onOpen}>
        <span className="tracker-name">
          {tracker.icon} {tracker.name}
        </span>
        <span className="tracker-total">
          {formatValue(tracker.unit, monthly ? t.month : t.week)}
          <span className="tracker-period">
            {monthly ? ' questo mese' : ' questa settimana'}
            {goal && ` / ${formatValue(tracker.unit, tracker.goal)}`}
          </span>
        </span>
        {goal && (
          <span className="progress">
            <span className="progress-bar" style={{ width: `${goal.percent}%` }} />
          </span>
        )}
      </button>

      {tracker.unit === 'hours' &&
        (running ? (
          <button className="quick running" onClick={() => actions.stopTimer(tracker.id)}>
            ⏹ {formatStopwatch(now - tracker.timerStart)}
          </button>
        ) : (
          <button className="quick" onClick={() => actions.startTimer(tracker.id)}>
            ▶ Avvia
          </button>
        ))}
      {tracker.unit === 'count' && (
        <button
          className="quick"
          onClick={() => actions.addEntry(tracker.id, { date: todayISO(), value: 1, note: '' })}
        >
          +1
        </button>
      )}
      {tracker.unit === 'money' && (
        <button className="quick" onClick={onOpen}>
          + €
        </button>
      )}
    </div>
  )
}
