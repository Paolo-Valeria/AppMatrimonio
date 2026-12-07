import { couple, type Venue } from '../content/wedding'

/** Google Maps search for the venue (opens the app on phones). */
export function mapsUrl(venue: Venue) {
  const query = `${venue.name}, ${venue.address}, ${venue.postalCode} ${venue.city}`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const icsText = (text: string) => text.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1')

/**
 * Downloads an .ics event (Apple/Google/Outlook calendars) for the venue.
 * The brief gives no end time, so the event has a start only.
 */
export function downloadCalendarEvent(venue: Venue, slug: string) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Valeria e Paolo//Invito//IT',
    'BEGIN:VEVENT',
    `UID:${slug}-${icsDate(venue.startsAt)}@valeria-paolo`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(venue.startsAt)}`,
    `SUMMARY:${icsText(`${venue.title} — ${couple.bride} & ${couple.groom}`)}`,
    `LOCATION:${icsText(`${venue.name}, ${venue.address}, ${venue.postalCode} ${venue.city}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${slug}.ics`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
