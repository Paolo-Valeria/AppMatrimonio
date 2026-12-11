import { useRef, type ElementType, type ReactNode } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'

interface PopProps {
  children: ReactNode
  as?: ElementType
  className?: string
  delay?: number
}

/** Block that pops up (rising, growing slightly) as soon as it scrolls into view. */
export function Pop({ children, as: Tag = 'div', className, delay = 0 }: PopProps) {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Hidden until it enters the screen, then it pops up at once.
        // No 3D tilt: a flat pop reads cleanly on phones too.
        gsap.from(root.current, {
          autoAlpha: 0,
          y: 40,
          scale: 0.9,
          transformOrigin: '50% 60%',
          duration: 0.75,
          ease: 'back.out(1.7)',
          delay,
          clearProps: 'all',
          scrollTrigger: { trigger: root.current, start: 'top bottom-=40', once: true },
        })
      })
    },
    { scope: root },
  )

  return (
    <Tag ref={root} className={className}>
      {children}
    </Tag>
  )
}
