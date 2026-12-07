import { useEffect, useState } from 'react'

/**
 * Resolves once the given CSS font descriptors are loaded (e.g. '400 64px "Pinyon Script"').
 * Needed before drawing text on a <canvas>, which does not wait for web fonts.
 * Never blocks forever: on error or timeout it reports ready and fallback fonts are used.
 */
export function useFontsReady(fonts: readonly string[], timeoutMs = 4000) {
  const [ready, setReady] = useState(false)
  const key = fonts.join('|')

  useEffect(() => {
    let cancelled = false
    const done = () => {
      if (!cancelled) setReady(true)
    }
    const timer = window.setTimeout(done, timeoutMs)
    Promise.all(key.split('|').map((font) => document.fonts.load(font)))
      .catch((error: unknown) => console.warn('Font loading failed, using fallback fonts.', error))
      .finally(() => {
        window.clearTimeout(timer)
        done()
      })
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [key, timeoutMs])

  return ready
}
