// Pop-up window to create or edit a calendar event ("impegno").
import { useState } from 'react'
import ReminderButton from './ReminderButton.jsx'
import { isApple } from '../reminders.js'

// Reminder choices, in minutes before the start.
// All-day events have no start time, so their reminders count from midnight
// (a negative number means "after midnight", e.g. -540 = 9:00 the same day).
const TIMED_REMINDERS = [
  { value: '', label: 'Nessuno' },
  { value: 0, label: "All'ora dell'impegno" },
  { value: 10, label: '10 minuti prima' },
  { value: 30, label: '30 minuti prima' },
  { value: 60, label: '1 ora prima' },
  { value: 1440, label: '1 giorno prima' },
]
const ALL_DAY_REMINDERS = [
  { value: '', label: 'Nessuno' },
  { value: -540, label: 'Il giorno stesso alle 9:00' },
  { value: 900, label: 'Il giorno prima alle 9:00' },
]

export default function EventForm({ event, defaultDate, areas, areaName, onSave, onDelete, onCancel }) {
  const [title, setTitle] = useState(event?.title ?? '')
  const [date, setDate] = useState(event?.date ?? defaultDate)
  const [allDay, setAllDay] = useState(event ? !event.startTime : false)
  const [startTime, setStartTime] = useState(event?.startTime ?? '09:00')
  const [endTime, setEndTime] = useState(event?.endTime ?? '10:00')
  const [areaId, setAreaId] = useState(event?.areaId ?? '')
  const [reminder, setReminder] = useState(event ? (event.reminder ?? '') : 30)
  const [notes, setNotes] = useState(event?.notes ?? '')

  const reminders = allDay ? ALL_DAY_REMINDERS : TIMED_REMINDERS
  const timeError = !allDay && endTime && endTime <= startTime
  const canSave = title.trim() && date && !timeError

  function changeAllDay(checked) {
    setAllDay(checked)
    // The reminder choices are different, so pick a sensible default.
    setReminder(checked ? 900 : 30)
  }

  function values() {
    return {
      title: title.trim(),
      date,
      startTime: allDay ? null : startTime,
      endTime: allDay ? null : endTime || null,
      areaId: areaId || null,
      reminder: reminder === '' ? null : Number(reminder),
      notes: notes.trim(),
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (canSave) onSave(values())
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>{event ? 'Modifica impegno' : 'Nuovo impegno'}</h2>

        <label className="field">
          Titolo
          <input
            autoFocus={!event}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Es. Riunione, Dentista, Palestra…"
          />
        </label>

        <label className="field">
          Data
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <label className="check-field">
          <input type="checkbox" checked={allDay} onChange={(e) => changeAllDay(e.target.checked)} />
          Tutto il giorno
        </label>

        {!allDay && (
          <div className="form-row">
            <label className="field">
              Inizio
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </label>
            <label className="field">
              Fine
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </label>
          </div>
        )}
        {timeError && <p className="form-error">L'ora di fine deve essere dopo l'inizio.</p>}

        <div className="form-row">
          <label className="field">
            Sfera
            <select value={areaId} onChange={(e) => setAreaId(e.target.value)}>
              <option value="">Nessuna</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.icon} {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Promemoria
            <select value={reminder} onChange={(e) => setReminder(e.target.value)}>
              {reminders.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          Note
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        {event && (
          <ReminderButton
            item={{ ...event, ...values() }}
            areaName={areaName(areaId)}
            className="btn-secondary"
            label={isApple() ? '🔔 Aggiungi a Promemoria' : '📅 Scarica per il calendario'}
          />
        )}

        <div className="modal-actions">
          {event && (
            <button type="button" className="link danger push-left" onClick={onDelete}>
              Elimina
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Annulla
          </button>
          <button type="submit" className="btn-primary" disabled={!canSave}>
            Salva
          </button>
        </div>
      </form>
    </div>
  )
}
