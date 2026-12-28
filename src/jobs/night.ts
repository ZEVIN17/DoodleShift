import { dayKey, record, town } from './daily'
import { printRoute } from './encore'
import type { Job } from './stage'
import type { Point } from '../engine/types'
import { button, $, t } from '../site/ui'
import { cue } from '../site/audio'
import { distance, guide, nights, plan, port, tower } from './flight'
import { arrival, cover, nightFlight, travelled } from './sky'
import { clamp } from './paper'

type Log = {
  index: number
  strokes: Point[][]
  won: boolean
  best: Record<number, number>
  target?: { index: number; score: number; points: Point[] }
}
export const night: Job = {
  id: 'night',
  title: () => t('Night flight', '点灯飞行员'),
  hint: () => t('Draw my route. I’ll light up the town.', '你来画航线，我给小镇点灯。'),
  preview: cover,
  start(s) {
    const { body, canvas, actor, zh: cn } = s
    const today = dayKey()
    const original: Log = (s.desk.get('night') as Log) ?? {
      index: 0,
      strokes: [],
      won: false,
      best: {},
    }
    const todayLog: Log = (s.desk.get('night-date') as Log) ?? {
      index: today,
      strokes: [],
      won: false,
      best: {},
    }
    const dated: Log =
      todayLog.index === today ? todayLog : { index: today, strokes: [], won: false, best: {} }
    s.desk.set('night', original)
    s.desk.set('night-date', dated)
    const prior = record(today)
    if (prior) dated.best[today] = prior
    let log = s.desk.get('date-active') ? dated : original
    body.innerHTML = `<div class="neighbourhood"><b class="job-lead" id="district"></b><button class="tools-link" id="day-route"></button></div>
    <section id="chart">
      <p class="small" id="flight-tip"></p>
      <div class="flight-stats"><output id="flight-fuel"></output><button class="tools-link" id="pilot">${t('Show route', '帮我画')}</button></div>
      <div class="row">
      ${button('turn-back', t('Undo', '撤销'), 'undo', '', 'key')}
      ${button('clear-sky', t('Clear', '重画'), 'eraser', '', 'key')}</div>
      ${button('fly', t('Fly to the tower', '飞向灯塔'), 'plane', '', 'key primary main-act')}
    </section>
    <section hidden id="enroute"><p id="airtime" role="status"></p><button class="tools-link" id="land">${t('Skip flight', '直接抵达')}</button></section>
    <section hidden id="arrived"><p id="delivery" role="status"></p>
      <div class="row">${button('restart', t('Retry', '再挑战'), 'undo', '', 'key')}
      ${button('next-town', '', 'arrow', '', 'key primary')}</div>
      ${s.exports(t('Send the PNG to challenge a friend.', '发 PNG 原图给朋友，比比谁更省油。'))}
    </section>
    <span class="sr" id="flight-keys">${t('Arrow keys to extend your line. Backspace to undo. Enter to fly. Show route plots a safe course.', '方向键延伸航线，退格撤销，回车起飞。帮我画可以生成安全航线。')}</span>`
    const chart = $('#chart', body),
      air = $('#enroute', body),
      result = $('#arrived', body)
    const btn = (id: string) => $<HTMLButtonElement>('#' + id, body)
    const tip = $('#flight-tip', body),
      fuel = $('#flight-fuel', body)
    const next = btn('next-town')
    let n = town(log.index)!,
      r = plan(n, log.strokes.flat())
    let seconds: number | null = log.won ? arrival + 1 : null
    let pointer = -1,
      collected = 0,
      time = 0,
      retry = false
    const challenge = () => (log.target?.index === log.index ? log.target : undefined)
    const dailyTip = () =>
      n.day && log.best[log.index]
        ? t('Best ', '最省 ') +
          log.best[log.index] +
          t('. Collect four stars. Dodge the clouds.', '，串起四颗星，避开雷云。')
        : ''
    const prompt = () =>
      challenge()
        ? cn
          ? '用油低于 ' + challenge()!.score + '，串起星星，避开雷云！'
          : 'Collect the stars. Dodge clouds. Beat ' + challenge()!.score + ' fuel!'
        : dailyTip() ||
          (n.storms.length
            ? t(
                'Tap or draw through the stars. Avoid red clouds. We’ll fly the last stretch.',
                '点按或画线串起星星，避开红云。末段自动飞向灯塔。'
              )
            : t(
                'Tap the stars or draw through them. I’ll fly the dotted line home.',
                '点星星，或画条线串起它们。我会沿虚线飞回灯塔。'
              ))
    const issue = () =>
      ({
        star: t('Missed a star. Extend the line!', '落下一颗星！再连一段吧。'),
        fuel: t('Out of fuel. Try a shorter route.', '燃料用完啦，试试抄近路。'),
        cloud: t('Zapped! Go around the red cloud.', '被电到啦！绕开红云试试。'),
        '': prompt(),
      })[r.error]
    const scene = () => s.paint(c => nightFlight(c, actor, r, seconds, time, cn))
    function display() {
      const [en, zh] = n.title
      $('#district', body).textContent = n.day
        ? (log.target ? t('Duel · ', '挑战 · ') : t('Daily · ', '今日 · ')) + t(en, zh)
        : log.index + 1 + ' / ' + nights.length + ' · ' + t(en, zh)
      btn('day-route').hidden = !!log.target
      btn('day-route').textContent = n.day ? t('5 towns', '五关') : t('Daily', '每日一飞')
      btn('pilot').textContent = challenge() ? t('Their route', '看原航线') : t('Show route', '帮我画')
      const distance = Math.ceil(r.miles)
      const cost = t('Fuel ', '用油 ') + distance + ' / ' + n.fuel
      const note = r.count(r.end) + ' / ' + n.lights.length + t(' stars', ' 颗星')
      fuel.textContent = cost
      fuel.classList.toggle('low', distance > n.fuel)
      tip.textContent = retry ? issue() : prompt()
      tip.classList.toggle('failed', retry)
      btn('turn-back').disabled = btn('clear-sky').disabled = !log.strokes.length
      btn('fly').disabled = !log.strokes.length
      canvas.setAttribute(
        'aria-label',
        s.title + ' · ' + cost + ' · ' + note + (r.error && log.strokes.length ? ' · ' + issue() : '')
      )
      scene()
    }
    function update() {
      r = plan(n, log.strokes.flat())
      seconds = null
      retry = false
      display()
    }
    function pencil(failed = false) {
      btn('day-route').disabled = false
      air.hidden = result.hidden = true
      chart.hidden = false
      canvas.tabIndex = 0
      canvas.classList.add('plot')
      retry = failed
      if (!failed || s.reduced) seconds = null
      display()
    }
    function finish(focus = true) {
      if (r.error) {
        seconds = arrival + 0.75
        pencil(true)
        cue('fail')
        canvas.focus({ preventScroll: true })
        return
      }
      if (s.reduced) seconds = arrival + 1.25
      btn('day-route').disabled = false
      chart.hidden = air.hidden = true
      result.hidden = false
      log.won = true
      const last = log.index === nights.length - 1
      const title = n.day ? t('5 towns', '五关') : last ? t('Loop', '从头玩') : t('Next', '下一站')
      $('span', next).textContent = title
      next.title = title
      next.setAttribute('aria-label', title)
      const fuel = Math.ceil(r.miles)
      const best = (log.best[log.index] = Math.min(
        fuel,
        log.best[log.index] ?? Infinity,
        log === dated ? (record(today, fuel) ?? Infinity) : Infinity
      ))
      $('#delivery', body).textContent =
        (last ? t('All five towns lit!', '五座小镇都亮啦！') : t('Lights on!', '亮灯啦！')) +
        t(' Fuel ', ' 用油 ') +
        fuel +
        t(' · Best ', ' · 最省 ') +
        best
      const target = challenge()
      if (target) {
        const diff = target.score - fuel
        $('#delivery', body).textContent =
          (diff === 0
            ? t('A tie!', '平手！')
            : diff > 0
              ? t('You won!', '挑战成功！')
              : t('So close!', '再试试！')) +
          t(' Yours ', ' 用油 ') +
          fuel +
          t(' · Theirs ', ' · 对方 ') +
          target.score
      }
      if (focus) {
        next.focus({ preventScroll: true })
        cue(last ? 'stamp' : 'ding')
      }
      scene()
    }
    function launch() {
      if (!log.strokes.length || chart.hidden || pointer >= 0) return
      retry = false
      chart.hidden = true
      btn('day-route').disabled = true
      air.hidden = false
      canvas.tabIndex = -1
      canvas.classList.remove('plot')
      seconds = 0
      collected = 0
      cue('lift')
      $('#airtime', body).textContent = t('Off we go…', '出发啦……')
      if (s.reduced) finish()
      else btn('land').focus({ preventScroll: true })
    }
    function reset(advance: boolean) {
      if (advance) log.index = (log.index + 1) % nights.length
      log.strokes = []
      log.won = false
      n = town(log.index)!
      update()
      pencil()
      canvas.focus({ preventScroll: true })
    }
    btn('fly').onclick = launch
    function openMap() {
      n = town(log.index)!
      r = plan(n, log.strokes.flat())
      seconds = log.won ? arrival + 1 : null
      retry = false
      display()
      if (log.won) {
        canvas.tabIndex = -1
        canvas.classList.remove('plot')
        finish(false)
      } else pencil()
    }
    function switchMap() {
      if (pointer >= 0 || !air.hidden) return
      log = log === dated ? original : dated
      s.desk.set('date-active', log === dated)
      openMap()
      ;(log.won ? next : canvas).focus({ preventScroll: true })
    }
    btn('day-route').onclick = switchMap
    next.onclick = () => {
      if (n.day && log === dated) switchMap()
      else if (n.day) {
        log.index = 0
        log.target = undefined
        reset(false)
      } else reset(true)
    }
    btn('restart').onclick = () => reset(false)
    btn('land').onclick = () => {
      seconds = arrival + 1
      finish()
    }
    btn('pilot').onclick = () => {
      if (pointer >= 0) return
      log.strokes = (challenge()?.points ?? guide(n)).map(p => [p])
      update()
      cue('pen')
      btn('fly').focus({ preventScroll: true })
    }
    function undo() {
      if (pointer >= 0) return
      log.strokes.pop()
      update()
    }
    btn('turn-back').onclick = undo
    btn('clear-sky').onclick = () => {
      if (pointer < 0) reset(false)
    }
    canvas.tabIndex = -1
    canvas.setAttribute('aria-describedby', 'flight-keys')
    canvas.setAttribute('role', 'application')
    canvas.title = $('#flight-keys', body).innerText
    function bound([x, y]: Point): Point {
      return [clamp(x, 30, 450), clamp(y, 70, 383)]
    }
    function add(e: PointerEvent, first = false) {
      const pt = bound(s.point(e))
      const stroke = log.strokes.at(-1)!
      if (!first && distance(stroke.at(-1)!, pt) < 4) return
      if (r.track.length > 1500 && !first) return
      if (first) {
        const snap = [...n.lights, port, tower].find(p => distance(p, pt) < 24)
        stroke.push(snap ?? pt)
      } else stroke.push(pt)
      update()
    }
    canvas.onpointerdown = e => {
      if (chart.hidden || pointer >= 0 || e.button !== 0 || r.track.length > 1500) return
      pointer = e.pointerId
      canvas.setPointerCapture(pointer)
      log.strokes.push([])
      add(e, true)
      cue('pen')
    }
    canvas.onpointermove = e => {
      if (pointer === e.pointerId) add(e)
    }
    canvas.onpointerup = e => {
      if (pointer !== e.pointerId) return
      const stroke = log.strokes.at(-1)!
      if (stroke.length > 1 || distance(stroke[0], bound(s.point(e))) > 24) add(e)
      pointer = -1
    }
    canvas.onpointercancel = canvas.onlostpointercapture = e => {
      if (pointer === e.pointerId) pointer = -1
    }
    canvas.onkeydown = e => {
      if (chart.hidden || pointer >= 0) return
      const key = e.key
      if (key === 'Enter') launch()
      else if (key === 'Backspace' || key === 'Delete') undo()
      else if (['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(key)) {
        if (r.track.length < 1501) {
          const [x, y] = r.track.at(-2)!
          const step = e.shiftKey ? 4 : 16
          const end = bound([
            x + step * (+(key === 'ArrowRight') - +(key === 'ArrowLeft')),
            y + step * (+(key === 'ArrowDown') - +(key === 'ArrowUp')),
          ])
          if (end[0] !== x || end[1] !== y) {
            log.strokes.push([end])
            update()
          }
        }
      } else return
      e.preventDefault()
    }
    openMap()
    s.bind(
      () => {
        const saved = r
        return (c, t) => nightFlight(c, actor, saved, t, t, cn)
      },
      4.83,
      'flight',
      { extra: () => printRoute(log.index, log.strokes.flat()) }
    )
    if (!s.reduced)
      s.loop((stamp, dt) => {
        time = stamp
        if (seconds !== null) {
          seconds += dt
          if (!air.hidden) {
            const count = r.count(travelled(r, seconds))
            if (count > collected) {
              collected = count
              cue('pop')
              $('#airtime', body).textContent =
                count + ' / ' + n.lights.length + t(' stars aboard', ' 颗星登机')
            }
            if (seconds >= arrival) finish()
          } else if (retry && seconds > arrival + 1.85) seconds = null
        }
        scene()
      })
  },
}
