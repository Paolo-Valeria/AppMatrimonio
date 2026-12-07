import { useRef } from 'react'
import monogramUrl from '../../assets/splash/monogram.webp'
import { couple, invitationQuote, weddingDateLabel } from '../../content/wedding'
import { gsap, useGSAP } from '../../lib/gsap'
import styles from './HomePlaceholder.module.css'

interface HomePlaceholderProps {
  onReplayOpening: () => void
}

/**
 * PROVISIONAL landing target for the splash transition (M2).
 * The real hero/home is designed in M3–M4.
 */
export function HomePlaceholder({ onReplayOpening }: HomePlaceholderProps) {
  const root = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useGSAP(
    () => {
      // Move focus to the page heading: screen readers announce the new content after the splash.
      heading.current?.focus({ preventScroll: true })

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-animate="monogram"]', { opacity: 0, scale: 1.12, duration: 1.6 })
          .from('[data-animate="item"]', { opacity: 0, y: 24, duration: 1.1, stagger: 0.16 }, 0.5)
      })
    },
    { scope: root },
  )

  return (
    <main ref={root} className={styles.page}>
      <img className={styles.monogram} src={monogramUrl} alt="" data-animate="monogram" />
      <h1 ref={heading} className={styles.names} tabIndex={-1} data-animate="item">
        {couple.bride} <span className={styles.ampersand}>&amp;</span> {couple.groom}
      </h1>
      <p className={styles.date} data-animate="item">
        {weddingDateLabel}
      </p>
      <p className={styles.quote} data-animate="item">
        {invitationQuote}
      </p>
      <button type="button" className={styles.replay} onClick={onReplayOpening} data-animate="item">
        Rivedi l’apertura
      </button>
    </main>
  )
}
