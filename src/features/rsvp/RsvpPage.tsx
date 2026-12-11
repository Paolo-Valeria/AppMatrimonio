import { lazy, Suspense, useCallback, useEffect, useRef } from 'react'
import cliffPhoto from '../../assets/photos/scogliera.webp'
import monogramUrl from '../../assets/splash/monogram.webp'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { RevealWords } from '../../components/motion/RevealWords'
import { Typewriter } from '../../components/motion/Typewriter'
import { form } from '../../content/prenotazioni'
import { couple, rsvp, weddingDateLabel } from '../../content/wedding'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap'
import { pageUrl } from '../../lib/pageUrl'
import { PAGE_CONTENT_ID } from '../home/header/SiteMenu'
import { SiteHeader } from '../home/header/SiteHeader'
import { GlassCard } from '../home/ui/GlassCard'
import { SectionHeading } from '../home/ui/SectionHeading'
import ui from '../home/ui/ui.module.css'
import home from '../home/HomePage.module.css'
import sections from '../home/sections/sections.module.css'
import { Privacy } from './Privacy'
import { RsvpForm } from './RsvpForm'
import styles from './rsvp.module.css'

const GlitterSky = lazy(() => import('../home/glitter/GlitterSky'))

const deadlineLabel = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(
  new Date(`${rsvp.deadline}T12:00:00`),
)

/** Ids that exist on this page; any other menu entry lives on the home. */
const LOCAL_IDS = new Set(['modulo', 'privacy'])

/** Page "Prenotazioni": the RSVP form, open to anyone with the link. */
export function RsvpPage() {
  const reducedMotion = usePrefersReducedMotion()

  const navigate = useCallback(
    (id: string) => {
      if (LOCAL_IDS.has(id)) {
        requestAnimationFrame(() =>
          document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }),
        )
        return
      }
      // Sections of the invitation: open the home there (the envelope is skipped).
      window.location.href = `${pageUrl('')}#${id}`
    },
    [reducedMotion],
  )

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    void document.fonts.ready.then(refresh)
    window.addEventListener('load', refresh)
    return () => window.removeEventListener('load', refresh)
  }, [])

  return (
    <>
      <div className={home.sky} aria-hidden="true">
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <GlitterSky animated={!reducedMotion} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <SiteHeader onNavigate={navigate} />

      <div id={PAGE_CONTENT_ID} className={home.content}>
        <main>
          <RsvpHero onScrollDown={() => navigate('modulo')} />

          <section id="modulo" className={`${sections.section} ${styles.formSection}`} aria-labelledby="modulo-title">
            <SectionHeading id="modulo-title" eyebrow={form.eyebrow} title={form.title} />
            <GlassCard className={styles.formCard}>
              <RsvpForm />
            </GlassCard>
          </section>

          <Privacy />
        </main>

        <footer className={`${sections.closing} ${styles.footer}`} aria-label="Chiusura">
          <img className={styles.footerMonogram} src={monogramUrl} alt="" />
          <p className={sections.closingDate}>
            {couple.bride} &amp; {couple.groom} · {weddingDateLabel}
          </p>
          <a className={ui.buttonGhost} href={pageUrl('')}>
            Torna all’invito
          </a>
        </footer>
      </div>
    </>
  )
}

/** Opening band: the cliff photo, the question typed in gold, the deadline. */
function RsvpHero({ onScrollDown }: { onScrollDown: () => void }) {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-hero="photo"]', { scale: 1.3, filter: 'brightness(1.6) blur(8px)', duration: 2.2, ease: 'power2.out' })
          .from('[data-hero="item"]', { opacity: 0, y: 30, duration: 1.1, stagger: 0.15 }, 0.4)

        const scroll = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
        gsap.to('[data-hero="photo"]', { scale: 1.15, yPercent: 10, ease: 'none', scrollTrigger: scroll })
        gsap.to('[data-hero="content"]', { yPercent: -25, opacity: 0, ease: 'none', scrollTrigger: scroll })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} className={`${sections.hero} ${styles.hero}`} aria-labelledby="rsvp-hero-title">
      <div className={`${sections.heroMedia} ${styles.heroMedia}`} aria-hidden="true">
        <img data-hero="photo" src={cliffPhoto} alt="" width={1364} height={908} fetchPriority="high" />
      </div>

      <div className={`${sections.heroContent} ${styles.heroContent}`} data-hero="content">
        <p className={styles.heroEyebrow} data-hero="item">
          Conferma presenza
        </p>
        <Typewriter
          as="h1"
          id="rsvp-hero-title"
          className={styles.heroTitle}
          text={rsvp.title}
          start="mount"
          delay={0.8}
          speed={16}
        />
        <RevealWords className={styles.heroText} text={rsvp.text} delay={1.6} />
        <p className={styles.heroDeadline} data-hero="item">
          <span aria-hidden="true">◆</span> Entro il <time dateTime={rsvp.deadline}>{deadlineLabel}</time>{' '}
          <span aria-hidden="true">◆</span>
        </p>
        <a
          className={ui.button}
          href="#modulo"
          data-hero="item"
          onClick={(event) => {
            event.preventDefault()
            onScrollDown()
          }}
        >
          {form.title}
        </a>
      </div>

      <button type="button" className={sections.scrollCue} onClick={onScrollDown} data-hero="item">
        <span className="visually-hidden">Vai al modulo</span>
        <span className={sections.scrollLine} aria-hidden="true" />
      </button>
    </section>
  )
}
