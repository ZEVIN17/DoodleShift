/** Six seconds, looping on the three jobs reachable directly from the paper. */
import { Actor } from '../src/engine/actor'
import { samples } from '../src/engine/samples'
import { sketch } from '../src/companion/stage'
import { pond } from '../src/jobs/pond'
import { act } from '../src/jobs/theatre'
import { stunt } from '../src/jobs/rehearsal'
import { type C, INK, box, smooth, label, BLUE, grid, paper } from '../src/jobs/paper'

const [pip, zig, sprout] = samples.map(m => new Actor(m.drawing))
const take = stunt()

function action(c: C, i: number, t: number, cn: boolean) {
  if (i === 0) {
    grid(c, '#fff9df', '#f2e6cd')
    box(c, 18, 112, 444, 235, 12, paper, 4)
    const progress = Math.min(1, t / 3.6)
    const flip = smooth((t - 3.65) / 0.6)
    c.save()
    c.translate(24, 124)
    c.scale(0.72, 0.72)
    sketch(c, pip, t, progress, flip, 0, cn)
    c.restore()
    label(c, cn ? '专注搭子' : 'Focus buddy', 240, 66, 39, 368, INK, 900)
    box(c, 54, 388, 372, 26, 13, paper, 3)
    box(c, 60, 394, 14 + 346 * progress, 14, 7, BLUE, 0)
  } else if (i === 1) pond(c, pip, t, cn ? '牛肉面' : 'Beef noodles', cn, 'Pip')
  else
    act(c, t < 2.64 ? pip : t < 4.54 ? zig : sprout, take, t, cn ? '口袋片场' : 'Pocket stage', 'movie')
}

export function paint(c: C, name: string, time: number) {
  const cn = name.endsWith('-zh')
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.fillStyle = '#fff7dc'
  c.fillRect(0, 0, 900, 300)
  for (const [i, start] of [4.58, 4.04, 3.19].entries()) {
    const x = 10 + i * 300
    box(c, x + 2, 12, 278, 278, 14, INK, 3)
    c.save()
    c.beginPath()
    c.roundRect(x, 8, 278, 278, 14)
    c.clip()
    c.translate(x, 8)
    c.scale(278 / 480, 278 / 480)
    action(c, i, (time + start) % 6, cn)
    c.restore()
    box(c, x, 8, 278, 278, 14, 'transparent', 3)
  }
  c.restore()
}
