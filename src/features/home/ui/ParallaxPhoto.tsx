import { useRef } from 'react'
import { gsap, useGSAP } from '../../../lib/gsap'
import styles from './ui.module.css'

interface ParallaxPhotoProps {
  src: string
  alt: string
  width: number
  height: number
  className?: string
  /** CSS object-position: keeps the couple in frame when the photo is cropped. */
  focus?: string
  priority?: boolean
}

/**
 * Photo revealed by a curtain wipe (coming into focus as it opens), drifting
 * inside its frame while scrolling (parallax); then a golden reflection sweeps
 * across it every few seconds. Scroll-driven: the same on touch and desktop.
 */
export function ParallaxPhoto({ src, alt, width, height, className, focus = '50% 50%', priority = false }: ParallaxPhotoProps) {
  const frame = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const image = frame.current!.querySelector('img')
        const sweep = frame.current!.querySelector('[data-sweep]')
        gsap
          .timeline({ scrollTrigger: { trigger: frame.current, start: 'top 85%', once: true } })
          .from(frame.current, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.6, ease: 'power4.inOut' })
          .from(image, { filter: 'blur(14px) brightness(1.5)', duration: 1.8, ease: 'power2.out' }, 0.2)
          .fromTo(
            sweep,
            { xPercent: -130 },
            { xPercent: 130, duration: 1.6, ease: 'power2.inOut', repeat: -1, repeatDelay: 6 },
            1.2,
          )
        gsap.fromTo(
          image,
          { yPercent: -8, scale: 1.25 },
          {
            yPercent: 8,
            scale: 1.12,
            ease: 'none',
            scrollTrigger: { trigger: frame.current, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
      })
    },
    { scope: frame },
  )

  return (
    <figure ref={frame} className={`${styles.photo} ${className ?? ''}`}>
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        style={{ objectPosition: focus }}
      />
      <span className={styles.photoSweep} data-sweep="" aria-hidden="true" />
    </figure>
  )
}
