import { useEffect, useState } from 'react'

export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  /** The moment has come (all parts are 0). */
  done: boolean
}

function partsUntil(target: number, now: number): CountdownParts {
  const remaining = Math.max(0, target - now)
  const totalSeconds = Math.floor(remaining / 1000)
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    done: remaining === 0,
  }
}

/** Live countdown to an ISO date, ticking on the second boundary. */
export function useCountdown(isoDate: string): CountdownParts {
  const target = new Date(isoDate).getTime()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let timer = 0
    const tick = () => {
      setNow(Date.now())
      // Align to the next full second, so every digit flips together with the clock.
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5)
    }
    timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5)
    return () => window.clearTimeout(timer)
  }, [])

  return partsUntil(target, now)
}
