// The general calendar: a month grid with colored dots for every day that has
// events or tasks, and below it the list of the selected day.
import { useState } from 'react'
import { WEEKDAYS, monthGrid, formatMonth, formatLong, todayISO, fromISO } from '../dates.js'
import { exportToCalendar } from '../ics.js'
import EventForm from '../components/EventForm.jsx'

const NO_AREA_COLOR = '#64748b'

export default function CalendarPage({ data, actions, onOpenProject }) {
  const today = todayISO()
  const [selected, setSelected] = useState(today)
  const [month, setMonth] = useState(() => {
    const d = fromISO(today)
    return { year: d.getFullYear(), month: d.getMonth() }
  })
  // The event form: null = closed, 'new' = creating, or the event being edited.
  const [eventForm, setEventForm] = useState(null)

  const areaById = Object.fromEntries(data.areas.map((a) => [a.id, a]))
  const projectById = Object.fromEntries(data.projects.map((p) => [p.id, p]))

  // Group everything by date: { "2026-12-15": [item, item, …] }
  const byDate = {}
  function add(date, item) {
    ;(byDate[date] ??= []).push(item)
  }
  for (const event of data.events) {
    add(event.date, { kind: 'event', event, area: areaById[event.areaId] })
  }
  for (const task of data.tasks) {
    const project = projectById[task.projectId]
    if (task.dueDate && project) {
      add(task.dueDate, { kind: 'task', task, project, area: areaById[project.areaId] })
    }
  }

  // Order inside a day: all-day events, then events by time, then tasks.
  const dayItems = (byDate[selected] ?? []).sort((a, b) => {
    const key = (i) => (i.kind === 'task' ? '3' : i.event.startTime ? '2' + i.event.startTime : '1')
    return key(a) < key(b) ? -1 : 1
  })

  function changeMonth(delta) {
    const d = new Date(month.year, month.month + delta, 1)
    setMonth({ year: d.getFullYear(), month: d.getMonth() })
  }

  function goToday() {
    const d = fromISO(today)
    setMonth({ year: d.getFullYear(), month: d.getMonth() })
    setSelected(today)
  }

  function selectDay(iso) {
    setSelected(iso)
    const d = fromISO(iso)
    // Tapping a grey day of the previous/next month moves to that month.
    if (d.getMonth() !== month.month) setMonth({ year: d.getFullYear(), month: d.getMonth() })
  }

  function saveEvent(values) {
    if (eventForm === 'new') actions.addEvent(values)
    else actions.updateEvent(eventForm.id, values)
    setSelected(values.date)
    setEventForm(null)
  }

  function deleteEvent() {
    if (confirm(`Eliminare l'impegno "${eventForm.title}"?`)) {
      actions.deleteEvent(eventForm.id)
      setEventForm(null)
    }
  }

  function exportEvent(event) {
    exportToCalendar(event, areaById[event.areaId]?.name)
  }

  return (
    <div>
      <header className="page-header calendar-header">
        <h1>{formatMonth(month.year, month.month)}</h1>
        <div className="month-nav">
          <button aria-label="Mese precedente" onClick={() => changeMonth(-1)}>‹</button>
          <button className="today-button" onClick={goToday}>Oggi</button>
          <button aria-label="Mese successivo" onClick={() => changeMonth(1)}>›</button>
        </div>
      </header>

      <div className="month-grid">
        {WEEKDAYS.map((w, i) => (
          <div key={i} className="weekday">{w}</div>
        ))}
        {monthGrid(month.year, month.month).map((iso) => {
          const items = byDate[iso] ?? []
          const classes = ['day']
          if (fromISO(iso).getMonth() !== month.month) classes.push('other-month')
          if (iso === today) classes.push('today')
          if (iso === selected) classes.push('selected')
          return (
            <button key={iso} className={classes.join(' ')} onClick={() => selectDay(iso)}>
              <span className="day-number">{fromISO(iso).getDate()}</span>
              <span className="day-dots">
                {items.slice(0, 3).map((item, i) => (
                  <span
                    key={i}
                    className={item.kind === 'task' && item.task.done ? 'dot faded' : 'dot'}
                    style={{ background: item.area?.color ?? NO_AREA_COLOR }}
                  />
                ))}
                {items.length > 3 && <span className="dot-more">+{items.length - 3}</span>}
              </span>
            </button>
          )
        })}
      </div>

      <section className="day-section">
        <div className="day-section-header">
          <h2>{selected === today ? `Oggi · ${formatLong(selected)}` : formatLong(selected)}</h2>
          <button className="btn-primary small" onClick={() => setEventForm('new')}>
            + Impegno
          </button>
        </div>

        {dayItems.length === 0 ? (
          <p className="empty small">Niente in programma.</p>
        ) : (
          <ul className="agenda">
            {dayItems.map((item) =>
              item.kind === 'event' ? (
                <li key={item.event.id} className="agenda-item" style={{ '--area-color': item.area?.color ?? NO_AREA_COLOR }}>
                  <button className="agenda-main" onClick={() => setEventForm(item.event)}>
                    <span className="agenda-time">
                      {item.event.startTime
                        ? `${item.event.startTime}${item.event.endTime ? '–' + item.event.endTime : ''}`
                        : 'Tutto il giorno'}
                    </span>
                    <span className="agenda-title">{item.event.title}</span>
                    <span className="agenda-meta">
                      {item.area ? `${item.area.icon} ${item.area.name}` : 'Impegno'}
                      {item.event.reminder != null && ' · 🔔'}
                    </span>
                  </button>
                  <button
                    className="agenda-export"
                    aria-label="Aggiungi al calendario del telefono"
                    title="Aggiungi al calendario del telefono"
                    onClick={() => exportEvent(item.event)}
                  >
                    📲
                  </button>
                </li>
              ) : (
                <li
                  key={item.task.id}
                  className={item.task.done ? 'agenda-item task-item done' : 'agenda-item task-item'}
                  style={{ '--area-color': item.area?.color ?? NO_AREA_COLOR }}
                >
                  <input
                    type="checkbox"
                    checked={item.task.done}
                    onChange={() => actions.toggleTask(item.task.id)}
                    aria-label="Completato"
                  />
                  <button className="agenda-main" onClick={() => onOpenProject(item.project.id)}>
                    <span className="agenda-title">{item.task.title}</span>
                    <span className="agenda-meta">
                      Compito · {item.area?.icon} {item.project.name}
                    </span>
                  </button>
                </li>
              ),
            )}
          </ul>
        )}
      </section>

      {eventForm && (
        <EventForm
          event={eventForm === 'new' ? null : eventForm}
          defaultDate={selected}
          areas={data.areas}
          onSave={saveEvent}
          onDelete={deleteEvent}
          onExport={(values) => exportEvent({ ...eventForm, ...values })}
          onCancel={() => setEventForm(null)}
        />
      )}
    </div>
  )
}
