// Helpers for dates. Dates are stored as text "YYYY-MM-DD" (e.g. "2026-12-15")
// and times as "HH:MM" (e.g. "09:30"): simple, sortable and time-zone safe.

function pad(n) {
  return String(n).padStart(2, '0')
}

// A JavaScript Date → "YYYY-MM-DD" (using the phone's local time).
export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// "YYYY-MM-DD" → a JavaScript Date at midnight local time.
export function fromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayISO() {
  return toISO(new Date())
}

export function addDays(iso, days) {
  const d = fromISO(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

// "2026-12-15" → "15 dic"
export function formatShort(iso) {
  return fromISO(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
}

// "2026-12-15" → "Martedì 15 dicembre"
export function formatLong(iso) {
  const text = fromISO(iso).toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// (2026, 11) → "Dicembre 2026"   (months count from 0 in JavaScript)
export function formatMonth(year, month) {
  const text = new Date(year, month, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Italian weeks start on Monday.
export const WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D']

// All the days to show in a month grid, as "YYYY-MM-DD", in rows of 7,
// including the end of the previous month and start of the next one.
export function monthGrid(year, month) {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7 // Monday = 0 … Sunday = 6
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7
  const days = []
  for (let i = 0; i < cells; i++) {
    days.push(toISO(new Date(year, month, 1 - offset + i)))
  }
  return days
}
