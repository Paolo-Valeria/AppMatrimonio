import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import embracePhoto from '../../assets/photos/abbraccio-tramonto.webp'
import monogramUrl from '../../assets/splash/monogram.webp'
import { ErrorBoundary } from '../../components/ErrorBoundary'
import { RevealWords } from '../../components/motion/RevealWords'
import { Typewriter } from '../../components/motion/Typewriter'
import { albumGrid, upload } from '../../content/galleria'
import { couple, gallery, weddingDateLabel } from '../../content/wedding'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap'
import { pageUrl } from '../../lib/pageUrl'
import { PAGE_CONTENT_ID } from '../home/header/SiteMenu'
import { SiteHeader } from '../home/header/SiteHeader'
import { SectionHeading } from '../home/ui/SectionHeading'
import ui from '../home/ui/ui.module.css'
import home from '../home/HomePage.module.css'
import sections from '../home/sections/sections.module.css'
import { GalleryGrid } from './GalleryGrid'
import { UploadDialog } from './UploadDialog'
import styles from './gallery.module.css'

const GlitterSky = lazy(() => import('../home/glitter/GlitterSky'))

/** Page "Album condiviso": approved photos and videos, and the upload button. */
export function GalleryPage() {
  const reducedMotion = usePrefersReducedMotion()
  const [uploading, setUploading] = useState(false)

  const navigate = useCallback(
    (id: string) => {
      if (id === 'ricordi') {
        requestAnimationFrame(() =>
          document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' }),
        )
        return
      }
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

  const openUpload = () => setUploading(true)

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
          <GalleryHero onShare={openUpload} onScrollDown={() => navigate('ricordi')} />

          <section id="ricordi" className={`${sections.section} ${styles.gridSection}`} aria-labelledby="ricordi-title">
            <SectionHeading id="ricordi-title" eyebrow={albumGrid.eyebrow} title={albumGrid.title} />
            <GalleryGrid onUpload={openUpload} />
          </section>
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

        <button type="button" className={styles.fab} onClick={openUpload} aria-haspopup="dialog">
          <span className={styles.fabPlus} aria-hidden="true">
            +
          </span>
          <span className="visually-hidden">{upload.fab}</span>
        </button>
      </div>

      <UploadDialog open={uploading} onClose={() => setUploading(false)} />
    </>
  )
}

/** Opening: the sunset embrace, the title typed in gold, the couple's words. */
function GalleryHero({ onShare, onScrollDown }: { onShare: () => void; onScrollDown: () => void }) {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-hero="photo"]', { scale: 1.3, filter: 'brightness(1.6) blur(8px)', duration: 2.2, ease: 'power2.out' })
          .from('[data-hero="item"]', { autoAlpha: 0, y: 30, duration: 1.1, stagger: 0.15 }, 0.4)

        const scroll = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
        gsap.to('[data-hero="photo"]', { scale: 1.15, yPercent: 10, ease: 'none', scrollTrigger: scroll })
        gsap.to('[data-hero="content"]', { yPercent: -25, opacity: 0, ease: 'none', scrollTrigger: scroll })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} className={`${sections.hero} ${styles.hero}`} aria-labelledby="album-hero-title">
      <div className={`${sections.heroMedia} ${styles.heroMedia}`} aria-hidden="true">
        <img data-hero="photo" src={embracePhoto} alt="" width={1364} height={908} fetchPriority="high" />
      </div>

      <div className={`${sections.heroContent} ${styles.heroContent}`} data-hero="content">
        <p className={styles.heroEyebrow} data-hero="item">
          Album condiviso
        </p>
        <Typewriter
          as="h1"
          id="album-hero-title"
          className={styles.heroTitle}
          text={gallery.title}
          start="mount"
          delay={0.8}
          speed={18}
        />
        <div className={styles.heroText}>
          {gallery.paragraphs.map((paragraph, index) => (
            <RevealWords key={paragraph} text={paragraph} delay={1.6 + index * 0.5} />
          ))}
        </div>
        <button type="button" className={ui.button} onClick={onShare} data-hero="item">
          {upload.title}
        </button>
      </div>

      <button type="button" className={sections.scrollCue} onClick={onScrollDown} data-hero="item">
        <span className="visually-hidden">Vai all’album</span>
        <span className={sections.scrollLine} aria-hidden="true" />
      </button>
    </section>
  )
}
