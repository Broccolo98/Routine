// Counters ("contatori"): units, ready-made templates and calculations.
//
// Every entry stores its value as a whole number in a "base unit", to avoid
// rounding problems with decimals:
//   hours → minutes      (7 h 30 min is stored as 450)
//   count → times        (3)
//   money → euro cents   (€ 12,50 is stored as 1250)
import { fromISO, toISO } from './dates.js'

export const UNITS = [
  { id: 'hours', label: 'Ore', example: 'ore di lavoro, studio…' },
  { id: 'count', label: 'Volte', example: 'allenamenti, libri letti…' },
  { id: 'money', label: 'Soldi (€)', example: 'spese, guadagni, risparmi…' },
]

// Shortcuts offered when creating a counter.
export const TEMPLATES = [
  { name: 'Ore di lavoro', icon: '⏱️', unit: 'hours' },
  { name: 'Allenamenti', icon: '🏋️', unit: 'count' },
  { name: 'Spese', icon: '💶', unit: 'money' },
  { name: 'Contatore', icon: '🔢', unit: 'count' },
]

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' })

// Base-unit number → text shown on screen.
export function formatValue(unit, value) {
  if (unit === 'hours') {
    const h = Math.floor(value / 60)
    const m = value % 60
    if (h === 0) return `${m} min`
    return m === 0 ? `${h} h` : `${h} h ${m} min`
  }
  if (unit === 'money') return euro.format(value / 100)
  return value === 1 ? '1 volta' : `${value} volte`
}

// Goals are typed in "human" units (hours, times, euros) → base unit, and back.
export function goalToBase(unit, number) {
  if (unit === 'hours') return Math.round(number * 60)
  if (unit === 'money') return Math.round(number * 100)
  return Math.round(number)
}
export function goalFromBase(unit, value) {
  if (unit === 'hours') return value / 60
  if (unit === 'money') return value / 100
  return value
}

// "12,50" or "12.5" → 1250 cents (null if not a valid amount).
export function parseMoney(text) {
  const n = Number(String(text).replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null
}

// Monday of the week that contains this date.
export function weekStartISO(iso) {
  const d = fromISO(iso)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return toISO(d)
}

// Totals of a counter's entries for today, this week, this month and ever.
export function totals(entries, today) {
  const week = weekStartISO(today)
  const month = today.slice(0, 8) + '01'
  const t = { today: 0, week: 0, month: 0, all: 0 }
  for (const e of entries) {
    t.all += e.value
    if (e.date > today) continue
    if (e.date === today) t.today += e.value
    if (e.date >= week) t.week += e.value
    if (e.date >= month) t.month += e.value
  }
  return t
}

// The total the goal is compared with (this week or this month).
export function goalProgress(tracker, t) {
  if (!tracker.goal) return null
  const current = tracker.goalPeriod === 'month' ? t.month : t.week
  return { current, percent: Math.min(100, Math.round((current / tracker.goal) * 100)) }
}

// Milliseconds → "1:05:09" for the running stopwatch.
export function formatStopwatch(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function clockTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
}
