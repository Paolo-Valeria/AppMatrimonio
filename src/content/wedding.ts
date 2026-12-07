/**
 * Wedding content — single source of truth for texts, dates and places.
 * Texts are reproduced verbatim from the couple's brief.
 *
 * Dynamic data (IBAN, RSVP, guestbook) will move to Supabase in a later
 * milestone; until then it lives here so the UI can be built against it.
 */

export interface Venue {
  title: string
  description: string
  name: string
  address: string
  postalCode: string
  city: string
  /** Start time in ISO-8601 with explicit Europe/Rome offset (CEST = +02:00). */
  startsAt: string
}

export const couple = {
  bride: 'Valeria',
  groom: 'Paolo',
  initials: { first: 'V', second: 'P' },
} as const

/** Ceremony start: 31 May 2027, 11:00 Europe/Rome (CEST, UTC+2). */
export const weddingDate = '2027-05-31T11:00:00+02:00'
export const weddingDateLabel = '31.05.2027'

export const invitationQuote =
  '«Tra le infinite strade della vita, Dio ha fatto incontrare i nostri cuori. Da allora, il mio posto preferito nel mondo è accanto a te.»'

export const welcome = {
  paragraphs: [
    'Ci sono incontri che sembrano scritti ancor prima di accadere, sguardi che diventano casa e amori che custodiscono la promessa di un’eternità.',
    'Il nostro amore ci ha condotti fino a qui, al giorno in cui, davanti a Dio, prometteremo di sceglierci e amarci per tutta la vita.',
    'Desideriamo condividere con voi la magia di questo momento, perché nessuna favola sarebbe davvero completa senza le persone che portiamo nel cuore.',
    'Vi aspettiamo per scrivere insieme a noi la pagina più bella della nostra storia.',
  ],
  signature: 'Con amore,',
} as const

export const ceremony: Venue = {
  title: 'Il nostro sì, davanti a Dio',
  description:
    'Nel luogo in cui il nostro amore riceverà la benedizione di Dio, pronunceremo la promessa più importante della nostra vita.',
  name: 'Basilica Cattedrale Maria Santissima della Madia',
  address: 'Largo Cattedrale, 1',
  postalCode: '70043',
  city: 'Monopoli',
  startsAt: '2027-05-31T11:00:00+02:00',
}

export const reception: Venue = {
  title: 'La nostra favola continua…',
  description:
    'Dopo aver pronunciato il nostro sì, saremo felici di condividere con voi una giornata ricca di sorrisi, emozioni, brindisi e momenti indimenticabili.',
  name: 'San Tommaso Ricevimenti & Hotel',
  address: 'Via Conversano',
  postalCode: '70044',
  city: 'Polignano a Mare',
  startsAt: '2027-05-31T13:30:00+02:00',
}

export const countdown = {
  title: 'Manca poco al nostro per sempre',
} as const

export const rsvp = {
  title: 'Festeggerete con noi?',
  text: 'La vostra presenza sarà uno dei doni più belli che potremo ricevere. Vi chiediamo gentilmente di confermare la vostra partecipazione entro il 30 aprile 2027.',
  deadline: '2027-04-30',
} as const

export const gift = {
  title: 'Il nostro prossimo sogno',
  paragraphs: [
    'Il regalo più bello sarà avervi accanto nel giorno del nostro matrimonio.',
    'Se desiderate regalarci qualcosa in più, potrete contribuire alla realizzazione di un nuovo sogno: il nostro viaggio di nozze in Giappone, il primo di tanti meravigliosi capitoli della nostra vita insieme.',
  ],
  /** Temporary: will be loaded from Supabase. */
  iban: 'IT86 T036 6901 6000 6701 2849 491',
} as const

export const guestbook = {
  title: 'Parole da custodire per sempre',
  text: 'Lasciateci un pensiero, un augurio o una dedica. Le vostre parole saranno piccoli tesori da custodire nel tempo e rileggere ogni volta che vorremo rivivere la magia di questo giorno.',
} as const

export const gallery = {
  title: 'La nostra favola attraverso i vostri occhi',
  paragraphs: [
    'Ci saranno istanti che vivremo, emozioni che custodiremo e piccoli momenti che forse ci sfuggiranno.',
    'Aiutateci a raccogliere ogni frammento di felicità, ogni sorriso rubato, ogni abbraccio e ogni attimo di magia.',
    'Condividete con noi le vostre fotografie e i vostri video, affinché questo giorno possa vivere per sempre anche attraverso i vostri occhi.',
  ],
} as const

export const closing = {
  paragraphs: [
    'Le favole più belle non finiscono con un «vissero felici e contenti», ma iniziano con la promessa di scegliersi ogni giorno, per tutta la vita.',
    'Vi aspettiamo per vivere insieme la nostra favola.',
  ],
  signature: 'Con amore,',
} as const
