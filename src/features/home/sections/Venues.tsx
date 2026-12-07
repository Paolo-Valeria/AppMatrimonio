import { RevealWords } from '../../../components/motion/RevealWords'
import { ceremony, reception, type Venue } from '../../../content/wedding'
import { downloadCalendarEvent, mapsUrl } from '../../../lib/venueLinks'
import { SectionHeading } from '../ui/SectionHeading'
import { GlassCard } from '../ui/GlassCard'
import ui from '../ui/ui.module.css'
import styles from './sections.module.css'

const timeFormat = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' })

interface VenueSectionProps {
  id: 'cerimonia' | 'ricevimento'
  eyebrow: string
  venue: Venue
}

function VenueSection({ id, eyebrow, venue }: VenueSectionProps) {
  const time = timeFormat.format(new Date(venue.startsAt))
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <SectionHeading id={`${id}-title`} eyebrow={eyebrow} title={venue.title} />
      <GlassCard className={styles.venueCard}>
        <p className={styles.venueTime}>
          <span className={styles.venueTimeLabel}>Ore</span> <time dateTime={venue.startsAt}>{time}</time>
        </p>
        <RevealWords text={venue.description} className={styles.paragraph} />
        <address className={styles.venueAddress}>
          <strong>{venue.name}</strong>
          <span>{venue.address}</span>
          <span>
            {venue.postalCode} {venue.city}
          </span>
        </address>
        <div className={ui.buttons}>
          <a className={ui.button} href={mapsUrl(venue)} target="_blank" rel="noopener noreferrer">
            Apri in Maps
          </a>
          <button type="button" className={ui.buttonGhost} onClick={() => downloadCalendarEvent(venue, id)}>
            Aggiungi al calendario
          </button>
        </div>
      </GlassCard>
    </section>
  )
}

export function Ceremony() {
  return <VenueSection id="cerimonia" eyebrow="Cerimonia" venue={ceremony} />
}

export function Reception() {
  return <VenueSection id="ricevimento" eyebrow="Ricevimento" venue={reception} />
}
