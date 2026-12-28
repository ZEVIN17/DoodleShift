import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const initial = ':root{--ds-state:ready;--ds-ticket:0;--ds-source:desk}'
const node = process.execPath
function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'doodle-desk-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const dir = join(base, 'Personal desk 小纸片')
  const cwd = join(base, 'Secret project')
  mkdirSync(dir)
  mkdirSync(cwd)
  const file = join(dir, 'status.css')
  const script = join(dir, 'shift.mjs')
  copyFileSync(join(root, 'scripts/shift.mjs'), script)
  writeFileSync(file, initial)
  const css = () => readFileSync(file, 'utf8')
  const call = (...args) =>
    spawnSync(node, [script, ...args], {
      cwd,
      // A nested node --test is suppressed under the parent harness token.
      env: { ...process.env, NODE_TEST_CONTEXT: undefined, DS_FIXTURE: 'private variable' },
      timeout: 10000,
      encoding: 'utf8',
      input: 'private stdin',
    })
  const hold = () => {
    const child = spawn(
      node,
      [
        script,
        '--',
        node,
        '-e',
        'process.stdin.on("data", () => process.exit(31)); console.log("started")',
      ],
      { cwd }
    )
    t.after(() => child.stdin.end())
    return child
  }
  return { dir, cwd, script, file, css, call, hold }
}

test('desk wraps real Node tests in the caller’s folder and follows their exit codes', t => {
  const { css, call, dir, cwd } = fixture(t)
  for (const good of [false, true]) {
    writeFileSync(
      join(cwd, 'one.test.mjs'),
      'import test from "node:test"; import assert from "node:assert"; test("private name",()=>assert.equal(7,' +
        (good ? 7 : 6) +
        '));'
    )
    const run = call('--', node, '--test', 'one.test.mjs')
    assert.equal(run.status, good ? 0 : 1)
    assert.match(run.stdout, /private name/)
    assert.match(
      css(),
      new RegExp(
        '^:root\\{--ds-state:' +
          (good ? 'pass' : 'fail') +
          ';--ds-ticket:[a-f0-9-]{36};--ds-source:command\\}\\s*$'
      )
    )
  }
  assert.deepEqual(readdirSync(dir).sort(), ['shift.mjs', 'status.css'])
})

test('literal arguments, environment, stdin, stdout, stderr and an unusual failure code survive', t => {
  const { css, call, cwd } = fixture(t)
  const literal = 'a b && echo private * " --latest'
  const run = call(
    '--',
    node,
    '-e',
    `
  const fs=require('node:fs');
  console.log(JSON.stringify([process.argv[1],process.cwd(),fs.readFileSync(0,'utf8'),process.env.DS_FIXTURE]))
  console.error('private stderr')
  process.exitCode=23`,
    literal
  )
  assert.equal(run.status, 23)
  assert.deepEqual(JSON.parse(run.stdout), [
    literal,
    realpathSync(cwd),
    'private stdin',
    'private variable',
  ])
  assert.equal(run.stderr.trim(), 'private stderr')
  assert.doesNotMatch(css(), /private|Secret project|latest|stderr|--test|node/i)
})

test('only explicit signals are accepted, no hook payload appears on the desk', t => {
  const { call, css } = fixture(t)
  const tickets = new Set()
  for (const state of ['ready', 'waiting', 'running', 'pass', 'pass', 'fail', 'stopped']) {
    const run = call('signal', state)
    assert.equal(run.status, 0)
    assert.equal(run.stdout + run.stderr, '')
    assert.ok(css().includes('--ds-state:' + state + ';'))
    assert.ok(css().includes('--ds-source:signal'))
    assert.doesNotMatch(css(), /private/)
    tickets.add(css().match(/--ds-ticket:([a-z0-9-]+)/)[1])
  }
  assert.equal(tickets.size, 7)
  const before = css()
  for (const args of [['signal', 'ok'], ['signal', 'pass', 'payload'], ['--']]) {
    assert.equal(call(...args).status, 2)
    assert.equal(css(), before)
  }
  assert.equal(call('--help').status, 0)
  assert.equal(css(), before)
})

test('a missing executable yields 127 and a failure marker', t => {
  const { call, css, cwd } = fixture(t)
  const run = call('--', join(cwd, 'missing-program-xyz'))
  assert.equal(run.status, 127)
  assert.match(css(), /--ds-state:fail;/)
  assert.doesNotMatch(run.stderr, /missing-program-xyz/)
})

test('an older overlapping command cannot overwrite the newer result', async t => {
  const { hold, css, call } = fixture(t)
  const first = hold()
  const finished = once(first, 'close')
  await once(first.stdout, 'data')
  assert.match(css(), /--ds-state:running;.+--ds-pulse:\d+/)
  assert.equal(call('--', node, '-e', 'process.exit(0)').status, 0)
  const newest = css()
  first.stdin.end('finish')
  assert.deepEqual(await finished, [31, null])
  assert.equal(css(), newest)
  assert.match(newest, /--ds-state:pass;/)
})

if (process.platform !== 'win32') {
  test('the wrapper forwards SIGINT and SIGTERM to a running process', async t => {
    const { hold, css } = fixture(t)
    for (const [sig, code] of [
      ['SIGINT', 130],
      ['SIGTERM', 143],
    ]) {
      const child = hold()
      const finished = once(child, 'close')
      await once(child.stdout, 'data')
      child.kill(sig)
      assert.deepEqual(await finished, [code, null])
      assert.match(css(), /--ds-state:stopped;/)
    }
  })
}

test('invalid, missing or linked sheets stay untouched and the wrapped program still runs', t => {
  const { call, file, css, cwd } = fixture(t)
  writeFileSync(file, 'body {color: red}')
  assert.equal(call('signal', 'pass').status, 1)
  assert.equal(css(), 'body {color: red}')
  rmSync(file)
  const absent = call('--', node, '-e', 'process.exit(19)')
  assert.equal(absent.status, 19)
  assert.match(absent.stderr, /status.css/)
  if (process.platform !== 'win32') {
    const unrelated = join(cwd, 'untouched.css')
    writeFileSync(unrelated, initial)
    symlinkSync(unrelated, file)
    assert.equal(call('signal', 'running').status, 1)
    assert.equal(css(), initial)
  }
})

// Browser checks are opt-in so `npm test` also works without browser binaries.
const engine = process.env.DOODLESHIFT_DESK_BROWSER
if (engine === 'chrome' || engine === 'webkit') {
  test('local desk stylesheet, real child, replay, recovery and cleanup · ' + engine, async t => {
    const { call, hold, dir, file } = fixture(t)
    const { build } = await import('esbuild')
    const { chromium, webkit } = await import('@playwright/test')
    const viewer = join(dir, 'Desk.html')
    await build({
      stdin: {
        contents: `import {watch} from './src/companion/watch.ts';window.events=[];window.unwatch=watch(e=>window.events.push(e))`,
        resolveDir: root,
      },
      bundle: true,
      outfile: join(dir, 'watch.js'),
    })
    writeFileSync(
      viewer,
      `<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src file:; script-src file:"><script src="watch.js" defer></script>`
    )
    const browser =
      engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })
    t.after(() => browser.close())
    const page = await browser.newPage({ offline: true })
    const requests = []
    page.on('request', req => requests.push(req.url()))
    const state = async value => {
      await page.waitForFunction(v => window.events?.at(-1)?.state === v, value, { timeout: 5000 })
      return page.evaluate(() => window.events.at(-1))
    }
    await page.goto(pathToFileURL(viewer).href)
    assert.deepEqual(await state('ready'), {
      state: 'ready',
      source: 'desk',
      ticket: '0',
      replay: true,
    })
    const task = hold()
    const exit = once(task, 'close')
    await once(task.stdout, 'data')
    const running = await state('running')
    assert.equal(running.replay, false)
    task.stdin.end('finish')
    assert.deepEqual(await exit, [31, null])
    assert.equal((await state('fail')).ticket, running.ticket)
    assert.equal(call('--', node, '-e', 'process.exit(0)').status, 0)
    const pass = await state('pass')
    assert.notEqual(pass.ticket, running.ticket)
    await page.reload()
    assert.deepEqual(await state('pass'), { ...pass, replay: true })
    writeFileSync(file, ':root{--ds-state:running;--ds-ticket:old;--ds-source:command;--ds-pulse:123}')
    await state('offline')
    assert.equal(call('signal', 'waiting').status, 0)
    assert.equal((await state('waiting')).replay, true)
    await page.evaluate(() => window.unwatch())
    const count = requests.length
    await page.waitForTimeout(1000)
    assert.equal(requests.length, count)
    assert.ok(requests.every(url => url.startsWith('file:')))
    assert.deepEqual(
      await page.evaluate(() => [
        document.styleSheets.length,
        document.querySelectorAll('link').length,
      ]),
      [0, 0]
    )
  })
}
