import { BufferGeometry, Float32BufferAttribute, ShaderMaterial, Vector2, type WebGLRenderer } from 'three'

/*
 * Realistic glitter. A glitter grain is a tiny flat mirror: it only flashes when
 * its facet reflects the light toward the eye. Each grain gets a random facet
 * normal; a slowly moving light (and the camera, and tumbling for airborne
 * grains) makes a few of them flash at a time, like real glitter under a lamp.
 * Flashing grains draw a diamond star flare.
 */

/** Shared GLSL: hashes, moving light, facet glint. */
export const GLITTER_GLSL = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec4 hash42(vec2 p) {
    vec4 p4 = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099));
    p4 += dot(p4, p4.wzxy + 33.33);
    return fract((p4.xxyz + p4.yzzw) * p4.zywx);
  }

  /** Key light drifting slowly over the scene. */
  vec3 glitterLight(float time) {
    return normalize(vec3(0.55 * sin(time * 0.29), 0.4 * cos(time * 0.21) + 0.25, 1.0));
  }

  /** Mirror-like facet: bright only when the half vector lines up with its normal. */
  float facetGlint(vec3 normal, vec3 halfway, float sharpness) {
    return pow(max(dot(normal, halfway), 0.0), sharpness);
  }
`

/** Diamond flare drawn inside a point sprite: grain, 4 long rays, 4 short diagonals and a halo. */
const FLARE_GLSL = /* glsl */ `
  float diamondFlare(vec2 p) {
    vec2 a = abs(p);
    float cross = max(exp(-a.y * 70.0) * (1.0 - a.x * 2.0), exp(-a.x * 70.0) * (1.0 - a.y * 2.0));
    vec2 q = abs(vec2(p.x + p.y, p.x - p.y) * 0.7071);
    float diagonal = max(exp(-q.y * 90.0) * (1.0 - q.x * 3.2), exp(-q.x * 90.0) * (1.0 - q.y * 3.2)) * 0.5;
    float halo = exp(-dot(p, p) * 55.0);
    return max(max(cross, diagonal), 0.0) + halo * 0.7;
  }

  /** Gold → champagne → pearl, the grain's own body color. */
  vec3 grainTone(float tone) {
    vec3 gold = vec3(0.72, 0.54, 0.22);
    vec3 champagne = vec3(0.93, 0.83, 0.62);
    vec3 pearl = vec3(0.96, 0.95, 0.93);
    return tone < 0.5 ? mix(gold, champagne, tone * 2.0) : mix(champagne, pearl, tone * 2.0 - 1.0);
  }

  /** Faint prismatic tint of a diamond flash (dispersion). */
  vec3 flashTint(float seed) {
    vec3 prism = 0.5 + 0.5 * cos(6.2831 * (seed + vec3(0.0, 0.33, 0.67)));
    return mix(vec3(1.0, 0.98, 0.93), prism, 0.2);
  }
`

/** Fragment shader of glitter point sprites (airborne flecks and screen-space diamonds). */
export const FLECK_FRAGMENT = /* glsl */ `
  ${FLARE_GLSL}
  varying float vGlint;
  varying float vScale;
  varying float vTone;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    // The grain keeps its size while the sprite grows to make room for the flare.
    float radius = 0.5 / vScale;
    float grain = smoothstep(radius, radius * 0.35, d);
    float flare = diamondFlare(p) * vGlint;
    vec3 body = grainTone(vTone);
    float alpha = clamp(grain * (0.7 + 0.3 * vGlint) + flare, 0.0, 1.0) * vAlpha;
    if (alpha < 0.004) discard;
    vec3 color = mix(body, flashTint(vSeed), clamp(flare * 1.5 + grain * vGlint, 0.0, 1.0));
    gl_FragColor = vec4(color, alpha);
  }
`

/** Airborne flecks in the 3D scene: world-space size, tumbling facets. */
const FLECK_VERTEX = /* glsl */ `
  ${GLITTER_GLSL}
  attribute vec3 aNormal;
  attribute float aSeed;
  attribute float aSize;
  attribute float aTone;
  attribute float aAlpha;
  uniform float uTime;
  uniform float uPixelScale;
  uniform float uDpr;
  uniform float uSharpness;
  varying float vGlint;
  varying float vScale;
  varying float vTone;
  varying float vAlpha;
  varying float vSeed;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    // Tumbling: each fleck's facet wobbles at its own pace, so flashes come and go.
    vec3 wobble = vec3(
      sin(uTime * (0.8 + aSeed * 2.1) + aSeed * 40.0),
      cos(uTime * (0.7 + aSeed * 1.6) + aSeed * 17.0),
      0.0
    ) * 0.3;
    vec3 halfway = normalize(glitterLight(uTime) + vec3(0.0, 0.0, 1.0));
    float glint = facetGlint(normalize(aNormal + wobble), halfway, uSharpness);
    float scale = 1.0 + 9.0 * glint;
    float size = max(aSize * uPixelScale * projectionMatrix[1][1] / -viewPosition.z, 1.5 * uDpr);
    gl_PointSize = aAlpha > 0.001 ? size * scale : 0.0;
    vGlint = glint;
    vScale = scale;
    vTone = aTone;
    vAlpha = aAlpha;
    vSeed = aSeed;
  }
`

const random = (min: number, max: number) => min + Math.random() * (max - min)

/** Random facet normal facing the viewer, tilted up to ~45°. */
export function randomFacet(): [number, number, number] {
  const x = random(-0.75, 0.75)
  const y = random(-0.75, 0.75)
  const length = Math.hypot(x, y, 1)
  return [x / length, y / length, 1 / length]
}

/**
 * Geometry for glitter flecks. Facet, seed, size and tone are fixed per fleck;
 * position and alpha are written every frame by the owner.
 */
export function createFleckGeometry(count: number, size: { min: number; max: number }) {
  const normals = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const sizes = new Float32Array(count)
  const tones = new Float32Array(count)
  for (let index = 0; index < count; index += 1) {
    normals.set(randomFacet(), index * 3)
    seeds[index] = Math.random()
    sizes[index] = random(size.min, size.max)
    // Mostly champagne and pearl, some deeper gold grains.
    tones[index] = Math.random() < 0.3 ? random(0, 0.4) : random(0.4, 1)
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(new Float32Array(count * 3), 3))
    .setAttribute('aAlpha', new Float32BufferAttribute(new Float32Array(count), 1))
    .setAttribute('aNormal', new Float32BufferAttribute(normals, 3))
    .setAttribute('aSeed', new Float32BufferAttribute(seeds, 1))
    .setAttribute('aSize', new Float32BufferAttribute(sizes, 1))
    .setAttribute('aTone', new Float32BufferAttribute(tones, 1))
}

export function createFleckMaterial(sharpness = 260) {
  return new ShaderMaterial({
    vertexShader: FLECK_VERTEX,
    fragmentShader: FLECK_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uPixelScale: { value: 1 },
      uDpr: { value: 1 },
      uSharpness: { value: sharpness },
    },
    transparent: true,
    depthWrite: false,
  })
}

const drawingBuffer = new Vector2()

/** Per-frame uniforms: glint clock and pixels per world unit (depends on canvas size and DPR). */
export function updateFleckUniforms(material: ShaderMaterial, time: number, gl: WebGLRenderer) {
  material.uniforms.uTime.value = time
  material.uniforms.uPixelScale.value = gl.getDrawingBufferSize(drawingBuffer).y / 2
  material.uniforms.uDpr.value = gl.getPixelRatio()
}
