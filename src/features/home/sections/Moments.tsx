import { useState } from 'react'
import embracePhoto from '../../../assets/photos/abbraccio-tramonto.webp'
import { RevealWords } from '../../../components/motion/RevealWords'
import { couple, gallery, gift, guestbook, rsvp } from '../../../content/wedding'
import { pageUrl } from '../../../lib/pageUrl'
import { ParallaxPhoto } from '../ui/ParallaxPhoto'
import { SectionHeading } from '../ui/SectionHeading'
import { GlassCard } from '../ui/GlassCard'
import ui from '../ui/ui.module.css'
import styles from './sections.module.css'

/** Wide photo between the venues and the practical sections. */
export function PhotoBand() {
  return (
    <div className={styles.photoBand}>
      <ParallaxPhoto
        className={styles.photoBandFrame}
        src={embracePhoto}
        alt={`${couple.bride} e ${couple.groom} abbracciati al tramonto, davanti al mare`}
        width={1364}
        height={908}
        focus="62% 45%"
      />
    </div>
  )
}

/** Placeholder action until the backend milestone: visible, but clearly not active yet. */
function ComingSoon({ label }: { label: string }) {
  return (
    <p className={styles.comingSoon}>
      <span className={ui.buttonGhost} aria-disabled="true">
        {label}
      </span>
      <span className={styles.comingSoonNote}>Disponibile a breve</span>
    </p>
  )
}

export function Rsvp() {
  const deadline = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(`${rsvp.deadline}T12:00:00`),
  )
  return (
    <section id="rsvp" className={styles.section} aria-labelledby="rsvp-title">
      <SectionHeading id="rsvp-title" eyebrow="Conferma presenza" title={rsvp.title} />
      <GlassCard className={styles.textCard}>
        <RevealWords text={rsvp.text} className={styles.paragraph} />
        <p className={styles.deadline}>
          Entro il <time dateTime={rsvp.deadline}>{deadline}</time>
        </p>
        <div className={ui.buttons}>
          <a className={ui.button} href={pageUrl('prenotazioni/')}>
            Conferma la presenza
          </a>
        </div>
      </GlassCard>
    </section>
  )
}

export function Album() {
  return (
    <section id="album" className={styles.section} aria-labelledby="album-title">
      <SectionHeading id="album-title" eyebrow="Album condiviso" title={gallery.title} />
      <GlassCard className={styles.textCard}>
        {gallery.paragraphs.map((paragraph) => (
          <RevealWords key={paragraph} text={paragraph} className={styles.paragraph} />
        ))}
        <div className={ui.buttons}>
          <a className={ui.button} href={pageUrl('galleria/')}>
            Apri l’album condiviso
          </a>
        </div>
      </GlassCard>
    </section>
  )
}

export function Gift() {
  const [copied, setCopied] = useState(false)
  const copyIban = async () => {
    try {
      await navigator.clipboard.writeText(gift.iban.replace(/\s/g, ''))
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section id="regalo" className={styles.section} aria-labelledby="regalo-title">
      <SectionHeading id="regalo-title" eyebrow="Regalo" title={gift.title} />
      <GlassCard className={styles.textCard}>
        {gift.paragraphs.map((paragraph) => (
          <RevealWords key={paragraph} text={paragraph} className={styles.paragraph} />
        ))}
        <p className={styles.iban}>
          <span className={styles.ibanLabel}>IBAN</span>
          <span className={styles.ibanValue}>{gift.iban}</span>
        </p>
        <div className={ui.buttons}>
          <button type="button" className={ui.buttonGhost} onClick={copyIban}>
            {copied ? 'Copiato ✓' : 'Copia IBAN'}
          </button>
          <a className={ui.button} href={pageUrl('donazioni/')}>
            Donazioni
          </a>
        </div>
        <p className="visually-hidden" aria-live="polite">
          {copied ? 'IBAN copiato negli appunti' : ''}
        </p>
      </GlassCard>
    </section>
  )
}

export function Guestbook() {
  return (
    <section id="guestbook" className={styles.section} aria-labelledby="guestbook-title">
      <SectionHeading id="guestbook-title" eyebrow="Guestbook" title={guestbook.title} />
      <GlassCard className={styles.textCard}>
        <RevealWords text={guestbook.text} className={styles.paragraph} />
        <ComingSoon label="Lascia un pensiero" />
      </GlassCard>
    </section>
  )
}
