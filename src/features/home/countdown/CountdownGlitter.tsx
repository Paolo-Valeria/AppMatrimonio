import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { ShaderMaterial, Vector2, type Mesh } from 'three'
import { GLITTER_GLSL } from '../../splash/scene/effects/glitter'
import { useDisposables } from '../../splash/scene/useDisposables'

/*
 * Living glitter behind the countdown: a dense bed of blue grains (with a few
 * pearl-white ones) on a deep midnight-blue ground, glints that flash as the light drifts (and faster while the
 * guest scrolls), plus soft out-of-focus bokeh. One full-screen fragment shader.
 * The canvas only renders while the band is on screen.
 */

const fragmentShader = /* glsl */ `
  ${GLITTER_GLSL}
  uniform vec2 uResolution;
  uniform float uDpr;
  uniform float uTime;
  uniform float uScroll;

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    // Midnight-blue ground, a touch lighter at the centre.
    float centre = length((uv - vec2(0.5, 0.55)) * vec2(1.0, 1.4));
    vec3 color = mix(vec3(0.05, 0.14, 0.38), vec3(0.01, 0.04, 0.14), smoothstep(0.0, 0.9, centre));

    // Light drifts with time and with the page scroll: scrolling makes the glitter flash.
    vec3 light = glitterLight(uTime + uScroll * 2.5);
    vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));

    // Grains: ~3 px gold flecks with their own facet.
    vec2 grid = gl_FragCoord.xy / (3.2 * uDpr);
    vec2 cell = floor(grid);
    float sparkle = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 id = cell + vec2(float(i), float(j));
        vec4 h = hash42(id);
        float d = length(grid - (id + 0.5 + (h.xy - 0.5) * 0.6));
        if (i == 0 && j == 0) {
          // Blue flecks, from sapphire to ice blue, a few pearl white; some cells left empty.
          vec3 blue = mix(vec3(0.16, 0.34, 0.85), vec3(0.62, 0.78, 1.0), fract(h.w * 5.0));
          vec3 fleck = h.w > 0.87 ? vec3(0.94, 0.96, 1.0) : blue;
          float filled = step(0.22, fract(h.z * 7.0));
          color = mix(color, fleck, smoothstep(0.5, 0.12, d) * (0.45 + 0.45 * h.z) * filled);
        }
        vec3 normal = normalize(vec3((h.zw - 0.5) * 1.5, 1.0));
        normal.xy += 0.05 * sin(uTime * (0.7 + h.x) + h.y * 30.0);
        float glint = facetGlint(normalize(normal), halfway, 150.0);
        sparkle += glint * (smoothstep(0.45, 0.0, d) * 2.2 + exp(-d * d * 1.2) * 0.8);
      }
    }
    color = mix(color, vec3(0.95, 0.97, 1.0), clamp(sparkle, 0.0, 1.0));

    // Bokeh: large soft discs drifting slowly.
    vec2 bokehGrid = (gl_FragCoord.xy / uDpr + vec2(uTime * 6.0, uTime * 3.0)) / 90.0;
    vec2 bokehCell = floor(bokehGrid);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 id = bokehCell + vec2(float(i), float(j));
        vec4 h = hash42(id + 71.0);
        if (h.w > 0.35) continue;
        float d = length(bokehGrid - (id + 0.5 + (h.xy - 0.5) * 0.8)) / (0.18 + 0.3 * h.z);
        float pulse = 0.55 + 0.45 * sin(uTime * (0.6 + h.x) + h.y * 20.0);
        float disc = smoothstep(1.0, 0.82, d) * (0.6 + 0.4 * smoothstep(0.55, 0.95, d));
        color += mix(vec3(0.45, 0.62, 1.0), vec3(0.9, 0.94, 1.0), step(0.2, h.w)) * disc * pulse * 0.17;
      }
    }

    gl_FragColor = vec4(color, 1.0);
  }
`

const vertexShader = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const STILL_TIME = 5

function GlitterPlane({ animated }: { animated: boolean }) {
  const { material } = useDisposables(() => ({
    material: new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uResolution: { value: new Vector2(1, 1) },
        uDpr: { value: 1 },
        uTime: { value: 0 },
        uScroll: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    }),
  }))
  const quad = useRef<Mesh>(null)
  const buffer = useRef(new Vector2())
  const scroll = useRef(0)

  useFrame(({ clock, gl }, delta) => {
    if (!quad.current) return
    const { uniforms } = quad.current.material as ShaderMaterial
    const target = animated ? window.scrollY / window.innerHeight : 0
    scroll.current += (target - scroll.current) * (1 - Math.exp(-delta * 5))
    uniforms.uTime.value = animated ? clock.elapsedTime : STILL_TIME
    uniforms.uScroll.value = scroll.current
    uniforms.uDpr.value = gl.getPixelRatio()
    uniforms.uResolution.value.copy(gl.getDrawingBufferSize(buffer.current))
  })

  return (
    <mesh ref={quad} material={material} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}

export default function CountdownGlitter({ animated }: { animated: boolean }) {
  const wrapper = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  // Render only while on screen: no GPU work (or battery) spent off-screen.
  useEffect(() => {
    const element = wrapper.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={wrapper} style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        flat
        dpr={[1, 1.5]}
        frameloop={visible && animated ? 'always' : 'demand'}
        gl={{ antialias: false, depth: false }}
        style={{ pointerEvents: 'none' }}
      >
        <GlitterPlane animated={animated} />
      </Canvas>
    </div>
  )
}
