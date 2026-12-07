import { Fragment, useRef, type ElementType, type Ref } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import styles from './Typewriter.module.css'

interface TypewriterProps {
  text: string
  as?: ElementType
  className?: string
  /** Characters per second. */
  speed?: number
  delay?: number
  /** 'scroll': types when it enters the viewport; 'mount': types right away. */
  start?: 'scroll' | 'mount'
  id?: string
  tabIndex?: number
  ref?: Ref<HTMLElement>
}

/**
 * Text typed character by character with a golden caret.
 * Every character is laid out from the start (hidden), so the text never
 * reflows while typing. Screen readers get the plain text.
 */
export function Typewriter({ text, as: Tag = 'span', className, speed = 26, delay = 0, start = 'scroll', id, tabIndex, ref }: TypewriterProps) {
  const root = useRef<HTMLSpanElement>(null)
  const words = text.split(' ').map((word) => Array.from(word))

  useGSAP(
    () => {
      const box = root.current
      if (!box) return
      const chars = Array.from(box.querySelectorAll<HTMLElement>('[data-char]'))
      const caret = box.querySelector<HTMLElement>('[data-caret]')
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(chars, { opacity: 0 })
        let shown = 0
        const moveCaret = (index: number) => {
          const char = chars[index]
          if (!caret || !char) return
          const boxRect = box.getBoundingClientRect()
          const rect = char.getBoundingClientRect()
          gsap.set(caret, { x: rect.right - boxRect.left, y: rect.top - boxRect.top, height: rect.height })
        }
        const state = { progress: 0 }
        const tl = gsap.timeline({ paused: true, delay })
        tl.set(caret, { opacity: 1 })
        tl.to(state, {
          progress: chars.length,
          duration: chars.length / speed,
          ease: 'none',
          onUpdate: () => {
            const target = Math.floor(state.progress)
            while (shown < target) {
              chars[shown].style.opacity = '1'
              shown += 1
            }
            moveCaret(Math.max(0, shown - 1))
          },
        })
        tl.to(caret, { opacity: 0, duration: 0.4, delay: 1.4 })

        if (start === 'mount') {
          tl.play()
        } else {
          gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 88%', once: true, onEnter: () => void tl.play() } })
        }
      })
    },
    { scope: root, dependencies: [text] },
  )

  return (
    <Tag className={className} id={id} tabIndex={tabIndex} ref={ref}>
      <span ref={root} className={styles.box}>
        <span className="visually-hidden">{text}</span>
        <span aria-hidden="true">
          {words.map((chars, wordIndex) => (
            <Fragment key={wordIndex}>
              <span className={styles.word}>
                {chars.map((char, charIndex) => (
                  <span key={charIndex} data-char="">
                    {char}
                  </span>
                ))}
              </span>
              {/* The space stays outside the word: lines can break there. */}
              {wordIndex < words.length - 1 && <span data-char=""> </span>}
            </Fragment>
          ))}
        </span>
        <span data-caret="" className={styles.caret} aria-hidden="true" />
      </span>
    </Tag>
  )
}
