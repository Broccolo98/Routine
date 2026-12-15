// "Add to phone calendar": builds an .ics file, the standard format every
// calendar app understands (iPhone Calendar, Google Calendar, Outlook…).
// The phone's own calendar then shows the reminder, even with Routine closed.
import { addDays } from './dates.js'

// Special characters must be "escaped" in .ics text fields.
function escapeText(text) {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

const compactDate = (iso) => iso.replace(/-/g, '') // "2026-12-15" → "20261215"
const compactTime = (hhmm) => hhmm.replace(':', '') + '00' // "09:30" → "093000"

// One hour after a "HH:MM" time (used when no end time is given).
function plusOneHour(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function buildICS(event, areaName) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Routine//IT',
    'BEGIN:VEVENT',
    `UID:${event.id}@routine`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `SUMMARY:${escapeText(event.title)}`,
  ]
  if (event.startTime) {
    const end = event.endTime || plusOneHour(event.startTime)
    lines.push(`DTSTART:${compactDate(event.date)}T${compactTime(event.startTime)}`)
    lines.push(`DTEND:${compactDate(event.date)}T${compactTime(end)}`)
  } else {
    // All-day event: ends at the start of the next day.
    lines.push(`DTSTART;VALUE=DATE:${compactDate(event.date)}`)
    lines.push(`DTEND;VALUE=DATE:${compactDate(addDays(event.date, 1))}`)
  }
  const description = [areaName && `Sfera: ${areaName}`, event.notes].filter(Boolean).join('\n')
  if (description) lines.push(`DESCRIPTION:${escapeText(description)}`)
  if (event.reminder != null) {
    // reminder = minutes BEFORE the start (negative = after, used for all-day events).
    const m = event.reminder
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(event.title)}`,
      `TRIGGER:${m >= 0 ? '-' : ''}PT${Math.abs(m)}M`,
      'END:VALARM',
    )
  }
  lines.push('END:VEVENT', 'END:VCALENDAR')
  return lines.join('\r\n')
}

// Opens the .ics file. On iPhone, Safari shows "Aggiungi al calendario";
// on computers the file is downloaded and opens in the calendar app.
export function exportToCalendar(event, areaName) {
  const ics = buildICS(event, areaName)
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (isIOS) {
    window.location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics)
    return
  }
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${event.title.replace(/[^\w\sàèéìòù-]/gi, '').trim() || 'impegno'}.ics`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
