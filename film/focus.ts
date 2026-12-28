/** Camera for the focus sequence. Coordinates are in film pixels unless a
 * function draws inside the 600-unit companion stage. The stage is shared
 * with the timer window. The framing, cursor and paper keyboard are props. */
import type { Actor } from '../src/engine/actor'
import { digits } from '../src/companion/clock'
import { sketch } from '../src/companion/stage'
import { souvenir } from '../src/companion/postcard'
import { samples } from '../src/engine/samples'
import { BLUE, RED, GOLD, INK, GREEN } from '../src/engine/types'
import {
  c,
  at,
  fade,
  shape,
  line,
  rect,
  dot,
  type,
  note,
  desk,
  paper,
  grid,
  tape,
  shine,
  rays,
  burst,
  confetti,
  pencil,
  hand,
  clickRing,
  mix,
  slide,
  ramp,
  bump,
  pop,
  hit,
  clamp,
  noise,
  sin,
  PI,
  PAPER,
  SUNNY,
} from './paper'
import { cuts } from './timing.mjs'
type Marks = typeof cuts.trailer.mark

function iconClock(x: number, y: number, size: number, t: number, color = INK) {
  at(x, y, 0, size / 100, () => {
    dot(0, 0, 44, '', 9, color)
    line('M-13 -58L13-58M33-45L47-31', 9, color)
    at(0, 0, t * PI * 2, 1, () => line('M0 0V-28', 8, color))
    dot(0, 0, 6, color)
  })
}

function curlicue(x: number, y: number, angle: number, size: number, u: number) {
  if (u <= 0) return
  at(x, y, angle, size, () => {
    c.setLineDash([473 * clamp(u), 740])
    line('M0 0C20 123 244 123 171 56C123 16 35 157 296 157', 9)
    c.setLineDash([])
    at(296, 157, -0.02, pop(u - 0.72, 0.28), () => line('M-35-31L5 0L-35 29', 10))
  })
}

function pressed(t: number) {
  return bump(ramp(t, -0.075, 0.095))
}

function press(
  x: number,
  y: number,
  elapsed: number,
  size: number,
  dx: number,
  dy: number,
  span = 0.44
) {
  if (elapsed < -span || elapsed > span) return
  const enter = 1 - slide(elapsed, -span, -0.039)
  const exit = slide(elapsed, 0.077, span)
  at(x, y, 0, size, () => {
    hand(
      dx * (enter + 0.82 * exit),
      dy * enter + 330 * exit + 15 * pressed(elapsed),
      1,
      -0.22 + enter * 0.27,
      pressed(elapsed)
    )
    clickRing(0, 0, elapsed)
  })
}

function select(pip: Actor, t: number, T: Marks, tall: boolean, zh: boolean) {
  const nx = tall ? 521 : 514,
    ny = tall ? 1146 : 857
  const elapsed = t - T.focus,
    age = t - T.desk
  const px = tall ? 522 : 1351,
    py = tall ? 1367 : 637
  const reach = pressed(elapsed)
  const anticipation = bump(ramp(age, 0, 0.38))
  const hop = bump(ramp(age, 0.18, 0.59))
  const lean = slide(age, 0.08, 0.4)
  const size = tall ? 502 : 511
  if (!tall) {
    note(zh ? '陪我上会儿班？' : 'Keep me company?', 1325, 302, zh ? 101 : 86, INK, -0.068)
    curlicue(1150, 390, -0.036, 0.62, slide(age, 0.11, 0.59))
  } else {
    note(zh ? '陪我一会儿？' : 'Keep me company?', 517, 322, zh ? 104 : 87, INK, -0.055)
    curlicue(201, 409, -0.32, 0.57, slide(age, 0.08, 0.42))
  }
  pip.paint(c, {
    x: nx,
    y: ny,
    time: t,
    size,
    mood: age < 0.14 ? 'proud' : 'curious',
    gaze: [tall ? 0.22 : 0.93, tall ? 0.84 : -0.14],
    squash: anticipation * 0.086 - 0.108 * hop + 0.11 * hit(age - 0.59),
    tilt: -0.123 * anticipation + 0.11 * lean,
    lift: 88 * hop,
  })
  const tw = tall ? 715 : 728,
    k = pop(age + 0.044, 0.33)
  at(px, py + reach * 13, 0, k, () => {
    rect(0, 14 * (1 - reach), tw, 164, 39, INK, 9)
    rect(0, 0, tw, 164, 39, SUNNY, 9)
    iconClock(-253, 1, 77, slide(age, 0.12, 0.82))
    type(zh ? '专注搭子' : 'Focus buddy', 59, 1, zh ? 98 : 79, INK, '1000 Nunito')
  })
  if (!tall) {
    rays(px + tw / 2 + 26, py - 83, 90 * k, -0.16)
    shine(nx - 364, ny - 626, 51 * k, -0.06)
    shine(nx - 413, ny - 536, 28 * k, 0.08)
  }
  press(px + (tall ? 86 : 180), py + 18, elapsed, 1.25, tall ? 295 : 414, 235, tall ? 0.33 : 0.58)
}

function studio(x: number, y: number, w: number, h: number, z: number, angle: number) {
  at(x, y, angle, z, () => {
    rect(10, 17, w, h, 36, INK, 8)
    rect(0, 0, w, h, 36, PAPER, 8)
    c.save()
    c.beginPath()
    c.roundRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 32)
    c.clip()
    grid(-w / 2 + 5, -h / 2 + 75, w, h, 52)
    rect(0, -h / 2 + 51, w + 10, 109, 0, 'white', 7)
    type('DoodleShift', -w / 2 + 44, -h / 2 + 54, 62, INK, '700 Fredoka', 'left', -0.044)
    dot(w / 2 - 62, -h / 2 + 54, 31, RED, 5)
    at(w / 2 - 62, -h / 2 + 54, 0, 1, () => line('M-11-11L11 11M11-11L-11 11', 7))
    const x = -w / 2 + 95,
      y = h / 2 - 83
    rect(x + 160, y, 413, 95, 32, PAPER, 7)
    ;[INK, BLUE, RED, GOLD, GREEN].forEach((color, i) => dot(x + i * 78, y, 25, color, 3))
    pencil(-w * 0.332, 80, -0.475, 0.795)
    c.restore()
  })
}

function slab(x: number, y: number, w: number, h: number) {
  rect(x + 6, y + 11, w, h, 33, INK, 5)
  rect(x, y, w, h, 33, PAPER, 5)
}
function tinyButton(x: number, y: number, w: number, label: string, press: number, z: number) {
  at(x, y + 6 * press, 0, z, () => {
    rect(0, 6 * (1 - press), w, 68, 20, INK, 4)
    rect(0, 0, w, 68, 20, BLUE, 4)
    type(label, 0, -1, 35, 'white', '1000 Nunito')
  })
}

function pocket(
  pip: Actor,
  t: number,
  progress: number,
  active: boolean,
  zh: boolean,
  dt = 10,
  accelerated = false
) {
  slab(0, 0, 648, 505)
  const label = digits(Math.round(30000 * (1 - progress)))
  fade(0.5, () => grid(-288, -137, 587, 275, 27))
  at(-300, -149, 0, 1, () => sketch(c, pip, t, progress, 0, 0, zh))
  if (active) {
    iconClock(-157, -188, 43, progress)
    type(label, 0, -188, 76, INK, '1000 Nunito', 'center', 0.017)
    if (accelerated)
      at(169, -190, 0, 1, () => {
        for (let j = 0; j < 2; j++)
          at(j * 27, 0, 0, 1, () => shape('M-12-17L10 0L-12 17Z', BLUE, 5, BLUE))
      })
    rect(0, 186, 538, 18, 9, '#e0dece', 3)
    if (progress > 0.017) rect(-269 + 269 * progress, 186, 538 * progress, 18, 9, BLUE)
  } else {
    type('DoodleShift', -292, -187, 32, INK, '700 Fredoka', 'left', -0.045)
    type('Pip', 264, -187, 39, BLUE, '700 Fredoka', 'right')
    iconClock(-91, -190, 32, 0)
    type(zh ? '专注搭子' : 'Focus buddy', 53, -187, zh ? 43 : 36)
    rect(-119, 188, 188, 68, 20, 'white', 4)
    type(zh ? '30 秒' : '30s', -130, 188, zh ? 33 : 37, INK, '1000 Nunito')
    line('M-70 185l7 7 7-7', 4)
    tinyButton(115, 188, 205, zh ? '开始' : 'Start', pressed(dt), 1)
  }
}

// The keyboard is a visual suggestion of work, not a second application.
// Two alternating fingertips follow key travel and the page advances.
function workSheet(elapsed: number, tall: boolean) {
  const tempo = tall ? 11 : 7
  const u = elapsed * tempo
  const index = Math.floor(u)
  const tap = bump(u - index)
  const target = (i: number) => [
    (i % 2) * (3 + Math.floor(noise(i) * 2)) + Math.floor(noise(i + 9) * 3),
    Math.floor(noise(i + 23) * 3),
  ]
  const [j, k] = target(index)
  if (!tall)
    at(-39, -87, -0.048, 1, () => {
      rect(5, 7, 678, 457, 29, INK, 6)
      rect(0, 0, 678, 457, 29, '#fffef8', 6)
      tape(-86, -232, 221, 0.094, '#f9df6fce')
      line('M-237-190V218', 3, '#ff8e86')
      const end = clamp(elapsed / 2.69) * 4
      for (let r = 0; r < 4; r++) {
        const y = (r - 1.5) * 76
        const amount = clamp(end - r)
        line('M-321 ' + (y + 25) + 'H327', 2, '#b9d1ed')
        if (amount === 1) {
          at(-284, y, 0, 1, () => line('M-15-1L-4 13 18-18', 10, GREEN))
        } else if (amount === 0) continue
        const p = new Path2D()
        const width = [453, 352, 472, 264][r]
        p.moveTo(-191, y)
        for (let n = 0; n < width * amount; n += 9)
          p.lineTo(-191 + n, y + 7 * sin(n * 0.17) + 4 * noise(n + r))
        shape(p, '', 9, INK)
        if (amount < 1) rect(-180 + width * amount, y, 7, 43, 2, BLUE)
      }
    })
  at(0, tall ? 0 : 179, 0.032, 1, () => {
    rect(0, 14, 761, 273, 43, INK, 8)
    rect(0, 0, 761, 273, 43, '#d9e4ff', 8)
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 8; col++) {
        const key = col === j && row === k
        const x = (col - 3.5) * 90,
          y = (row - 1) * 78
        rect(x, y + 9, 74, 63, 14, INK, 4)
        rect(x, y + (key ? 10 * tap : 0), 74, 63, 14, key ? SUNNY : PAPER, 4)
        line('M' + (x - 16) + ' ' + (y - 11 + (key ? 10 * tap : 0)) + 'h19', 6, '#898596')
      }
    }
    for (let side = 0; side < 2; side++) {
      const n = index - (index % 2 === side ? 0 : 1)
      const [px, py] = target(n),
        [ax, ay] = target(n + 2)
      const next = slide(u - n, 0.27, 1.87)
      const p = bump(ramp(u - n, 0.17, 1.97))
      const fx = mix(px, ax, next),
        fy = mix(py, ay, next)
      at((fx - 3.5) * 90, (fy - 1) * 78 - 67 * p, 0, 1, () => {
        if (!side) c.scale(-1, 1)
        hand(0, 0, 1.15, -0.19 - 0.16 * p, index === n ? tap : 0)
      })
    }
  })
}

function writing(t: number, T: Marks, tall: boolean, zh: boolean) {
  const u = t - T.type,
    nx = tall ? 511 : 523,
    ny = tall ? 1380 : 614
  at(nx, ny + 318 * (1 - pop(u, 0.34)), 0, tall ? 0.94 : 1, () => workSheet(u, tall))
  if (!tall)
    at(nx, 147, -0.054, pop(u, 0.29), () => type(zh ? '我在赶稿。' : 'I got to work.', 0, 0, 95))
}

// At the start and at the last three ticks, one second of film is one
// second of timer. The accelerated portion has a double arrow in the UI.
export function clockProgress(t: number, T: Marks) {
  const last = T.bell - T.wait
  const before = Math.min(T.type - T.start, Math.max(0, t - T.start))
  if (t < T.type) return before / 30
  if (t >= T.wait) return clamp(1 - (T.bell - t) / 30)
  return mix(before / 30, 1 - last / 30, ramp(t, T.type, T.wait))
}

function office(t: number, T: Marks, pip: Actor, tall: boolean, zh: boolean, w: number, h: number) {
  const popup = t - T.window
  const step = slide(t, T.start + 0.085, T.start + (tall ? 0.318 : 0.82))
  const turn = slide(t, T.close + 0.032, T.close + (tall ? 0.34 : 0.49))
  const switchDesk = slide(t, T.type - 0.22, T.type + 0.11)
  const long = slide(t, T.stays, T.type - 0.05)
  desk(w, h, '#ffdb59')
  if (switchDesk > 0) fade(switchDesk, () => desk(w, h, '#9ae0cd'))
  const dw = tall ? 835 : 893,
    dh = tall ? 699 : 701
  const creatorX = tall ? 473 : 512,
    creatorY = tall ? 817 : 590
  const panelX = mix(tall ? 529 : 1048, tall ? 515 : 1414, step) - long * (tall ? 0 : 28)
  const panelY = mix(tall ? 1040 : 548, tall ? 1101 : 590, step) - long * (tall ? 343 : 12)
  const zoom = mix(tall ? 1.422 : 1.712, tall ? 1.422 : 1.29, step)
  const born = pop(popup, tall ? 0.267 : 0.38)
  if (turn < 1) studio(creatorX, creatorY + 180 * turn, dw, dh, 1 - turn, -0.026 + 0.143 * turn)
  const tx = tall ? 516 : 539
  if (t >= T.type) writing(t, T, tall, zh)
  else if (t >= T.stays) {
    const q = t - T.stays
    const lift = tall ? 45 : 0
    at(tx, (tall ? 290 : 424) + lift, -0.065, pop(q, 0.367), () => {
      type(zh ? '它还在。' : 'Pip stayed.', zh ? 32 : 0, 0, tall ? 118 : 141)
      line('M-220 89Q0 71 210 91M-89 108Q16 102 91 105', 11, BLUE)
    })
    if (!tall) curlicue(450, 602, 0, 1.35, slide(q, 0.17, 0.67))
  } else if (t > T.start + 0.13) {
    const q = t - (T.start + (tall ? 0.194 : 0.58))
    at(tall ? 500 : 535, tall ? 290 : 138, -0.057, pop(q, 0.283), () => {
      type(
        zh
          ? tall
            ? '网页关了。'
            : '我把画室关了。'
          : tall
            ? 'I closed the tab.'
            : 'I closed the studio.',
        zh ? 25 : 0,
        0,
        tall ? 88 : 85
      )
    })
  }
  at(panelX, panelY, 0.018 - 0.028 * step, zoom * born, () => {
    pocket(pip, t, clockProgress(t, T), t >= T.start + 0.065, zh, t - T.start, t >= T.type)
  })
  const closeX = creatorX + dw / 2 - 72,
    closeY = creatorY - dh / 2 + 44
  if (t > T.start + (tall ? 0.29 : 0.51) && t <= T.close + 0.5) {
    const a = pop(t - T.start - (tall ? 0.27 : 0.47), tall ? 0.29 : 0.38) * (1 - turn)
    rays(closeX - 11, closeY - 53, 70 * a, -0.3)
    press(closeX, closeY, t - T.close, tall ? 1.2 : 1.105, tall ? 372 : 445, -248, tall ? 0.349 : 0.612)
  }
  if (t - T.start < 0.36)
    press(
      panelX + 115 * zoom,
      panelY + 195 * zoom,
      t - T.start,
      tall ? 1.27 : 1.21,
      502,
      281,
      tall ? 0.45 : 0.719
    )
}

// Punch in to the actual companion art at the stroke of the third tick.
// We leave the real drawing untouched and follow it with the camera.
function macro(t: number, T: Marks, pip: Actor, tall: boolean, zh: boolean, w: number, h: number) {
  const time = clockProgress(t, T)
  const flip = slide(t, T.flip, T.reveal)
  const portrait = slide(t, T.me + (tall ? 0.36 : 0.65), T.joke - 0.016)
  const pullback = tall ? slide(t, T.camera - 0.27, T.camera + 0.16) : 0
  const count = Math.ceil(T.bell - t - 0.0001)
  const impact = hit(t - T.reveal)
  const reaction = portrait * (1 - pullback)
  const hunch = clamp((t - T.snoop) / (T.wait - T.snoop))
  const center = tall ? 538 : 960
  const top = tall ? 346 : 141
  const bg = t >= T.bell ? '#ffdb59' : '#9ae0cd'
  desk(w, h, bg)
  if (hunch < 1) {
    const heading = pop(t - T.snoop, 0.33)
    fade(1 - slide(hunch, 0.915, 1), () =>
      at(center, top, -0.045, heading, () => {
        if (tall) {
          type(zh ? '画什么呢？' : 'What’s it drawing?', zh ? 37 : 0, 0, zh ? 142 : 97)
        } else {
          type(zh ? '它在画什么？' : 'What’s Pip drawing?', zh ? 47 : 0, 0, 116)
        }
      })
    )
  } else if (t < T.bell) {
    const pulse = Math.max(0, hit((T.bell - t) % 1 === 0 ? 0 : 1 - ((T.bell - t) % 1)))
    const height = tall ? 169 : 159
    at(center, top, -0.042, 1 + 0.114 * pulse, () => {
      rect(0, 10, 484, height, 65, INK, 8)
      rect(0, 0, 484, height, 65, count === 1 ? '#ff9285' : PAPER, 8)
      iconClock(-161, -1, 85, time * 30)
      type('00:0' + count, 57, -1, 94, INK, '1000 Nunito', 'center', 0.021)
      rays(270, -26, 96 * pulse, -0.11)
      rays(-286, 42, 71 * pulse, PI - 0.16)
    })
  }
  const pan = slide(t, T.wait, T.bell) * 0.115
  const q = pop(t - T.snoop, 0.4)
  const big = (tall ? 1.492 : 2.154) + pan + 0.057 * q + 0.072 * flip + 0.035 * impact
  const x = center - reaction * (tall ? 416 : 875),
    y = tall ? 966 : 657 - 89 * reaction
  // Keep the original postcard still. A slow push gives the audience time
  // to spot the matching headphones without making the drawing animate.
  const read = slide(t, T.joke, T.camera)
  const zoom = big * (1 + reaction * ((tall ? 0.872 : 0.237) + (tall ? 0.075 : 0.039) * read))
  const slip = 0.011 * sin(t * 3.7) * (1 - flip)

  if (t >= T.bell) {
    burst(center, y, tall ? 474 : 746, tall ? 484 : 376, t - T.bell, INK, 21)
    confetti(center, y, tall ? 731 : 834, t - T.reveal, 1.43)
  }
  const base = tall ? 0 : 8
  at(x, y + base + impact * 7, slip - 0.015 + 0.021 * flip, zoom, () => {
    rect(4, 8, 633, 312, 16, INK, 3)
    rect(0, 0, 633, 312, 16, PAPER, 3)
    tape(-122, -149, 125, -0.069)
    tape(187, 152, 111, 0.095)
    at(-300, -150, 0, 1, () => sketch(c, pip, t, time, flip, 0, zh))
  })
  if (t >= T.reveal - 0.03) {
    const p = pop(t - T.reveal + 0.03, 0.31)
    shine(tall ? 855 : 1671, tall ? 592 : 305, 54 * p * (1 - reaction), 0.13, PAPER)
    shine(tall ? 899 : 1727, tall ? 525 : 229, 31 * p * (1 - reaction), -0.06, PAPER)
  }
  if (t >= T.me) {
    const q = t >= T.camera ? 2 : t >= T.joke ? 1 : 0
    const words = tall
      ? zh
        ? ['它画的是我？！', '它画的是我？！', '没开摄像头。它猜的。']
        : ['It drew me?!', 'It drew me?!', 'No camera. Just a guess.']
      : zh
        ? ['它画的是我？', '', '没用摄像头，全靠它瞎猜。']
        : ['It drew me?', '', 'No camera. Just a hunch.']
    const start = q === 2 ? T.camera : q === 0 || tall ? T.me : T.joke
    const scale =
      pop(t - start, 0.236) *
      (tall ? 1 : q === 0 ? 1 - slide(portrait, 0.14, 0.64) : q === 1 ? 1 - pullback : 1)
    if (!tall && q === 1) {
      at(1478, 476, -0.071, scale, () => {
        type(zh ? '我是片' : 'I’m', zh ? 12 : 0, -64, 131)
        type(zh ? '吐司？！' : 'toast?!', zh ? 29 : 0, 130, zh ? 176 : 207, BLUE)
        line('M-242 267Q-22 246 266 268M-118 293Q20 284 82 289', 12)
        curlicue(42, -256, -3.47, 1.19, slide(t - start, 0, 0.4))
      })
    } else
      at(tall ? 519 : 960, tall ? 312 : 131, -0.055, scale, () => {
        const size = q === 2 ? (tall ? (zh ? 77 : 76) : 97) : tall ? (zh ? 112 : 132) : 117
        type(words[q], zh ? 28 : 0, 0, size)
        if (q === 2) line(tall ? 'M-235 74Q24 58 241 77' : 'M-339 71Q0 61 322 81', 10, BLUE)
      })
  }
}

// Reuse the product's exported 1200-pixel card, not a movie illustration.
const printed = new Map<boolean, HTMLCanvasElement>()
function takeaway(t: number, T: Marks, pip: Actor, zh: boolean, w: number, h: number) {
  const dt = t - T.save,
    u = t - T.camera
  const open = pop(dt - 0.046, 0.438)
  const entrance = pop(u, 0.322)
  desk(w, h, '#ffdb59')
  if (open <= 0) {
    at(511, 553, -0.047, 1.423, () => {
      rect(5, 10, 633, 312, 17, INK, 4)
      rect(0, 0, 633, 312, 17, PAPER, 4)
      at(-300, -150, 0, 1, () => sketch(c, pip, t, 1, 1, 0, zh))
    })
  } else {
    let card = printed.get(zh)
    if (!card) {
      card = souvenir({ ...samples[0], trips: 1, photos: 0, portraits: 1, boss: false }, 0, zh)
      printed.set(zh, card)
    }
    at(524, 541, -0.074 + 0.024 * slide(dt, 0, 1.7), 0.85 + 0.15 * open, () => {
      c.imageSmoothingQuality = 'high'
      c.drawImage(card, -460, -460, 920, 920)
    })
    shine(991, 871, 52 * open, 0.14, PAPER)
    shine(1032, 811, 29 * open, -0.13, PAPER)
    shine(135, 157, 51 * open, -0.15, PAPER)
    burst(493, 548, 527, 522, dt - 0.072, INK, 14)
  }
  at(1400, 394, -0.067, entrance, () => {
    type(zh ? '没用摄像头。' : 'No camera.', zh ? 28 : 0, -80, zh ? 114 : 123)
    type(zh ? '全靠它瞎猜。' : 'Just a hunch.', zh ? 28 : 0, 72, zh ? 121 : 117, BLUE)
    line('M-261 163Q-12 146 264 161M-122 185Q-9 180 166 186', 11)
  })
  tinyButton(1414, 764, 368, zh ? '保存画像' : 'Save portrait', pressed(dt), 1.77)
  press(1599, 794, dt, 1.196, 471, 112, 0.431)
  if (dt > 0) rays(1762, 692, 101 * open, 0.106)
}

export function shoot(
  pip: Actor,
  t: number,
  T: Marks,
  tall: boolean,
  zh: boolean,
  w: number,
  h: number
) {
  if (t < T.window) {
    paper(w, h)
    select(pip, t, T, tall, zh)
  } else if (t < T.snoop) office(t, T, pip, tall, zh, w, h)
  else if (!tall && t >= T.camera) takeaway(t, T, pip, zh, w, h)
  else macro(t, T, pip, tall, zh, w, h)
}
