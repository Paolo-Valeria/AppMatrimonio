import { gsap } from '../../../../lib/gsap'
import type { SceneAnimation } from './sceneAnimation'

/**
 * Splash choreography. Pure functions: they only tween the values of a
 * SceneAnimation object, so they can be played, scrubbed (debug) or killed.
 */

/** Label at which the DOM starts fading into the home page. */
export const REVEAL_LABEL = 'reveal'

/** Camera pose the intro starts from: high above, tilted and rolled. */
export const INTRO_START = { camera: { zoom: 3.4, tilt: 38, roll: -14 }, dust: 0 } as const

/** Applies the intro's first frame, so the scene never flashes the resting pose before the intro. */
export function applyIntroStart(anim: SceneAnimation) {
  Object.assign(anim.camera, INTRO_START.camera)
  anim.dust = INTRO_START.dust
}

/** Camera descends from high above, rolling into place, while golden dust fades in. */
export function buildIntroTimeline(anim: SceneAnimation) {
  return gsap
    .timeline()
    .fromTo(
      anim.camera,
      { ...INTRO_START.camera },
      { zoom: 1, tilt: 8, roll: 0, duration: 3.2, ease: 'power3.inOut' },
      0,
    )
    .fromTo(anim, { dust: INTRO_START.dust }, { dust: 1, duration: 2.4, ease: 'power1.out' }, 0.4)
}

export function buildOpeningTimeline(anim: SceneAnimation) {
  const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } })

  // Settle the camera if the user tapped during the intro.
  tl.to(anim.camera, { zoom: 1, tilt: 8, roll: 0, duration: 0.4, ease: 'power2.out' }, 0)

  // The seal is pressed and breaks.
  tl.to(anim, { shake: 1, duration: 0.45, ease: 'none' }, 0)
  tl.to(anim, { sealFlash: 1, duration: 0.18, ease: 'power2.out' }, 0.05)
  tl.to(anim, { sealFlash: 0, duration: 0.6, ease: 'power2.in' }, 0.23)

  // The flaps bloom open like petals, top first.
  tl.to(anim.flaps, { top: 1, duration: 1.3 }, 0.3)
  tl.to(anim.flaps, { left: 1, right: 1, duration: 1.3 }, 0.5)
  tl.to(anim.flaps, { bottom: 1, duration: 1.3 }, 0.7)
  tl.to(anim, { glow: 1, duration: 1.4, ease: 'power1.out' }, 0.5)

  // Camera pulls back and tilts to reveal the opened envelope.
  // Opened flaps slightly exceed the frame on purpose: more cinematic than a small, distant envelope.
  tl.to(anim.camera, { zoom: 1.6, tilt: 22, roll: 5, duration: 1.9, ease: 'power2.inOut' }, 0.35)

  // The card lifts toward the viewer, swinging slightly; sparks, petals, butterflies.
  tl.to(anim.card, { rise: 1, duration: 1.7 }, 1.5)
  // Swing starts once the card has cleared the liner, so its edges never cut through it.
  tl.to(anim.card, { swing: 1, duration: 1.8, ease: 'sine.inOut' }, 1.75)
  tl.to(anim, { burst: 1, duration: 2.6, ease: 'power2.out' }, 1.7)
  tl.to(anim, { petals: 1, duration: 3.8, ease: 'none' }, 1.6)
  tl.to(anim, { butterflies: 1, duration: 4.4, ease: 'none' }, 1.9)
  // Glitter: a puff as the seal breaks, then a fountain rising with the card.
  tl.to(anim, { glitter: 1, duration: 5.4, ease: 'none' }, 0.2)

  // Camera dives toward the card; the monogram appears.
  tl.to(anim.camera, { focus: 1, tilt: 0, roll: 0, duration: 1.9 }, 2.4)
  tl.to(anim, { glow: 0.3, duration: 1.2, ease: 'power1.inOut' }, 2.7)
  tl.to(anim, { logo: 1, duration: 1.5, ease: 'power2.out' }, 3.2)

  // Hand over to the DOM, while the camera keeps a slow push-in under the fade.
  tl.addLabel(REVEAL_LABEL, 4.8)
  tl.to(anim.camera, { focus: 1.25, duration: 1.4, ease: 'power1.in' }, REVEAL_LABEL)

  return tl
}

/** prefers-reduced-motion: no camera or flap motion, only a soft light before the fade. */
export function buildReducedOpeningTimeline(anim: SceneAnimation) {
  return gsap
    .timeline()
    .to(anim, { glow: 1, duration: 0.4, ease: 'power1.out' })
    .addLabel(REVEAL_LABEL, 0.2)
}
