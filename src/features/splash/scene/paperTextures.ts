import { CanvasTexture, SRGBColorSpace } from 'three'

/**
 * Procedural textures drawn on a 2D canvas: no extra downloads for paper
 * surfaces, the card layout or soft shadows.
 */

export const PALETTE = {
  ivory: '#FFF9F0',
  champagne: '#F1E5CF',
  champagneGold: '#E1CBA5',
  gold: '#C5A059',
  bronze: '#8A7048',
} as const

export function createContext(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas context unavailable')
  return ctx
}

export function toTexture(ctx: CanvasRenderingContext2D) {
  const texture = new CanvasTexture(ctx.canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Fine monochrome noise that gives flat fills a paper-like tooth. */
function addGrain(ctx: CanvasRenderingContext2D, strength: number) {
  const { width, height } = ctx.canvas
  const image = ctx.getImageData(0, 0, width, height)
  const data = image.data
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * strength
    data[i] += n
    data[i + 1] += n
    data[i + 2] += n
  }
  ctx.putImageData(image, 0, 0)
}

/** Delicate gold lattice, like the printed liner of a luxury envelope. */
function drawLinerLattice(ctx: CanvasRenderingContext2D, spacing: number) {
  const { width, height } = ctx.canvas
  ctx.save()
  ctx.strokeStyle = 'rgba(197, 160, 89, 0.22)'
  ctx.lineWidth = 1.2
  for (let offset = -height; offset < width + height; offset += spacing) {
    ctx.beginPath()
    ctx.moveTo(offset, 0)
    ctx.lineTo(offset + height, height)
    ctx.moveTo(offset, height)
    ctx.lineTo(offset + height, 0)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(197, 160, 89, 0.35)'
  for (let x = 0; x < width + spacing; x += spacing) {
    for (let y = 0; y < height + spacing; y += spacing) {
      ctx.beginPath()
      ctx.arc(x, y, 1.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

/** Inside of the envelope and inner side of the flaps: champagne liner with a gold lattice. */
export function createLinerTexture() {
  const ctx = createContext(512, 768)
  const gradient = ctx.createLinearGradient(0, 0, 512, 768)
  gradient.addColorStop(0, '#EBD9B6')
  gradient.addColorStop(0.5, PALETTE.champagne)
  gradient.addColorStop(1, '#E6D2AC')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 768)
  drawLinerLattice(ctx, 36)
  addGrain(ctx, 8)
  return toTexture(ctx)
}

/** Draws text with manual letter spacing (canvas letterSpacing is not universally supported). */
function drawSpacedText(ctx: CanvasRenderingContext2D, text: string, centerX: number, y: number, spacing: number) {
  const characters = [...text]
  const widths = characters.map((character) => ctx.measureText(character).width)
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (characters.length - 1)
  let x = centerX - total / 2
  ctx.textAlign = 'left'
  characters.forEach((character, index) => {
    ctx.fillText(character, x, y)
    x += widths[index] + spacing
  })
}

interface CardContent {
  names: string
  date: string
}

/**
 * Ivory invitation card: double gold border, names and date. The upper area
 * is left empty on purpose: the monogram is a separate mesh that "appears" there.
 * Requires the script/serif fonts to be loaded before it is called.
 */
export function createCardTexture({ names, date }: CardContent, aspect: number) {
  const width = 1024
  const height = Math.round(width / aspect)
  const ctx = createContext(width, height)

  const base = ctx.createRadialGradient(width / 2, height * 0.38, 0, width / 2, height * 0.5, height * 0.75)
  base.addColorStop(0, PALETTE.ivory)
  base.addColorStop(1, '#F8EEDC')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, width, height)
  addGrain(ctx, 6)

  const gold = ctx.createLinearGradient(0, 0, width, height)
  gold.addColorStop(0, PALETTE.gold)
  gold.addColorStop(0.5, PALETTE.champagneGold)
  gold.addColorStop(1, PALETTE.gold)
  ctx.strokeStyle = gold
  ctx.lineWidth = 5
  ctx.strokeRect(44, 44, width - 88, height - 88)
  ctx.lineWidth = 1.5
  ctx.strokeRect(62, 62, width - 124, height - 124)

  ctx.fillStyle = gold
  ctx.textBaseline = 'alphabetic'
  ctx.font = '400 132px "Pinyon Script", cursive'
  ctx.textAlign = 'center'
  ctx.fillText(names, width / 2, height * 0.73)

  ctx.fillStyle = PALETTE.bronze
  ctx.font = '400 50px "Cormorant Garamond", serif'
  drawSpacedText(ctx, date, width / 2, height * 0.82, 16)

  // Small ornament between names and date
  ctx.strokeStyle = gold
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(width / 2 - 90, height * 0.765)
  ctx.lineTo(width / 2 + 90, height * 0.765)
  ctx.stroke()

  return toTexture(ctx)
}

/** Soft drop shadow (only the blurred shadow is drawn, the shape itself is off-canvas). */
export function createShadowTexture(shapeRatio: { x: number; y: number }) {
  const width = 640
  const height = 880
  const ctx = createContext(width, height)
  const shapeWidth = width * shapeRatio.x
  const shapeHeight = height * shapeRatio.y
  const offscreen = 10_000

  ctx.shadowColor = 'rgba(38, 27, 16, 0.62)'
  ctx.shadowBlur = 46
  ctx.shadowOffsetX = offscreen
  ctx.fillStyle = '#000'
  ctx.fillRect((width - shapeWidth) / 2 - offscreen, (height - shapeHeight) / 2, shapeWidth, shapeHeight)
  return toTexture(ctx)
}

/** Satin-like surface the envelope rests on: warm center fading to champagne. */
export function createBackdropTexture() {
  const size = 1024
  const ctx = createContext(size, size)
  const gradient = ctx.createRadialGradient(size / 2, size * 0.45, 0, size / 2, size / 2, size * 0.7)
  gradient.addColorStop(0, PALETTE.ivory)
  gradient.addColorStop(0.55, '#F8EEDD')
  gradient.addColorStop(1, '#EBDCBF')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  addGrain(ctx, 5)
  return toTexture(ctx)
}
