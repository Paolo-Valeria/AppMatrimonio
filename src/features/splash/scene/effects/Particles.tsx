import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Object3D,
  PlaneGeometry,
  type BufferAttribute,
  type InstancedMesh as ThreeInstancedMesh,
  type MeshBasicMaterial,
  type Points,
  type PointsMaterial,
} from 'three'
import type { SceneAnimation } from '../animation/sceneAnimation'
import { useDisposables } from '../useDisposables'
import { createPetalTexture, createSparkTexture } from './effectTextures'

/*
 * Particle effects. Every motion is a pure function of (progress, per-particle
 * seed), so effects driven by GSAP progress can be scrubbed and replayed exactly.
 * Seeds are generated once per mount (lazy state initializer).
 */

const random = (min: number, max: number) => min + Math.random() * (max - min)
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** Fade in over the first `fadeIn` and out over the last `fadeOut` of a 0–1 lifetime. */
function lifetimeOpacity(progress: number, fadeIn: number, fadeOut: number) {
  if (progress <= 0 || progress >= 1) return 0
  return Math.min(1, progress / fadeIn, (1 - progress) / fadeOut)
}

function createPointsGeometry(count: number) {
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(new Float32Array(count * 3), 3))
}

interface DustProps {
  anim: SceneAnimation
  count: number
  /** false with prefers-reduced-motion: particles stay still. */
  animated: boolean
}

const DUST_RANGE = { x: 3.4, y: 3.2, zMin: 0.15, zMax: 2.4 }

/** Ambient golden dust slowly drifting upward. */
export function GoldenDust({ anim, count, animated }: DustProps) {
  const [seeds] = useState(() =>
    Array.from({ length: count }, () => ({
      x: random(-DUST_RANGE.x, DUST_RANGE.x),
      y: random(-DUST_RANGE.y, DUST_RANGE.y),
      z: random(DUST_RANGE.zMin, DUST_RANGE.zMax),
      speed: random(0.04, 0.13),
      phase: random(0, Math.PI * 2),
      sway: random(0.03, 0.12),
    })),
  )
  const { geometry, texture } = useDisposables(
    () => ({ geometry: createPointsGeometry(count), texture: createSparkTexture() })
  )
  const material = useRef<PointsMaterial>(null)

  useFrame(({ clock }) => {
    if (!material.current) return
    const time = animated ? clock.elapsedTime : 0
    const positions = geometry.getAttribute('position') as BufferAttribute
    const span = DUST_RANGE.y * 2
    seeds.forEach((seed, index) => {
      const y = ((((seed.y + DUST_RANGE.y + time * seed.speed) % span) + span) % span) - DUST_RANGE.y
      positions.setXYZ(index, seed.x + Math.sin(time * 0.7 + seed.phase) * seed.sway, y, seed.z)
    })
    positions.needsUpdate = true
    material.current.opacity = anim.dust * 0.75
  })

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial ref={material} map={texture} color="#D2AE63" size={0.075} sizeAttenuation transparent depthWrite={false} />
    </points>
  )
}

interface BurstProps {
  anim: SceneAnimation
  count: number
}

const BURST_ORIGIN = { x: 0, y: 0.1, z: 0.35 }

/** Golden sparks bursting out of the envelope when the card lifts. */
export function SparkBurst({ anim, count }: BurstProps) {
  const [seeds] = useState(() =>
    Array.from({ length: count }, () => {
      const angle = random(0, Math.PI * 2)
      const spread = random(0.25, 1)
      return {
        dx: Math.cos(angle) * spread,
        dy: Math.sin(angle) * spread,
        dz: random(0.3, 1.1),
        distance: random(1.2, 3.2),
      }
    }),
  )
  const { geometry, texture } = useDisposables(
    () => ({ geometry: createPointsGeometry(count), texture: createSparkTexture() })
  )
  const points = useRef<Points>(null)
  const material = useRef<PointsMaterial>(null)

  useFrame(() => {
    if (!points.current || !material.current) return
    const progress = anim.burst
    points.current.visible = progress > 0 && progress < 1
    if (!points.current.visible) return
    const positions = geometry.getAttribute('position') as BufferAttribute
    const gravity = 0.7 * progress * progress
    seeds.forEach((seed, index) => {
      const travel = seed.distance * progress
      positions.setXYZ(
        index,
        BURST_ORIGIN.x + seed.dx * travel,
        BURST_ORIGIN.y + seed.dy * travel - gravity,
        BURST_ORIGIN.z + seed.dz * travel,
      )
    })
    positions.needsUpdate = true
    material.current.opacity = lifetimeOpacity(progress, 0.05, 0.6)
  })

  return (
    <points ref={points} geometry={geometry} frustumCulled={false} visible={false}>
      <pointsMaterial ref={material} map={texture} color="#E2C27E" size={0.1} sizeAttenuation transparent depthWrite={false} />
    </points>
  )
}

interface PetalsProps {
  anim: SceneAnimation
  count: number
}

/** Ivory lotus petals floating up and out, tumbling, then drifting down. */
export function Petals({ anim, count }: PetalsProps) {
  const [seeds] = useState(() =>
    Array.from({ length: count }, () => ({
      angle: random(0, Math.PI * 2),
      radius: random(1.2, 3),
      lift: random(0.8, 2.2),
      z: random(0.4, 2),
      spin: [random(-9, 9), random(-7, 7), random(-4, 4)] as const,
      scale: random(0.7, 1.25),
      delay: random(0, 0.25),
    })),
  )
  const { geometry, texture } = useDisposables(
    () => ({ geometry: new PlaneGeometry(0.09, 0.18), texture: createPetalTexture() })
  )
  const mesh = useRef<ThreeInstancedMesh>(null)
  const material = useRef<MeshBasicMaterial>(null)
  const [dummy] = useState(() => new Object3D())

  useFrame(() => {
    if (!mesh.current || !material.current) return
    const progress = anim.petals
    mesh.current.visible = progress > 0 && progress < 1
    if (!mesh.current.visible) return
    seeds.forEach((seed, index) => {
      const t = clamp01((progress - seed.delay) / (1 - seed.delay))
      const out = 1 - (1 - t) ** 3
      dummy.position.set(
        Math.cos(seed.angle) * seed.radius * out,
        0.1 + Math.sin(seed.angle) * seed.radius * 0.6 * out + seed.lift * out - 1.4 * t * t,
        0.3 + seed.z * out,
      )
      dummy.rotation.set(seed.spin[0] * t, seed.spin[1] * t, seed.angle + seed.spin[2] * t)
      dummy.scale.setScalar(t > 0 ? seed.scale : 0)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(index, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    material.current.opacity = lifetimeOpacity(progress, 0.06, 0.25)
  })

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled={false} visible={false}>
      <meshBasicMaterial ref={material} map={texture} transparent side={DoubleSide} depthWrite={false} />
    </instancedMesh>
  )
}

