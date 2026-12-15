// Pop-up window to create or edit a counter.
import { useState } from 'react'
import { UNITS, TEMPLATES, goalToBase, goalFromBase } from '../trackers.js'

export default function TrackerForm({ tracker, areas, defaultAreaId, onSave, onCancel }) {
  const [name, setName] = useState(tracker?.name ?? '')
  const [icon, setIcon] = useState(tracker?.icon ?? '⏱️')
  const [unit, setUnit] = useState(tracker?.unit ?? 'hours')
  const [areaId, setAreaId] = useState(tracker?.areaId ?? defaultAreaId ?? areas[0]?.id)
  const [goal, setGoal] = useState(
    tracker?.goal ? String(goalFromBase(tracker.unit, tracker.goal)).replace('.', ',') : '',
  )
  const [goalPeriod, setGoalPeriod] = useState(tracker?.goalPeriod ?? 'week')

  const goalNumber = goal.trim() === '' ? null : Number(goal.replace(',', '.'))
  const goalInvalid = goalNumber !== null && !(goalNumber > 0)
  const canSave = name.trim() && areaId && !goalInvalid

  function useTemplate(t) {
    setName(t.name)
    setIcon(t.icon)
    setUnit(t.unit)
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!canSave) return
    onSave({
      name: name.trim(),
      icon: icon.trim() || '🔢',
      unit,
      areaId,
      goal: goalNumber ? goalToBase(unit, goalNumber) : null,
      goalPeriod,
    })
  }

  const goalUnitLabel = { hours: 'ore', count: 'volte', money: '€' }[unit]

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>{tracker ? 'Modifica contatore' : 'Nuovo contatore'}</h2>

        {!tracker && (
          <div className="field">
            Modelli rapidi
            <div className="chips">
              {TEMPLATES.map((t) => (
                <button type="button" key={t.name} className="chip" onClick={() => useTemplate(t)}>
                  {t.icon} {t.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="form-row">
          <label className="field icon-field">
            Icona
            <input value={icon} maxLength={8} onChange={(e) => setIcon(e.target.value)} />
          </label>
          <label className="field">
            Nome
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Es. Ore di lavoro" />
          </label>
        </div>

        <div className="field">
          Cosa conta
          <div className="segmented">
            {UNITS.map((u) => (
              <button
                type="button"
                key={u.id}
                className={u.id === unit ? 'active' : ''}
                // The unit can't change after creation: old entries would become wrong.
                disabled={!!tracker && u.id !== unit}
                onClick={() => setUnit(u.id)}
              >
                {u.label}
              </button>
            ))}
          </div>
          <span className="hint">Es. {UNITS.find((u) => u.id === unit).example}</span>
        </div>

        <label className="field">
          Sfera
          <select value={areaId} onChange={(e) => setAreaId(e.target.value)}>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.icon} {a.name}
              </option>
            ))}
          </select>
        </label>

        <div className="field">
          Obiettivo (facoltativo)
          <div className="form-row goal-row">
            <input
              inputMode="decimal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={unit === 'hours' ? 'Es. 40' : unit === 'money' ? 'Es. 200' : 'Es. 3'}
            />
            <span className="goal-unit">{goalUnitLabel}</span>
            <select value={goalPeriod} onChange={(e) => setGoalPeriod(e.target.value)}>
              <option value="week">a settimana</option>
              <option value="month">al mese</option>
            </select>
          </div>
          {goalInvalid && <span className="form-error">Scrivi un numero maggiore di zero.</span>}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Annulla
          </button>
          <button type="submit" className="btn-primary" disabled={!canSave}>
            {tracker ? 'Salva' : 'Crea'}
          </button>
        </div>
      </form>
    </div>
  )
}
