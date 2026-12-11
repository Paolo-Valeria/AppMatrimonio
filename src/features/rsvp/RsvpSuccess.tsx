import { useRef } from 'react'
import { Typewriter } from '../../components/motion/Typewriter'
import { success } from '../../content/prenotazioni'
import { gsap, useGSAP } from '../../lib/gsap'
import { pageUrl } from '../../lib/pageUrl'
import ui from '../home/ui/ui.module.css'
import styles from './rsvp.module.css'

interface RsvpSuccessProps {
  nome: string
  onAnother: () => void
}

const SPARKS = 18

/**
 * Thank-you state in place of the form: a golden ring and tick draw
 * themselves, a burst of glints opens around them, then the words appear.
 */
export function RsvpSuccess({ nome, onAnother }: RsvpSuccessProps) {
  const root = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      heading.current?.focus({ preventScroll: true })
      root.current?.scrollIntoView({ block: 'center', behavior: 'auto' })

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        tl.from(root.current, { opacity: 0, scale: 0.92, duration: 0.6 })
          .fromTo('[data-draw]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, stagger: 0.35, ease: 'power2.inOut' }, 0.1)
          .from('[data-badge]', { scale: 0.6, rotation: -30, duration: 1.2, ease: 'back.out(1.8)' }, 0.1)
          .fromTo(
            '[data-spark]',
            { x: 0, y: 0, scale: 0, opacity: 1 },
            {
              x: (i) => Math.cos((i / SPARKS) * Math.PI * 2) * gsap.utils.random(70, 130),
              y: (i) => Math.sin((i / SPARKS) * Math.PI * 2) * gsap.utils.random(70, 130),
              scale: () => gsap.utils.random(0.6, 1.4),
              opacity: 0,
              duration: 1.6,
              ease: 'expo.out',
              stagger: 0.01,
            },
            0.9,
          )
          .from('[data-success="item"]', { opacity: 0, y: 24, duration: 0.9, stagger: 0.12 }, 1.6)
      })
    },
    { scope: root },
  )

  return (
    <div ref={root} className={styles.success}>
      <div className={styles.badge} data-badge="" aria-hidden="true">
        <svg viewBox="0 0 100 100" className={styles.badgeSvg}>
          <defs>
            <linearGradient id="rsvp-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f6e3b4" />
              <stop offset="0.55" stopColor="#c5a059" />
              <stop offset="1" stopColor="#9c7a3c" />
            </linearGradient>
          </defs>
          <circle data-draw="" cx="50" cy="50" r="44" pathLength={1} />
          <path data-draw="" d="M30 52 L44 66 L71 37" pathLength={1} />
        </svg>
        {Array.from({ length: SPARKS }, (_, i) => (
          <span key={i} className={styles.spark} data-spark="" />
        ))}
      </div>

      <Typewriter
        ref={heading}
        as="h3"
        tabIndex={-1}
        className={styles.successTitle}
        text={success.title.replace('{nome}', nome)}
        start="mount"
        delay={1.2}
      />
      <p className={styles.successText} data-success="item">
        {success.text}
      </p>
      <div className={`${ui.buttons} ${styles.successButtons}`} data-success="item">
        <button type="button" className={ui.buttonGhost} onClick={onAnother}>
          {success.another}
        </button>
        <a className={ui.button} href={`${pageUrl('')}#rsvp`}>
          {success.back}
        </a>
      </div>
    </div>
  )
}
