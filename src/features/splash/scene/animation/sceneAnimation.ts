/**
 * Animated scene state.
 *
 * GSAP tweens the plain values of this object; scene components read them
 * every frame in `useFrame` and apply them to Three.js objects. React never
 * re-renders during the animation: the only thing that changes is this object.
 * All values are normalized progress (0 → 1) unless noted otherwise.
 */
export interface SceneAnimation {
  camera: {
    /** Multiplier of the distance that frames the whole envelope. */
    zoom: number
    /** Tilt from straight top-down, degrees. */
    tilt: number
    /** Roll around the view axis, degrees. */
    roll: number
    /** 0 = framing the envelope, 1 = framing the lifted card (values > 1 push closer). */
    focus: number
  }
  /** Seal press: drives a short damped shake of the envelope. */
  shake: number
  /** Light flash on the seal when it breaks. */
  sealFlash: number
  flaps: { top: number; left: number; right: number; bottom: number }
  card: {
    /** Lift from the envelope toward the camera. */
    rise: number
    /** Swing while lifting (0 → 1 → back to flat). */
    swing: number
  }
  /** Monogram appearing over the card. */
  logo: number
  /** Warm light glowing from inside the envelope. */
  glow: number
  /** One-shot effects, progress over their lifetime. */
  burst: number
  petals: number
  butterflies: number
  /** Glitter released by the envelope: from the seal breaking to the last falling fleck. */
  glitter: number
  /** Ambient golden dust opacity. */
  dust: number
}

export function createSceneAnimation(): SceneAnimation {
  return {
    camera: { zoom: 1, tilt: 8, roll: 0, focus: 0 },
    shake: 0,
    sealFlash: 0,
    flaps: { top: 0, left: 0, right: 0, bottom: 0 },
    card: { rise: 0, swing: 0 },
    logo: 0,
    glow: 0,
    burst: 0,
    petals: 0,
    butterflies: 0,
    glitter: 0,
    dust: 1,
  }
}
