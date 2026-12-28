import { $, button, t } from '../site/ui'
import { cue } from '../site/audio'
import type { Job } from './stage'
import { pond } from './pond'
import { choices, drawOne } from './draw'

type Catch = { input: string; fromSample: boolean; bag: string[]; answer: string }

export const fish: Job = {
  id: 'fish',
  title: () => t('Decision pond', '钓答案'),
  hint: () => t('Give me a list. I’ll fish out one answer.', '午饭吃啥？写下选项，我来钓。'),
  preview: (c, a, time, cn) => pond(c, a, time, '', cn, '', true),
  start(s) {
    const { body, actor, zh: cn } = s
    const demo = t('Noodles\nDumplings\nTacos\nSurprise me', '牛肉面\n小笼包\n番茄炒蛋\n烤红薯')
    const data = (s.desk.get('pond') as Catch) ?? { input: demo, fromSample: true, bag: [], answer: '' }
    if (data.fromSample && !data.answer) data.input = demo
    s.desk.set('pond', data)
    body.innerHTML = `<section id="fish-setup">
 <label for="choices"><b class="job-lead">${t('What’s on the list?', '今天怎么选？')}</b></label>
 <p class="small">${t('2–24 choices, one per line. No repeats.', '写 2 至 24 个选项，每行一个，不重样。')}</p>
 <textarea aria-label="${t('Your choices', '选项')}" id="choices" rows="4" autocomplete="off" spellcheck="false"></textarea>
 <div class="fish-meta">
  <span id="option-count" role="status"></span>
  <button class="tools-link" id="empty-list"></button>
 </div>
 ${button('cast', t('Cast a line', '下竿！'), 'fish', '', 'key primary main-act')}
 </section>
 <section id="fish-wait" hidden>
  <b class="job-lead" role="status">${t('I feel a tug…', '好像有动静……')}</b>
  <button type="button" class="tools-link" id="reel">${t('Reel it in now', '直接收竿')}</button>
 </section>
 <section id="fish-catch" hidden>
  <p class="small">${t('Catch of the day', '今天就选它')}</p>
  <output id="catch" class="catch"></output>
  <p class="small" id="fish-left"></p>
  <div class="row">
    ${button('edit-list', t('Edit list', '改清单'), 'pen', '', 'key')}
    ${button('again', t('Next', '再钓'), 'fish', '', 'key primary')}
  </div>
  ${s.exports()}
 </section>`
    const setup = $('#fish-setup', body),
      wait = $('#fish-wait', body),
      result = $('#fish-catch', body)
    const input = $<HTMLTextAreaElement>('#choices', body)
    const count = $('#option-count', body),
      reset = $('#empty-list', body)
    const cast = $<HTMLButtonElement>('#cast', body),
      again = $('#again', body)
    const reel = $('#reel', body)
    let elapsed = 0,
      splash = false,
      pull = false,
      phase: 'ready' | 'casting' | 'result' = 'ready'
    input.value = data.input
    function check() {
      const { options, error, duplicate } = choices(input.value)
      cast.disabled = !!error
      count.classList.toggle('warning', !!error)
      count.textContent = error
        ? {
            few: t('Two different choices, please.', '请给两个不同的选项。'),
            long: t('24 characters max per choice.', '每项最多 24 字。'),
            many: t('Up to 24 choices.', '最多 24 项。'),
          }[error]
        : options.length +
          t(' options', ' 项') +
          (duplicate ? t(' · duplicates merged', ' · 已去重') : '')
      reset.textContent = input.value ? t('Clear', '清空') : t('Example', '填个示例')
    }
    input.oninput = () => {
      data.fromSample = false
      data.input = input.value
      check()
    }
    reset.onclick = () => {
      data.fromSample = !input.value
      data.input = input.value = data.fromSample ? demo : ''
      input.focus()
      check()
    }
    check()
    function finish(focus = true) {
      phase = 'result'
      setup.hidden = wait.hidden = true
      result.hidden = false
      $('#catch', body).textContent = data.answer
      s.canvas.setAttribute('aria-label', s.title + ' · ' + s.member.name + ' · ' + data.answer)
      const left = data.bag.length
      $('#fish-left', body).textContent = left
        ? cn
          ? '还剩 ' + left + ' 项，下一竿不重复。'
          : left + (left === 1 ? ' choice left.' : ' choices left.') + ' No repeats.'
        : t('All caught. Refill to start over.', '钓完啦！开新一轮会放回全部选项。')
      $('span', again).textContent = left ? t('Next', '再钓') : t('Refill', '新一轮')
      again.title = $('span', again).textContent!
      again.setAttribute('aria-label', again.title)
      if (focus) again.focus({ preventScroll: true })
    }
    function begin() {
      if (phase === 'casting') return
      if (!data.bag.length) {
        const { options, error } = choices(input.value)
        if (error) return
        data.bag = options
      }
      data.answer = drawOne(data.bag)
      phase = 'casting'
      elapsed = 0
      splash = pull = false
      setup.hidden = result.hidden = true
      wait.hidden = false
      s.canvas.setAttribute('aria-label', s.title + ' · ' + s.member.name)
      cue('pitch')
      if (s.reduced) finish()
      else reel.focus({ preventScroll: true })
    }
    cast.onclick = again.onclick = begin
    reel.onclick = () => {
      if (phase === 'casting') {
        elapsed = 4
        finish()
        cue('ding')
      }
    }
    $('#edit-list', body).onclick = () => {
      result.hidden = true
      setup.hidden = false
      phase = 'ready'
      data.answer = ''
      data.bag = []
      s.canvas.setAttribute('aria-label', s.title + ' · ' + s.member.name)
      check()
      input.focus()
    }
    if (data.answer) {
      elapsed = 4
      finish(false)
    }
    s.bind(
      () => {
        const selected = data.answer
        return (c, time) => pond(c, actor, time, selected, cn, s.member.name)
      },
      4.36,
      'catch'
    )
    s.loop(
      (time, dt) => {
        if (phase === 'casting') {
          elapsed += dt
          if (elapsed > 0.96 && !splash) {
            cue('pop')
            splash = true
          }
          if (elapsed > 2.63 && !pull) {
            cue('lift')
            pull = true
          }
          if (elapsed > 3.49) {
            cue('ding')
            finish()
          }
        } else if (phase === 'result') elapsed += dt
        const display =
          phase === 'ready' ? (s.reduced ? 0 : time) : Math.max(elapsed, s.reduced ? 4.36 : 0)
        s.paint(c =>
          pond(
            c,
            actor,
            s.reduced && phase === 'result' ? 4.36 : display,
            phase === 'ready' ? '' : data.answer,
            cn
          )
        )
      },
      s.reduced ? 12 : 48
    )
  },
}
