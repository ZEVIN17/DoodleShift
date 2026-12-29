import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'

const folder = () => '.lab/v2/r3/' + test.info().project.name
async function snapshot(page, name) {
  await mkdir(folder(), { recursive: true })
  await page.screenshot({ path: folder() + '/' + name + '.png' })
}
async function save(page, button, name) {
  await mkdir(folder(), { recursive: true })
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click(button)])
  const path = folder() + '/' + name
  await dl.saveAs(path)
  const bytes = await readFile(path)
  if (name.endsWith('.gif')) {
    expect(bytes.subarray(0, 6).toString()).toBe('GIF89a')
    expect([bytes.readUInt16LE(6), bytes.readUInt16LE(8)]).toEqual([480, 480])
    const flags = bytes.toString('latin1').match(/\x21\xf9\x04.[\x06\x07]\x00.\x00/gs)
    expect(flags).toHaveLength(90)
  }
  return path
}
async function link(p) {
  await p.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async text => {
          window.publicLink = text
        },
      },
    })
  )
  await p.click('#address')
  return p.evaluate(() => window.publicLink)
}
async function openCard(page, path) {
  await page.goto('/?lang=en')
  await page.click('#crew')
  await page.setInputFiles('#scan', path)
  await expect(page.locator('#read-error')).toHaveClass('ok')
}
async function axe(page) {
  const report = await new AxeBuilder({ page }).analyze()
  expect(
    report.violations
      .filter(v => ['critical', 'serious'].includes(v.impact))
      .map(v => [v.id, v.nodes.map(n => n.target)])
  ).toEqual([])
}
const crew = p => p.evaluate(() => JSON.parse(localStorage.getItem('ds.crew.2') || '[]'))
test('two artists exchange an ID and both drawings come back together in a fresh browser', async ({
  page,
  browser,
}) => {
  await page.goto('/zh.html')
  await page.click('#shuffle')
  await page.click('#shuffle')
  await page.click('#bring')
  await page.click('#rename')
  await page.fill('#modal input', '抱抱 <3')
  await page.click('#apply')
  const original = (await crew(page))[0]
  await page.click('#share')
  const f = await save(page, '#card', 'guest.png')
  const hostBrowser = await browser.newContext({ locale: 'en-US' })
  const host = await hostBrowser.newPage()
  try {
    await host.goto('/?lang=en')
    await host.click('#bring')
    const worker = (await crew(host))[0]
    await host.click('#booth')
    await host.setInputFiles('#guest-id', {
      name: 'oops.png',
      mimeType: 'image/png',
      buffer: Buffer.from('not png'),
    })
    await expect(host.locator('#feedback')).toHaveText(/original/)
    await host.setInputFiles('#guest-id', f)
    await expect(host.locator('#show')).toHaveAttribute('aria-label', /抱抱 <3/)
    expect((await crew(host)).length).toBe(1)
    await host.waitForTimeout(2600)
    await snapshot(host, 'two')
    await axe(host)
    const path = await save(host, '#still', 'together.png')
    const bytes = await readFile(path)
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 1200])
    const url = await link(host)
    expect(new URL(url).hash.slice(1)).toBe(worker + '~' + original)
    await save(host, '#motion', 'together.gif')
    const friend = await browser.newPage()
    try {
      await friend.goto(url)
      await expect(friend.locator('#show')).toHaveAttribute('aria-label', /Pip.*抱抱/)
      expect(await crew(friend)).toEqual([])
      await openCard(friend, path)
      await expect(friend.locator('.choose')).toHaveCount(2)
      await friend.locator('.choose').first().click()
      await expect(friend.locator('#show')).toHaveAttribute('aria-label', /Pip.*抱抱/)
      await friend.click('#keep')
      expect(await crew(friend)).toEqual([worker, original])
      await friend.click('#close')
      await friend.click('#crew')
      await expect(friend.locator('.employee')).toHaveCount(2)
    } finally {
      await friend.close()
    }
  } finally {
    await hostBrowser.close()
  }
})
test('air mail, a plain-text link and original PNG replay a note without storing it with the drawing', async ({
  page,
  browser,
}) => {
  await page.goto('/zh.html')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await page.click('#bring')
  const initial = await crew(page)
  await page.click('#mail')
  await page.fill('#note', '   ')
  await expect(page.locator('#still')).toBeDisabled()
  await page.fill('#note', '米'.repeat(70))
  expect((await page.inputValue('#note')).length).toBe(48)
  const note = '“下班啦” ~!%: 🍐 <img src=x> #🎂'
  await page.fill('#note', note)
  await page.click('#fly')
  await page.waitForTimeout(2950)
  await snapshot(page, 'post')
  await axe(page)
  const address = await link(page)
  const path = await save(page, '#still', 'post.png')
  await save(page, '#motion', 'post.gif')
  expect(await crew(page)).toEqual(initial)
  const fresh = await browser.newPage({ locale: 'en-US' })
  try {
    await fresh.goto(address)
    await expect(fresh.locator('#show')).toHaveAttribute('aria-label', 'Pip · ' + note)
    await expect(fresh.locator('img[src=x]')).toHaveCount(0)
    expect(await crew(fresh)).toEqual([])
    await openCard(fresh, path)
    await fresh.locator('.choose').click()
    await expect(fresh.locator('#show')).toHaveAttribute('aria-label', 'Pip · ' + note)
    expect(await crew(fresh)).toEqual(initial)
    await fresh.reload()
    await expect(fresh.locator('#draw-reply')).toHaveCount(0)
    await fresh.click('#bring')
    await fresh.click('#mail')
    await expect(fresh.locator('#note')).not.toHaveValue(note)
  } finally {
    await fresh.close()
  }
})
test('compact layouts keep actionable controls on paper, reduce motion, and cancel an unfinished GIF', async ({
  page,
}) => {
  const errors = []
  let downloads = 0
  page.on('pageerror', e => errors.push(e.message))
  page.on('download', () => downloads++)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/en.html')
  await page.click('#bring')
  for (const [w, h] of [
    [320, 568],
    [568, 320],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (const btn of ['#booth', '#mail']) {
      await page.click(btn)
      await expect(page.locator('#show')).toBeVisible()
      for (const id of [
        '#close',
        '#show',
        '#still',
        '#motion',
        '#address',
        btn === '#mail' ? '#note' : '#partner',
      ]) {
        const rect = await page.locator(id).boundingBox()
        expect(rect.x).toBeGreaterThanOrEqual(0)
        expect(rect.x + rect.width).toBeLessThanOrEqual(w)
        expect(rect.y + rect.height).toBeLessThanOrEqual(h)
      }
      const frame = await page.locator('#show').evaluate(el => el.toDataURL())
      await page.waitForTimeout(85)
      expect((await page.locator('#show').evaluate(el => el.toDataURL())) === frame).toBe(true)
      await snapshot(page, btn.slice(1) + w)
      if (w === 390 && btn === '#mail') await page.click('#motion')
      await page.click('#close')
    }
  }
  await page.waitForTimeout(640)
  expect(downloads).toBe(0)
  expect(errors).toEqual([])
})
test('each static landing page switches the bilingual main film without losing the scene', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  for (const lang of ['en', 'zh']) {
    await page.goto('/' + lang + '.html')
    const share = './media/social' + (lang === 'zh' ? '-zh' : '') + '.png'
    const deployed = existsSync('dist/.nojekyll')
    const home = JSON.parse(await readFile('package.json', 'utf8')).homepage
    if (deployed) {
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new URL(lang + '.html', home).href
      )
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
        'content',
        new URL(lang + '.html', home).href
      )
    }
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      deployed ? new URL(share, home).href : share
    )
    await page.click('#trailer')
    await expect(page.locator('.cinema .repo')).toHaveAttribute(
      'href',
      'https://github.com/ZEVIN17/DoodleShift'
    )
    await expect(page.locator('.cinema .format button')).toHaveCount(2)
    const v = page.locator('video')
    for (const pick of [lang, lang === 'en' ? 'zh' : 'en']) {
      if (pick !== lang) await page.click('#film-' + pick)
      await expect(page.locator('#film-' + pick)).toHaveAttribute('aria-pressed', 'true')
      const base = './media/trailer' + (pick === 'zh' ? '-zh' : '')
      await expect(v).toHaveAttribute('src', base + '.mp4')
      await expect(v.locator('track')).toHaveAttribute('src', base + '.vtt')
      await expect(v.locator('track')).toHaveAttribute('srclang', pick === 'zh' ? 'zh-CN' : 'en')
      await v.evaluate(el => {
        el.textTracks[0].mode = 'showing'
      })
      await expect.poll(() => v.evaluate(el => el.readyState)).toBeGreaterThan(1)
      await expect.poll(() => v.evaluate(el => el.textTracks[0].cues?.length || 0)).toBeGreaterThan(0)
      expect(await v.evaluate(el => [el.videoWidth, el.videoHeight, Math.round(el.duration)])).toEqual([
        1920, 1080, 43,
      ])
      const lines = await v.evaluate(el => Array.from(el.textTracks[0].cues, c => c.text))
      if (pick === 'zh') {
        expect(lines).toHaveLength(17)
        expect(lines.slice(3, 7)).toEqual([
          '这三样，',
          '钓上来哪个我就吃哪个。',
          '牛肉面？',
          '行，听你的。',
        ])
        expect(lines.at(-1)).toBe('你想让它干点啥？')
      } else {
        expect(lines).toHaveLength(18)
        expect(lines.slice(4, 8)).toEqual([
          "I'll write the menu. You go fishing.",
          "Whatever you catch, I'll eat.",
          'Beef noodles?',
          'Deal.',
        ])
        expect(lines.at(-1)).toBe('What would you get yours to do?')
      }
      if (pick === lang) {
        await expect.poll(() => v.evaluate(el => el.currentTime)).toBeGreaterThan(0.28)
        await v.evaluate(el => {
          el.pause()
          el.currentTime = 23
        })
      }
      await expect.poll(() => v.evaluate(el => el.currentTime)).toBeCloseTo(23, 0)
      expect(await v.evaluate(el => el.paused)).toBe(true)
      await snapshot(page, lang + 'trailer-' + pick)
    }
    await page.click('#close')
  }
  expect(errors).toEqual([])
})

test('a fresh recipient draws a coworker in reply, signs a picture and returns it without the original note', async ({
  page,
  browser,
}) => {
  const errors = []
  await page.goto('/?lang=zh')
  await page.click('#bring')
  await page.click('#rename')
  const name = '青团先生今天不想喝奶茶🍰'
  await page.fill('#modal input', name)
  await page.click('#apply')
  await page.click('#mail')
  const note = '先下班吧，明天再给我回信！'
  await page.fill('#note', note)
  const address = await link(page)
  const context = await browser.newContext({
    locale: 'en-US',
    viewport: { width: 320, height: 568 },
    reducedMotion: 'reduce',
  })
  const r = await context.newPage()
  r.on('pageerror', e => errors.push(e.message))
  try {
    await r.goto(address)
    await expect(r.locator('#draw-reply')).toBeVisible()
    await snapshot(r, 'arrival')
    await axe(r)
    await r.click('#draw-reply')
    await expect(r.locator('.guest bdi')).toHaveText(name)
    await r.click('#language')
    await expect(r.locator('.guest bdi')).toHaveText(name)
    await snapshot(r, 'reply-editor')
    expect(await r.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const b = await r.locator('#stage').boundingBox()
    for (const [i, [u, v]] of [
      [0.21, 0.39],
      [0.38, 0.16],
      [0.47, 0.56],
      [0.69, 0.28],
      [0.84, 0.64],
      [0.62, 0.71],
      [0.28, 0.73],
      [0.21, 0.39],
    ].entries()) {
      await r.mouse.move(b.x + u * b.width, b.y + v * b.height, { steps: i ? 4 : 1 })
      if (!i) await r.mouse.down()
    }
    await r.mouse.up()
    await r.click('#bring')
    await expect(r.locator('#leave-party')).toHaveCount(0)
    await expect(r.locator('#show')).toHaveAttribute('aria-label', new RegExp(name))
    const me = (await crew(r))[0]
    const caption = '明天见 ~: 🍰 一言为定'
    await r.click('#write')
    await r.fill('#caption', caption)
    await r.click('#finish')
    await expect(r.locator('#show')).toHaveAttribute('aria-label', new RegExp(caption))
    await snapshot(r, 'ink')
    await r.click('#show')
    await expect(r.locator('#show')).toHaveAttribute('aria-pressed', 'true')
    await snapshot(r, 'snooze')
    await axe(r)
    const picture = await save(r, '#still', 'reply.png')
    const out = await link(r)
    expect(out).not.toContain(encodeURIComponent(note))
    expect(decodeURIComponent(out)).toContain(caption)
    expect((await crew(r)).length).toBe(1)
    expect(new URL(out).hash.slice(1)).toContain(me)
    await page.goto(out)
    await expect(page.locator('#show')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#show')).toHaveAttribute('aria-label', new RegExp(caption))
    await openCard(page, picture)
    await page.locator('.choose').nth(1).click()
    await expect(page.locator('#show')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#show')).toHaveAttribute('aria-label', new RegExp(caption))
    await r.goto(address)
    await expect(r.locator('#pose-together')).toContainText('和它合影')
    await r.click('#pose-together')
    expect(new URL(await link(r)).hash).toContain('~' + me)
    await r.click('#keep')
    expect((await crew(r)).length).toBe(2)
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})

// Reading a finished portrait should never start a timer or rewrite an earlier ID.
test('My crew can flip and re-export the same artwork after two completed sessions', async ({
  page,
  context,
}) => {
  await page.goto('/?lang=zh')
  await page.click('#bring')
  const [desk] = await Promise.all([context.waitForEvent('page'), page.click('#focus')])
  await desk.waitForSelector('#start')
  await desk.clock.install()
  await desk.click('#start')
  await desk.clock.fastForward(31000)
  await desk.waitForSelector('#print')
  const first = await save(desk, '#print', 'portrait-1.png')
  await desk.click('#again')
  await desk.click('#start')
  await desk.clock.fastForward(31000)
  await desk.waitForSelector('#print')
  await desk.close()
  await page.reload()
  await page.setViewportSize({ width: 320, height: 568 })
  await page.click('#crew')
  await expect(page.locator('.jobline')).toContainText('画像 × 2')
  await snapshot(page, 'two-portraits')
  await page.click('.sketchbook')
  await expect(page.locator('#page-number')).toHaveText('Pip · 2 / 2')
  await page.click('#earlier')
  await expect(page.locator('#page-number')).toHaveText('Pip · 1 / 2')
  await snapshot(page, 'sketchbook')
  const latest = await save(page, '#save-page', 'portrait-again.png')
  await axe(page)
  await page.click('#later')
  await expect(page.locator('#page-number')).toHaveText('Pip · 2 / 2')
  await page.click('#to-crew')
  await expect(page.locator('#roll')).toBeVisible()
  const [before, after] = await Promise.all([first, latest].map(p => readFile(p)))
  // The desk and studio carry the same art. A PNG may hold newer work stamps.
  expect(after.includes('!0.0.2.0')).toBeTruthy()
  expect(before.includes('!0.0.1.0')).toBeTruthy()
  expect(
    await page.evaluate(
      async files => {
        const decoded = await Promise.all(
          files.map(async bytes => {
            const img = new Image()
            img.src = 'data:image/png;base64,' + bytes
            await img.decode()
            const c = document.createElement('canvas')
            c.width = c.height = 1200
            const ctx = c.getContext('2d')
            ctx.drawImage(img, 0, 0)
            return ctx.getImageData(45, 260, 1110, 545).data
          })
        )
        let near = 0
        for (let i = 0; i < decoded[0].length; i++)
          if (Math.abs(decoded[0][i] - decoded[1][i]) < 8) near++
        return near / decoded[0].length
      },
      [before.toString('base64'), after.toString('base64')]
    )
  ).toBeGreaterThan(0.97)
})

test('a reply draft survives renaming and is cleared for a different partner', async ({ page }) => {
  await page.goto('/?lang=zh')
  await page.click('#postbox')
  await page.setInputFiles('#scan', 'public/media/mail-zh.png')
  await page.locator('.choose').click()
  await expect(page.locator('#show')).toHaveAttribute('aria-label', /今天不加班/)
  await page.click('#draw-reply')
  await page.click('#bring')
  await page.click('#write')
  await page.fill('#caption', '九点楼下吃蛋糕')
  await page.click('#finish')
  await page.click('#show')
  await page.click('#close')
  await page.click('#rename')
  await page.fill('#modal input', '小茶')
  await page.click('#apply')
  await page.click('#booth')
  await expect(page.locator('#show')).toHaveAttribute('aria-label', /小茶.*九点楼下吃蛋糕/)
  await expect(page.locator('#show')).toHaveAttribute('aria-pressed', 'true')
  await page.selectOption('#partner', { index: 1 })
  await expect(page.locator('#show')).toHaveAttribute('aria-pressed', 'false')
  await page.click('#write')
  await expect(page.locator('#caption')).toHaveValue('')
  await page.click('#close')
  await page.click('#redraw')
  await page.locator('.airmail').click()
  await expect(page.locator('#landing')).toBeVisible()
})

test('first letter is optional, preserves unsaved ink and works without a friend or a file', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/?lang=en')
  await page.locator('#stage').click()
  const ink = async () => {
    await page.click('#embed')
    const html = await page.inputValue('#snippet')
    await page.click('#close')
    return html
  }
  const before = await ink()
  await page.click('#postbox')
  await expect(page.locator('#sample-mail')).toBeVisible()
  await snapshot(page, 'first-letter')
  await axe(page)
  await page.click('#sample-mail')
  await expect(page.locator('#show')).toHaveAttribute('aria-label', /Pip.*I found cake/)
  await page.click('#close')
  await expect(page.locator('#undo')).toBeEnabled()
  expect(await ink()).toBe(before)
  expect(await crew(page)).toEqual([])
  await page.setViewportSize({ width: 568, height: 320 })
  await page.click('#crew')
  const extra = await page
    .locator('#modal')
    .evaluate(d => Math.max(d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight))
  expect(extra).toBeLessThan(3)
  await page.click('#sample-mail')
  await page.click('#pose-together')
  await expect(page.locator('#show')).toHaveAttribute('aria-label', /Pip.*Ziggy/)
  expect(await crew(page)).toEqual([])
  await page.goto('/?lang=zh#letter')
  await expect(page.locator('#show')).toHaveAttribute('aria-label', /今天不加班/)
  await page.click('#draw-reply')
  await expect(page.locator('.guest bdi')).toHaveText('Pip')
  await page.click('#bring')
  await expect(page.locator('#show')).toHaveAttribute('aria-label', /Ziggy.*Pip/)
  expect(await crew(page)).toHaveLength(1)
  await page.click('#close')
  await page.click('#crew')
  await expect(page.locator('#sample-mail')).toHaveCount(0)
})
