import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import envelopeFrontUrl from '../../assets/splash/envelope-front.webp'
import monogramUrl from '../../assets/splash/monogram.webp'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { useFontsReady } from '../../hooks/useFontsReady'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { gsap } from '../../lib/gsap'
import { SplashDebugPanel } from './debug/SplashDebugPanel'
import { splashDebugEnabled, useSplashDebugProgress } from './debug/useSplashDebug'
import type { SplashTimeline } from './scene/OpeningDirector'
import styles from './SplashScreen.module.css'

const loadEnvelopeCanvas = () => import('./scene/EnvelopeCanvas')
const EnvelopeCanvas = lazy(loadEnvelopeCanvas)
const GlitterOverlay = lazy(() => import('./overlay/GlitterOverlay'))

/** Fonts drawn on the card canvas: must be loaded before the texture is created. */
const CARD_FONTS = ['400 132px "Pinyon Script"', '400 50px "Cormorant Garamond"'] as const

/**
 * loading → intro (camera descends) → idle (waiting for a tap)
 *         → opening (timeline) → exiting (fade to ivory) → onFinish
 */
type SplashPhase = 'loading' | 'intro' | 'idle' | 'opening' | 'exiting'

const EXIT_DURATION = { reveal: 1.1, reduced: 0.5, skip: 0.6 } as const

function SplashLoader({ hidden }: { hidden: boolean }) {
  return (
    <div className={styles.loader} data-hidden={hidden} aria-hidden={hidden}>
      <img className={styles.loaderMonogram} src={monogramUrl} alt="" />
      <span className="visually-hidden">Caricamento dell’invito…</span>
    </div>
  )
}

/** Without WebGL the artwork is still shown as a plain image. */
function StaticEnvelope() {
  return <img className={styles.staticEnvelope} src={envelopeFrontUrl} alt="" />
}

interface SplashScreenProps {
  onFinish: () => void
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const reducedMotion = usePrefersReducedMotion()
  const fontsReady = useFontsReady(CARD_FONTS)
  const [phase, setPhase] = useState<SplashPhase>('loading')
  const [opened, setOpened] = useState(false)
  const [webglFailed, setWebglFailed] = useState(false)
  const [debugProgress, setDebugProgress] = useSplashDebugProgress()
  const veil = useRef<HTMLDivElement>(null)
  // Decided once at mount: the scene's first frame depends on it.
  const [playIntro] = useState(() => !reducedMotion && !splashDebugEnabled)

  // Start downloading the 3D chunk while fonts load.
  useEffect(() => {
    void loadEnvelopeCanvas()
  }, [])

  useEffect(() => {
    const element = veil.current
    return () => {
      if (element) gsap.killTweensOf(element)
    }
  }, [])

  const exit = useCallback(
    (duration: number) => {
      setPhase('exiting')
      gsap.to(veil.current, { opacity: 1, duration, ease: 'power1.inOut', onComplete: onFinish })
    },
    [onFinish],
  )

  const handleReady = useCallback(() => setPhase(playIntro ? 'intro' : 'idle'), [playIntro])
  const handleIntroComplete = useCallback(() => setPhase((current) => (current === 'intro' ? 'idle' : current)), [])
  const handleReveal = useCallback(
    () => exit(reducedMotion ? EXIT_DURATION.reduced : EXIT_DURATION.reveal),
    [exit, reducedMotion],
  )
  const handleWebglError = useCallback(() => {
    setWebglFailed(true)
    setPhase('idle')
  }, [])

  const canOpen = (phase === 'intro' || phase === 'idle') && !splashDebugEnabled
  const canSkip = phase === 'intro' || phase === 'idle' || phase === 'opening'

  const open = () => {
    if (!canOpen) return
    if (webglFailed) {
      exit(EXIT_DURATION.reduced)
      return
    }
    setOpened(true)
    setPhase('opening')
  }

  const timeline: SplashTimeline = splashDebugEnabled
    ? 'debug'
    : phase === 'intro'
      ? 'intro'
      : opened
        ? 'opening'
        : null

  return (
    <section className={styles.splash} data-phase={phase} aria-label="Invito di Valeria e Paolo">
      <div className={styles.stage} aria-hidden="true">
        {fontsReady && (
          <ErrorBoundary fallback={<StaticEnvelope />} onError={handleWebglError}>
            <Suspense fallback={null}>
              <EnvelopeCanvas
                timeline={timeline}
                playIntro={playIntro}
                reducedMotion={reducedMotion}
                debugProgress={debugProgress}
                onReady={handleReady}
                onIntroComplete={handleIntroComplete}
                onReveal={handleReveal}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </div>

      {/* Screen-space spotlight: dark warm edges framing the envelope, independent of camera zoom */}
      <div className={styles.vignette} aria-hidden="true" />

      {/* Glitter on the dark edges: above the vignette, or its multiply would darken every glint */}
      {fontsReady && !webglFailed && (
        <div className={styles.glitter} aria-hidden="true">
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <GlitterOverlay phase={phase} animated={!reducedMotion} />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}

      <button type="button" className={styles.hitArea} onClick={open} disabled={!canOpen} aria-label="Apri l’invito" />

      <p className={styles.hint} aria-hidden="true">
        Tocca il sigillo per aprire
      </p>

      <button
        type="button"
        className={styles.skip}
        onClick={() => exit(EXIT_DURATION.skip)}
        disabled={!canSkip}
      >
        Salta
      </button>

      <SplashLoader hidden={phase !== 'loading'} />
      <div ref={veil} className={styles.veil} />

      <SplashDebugPanel progress={debugProgress} onChange={setDebugProgress} />
    </section>
  )
}
