/** The camera switches to my side of the lunch table after the draw. */
import { type Actor } from '../src/engine/actor'
import { BLUE, GREEN, GOLD, INK } from '../src/engine/types'
import {
  at,
  c,
  dot,
  line,
  rect,
  shape,
  paper,
  shine,
  slide,
  bump,
  sin,
  ramp,
  hit,
  PAPER,
} from './paper'

function ellipse(x: number, y: number, rx: number, ry: number, fill: string, edge = 0) {
  at(x, y, 0, 1, () => {
    c.scale(1, ry / rx)
    dot(0, 0, rx, fill, edge)
  })
}
function noodle(d: string) {
  line(d, 11, '#b55b29')
  line(d, 7, '#ffdf80')
}
function stick(x: number, y: number, angle: number) {
  at(x, y, angle, 1, () => {
    shape('M-6 4L340 9L340 -10L-6 -4Q-12 0 -6 4Z', '#f3b456', 4)
    line('M108 0L198 0', 4, '#fff4be')
    rect(261, 0, 55, 19, 2, '#ff675a', 3)
  })
}
export function lunch(pip: Actor, t: number) {
  paper(480, 480, 25)
  const k = slide(t, 0, 0.17)
  const lift = slide(t, 0.23, 0.67),
    bite = slide(t, 0.68, 0.94)
  const u = bump(ramp(t, 0.58, 1))
  pip.paint(c, {
    x: 104,
    y: 202,
    time: t * 3,
    size: 110,
    wave: 0.12 + 0.6 * t,
    gaze: [0.84, 0.81],
    mood: 'happy',
    tilt: 0.1 * sin(7 * t),
    squash: 0.13 * hit(3 * t - 0.5),
  })
  shine(169, 69, 13 + 3 * sin(t * 12), -0.02, GOLD)
  shine(46, 88, 10, 0.18, PAPER)
  at(238, 298 + 159 * (1 - k) + 7 * hit(t * 3 - 0.52), 0, 0.91 + 0.09 * k, () => {
    ellipse(4, 119, 167, 16, '#27253526')
    rect(0, 108, 148, 24, 10, PAPER, 6)
    shape('M-192 -25Q-168 122 0 111Q158 116 192 -25Z', PAPER, 6)
    line('M-166 32Q0 111 164 32', 9, BLUE)
    for (let i = -2; i <= 2; i++) shine(55 * i, 91 - i * i * 4, 10, 0, '#ffb340', BLUE)
    ellipse(0, -28, 192, 66, INK)
    ellipse(0, -28, 185, 60, PAPER)
    ellipse(0, -25, 174, 52, '#c86932')
    for (let i = 0; i < 6; i++) {
      const y = -57 + 12 * i
      noodle(`M-116 ${y}q31 -12 65 1t68 0t64 1t57 -4`)
    }
    for (const [x, y, a] of [
      [-117, -30, -0.38],
      [-61, -48, 0.21],
      [-83, -4, -0.13],
    ])
      at(x, y, a, 1, () => {
        shape('M-32 -8L11 -18L34 -7L33 12L-16 18L-32 10Z', '#9d4331', 3.7)
        line('M-22 1L12 -6L26 -1', 5, '#ffa881')
      })
    at(105, -14, -0.28, 1, () => {
      ellipse(0, 0, 47, 30, PAPER, 5)
      ellipse(0, 0, 23, 19, GOLD, 3)
    })
    for (let i = 0; i < 15; i++)
      at(110 * sin(i * 29), -53 + 33 * sin(i * 8), i, 1, () => rect(0, 0, 7, 15, 3, GREEN, 1.8))
    for (let i = 0; i < 3; i++)
      at(-133 + 44 * i, -140 + 11 * sin(12 * t + i * 2), 0.1, 1, () => {
        line('M0 18C-26 -3 16 -13 0 -38', 12, '#41240020')
        line('M0 18C-26 -3 16 -13 0 -38', 7, 'white')
      })
    const x = 8 + 30 * lift + 64 * bite,
      y = -50 - lift * 168 - 152 * bite
    const angle = -0.35 + 0.17 * lift
    stick(x, y, angle - 0.062)
    for (let i = 0; i < 5; i++) {
      const a = x + 8 * i,
        b = y - 2 * i
      const end = Math.max(-44 - 336 * bite, b + 9)
      const sway = sin(t * 12 + i) * 27 * u
      noodle(
        `M${a} ${b} C${a + 14} ${b - 30} ${a + 28 + sway} ${b + 34} ${a + 11 + sway} ${(b + end) / 2} S${a - 17 + sway} ${end - 24} ${a + 4} ${end}`
      )
    }
    stick(x + 3, y + 9, angle + 0.05)
    if (t > 0.72) {
      shine(-149, -81, 23 * u, 0.15, GOLD)
      shine(136, -111, 15 * u, -0.13, GOLD)
    }
  })
}
