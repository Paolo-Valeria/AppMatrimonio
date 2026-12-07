import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import type { SceneAnimation } from './animation/sceneAnimation'
import { CARD, ENVELOPE } from './envelopeLayout'

/** Distance at which a `width × height` rectangle fits the viewport with `margin`. */
function fitDistance(width: number, height: number, margin: number, fov: number, aspect: number) {
  const halfFov = Math.tan(MathUtils.degToRad(fov / 2))
  return Math.max((height * margin) / 2 / halfFov, (width * margin) / 2 / (halfFov * aspect))
}

/**
 * Drives the camera from the animated state. Two responsive framings are
 * blended by `focus`: the whole envelope, and the lifted card filling the screen.
 */
export function CameraRig({ anim }: { anim: SceneAnimation }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  const size = useThree((state) => state.size)
  const [target] = useState(() => new Vector3())

  const framing = useMemo(() => {
    const aspect = size.width / size.height
    const portrait = aspect < 0.8
    return {
      envelope: fitDistance(ENVELOPE.width, ENVELOPE.height, portrait ? 1.08 : 1.3, camera.fov, aspect),
      card: fitDistance(CARD.width, CARD.height, portrait ? 1.04 : 1.12, camera.fov, aspect),
    }
  }, [size, camera.fov])

  useFrame(() => {
    const { zoom, tilt, roll, focus } = anim.camera
    const distance = MathUtils.lerp(framing.envelope * zoom, framing.card, focus)
    target.set(0, MathUtils.lerp(0, CARD.lifted.y, focus), MathUtils.lerp(0, CARD.lifted.z, focus))
    const tiltRad = MathUtils.degToRad(tilt)

    camera.position.set(target.x, target.y - distance * Math.sin(tiltRad), target.z + distance * Math.cos(tiltRad))
    camera.lookAt(target)
    camera.rotateZ(MathUtils.degToRad(roll))
  })

  return null
}
