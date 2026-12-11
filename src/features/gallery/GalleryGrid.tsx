import { useCallback, useEffect, useRef, useState } from 'react'
import { albumGrid } from '../../content/galleria'
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap'
import { fetchApproved, signedLinks, type GalleryItem } from './galleryApi'
import styles from './gallery.module.css'

type Loaded = { state: 'loading' } | { state: 'error' } | { state: 'ready'; items: GalleryItem[] }

const dateFormat = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' })

/** Grid image: the generated preview, or the photo itself. */
const thumbPath = (item: GalleryItem) => item.anteprima ?? (item.tipo === 'foto' ? item.percorso : null)

/**
 * Approved photos and videos in an elegant masonry; each tile pops up as it
 * scrolls into view. A tap opens the full-screen viewer.
 */
export function GalleryGrid({ onUpload }: { onUpload: () => void }) {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' })
  const [links, setLinks] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<number | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const load = useCallback(
    () =>
      fetchApproved()
        .then(async (items) => {
          const paths = items.map(thumbPath).filter((path): path is string => Boolean(path))
          const found = await signedLinks(paths).catch(() => ({}))
          setLinks(found)
          setLoaded({ state: 'ready', items })
        })
        .catch(() => setLoaded({ state: 'error' })),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  const items = loaded.state === 'ready' ? loaded.items : []

  useGSAP(
    () => {
      if (items.length === 0) return
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tiles = gsap.utils.toArray<HTMLElement>('[data-tile]')
        gsap.set(tiles, { autoAlpha: 0, y: 40, scale: 0.9 })
        ScrollTrigger.batch(tiles, {
          start: 'top bottom-=30',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.75,
              ease: 'back.out(1.7)',
              stagger: 0.07,
              clearProps: 'transform,opacity,visibility',
            }),
        })
      })
    },
    { scope: root, dependencies: [items] },
  )

  if (loaded.state === 'loading') {
    return (
      <div className={styles.masonry} aria-busy="true">
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className={styles.skeleton} style={{ aspectRatio: index % 3 === 0 ? '3 / 4' : '4 / 3' }} />
        ))}
      </div>
    )
  }

  if (loaded.state === 'error') {
    return (
      <p className={styles.gridMessage} role="alert">
        {albumGrid.error}
      </p>
    )
  }

  if (items.length === 0) {
    return (
      <div className={styles.gridEmpty}>
        <p className={styles.gridMessage}>{albumGrid.empty}</p>
        <button type="button" className={styles.goldButton} onClick={onUpload}>
          Carica il primo ricordo
        </button>
      </div>
    )
  }

  return (
    <div ref={root}>
      <ul className={styles.masonry}>
        {items.map((item, index) => {
          const thumb = thumbPath(item)
          const url = thumb ? links[thumb] : undefined
          return (
            <li key={item.id} className={styles.tile} data-tile="">
              <button
                type="button"
                className={styles.tileButton}
                style={{ aspectRatio: item.larghezza && item.altezza ? `${item.larghezza} / ${item.altezza}` : '4 / 3' }}
                onClick={() => setOpen(index)}
                aria-label={`${item.tipo === 'video' ? 'Guarda il video' : 'Apri la foto'} del ${dateFormat.format(new Date(item.caricato_il))}`}
              >
                {url ? <img src={url} alt="" loading="lazy" decoding="async" /> : <span className={styles.skeletonFill} />}
                {item.tipo === 'video' && (
                  <span className={styles.play} aria-hidden="true">
                    ▶
                  </span>
                )}
                <span className={styles.tileShine} aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  )
}

interface LightboxProps {
  items: GalleryItem[]
  index: number
  onIndex: (index: number) => void
  onClose: () => void
}

/** Full-screen viewer: arrows, keyboard ←/→, swipe on phones, Esc to close. */
function Lightbox({ items, index, onIndex, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const touchStart = useRef<number | null>(null)
  const item = items[index]
  const url = urls[item.percorso]

  const go = useCallback((step: number) => onIndex((index + step + items.length) % items.length), [index, items.length, onIndex])

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  // Full-size link for the current item (and the next one, so it is ready).
  useEffect(() => {
    const wanted = [item.percorso, items[(index + 1) % items.length].percorso].filter((path) => !urls[path])
    if (wanted.length === 0) return
    let cancelled = false
    signedLinks(wanted)
      .then((found) => {
        if (!cancelled) setUrls((current) => ({ ...current, ...found }))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [index, item.percorso, items, urls])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1)
      if (event.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  return (
    <dialog
      ref={dialog}
      className={styles.lightbox}
      aria-label={`${item.tipo === 'video' ? 'Video' : 'Foto'} ${index + 1} di ${items.length}`}
      onClose={onClose}
      onTouchStart={(event) => (touchStart.current = event.touches[0].clientX)}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return
        const delta = event.changedTouches[0].clientX - touchStart.current
        touchStart.current = null
        if (Math.abs(delta) > 50) go(delta < 0 ? 1 : -1)
      }}
    >
      <div className={styles.lightboxStage}>
        {!url ? (
          <span className={styles.lightboxLoading}>Caricamento…</span>
        ) : item.tipo === 'video' ? (
          <video key={url} src={url} controls playsInline autoPlay />
        ) : (
          <img key={url} src={url} alt="" />
        )}
      </div>

      <p className={styles.lightboxCount}>
        {index + 1} / {items.length}
      </p>
      {items.length > 1 && (
        <>
          <button type="button" className={`${styles.lightboxNav} ${styles.lightboxPrev}`} onClick={() => go(-1)} aria-label="Precedente">
            ‹
          </button>
          <button type="button" className={`${styles.lightboxNav} ${styles.lightboxNext}`} onClick={() => go(1)} aria-label="Successiva">
            ›
          </button>
        </>
      )}
      <button type="button" className={styles.lightboxClose} onClick={() => dialog.current?.close()} aria-label="Chiudi">
        ×
      </button>
    </dialog>
  )
}
