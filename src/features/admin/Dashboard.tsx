import { useCallback, useEffect, useState } from 'react'
import { couple } from '../../content/wedding'
import { pageUrl } from '../../lib/pageUrl'
import { fetchBookings, fetchMedia, type Booking, type MediaItem } from './adminApi'
import { AlbumPanel } from './AlbumPanel'
import { BookingsPanel } from './BookingsPanel'
import styles from './admin.module.css'

type Tab = 'prenotazioni' | 'album'

export type Loaded<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }

/** Admin dashboard: bookings and album moderation, one tab each. */
export function Dashboard({ onSignOut }: { onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>('prenotazioni')
  const [bookings, setBookings] = useState<Loaded<Booking[]>>({ state: 'loading' })
  const [media, setMedia] = useState<Loaded<MediaItem[]>>({ state: 'loading' })

  const loadBookings = useCallback(
    () =>
      fetchBookings().then(
        (data) => setBookings({ state: 'ready', data }),
        () => setBookings({ state: 'error' }),
      ),
    [],
  )

  const loadMedia = useCallback(
    () =>
      fetchMedia().then(
        (data) => setMedia({ state: 'ready', data }),
        () => setMedia({ state: 'error' }),
      ),
    [],
  )

  useEffect(() => {
    void loadBookings()
    void loadMedia()
  }, [loadBookings, loadMedia])

  const pending = media.state === 'ready' ? media.data.filter((item) => item.stato === 'da_approvare').length : 0
  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: 'prenotazioni', label: 'Prenotazioni', badge: bookings.state === 'ready' ? bookings.data.length : undefined },
    { id: 'album', label: 'Album', badge: pending || undefined },
  ]

  return (
    <div className={styles.dashboard}>
      <header className={styles.topbar}>
        <a className={styles.brand} href={pageUrl('')}>
          {couple.initials.first}
          <span>&amp;</span>
          {couple.initials.second}
        </a>
        <p className={styles.topbarTitle}>Area riservata</p>
        <button type="button" className={styles.ghost} onClick={onSignOut}>
          Esci
        </button>
      </header>

      <main className={styles.main}>
        <div className={styles.tabs} role="tablist" aria-label="Sezioni">
          {tabs.map((item) => (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={`panel-${item.id}`}
              className={styles.tab}
              onClick={() => setTab(item.id)}
            >
              {item.label}
              {item.badge !== undefined && (
                <span className={styles.badge} data-alert={item.id === 'album'}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <section id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className={styles.panel}>
          {tab === 'prenotazioni' ? (
            <BookingsPanel bookings={bookings} onReload={loadBookings} />
          ) : (
            <AlbumPanel media={media} onReload={loadMedia} onChange={setMedia} />
          )}
        </section>
      </main>
    </div>
  )
}
