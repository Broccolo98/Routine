// A React hook that tells who is logged in.
// user: undefined while checking, null when logged out, or the Firebase user.
import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { cloud } from './firebase.js'

export function useAuth() {
  const [user, setUser] = useState(undefined)
  useEffect(() => {
    if (!cloud) return
    return onAuthStateChanged(cloud.auth, setUser)
  }, [])
  return user
}
