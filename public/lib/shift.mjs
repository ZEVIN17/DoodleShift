#!/usr/bin/env node
// DoodleShift · MIT. Run a command exactly where the user invoked this script.
// Only the status enum is shared with Desk.html. The desk cannot send commands.
import { spawn } from 'node:child_process'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { randomUUID } from 'node:crypto'
import { constants } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = dirname(fileURLToPath(import.meta.url))
const file = join(dir, 'status.css')
const lock = join(dir, '.doodleshift-writing')
const ticket = randomUUID()
const states = ['ready', 'running', 'waiting', 'pass', 'fail', 'stopped']
const schema =
  /^:root\{--ds-state:(?:ready|running|waiting|pass|fail|stopped);--ds-ticket:([a-z0-9-]{1,64});--ds-source:(?:desk|signal|command)(?:;--ds-pulse:\d{1,16})?;?\}$/
const pause = new Int32Array(new SharedArrayBuffer(4))

// Each short transaction covers the ownership check AND the replacement. A
// later invocation takes over this desk. An older job keeps its own exit code.
function acquire() {
  for (let i = 0; i < 50; i++) {
    try {
      mkdirSync(lock, { mode: 0o700 })
      return
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      try {
        const info = lstatSync(lock)
        if (info.isDirectory() && Date.now() - info.mtimeMs > 30000) rmdirSync(lock)
      } catch (other) {
        if (other.code !== 'ENOENT') throw other
      }
      Atomics.wait(pause, 0, 0, 4)
    }
  }
  throw new Error('Desk busy')
}

function publish(state, source, claim = false) {
  try {
    acquire()
    try {
      const stat = lstatSync(file)
      if (!stat.isFile() || stat.size > 512) throw new Error('Invalid desk')
      const previous = schema.exec(readFileSync(file, 'utf8').trim())
      if (!previous) throw new Error('Unrecognized status sheet')
      if (!claim && previous[1] !== ticket) return false
      const pulse = source === 'command' && state === 'running' ? ';--ds-pulse:' + Date.now() : ''
      const css =
        ':root{--ds-state:' +
        state +
        ';--ds-ticket:' +
        ticket +
        ';--ds-source:' +
        source +
        pulse +
        '}\n'
      const temp = join(dir, '.doodleshift-' + ticket + '.tmp')
      writeFileSync(temp, css, { mode: 0o600, flag: 'wx' })
      try {
        renameSync(temp, file)
      } catch (error) {
        unlinkSync(temp)
        throw error
      }
      return true
    } finally {
      rmdirSync(lock)
    }
  } catch {
    console.error(
      'DoodleShift · Check status.css and folder access. 请确认终端搭档包已完整解压，目录可写。'
    )
    return false
  }
}

function run(program, args) {
  // Windows .cmd shims need a shell. Use Node's own npm/npx entry points
  // instead, with argv still passed as individual arguments.
  if (process.platform === 'win32' && /^(npm|npx)(\.cmd)?$/i.test(program)) {
    const tool = program.slice(0, 3).toLowerCase()
    const script = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', tool + '-cli.js')
    if (existsSync(script)) {
      program = process.execPath
      args = [script, ...args]
    }
  }

  let owner = publish('running', 'command', true)
  let done = false
  let interrupted = false
  const timer = setInterval(() => {
    if (owner) owner = publish('running', 'command')
    if (!owner) clearInterval(timer)
  }, 5000)
  timer.unref()

  function finish(state, exitCode) {
    if (done) return
    done = true
    clearInterval(timer)
    if (owner) publish(state, 'command')
    process.exitCode = exitCode
  }

  function launchError(error) {
    console.error('DoodleShift · Cannot start that command. 无法启动这条命令。')
    finish('fail', error.code === 'ENOENT' ? 127 : 126)
  }

  let child
  try {
    child = spawn(program, args, { shell: false, stdio: 'inherit' })
  } catch (error) {
    launchError(error)
    return
  }
  child.on('error', error => {
    if (child.pid === undefined) launchError(error)
  })
  const signals =
    process.platform === 'win32' ? ['SIGINT', 'SIGBREAK'] : ['SIGINT', 'SIGTERM', 'SIGHUP']
  for (const signal of signals) {
    process.on(signal, () => {
      if (done) return
      interrupted = true
      if (child.exitCode === null && child.signalCode === null) {
        child.kill(signal === 'SIGBREAK' ? 'SIGINT' : signal)
      }
    })
  }
  child.once('close', (code, signal) => {
    const outcome = signal || interrupted ? 'stopped' : code === 0 ? 'pass' : 'fail'
    finish(outcome, code ?? 128 + (constants.signals[signal] || 1))
  })
  process.once('exit', () => {
    if (!done && owner) publish('stopped', 'command')
  })
}

const [mode, value, ...args] = process.argv.slice(2)
if (mode === '--' && value) {
  run(value, args)
} else if (mode === 'signal' && states.includes(value) && !args.length) {
  if (!publish(value, 'signal', true)) process.exitCode = 1
} else {
  const help = !mode || mode === '--help' || mode === '-h'
  const print = help ? console.log : console.error
  print('DoodleShift · Open Desk.html, then run from your project. 打开 Desk.html，在项目目录运行。')
  print('  node /path/to/shift.mjs -- npm test')
  print('  node /path/to/shift.mjs signal ' + states.join('|'))
  if (!help) process.exitCode = 2
}
