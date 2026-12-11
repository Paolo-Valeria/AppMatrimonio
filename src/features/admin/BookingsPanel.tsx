import { useDeferredValue, useState } from 'react'
import type { Booking } from './adminApi'
import type { Loaded } from './Dashboard'
import styles from './admin.module.css'

const dateFormat = new Intl.DateTimeFormat('it-IT', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

interface BookingsPanelProps {
  bookings: Loaded<Booking[]>
  onReload: () => Promise<void>
}

/** Every confirmation received, newest first, with a quick search. */
export function BookingsPanel({ bookings, onReload }: BookingsPanelProps) {
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query.trim().toLowerCase())

  if (bookings.state === 'loading') return <p className={styles.empty}>Caricamento prenotazioni…</p>
  if (bookings.state === 'error') return <LoadError onRetry={onReload} />

  const rows = deferredQuery
    ? bookings.data.filter((row) =>
        [row.nome, row.cognome, row.email, row.telefono, row.note].some((value) => value?.toLowerCase().includes(deferredQuery)),
      )
    : bookings.data

  return (
    <>
      <div className={styles.panelHead}>
        <div>
          <h2 className={styles.panelTitle}>Prenotazioni</h2>
          <p className={styles.panelNote}>
            {bookings.data.length === 1 ? '1 ospite ha confermato' : `${bookings.data.length} ospiti hanno confermato`}
          </p>
        </div>
        <div className={styles.panelTools}>
          <input
            type="search"
            className={styles.search}
            placeholder="Cerca nome, contatto, note…"
            aria-label="Cerca tra le prenotazioni"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button type="button" className={styles.ghost} onClick={() => void onReload()}>
            Aggiorna
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className={styles.empty}>{deferredQuery ? 'Nessuna prenotazione trovata.' : 'Ancora nessuna prenotazione.'}</p>
      ) : (
        <ol className={styles.bookings}>
          {rows.map((row) => (
            <li key={row.id} className={styles.booking}>
              <div className={styles.bookingName}>
                <strong>
                  {row.nome} {row.cognome}
                </strong>
                <time dateTime={row.creata_il}>{dateFormat.format(new Date(row.creata_il))}</time>
              </div>
              <div className={styles.bookingContacts}>
                {row.telefono && <a href={`tel:${row.telefono}`}>{row.telefono}</a>}
                {row.email && <a href={`mailto:${row.email}`}>{row.email}</a>}
              </div>
              {row.note && <p className={styles.bookingNote}>{row.note}</p>}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

export function LoadError({ onRetry }: { onRetry: () => Promise<void> }) {
  return (
    <div className={styles.empty} role="alert">
      <p>Non è stato possibile caricare i dati.</p>
      <button type="button" className={styles.ghost} onClick={() => void onRetry()}>
        Riprova
      </button>
    </div>
  )
}
