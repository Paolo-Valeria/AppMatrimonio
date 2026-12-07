import { ShaderMaterial, type Texture } from 'three'
import { GLITTER_GLSL } from './glitter'

/*
 * Glitter paper: the satin backdrop covered by a dense layer of fine grains.
 * Grains live on a world-space grid, so they stay glued to the surface while the
 * camera moves, and their glints change with the viewing angle like real glitter.
 */

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = /* glsl */ `
  ${GLITTER_GLSL}
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uCell;
  uniform float uSharpness;
  varying vec2 vUv;
  varying vec3 vWorld;

  void main() {
    // Satin toned down to champagne pearl, so white glints can stand out.
    vec3 base = texture2D(uMap, vUv).rgb * vec3(0.84, 0.8, 0.75);
    vec2 grid = vWorld.xy / uCell;
    // Grains smaller than ~2 px would only shimmer as noise: fade them out.
    float detail = 1.0 - smoothstep(0.35, 0.75, length(fwidth(grid)));
    vec3 halfway = normalize(glitterLight(uTime) + normalize(cameraPosition - vWorld));

    vec2 cell = floor(grid);
    float shade = 0.0;
    float sparkle = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 id = cell + vec2(float(i), float(j));
        vec4 h = hash42(id);
        float d = length(grid - (id + 0.5 + (h.xy - 0.5) * 0.6));
        if (i == 0 && j == 0) shade = (h.z - 0.5) * smoothstep(0.48, 0.18, d);
        vec3 normal = normalize(vec3((h.zw - 0.5) * 1.5, 1.0));
        float glint = facetGlint(normal, halfway, uSharpness);
        // Tight core plus a soft bloom spilling onto neighbouring grains.
        sparkle += glint * (smoothstep(0.45, 0.0, d) * 2.4 + exp(-d * d * 1.6) * 0.7);
      }
    }

    vec3 color = base * (1.0 + shade * 0.3 * detail);
    color = mix(color, vec3(1.0, 0.97, 0.9), clamp(sparkle * detail, 0.0, 1.0));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export function createGlitterSurfaceMaterial(map: Texture) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uMap: { value: map },
      uTime: { value: 0 },
      // World units per grain: ~3 px at the resting framing.
      uCell: { value: 0.016 },
      uSharpness: { value: 170 },
    },
  })
}
