// The 🔔 button that sends an event or task to the Reminders app.
// The first time, it shows how to create the "Routine Promemoria" shortcut.
import { useState } from 'react'
import { SHORTCUT_NAME, isApple, isShortcutReady, setShortcutReady, sendReminder } from '../reminders.js'

export default function ReminderButton({ item, areaName, className = 'agenda-export', label }) {
  const [showHelp, setShowHelp] = useState(false)
  const apple = isApple()

  function handleClick(e) {
    e.stopPropagation()
    if (apple && !isShortcutReady()) setShowHelp(true)
    else sendReminder(item, areaName)
  }

  function done() {
    setShortcutReady()
    setShowHelp(false)
    sendReminder(item, areaName)
  }

  const text = apple ? 'Aggiungi a Promemoria' : 'Scarica per il calendario'
  return (
    <>
      <button type="button" className={className} aria-label={text} title={text} onClick={handleClick}>
        {label ?? '🔔'}
      </button>

      {showHelp && (
        <div className="modal-backdrop" onClick={() => setShowHelp(false)}>
          <div className="modal help" onClick={(e) => e.stopPropagation()}>
            <h2>Attiva i promemoria</h2>
            <p>
              Serve una sola volta: crea nell'app <strong>Comandi</strong> un comando che riceve gli
              impegni da Routine e li mette in <strong>Promemoria</strong>, con la notifica.
            </p>
            <ol>
              <li>Apri l'app <strong>Comandi</strong> e tocca <strong>+</strong>.</li>
              <li>
                Chiama il comando esattamente <strong>{SHORTCUT_NAME}</strong>.
              </li>
              <li>
                Aggiungi l'azione <strong>Ottieni dizionario dall'input</strong> (cerca "dizionario").
              </li>
              <li>
                Aggiungi <strong>Ottieni valore dizionario</strong> con chiave <code>titolo</code>.
              </li>
              <li>
                Aggiungi di nuovo <strong>Ottieni valore dizionario</strong> con chiave <code>quando</code>.
                Tocca "Dizionario" e scegli il dizionario del passo 3.
              </li>
              <li>
                Aggiungi <strong>Aggiungi nuovo promemoria</strong>: come testo metti il primo
                "Valore dizionario", attiva l'avviso e come data metti il secondo.
              </li>
            </ol>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowHelp(false)}>
                Più tardi
              </button>
              <button className="btn-primary" onClick={done}>
                Fatto, prova
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
