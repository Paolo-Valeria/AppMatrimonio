import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { upload } from '../../content/galleria'
import { isSupabaseConfigured } from '../../lib/supabase'
import { uploadMedia } from './galleryApi'
import { checkFile, MAX_FILES, prepareMedia, type FileProblem } from './prepareMedia'
import styles from './gallery.module.css'

type ItemStatus = 'ready' | 'uploading' | 'done' | 'failed'

interface Item {
  key: string
  file: File
  problem: FileProblem | null
  status: ItemStatus
  /** Local preview of a photo (object URL), revoked when the item goes away. */
  thumb: string | null
}

type Phase = 'select' | 'uploading' | 'finished'

/** Uploads at most this many files at the same time: steady on slow connections. */
const PARALLEL = 3

interface UploadDialogProps {
  open: boolean
  onClose: () => void
}

/**
 * Elegant upload window: choose 1–20 photos or videos, check them, send.
 * Files go to Supabase as "da approvare"; the guest is thanked, nothing
 * appears in the album until the couple approves it.
 */
export function UploadDialog({ open, onClose }: UploadDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<Item[]>([])
  const [phase, setPhase] = useState<Phase>('select')
  const [notice, setNotice] = useState('')
  const [done, setDone] = useState(0)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  // Release local previews when the dialog unmounts.
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])
  useEffect(() => () => itemsRef.current.forEach((item) => item.thumb && URL.revokeObjectURL(item.thumb)), [])

  const reset = () => {
    items.forEach((item) => item.thumb && URL.revokeObjectURL(item.thumb))
    setItems([])
    setPhase('select')
    setNotice('')
    setDone(0)
  }

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(event.target.files ?? [])
    event.target.value = ''
    const room = MAX_FILES - items.length
    const accepted = chosen.slice(0, Math.max(0, room))
    setNotice(chosen.length > room ? upload.tooMany : '')
    setItems((current) => [
      ...current,
      ...accepted.map((file) => {
        const problem = checkFile(file)
        return {
          key: `${file.name}-${file.size}-${file.lastModified}-${crypto.randomUUID()}`,
          file,
          problem,
          status: 'ready' as const,
          thumb: !problem && file.type.startsWith('image/') && !/hei[cf]/.test(file.type) ? URL.createObjectURL(file) : null,
        }
      }),
    ])
  }

  const remove = (key: string) =>
    setItems((current) =>
      current.filter((item) => {
        if (item.key === key && item.thumb) URL.revokeObjectURL(item.thumb)
        return item.key !== key
      }),
    )

  const sendable = items.filter((item) => !item.problem && item.status !== 'done')

  const start = async () => {
    if (!isSupabaseConfigured) {
      setNotice(upload.notConfigured)
      return
    }
    const queue = [...sendable]
    if (queue.length === 0) return
    setPhase('uploading')
    setNotice('')
    setDone(0)
    const setStatus = (key: string, status: ItemStatus) =>
      setItems((current) => current.map((item) => (item.key === key ? { ...item, status } : item)))

    let failed = 0
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        setStatus(next.key, 'uploading')
        try {
          await uploadMedia(await prepareMedia(next.file))
          setStatus(next.key, 'done')
        } catch {
          failed += 1
          setStatus(next.key, 'failed')
        }
        setDone((count) => count + 1)
      }
    }
    await Promise.all(Array.from({ length: PARALLEL }, worker))
    setPhase('finished')
    setNotice(failed > 0 ? upload.partial(failed) : '')
  }

  const total = phase === 'select' ? sendable.length : items.filter((item) => !item.problem).length
  const allDone = phase === 'finished' && items.every((item) => item.problem || item.status === 'done')

  return (
    <dialog
      ref={dialog}
      className={styles.uploadDialog}
      aria-labelledby="upload-title"
      onClose={() => {
        if (allDone) reset()
        onClose()
      }}
      onCancel={(event) => phase === 'uploading' && event.preventDefault()}
    >
      <div className={styles.uploadInner}>
        <button
          type="button"
          className={styles.dialogClose}
          onClick={() => dialog.current?.close()}
          disabled={phase === 'uploading'}
          aria-label={upload.close}
        >
          ×
        </button>

        {allDone ? (
          <div className={styles.uploadDone}>
            <span className={styles.doneSeal} aria-hidden="true">
              ✓
            </span>
            <h2 id="upload-title" className={styles.uploadTitle}>
              {upload.doneTitle}
            </h2>
            <p>{upload.doneText}</p>
            <div className={styles.uploadButtons}>
              <button type="button" className={styles.goldButton} onClick={reset}>
                {upload.again}
              </button>
              <button type="button" className={styles.ghostButton} onClick={() => dialog.current?.close()}>
                {upload.close}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className={styles.uploadEyebrow}>Album condiviso</p>
            <h2 id="upload-title" className={styles.uploadTitle}>
              {upload.title}
            </h2>
            <p className={styles.uploadText}>{upload.text}</p>

            <input
              ref={input}
              type="file"
              accept="image/*,video/*"
              multiple
              hidden
              onChange={addFiles}
            />

            {items.length === 0 ? (
              <button type="button" className={styles.dropzone} onClick={() => input.current?.click()}>
                <span className={styles.dropIcon} aria-hidden="true">
                  +
                </span>
                <span className={styles.dropLabel}>{upload.choose}</span>
                <span className={styles.dropHint}>{upload.limits}</span>
              </button>
            ) : (
              <ul className={styles.picked}>
                {items.map((item) => (
                  <li key={item.key} className={styles.pickedItem} data-status={item.problem ? 'invalid' : item.status}>
                    <span className={styles.pickedThumb} aria-hidden="true">
                      {item.thumb ? <img src={item.thumb} alt="" /> : <span>{item.file.type.startsWith('video/') ? '▶' : '◆'}</span>}
                    </span>
                    <span className={styles.pickedName}>{item.file.name}</span>
                    <span className={styles.pickedState}>
                      {item.problem === 'type'
                        ? upload.badType
                        : item.problem === 'size'
                          ? upload.tooBig
                          : item.status === 'done'
                            ? '✓'
                            : item.status === 'failed'
                              ? upload.failed
                              : item.status === 'uploading'
                                ? '…'
                                : formatSize(item.file.size)}
                    </span>
                    {phase === 'select' && (
                      <button
                        type="button"
                        className={styles.pickedRemove}
                        onClick={() => remove(item.key)}
                        aria-label={`Togli ${item.file.name}`}
                      >
                        ×
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {phase === 'uploading' && (
              <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
                <span style={{ transform: `scaleX(${total ? done / total : 0})` }} />
              </div>
            )}

            <p className={styles.uploadNotice} role="status">
              {phase === 'uploading' ? upload.uploading(Math.min(done + 1, total), total) : notice}
            </p>

            {items.length > 0 && phase !== 'uploading' && (
              <div className={styles.uploadButtons}>
                {items.length < MAX_FILES && phase === 'select' && (
                  <button type="button" className={styles.ghostButton} onClick={() => input.current?.click()}>
                    {upload.chooseMore}
                  </button>
                )}
                <button type="button" className={styles.goldButton} disabled={sendable.length === 0} onClick={() => void start()}>
                  {phase === 'finished' ? 'Riprova' : upload.submit(sendable.length)}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  )
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
