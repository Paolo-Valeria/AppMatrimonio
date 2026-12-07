import { ENVELOPE, LAYER_Z } from './envelopeLayout'
import { createBackdropTexture, createShadowTexture } from './paperTextures'
import { useDisposables } from './useDisposables'

/** Large enough to fill the frame even with the intro's high, tilted camera. */
const BACKDROP_SIZE = 90
/** Generous margin so the blur fades out fully inside the texture (no clipped edges). */
const SHADOW_SCALE = 1.7
/** Light comes from the upper left, so the shadow falls down-right. */
const SHADOW_OFFSET: [number, number] = [0.08, -0.12]

/** Satin surface under the envelope plus its soft contact shadow. */
export function Backdrop() {
  const textures = useDisposables(
    () => ({
      backdrop: createBackdropTexture(),
      shadow: createShadowTexture({ x: 1 / SHADOW_SCALE, y: 1 / SHADOW_SCALE }),
    })
  )

  return (
    <>
      <mesh position-z={LAYER_Z.backdrop}>
        <planeGeometry args={[BACKDROP_SIZE, BACKDROP_SIZE]} />
        <meshBasicMaterial map={textures.backdrop} />
      </mesh>
      <mesh position={[...SHADOW_OFFSET, LAYER_Z.shadow]}>
        <planeGeometry args={[ENVELOPE.width * SHADOW_SCALE, ENVELOPE.height * SHADOW_SCALE]} />
        <meshBasicMaterial map={textures.shadow} transparent depthWrite={false} />
      </mesh>
    </>
  )
}
