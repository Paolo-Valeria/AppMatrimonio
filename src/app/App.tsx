import { useCallback, useState } from 'react'
import { HomePlaceholder } from '../features/home/HomePlaceholder'
import { SplashScreen } from '../features/splash/SplashScreen'

type Stage = 'splash' | 'site'

/**
 * Main invitation page: the envelope splash, then the site.
 * The splash unmounts completely when it ends, releasing WebGL resources.
 */
export function App() {
  const [stage, setStage] = useState<Stage>('splash')
  const showSite = useCallback(() => setStage('site'), [])
  const replayOpening = useCallback(() => {
    window.scrollTo({ top: 0 })
    setStage('splash')
  }, [])

  return stage === 'splash' ? (
    <SplashScreen onFinish={showSite} />
  ) : (
    <HomePlaceholder onReplayOpening={replayOpening} />
  )
}
