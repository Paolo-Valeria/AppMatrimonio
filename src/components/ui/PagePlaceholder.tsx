import { pageUrl } from '../../lib/pageUrl'
import styles from './PagePlaceholder.module.css'

interface PagePlaceholderProps {
  title: string
  note: string
}

/** Temporary stand-in for pages scheduled in later milestones. */
export function PagePlaceholder({ title, note }: PagePlaceholderProps) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <p>{note}</p>
      <a className={styles.back} href={pageUrl('')}>
        Torna all’invito
      </a>
    </main>
  )
}
