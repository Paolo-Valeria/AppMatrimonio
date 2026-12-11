/**
 * Texts of the shared album page. Title and paragraphs come from `gallery`
 * in wedding.ts (the brief); the texts below were written for the site
 * at the couple's request (to be reviewed by them).
 */

export const albumGrid = {
  eyebrow: 'I vostri scatti',
  title: 'Ogni sguardo, un ricordo',
  empty: 'L’album aspetta i vostri ricordi: siate i primi a condividerne uno.',
  error: 'Non riusciamo a caricare l’album in questo momento. Riprova tra poco.',
} as const

export const upload = {
  fab: 'Carica foto o video',
  title: 'Condividi i tuoi ricordi',
  text: 'Scegli da 1 a 20 foto o video alla volta. Compariranno nell’album appena gli sposi li avranno visti e approvati.',
  choose: 'Scegli foto e video',
  chooseMore: 'Aggiungi altri',
  limits: 'Fino a 20 file per volta · video fino a 50 MB ciascuno',
  submit: (count: number) => (count === 1 ? 'Carica 1 ricordo' : `Carica ${count} ricordi`),
  uploading: (done: number, total: number) => `Caricamento ${done} di ${total}…`,
  tooMany: 'Puoi caricare al massimo 20 file per volta: i file in più non sono stati aggiunti.',
  badType: 'Formato non supportato',
  tooBig: 'Più di 50 MB',
  failed: 'Non caricato',
  doneTitle: 'Grazie di cuore!',
  doneText: 'I tuoi ricordi sono arrivati agli sposi: li vedrai nell’album appena saranno approvati.',
  partial: (failed: number) =>
    failed === 1
      ? '1 file non è stato caricato: controlla la connessione e riprova.'
      : `${failed} file non sono stati caricati: controlla la connessione e riprova.`,
  again: 'Carica altri ricordi',
  close: 'Chiudi',
  notConfigured: 'Il caricamento non è ancora attivo. Riprova più tardi.',
} as const
