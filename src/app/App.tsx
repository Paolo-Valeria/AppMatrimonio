import { useCallback, useState } from 'react'
import { sectionLinks } from '../content/navigation'
import { HomePage } from '../features/home/HomePage'
import { SplashScreen } from '../features/splash/SplashScreen'

type Stage = 'splash' | 'site'

/**
 * Links from the other pages (menu, "Torna all'invito") point to a section of
 * the home, e.g. /#rsvp: those guests have already opened the envelope.
 */
function linksToSection() {
  const id = window.location.hash.slice(1)
  return id === 'inizio' || sectionLinks.some((link) => link.id === id)
}

/**
 * Main invitation page: the envelope splash, then the site.
 * The splash unmounts completely when it ends, releasing WebGL resources.
 */
export function App() {
  const [stage, setStage] = useState<Stage>(() => (linksToSection() ? 'site' : 'splash'))
  const showSite = useCallback(() => setStage('site'), [])
  const replayOpening = useCallback(() => {
    window.scrollTo({ top: 0 })
    setStage('splash')
  }, [])

  return stage === 'splash' ? (
    <SplashScreen onFinish={showSite} />
  ) : (
    <HomePage onReplayOpening={replayOpening} />
  )
}
