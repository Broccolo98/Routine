// A pop-up window (a "modal") to create a new area or edit an existing one:
// choose the name, an emoji and a color.
import { useState } from 'react'
import { AREA_COLORS, AREA_ICONS } from '../areas.js'

export default function AreaForm({ area, onSave, onCancel }) {
  // If "area" is given we are editing it; otherwise we are creating a new one.
  const [name, setName] = useState(area?.name ?? '')
  const [icon, setIcon] = useState(area?.icon ?? AREA_ICONS[0])
  const [color, setColor] = useState(area?.color ?? AREA_COLORS[0])

  function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim()) return
    onSave({ name: name.trim(), icon: icon.trim() || '⭐', color })
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      {/* stopPropagation: clicks inside the window must not close it */}
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>{area ? 'Modifica sfera' : 'Nuova sfera'}</h2>

        <label className="field">
          Nome
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Es. Salute, Finanze, Famiglia…"
          />
        </label>

        <div className="field">
          Icona
          <div className="icon-grid">
            {AREA_ICONS.map((i) => (
              <button
                type="button"
                key={i}
                className={i === icon ? 'icon-choice selected' : 'icon-choice'}
                onClick={() => setIcon(i)}
              >
                {i}
              </button>
            ))}
          </div>
          <input
            className="icon-custom"
            value={icon}
            maxLength={8}
            onChange={(e) => setIcon(e.target.value)}
            aria-label="Oppure scrivi un'emoji"
          />
        </div>

        <div className="field">
          Colore
          <div className="color-grid">
            {AREA_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                className={c === color ? 'color-choice selected' : 'color-choice'}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Annulla
          </button>
          <button type="submit" className="btn-primary" disabled={!name.trim()}>
            {area ? 'Salva' : 'Crea'}
          </button>
        </div>
      </form>
    </div>
  )
}
