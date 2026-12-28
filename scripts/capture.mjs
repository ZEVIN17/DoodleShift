// Capture the shipping controls, downloadable art and an actual exit code.
// Run after npm run build. Local browser, no synthetic product states.
import { chromium } from '@playwright/test'
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 4275, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome' })
const output = 'public/media/'
await mkdir('release', { recursive: true })
async function download(page, id, name) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#' + id)])
  await file.saveAs(name)
  return readFile(name)
}
try {
  for (const lang of ['zh', 'en']) {
    const cn = lang === 'zh',
      suffix = cn ? '-zh' : ''
    const path = what => output + what + suffix + '.png'
    const save = (what, ext) => 'release/Pip' + (what ? '-' + what : '') + suffix + '.' + ext
    const tmp = resolve('.lab/capture/' + lang)
    await mkdir(tmp, { recursive: true })
    const errors = []
    const context = await browser.newContext({
      locale: cn ? 'zh-CN' : 'en-US',
      viewport: { width: 1440, height: 900 },
    })
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)))
    const studio = await context.newPage()
    await studio.goto('http://127.0.0.1:4275/' + lang + '.html')
    await studio.evaluate(() => document.fonts.ready)
    await studio.waitForTimeout(880)
    await studio.screenshot({ path: path('studio') })
    await studio.click('#postbox')
    await studio.click('#sample-mail')
    await studio.waitForSelector('#draw-reply')
    await studio.waitForTimeout(3200)
    await studio.screenshot({ path: path('letter') })
    await studio.click('#close')
    await studio.click('#bring')
    await studio.waitForSelector('#booth', { state: 'visible' })
    await studio.waitForTimeout(350)
    await studio.screenshot({ path: path('jobs') })
    await studio.click('#openings')
    await studio.waitForSelector('#try-cart')
    await studio.mouse.move(1, 1)
    await studio.waitForTimeout(440)
    await studio.screenshot({ path: path('openings') })
    await studio.click('#close')
    await studio.click('#try-fish')
    await studio.click('#cast')
    await studio.waitForSelector('#catch')
    await download(studio, 'job-png', save('Catch', 'png'))
    await download(studio, 'job-gif', save('Catch', 'gif'))
    await studio.click('#close')
    await studio.click('#openings')
    await studio.click('#try-night')
    const map = await studio.locator('#job-scene').boundingBox()
    for (const [x, y] of [
      [54, 141],
      [126, 207],
      [236, 135],
      [352, 184],
    ]) {
      await studio.mouse.click(map.x + (map.width * x) / 480, map.y + (map.height * y) / 480)
    }
    await studio.click('#fly')
    await studio.waitForSelector('#delivery')
    await download(studio, 'job-png', path('flight'))
    await copyFile(path('flight'), save('Flight', 'png'))
    await download(studio, 'job-gif', save('Flight', 'gif'))
    await studio.click('#close')
    await studio.click('#try-show')
    await studio.selectOption('#role', { label: 'Ziggy' })
    await studio.fill('#line', cn ? '再演一遍就下班！' : 'One last take!')
    await studio.click('#stunt')
    await studio.locator('#position').evaluate(el => {
      el.value = '1.36'
      el.dispatchEvent(new Event('input'))
    })
    await download(studio, 'job-png', path('recast'))
    await copyFile(path('recast'), 'release/Ziggy-Show' + suffix + '.png')
    await download(studio, 'job-gif', 'release/Ziggy-Show' + suffix + '.gif')
    await download(studio, 'ticket-html', 'release/Ziggy-Encore' + suffix + '.html')
    await studio.click('#close')
    await studio.click('#booth')
    await download(studio, 'still', path('duet'))
    await copyFile(path('duet'), save('Ziggy', 'png'))
    await download(studio, 'motion', save('Ziggy', 'gif'))
    await studio.click('#close')
    await studio.click('#mail')
    await studio.fill('#note', cn ? '今天不加班。去吃蛋糕吧！' : 'Clock out. I found cake!')
    await download(studio, 'still', path('mail'))
    await copyFile(path('mail'), save('Mail', 'png'))
    await download(studio, 'motion', save('Mail', 'gif'))
    await studio.click('#close')
    await studio.click('#share')
    await download(studio, 'save-desk', save('Desk', 'html'))
    await download(studio, 'offline', save('', 'html'))
    await download(studio, 'card', save('ID', 'png'))
    await studio.click('#agent-pet')
    await studio.waitForSelector('#pet-save:enabled')
    await studio.click('#pet-play')
    await studio.click('#pet-review')
    await studio.mouse.move(5, 5)
    await studio
      .locator('#modal')
      .screenshot({ path: 'docs/media/pet' + suffix + '.png', animations: 'disabled' })
    await download(studio, 'pet-save', save('Agent', 'zip'))
    await studio.click('#pet-back')
    await studio.click('#code')
    const kit = unzipSync(await download(studio, 'kit', save('Terminal', 'zip')))
    for (const file of ['Desk.html', 'status.css', 'shift.mjs'])
      await writeFile(tmp + '/' + file, kit[file])
    await studio.close()
    await context.close()
    const external = await browser.newContext({
      locale: cn ? 'zh-CN' : 'en-US',
      offline: true,
      deviceScaleFactor: 2,
      viewport: { width: 482, height: 568 },
    })
    const p = await external.newPage()
    p.on('pageerror', e => errors.push(e.message))
    p.on('request', r => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    await p.goto(pathToFileURL(resolve(save('Desk', 'html'))).href)
    await p.click('#start')
    await p.waitForTimeout(1700)
    await p.screenshot({ path: path('working') })
    const started = Date.now()
    await p.waitForSelector('#print', { timeout: 35000 })
    await p.waitForTimeout(1200)
    await p.screenshot({ path: path('desk') })
    await download(p, 'print', save('Portrait', 'png'))
    console.log(lang, 'desk complete, ms after first capture', Date.now() - started)
    await p.goto(pathToFileURL(tmp + '/Desk.html').href)
    await p.waitForSelector('main[data-state="ready"]')
    for (const code of [1, 0]) {
      const proc = spawn(
        process.execPath,
        ['shift.mjs', '--', process.execPath, '-e', 'setTimeout(()=>process.exit(' + code + '),1450)'],
        { cwd: tmp, stdio: 'ignore' }
      )
      const exited = new Promise((resolve, reject) => {
        proc.on('error', reject)
        proc.on('exit', resolve)
      })
      await p.waitForSelector('main[data-state="running"]')
      assert.equal(await exited, code)
      await p.waitForSelector('main[data-state="' + (code ? 'fail' : 'pass') + '"]')
      await p.waitForTimeout(390)
      await p.screenshot({ path: code ? path('terminal') : tmp + '/passed.png' })
    }
    await external.close()
    assert.deepEqual(errors, [])
    console.log('Captured', lang)
  }
  await copyFile(output + 'studio.png', 'release/studio.png')
  await copyFile(output + 'studio-zh.png', 'release/studio-zh.png')
} finally {
  await browser.close()
  await server.close()
}
