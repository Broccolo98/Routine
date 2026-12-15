// "Add to Reminders": sends an event or task to Apple's Reminders app.
//
// A web app can't write into Reminders directly, so we use Apple's Shortcuts
// app: the user creates once a shortcut called "Routine Promemoria" that
// receives a small text like
//   {"titolo":"Riunione","quando":"2026-12-16 09:30","note":"Sfera: Lavoro"}
// and creates the reminder with an alert. iOS then sends the notification.
import { fromISO } from './dates.js'
import { exportToCalendar } from './ics.js'

export const SHORTCUT_NAME = 'Routine Promemoria'
const READY_KEY = 'routine-shortcut-ready'

// iPhone, iPad or Mac: devices that have the Shortcuts app.
export function isApple() {
  return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
}

export function isShortcutReady() {
  return localStorage.getItem(READY_KEY) === 'yes'
}
export function setShortcutReady() {
  localStorage.setItem(READY_KEY, 'yes')
}

// When the alert should ring, from the event's date, time and reminder choice
// ("reminder" = minutes before the start; for all-day events, before midnight).
export function alertTime(item) {
  if (item.startTime) {
    const d = new Date(`${item.date}T${item.startTime}`)
    d.setMinutes(d.getMinutes() - (item.reminder ?? 0))
    return d
  }
  const d = fromISO(item.date)
  d.setMinutes(d.getMinutes() - (item.reminder ?? -540)) // default: 9:00 that day
  return d
}

// A JavaScript Date → "2026-12-16 09:30", a format Shortcuts understands.
function shortcutDate(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export function shortcutURL(item, areaName) {
  const payload = {
    titolo: item.title,
    quando: shortcutDate(alertTime(item)),
    note: [areaName && `Sfera: ${areaName}`, item.notes].filter(Boolean).join('\n'),
  }
  return (
    'shortcuts://run-shortcut?name=' + encodeURIComponent(SHORTCUT_NAME) +
    '&input=text&text=' + encodeURIComponent(JSON.stringify(payload))
  )
}

// Apple devices: run the shortcut. Others: download the calendar file.
export function sendReminder(item, areaName) {
  if (isApple()) window.location.href = shortcutURL(item, areaName)
  else exportToCalendar(item, areaName)
}

// A task becomes an all-day item with the alert at 9:00 on its due date.
export function taskAsReminderItem(task) {
  return { id: task.id, title: task.title, date: task.dueDate, startTime: null, reminder: -540, notes: '' }
}
