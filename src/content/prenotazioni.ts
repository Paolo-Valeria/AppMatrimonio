/**
 * Texts of the "Prenotazioni" page (RSVP form and privacy notice).
 * The page title and invitation text come from `rsvp` in wedding.ts (the brief);
 * the texts below were written for the site at the couple's request (to be reviewed by them).
 *
 * TO CONFIRM with the couple before going live:
 *   - `privacy.retention`: how long the data are kept after the wedding;
 *   - the server region (the text says "in Europa": the Supabase project
 *     must be created in an EU region, e.g. Frankfurt).
 */

export const form = {
  eyebrow: 'Prenotazione',
  title: 'Conferma la tua presenza',
  intro: 'Compila un modulo per ogni ospite. Ti chiediamo solo pochi dati, per organizzare al meglio la giornata.',
  labels: {
    nome: 'Nome',
    cognome: 'Cognome',
    telefono: 'Telefono',
    email: 'Email',
    note: 'Allergie, intolleranze e note',
    consenso:
      'Ho letto l’informativa privacy e acconsento al trattamento dei miei dati, comprese eventuali informazioni su allergie e intolleranze, solo per l’organizzazione del matrimonio.',
  },
  contactHint: 'Inserisci almeno un recapito, telefono o email: lo useremo solo per contattarti se servisse.',
  notePlaceholder: 'Per esempio: intolleranza al lattosio, menu vegetariano, altre esigenze…',
  submit: 'Invia la conferma',
  sending: 'Invio in corso…',
  required: 'obbligatorio',
} as const

export const formErrors = {
  nome: 'Scrivi il tuo nome.',
  cognome: 'Scrivi il tuo cognome.',
  contatto: 'Inserisci almeno un recapito: telefono o email.',
  telefono: 'Il numero non sembra corretto: usa solo cifre, con il prefisso se sei all’estero (es. +39 333 123 4567).',
  email: 'L’indirizzo email non sembra corretto (es. nome@esempio.it).',
  note: 'Le note possono essere al massimo di 1000 caratteri.',
  consenso: 'Per inviare la conferma serve il consenso al trattamento dei dati.',
  summary: 'Controlla i campi evidenziati:',
  network: 'Non siamo riusciti a inviare la conferma. Controlla la connessione e riprova: i dati che hai inserito sono ancora qui.',
  server: 'Qualcosa non ha funzionato e la conferma non è stata salvata. Riprova tra qualche istante.',
  notConfigured: 'Le prenotazioni non sono ancora attive. Riprova più tardi.',
} as const

export const success = {
  /** "{nome}" is replaced with the guest's first name. */
  title: 'Grazie, {nome}!',
  text: 'La tua conferma è arrivata. Non vediamo l’ora di festeggiare insieme a te.',
  another: 'Conferma un’altra persona',
  back: 'Torna all’invito',
} as const

export const privacy = {
  eyebrow: 'Privacy',
  title: 'I tuoi dati sono al sicuro',
  points: [
    {
      icon: 'heart',
      title: 'Solo per il matrimonio',
      text: 'Usiamo i tuoi dati esclusivamente per organizzare la giornata: lista degli ospiti, tavoli e menu.',
    },
    {
      icon: 'eye',
      title: 'Li vediamo solo noi',
      text: 'Il modulo può soltanto inviare: dal sito nessuno può leggere le conferme. Vi accediamo solo noi due.',
    },
    {
      icon: 'lock',
      title: 'Protetti e cifrati',
      text: 'Viaggiano su connessione cifrata e sono conservati in un database protetto, su server in Europa.',
    },
    {
      icon: 'shield',
      title: 'Nessun altro uso',
      text: 'Non li cediamo a nessuno, non li usiamo per pubblicità e il sito non usa cookie di tracciamento.',
    },
  ],
  detailsSummary: 'Leggi l’informativa completa',
  details: [
    {
      title: 'Chi tratta i dati',
      text: 'Valeria e Paolo, gli sposi, per l’organizzazione del proprio matrimonio.',
    },
    {
      title: 'Quali dati',
      text: 'Nome, cognome, numero di telefono e/o indirizzo email e, solo se decidi di scriverle, allergie, intolleranze e altre note.',
    },
    {
      title: 'Perché',
      text: 'Per sapere chi parteciperà, organizzare il ricevimento e contattarti per comunicazioni sul matrimonio. Il trattamento si basa sul tuo consenso.',
    },
    {
      title: 'Allergie e intolleranze',
      text: 'Sono informazioni sulla salute: le trattiamo solo con il tuo consenso esplicito e le comunichiamo al catering soltanto per preparare il tuo menu.',
    },
    {
      title: 'Dove sono conservati',
      text: 'In un database Supabase protetto, su server nell’Unione Europea, accessibile solo a noi con credenziali personali.',
    },
    {
      title: 'Per quanto tempo',
      text: 'Cancelleremo tutti i dati entro tre mesi dal matrimonio.',
    },
    {
      title: 'I tuoi diritti',
      text: 'Puoi chiederci in qualsiasi momento di vedere, correggere o cancellare i tuoi dati, o revocare il consenso, scrivendo direttamente a noi sposi. Puoi anche rivolgerti al Garante per la protezione dei dati personali.',
    },
  ],
} as const
