import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import type { BufferAttribute, Points, ShaderMaterial } from 'three'
import type { SceneAnimation } from '../animation/sceneAnimation'
import { LAYER_Z, SEAL_CENTER } from '../envelopeLayout'
import { useDisposables } from '../useDisposables'
import { createFleckGeometry, createFleckMaterial, updateFleckUniforms } from './glitter'

/*
 * Glitter released by the opening envelope: a fine puff when the seal breaks,
 * then a slow fountain of tumbling flecks rising out of the envelope around the
 * card and drifting down. Positions are a pure function of (progress, seed),
 * so the effect can be scrubbed in debug mode.
 */

const random = (min: number, max: number) => min + Math.random() * (max - min)

/** Share of the flecks released by the seal breaking; the rest rise with the card. */
const SEAL_SHARE = 0.2

interface Fleck {
  /** Progress (0–1 of anim.glitter) at which the fleck is released, and its lifetime. */
  release: number
  life: number
  origin: [number, number, number]
  velocity: [number, number, number]
  /** Gentle sideways flutter while drifting down. */
  flutter: number
  phase: number
}

function createFlecks(count: number): Fleck[] {
  return Array.from({ length: count }, (_, index) => {
    if (index < count * SEAL_SHARE) {
      const angle = random(0, Math.PI * 2)
      const speed = random(0.25, 1.05)
      return {
        release: random(0, 0.02),
        life: random(0.22, 0.36),
        origin: [SEAL_CENTER.x, SEAL_CENTER.y, LAYER_Z.sealFlash + 0.05],
        velocity: [Math.cos(angle) * speed, Math.sin(angle) * speed, random(0.1, 0.6)],
        flutter: random(0.02, 0.06),
        phase: random(0, Math.PI * 2),
      }
    }
    return {
      release: random(0.14, 0.58),
      life: random(0.3, 0.45),
      origin: [random(-0.75, 0.75), random(-0.9, 0.7), 0.15],
      velocity: [random(-1.1, 1.1), random(0.5, 1.9), random(0.5, 1.8)],
      flutter: random(0.04, 0.1),
      phase: random(0, Math.PI * 2),
    }
  })
}

interface GlitterShowerProps {
  anim: SceneAnimation
  count: number
}

export function GlitterShower({ anim, count }: GlitterShowerProps) {
  const [flecks] = useState(() => createFlecks(count))
  const { geometry, material } = useDisposables(() => ({
    geometry: createFleckGeometry(count, { min: 0.016, max: 0.032 }),
    material: createFleckMaterial(110),
  }))
  const points = useRef<Points>(null)

  useFrame(({ clock, gl }) => {
    if (!points.current) return
    const progress = anim.glitter
    points.current.visible = progress > 0 && progress < 1
    if (!points.current.visible) return
    updateFleckUniforms(points.current.material as ShaderMaterial, clock.elapsedTime, gl)

    const positions = geometry.getAttribute('position') as BufferAttribute
    const alphas = geometry.getAttribute('aAlpha') as BufferAttribute
    flecks.forEach((fleck, index) => {
      const t = (progress - fleck.release) / fleck.life
      if (t <= 0 || t >= 1) {
        alphas.setX(index, 0)
        return
      }
      // Fast release, air drag, then a slow fluttering fall.
      const travel = 1 - (1 - t) ** 2.6
      positions.setXYZ(
        index,
        fleck.origin[0] + fleck.velocity[0] * travel + Math.sin(t * 9 + fleck.phase) * fleck.flutter,
        fleck.origin[1] + fleck.velocity[1] * travel - 0.55 * t * t,
        fleck.origin[2] + fleck.velocity[2] * travel,
      )
      alphas.setX(index, Math.min(1, t / 0.04, (1 - t) / 0.35))
    })
    positions.needsUpdate = true
    alphas.needsUpdate = true
  })

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} visible={false} />
}
