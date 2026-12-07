import type { ReactNode } from 'react'
import { Pop } from '../../../components/motion/Pop'
import styles from './ui.module.css'

interface GlassCardProps {
  children: ReactNode
  className?: string
  delay?: number
}

/**
 * Frosted glass card: the glitter behind it shows through, blurred.
 * A golden light runs around its border and a reflection sweeps across it
 * from time to time. Pops in when it scrolls into view. Works the same on touch.
 */
export function GlassCard({ children, className, delay }: GlassCardProps) {
  return (
    <Pop className={styles.cardWrap} delay={delay}>
      <div className={`${styles.card} ${className ?? ''}`}>
        <span className={styles.shine} aria-hidden="true" />
        {children}
      </div>
    </Pop>
  )
}
