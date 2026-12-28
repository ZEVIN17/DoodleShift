import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { pathToFileURL } from 'node:url'
import { readFile, writeFile } from 'node:fs/promises'

async function audit(p) {
  const { violations } = await new AxeBuilder({ page: p }).analyze()
  expect(
    violations
      .filter(v => ['serious', 'critical'].includes(v.impact))
      .map(v => [v.id, v.nodes.map(n => n.target)])
  ).toEqual([])
}
async function firstShift(p, job, lang = 'zh') {
  await p.goto('/?lang=' + lang)
  await p.click('#bring')
  if (job === 'night') await p.click('#openings')
  await p.click('#try-' + job)
}
async function fit(p) {
  const extra = await p
    .locator('#modal')
    .evaluate(d =>
      Math.max(
        d.scrollWidth - d.clientWidth,
        d.scrollHeight - d.clientHeight,
        document.documentElement.scrollWidth - window.innerWidth
      )
    )
  expect(extra).toBeLessThanOrEqual(2)
}
async function gift(p, kind, filename) {
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('#job-' + kind)])
  const path = test.info().outputPath(filename + '.' + kind)
  await file.saveAs(path)
  const data = await readFile(path)
  if (kind === 'gif') {
    expect(data.subarray(0, 6).toString()).toBe('GIF89a')
    expect([data.readUInt16LE(6), data.readUInt16LE(8)]).toEqual([480, 480])
    expect(data.toString('latin1').match(/\x21\xf9\x04.[\x06\x07]\x00.\x00/gs)).toHaveLength(90)
  } else {
    expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([1200, 1200])
    expect(data.includes('DoodleShift\0v1.')).toBeTruthy()
  }
  return { data, path }
}

test('the angler returns a real choice and leaves the list out of its printable ID', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await firstShift(page, 'fish')
  await page.fill('#choices', 'red rice\nblue pears\ncitrus ice')
  await page.click('#cast')
  await expect(page.locator('#fish-wait')).toBeVisible()
  await expect(page.locator('#catch')).toBeVisible()
  const outcome = await page.innerText('#catch')
  expect(['red rice', 'blue pears', 'citrus ice']).toContain(outcome)
  const { path, data } = await gift(page, 'png', 'answer')
  for (const choice of ['red rice', 'blue pears', 'citrus ice'])
    expect(data.includes(choice)).toBe(false)
  await gift(page, 'gif', 'answer')
  await page.click('#close')
  await audit(page)
  await page.click('#try-fish')
  await expect(page.locator('#catch')).toHaveText(outcome)
  await page.click('#close')
  await page.click('#crew')
  await page.setInputFiles('#scan', path)
  await expect(page.locator('#read-error')).toHaveClass('ok')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('red rice')
  expect(errors).toEqual([])
})

test('short screens, keyboard draw, edited list, reduced motion and a full nonrepeating round', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 568 })
  await firstShift(page, 'fish', 'en')
  await fit(page)
  await audit(page)
  await page.click('#empty-list')
  await expect(page.locator('#cast')).toBeDisabled()
  await page.fill('#choices', 'apple,apple')
  await expect(page.locator('#cast')).toBeDisabled()
  await page.fill('#choices', '<b>o</b>,apple，饺子\napple')
  await expect(page.locator('#option-count')).toContainText('3 options')
  await page.locator('#cast').press('Enter')
  const taken = [await page.innerText('#catch')]
  for (let i = 0; i < 2; i++) {
    await page.click('#again')
    taken.push(await page.innerText('#catch'))
  }
  expect(taken.sort()).toEqual(['<b>o</b>', 'apple', '饺子'].sort())
  await expect(page.locator('#again')).toHaveText('Refill')
  await page.setViewportSize({ width: 568, height: 320 })
  await fit(page)
  await page.click('#edit-list')
  await fit(page)
  await page.fill('#choices', 'one,two')
  await page.click('#cast')
  await expect(page.locator('#catch')).toHaveText(/^(one|two)$/)
})

async function target(p, x, y) {
  const b = await p.locator('#job-scene').boundingBox()
  return [b.x + (b.width * x) / 480, b.y + (b.height * y) / 480]
}
test('a hand-drawn route gets flown, exported and revisited after a trip to the pond', async ({
  page,
}) => {
  await firstShift(page, 'night')
  await audit(page)
  await page.mouse.move(...(await target(page, 60, 335)))
  await page.mouse.down()
  for (const [x, y] of [
    [126, 207],
    [236, 135],
    [352, 184],
  ])
    await page.mouse.move(...(await target(page, x, y)), { steps: 8 })
  await page.mouse.up()
  await expect(page.locator('#job-scene')).toHaveAccessibleName(/3 \/ 3/)
  await page.click('#fly')
  await expect(page.locator('#airtime')).toBeVisible()
  await expect(page.locator('#delivery')).toContainText('最省')
  await gift(page, 'gif', 'night')
  await gift(page, 'png', 'night')
  await page.click('#jobs-back')
  await expect(page.locator('#try-cart')).toBeVisible()
  await page.click('#close')
  await page.click('#try-fish')
  await page.click('#close')
  await page.click('#openings')
  await page.click('#try-night')
  await expect(page.locator('#delivery')).toBeVisible()
  await page.click('#restart')
  await expect(page.locator('#fly')).toBeDisabled()
})
test('short screens, undo, failed flight, keyboard and assisted flights through all five towns', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 568 })
  await firstShift(page, 'night', 'en')
  const map = page.locator('#job-scene')
  await fit(page)
  await map.press('ArrowUp')
  await map.press('Backspace')
  await expect(page.locator('#fly')).toBeDisabled()
  await page.mouse.click(...(await target(page, 236, 135)))
  await map.press('Enter')
  await expect(page.locator('#flight-tip')).toContainText('Missed')
  await page.click('#turn-back')
  for (let level = 1; level <= 5; level++) {
    await expect(page.locator('#district')).toContainText(level + ' / 5')
    if (level === 2) {
      await page.setViewportSize({ width: 568, height: 320 })
      await page.mouse.click(...(await target(page, 225, 180)))
      await page.click('#fly')
      await expect(page.locator('#flight-tip')).toContainText('Zapped')
      await page.click('#clear-sky')
    }
    await page.locator('#pilot').press('Enter')
    await fit(page)
    await page.keyboard.press('Enter')
    await expect(page.locator('#delivery')).toContainText('Best')
    await fit(page)
    await page.locator('#next-town').press('Enter')
  }
  await expect(page.locator('#district')).toHaveText(/1 \/ 5/)
})

test('direct a five-second take, swap the actor, pick a frame, export and re-open the cast member', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await firstShift(page, 'show')
  await audit(page)
  await page.fill('#line', '去月球吃面🍜')
  const canvas = page.locator('#job-scene')
  await page.mouse.move(...(await target(page, 230, 335)))
  await page.mouse.down()
  await page.mouse.move(...(await target(page, 117, 168)), { steps: 12 })
  await page.waitForTimeout(182)
  await page.mouse.up()
  await expect(page.locator('#rolling')).toBeVisible()
  await page.keyboard.press('1')
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(375)
  await page.keyboard.up('ArrowRight')
  await page.click('#cue-2')
  await page.waitForTimeout(412)
  await page.click('#cue-3')
  await expect(page.locator('#position')).toBeVisible()
  await page.locator('#position').evaluate(el => {
    el.value = 1.24
    el.dispatchEvent(new Event('input'))
  })
  await expect(page.locator('#play-pause')).toHaveAccessibleName('播放')
  const before = await canvas.evaluate(c => c.toDataURL())
  await page.click('#recast')
  await expect(canvas).toHaveAccessibleName(/Ziggy/)
  expect(await canvas.evaluate(c => c.toDataURL())).not.toBe(before)
  const { path } = await gift(page, 'png', 'take')
  await gift(page, 'gif', 'take')
  await page.click('#close')
  await page.click('#try-show')
  await expect(page.locator('#line')).toHaveValue('去月球吃面🍜')
  await expect(canvas).toHaveAccessibleName(/Ziggy/)
  await page.click('#close')
  await page.click('#crew')
  await page.setInputFiles('#scan', path)
  await expect(page.locator('.choose bdi')).toHaveText('Ziggy')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('去月球')
  expect(errors).toEqual([])
})
test('pocket stage works without dragging and holds its frame when reduced motion is requested', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await firstShift(page, 'show', 'en')
  await fit(page)
  await page.locator('#stunt').press('Enter')
  await fit(page)
  await audit(page)
  await expect(page.locator('#play-pause')).toHaveAccessibleName('Play')
  const frame = () => page.locator('#job-scene').evaluate(c => c.toDataURL())
  const still = await frame()
  await page.waitForTimeout(210)
  expect(await frame()).toEqual(still)
  await page.locator('#position').press('Home')
  expect(await frame()).not.toEqual(still)
  await page.setViewportSize({ width: 568, height: 320 })
  await fit(page)
  await page.click('#retake')
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('#timing')).toBeVisible()
  await fit(page)
  await page.keyboard.press('Escape')
  await page.click('#try-show')
  await expect(page.locator('#ready')).toBeVisible()
})

test('a second browser can replay an original PNG, swap the star, reply, and keep its unfinished drawing', async ({
  page,
  browser,
}) => {
  await firstShift(page, 'show')
  await page.selectOption('#role', { label: 'Ziggy' })
  await page.fill('#line', '冰糖 🍎! <b>')
  await page.click('#stunt')
  const { path, data } = await gift(page, 'png', 'original')
  expect(data.includes('DoodleShiftReplay\0show1.')).toBe(true)
  const guest = await browser.newPage({
    viewport: { width: 320, height: 568 },
    reducedMotion: 'reduce',
  })
  try {
    await guest.goto('/?lang=en')
    const surface = guest.locator('#stage')
    const b = await surface.boundingBox()
    await guest.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.35)
    await guest.mouse.down()
    await guest.mouse.move(b.x + b.width * 0.58, b.y + b.height * 0.68, { steps: 7 })
    await guest.mouse.up()
    // The editor flushes ink on its next frame. Compare only settled canvases.
    const scribble = () =>
      surface.evaluate(async c => {
        await new Promise(resolve =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        )
        return c.toDataURL()
      })
    const original = await scribble()
    await guest.click('#crew')
    await guest.setInputFiles('#scan', path)
    await expect(guest.locator('#again-here')).toHaveText('Play & recast')
    await guest.click('#again-here')
    await expect(guest.locator('#line')).toHaveValue('冰糖 🍎! <b>')
    await expect(guest.locator('#job-scene')).toHaveAccessibleName(/Ziggy/)
    await fit(guest)
    await guest.click('#recast')
    await expect(guest.locator('#job-scene')).toHaveAccessibleName(/My drawing/)
    const response = await gift(guest, 'png', 'castreply')
    await guest.click('#close')
    await expect(guest.locator('#bring')).toBeVisible()
    expect((await scribble()) === original).toBeTruthy()
    expect(await guest.evaluate(() => localStorage.getItem('ds.crew.2'))).toBeNull()
    await page.click('#close')
    await page.click('#crew')
    await page.setInputFiles('#scan', response.path)
    await page.click('#again-here')
    await expect(page.locator('#job-scene')).toHaveAccessibleName(/My drawing/)
    await page.click('#close')
    await page.click('#try-show')
    await expect(page.locator('#job-scene')).toHaveAccessibleName(/Ziggy/)
  } finally {
    await guest.close()
  }
})
test('challenge a friend with a verified route and beat the original fuel cost', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?lang=en#night')
  await page.mouse.click(...(await target(page, 54, 141)))
  for (const pt of [
    [126, 207],
    [236, 135],
    [352, 184],
  ])
    await page.mouse.click(...(await target(page, ...pt)))
  await page.click('#fly')
  await expect(page.locator('#delivery')).toBeVisible()
  const { path } = await gift(page, 'png', 'challenge')
  await page.click('#close')
  await page.click('#crew')
  await page.setInputFiles('#scan', path)
  await page.click('#again-here')
  await expect(page.locator('#flight-tip')).toContainText('Beat')
  await page.click('#pilot')
  await page.click('#fly')
  await expect(page.locator('#delivery')).toContainText('A tie')
  await page.click('#restart')
  for (const pt of [
    [126, 207],
    [236, 135],
    [352, 184],
  ])
    await page.mouse.click(...(await target(page, ...pt)))
  await page.click('#fly')
  await expect(page.locator('#delivery')).toContainText('You won')
})

test('encore HTML runs offline and its literal embed performs independently, preserving a busy cart', async ({
  page,
  context,
}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/?lang=zh#show')
  await page.fill('#line', '<b>安可！</b>')
  await page.selectOption('#role', { label: 'Ziggy' })
  await page.click('#stunt')
  const { data } = await gift(page, 'png', 'taught')
  async function down(id, filename) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click(id)])
    const path = test.info().outputPath(filename)
    await file.saveAs(path)
    return path
  }
  const file = await down('#ticket-html', 'ticket.html')
  await context.setOffline(true)
  const requests = []
  page.on('request', r => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  await page.goto(pathToFileURL(file).href)
  await expect(page.locator('#headline')).toHaveText('<b>安可！</b>')
  await expect(page.locator('#headline b')).toHaveCount(0)
  await page.click('#clap')
  const star = page.locator('#star')
  await expect(star).toHaveJSProperty('performing', true)
  await star.evaluate(el => el.setAttribute('paused', ''))
  const frozen = () => star.evaluate(el => el.shadowRoot.querySelector('canvas').toDataURL())
  const f = await frozen()
  await page.waitForTimeout(140)
  expect((await frozen()) === f).toBeTruthy()
  await star.evaluate(el => el.removeAttribute('paused'))
  await expect(page.locator('#bill')).toHaveText(/Ziggy.*掌声/)
  await page.click('summary')
  const snippet = await page.inputValue('#snippet')
  const script = await down('#lib', 'doodleshift.js')
  expect((await readFile(script)).equals(await readFile('public/lib/doodleshift.js'))).toBeTruthy()
  const html = test.info().outputPath('widget.html')
  await writeFile(
    html,
    '<!doctype html><meta charset="utf-8">' + snippet + '<doodle-shift id="learner"></doodle-shift>'
  )
  await page.goto(pathToFileURL(html).href)
  await page.click('#encore')
  await expect(star).toHaveJSProperty('performing', true)
  const learner = page.locator('#learner')
  const checks = await learner.evaluate(async (el, b64) => {
    const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))])
    const before = el.getAttribute('doodle')
    const accepted = await el.learn(blob)
    const same = el.getAttribute('doodle') === before
    const result = [
      accepted,
      same,
      el.perform(),
      el.perform(),
      el.deliver('cake'),
      el.performing,
      el.perform(),
      el.status.queue,
    ]
    const code = el.getAttribute('motion')
    result.push(await el.learn(new Blob(['oops'])), code === el.getAttribute('motion'))
    const stale = el.learn(blob)
    el.reset()
    result.push(await stale)
    el.setAttribute('job', 'pet')
    el.setAttribute('motion', 'x')
    result.push(el.perform())
    el.setAttribute('motion', code)
    result.push(el.perform(), el.performing)
    el.remove()
    result.push(el.performing)
    return result
  }, data.toString('base64'))
  expect(checks).toEqual([
    true,
    true,
    true,
    false,
    true,
    false,
    false,
    1,
    false,
    true,
    false,
    false,
    true,
    true,
    false,
  ])
  expect(errors).toEqual([])
  expect(requests).toEqual([])
})

test('today’s route keeps a local score and a posted copy still works on a later day', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 28, 12))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/?lang=zh#daily')
  await expect(page.locator('#district')).toHaveText('今日 · 12/28')
  await page.click('#pilot')
  const cost = await page.textContent('#flight-fuel')
  await fit(page)
  await page.click('#day-route')
  await expect(page.locator('#district')).toHaveText(/1 \/ 5/)
  await page.click('#pilot')
  await page.click('#day-route')
  await expect(page.locator('#flight-fuel')).toHaveText(cost)
  await page.click('#fly')
  await expect(page.locator('#delivery')).toContainText('最省')
  await fit(page)
  const { path } = await gift(page, 'png', 'todaysflight')
  await page.click('#next-town')
  await expect(page.locator('#fly')).toBeEnabled()
  await page.click('#close')
  await page.goto('/?lang=zh#daily')
  await page.waitForSelector('#day-route')
  await page.click('#close')
  await page.reload()
  await page.goto('/?lang=en#daily')
  await expect(page.locator('#flight-tip')).toContainText('Best')
  await page.click('#close')
  const before = await page.evaluate(() => localStorage.getItem('ds.daily.1'))
  expect(before).toMatch(/^20261228\.\d+$/)
  await page.clock.setFixedTime(new Date(2026, 11, 29, 12))
  await page.goto('/?lang=zh#daily')
  await expect(page.locator('#district')).toHaveText('今日 · 12/29')
  await page.click('#close')
  await page.click('#crew')
  await page.setInputFiles('#scan', path)
  await page.click('#again-here')
  await expect(page.locator('#district')).toHaveText('挑战 · 12/28')
  await page.click('#pilot')
  await page.click('#fly')
  await expect(page.locator('#delivery')).toContainText('平手')
  expect(await page.evaluate(() => localStorage.getItem('ds.daily.1'))).toBe(before)
})

test('three jobs are one tap away, the counter jobs and night flight have their own board', async ({
  page,
}) => {
  await page.goto('/?lang=zh')
  await page.click('#bring')
  const tools = page.locator('#job-tools button:visible')
  const order = () => tools.evaluateAll(bs => bs.map(b => b.getAttribute('aria-label')))
  const first = ['专注搭子', '钓答案', '口袋片场', '新工作']
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    expect(await order()).toEqual(first)
    const fits = await tools.evaluateAll(bs =>
      bs.every(
        b =>
          b.getBoundingClientRect().right <= innerWidth &&
          b.getBoundingClientRect().left >= 0 &&
          b.scrollWidth <= b.clientWidth + 1
      )
    )
    expect(fits).toBe(true)
  }
  for (const id of ['fish', 'show']) {
    await page.locator('#try-' + id).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('#job-scene')).toBeVisible()
    await expect(page.locator('#jobs-back')).toHaveCount(0)
    await page.click('#close')
    await expect(page.locator('#try-' + id)).toBeFocused()
  }
  for (const id of ['cart', 'pack']) {
    await page.click('#openings')
    await expect(page.locator('.listing b')).toHaveText(['购物车搬运工', '照片打包员', '点灯飞行员'])
    await audit(page)
    await page.click('#try-' + id)
    await expect(page.locator(id === 'cart' ? '#products' : '#photo')).toBeVisible()
    await expect(page.locator('#end-shift')).toBeFocused()
    await page.click('#end-shift')
    await expect(page.locator('#openings')).toBeFocused()
    await expect(page.locator('#booth')).toBeVisible()
    expect(await order()).toEqual(first)
  }
})
