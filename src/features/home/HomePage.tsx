import { lazy, Suspense, useCallback, useEffect } from 'react'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { ScrollTrigger } from '../../lib/gsap'
import { Countdown } from './countdown/Countdown'
import { PAGE_CONTENT_ID } from './header/SiteMenu'
import { SiteHeader } from './header/SiteHeader'
import { Closing } from './sections/Closing'
import { Hero } from './sections/Hero'
import { Album, Gift, Guestbook, PhotoBand, Rsvp } from './sections/Moments'
import { Ceremony, Reception } from './sections/Venues'
import { Welcome } from './sections/Welcome'
import styles from './HomePage.module.css'

/** Interactive glitter behind the page: its own chunk (Three.js), never blocking the content. */
const GlitterSky = lazy(() => import('./glitter/GlitterSky'))

interface HomePageProps {
  onReplayOpening: () => void
}

export function HomePage({ onReplayOpening }: HomePageProps) {
  const reducedMotion = usePrefersReducedMotion()

  const navigate = useCallback(
    (id: string) => {
      const target = document.getElementById(id)
      if (!target) return
      // Wait one frame: the menu has just released the page scroll lock.
      requestAnimationFrame(() => {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
      })
    },
    [reducedMotion],
  )

  // Arriving from another page with a section in the URL (e.g. /#rsvp): go there.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    const frame = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(frame)
  }, [])

  // Fonts and photos settle the layout after mount: recompute scroll trigger positions.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    void document.fonts.ready.then(refresh)
    window.addEventListener('load', refresh)
    return () => window.removeEventListener('load', refresh)
  }, [])

  return (
    <>
      <div className={styles.sky} aria-hidden="true">
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <GlitterSky animated={!reducedMotion} />
          </Suspense>
        </ErrorBoundary>
      </div>

      <SiteHeader onNavigate={navigate} />

      <div id={PAGE_CONTENT_ID} className={styles.content}>
        <main>
          <Hero onScrollDown={() => navigate('countdown')} />
          <Countdown />
          <Welcome />
          <Ceremony />
          <Reception />
          <PhotoBand />
          <Rsvp />
          <Album />
          <Gift />
          <Guestbook />
        </main>
        <Closing onReplayOpening={onReplayOpening} />
      </div>
    </>
  )
}
