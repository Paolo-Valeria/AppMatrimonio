import { useEffect, useRef } from 'react'
import { pageLinks, sectionLinks } from '../../../content/navigation'
import { couple, weddingDateLabel } from '../../../content/wedding'
import { gsap, useGSAP } from '../../../lib/gsap'
import styles from './SiteMenu.module.css'

interface SiteMenuProps {
  open: boolean
  onClose: () => void
  onNavigate: (id: string) => void
}

/** Id of the page content made inert while the menu is open (focus stays in the menu). */
export const PAGE_CONTENT_ID = 'contenuto'

/**
 * Full-screen menu on a dark, warm background: opens as a circle growing from
 * the menu button, then the entries rise one after the other.
 */
export function SiteMenu({ open, onClose, onNavigate }: SiteMenuProps) {
  const root = useRef<HTMLDivElement>(null)
  const firstLink = useRef<HTMLAnchorElement>(null)

  useGSAP(
    () => {
      const menu = root.current
      if (!menu) return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const items = menu.querySelectorAll('[data-menu-item]')
      gsap.killTweensOf([menu, items])
      if (open) {
        gsap.set(menu, { visibility: 'visible' })
        if (reduced) {
          gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.25 })
          return
        }
        gsap.fromTo(
          menu,
          { clipPath: 'circle(0% at calc(100% - 44px) 32px)' },
          { clipPath: 'circle(150% at calc(100% - 44px) 32px)', duration: 0.9, ease: 'power3.inOut' },
        )
        gsap.fromTo(
          items,
          { opacity: 0, y: 40, rotationX: -40, transformPerspective: 700 },
          { opacity: 1, y: 0, rotationX: 0, transformPerspective: 700, duration: 0.8, ease: 'power3.out', stagger: 0.05, delay: 0.3 },
        )
      } else {
        gsap.to(menu, {
          ...(reduced ? { opacity: 0 } : { clipPath: 'circle(0% at calc(100% - 44px) 32px)' }),
          duration: reduced ? 0.2 : 0.6,
          ease: 'power3.inOut',
          onComplete: () => void gsap.set(menu, { visibility: 'hidden' }),
        })
      }
    },
    { dependencies: [open], scope: root },
  )

  // While open: page behind is inert and does not scroll, Escape closes, focus moves inside.
  useEffect(() => {
    const content = document.getElementById(PAGE_CONTENT_ID)
    if (!open) return
    if (content) content.inert = true
    document.documentElement.style.overflow = 'hidden'
    firstLink.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      if (content) content.inert = false
      document.documentElement.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return (
    <div
      ref={root}
      id="site-menu"
      className={styles.menu}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      aria-hidden={!open}
      inert={!open}
    >
      <nav className={styles.nav} aria-label="Sezioni">
        <ol className={styles.sections}>
          {sectionLinks.map((link, index) => (
            <li key={link.id} data-menu-item="">
              <a
                ref={index === 0 ? firstLink : undefined}
                href={`#${link.id}`}
                className={styles.link}
                onClick={(event) => {
                  event.preventDefault()
                  onNavigate(link.id)
                }}
              >
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                {link.label}
              </a>
            </li>
          ))}
        </ol>

        <ul className={styles.pages}>
          {pageLinks.map((link) => (
            <li key={link.href} data-menu-item="">
              <a
                href={link.href}
                className={styles.pageLink}
                aria-current={window.location.pathname === link.href ? 'page' : undefined}
              >
                {link.label}
                <span aria-hidden="true"> ↗</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <p className={styles.footer} data-menu-item="">
        {couple.bride} &amp; {couple.groom} · {weddingDateLabel}
      </p>
    </div>
  )
}
