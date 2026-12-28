import { Actor } from '../engine/actor'
import type { Member } from '../engine/passport'
import { $, t, zh } from '../site/ui'
import { icon } from '../site/icons'
import { screen, Stage, run, type Desk, type Job } from './stage'
import { show } from './show'
import { night } from './night'
import type { Invitation } from './encore'
import { fish } from './fish'
import { delivery } from './delivery'

type CounterJob = 'cart' | 'pack'
const openings: Omit<Job, 'start'>[] = [
  {
    id: 'cart',
    title: () => t('Cart courier', '购物车搬运工'),
    hint: () => t('Tap a snack. I’ll carry it to the cart.', '点份零食，我来扛进购物车。'),
    preview: (c, a, t) => delivery(c, a, t, false),
  },
  {
    id: 'pack',
    title: () => t('Photo packer', '照片打包员'),
    hint: () => t('I shrink your photo right here on this device.', '照片太大？我在本机帮你压。'),
    preview: (c, a, t) => delivery(c, a, t, true),
  },
  night,
]
export function hall(
  member: Member,
  desk: Desk,
  id = 'jobs',
  envelope?: { sender: Member; play: Invitation },
  onShift?: (role: CounterJob) => void
) {
  // Keep imported rehearsals and challenges away from drafts on the local desk.
  if (envelope) {
    desk = new Map()
    const { sender, play } = envelope
    if (play.job === 'show') desk.set('reel', { text: play.text, take: play.take, understudy: sender })
    else desk.set('night', { index: play.index, strokes: [], won: false, best: {}, target: play })
  }
  const start = (job: Job) =>
    job.start(
      new Stage(
        member,
        desk,
        job,
        job === night && onShift && !envelope
          ? () => hall(member, desk, 'jobs', undefined, onShift)
          : undefined
      )
    )
  if (id === 'daily') {
    desk.set('date-active', true)
    id = 'night'
  }
  const direct = [fish, night, show].find(job => job.id === id)
  if (direct) {
    start(direct)
    return
  }
  if (!onShift) return
  const actor = new Actor(member.drawing)
  const { signal, end, root, d } = screen(
    t('New jobs', '新工作'),
    `<div class="sheet">
 <div class="listing">${openings
   .map(
     job => `<button type="button" id="try-${job.id}" class="opening">
 <canvas width="420" height="420" aria-hidden="true"></canvas>
 <span><b>${job.title()}</b><span>${job.hint()}</span></span>${icon('arrow', 20)}</button>`
   )
   .join('')}</div>
 </div>`,
    'hall'
  )
  const scenes = openings.map((job, i) => {
    const b = $('#try-' + job.id, root)
    b.onclick = () => {
      end()
      if (job.id === 'cart' || job.id === 'pack') {
        d.close()
        onShift(job.id)
        $('#end-shift').focus({ preventScroll: true })
      } else start(night)
    }
    const c = $<HTMLCanvasElement>('canvas', b).getContext('2d')!
    return (time: number) => {
      c.save()
      c.scale(420 / 480, 420 / 480)
      job.preview(c, actor, time + i * 0.5, zh)
      c.restore()
    }
  })
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) scenes.forEach(f => f(0))
  else run(signal, 15, time => scenes.forEach(f => f(time)))
}
