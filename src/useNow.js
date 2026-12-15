// A React hook that gives the current time and refreshes it every second,
// but only while "active" is true (a stopwatch is running), to save battery.
import { useEffect, useState } from 'react'

export function useNow(active) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return now
}
