import { useEffect, useRef } from 'react'
import type { SceneAnimation } from './animation/sceneAnimation'
import {
  REVEAL_LABEL,
  buildIntroTimeline,
  buildOpeningTimeline,
  buildReducedOpeningTimeline,
} from './animation/timelines'

export type SplashTimeline = 'intro' | 'opening' | 'debug' | null

interface OpeningDirectorProps {
  anim: SceneAnimation
  timeline: SplashTimeline
  reducedMotion: boolean
  /** Debug only: scrubs the opening timeline (0–1). */
  debugProgress: number
  onIntroComplete: () => void
  onReveal: () => void
}

/**
 * Plays the GSAP timeline matching the current splash step. Each timeline is
 * killed when the step changes or the scene unmounts (no leaked tweens).
 */
export function OpeningDirector({
  anim,
  timeline,
  reducedMotion,
  debugProgress,
  onIntroComplete,
  onReveal,
}: OpeningDirectorProps) {
  const debugTimeline = useRef<gsap.core.Timeline | null>(null)

  useEffect(() => {
    let tl: gsap.core.Timeline | null = null
    if (timeline === 'intro') {
      tl = buildIntroTimeline(anim).eventCallback('onComplete', onIntroComplete)
    } else if (timeline === 'opening') {
      tl = reducedMotion ? buildReducedOpeningTimeline(anim) : buildOpeningTimeline(anim)
      tl.call(onReveal, undefined, REVEAL_LABEL)
    } else if (timeline === 'debug') {
      tl = buildOpeningTimeline(anim).pause()
      debugTimeline.current = tl
    }
    return () => {
      tl?.kill()
      debugTimeline.current = null
    }
  }, [anim, timeline, reducedMotion, onIntroComplete, onReveal])

  useEffect(() => {
    debugTimeline.current?.progress(debugProgress)
  }, [debugProgress, timeline])

  return null
}
