import { useRef } from 'react'
import { Typewriter } from '../../../components/motion/Typewriter'
import { gsap, useGSAP } from '../../../lib/gsap'
import styles from './ui.module.css'

interface SectionHeadingProps {
  id: string
  title: string
  /** Small caps label above the title (interface text). */
  eyebrow?: string
  tone?: 'light' | 'dark'
}

/** Eyebrow, typed title, and a golden ornament that draws itself from the centre. */
export function SectionHeading({ id, title, eyebrow, tone = 'light' }: SectionHeadingProps) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const trigger = { trigger: root.current, start: 'top 88%', once: true }
        gsap.from('[data-ornament-line]', { scaleX: 0, duration: 1.4, ease: 'power3.inOut', scrollTrigger: trigger })
        gsap.from('[data-ornament-gem]', { scale: 0, rotation: 180, duration: 1, ease: 'back.out(2)', delay: 0.4, scrollTrigger: trigger })
        gsap.from('[data-eyebrow]', { opacity: 0, letterSpacing: '0.9em', duration: 1.4, ease: 'power3.out', scrollTrigger: trigger })
      })
    },
    { scope: root },
  )

  return (
    <div ref={root} className={styles.heading} data-tone={tone}>
      {eyebrow && (
        <p className={styles.eyebrow} data-eyebrow="">
          {eyebrow}
        </p>
      )}
      <Typewriter as="h2" id={id} className={styles.title} text={title} />
      <div className={styles.ornament} aria-hidden="true">
        <span data-ornament-line="" />
        <span data-ornament-gem="" className={styles.gem} />
        <span data-ornament-line="" />
      </div>
    </div>
  )
}
