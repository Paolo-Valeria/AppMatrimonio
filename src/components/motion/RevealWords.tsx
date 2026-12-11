import { useRef, type ElementType } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import styles from './RevealWords.module.css'

interface RevealWordsProps {
  text: string
  as?: ElementType
  className?: string
  delay?: number
}

/** Paragraph whose words rise into place, one after the other, when it scrolls into view. */
export function RevealWords({ text, as: Tag = 'p', className, delay = 0 }: RevealWordsProps) {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const words = root.current!.querySelectorAll('[data-word]')
        // Perspective is set, not tweened: a tweened perspective collapses to 0 and warps the words.
        gsap.set(words, { transformPerspective: 600, transformOrigin: '50% 100%' })
        gsap.from(words, {
          opacity: 0,
          yPercent: 70,
          rotationX: -50,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.028,
          delay,
          scrollTrigger: { trigger: root.current, start: 'top 90%', once: true },
        })
      })
    },
    { scope: root, dependencies: [text] },
  )

  return (
    <Tag ref={root} className={className}>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, index) => (
          <span key={index} data-word="" className={styles.word}>
            {word}{' '}
          </span>
        ))}
      </span>
    </Tag>
  )
}
