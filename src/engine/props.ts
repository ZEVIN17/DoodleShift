import { BLUE, INK, RED, GOLD, GREEN } from './types'

export type Item = 'toast' | 'apple' | 'cake'
type C = CanvasRenderingContext2D
const cream = '#fffcef'
function onPaper(ctx: C, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x - size / 2, y - size)
  ctx.scale(size / 100, size / 100)
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.lineWidth = 4.5
  ctx.strokeStyle = INK
  return (path: string, fill?: string, weight = 4.5, color = INK) => {
    const p = new Path2D(path)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(p)
    }
    if (weight) {
      ctx.strokeStyle = color
      ctx.lineWidth = weight
      ctx.stroke(p)
    }
  }
}
export function drawItem(ctx: C, kind: Item, x: number, y: number, size: number) {
  const line = onPaper(ctx, x, y, size)
  if (kind === 'toast') {
    line(
      'M15 49C-4 31 14 8 43 8L64 8C95 10 103 34 88 47L87 85Q86 94 78 94L23 94Q15 94 15 85Z',
      '#e48539'
    )
    line('M14 47C-3 27 13 10 40 9C69 5 94 22 78 46L77 86Q77 94 68 94H21Q14 94 14 86Z', '#ffbb5b', 3.5)
    line('M21 44C9 26 23 19 39 18C62 14 79 29 69 42L68 83L23 84Z', '#fff0be', 0)
    line('M32 43Q34 38 42 40L56 43Q61 45 59 51L54 63L31 60L28 56Z', GOLD, 2.8)
    line('M32 44L55 49L51 59L30 55ZM25 26L29 24M56 74L59 72', undefined, 2.5, cream)
  } else if (kind === 'apple') {
    line('M51 32C20 15 4 43 15 71Q27 100 50 92C72 103 94 72 88 48C84 27 71 23 51 32Z', RED)
    line('M51 36Q51 15 42 7M51 27Q58 3 79 8Q78 26 51 27Z', GREEN)
    line('M26 52Q26 43 35 41', undefined, 6, cream)
    line('M65 80L71 74M73 81L78 76', undefined, 2.5, '#c43f2d')
  } else {
    line('M8 52L90 45V88L8 94Z', '#ffbf57')
    line('M10 70L88 64V74L10 80Z', '#fc7593', 0)
    line('M7 53L57 21Q83 20 92 42L92 57Q83 66 75 55Q61 69 54 57Q44 72 31 60Q24 70 7 64Z', cream, 4)
    line('M12 53L88 43M50 21Q48 10 61 5', undefined, 3.8)
    line('M61 26C61 43 36 41 36 26C34 10 60 10 61 26Z', RED, 3.8)
    line('M44 23L46 21', undefined, 3, cream)
  }
  ctx.restore()
}
export function drawCart(ctx: C, x: number, y: number, size: number, count: number) {
  const line = onPaper(ctx, x, y, size)
  line('M24 63L19 70Q17 76 27 76H80M17 29L12 16L3 16', undefined, 5)
  line('M16 28L94 26L84 61L24 64Z', '#acc4ff')
  line('M36 29L39 62M54 29V61M74 28L70 60M21 46L88 44', undefined, 3)
  line('M8 15L3 15', undefined, 7, INK)
  for (const cx of [30, 74]) {
    const p = new Path2D()
    p.arc(cx, 87, 8, 0, Math.PI * 2)
    ctx.fillStyle = cream
    ctx.fill(p)
    ctx.lineWidth = 5
    ctx.stroke(p)
  }
  if (count > 0) {
    const p = new Path2D()
    p.arc(73, 21, 18, 0, Math.PI * 2)
    ctx.fillStyle = BLUE
    ctx.fill(p)
    ctx.lineWidth = 3
    ctx.stroke(p)
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 ' + (count > 99 ? 13 : 20) + 'px Nunito, sans-serif'
    ctx.fillText(count > 99 ? '99+' : String(count), 73, 22)
  }
  ctx.restore()
}
export function drawFile(ctx: C, x: number, y: number, size: number) {
  const line = onPaper(ctx, x, y, size)
  line('M5 22L36 22L48 34L91 34L90 89L4 89Z', GOLD)
  line('M21 60L19 12L77 10L80 73Z', cream, 3.7)
  line('M33 26L63 25M33 36L55 35', undefined, 3.5, BLUE)
  line('M5 88L13 47L96 46L90 88Z', '#ffe180')
  line('M23 61L36 61', undefined, 4.2)
  ctx.restore()
}
