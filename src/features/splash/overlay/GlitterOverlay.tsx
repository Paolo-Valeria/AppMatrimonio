import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import {
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  Vector2,
  Vector4,
  type Mesh,
  type Points,
} from 'three'
import { FLECK_FRAGMENT, GLITTER_GLSL, randomFacet } from '../scene/effects/glitter'
import { useDisposables } from '../scene/useDisposables'

/*
 * Screen-space glitter over the dark edges of the vignette. It lives in its own
 * transparent canvas ABOVE the CSS vignette: inside the 3D scene the vignette's
 * multiply would turn every glint brown-black. The centre stays clear, so the
 * envelope is never covered.
 *
 * Three layers: a dense bed of fine gold grains (fragment shader), diamond
 * flares on the brightest grains, and out-of-focus bokeh discs.
 */

export type OverlayPhase = 'loading' | 'intro' | 'idle' | 'opening' | 'exiting'

/** Where the vignette darkens: same ellipse as the CSS gradient (see SplashScreen.module.css). */
interface EdgeShape {
  radius: [number, number]
  from: number
  to: number
}

function edgeShape(): EdgeShape {
  return window.matchMedia('(max-aspect-ratio: 4 / 5)').matches
    ? { radius: [0.72, 0.5], from: 0.66, to: 1.05 }
    : { radius: [0.707, 0.735], from: 0.44, to: 0.8 }
}

/** Vignette centre in 0–1 screen coordinates, y up (CSS: 50% 48% from the top). */
const CENTER = [0.5, 0.52] as const

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

function edgeWeight(shape: EdgeShape, x: number, y: number) {
  const qx = (x - CENTER[0]) / shape.radius[0]
  const qy = (y - CENTER[1]) / shape.radius[1]
  return smoothstep(shape.from, shape.to, Math.hypot(qx, qy))
}

const random = (min: number, max: number) => min + Math.random() * (max - min)

/** Random screen positions (NDC), denser where the vignette is darker. */
function scatterOnEdges(shape: EdgeShape, count: number, centreShare: number) {
  const points: { x: number; y: number; weight: number }[] = []
  while (points.length < count) {
    const x = Math.random()
    const y = Math.random()
    const weight = edgeWeight(shape, x, y)
    if (Math.random() < Math.max(weight, centreShare)) points.push({ x: x * 2 - 1, y: y * 2 - 1, weight })
  }
  return points
}

const MASK_GLSL = /* glsl */ `
  uniform vec4 uEdge; // radius.xy, from, to
  float edgeMask(vec2 uv) {
    float edge = smoothstep(uEdge.z, uEdge.w, length((uv - vec2(0.5, 0.52)) / uEdge.xy));
    // Keep the area under the bottom hint calm, so the text stays readable.
    float hint = length((uv - vec2(0.5, 0.065)) / vec2(0.34, 0.06));
    return edge * mix(0.15, 1.0, smoothstep(0.7, 1.3, hint));
  }
`

const grainVertex = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const grainFragment = /* glsl */ `
  ${GLITTER_GLSL}
  ${MASK_GLSL}
  uniform vec2 uResolution;
  uniform float uDpr;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uBoost;

  void main() {
    float edge = edgeMask(gl_FragCoord.xy / uResolution) * uIntensity;
    if (edge < 0.003) discard;
    vec2 grid = gl_FragCoord.xy / (3.0 * uDpr);
    vec3 halfway = normalize(glitterLight(uTime) + vec3(0.0, 0.0, 1.0));
    float sharpness = mix(260.0, 120.0, uBoost);

    vec2 cell = floor(grid);
    float body = 0.0;
    float tone = 0.0;
    float sparkle = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 id = cell + vec2(float(i), float(j));
        vec4 h = hash42(id);
        float d = length(grid - (id + 0.5 + (h.xy - 0.5) * 0.6));
        if (i == 0 && j == 0) {
          body = smoothstep(0.5, 0.15, d) * (0.25 + 0.45 * h.w);
          tone = h.w;
        }
        vec3 normal = normalize(vec3((h.zw - 0.5) * 1.5, 1.0));
        // Each grain wobbles a little: the bed shimmers even when the light is still.
        normal.xy += 0.05 * sin(uTime * (0.6 + h.x) + h.y * 30.0);
        float glint = facetGlint(normalize(normal), halfway, sharpness);
        sparkle += glint * (smoothstep(0.45, 0.0, d) * 2.0 + exp(-d * d * 1.4) * 0.6);
      }
    }

    vec3 gold = mix(vec3(0.6, 0.43, 0.18), vec3(0.93, 0.8, 0.55), tone);
    sparkle = clamp(sparkle, 0.0, 1.0);
    vec3 color = mix(gold, vec3(1.0, 0.97, 0.9), sparkle);
    gl_FragColor = vec4(color, clamp(body + sparkle, 0.0, 1.0) * edge);
  }
`

const diamondVertex = /* glsl */ `
  ${GLITTER_GLSL}
  attribute vec3 aNormal;
  attribute float aSeed;
  attribute float aSize;
  attribute float aWeight;
  uniform float uTime;
  uniform float uDpr;
  uniform float uIntensity;
  uniform float uBoost;
  varying float vGlint;
  varying float vScale;
  varying float vTone;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
    vec3 wobble = vec3(sin(uTime * (0.35 + aSeed * 0.9) + aSeed * 40.0), cos(uTime * (0.3 + aSeed * 0.7) + aSeed * 17.0), 0.0) * 0.25;
    vec3 halfway = normalize(glitterLight(uTime) + vec3(0.0, 0.0, 1.0));
    float glint = facetGlint(normalize(aNormal + wobble), halfway, mix(90.0, 45.0, uBoost));
    float scale = 1.0 + 16.0 * glint;
    gl_PointSize = aSize * uDpr * scale;
    vGlint = glint;
    vScale = scale;
    vTone = 0.55 + aSeed * 0.45;
    vAlpha = aWeight * uIntensity;
    vSeed = aSeed;
  }
`

const bokehVertex = /* glsl */ `
  attribute float aSeed;
  attribute float aSize;
  attribute float aWeight;
  uniform float uTime;
  uniform float uDpr;
  uniform float uIntensity;
  uniform float uBoost;
  varying float vAlpha;
  varying float vTone;

  void main() {
    // Slow drift, as if the lens were breathing.
    vec2 drift = vec2(sin(uTime * 0.07 + aSeed * 6.28), cos(uTime * 0.05 + aSeed * 3.1)) * 0.025;
    gl_Position = vec4(position.xy + drift, 0.0, 1.0);
    gl_PointSize = aSize * uDpr;
    float twinkle = 0.55 + 0.45 * sin(uTime * (0.5 + aSeed) + aSeed * 20.0);
    vAlpha = aWeight * uIntensity * twinkle * (0.22 + 0.25 * aSeed) * (1.0 + 0.8 * uBoost);
    vTone = aSeed;
  }
`

const bokehFragment = /* glsl */ `
  varying float vAlpha;
  varying float vTone;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    // Out-of-focus highlight: flat disc with a slightly brighter rim.
    float disc = smoothstep(0.5, 0.38, d);
    float rim = smoothstep(0.25, 0.45, d) * 0.25;
    vec3 color = mix(vec3(0.96, 0.78, 0.45), vec3(1.0, 0.93, 0.78), vTone);
    float alpha = disc * (0.75 + rim) * vAlpha;
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(color, alpha);
  }
`

function createSpriteGeometry(points: { x: number; y: number; weight: number }[], size: [number, number]) {
  const count = points.length
  const positions = new Float32Array(count * 3)
  const normals = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const sizes = new Float32Array(count)
  const weights = new Float32Array(count)
  points.forEach((point, index) => {
    positions.set([point.x, point.y, 0], index * 3)
    normals.set(randomFacet(), index * 3)
    seeds[index] = Math.random()
    sizes[index] = random(size[0], size[1])
    weights[index] = Math.max(point.weight, 0.35)
  })
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('aNormal', new Float32BufferAttribute(normals, 3))
    .setAttribute('aSeed', new Float32BufferAttribute(seeds, 1))
    .setAttribute('aSize', new Float32BufferAttribute(sizes, 1))
    .setAttribute('aWeight', new Float32BufferAttribute(weights, 1))
}

function createOverlayMaterial(vertexShader: string, fragmentShader: string, shape: EdgeShape) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uDpr: { value: 1 },
      uResolution: { value: new Vector2(1, 1) },
      uIntensity: { value: 0 },
      uBoost: { value: 0 },
      uEdge: { value: new Vector4(...shape.radius, shape.from, shape.to) },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
}

/** Glint clock used when motion is reduced: a still, sparkling frame. */
const STILL_TIME = 4

interface OverlayProps {
  phase: OverlayPhase
  animated: boolean
  compact: boolean
}

function GlitterLayers({ phase, animated, compact }: OverlayProps) {
  const [shape] = useState(edgeShape)
  const resources = useDisposables(() => ({
    grain: createOverlayMaterial(grainVertex, grainFragment, shape),
    diamondGeometry: createSpriteGeometry(scatterOnEdges(shape, compact ? 110 : 220, 0.05), [2.2, 3.6]),
    diamond: createOverlayMaterial(diamondVertex, FLECK_FRAGMENT, shape),
    bokehGeometry: createSpriteGeometry(scatterOnEdges(shape, compact ? 22 : 40, 0.02), [10, 38]),
    bokeh: createOverlayMaterial(bokehVertex, bokehFragment, shape),
  }))
  const quad = useRef<Mesh>(null)
  const diamonds = useRef<Points>(null)
  const bokeh = useRef<Points>(null)
  const state = useRef({ intensity: 0, boost: 0 })
  const buffer = useRef(new Vector2())

  useFrame(({ clock, gl }, delta) => {
    if (!quad.current || !diamonds.current || !bokeh.current) return
    const targetIntensity = phase === 'loading' || phase === 'exiting' ? 0 : 1
    const targetBoost = phase === 'opening' ? 1 : 0
    // Frame-rate independent easing toward the phase's target.
    const ease = 1 - Math.exp(-delta * (phase === 'exiting' ? 4 : 1.6))
    state.current.intensity += (targetIntensity - state.current.intensity) * ease
    state.current.boost += (targetBoost - state.current.boost) * ease

    const size = gl.getDrawingBufferSize(buffer.current)
    for (const object of [quad.current, diamonds.current, bokeh.current]) {
      const { uniforms } = object.material as ShaderMaterial
      uniforms.uTime.value = animated ? clock.elapsedTime : STILL_TIME
      uniforms.uDpr.value = gl.getPixelRatio()
      uniforms.uResolution.value.copy(size)
      uniforms.uIntensity.value = state.current.intensity
      uniforms.uBoost.value = state.current.boost
    }
  })

  return (
    <>
      <mesh ref={quad} material={resources.grain} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <points ref={bokeh} geometry={resources.bokehGeometry} material={resources.bokeh} frustumCulled={false} />
      <points ref={diamonds} geometry={resources.diamondGeometry} material={resources.diamond} frustumCulled={false} />
    </>
  )
}

interface GlitterOverlayProps {
  phase: OverlayPhase
  animated: boolean
}

export default function GlitterOverlay({ phase, animated }: GlitterOverlayProps) {
  const [compact] = useState(() => window.matchMedia('(max-width: 768px)').matches)
  return (
    <Canvas flat dpr={[1, 2]} gl={{ alpha: true, antialias: false, depth: false }} style={{ pointerEvents: 'none' }}>
      <GlitterLayers phase={phase} animated={animated} compact={compact} />
    </Canvas>
  )
}
