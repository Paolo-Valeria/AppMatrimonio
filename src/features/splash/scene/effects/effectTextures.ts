import { PALETTE, createContext, toTexture } from '../paperTextures'

/** Sparkle: bright core with a golden halo. Used for dust, sparks and the seal flash. */
export function createSparkTexture() {
  const size = 128
  const ctx = createContext(size, size)
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255, 255, 250, 1)')
  gradient.addColorStop(0.18, 'rgba(255, 238, 196, 0.95)')
  gradient.addColorStop(0.45, 'rgba(214, 178, 108, 0.45)')
  gradient.addColorStop(1, 'rgba(197, 160, 89, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return toTexture(ctx)
}

/** Warm light, used for the glow rising from inside the envelope and behind the monogram. */
export function createGlowTexture() {
  const size = 512
  const ctx = createContext(size, size)
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255, 250, 235, 1)')
  gradient.addColorStop(0.35, 'rgba(255, 236, 190, 0.7)')
  gradient.addColorStop(0.7, 'rgba(240, 210, 150, 0.22)')
  gradient.addColorStop(1, 'rgba(225, 203, 165, 0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return toTexture(ctx)
}

/** Diagonal band of light that sweeps across the closed envelope (satin sheen). */
export function createSheenTexture() {
  const size = 512
  const ctx = createContext(size, size)
  const band = ctx.createLinearGradient(0, 0, size, size * 0.45)
  band.addColorStop(0.38, 'rgba(255, 255, 255, 0)')
  band.addColorStop(0.47, 'rgba(255, 252, 240, 0.35)')
  band.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)')
  band.addColorStop(0.53, 'rgba(255, 252, 240, 0.35)')
  band.addColorStop(0.62, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = band
  ctx.fillRect(0, 0, size, size)
  return toTexture(ctx)
}

/** Lotus-like petal: ivory to champagne with a fine gold edge. */
export function createPetalTexture() {
  const width = 128
  const height = 256
  const ctx = createContext(width, height)
  const fill = ctx.createLinearGradient(0, 0, 0, height)
  fill.addColorStop(0, PALETTE.ivory)
  fill.addColorStop(0.6, PALETTE.champagne)
  fill.addColorStop(1, PALETTE.champagneGold)

  ctx.beginPath()
  ctx.moveTo(width / 2, 6)
  ctx.bezierCurveTo(width * 0.98, height * 0.3, width * 0.92, height * 0.78, width / 2, height - 6)
  ctx.bezierCurveTo(width * 0.08, height * 0.78, width * 0.02, height * 0.3, width / 2, 6)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.7)'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.strokeStyle = 'rgba(197, 160, 89, 0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(width / 2, 30)
  ctx.quadraticCurveTo(width * 0.55, height * 0.5, width / 2, height - 30)
  ctx.stroke()
  return toTexture(ctx)
}

/**
 * One golden butterfly wing (forewing + hindwing). The hinge (body side) is
 * the canvas left edge at mid height; the opposite wing is the same texture mirrored.
 */
export function createWingTexture() {
  const size = 256
  const ctx = createContext(size, size)
  const mid = size / 2

  const gold = ctx.createRadialGradient(0, mid, 10, 0, mid, size)
  gold.addColorStop(0, '#F7E7BE')
  gold.addColorStop(0.45, PALETTE.gold)
  gold.addColorStop(0.85, '#A98444')
  gold.addColorStop(1, PALETTE.bronze)

  // Forewing
  ctx.beginPath()
  ctx.moveTo(4, mid - 4)
  ctx.bezierCurveTo(40, 10, 190, -6, 246, 34)
  ctx.bezierCurveTo(236, 84, 150, 118, 4, mid + 2)
  ctx.closePath()
  ctx.fillStyle = gold
  ctx.fill()
  ctx.strokeStyle = PALETTE.bronze
  ctx.lineWidth = 3
  ctx.stroke()

  // Hindwing
  ctx.beginPath()
  ctx.moveTo(4, mid + 2)
  ctx.bezierCurveTo(120, 132, 196, 172, 170, 222)
  ctx.bezierCurveTo(130, 252, 50, 214, 4, mid + 10)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Veins and a pearl spot
  ctx.strokeStyle = 'rgba(138, 112, 72, 0.45)'
  ctx.lineWidth = 1.5
  for (const [x, y] of [[230, 40], [190, 70], [140, 98], [150, 196], [110, 210]]) {
    ctx.beginPath()
    ctx.moveTo(6, mid)
    ctx.quadraticCurveTo(x * 0.5, (y + mid) / 2, x, y)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(255, 249, 240, 0.85)'
  ctx.beginPath()
  ctx.arc(200, 46, 7, 0, Math.PI * 2)
  ctx.fill()

  return toTexture(ctx)
}
