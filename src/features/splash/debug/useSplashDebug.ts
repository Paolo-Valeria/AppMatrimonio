import { useState } from 'react'

/**
 * Development-only timeline scrubbing. Enabled with `?debug`;
 * `?debug&t=0.6` sets the initial progress of the opening timeline.
 * Always off in production builds.
 */
export const splashDebugEnabled =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug')

function readInitialProgress() {
  if (!splashDebugEnabled) return 0
  const value = Number(new URLSearchParams(window.location.search).get('t'))
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

export function useSplashDebugProgress() {
  return useState(readInitialProgress)
}
