import { Actor } from '../engine/actor'
import { INK, BLUE, RED } from '../engine/types'
import type { Member } from '../engine/passport'
import { sketch, sitter } from './stage'

export function punchline(actor: Actor, turn: number, zh: boolean) {
  const jokes = [
    ['You look toasted.', '你烤得有点焦。'],
    ['A very busy potato.', '一颗忙得发芽的土豆。'],
    ['Now you are the coffee.', '你把自己喝成了咖啡。'],
    ['One very focused tomato.', '好一个专注的番茄。'],
    ['All that work. Still steaming.', '刚出笼的打工包。'],
    ['You have nine deadlines.', '小猫有九条截止线。'],
    ['A head full of bright ideas.', '你的点子开花了。'],
    ['Still here in spirit.', '人在工位，魂在放假。'],
  ]
  return jokes[sitter(actor, turn).kind][zh ? 1 : 0]
}
export function souvenir(member: Member, turn: number, zh: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1200
  const c = canvas.getContext('2d')!,
    actor = new Actor(member.drawing)
  c.scale(2, 2)
  c.fillStyle = '#ffdb5b'
  c.fillRect(0, 0, 600, 600)
  c.fillStyle = '#47280a20'
  for (let y = 5; y < 600; y += 12)
    for (let x = 6; x < 600; x += 12) {
      c.beginPath()
      c.arc(x, y, 1.4, 0, Math.PI * 2)
      c.fill()
    }
  for (const dy of [9, 0]) {
    c.fillStyle = dy ? INK : '#fffef6'
    c.beginPath()
    c.roundRect(23, 25 + dy, 554, 540, 26)
    c.fill()
    c.strokeStyle = INK
    c.lineWidth = 4
    c.stroke()
  }
  c.save()
  c.beginPath()
  c.rect(26, 128, 547, 279)
  c.clip()
  c.fillStyle = '#a6c0e34a'
  for (let i = 0; i < 600; i += 22) {
    c.fillRect(i, 0, 1, 600)
    c.fillRect(0, i, 600, 1)
  }
  c.restore()
  c.textAlign = 'center'
  c.fillStyle = INK
  c.font = '700 42px "Fredoka Variable",system-ui'
  c.fillText(zh ? '换我画你了！' : 'My turn to draw you!', 300, 99, 483)
  c.save()
  c.translate(40, 140)
  c.scale(0.87, 0.87)
  sketch(c, actor, 1.4, 1, 1, turn, zh)
  c.restore()
  c.font = '800 25px system-ui'
  c.fillStyle = BLUE
  c.fillText(punchline(actor, turn, zh), 300, 450, 480)
  c.strokeStyle = '#c0bdaa'
  c.lineWidth = 1.8
  c.setLineDash([7, 7])
  c.beginPath()
  c.moveTo(60, 479)
  c.lineTo(540, 479)
  c.stroke()
  c.fillStyle = INK
  c.font = '700 23px "Fredoka Variable",system-ui'
  c.textAlign = 'left'
  c.fillText('DoodleShift', 57, 530, 155)
  c.font = '800 19px system-ui'
  c.textAlign = 'right'
  c.fillText((zh ? '画师  ' : 'By  ') + member.name, 455, 529, 230)
  c.fillStyle = RED
  c.fillText('#' + String(turn + 1).padStart(2, '0'), 540, 529, 76)
  return canvas
}
