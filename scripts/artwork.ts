import { sketch } from '../src/companion/stage'
import { samples } from '../src/engine/samples'
import { Actor } from '../src/engine/actor'
import { drawItem, drawFile } from '../src/engine/props'
import { BLUE, GOLD, INK, type Pose } from '../src/engine/types'
const img = document.createElement('canvas')
const c = img.getContext('2d')!
const ami = samples.map(i => new Actor(i.drawing))
const mix = (seed: number) => Math.abs((Math.sin(3980 * seed + 1951) * 1791) % 1)
const paper = '#fffdf6'
let sun: HTMLImageElement
function box(x: number, y: number, w: number, h: number, r: number, fill: string, stroke = 0) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = INK
    c.lineWidth = stroke
    c.stroke()
  }
}
function begin(w: number, h: number, bg = '#ffdc69') {
  img.width = w
  img.height = h
  c.lineJoin = c.lineCap = 'round'
  if (bg === 'transparent') return
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#a1692129'
  for (let i = 0; i < w; i += 14)
    for (let j = 0; j < h; j += 14) {
      c.beginPath()
      c.arc(i, j, 1.47, 0, Math.PI * 2)
      c.fill()
    }
}
function grid(x: number, y: number, w: number, h: number) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  c.fillStyle = '#769be434'
  for (let i = x + 23; i < x + w; i += 30) c.fillRect(i, y, 1.16, h)
  for (let j = y + 19; j < y + h; j += 30) c.fillRect(x, j, w, 1.16)
  c.restore()
}
function text(
  label: string,
  x: number,
  y: number,
  size: number,
  color = INK,
  family = 'Fredoka',
  weight = 700
) {
  c.fillStyle = color
  c.textAlign = 'center'
  c.font = weight + ' ' + size + 'px ' + family
  c.fillText(label, x, y)
}
function logo(x: number, y: number, size: number, color = INK) {
  c.save()
  c.translate(x, y)
  c.font = '700 ' + size + 'px Fredoka'
  c.letterSpacing = -0.035 * size + 'px'
  const width = c.measureText('DoodleShift').width
  c.drawImage(sun, -width / 2 - size * 0.67, -size * 0.845, size * 1.03, size * 0.99)
  text('DoodleShift', size * 0.51, 0, size, color)
  c.restore()
}
function spark(x: number, y: number, r: number, color = GOLD) {
  c.save()
  c.translate(x, y)
  c.rotate(-0.14)
  c.fillStyle = color
  c.strokeStyle = INK
  c.lineWidth = Math.max(2, r * 0.16)
  c.beginPath()
  c.moveTo(0, -r * 1.2)
  c.quadraticCurveTo(r * 0.135, -r * 0.12, r * 0.9, 0)
  c.quadraticCurveTo(r * 0.1, r * 0.15, 0, r * 1.18)
  c.quadraticCurveTo(-r * 0.1, r * 0.17, -r * 0.9, 0)
  c.quadraticCurveTo(-r * 0.13, -r * 0.12, 0, -r * 1.2)
  c.fill()
  c.stroke()
  c.restore()
}
function piece(x: number, y: number, angle: number, op: () => void) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  op()
  c.restore()
}
function tape(x: number, y: number, angle: number) {
  piece(x, y, angle, () => {
    c.globalAlpha = 0.87
    c.fillStyle = '#ff937e'
    c.beginPath()
    c.rect(-94, -20, 188, 40)
    c.fill()
    c.clip()
    c.strokeStyle = '#ffb2a3'
    c.lineWidth = 8
    for (let i = -90; i < 120; i += 19) {
      c.beginPath()
      c.moveTo(i, -20)
      c.lineTo(i - 25, 20)
      c.stroke()
    }
  })
}
function actor(n: number, x: number, y: number, size: number, pose: Partial<Pose> = {}) {
  ami[n].paint(c, { x, y, time: 1.34, size, gaze: [0.3, -0.21], ...pose })
}
export async function prepare(svg: string) {
  sun = new Image()
  sun.src = 'data:image/svg+xml;base64,' + svg
  await sun.decode()
  await Promise.all(['Fredoka', 'Kalam', 'Nunito'].map(f => document.fonts.load('700 50px ' + f)))
  await document.fonts.load('900 50px Nunito')
  await document.fonts.load(
    '400 56px ZCool',
    '我画了个搭子它也画了个我干劲十足紧张大师有点暴脾气爱做白日梦在线试玩'
  )
}
function social(zh: boolean) {
  begin(1200, 630)
  piece(600, 315, -0.023, () => {
    box(-511, -253, 1046, 542, 16, INK, 5)
    box(-522, -264, 1044, 544, 16, paper, 5)
    grid(-517, -260, 1033, 533)
    logo(0, -136, 105)
    if (zh) {
      text('我画了个搭子', -171, -58, 54, INK, 'ZCool', 400)
      piece(181, -58, -0.05, () => text('它也画了个我', 0, 0, 57, BLUE, 'ZCool', 400))
    } else {
      text('I drew a coworker.', -191, -63, 44)
      piece(204, -59, -0.05, () => text('It drew me back.', 0, 0, 47, BLUE, 'Kalam'))
    }
    c.strokeStyle = BLUE
    c.lineWidth = 5
    c.beginPath()
    c.moveTo(22, -38)
    c.quadraticCurveTo(147, -55, 332, -47)
    c.stroke()
    actor(1, -385, 223, 133, { mood: 'surprise', gaze: [0.86, -0.2], tilt: 0.1 })
    actor(2, 388, 228, 99, { mood: 'strain', carry: 1, speed: 1, stride: 0.3 })
    drawItem(c, 'toast', 388, 228 - 99 * ami[2].height, 75)
    c.save()
    c.translate(-286, -25)
    c.scale(0.97, 0.97)
    sketch(c, ami[0], 1.4, 1, 1, 0, zh)
    c.restore()
    spark(-302, 30, 26)
    spark(-275, -6, 12)
    spark(309, 156, 16)
  })
  tape(133, 86, -0.62)
  tape(1047, 551, -0.71)
}
function roster(zh: boolean) {
  begin(1440, 806, '#f9efdc')
  const captions = ami.map(
    actor =>
      ({
        eager: zh ? '干劲十足' : 'Eager beaver',
        nervous: zh ? '紧张大师' : 'Worrywart',
        grumpy: zh ? '有点暴脾气' : 'Tiny grump',
        dreamy: zh ? '爱做白日梦' : 'Daydreamer',
      })[actor.temper]
  )
  const fills = ['#e0e9ff', '#ffddcc', '#cdf2df', '#f9e5ba', '#ffeb9d', '#ffdeee']
  for (let i = 0; i < 6; i++) {
    const x = 253 + (i % 3) * 466,
      y = 208 + Math.floor(i / 3) * 388
    piece(x, y, (mix(i + 1) - 0.5) * 0.07, () => {
      box(-208, -165, 428, 350, 23, INK, 5)
      box(-214, -173, 428, 350, 23, fills[i], 5)
      c.save()
      c.translate(0, -14)
      const size = [178, 164, 121, 169, 162, 156][i]
      actor(
        i,
        0,
        100,
        size,
        [
          { wave: 0.35, mood: 'happy', time: 1.6 },
          { mood: 'surprise', tilt: 0.067 },
          { carry: 1, mood: 'angry' },
          { mood: 'sleep' },
          { mood: 'proud', stride: 0.35, speed: 0.95 },
          { mood: 'panic', lift: 32, tilt: 0.17 },
        ][i] as Partial<Pose>
      )
      if (i === 2) drawFile(c, 0, 100 - ami[i].height * size, 87)
      if (i === 4) {
        spark(109, -106, 16)
        spark(134, -72, 11)
      }
      c.restore()
      text(samples[i].name, 0, 132, 44)
      text(captions[i], 0, 163, zh ? 25 : 23, INK, zh ? 'ZCool' : 'Nunito', zh ? 400 : 820)
    })
  }
}
function playButton(zh: boolean) {
  begin(936, 222, 'transparent')
  // The button is rendered at roughly three times its display size for high-DPI screens.
  box(77, 29, 782, 170, 56, INK, 10)
  box(77, 16, 782, 170, 56, '#ffda59', 10)
  actor(0, 183, 167, 108, { wave: 0.95, mood: 'happy', tilt: -0.09, time: 1.6 })
  if (zh) {
    c.letterSpacing = '9px'
    text('在线试玩', 484, 136, 98, INK, 'ZCool', 400)
  } else {
    c.letterSpacing = '-1.5px'
    text('Play online', 477, 127, 79, INK, 'Fredoka', 680)
  }
  box(706, 46, 111, 111, 56, BLUE, 7)
  c.beginPath()
  c.moveTo(738, 101)
  c.lineTo(783, 101)
  c.moveTo(763, 79)
  c.lineTo(785, 101)
  c.lineTo(763, 123)
  c.lineWidth = 12
  c.strokeStyle = paper
  c.stroke()
  spark(38, 61, 31, '#ffda59')
  spark(888, 131, 29, '#ffda59')
  spark(911, 76, 15, paper)
}

export function render(asset: string) {
  if (asset.startsWith('wordmark')) {
    begin(1200, 245, 'transparent')
    logo(600, 178, 174, asset.endsWith('dark') ? paper : INK)
  } else if (asset.startsWith('play')) playButton(asset.endsWith('-zh'))
  else if (asset.startsWith('social')) social(asset.endsWith('-zh'))
  else if (asset.startsWith('team')) roster(asset.endsWith('-zh'))
  else if (asset === 'icon') {
    begin(512, 512, 'transparent')
    c.drawImage(sun, 0, 8, 512, 496)
  } else throw new Error('Unknown artwork')
  return img.toDataURL().split(',')[1]
}
