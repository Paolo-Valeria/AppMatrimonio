import { Pop } from '../../components/motion/Pop'
import { privacy } from '../../content/prenotazioni'
import { SectionHeading } from '../home/ui/SectionHeading'
import ui from '../home/ui/ui.module.css'
import styles from './rsvp.module.css'

type IconName = (typeof privacy.points)[number]['icon']

/** Thin golden line icons (24×24, stroke only). */
const ICONS: Record<IconName, string> = {
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  lock: 'M6.5 10.5h11v9h-11z M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5 M12 14v2.5',
  shield: 'M12 3l7 3v5.5c0 4.6-3 8-7 9.5-4-1.5-7-4.9-7-9.5V6z M9 12l2.2 2.2L15.5 10',
}

/** "Your data are safe": four short promises, then the full notice on request. */
export function Privacy() {
  return (
    <section id="privacy" className={styles.privacy} aria-labelledby="privacy-title">
      <SectionHeading id="privacy-title" eyebrow={privacy.eyebrow} title={privacy.title} />

      <ul className={styles.points}>
        {privacy.points.map((point, index) => (
          <Pop as="li" key={point.title} className={styles.pointWrap} delay={index * 0.08}>
            <div className={`${ui.card} ${styles.point}`}>
              <span className={styles.pointIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d={ICONS[point.icon]} />
                </svg>
              </span>
              <h3 className={styles.pointTitle}>{point.title}</h3>
              <p>{point.text}</p>
            </div>
          </Pop>
        ))}
      </ul>

      <details className={styles.details}>
        <summary>
          <span>{privacy.detailsSummary}</span>
          <span className={styles.chevron} aria-hidden="true" />
        </summary>
        <dl className={styles.detailsList}>
          {privacy.details.map((item) => (
            <div key={item.title}>
              <dt>{item.title}</dt>
              <dd>{item.text}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
}
