import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { BackSide, FrontSide, SRGBColorSpace, TextureLoader, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import envelopeFrontUrl from '../../../assets/splash/envelope-front.webp'
import monogramUrl from '../../../assets/splash/monogram.webp'
import { couple, weddingDateLabel } from '../../../content/wedding'
import type { SceneAnimation } from './animation/sceneAnimation'
import { createGlowTexture } from './effects/effectTextures'
import {
  CARD,
  CARD_MONOGRAM,
  ENVELOPE,
  FLAP_HINGES,
  FLAP_KEYS,
  LAYER_Z,
  createFlapGeometry,
  type FlapKey,
} from './envelopeLayout'
import { createCardTexture, createLinerTexture, createShadowTexture } from './paperTextures'
import { useDisposables } from './useDisposables'

/** Flaps are darkened while standing up (peak at 90°) to fake the light falloff of a real fold. */
const FLAP_SHADE_DEPTH = 0.36

const lerp = (from: number, to: number, t: number) => from + (to - from) * t

interface FlapProps {
  flapKey: FlapKey
  anim: SceneAnimation
  front: MeshBasicMaterial['map']
  liner: MeshBasicMaterial['map']
}

function Flap({ flapKey, anim, front, liner }: FlapProps) {
  const hinge = FLAP_HINGES[flapKey]
  const pivot = useRef<Group>(null)
  const frontMaterial = useRef<MeshBasicMaterial>(null)
  const backMaterial = useRef<MeshBasicMaterial>(null)
  const { geometry } = useDisposables(() => ({ geometry: createFlapGeometry(flapKey) }))

  useFrame(() => {
    if (!pivot.current || !frontMaterial.current || !backMaterial.current) return
    const progress = anim.flaps[flapKey]
    pivot.current.rotation[hinge.axis] = hinge.direction * Math.PI * progress
    // Past 90° the flap lies down on the table, behind the envelope plane. The
    // depth switch happens while the flap is edge-on, so it is invisible.
    pivot.current.position.z = progress < 0.5 ? LAYER_Z.flap : LAYER_Z.flapFolded
    const shade = 1 - FLAP_SHADE_DEPTH * Math.sin(Math.PI * progress)
    frontMaterial.current.color.setScalar(shade)
    backMaterial.current.color.setScalar(shade)
  })

  return (
    <group ref={pivot} position={[hinge.position[0], hinge.position[1], LAYER_Z.flap]}>
      <mesh geometry={geometry}>
        <meshBasicMaterial ref={frontMaterial} map={front} side={FrontSide} />
      </mesh>
      <mesh geometry={geometry}>
        <meshBasicMaterial ref={backMaterial} map={liner} side={BackSide} />
      </mesh>
    </group>
  )
}

interface EnvelopeProps {
  anim: SceneAnimation
}

/**
 * The envelope (four opening flaps over a lined interior), the invitation
 * card inside it and the monogram that appears on the card.
 * Unlit materials keep the artwork's true colors.
 */
export function Envelope({ anim }: EnvelopeProps) {
  const [front, monogram] = useLoader(TextureLoader, [envelopeFrontUrl, monogramUrl])
  const maxAnisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())

  useLayoutEffect(() => {
    for (const texture of [front, monogram]) {
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = maxAnisotropy
      texture.needsUpdate = true
    }
  }, [front, monogram, maxAnisotropy])

  const textures = useDisposables(
    () => ({
      liner: createLinerTexture(),
      card: createCardTexture(
        { names: `${couple.bride} & ${couple.groom}`, date: weddingDateLabel },
        CARD.width / CARD.height,
      ),
      cardShadow: createShadowTexture({ x: 0.8, y: 0.8 }),
      glow: createGlowTexture(),
    })
  )

  const body = useRef<Group>(null)
  const card = useRef<Group>(null)
  const cardShadow = useRef<Mesh>(null)
  const logo = useRef<Mesh>(null)
  const logoGlow = useRef<Mesh>(null)

  useFrame(() => {
    if (!body.current || !card.current || !cardShadow.current || !logo.current || !logoGlow.current) return

    // Damped shake when the seal is pressed.
    const shake = anim.shake
    body.current.rotation.z = Math.sin(shake * Math.PI * 7) * 0.014 * (1 - shake)
    body.current.scale.setScalar(1 - Math.sin(shake * Math.PI) * 0.012)

    const { rise, swing } = anim.card
    card.current.position.set(0, lerp(CARD.rest.y, CARD.lifted.y, rise), lerp(CARD.rest.z, CARD.lifted.z, rise))
    const swingAmount = Math.sin(swing * Math.PI)
    card.current.rotation.set(-0.18 * swingAmount, 0.42 * swingAmount, -0.06 * swingAmount)

    // Soft shadow the lifted card casts on the envelope liner.
    const shadowMaterial = cardShadow.current.material as MeshBasicMaterial
    shadowMaterial.opacity = Math.min(1, rise * 4) * (1 - rise * 0.6) * 0.9
    cardShadow.current.scale.setScalar(1 + rise * 0.35)
    cardShadow.current.position.set(0.06 + rise * 0.12, CARD.rest.y - 0.08 - rise * 0.15, LAYER_Z.cardShadow)

    // The monogram materializes and floats just off the card surface.
    const logoProgress = anim.logo
    const logoMaterial = logo.current.material as MeshBasicMaterial
    logoMaterial.opacity = logoProgress
    logo.current.scale.setScalar(0.86 + 0.14 * logoProgress)
    logo.current.position.z = 0.004 + 0.05 * logoProgress
    const glowMaterial = logoGlow.current.material as MeshBasicMaterial
    glowMaterial.opacity = Math.sin(logoProgress * Math.PI) * 0.75 + logoProgress * 0.15
    logoGlow.current.scale.setScalar(0.7 + logoProgress * 0.6)
  })

  return (
    <group ref={body}>
      {/* Thin darker rim so the paper edge reads against the backdrop */}
      <mesh position-z={LAYER_Z.rim}>
        <planeGeometry args={[ENVELOPE.width + 0.012, ENVELOPE.height + 0.012]} />
        <meshBasicMaterial color="#C9AE7E" />
      </mesh>

      <mesh position-z={LAYER_Z.interior}>
        <planeGeometry args={[ENVELOPE.width, ENVELOPE.height]} />
        <meshBasicMaterial map={textures.liner} />
      </mesh>

      <mesh ref={cardShadow}>
        <planeGeometry args={[CARD.width * 1.25, CARD.height * 1.25]} />
        <meshBasicMaterial map={textures.cardShadow} transparent opacity={0} depthWrite={false} />
      </mesh>

      <group ref={card} position={[0, CARD.rest.y, CARD.rest.z]}>
        <mesh>
          <planeGeometry args={[CARD.width, CARD.height]} />
          <meshBasicMaterial map={textures.card} />
        </mesh>
        <mesh ref={logoGlow} position={[0, CARD_MONOGRAM.y, 0.002]}>
          <planeGeometry args={[CARD_MONOGRAM.width * 1.3, CARD_MONOGRAM.width * 1.3]} />
          <meshBasicMaterial map={textures.glow} transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh ref={logo} position={[0, CARD_MONOGRAM.y, 0.004]}>
          <planeGeometry args={[CARD_MONOGRAM.width, CARD_MONOGRAM.height]} />
          <meshBasicMaterial map={monogram} transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {FLAP_KEYS.map((key) => (
        <Flap key={key} flapKey={key} anim={anim} front={front} liner={textures.liner} />
      ))}
    </group>
  )
}
