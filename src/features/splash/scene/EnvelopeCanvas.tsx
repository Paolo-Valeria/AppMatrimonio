import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useState } from 'react'
import { createSceneAnimation } from './animation/sceneAnimation'
import { applyIntroStart } from './animation/timelines'
import { Backdrop } from './Backdrop'
import { CameraRig } from './CameraRig'
import { Butterflies } from './effects/Butterflies'
import { GlitterShower } from './effects/GlitterShower'
import { LightEffects } from './effects/LightEffects'
import { GoldenDust, Petals, SparkBurst } from './effects/Particles'
import { Envelope } from './Envelope'
import { OpeningDirector, type SplashTimeline } from './OpeningDirector'

export interface EnvelopeCanvasProps {
  timeline: SplashTimeline
  /** Whether the camera intro will play: the scene then starts from its first frame. */
  playIntro: boolean
  reducedMotion: boolean
  debugProgress: number
  onReady: () => void
  onIntroComplete: () => void
  onReveal: () => void
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

/** Particle budget: lighter on small screens (usually phones with weaker GPUs). */
function particleBudget() {
  const compact = window.matchMedia('(max-width: 768px)').matches
  return compact
    ? { dust: 50, sparks: 70, petals: 22, butterflies: 8, butterflyTrail: 16, glitter: 1800 }
    : { dust: 100, sparks: 140, petals: 36, butterflies: 14, butterflyTrail: 20, glitter: 3200 }
}

/**
 * WebGL stage for the splash. Loaded lazily (own chunk) so Three.js never
 * blocks the first paint, and fully unmounted when the splash ends (GPU freed).
 */
export default function EnvelopeCanvas({
  timeline,
  playIntro,
  reducedMotion,
  debugProgress,
  onReady,
  onIntroComplete,
  onReveal,
}: EnvelopeCanvasProps) {
  const [anim] = useState(() => {
    const initial = createSceneAnimation()
    if (playIntro) applyIntroStart(initial)
    return initial
  })
  const [budget] = useState(particleBudget)

  return (
    <Canvas
      flat
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 35, near: 0.05, far: 200, position: [0, 0, 10] }}
    >
      <color attach="background" args={['#FFF9F0']} />
      <CameraRig anim={anim} />
      <Backdrop animated={!reducedMotion} />
      <Suspense fallback={null}>
        <Envelope anim={anim} />
        <LightEffects anim={anim} animated={!reducedMotion} />
        <GoldenDust anim={anim} count={budget.dust} animated={!reducedMotion} />
        {!reducedMotion && (
          <>
            <SparkBurst anim={anim} count={budget.sparks} />
            <Petals anim={anim} count={budget.petals} />
            <Butterflies anim={anim} count={budget.butterflies} trail={budget.butterflyTrail} />
            <GlitterShower anim={anim} count={budget.glitter} />
          </>
        )}
        <OpeningDirector
          anim={anim}
          timeline={timeline}
          reducedMotion={reducedMotion}
          debugProgress={debugProgress}
          onIntroComplete={onIntroComplete}
          onReveal={onReveal}
        />
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  )
}
