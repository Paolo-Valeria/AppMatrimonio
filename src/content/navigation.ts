import { pageUrl } from '../lib/pageUrl'

/** Menu labels are interface text (not from the brief): short names of each section. */
export const sectionLinks = [
  { id: 'countdown', label: 'Conto alla rovescia' },
  { id: 'benvenuti', label: 'Benvenuti' },
  { id: 'cerimonia', label: 'Cerimonia' },
  { id: 'ricevimento', label: 'Ricevimento' },
  { id: 'rsvp', label: 'Conferma presenza' },
  { id: 'album', label: 'Album condiviso' },
  { id: 'regalo', label: 'Regalo' },
  { id: 'guestbook', label: 'Guestbook' },
] as const

export type SectionId = (typeof sectionLinks)[number]['id'] | 'inizio'

/** Separate pages of the site. */
export const pageLinks = [
  { href: pageUrl('prenotazioni/'), label: 'Prenotazioni' },
  { href: pageUrl('galleria/'), label: 'Album condiviso' },
  { href: pageUrl('donazioni/'), label: 'Donazioni' },
] as const
