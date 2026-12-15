// One counter in detail: totals, goal, stopwatch, a form to record a value
// by hand, and the full history ("storico") grouped by day.
import { useState } from 'react'
import { formatValue, totals, goalProgress, formatStopwatch, parseMoney, clockTime } from '../trackers.js'
import { todayISO, formatLong } from '../dates.js'

export default function TrackerPage({ tracker, area, entries, now, actions, onBack, onEdit }) {
  const today = todayISO()
  const t = totals(entries, today)
  const goal = goalProgress(tracker, t)
  const running = tracker.timerStart != null

  // Form to record a value by hand.
  const [date, setDate] = useState(today)
  const [hours, setHours] = useState('')
  const [minutes, setMinutes] = useState('')
  const [amount, setAmount] = useState(tracker.unit === 'count' ? '1' : '')
  const [note, setNote] = useState('')

  function enteredValue() {
    if (tracker.unit === 'hours') {
      const total = (Number(hours) || 0) * 60 + (Number(minutes) || 0)
      return total > 0 ? Math.round(total) : null
    }
    if (tracker.unit === 'money') return parseMoney(amount)
    const n = Number(amount)
    return Number.isInteger(n) && n > 0 ? n : null
  }
  const value = enteredValue()

  function handleSubmit(e) {
    e.preventDefault()
    if (!value || !date) return
    actions.addEntry(tracker.id, { date, value, note: note.trim() })
    setHours('')
    setMinutes('')
    setAmount(tracker.unit === 'count' ? '1' : '')
    setNote('')
  }

  function handleDelete() {
    if (confirm(`Eliminare il contatore "${tracker.name}" e tutto il suo storico?`)) {
      actions.deleteTracker(tracker.id)
      onBack()
    }
  }

  // History: newest day first; inside a day, newest entry first.
  const days = {}
  for (const e of entries) (days[e.date] ??= []).push(e)
  const dayList = Object.keys(days).sort().reverse()

  const stats = [
    ['Oggi', t.today],
    ['Questa settimana', t.week],
    ['Questo mese', t.month],
    ['Totale', t.all],
  ]

  return (
    <div style={{ '--area-color': area.color }}>
      <header className="page-header">
        <button className="back" onClick={onBack}>
          ‹ {area.icon} {area.name}
        </button>
        <h1>
          {tracker.icon} {tracker.name}
        </h1>
        <div className="header-actions">
          <button className="link" onClick={onEdit}>
            Modifica
          </button>
          <button className="link danger" onClick={handleDelete}>
            Elimina
          </button>
        </div>
      </header>

      <div className="stat-grid">
        {stats.map(([label, v]) => (
          <div key={label} className="stat">
            <span className="stat-label">{label}</span>
            <span className="stat-value">{formatValue(tracker.unit, v)}</span>
          </div>
        ))}
      </div>

      {goal && (
        <div className="goal-box">
          <div className="goal-text">
            Obiettivo {tracker.goalPeriod === 'month' ? 'del mese' : 'della settimana'}:{' '}
            <strong>
              {formatValue(tracker.unit, goal.current)} di {formatValue(tracker.unit, tracker.goal)}
            </strong>{' '}
            ({goal.percent}%)
          </div>
          <span className="progress">
            <span className="progress-bar" style={{ width: `${goal.percent}%` }} />
          </span>
        </div>
      )}

      {tracker.unit === 'hours' && (
        <div className={running ? 'stopwatch running' : 'stopwatch'}>
          <span className="stopwatch-time">
            {running ? formatStopwatch(now - tracker.timerStart) : '0:00:00'}
          </span>
          {running && <span className="stopwatch-since">Avviato alle {clockTime(tracker.timerStart)}</span>}
          <div className="stopwatch-buttons">
            {running ? (
              <>
                <button className="btn-secondary" onClick={() => {
                  if (confirm('Annullare il cronometro senza registrare il tempo?')) actions.cancelTimer(tracker.id)
                }}>
                  Annulla
                </button>
                <button className="btn-primary" onClick={() => actions.stopTimer(tracker.id)}>
                  ⏹ Ferma e registra
                </button>
              </>
            ) : (
              <button className="btn-primary" onClick={() => actions.startTimer(tracker.id)}>
                ▶ Avvia cronometro
              </button>
            )}
          </div>
        </div>
      )}

      <form className="add-form task-form" onSubmit={handleSubmit}>
        <strong className="form-title">Registra a mano</strong>
        <div className="form-row">
          <label>
            Giorno
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {tracker.unit === 'hours' ? (
            <>
              <label className="narrow">
                Ore
                <input type="number" inputMode="numeric" min="0" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="0" />
              </label>
              <label className="narrow">
                Minuti
                <input type="number" inputMode="numeric" min="0" max="59" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="0" />
              </label>
            </>
          ) : (
            <label className="narrow">
              {tracker.unit === 'money' ? 'Importo (€)' : 'Quante volte'}
              <input
                inputMode={tracker.unit === 'money' ? 'decimal' : 'numeric'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={tracker.unit === 'money' ? '0,00' : '1'}
              />
            </label>
          )}
        </div>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nota (facoltativa)" />
        <button type="submit" disabled={!value || !date}>
          Registra
        </button>
      </form>

      <h2 className="section-title">Storico</h2>
      {dayList.length === 0 ? (
        <p className="empty small">Ancora nessuna registrazione.</p>
      ) : (
        dayList.map((day) => {
          const list = days[day].sort((a, b) => b.createdAt - a.createdAt)
          const dayTotal = list.reduce((sum, e) => sum + e.value, 0)
          return (
            <div key={day} className="history-day">
              <div className="history-day-header">
                <span>{day === today ? 'Oggi' : formatLong(day)}</span>
                <span>{formatValue(tracker.unit, dayTotal)}</span>
              </div>
              <ul className="history-list">
                {list.map((e) => (
                  <li key={e.id}>
                    <span className="history-value">{formatValue(tracker.unit, e.value)}</span>
                    <span className="history-note">{e.note}</span>
                    <button
                      className="delete"
                      aria-label="Elimina registrazione"
                      onClick={() => confirm('Eliminare questa registrazione?') && actions.deleteEntry(e.id)}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      )}
    </div>
  )
}
