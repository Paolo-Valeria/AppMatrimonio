import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import { DoubleSide, PlaneGeometry, type Group, type MeshBasicMaterial, type Texture } from 'three'
import type { SceneAnimation } from '../animation/sceneAnimation'
import { useDisposables } from '../useDisposables'
import { createWingTexture } from './effectTextures'

const WING_SPAN = 0.24
const random = (min: number, max: number) => min + Math.random() * (max - min)
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

interface ButterflySeed {
  direction: number
  climb: number
  depth: number
  delay: number
  flapSpeed: number
  phase: number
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
    const t = clamp01((anim.butterflies - seed.delay) / (1 - seed.delay))
    body.current.visible = t > 0 && t < 1
    if (!body.current.visible) return

    const wander = Math.sin(t * 9 + seed.phase)
    body.current.position.set(
      Math.sin(seed.direction) * 2.2 * t + wander * 0.12,
      0.1 + seed.climb * t + Math.sin(t * 14 + seed.phase) * 0.05,
      0.5 + seed.depth * t,
    )
    body.current.rotation.set(-0.5, 0, -seed.direction * 0.5 + wander * 0.25)

    // Wings beat toward the viewer: mirrored rotations around the body axis.
    const beat = 0.2 + 1.1 * Math.abs(Math.sin(clock.elapsedTime * seed.flapSpeed + seed.phase))
    leftWing.current.rotation.y = beat
    rightWing.current.rotation.y = -beat

    const opacity = Math.min(1, t / 0.1, (1 - t) / 0.25)
    leftMaterial.current.opacity = opacity
    rightMaterial.current.opacity = opacity
  })

  return (
    <group ref={body} scale={WING_SPAN} visible={false}>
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

interface ButterfliesProps {
  anim: SceneAnimation
  count: number
}

/** Golden butterflies fluttering out of the envelope and climbing toward the viewer. */
export function Butterflies({ anim, count }: ButterfliesProps) {
  const [seeds] = useState(() =>
    Array.from({ length: count }, (_, index) => ({
      id: index,
      direction: (index - (count - 1) / 2) * 0.9 + random(-0.2, 0.2),
      climb: random(1.8, 2.6),
      depth: random(1.2, 2),
      delay: index * 0.12 + random(0, 0.08),
      flapSpeed: random(11, 15),
      phase: random(0, Math.PI * 2),
    })),
  )
  const { wing, texture } = useDisposables(
    // Plane shifted so its left edge is the hinge on the butterfly's body.
    () => ({ wing: new PlaneGeometry(1, 1).translate(0.5, 0, 0), texture: createWingTexture() })
  )

  return (
    <>
      {seeds.map((seed) => (
        <Butterfly key={seed.id} anim={anim} seed={seed} wing={wing} texture={texture} />
      ))}
    </>
  )
}
