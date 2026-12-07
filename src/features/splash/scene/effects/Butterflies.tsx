import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import {
  DoubleSide,
  PlaneGeometry,
  type BufferAttribute,
  type Group,
  type MeshBasicMaterial,
  type Points,
  type ShaderMaterial,
  type Texture,
} from 'three'
import type { SceneAnimation } from '../animation/sceneAnimation'
import { useDisposables } from '../useDisposables'
import { createWingTexture } from './effectTextures'
import { createFleckGeometry, createFleckMaterial, updateFleckUniforms } from './glitter'

const WING_SPAN = 0.24
const random = (min: number, max: number) => min + Math.random() * (max - min)
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** Lifetime gap between consecutive points of a butterfly's glitter trail. */
const TRAIL_STEP = 0.011

interface ButterflySeed {
  id: number
  /** Flight heading: negative = left, positive = right. */
  heading: number
  reach: number
  climb: number
  depth: number
  delay: number
  scale: number
  flapSpeed: number
  phase: number
}

/** Local lifetime (0–1) of one butterfly, given the effect's progress. */
const lifetime = (seed: ButterflySeed, progress: number) => clamp01((progress - seed.delay) / (1 - seed.delay))

/** Pure flight path: the body and its glitter trail sample the same curve. */
function pathPoint(seed: ButterflySeed, t: number) {
  const wander = Math.sin(t * 9 + seed.phase)
  return {
    x: Math.sin(seed.heading) * seed.reach * t + wander * 0.12,
    y: 0.1 + seed.climb * t + Math.sin(t * 14 + seed.phase) * 0.05,
    z: 0.5 + seed.depth * t,
    wander,
  }
}

function createSeeds(count: number): ButterflySeed[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    // Headings spread evenly across a fan, jittered, so they never fly as a block.
    heading: (count > 1 ? index / (count - 1) - 0.5 : 0) * 2.6 + random(-0.15, 0.15),
    reach: random(1.6, 2.8),
    climb: random(1.4, 2.8),
    depth: random(1, 2.1),
    // Interleaved release: neighbours in the fan do not leave together.
    delay: (((index * 7) % count) / count) * 0.42 + random(0, 0.05),
    scale: random(0.75, 1.25),
    flapSpeed: random(11, 15),
    phase: random(0, Math.PI * 2),
  }))
}

interface ButterflyProps {
  anim: SceneAnimation
  seed: ButterflySeed
  wing: PlaneGeometry
  texture: Texture
}

/** One butterfly: two mirrored wings hinged on the body, flapping while following its path. */
function Butterfly({ anim, seed, wing, texture }: ButterflyProps) {
  const body = useRef<Group>(null)
  const leftWing = useRef<Group>(null)
  const rightWing = useRef<Group>(null)
  const leftMaterial = useRef<MeshBasicMaterial>(null)
  const rightMaterial = useRef<MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    if (!body.current || !leftWing.current || !rightWing.current || !leftMaterial.current || !rightMaterial.current) {
      return
    }
    const t = lifetime(seed, anim.butterflies)
    body.current.visible = t > 0 && t < 1
    if (!body.current.visible) return

    const point = pathPoint(seed, t)
    body.current.position.set(point.x, point.y, point.z)
    body.current.rotation.set(-0.5, 0, -seed.heading * 0.5 + point.wander * 0.25)

    // Wings beat toward the viewer: mirrored rotations around the body axis.
    const beat = 0.2 + 1.1 * Math.abs(Math.sin(clock.elapsedTime * seed.flapSpeed + seed.phase))
    leftWing.current.rotation.y = beat
    rightWing.current.rotation.y = -beat

    const opacity = Math.min(1, t / 0.1, (1 - t) / 0.25)
    leftMaterial.current.opacity = opacity
    rightMaterial.current.opacity = opacity
  })

  return (
    <group ref={body} scale={WING_SPAN * seed.scale} visible={false}>
      <group ref={rightWing}>
        <mesh geometry={wing}>
          <meshBasicMaterial ref={rightMaterial} map={texture} transparent side={DoubleSide} depthWrite={false} />
        </mesh>
      </group>
      <group ref={leftWing} scale-x={-1}>
        <mesh geometry={wing}>
          <meshBasicMaterial ref={leftMaterial} map={texture} transparent side={DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}

interface TrailProps {
  anim: SceneAnimation
  seeds: ButterflySeed[]
  length: number
}

/** Glitter dust left behind each butterfly: one draw call for all trails. */
function ButterflyTrails({ anim, seeds, length }: TrailProps) {
  const { geometry, material } = useDisposables(() => ({
    geometry: createFleckGeometry(seeds.length * length, { min: 0.012, max: 0.022 }),
    material: createFleckMaterial(200),
  }))
  const points = useRef<Points>(null)

  useFrame(({ clock, gl }) => {
    if (!points.current) return
    const progress = anim.butterflies
    points.current.visible = progress > 0 && progress < 1
    if (!points.current.visible) return
    updateFleckUniforms(points.current.material as ShaderMaterial, clock.elapsedTime, gl)

    const positions = geometry.getAttribute('position') as BufferAttribute
    const alphas = geometry.getAttribute('aAlpha') as BufferAttribute
    let index = 0
    for (const seed of seeds) {
      const head = lifetime(seed, progress)
      for (let k = 0; k < length; k += 1, index += 1) {
        // The trail starts just behind the wings.
        const t = head - (k + 1) * TRAIL_STEP
        if (head <= 0 || head >= 1 || t <= 0) {
          alphas.setX(index, 0)
          continue
        }
        const point = pathPoint(seed, t)
        // Glitter slowly sinks and scatters as it falls behind.
        const age = (k + 1) / length
        const scatter = Math.sin(index * 12.9898) * 0.06 * age
        positions.setXYZ(index, point.x + scatter, point.y - 0.18 * age * age, point.z + scatter * 0.5)
        alphas.setX(index, Math.min(1, head / 0.1, (1 - head) / 0.25) * (1 - age) ** 1.2)
      }
    }
    positions.needsUpdate = true
    alphas.needsUpdate = true
  })

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} visible={false} />
}

interface ButterfliesProps {
  anim: SceneAnimation
  count: number
  /** Glitter points behind each butterfly. */
  trail: number
}

/** Golden butterflies fluttering out of the envelope, fanning out toward the viewer with glitter trails. */
export function Butterflies({ anim, count, trail }: ButterfliesProps) {
  const [seeds] = useState(() => createSeeds(count))
  const { wing, texture } = useDisposables(
    // Plane shifted so its left edge is the hinge on the butterfly's body.
    () => ({ wing: new PlaneGeometry(1, 1).translate(0.5, 0, 0), texture: createWingTexture() })
  )

  return (
    <>
      <ButterflyTrails anim={anim} seeds={seeds} length={trail} />
      {seeds.map((seed) => (
        <Butterfly key={seed.id} anim={anim} seed={seed} wing={wing} texture={texture} />
      ))}
    </>
  )
}
