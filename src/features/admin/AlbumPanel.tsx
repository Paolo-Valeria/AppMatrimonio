import { useEffect, useMemo, useRef, useState } from 'react'
import { deleteMedia, setMediaStatus, signedLinks, type MediaItem, type MediaStatus } from './adminApi'
import { LoadError } from './BookingsPanel'
import type { Loaded } from './Dashboard'
import styles from './admin.module.css'

type Section = 'da_approvare' | 'approvata' | 'tutte'

const SECTIONS: { id: Section; label: string; empty: string }[] = [
  { id: 'da_approvare', label: 'Da approvare', empty: 'Nessuna foto in attesa di approvazione.' },
  { id: 'approvata', label: 'Approvate', empty: 'Nessuna foto approvata: il sito non mostra ancora niente.' },
  { id: 'tutte', label: 'Tutte le foto', empty: 'Nessuna foto caricata.' },
]

const STATUS_LABEL: Record<MediaStatus, string> = {
  da_approvare: 'Da approvare',
  approvata: 'Sul sito',
  rifiutata: 'Rifiutata',
}

const dateFormat = new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

interface AlbumPanelProps {
  media: Loaded<MediaItem[]>
  onReload: () => Promise<void>
  onChange: (next: Loaded<MediaItem[]>) => void
}

/**
 * Album moderation.
 * - Da approvare: approve (→ site) or reject (→ only in "Tutte").
 * - Approvate: what guests see; "Togli dal sito" sends it back to "Da approvare".
 * - Tutte: everything; approved can be removed, the others approved or deleted for good.
 */
export function AlbumPanel({ media, onReload, onChange }: AlbumPanelProps) {
  const [section, setSection] = useState<Section>('da_approvare')
  const [links, setLinks] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [preview, setPreview] = useState<MediaItem | null>(null)
  const [toDelete, setToDelete] = useState<MediaItem | null>(null)

  const items = useMemo(() => (media.state === 'ready' ? media.data : []), [media])

  // Signed links for every thumbnail not linked yet (and for originals of photos without one).
  useEffect(() => {
    const missing = items.map(thumbPath).filter((path): path is string => Boolean(path) && !links[path!])
    if (missing.length === 0) return
    let cancelled = false
    signedLinks(missing)
      .then((found) => {
        if (!cancelled) setLinks((current) => ({ ...current, ...found }))
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [items, links])

  if (media.state === 'loading') return <p className={styles.empty}>Caricamento album…</p>
  if (media.state === 'error') return <LoadError onRetry={onReload} />

  const counts = {
    da_approvare: items.filter((item) => item.stato === 'da_approvare').length,
    approvata: items.filter((item) => item.stato === 'approvata').length,
    tutte: items.length,
  }
  const visible = section === 'tutte' ? items : items.filter((item) => item.stato === section)
  const current = SECTIONS.find((entry) => entry.id === section)!

  const replace = (id: string, patch: Partial<MediaItem> | null) =>
    onChange({
      state: 'ready',
      data: patch === null ? items.filter((item) => item.id !== id) : items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    })

  const changeStatus = async (item: MediaItem, stato: MediaStatus, done: string) => {
    setBusy(item.id)
    try {
      await setMediaStatus(item.id, stato)
      replace(item.id, { stato, revisionato_il: new Date().toISOString() })
      setMessage(done)
    } catch {
      setMessage('Operazione non riuscita: riprova.')
    } finally {
      setBusy(null)
    }
  }

  const confirmDelete = async () => {
    const item = toDelete
    if (!item) return
    setToDelete(null)
    setBusy(item.id)
    try {
      await deleteMedia(item)
      replace(item.id, null)
      setMessage('Eliminata definitivamente.')
    } catch {
      setMessage('Eliminazione non riuscita: riprova.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div className={styles.panelHead}>
        <div>
          <h2 className={styles.panelTitle}>Album condiviso</h2>
          <p className={styles.panelNote}>Le foto caricate dagli ospiti appaiono sul sito solo dopo la vostra approvazione.</p>
        </div>
        <div className={styles.panelTools}>
          <button type="button" className={styles.ghost} onClick={() => void onReload()}>
            Aggiorna
          </button>
        </div>
      </div>

      <div className={styles.segments} role="group" aria-label="Filtra le foto">
        {SECTIONS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={styles.segment}
            aria-pressed={section === entry.id}
            onClick={() => setSection(entry.id)}
          >
            {entry.label} <span>{counts[entry.id]}</span>
          </button>
        ))}
      </div>

      <p className={styles.liveMessage} role="status">
        {message}
      </p>

      {visible.length === 0 ? (
        <p className={styles.empty}>{current.empty}</p>
      ) : (
        <ul className={styles.mediaGrid}>
          {visible.map((item) => {
            const thumb = thumbPath(item)
            const url = thumb ? links[thumb] : undefined
            const working = busy === item.id
            return (
              <li key={item.id} className={styles.mediaCard} data-status={item.stato} aria-busy={working}>
                <button
                  type="button"
                  className={styles.mediaThumb}
                  onClick={() => setPreview(item)}
                  aria-label={`Apri ${item.tipo === 'video' ? 'il video' : 'la foto'} caricata il ${dateFormat.format(new Date(item.caricato_il))}`}
                >
                  {url ? <img src={url} alt="" loading="lazy" /> : <span className={styles.thumbPlaceholder} />}
                  {item.tipo === 'video' && (
                    <span className={styles.playIcon} aria-hidden="true">
                      ▶
                    </span>
                  )}
                </button>
                <div className={styles.mediaMeta}>
                  <span className={styles.status} data-status={item.stato}>
                    {STATUS_LABEL[item.stato]}
                  </span>
                  <time dateTime={item.caricato_il}>{dateFormat.format(new Date(item.caricato_il))}</time>
                </div>
                <div className={styles.mediaActions}>
                  {item.stato === 'approvata' ? (
                    <button
                      type="button"
                      className={styles.actionMuted}
                      disabled={working}
                      onClick={() => void changeStatus(item, 'da_approvare', 'Tolta dal sito: ora è tra quelle da approvare.')}
                    >
                      Togli dal sito
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={styles.actionApprove}
                      disabled={working}
                      onClick={() => void changeStatus(item, 'approvata', 'Approvata: ora è visibile sul sito.')}
                    >
                      Approva
                    </button>
                  )}
                  {item.stato === 'da_approvare' && section === 'da_approvare' && (
                    <button
                      type="button"
                      className={styles.actionReject}
                      disabled={working}
                      onClick={() => void changeStatus(item, 'rifiutata', 'Rifiutata: non apparirà sul sito.')}
                    >
                      Rifiuta
                    </button>
                  )}
                  {item.stato !== 'approvata' && section === 'tutte' && (
                    <button type="button" className={styles.actionReject} disabled={working} onClick={() => setToDelete(item)}>
                      Elimina
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {preview && <Preview item={preview} onClose={() => setPreview(null)} />}
      {toDelete && <ConfirmDelete item={toDelete} onCancel={() => setToDelete(null)} onConfirm={() => void confirmDelete()} />}
    </>
  )
}

/** Small image for the grid: the generated preview, or the photo itself. */
function thumbPath(item: MediaItem) {
  return item.anteprima ?? (item.tipo === 'foto' ? item.percorso : null)
}

/** Full-size photo or video in a modal dialog. */
function Preview({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    dialog.current?.showModal()
    let cancelled = false
    signedLinks([item.percorso])
      .then((found) => {
        if (!cancelled) setUrl(found[item.percorso] ?? null)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [item.percorso])

  return (
    <dialog
      ref={dialog}
      className={styles.preview}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}
      aria-label={item.tipo === 'video' ? 'Video' : 'Foto'}
    >
      <div className={styles.previewBody}>
        {!url ? (
          <p className={styles.empty}>Caricamento…</p>
        ) : item.tipo === 'video' ? (
          <video src={url} controls playsInline autoPlay />
        ) : (
          <img src={url} alt="" />
        )}
      </div>
      <button type="button" className={styles.previewClose} onClick={() => dialog.current?.close()}>
        Chiudi
      </button>
    </dialog>
  )
}

function ConfirmDelete({ item, onCancel, onConfirm }: { item: MediaItem; onCancel: () => void; onConfirm: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  return (
    <dialog ref={dialog} className={styles.confirm} onClose={onCancel} aria-labelledby="confirm-title">
      <h3 id="confirm-title">Eliminare definitivamente?</h3>
      <p>
        {item.tipo === 'video' ? 'Il video verrà cancellato' : 'La foto verrà cancellata'} per sempre, dal sito e
        dall’archivio. Non si potrà recuperare.
      </p>
      <div className={styles.confirmActions}>
        <button type="button" className={styles.ghost} onClick={() => dialog.current?.close()}>
          Annulla
        </button>
        <button type="button" className={styles.actionReject} onClick={onConfirm}>
          Elimina per sempre
        </button>
      </div>
    </dialog>
  )
}
