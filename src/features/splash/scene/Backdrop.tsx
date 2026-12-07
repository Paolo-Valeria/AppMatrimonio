import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh, ShaderMaterial } from 'three'
import { createGlitterSurfaceMaterial } from './effects/glitterSurface'
import { ENVELOPE, LAYER_Z } from './envelopeLayout'
import { createBackdropTexture, createShadowTexture } from './paperTextures'
import { useDisposables } from './useDisposables'

/** Large enough to fill the frame even with the intro's high, tilted camera. */
const BACKDROP_SIZE = 90
/** Generous margin so the blur fades out fully inside the texture (no clipped edges). */
const SHADOW_SCALE = 1.7
/** Light comes from the upper left, so the shadow falls down-right. */
const SHADOW_OFFSET: [number, number] = [0.08, -0.12]
/** Glint clock used when motion is reduced: a still, sparkling frame. */
const STILL_TIME = 4

interface BackdropProps {
  /** false with prefers-reduced-motion: the glitter keeps a fixed sparkle. */
  animated: boolean
}

/** Glitter paper under the envelope plus its soft contact shadow. */
export function Backdrop({ animated }: BackdropProps) {
  const resources = useDisposables(() => {
    const backdrop = createBackdropTexture()
    return {
      backdrop,
      surface: createGlitterSurfaceMaterial(backdrop),
      shadow: createShadowTexture({ x: 1 / SHADOW_SCALE, y: 1 / SHADOW_SCALE }),
    }
  })
  const surface = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    if (!surface.current) return
    const material = surface.current.material as ShaderMaterial
    material.uniforms.uTime.value = animated ? clock.elapsedTime : STILL_TIME
  })

  return (
    <>
      <mesh ref={surface} position-z={LAYER_Z.backdrop} material={resources.surface}>
        <planeGeometry args={[BACKDROP_SIZE, BACKDROP_SIZE]} />
      </mesh>
      <mesh position={[...SHADOW_OFFSET, LAYER_Z.shadow]}>
        <planeGeometry args={[ENVELOPE.width * SHADOW_SCALE, ENVELOPE.height * SHADOW_SCALE]} />
        <meshBasicMaterial map={resources.shadow} transparent depthWrite={false} />
      </mesh>
    </>
  )
}
