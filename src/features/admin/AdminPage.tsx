import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import monogramUrl from '../../assets/splash/monogram.webp'
import { couple, weddingDateLabel } from '../../content/wedding'
import { gsap, useGSAP } from '../../lib/gsap'
import { pageUrl } from '../../lib/pageUrl'
import { getAdminSupabase, isSupabaseConfigured } from '../../lib/supabase'
import { checkIsAdmin, signIn, signOut } from './adminApi'
import { Dashboard } from './Dashboard'
import styles from './admin.module.css'

type View = 'loading' | 'signed-out' | 'not-admin' | 'admin'

/**
 * /AppAdmin/: reserved area. Shows the login until a Supabase Auth user who
 * is listed in public.admins signs in; anyone else is signed out again.
 */
export function AdminPage() {
  const [view, setView] = useState<View>(isSupabaseConfigured ? 'loading' : 'signed-out')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const supabase = getAdminSupabase()
    let cancelled = false
    const evaluate = async (hasSession: boolean) => {
      if (!hasSession) {
        if (!cancelled) setView('signed-out')
        return
      }
      const admin = await checkIsAdmin()
      if (cancelled) return
      if (admin) {
        setView('admin')
      } else {
        await signOut()
        setView('not-admin')
      }
    }
    void supabase.auth.getSession().then(({ data }) => evaluate(Boolean(data.session)))
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Re-check on sign-in/out only (token refreshes keep the same user).
      // Deferred: Supabase calls made inside this callback can deadlock the auth client.
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(() => void evaluate(Boolean(session)), 0)
    })
    return () => {
      cancelled = true
      data.subscription.unsubscribe()
    }
  }, [])

  if (view === 'admin') return <Dashboard onSignOut={() => void signOut()} />

  return (
    <main className={styles.gate}>
      {view === 'loading' ? (
        <p className={styles.loading} role="status">
          Caricamento…
        </p>
      ) : (
        <Login key={view} notAdmin={view === 'not-admin'} />
      )}
    </main>
  )
}

function Login({ notAdmin }: { notAdmin: boolean }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(notAdmin ? 'Questo account non è un amministratore.' : '')
  const root = useRef<HTMLDivElement>(null)
  const ids = useId()

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-gate="card"]', { autoAlpha: 0, y: 40, scale: 0.94, duration: 0.9, ease: 'back.out(1.5)' })
          .from('[data-gate="item"]', { autoAlpha: 0, y: 16, duration: 0.6, stagger: 0.08 }, 0.3)
      })
    },
    { scope: root },
  )

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    if (!isSupabaseConfigured) {
      setError('Area riservata non configurata.')
      return
    }
    if (!username.trim() || !password) {
      setError('Inserisci utente e password.')
      return
    }
    setSending(true)
    setError('')
    const result = await signIn(username, password)
    setSending(false)
    if (!result.ok) {
      setError(
        result.reason === 'credentials'
          ? 'Utente o password non corretti.'
          : 'Accesso non riuscito: controlla la connessione e riprova.',
      )
      setPassword('')
    }
  }

  return (
    <div ref={root} className={styles.gateInner}>
      <div className={styles.gateCard} data-gate="card">
        <img className={styles.gateMonogram} src={monogramUrl} alt="" data-gate="item" />
        <p className={styles.eyebrow} data-gate="item">
          Area riservata
        </p>
        <h1 className={styles.gateTitle} data-gate="item">
          Questa è la sezione dedicata agli amministratori
        </h1>
        <p className={styles.gateText} data-gate="item">
          Da qui gli sposi gestiscono le prenotazioni e l’album condiviso. Se non sei un amministratore, torna
          alla home.
        </p>

        <form className={styles.loginForm} onSubmit={onSubmit} noValidate data-gate="item">
          <div className={styles.loginField}>
            <label htmlFor={`${ids}-user`}>Utente</label>
            <input
              id={`${ids}-user`}
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>
          <div className={styles.loginField}>
            <label htmlFor={`${ids}-password`}>Password</label>
            <div className={styles.passwordBox}>
              <input
                id={`${ids}-password`}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className={styles.reveal}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? 'Nascondi' : 'Mostra'}
              </button>
            </div>
          </div>

          <p className={styles.loginError} role="alert">
            {error}
          </p>

          <button type="submit" className={styles.primary} disabled={sending}>
            {sending ? 'Accesso in corso…' : 'Accedi'}
          </button>
        </form>

        <a className={styles.homeLink} href={pageUrl('')} data-gate="item">
          ← Torna alla home
        </a>
      </div>
      <p className={styles.gateFooter}>
        {couple.bride} &amp; {couple.groom} · {weddingDateLabel}
      </p>
    </div>
  )
}
