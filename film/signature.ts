import { INK } from '../src/engine/types'

// Reproduce the two original paths in public/logo.svg. This corner stays
// screen-locked while the scene underneath pans and zooms.
const sun = new Path2D(
  'M31 79Q19 89 14 81Q10 76 18 59Q2 55 4 47Q4 41 21 37Q13 22 20 17Q26 13 40 22Q45 3 54 4Q61 3 65 24Q84 14 88 22Q92 29 80 41Q98 44 98 53Q98 61 80 63Q91 80 84 85Q79 91 64 79Q57 98 48 95Q40 95 39 79Z'
)
const smile = new Path2D('M38 61Q55 74 70 55')
export function signature(ctx: CanvasRenderingContext2D, vertical: boolean) {
  ctx.save()
  ctx.translate(52, vertical ? 106 : 61)
  ctx.scale(vertical ? 1.09 : 1, vertical ? 1.09 : 1)
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.save()
  ctx.translate(0, -26)
  ctx.scale(0.52, 0.52)
  ctx.strokeStyle = '#fffdf2e8'
  ctx.lineWidth = 15
  ctx.stroke(sun)
  ctx.fillStyle = '#ffcb33'
  ctx.fill(sun)
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.stroke(sun)
  ctx.stroke(smile)
  ctx.translate(50, 50)
  ctx.rotate((-8 * Math.PI) / 180)
  ctx.fillStyle = INK
  for (const x of [-7, 12]) {
    ctx.beginPath()
    ctx.ellipse(x, -5, 4.5, 8, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.restore()
  ctx.font = '690 42px Fredoka'
  ctx.letterSpacing = '-1.15px'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.strokeStyle = '#fffdf2ed'
  ctx.lineWidth = 6
  ctx.strokeText('DoodleShift', 60, 14)
  ctx.fillStyle = '#201f25e8'
  ctx.fillText('DoodleShift', 60, 14)
  ctx.restore()
}
