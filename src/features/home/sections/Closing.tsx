import monogramUrl from '../../../assets/splash/monogram.webp'
import { Pop } from '../../../components/motion/Pop'
import { RevealWords } from '../../../components/motion/RevealWords'
import { Typewriter } from '../../../components/motion/Typewriter'
import { closing, couple, weddingDateLabel } from '../../../content/wedding'
import ui from '../ui/ui.module.css'
import styles from './sections.module.css'

interface ClosingProps {
  onReplayOpening: () => void
}

/** Closing words on the dark band, signature, and the way back to the envelope. */
export function Closing({ onReplayOpening }: ClosingProps) {
  return (
    <footer className={styles.closing} aria-label="Chiusura">
      <Pop>
        <img className={styles.closingMonogram} src={monogramUrl} alt="" />
      </Pop>
      {closing.paragraphs.map((paragraph) => (
        <RevealWords key={paragraph} text={paragraph} className={styles.closingText} />
      ))}
      <p className={styles.closingSignature}>
        {closing.signature}
        <br />
        <Typewriter className={styles.closingNames} text={`${couple.bride} & ${couple.groom}`} speed={12} />
      </p>
      <p className={styles.closingDate}>{weddingDateLabel}</p>
      <button type="button" className={ui.buttonGhost} onClick={onReplayOpening}>
        Rivedi l’apertura
      </button>
    </footer>
  )
}
