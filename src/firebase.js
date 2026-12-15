// Connection to Firebase: Authentication (login) and Firestore (online database).
//
// firebaseConfig identifies the Firebase project. It is NOT a secret: it is
// always visible inside a web app. The data is protected by the Firestore
// security rules (each user can read and write only users/<their id>/...).
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import {
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
import { connectAuthEmulator } from 'firebase/auth'

// The project's settings, from the Firebase console (project "routine-2f88a").
const firebaseConfig = {
  apiKey: 'AIzaSyACUUbMe7E87gIuwCasUykk9qeHq3muR4Q',
  authDomain: 'routine-2f88a.firebaseapp.com',
  projectId: 'routine-2f88a',
  storageBucket: 'routine-2f88a.firebasestorage.app',
  messagingSenderId: '299488589484',
  appId: '1:299488589484:web:d34d4e9c3098cf05365109',
}

// For automated tests: ?emulator in the address uses a local fake Firebase.
const useEmulator = new URLSearchParams(location.search).has('emulator')
const config = useEmulator ? { apiKey: 'test', authDomain: 'localhost', projectId: 'demo-routine' } : firebaseConfig

function connect() {
  if (!config) return null
  const app = initializeApp(config)
  const auth = getAuth(app)
  const db = initializeFirestore(app, {
    // Keeps a copy of the data on the device: the app opens fast and works offline,
    // and changes made offline are sent when the connection comes back.
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  })
  if (useEmulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  return { auth, db }
}

// null when Firebase isn't configured yet.
export const cloud = connect()
