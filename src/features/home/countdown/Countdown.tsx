import { lazy, Suspense } from 'react'
import { ErrorBoundary } from '../../../components/ErrorBoundary'
import { Pop } from '../../../components/motion/Pop'
import { Typewriter } from '../../../components/motion/Typewriter'
import { countdown, weddingDate, weddingDateLabel } from '../../../content/wedding'
import { useCountdown } from '../../../hooks/useCountdown'
import { usePrefersReducedMotion } from '../../../hooks/usePrefersReducedMotion'
import styles from './Countdown.module.css'

const CountdownGlitter = lazy(() => import('./CountdownGlitter'))

/** Each digit is keyed by its value: when it changes, the new one drops in (CSS animation). */
function Digits({ value, minLength }: { value: number; minLength: number }) {
  const digits = String(value).padStart(minLength, '0').split('')
  return (
    <span className={styles.digits}>
      {digits.map((digit, position) => (
        <span key={`${digits.length - position}-${digit}`} className={styles.digit}>
          {digit}
        </span>
      ))}
    </span>
  )
}

/**
 * Live countdown on living gold glitter: frosted glass tiles with a golden
 * light running around their border; gold-foil digits that flash when they change.
 */
export function Countdown() {
  const { days, hours, minutes, seconds } = useCountdown(weddingDate)
  const reducedMotion = usePrefersReducedMotion()
  const units = [
    { label: days === 1 ? 'Giorno' : 'Giorni', value: days, minLength: 1 },
    { label: hours === 1 ? 'Ora' : 'Ore', value: hours, minLength: 2 },
    { label: minutes === 1 ? 'Minuto' : 'Minuti', value: minutes, minLength: 2 },
    { label: seconds === 1 ? 'Secondo' : 'Secondi', value: seconds, minLength: 2 },
  ]

  return (
    <section id="countdown" className={styles.band} aria-labelledby="countdown-title">
      <div className={styles.glitter} aria-hidden="true">
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <CountdownGlitter animated={!reducedMotion} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <Typewriter as="h2" id="countdown-title" className={styles.title} text={countdown.title} />
      <div
        className={styles.grid}
        role="timer"
        aria-label={`Mancano ${days} giorni, ${hours} ore, ${minutes} minuti e ${seconds} secondi`}
      >
        {units.map((unit, index) => (
          <Pop key={unit.label} className={styles.tileWrap} delay={index * 0.12}>
            <div className={styles.tile}>
              {/* Flash of light across the glass each time the value changes. */}
              <span key={unit.value} className={styles.flash} aria-hidden="true" />
              <Digits value={unit.value} minLength={unit.minLength} />
              <span className={styles.label} aria-hidden="true">
                {unit.label}
              </span>
            </div>
          </Pop>
        ))}
      </div>
      <p className={styles.date}>
        <span aria-hidden="true">◆ </span>
        {weddingDateLabel}
        <span aria-hidden="true"> ◆</span>
      </p>
    </section>
  )
}
