// The login screen: "Accedi con Google", or with email and password
// (useful in the iPhone home-screen app, where Google login can be blocked).
import { useState } from 'react'
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { cloud } from '../firebase.js'

// Firebase error codes → Italian messages.
function errorText(error) {
  const messages = {
    'auth/invalid-credential': 'Email o password non corrette.',
    'auth/wrong-password': 'Email o password non corrette.',
    'auth/user-not-found': 'Non esiste un account con questa email.',
    'auth/invalid-email': "L'email non è valida.",
    'auth/email-already-in-use': 'Esiste già un account con questa email: usa "Accedi".',
    'auth/weak-password': 'La password deve avere almeno 6 caratteri.',
    'auth/popup-blocked': 'Il browser ha bloccato la finestra di Google. Riprova o usa email e password.',
    'auth/network-request-failed': 'Connessione assente. Controlla internet e riprova.',
    'auth/too-many-requests': 'Troppi tentativi. Aspetta qualche minuto e riprova.',
    'auth/operation-not-supported-in-this-environment':
      "L'accesso con Google non funziona qui. Usa email e password, oppure apri l'app in Safari.",
  }
  return messages[error.code] ?? `Accesso non riuscito (${error.code ?? error.message}).`
}

export default function LoginPage() {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState(null) // { kind: 'error'|'info', text }
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
        setMessage({ kind: 'error', text: errorText(error) })
      }
    } finally {
      setBusy(false)
    }
  }

  function google() {
    run(() => signInWithPopup(cloud.auth, new GoogleAuthProvider()))
  }

  function submit(e) {
    e.preventDefault()
    run(() =>
      mode === 'login'
        ? signInWithEmailAndPassword(cloud.auth, email.trim(), password)
        : createUserWithEmailAndPassword(cloud.auth, email.trim(), password),
    )
  }

  function resetPassword() {
    if (!email.trim()) {
      setMessage({ kind: 'error', text: 'Scrivi prima la tua email qui sopra.' })
      return
    }
    run(async () => {
      await sendPasswordResetEmail(cloud.auth, email.trim())
      setMessage({ kind: 'info', text: 'Ti ho inviato un’email per scegliere una nuova password.' })
    })
  }

  return (
    <div className="login">
      <div className="login-card">
        <img className="login-logo" src={`${import.meta.env.BASE_URL}icon.svg`} alt="" />
        <h1>Routine</h1>
        <p className="login-subtitle">Accedi per avere i tuoi dati su telefono e computer.</p>

        <button className="btn-google" onClick={google} disabled={busy}>
          <span className="google-g">G</span> Accedi con Google
        </button>

        <div className="login-divider">oppure con email</div>

        <form className="login-form" onSubmit={submit}>
          <input
            type="email"
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder={mode === 'login' ? 'Password' : 'Scegli una password (almeno 6 caratteri)'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn-primary" type="submit" disabled={busy || !email || !password}>
            {mode === 'login' ? 'Accedi' : 'Crea account'}
          </button>
        </form>

        {message && <p className={message.kind === 'error' ? 'form-error' : 'login-info'}>{message.text}</p>}

        <div className="login-links">
          {mode === 'login' ? (
            <>
              <button className="link" onClick={() => setMode('signup')}>
                Non hai un account? <strong>Creane uno</strong>
              </button>
              <button className="link" onClick={resetPassword}>
                Password dimenticata?
              </button>
            </>
          ) : (
            <button className="link" onClick={() => setMode('login')}>
              Hai già un account? <strong>Accedi</strong>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
