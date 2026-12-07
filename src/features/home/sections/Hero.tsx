import { useRef } from 'react'
import heroPhoto from '../../../assets/photos/bacio-tramonto.webp'
import monogramUrl from '../../../assets/splash/monogram.webp'
import { RevealWords } from '../../../components/motion/RevealWords'
import { Typewriter } from '../../../components/motion/Typewriter'
import { ceremony, couple, invitationQuote, weddingDateLabel } from '../../../content/wedding'
import { gsap, useGSAP } from '../../../lib/gsap'
import styles from './sections.module.css'

interface HeroProps {
  onScrollDown: () => void
}

/**
 * Opening screen: the sunset kiss full-bleed, slowly zooming out while the
 * guest scrolls; monogram, names typed in gold, date and quote.
 */
export function Hero({ onScrollDown }: HeroProps) {
  const root = useRef<HTMLElement>(null)
  const heading = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      // Screen readers announce the new content after the splash.
      heading.current?.focus({ preventScroll: true })

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-hero="photo"]', { scale: 1.35, filter: 'brightness(1.6) blur(8px)', duration: 2.4, ease: 'power2.out' })
          .from('[data-hero="monogram"]', { opacity: 0, scale: 0.6, rotation: -8, duration: 1.6, ease: 'back.out(1.6)' }, 0.5)
          .from('[data-hero="item"]', { opacity: 0, y: 30, duration: 1.1, stagger: 0.15 }, 1.6)

        // Scroll: the photo zooms out and darkens, the content rises and fades.
        const scroll = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
        gsap.to('[data-hero="photo"]', { scale: 1.18, yPercent: 12, ease: 'none', scrollTrigger: scroll })
        gsap.to('[data-hero="content"]', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: scroll })
      })
    },
    { scope: root },
  )

  return (
    <section id="inizio" ref={root} className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.heroMedia} aria-hidden="true">
        <img data-hero="photo" src={heroPhoto} alt="" width={1364} height={908} fetchPriority="high" />
      </div>

      <div className={styles.heroContent} data-hero="content">
        <img data-hero="monogram" className={styles.heroMonogram} src={monogramUrl} alt="" />
        <Typewriter
          ref={heading}
          as="h1"
          id="hero-title"
          tabIndex={-1}
          className={styles.heroNames}
          text={`${couple.bride} & ${couple.groom}`}
          start="mount"
          delay={1.4}
          speed={14}
        />
        <p className={styles.heroDate} data-hero="item">
          {weddingDateLabel}
          <span aria-hidden="true"> ◆ </span>
          {ceremony.city}
        </p>
        <RevealWords className={styles.heroQuote} text={invitationQuote} delay={2.4} />
      </div>

      <button type="button" className={styles.scrollCue} onClick={onScrollDown} data-hero="item">
        <span className="visually-hidden">Scorri alla sezione successiva</span>
        <span className={styles.scrollLine} aria-hidden="true" />
      </button>
    </section>
  )
}
