import { useRef, type ElementType, type ReactNode } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'

interface PopProps {
  children: ReactNode
  as?: ElementType
  className?: string
  delay?: number
}

/** Block that pops into place in 3D (tilted, scaled down) when it scrolls into view. */
export function Pop({ children, as: Tag = 'div', className, delay = 0 }: PopProps) {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(root.current, {
          opacity: 0,
          y: 60,
          scale: 0.86,
          rotationX: 16,
          transformPerspective: 1000,
          transformOrigin: '50% 100%',
          duration: 1.2,
          ease: 'back.out(1.4)',
          delay,
          scrollTrigger: { trigger: root.current, start: 'top 90%', once: true },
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
