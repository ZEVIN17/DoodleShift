import { unzipSync } from 'fflate'
import { chromium, webkit } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const repo = process.argv.includes('--repo')
const dir = repo ? '.lab/source-zip' : '.lab/portable'
await mkdir(dir, { recursive: true })
for (const engine of process.argv.includes('--webkit') ? [chromium, webkit] : [chromium]) {
  const id = engine.name()
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {})
  const errors = []
  try {
    const page = await browser.newPage({
      offline: true,
      locale: 'en-US',
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    })
    page.on('pageerror', e => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.on('request', req => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
    page.setDefaultTimeout(7200)
    const down = async (sel, name) => {
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click(sel)])
      const file = dir + '/' + id + name
      await dl.saveAs(file)
      return file
    }
    await page.goto(pathToFileURL(resolve(repo ? 'DoodleShift.html' : 'release/DoodleShift.html')).href)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(700)
    await page.screenshot({ path: dir + '/' + id + '-home.png' })
    await page.click('#postbox')
    await page.click('#sample-mail')
    assert.match(await page.getAttribute('#show', 'aria-label'), /I found cake/)
    await page.click('#close')
    await page.waitForSelector('#bring')
    for (const lang of ['en', 'zh']) {
      if (lang === 'zh') await page.click('#language')
      await page.click('#trailer')
      assert.equal(
        await page.getAttribute('.cinema .repo', 'href'),
        'https://github.com/ZEVIN17/DoodleShift'
      )
      for (const pick of [lang, lang === 'zh' ? 'en' : 'zh']) {
        if (pick !== lang) await page.click('#film-' + pick)
        assert.equal(await page.getAttribute('#film-' + pick, 'aria-pressed'), 'true')
        await page.locator('video').evaluate(v => {
          v.textTracks[0].mode = 'showing'
        })
        await page.waitForFunction(() => {
          const video = document.querySelector('video')
          // A preserved playhead and fresh cues can arrive before WebKit decodes
          // the replacement source. Wait for an actual frame after the seek.
          return (
            video.readyState >= 2 &&
            !video.seeking &&
            !video.paused &&
            video.currentTime > 0.3 &&
            video.textTracks[0].cues?.length
          )
        })
        const media = await page
          .locator('video')
          .evaluate(v => [
            v.videoWidth,
            v.videoHeight,
            Math.round(v.duration),
            v.textTracks[0].language.slice(0, 2),
            v.textTracks[0].cues.length,
            v.textTracks[0].cues[v.textTracks[0].cues.length - 1].text,
          ])
        assert.deepEqual(media, [
          ...(repo ? [1920, 1080] : [1280, 720]),
          43,
          pick,
          pick === 'zh' ? 17 : 18,
          pick === 'zh' ? '你想让它干点啥？' : 'What would you get yours to do?',
        ])
      }
      await page.click('#close')
    }
    await page.click('#language')
    await page.click('#embed')
    const zip = await down('#kit', '-kit.zip')
    const pack = unzipSync(await readFile(zip))
    assert.deepEqual(Buffer.from(pack['shift.mjs']), await readFile('scripts/shift.mjs'))
    assert.ok(pack['Desk.html'].length > 90000)
    const lib = await down('#library', '-lib.js')
    assert.deepEqual(await readFile(lib), await readFile('public/lib/doodleshift.js'))
    const [tab] = await Promise.all([page.context().waitForEvent('page'), page.click('.embed a')])
    await tab.waitForFunction(() => document.querySelector('doodle-shift')?.status?.job === 'cart')
    await tab.close()
    await page.click('#close')
    await page.click('#bring')
    await page.click('#try-fish')
    await page.fill('#choices', 'pear,apple')
    await page.click('#cast')
    await page.click('#reel')
    assert.ok(['pear', 'apple'].includes(await page.innerText('#catch')))
    await page.click('#close')
    await page.click('#openings')
    await page.click('#try-night')
    await page.click('#day-route')
    await page.click('#pilot')
    await page.click('#fly')
    await page.click('#land')
    const flight = await down('#job-png', '-challenge.png')
    await page.click('#close')
    await page.click('#try-show')
    await page.selectOption('#role', { label: 'Ziggy' })
    await page.click('#stunt')
    const actor = await down('#job-png', '-role.png')
    const encore = await down('#ticket-html', '-encore.html')
    await page.click('#close')
    for (const [path, button] of [
      [flight, '#flight-tip'],
      [actor, '#recast'],
    ]) {
      await page.click('#crew')
      await page.setInputFiles('#scan', path)
      await page.click('#again-here')
      await page.waitForSelector(button)
      if (button === '#recast') {
        await page.click(button)
        assert.match(await page.getAttribute('#job-scene', 'aria-label'), /Pip/)
      } else assert.match(await page.innerText(button), /Beat/)
      await page.click('#close')
    }
    const ticket = await browser.newPage({ offline: true })
    ticket.on('pageerror', err => errors.push(err.message))
    ticket.on('request', req => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
    await ticket.goto(pathToFileURL(resolve(encore)).href)
    await ticket.click('#clap')
    assert.equal(await ticket.locator('#star').evaluate(el => el.performing), true)
    await ticket.close()
    await page.click('#booth')
    const png = await down('#still', '-two.png')
    assert.ok((await readFile(png)).includes('~v1.'))
    await page.click('#close')
    await page.click('#mail')
    await page.fill('#note', 'Thank you ~ <3')
    const post = await down('#still', '-mail.png')
    assert.ok((await readFile(post)).includes('Thank%20you%20~%20%3C3'))
    await page.click('#close')
    const [desk] = await Promise.all([page.context().waitForEvent('page'), page.click('#focus')])
    await desk.waitForSelector('#start', { timeout: 5000 })
    assert.equal(await desk.textContent('#name'), 'Pip')
    await desk.click('#start')
    await desk.waitForSelector('#pause')
    await desk.close()
    await page.click('#openings')
    await page.click('#try-cart')
    await page.click('[data-item=toast]')
    await page.waitForFunction(() => document.querySelector('.counter').textContent === '1 delivered')
    await page.click('#share')
    await page.click('#agent-pet')
    const pet = unzipSync(await readFile(await down('#pet-save', '-pet.zip')))
    const key = Object.keys(pet).find(f => f.endsWith('/pet.json'))
    const spec = JSON.parse(new TextDecoder().decode(pet[key]))
    assert.equal(spec.displayName, 'Pip')
    assert.equal(
      Buffer.from(pet[spec.id + '/' + spec.spritesheetPath]).toString('ascii', 8, 16),
      'WEBPVP8L'
    )
    await page.click('#pet-back')
    const offline = await down('#save-desk', '-desk.html')
    const file = await down('#offline', '-toy.html')
    await page.goto(pathToFileURL(resolve(offline)).href)
    assert.equal(await page.textContent('#name'), 'Pip')
    // File isolation is engine specific. With shared storage the previous
    // popup's unfinished session follows the same worker into the file.
    const phase = await page.locator('main').getAttribute('data-state')
    console.log(id, 'same coworker in saved file:', phase)
    assert.ok(['ready', 'working'].includes(phase))
    if (phase === 'ready') await page.click('#start')
    await page.waitForSelector('#pause')
    await page.click('#pause')
    await page.waitForSelector('main[data-state="paused"]')
    await page.goto(pathToFileURL(resolve(file)).href)
    await page.waitForFunction(() => document.querySelector('doodle-shift')?.status?.job === 'cart')
    assert.deepEqual(errors, [])
    console.log(
      id,
      browser.version(),
      'passed offline studio, pond, daily challenge, recast, encore file, both main films with captions, examples, library, kit, photo booth, letter, popup, cart, agent pet, personal desk and toy'
    )
  } finally {
    await browser.close()
  }
}
