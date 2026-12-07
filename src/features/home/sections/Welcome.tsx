import cliffPhoto from '../../../assets/photos/scogliera.webp'
import { RevealWords } from '../../../components/motion/RevealWords'
import { couple, welcome } from '../../../content/wedding'
import { ParallaxPhoto } from '../ui/ParallaxPhoto'
import { SectionHeading } from '../ui/SectionHeading'
import styles from './sections.module.css'

/** Welcome letter next to the photo on the cliffs. */
export function Welcome() {
  return (
    <section id="benvenuti" className={styles.section} aria-labelledby="benvenuti-title">
      <SectionHeading id="benvenuti-title" eyebrow="Benvenuti" title={`${couple.bride} & ${couple.groom}`} />
      <div className={styles.split}>
        <ParallaxPhoto
          className={styles.splitPhoto}
          src={cliffPhoto}
          alt={`${couple.bride} e ${couple.groom} seduti sulla scogliera, sopra il mare`}
          width={1364}
          height={908}
          focus="30% 50%"
        />
        <div className={styles.letter}>
          {welcome.paragraphs.map((paragraph) => (
            <RevealWords key={paragraph} text={paragraph} className={styles.paragraph} />
          ))}
          <p className={styles.signature}>
            {welcome.signature}
            <br />
            <span className={styles.signatureNames}>
              {couple.bride} &amp; {couple.groom}
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}
