import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh, MeshBasicMaterial } from 'three'
import type { SceneAnimation } from '../animation/sceneAnimation'
import { ENVELOPE, LAYER_Z, SEAL_CENTER } from '../envelopeLayout'
import { useDisposables } from '../useDisposables'
import { createGlowTexture, createSheenTexture, createSparkTexture } from './effectTextures'

/** Seconds between two sweeps of the satin sheen, and the share of it spent sweeping. */
const SHEEN_PERIOD = 5
const SHEEN_SWEEP = 0.38

interface LightEffectsProps {
  anim: SceneAnimation
  /** false with prefers-reduced-motion: no idle sheen or pulsing glint. */
  animated: boolean
}

/**
 * Light on the envelope: satin sheen and seal glint while waiting (inviting a
 * tap), the flash of the breaking seal, and the warm glow rising from inside.
 */
export function LightEffects({ anim, animated }: LightEffectsProps) {
  const textures = useDisposables(() => ({
    glow: createGlowTexture(),
    spark: createSparkTexture(),
    sheen: createSheenTexture(),
  }))
  const glow = useRef<Mesh>(null)
  const flash = useRef<Mesh>(null)
  const sheen = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    if (!glow.current || !flash.current || !sheen.current) return
    const time = clock.elapsedTime
    // Idle effects only while the envelope is closed; they vanish as the top flap lifts.
    const closed = animated ? Math.max(0, 1 - anim.flaps.top * 4) : 0

    const shimmer = 1 + Math.sin(time * 2.1) * 0.04
    ;(glow.current.material as MeshBasicMaterial).opacity = anim.glow * 0.85
    glow.current.scale.setScalar((0.55 + anim.glow * 0.75) * shimmer)

    const glint = Math.pow(0.5 + 0.5 * Math.sin(time * 2.4), 6) * 0.45 * closed
    const flashStrength = Math.max(anim.sealFlash, glint)
    ;(flash.current.material as MeshBasicMaterial).opacity = flashStrength
    flash.current.scale.setScalar(0.4 + flashStrength * 1.4)
    flash.current.rotation.z = time * 0.3

    const cycle = (time % SHEEN_PERIOD) / SHEEN_PERIOD
    const sweeping = cycle < SHEEN_SWEEP
    const sheenMaterial = sheen.current.material as MeshBasicMaterial
    sheenMaterial.map?.offset.set(sweeping ? -0.75 + (cycle / SHEEN_SWEEP) * 1.5 : -0.75, 0)
    sheenMaterial.opacity = sweeping ? closed : 0
  })

  return (
    <>
      <mesh ref={glow} position={[0, 0.1, LAYER_Z.cardShadow + 0.001]} renderOrder={1}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial map={textures.glow} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={sheen} position-z={LAYER_Z.sheen} renderOrder={2}>
        <planeGeometry args={[ENVELOPE.width, ENVELOPE.height]} />
        <meshBasicMaterial map={textures.sheen} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={flash} position={[SEAL_CENTER.x, SEAL_CENTER.y, LAYER_Z.sealFlash]} renderOrder={3}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={textures.spark} transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  )
}
