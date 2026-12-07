import { useCallback, useEffect, useRef, useState } from 'react'
import { ceremony, couple, weddingDate, weddingDateLabel } from '../../../content/wedding'
import { useCountdown } from '../../../hooks/useCountdown'
import { ScrollTrigger } from '../../../lib/gsap'
import { SiteMenu } from './SiteMenu'
import styles from './SiteHeader.module.css'

interface SiteHeaderProps {
  onNavigate: (id: string) => void
}

/**
 * Mini header: monogram, date and place, days left, menu.
 * Transparent over the hero, frosted ivory once scrolled; hides while scrolling
 * down (more room to read) and comes back as soon as the guest scrolls up.
 */
export function SiteHeader({ onNavigate }: SiteHeaderProps) {
  const { days, done } = useCountdown(weddingDate)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const progress = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        setScrolled(self.scroll() > 40)
        setHidden(self.direction === 1 && self.scroll() > 320)
        // Reading progress: written directly, no React render per scroll frame.
        progress.current?.style.setProperty('transform', `scaleX(${self.progress})`)
      },
    })
    return () => trigger.kill()
  }, [])

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    toggle.current?.focus()
  }, [])

  return (
    <>
      <header
        className={styles.header}
        data-scrolled={scrolled}
        data-hidden={hidden && !menuOpen}
        data-menu-open={menuOpen}
      >
        <a
          className={styles.monogram}
          href="#inizio"
          onClick={(event) => {
            event.preventDefault()
            onNavigate('inizio')
          }}
          aria-label={`${couple.bride} e ${couple.groom}, torna all’inizio`}
        >
          {couple.initials.first}
          <span className={styles.amp}>&amp;</span>
          {couple.initials.second}
        </a>

        <p className={styles.info}>
          <span>{weddingDateLabel}</span>
          <span className={styles.place}>
            <span className={styles.dot} aria-hidden="true">
              ◆
            </span>
            {ceremony.city}
          </span>
        </p>

        <span ref={progress} className={styles.progress} aria-hidden="true" />

        <div className={styles.actions}>
          {!done && (
            <p className={styles.days}>
              <strong>{days}</strong> {days === 1 ? 'giorno' : 'giorni'}
            </p>
          )}
          <button
            ref={toggle}
            type="button"
            className={styles.burger}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? 'Chiudi il menu' : 'Apri il menu'}
            onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <SiteMenu
        open={menuOpen}
        onClose={closeMenu}
        onNavigate={(id) => {
          setMenuOpen(false)
          onNavigate(id)
        }}
      />
    </>
  )
}
