import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { BufferGeometry, Float32BufferAttribute, ShaderMaterial, Vector2, type Points } from 'three'
import { FLECK_FRAGMENT, GLITTER_GLSL, randomFacet } from '../../splash/scene/effects/glitter'
import { useDisposables } from '../../splash/scene/useDisposables'

/*
 * Page-wide interactive glitter, behind the content.
 * - Depth: flecks float at different distances; scrolling moves near ones faster (parallax).
 * - Touch / mouse: flecks part around the finger, and the light follows it, so the
 *   glitter flashes wherever the guest points.
 * - Scrolling fast makes more flecks sparkle.
 * Everything runs in the vertex shader: the CPU only updates a few uniforms per frame.
 */

const FIELD = { x: 7, y: 9, zNear: 2.2, zFar: -7 }

const vertexShader = /* glsl */ `
  ${GLITTER_GLSL}
  attribute vec3 aNormal;
  attribute float aSeed;
  attribute float aSize;
  attribute float aTone;
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uAspect;
  uniform float uEnergy;
  uniform float uPixelScale;
  uniform float uDpr;
  varying float vGlint;
  varying float vScale;
  varying float vTone;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    vec3 p = position;
    float depth = (p.z - ${FIELD.zFar.toFixed(1)}) / ${(FIELD.zNear - FIELD.zFar).toFixed(1)};
    // Scroll parallax, wrapping vertically so the field never runs out.
    p.y += uScroll * (0.8 + 3.2 * depth);
    p.y = mod(p.y + ${FIELD.y.toFixed(1)}, ${(FIELD.y * 2).toFixed(1)}) - ${FIELD.y.toFixed(1)};
    // Slow floating.
    p.x += sin(uTime * 0.18 + aSeed * 31.0) * 0.18;
    p.y += cos(uTime * 0.14 + aSeed * 17.0) * 0.18;

    vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * viewPosition;

    // Flecks part around the finger / mouse (in screen space, stronger for near ones).
    vec2 ndc = clip.xy / clip.w;
    vec2 away = (ndc - uPointer) * vec2(uAspect, 1.0);
    float distance2 = dot(away, away);
    float push = uPointerActive * exp(-distance2 * 14.0) * (0.08 + 0.22 * depth);
    ndc += normalize(away + 1e-5) / vec2(uAspect, 1.0) * push;
    clip.xy = ndc * clip.w;
    gl_Position = clip;

    // The light follows the pointer: glints flash where the guest points.
    vec3 light = normalize(vec3(uPointer.x * 0.9 + 0.3 * sin(uTime * 0.2), uPointer.y * 0.9 + 0.3, 1.0));
    vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
    vec3 wobble = vec3(sin(uTime * (0.5 + aSeed * 1.3) + aSeed * 40.0), cos(uTime * (0.4 + aSeed) + aSeed * 17.0), 0.0) * 0.18;
    float glint = facetGlint(normalize(aNormal + wobble), halfway, mix(150.0, 55.0, uEnergy));
    float scale = 1.0 + 9.0 * glint;
    float size = max(aSize * uPixelScale * projectionMatrix[1][1] / -viewPosition.z, 1.3 * uDpr);
    gl_PointSize = size * scale;

    vGlint = glint;
    vScale = scale;
    vTone = aTone;
    // Far flecks fade into the ivory, like out-of-focus dust.
    vAlpha = 0.35 + 0.6 * depth;
    vSeed = aSeed;
  }
`

const random = (min: number, max: number) => min + Math.random() * (max - min)

function createField(count: number) {
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const sizes = new Float32Array(count)
  const tones = new Float32Array(count)
  for (let index = 0; index < count; index += 1) {
    positions.set([random(-FIELD.x, FIELD.x), random(-FIELD.y, FIELD.y), random(FIELD.zFar, FIELD.zNear)], index * 3)
    normals.set(randomFacet(), index * 3)
    seeds[index] = Math.random()
    sizes[index] = random(0.012, 0.03)
    tones[index] = Math.random() < 0.45 ? random(0, 0.45) : random(0.45, 0.9)
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('aNormal', new Float32BufferAttribute(normals, 3))
    .setAttribute('aSeed', new Float32BufferAttribute(seeds, 1))
    .setAttribute('aSize', new Float32BufferAttribute(sizes, 1))
    .setAttribute('aTone', new Float32BufferAttribute(tones, 1))
}

function createMaterial() {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader: FLECK_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPointer: { value: new Vector2(0, 0) },
      uPointerActive: { value: 0 },
      uAspect: { value: 1 },
      uEnergy: { value: 0 },
      uPixelScale: { value: 1 },
      uDpr: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
  })
}

/** Pointer in NDC, shared between the window listener and the frame loop. */
interface PointerState {
  target: Vector2
  active: number
}

const STILL_TIME = 6

function Field({ count, animated, pointer }: { count: number; animated: boolean; pointer: PointerState }) {
  const { geometry, material } = useDisposables(() => ({ geometry: createField(count), material: createMaterial() }))
  const points = useRef<Points>(null)
  const smooth = useRef({ scroll: 0, energy: 0, active: 0, pointer: new Vector2() })
  const buffer = useRef(new Vector2())

  useFrame(({ clock, gl, size }, delta) => {
    if (!points.current) return
    const { uniforms } = points.current.material as ShaderMaterial
    const state = smooth.current
    const follow = 1 - Math.exp(-delta * 6)

    const scroll = animated ? window.scrollY / window.innerHeight : 0
    const velocity = Math.abs(scroll - state.scroll) / Math.max(delta, 1 / 120)
    state.scroll += (scroll - state.scroll) * follow
    state.energy += (Math.min(1, velocity * 0.35) - state.energy) * (1 - Math.exp(-delta * 3))
    state.pointer.lerp(pointer.target, follow)
    state.active += ((animated ? pointer.active : 0) - state.active) * follow

    uniforms.uTime.value = animated ? clock.elapsedTime : STILL_TIME
    uniforms.uScroll.value = state.scroll
    uniforms.uEnergy.value = state.energy
    uniforms.uPointer.value.copy(state.pointer)
    uniforms.uPointerActive.value = state.active
    uniforms.uAspect.value = size.width / size.height
    uniforms.uPixelScale.value = gl.getDrawingBufferSize(buffer.current).y / 2
    uniforms.uDpr.value = gl.getPixelRatio()
  })

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />
}

interface GlitterSkyProps {
  animated: boolean
}

export default function GlitterSky({ animated }: GlitterSkyProps) {
  const [count] = useState(() => (window.matchMedia('(max-width: 768px)').matches ? 700 : 1400))
  const [pointer] = useState<PointerState>(() => ({ target: new Vector2(0, 0.2), active: 0 }))

  // The canvas sits behind the content: listen on the window, not on the canvas.
  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointer.target.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2)
      pointer.active = 1
    }
    const leave = () => {
      pointer.active = 0
    }
    // A finger lifted from the screen stops pointing; a mouse keeps its position.
    const up = (event: PointerEvent) => {
      if (event.pointerType === 'touch') leave()
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
    window.addEventListener('pointerup', up)
    document.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('pointerup', up)
      document.removeEventListener('pointerleave', leave)
    }
  }, [pointer])

  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' }}
      camera={{ fov: 50, near: 0.1, far: 50, position: [0, 0, 5] }}
      style={{ pointerEvents: 'none' }}
    >
      <Field count={count} animated={animated} pointer={pointer} />
    </Canvas>
  )
}
