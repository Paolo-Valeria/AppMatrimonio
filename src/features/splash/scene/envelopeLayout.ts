import { BufferAttribute, Shape, ShapeGeometry, Vector2, type BufferGeometry } from 'three'

/**
 * Envelope layout: maps measurements taken on the source artwork
 * (envelope-front.webp, 1024×1536 px) into world units.
 *
 * The envelope is a single photographic texture. Each of the four flaps is a
 * mesh cut along the folds printed in the artwork and samples its own region
 * of the same texture, so at rest the envelope is pixel-identical to the
 * artwork. The wax seal sits where the folds meet: when the flaps open, the
 * seal naturally breaks into four pieces, each carried by its flap.
 */

export const SOURCE_PX = { width: 1024, height: 1536 } as const

/** World size: 2 × 3 units, same 2:3 aspect as the artwork. Centered on the origin. */
export const ENVELOPE = { width: 2, height: 3 } as const

export const FLAP_KEYS = ['top', 'left', 'right', 'bottom'] as const
export type FlapKey = (typeof FLAP_KEYS)[number]

type Px = readonly [number, number]

/** Meeting point of the folds, hidden under the wax seal. */
const CENTER: Px = [510, 820]

/**
 * Flap outlines. Outside the seal each edge follows a printed fold; the
 * points where folds enter the seal are measured, inside it they converge
 * on CENTER (the seal crack lines).
 */
const FLAPS_PX: Record<FlapKey, readonly Px[]> = {
  top: [[52, 0], [1015, 0], [587, 670], CENTER, [448, 660]],
  right: [[1015, 0], [1024, 0], [1024, 1536], [910, 1536], [576, 973], CENTER, [587, 670]],
  bottom: [[910, 1536], [86, 1536], [460, 980], CENTER, [576, 973]],
  left: [[0, 0], [52, 0], [448, 660], CENTER, [460, 980], [86, 1536], [0, 1536]],
}

/** Hinge of each flap (its outer edge) and how it rotates open toward the viewer. */
export const FLAP_HINGES: Record<FlapKey, { position: readonly [number, number]; axis: 'x' | 'y'; direction: 1 | -1 }> = {
  top: { position: [0, ENVELOPE.height / 2], axis: 'x', direction: -1 },
  bottom: { position: [0, -ENVELOPE.height / 2], axis: 'x', direction: 1 },
  left: { position: [-ENVELOPE.width / 2, 0], axis: 'y', direction: -1 },
  right: { position: [ENVELOPE.width / 2, 0], axis: 'y', direction: 1 },
}

/** Depth of each layer (world units). Ordered back to front. */
export const LAYER_Z = {
  backdrop: -0.06,
  shadow: -0.05,
  /** Flaps once folded open: lying on the table, behind the envelope body. */
  flapFolded: -0.02,
  rim: -0.004,
  interior: 0,
  cardShadow: 0.004,
  card: 0.01,
  flap: 0.02,
  sheen: 0.03,
  sealFlash: 0.06,
} as const

/** Invitation card: rests inside the envelope, then lifts toward the camera. */
export const CARD = {
  width: 1.8,
  height: 2.6,
  rest: { y: -0.05, z: LAYER_Z.card },
  lifted: { y: 0.1, z: 1.1 },
} as const

/** Monogram placed on the card's upper half (card-local coordinates). */
export const CARD_MONOGRAM = { width: 1.4, height: 1.4 * (1024 / 1535), y: 0.36 } as const

export function pxToWorld([x, y]: Px): Vector2 {
  return new Vector2(
    (x / SOURCE_PX.width - 0.5) * ENVELOPE.width,
    (0.5 - y / SOURCE_PX.height) * ENVELOPE.height,
  )
}

export const SEAL_CENTER = pxToWorld(CENTER)

/** Sets UVs so every vertex samples the envelope texture at its own world position. */
function applyEnvelopeUVs(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position')
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) / ENVELOPE.width + 0.5
    uv[i * 2 + 1] = position.getY(i) / ENVELOPE.height + 0.5
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  return geometry
}

/** Flap geometry expressed relative to its hinge, ready to rotate around it. */
export function createFlapGeometry(key: FlapKey) {
  const shape = new Shape(FLAPS_PX[key].map(pxToWorld))
  const [hx, hy] = FLAP_HINGES[key].position
  return applyEnvelopeUVs(new ShapeGeometry(shape)).translate(-hx, -hy, 0)
}
