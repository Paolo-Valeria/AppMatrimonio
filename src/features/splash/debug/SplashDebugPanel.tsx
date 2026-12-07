import styles from './SplashDebugPanel.module.css'
import { splashDebugEnabled } from './useSplashDebug'

interface SplashDebugPanelProps {
  progress: number
  onChange: (progress: number) => void
}

/** Scrubs the opening timeline frame by frame (dev only, `?debug`). */
export function SplashDebugPanel({ progress, onChange }: SplashDebugPanelProps) {
  if (!splashDebugEnabled) return null

  return (
    <form className={styles.panel} aria-label="Debug timeline" onSubmit={(event) => event.preventDefault()}>
      <label className={styles.row}>
        <span>Timeline</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.005}
          value={progress}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <output>{progress.toFixed(3)}</output>
      </label>
    </form>
  )
}
