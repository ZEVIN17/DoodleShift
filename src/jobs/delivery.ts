import type { Actor } from '../engine/actor'
import { drawCart, drawItem } from '../engine/props'
import { type C, BLUE, GOLD, INK, box, path, grid, oval, glitter, paper, smooth } from './paper'

// The photo goes into the envelope behind the front flap.
export function folder(
  c: C,
  x: number,
  y: number,
  scale: number,
  progress: number,
  still?: () => void
) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  path(c, 'M-89 0 L-94 -134 Q-94 -144 -83 -144 H-32 L-13 -125 H80 Q90 -125 90 -115 L85 0 Z', GOLD, 5)
  c.save()
  c.translate(0, -146 + 126 * smooth(progress))
  c.rotate(-0.12 * (1 - progress))
  box(c, -68, -130, 136, 124, 6, paper, 5)
  if (still) still()
  else {
    box(c, -56, -117, 112, 84, 2, '#96e4fc', 3)
    oval(c, 27, -93, 13, 13, '#ffdb52')
    path(c, 'M-55 -49 L-22 -90 L5 -58 L24 -74 L55 -45 V-34 H-55Z', '#56d5a7', 3)
  }
  c.restore()
  path(c, 'M-89 0 L-76 -87 Q-75 -95 -67 -95 L98 -97 Q105 -97 104 -88 L90 0Z', '#ffe583', 5)
  path(c, 'M-52 -69H-21', '', 7)
  c.restore()
}

export function delivery(c: C, a: Actor, t: number, pack: boolean) {
  const step = Math.sin(t * 6.4),
    x = 140 + step * 7,
    y = 397,
    size = Math.min(177, 210 / a.height)
  grid(c, pack ? '#ffe4e8' : '#fff2bf', pack ? '#f7cfd7' : '#f3e3aa')
  path(c, 'M30 399 Q265 396 453 398 M342 414 H413 M55 411 H92', '', 4)
  const phase = (t % 3.6) / 3.6
  a.paint(c, {
    x,
    y,
    size,
    time: t,
    carry: pack ? 0 : 1,
    wave: pack ? 0.45 : 0,
    gaze: [0.75, pack ? -0.24 : -0.83],
    mood: pack ? 'happy' : 'strain',
    tilt: step * 0.04,
    speed: pack ? 0 : 1.4,
    stride: t,
    squash: pack ? 0 : 0.03,
  })
  if (pack) {
    folder(c, 340, 395, 1, Math.min(1, Math.max(0, phase * 2 - 0.5)))
    box(c, 69, 64, 342, 42, 21, paper, 5)
    box(c, 77, 72, 37 + 289 * phase, 26, 13, BLUE, 0)
    glitter(c, 216, 159, 19, paper)
  } else {
    drawItem(c, 'toast', x, y - size * a.height - 4 + step * 3, 133)
    drawCart(c, 363, 401, 185, 0)
    glitter(c, 332, 136 + step * 6, 33, GOLD)
    glitter(c, 391, 87 - step * 4, 17, paper)
    path(c, 'M239 186l18 -14 M244 201l20 -3', '', 5, INK)
  }
}
