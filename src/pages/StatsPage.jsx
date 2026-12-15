// Statistics: key numbers, completion per sphere, tasks completed per week,
// and each counter over time (with its goal line).
import { useState } from 'react'
import ColumnChart from '../components/charts/ColumnChart.jsx'
import { todayISO, addDays, toISO, formatShort } from '../dates.js'
import { weekStartISO, formatValue } from '../trackers.js'

const WEEKS = 8
const MONTHS = 6
const PRIMARY = '#15803d'

const number = (n) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })

// The last 8 weeks (Monday → Sunday), oldest first.
function lastWeeks(today) {
  const current = weekStartISO(today)
  return Array.from({ length: WEEKS }, (_, i) => {
    const start = addDays(current, -7 * (WEEKS - 1 - i))
    return {
      start,
      end: addDays(start, 6),
      label: start === current ? 'Questa' : formatShort(start),
      fullLabel: start === current ? 'Questa settimana' : `Settimana dal ${formatShort(start)}`,
    }
  })
}

// The last 6 months, oldest first.
function lastMonths(today) {
  const [y, m] = today.split('-').map(Number)
  return Array.from({ length: MONTHS }, (_, i) => {
    const d = new Date(y, m - 1 - (MONTHS - 1 - i), 1)
    const full = d.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
    return {
      start: toISO(d),
      end: toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
      label: d.toLocaleDateString('it-IT', { month: 'short' }),
      fullLabel: full.charAt(0).toUpperCase() + full.slice(1),
    }
  })
}

// How each counter unit is shown on the chart axis.
const AXIS = {
  hours: { toAxis: (v) => v / 60, axisText: (n) => `${number(n)} h` },
  money: { toAxis: (v) => v / 100, axisText: (n) => `${number(n)} €` },
  count: { toAxis: (v) => v, axisText: (n) => number(n) },
}

export default function StatsPage({ data }) {
  const today = todayISO()
  const weeks = lastWeeks(today)
  const thisWeek = weeks[weeks.length - 1]
  const inRange = (date, r) => date >= r.start && date <= r.end
  const completedOn = (t) => (t.completedAt ? toISO(new Date(t.completedAt)) : null)

  // --- Key numbers ---
  const doneTasks = data.tasks.filter((t) => t.done)
  const completedThisWeek = data.tasks.filter((t) => t.done && completedOn(t) && inRange(completedOn(t), thisWeek)).length
  const percentDone = data.tasks.length ? Math.round((doneTasks.length / data.tasks.length) * 100) : 0
  const overdue = data.tasks.filter((t) => !t.done && t.dueDate && t.dueDate < today).length
  const eventsThisWeek = data.events.filter((e) => inRange(e.date, thisWeek)).length

  // --- Completion per sphere ---
  const projectArea = Object.fromEntries(data.projects.map((p) => [p.id, p.areaId]))
  const perArea = data.areas.map((area) => {
    const tasks = data.tasks.filter((t) => projectArea[t.projectId] === area.id)
    const done = tasks.filter((t) => t.done).length
    return { area, done, total: tasks.length, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 }
  })

  // --- Tasks completed per week ---
  const weeklyDone = weeks.map((w) => ({
    ...w,
    value: data.tasks.filter((t) => t.done && completedOn(t) && inRange(completedOn(t), w)).length,
  }))

  // --- Counters over time ---
  const defaultTracker =
    data.trackers.find((t) => data.entries.some((e) => e.trackerId === t.id)) ?? data.trackers[0]
  const [trackerId, setTrackerId] = useState(defaultTracker?.id)
  const tracker = data.trackers.find((t) => t.id === trackerId) ?? defaultTracker
  let trackerChart = null
  if (tracker) {
    const monthly = tracker.goalPeriod === 'month' && tracker.goal
    const periods = monthly ? lastMonths(today) : weeks
    const entries = data.entries.filter((e) => e.trackerId === tracker.id)
    trackerChart = {
      monthly,
      color: data.areas.find((a) => a.id === tracker.areaId)?.color ?? PRIMARY,
      points: periods.map((p) => ({
        ...p,
        value: entries.filter((e) => inRange(e.date, p)).reduce((sum, e) => sum + e.value, 0),
      })),
      goal: tracker.goal ? { value: tracker.goal, label: `Obiettivo ${formatValue(tracker.unit, tracker.goal)}` } : null,
    }
  }

  const tiles = [
    ['Completati questa settimana', completedThisWeek],
    ['Compiti completati', `${percentDone}%`, `${doneTasks.length} di ${data.tasks.length}`],
    ['In ritardo', overdue],
    ['Impegni questa settimana', eventsThisWeek],
  ]

  return (
    <div>
      <header className="page-header">
        <h1>📊 Statistiche</h1>
      </header>

      <div className="stat-grid">
        {tiles.map(([label, value, sub]) => (
          <div key={label} className="stat">
            <span className="stat-label">{label}</span>
            <span className="stat-value big">{value}</span>
            {sub && <span className="stat-sub">{sub}</span>}
          </div>
        ))}
      </div>

      <section className="panel">
        <h2 className="panel-title">Completamento per sfera</h2>
        <ul className="hbar-list">
          {perArea.map(({ area, done, total, percent }) => (
            <li key={area.id}>
              <div className="hbar-head">
                <span>
                  {area.icon} {area.name}
                </span>
                <span className="hbar-value">{total ? `${done} di ${total} · ${percent}%` : 'Nessun compito'}</span>
              </div>
              <div className="hbar-track">
                {percent > 0 && <div className="hbar-fill" style={{ width: `${percent}%`, background: area.color }} />}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2 className="panel-title">Compiti completati per settimana</h2>
        <ColumnChart
          title="Compiti completati per settimana"
          points={weeklyDone}
          color={PRIMARY}
          valueText={(v) => (v === 1 ? '1 compito' : `${v} compiti`)}
        />
        <p className="chart-note">Conta i compiti spuntati da quando esiste questo grafico.</p>
      </section>

      <section className="panel">
        <h2 className="panel-title">Contatori nel tempo</h2>
        {!tracker ? (
          <p className="empty small">Crea un contatore per vederne l'andamento.</p>
        ) : (
          <>
            <div className="chips chart-filter">
              {data.trackers.map((t) => (
                <button
                  key={t.id}
                  className={t.id === tracker.id ? 'chip active' : 'chip'}
                  onClick={() => setTrackerId(t.id)}
                >
                  {t.icon} {t.name}
                </button>
              ))}
            </div>
            <p className="chart-subtitle">
              {trackerChart.monthly ? 'Totale per mese, ultimi 6 mesi' : 'Totale per settimana, ultime 8 settimane'}
            </p>
            <ColumnChart
              key={tracker.id}
              title={`${tracker.name} nel tempo`}
              points={trackerChart.points}
              color={trackerChart.color}
              goal={trackerChart.goal}
              {...AXIS[tracker.unit]}
              valueText={(v) => formatValue(tracker.unit, v)}
            />
          </>
        )}
      </section>
    </div>
  )
}
