import { useEffect, useState } from 'react'

interface Disposable {
  dispose: () => void
}

/**
 * Creates imperatively-built Three.js resources (geometries, canvas textures)
 * once per mount and releases their GPU memory on unmount. A disposed
 * resource is re-uploaded automatically if used again, so this is StrictMode-safe.
 */
export function useDisposables<T extends Record<string, Disposable>>(factory: () => T): T {
  const [resources] = useState(factory)
  useEffect(
    () => () => {
      Object.values(resources).forEach((resource) => resource.dispose())
    },
    [resources],
  )
  return resources
}
