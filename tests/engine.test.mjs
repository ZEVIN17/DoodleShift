import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { deflateSync, strToU8 } from 'fflate'

const bundle = await build({
  stdin: {
    contents: `
    export * from './src/engine/shift'
    export * from './src/engine/profile'
    export * from './src/engine/actor'
    export * from './src/engine/samples'
    export * from './src/engine/rig'
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
})
const { Shift, Actor, inkBounds, rig, samples, encodeProfile, decodeProfile, readProfile } =
  await import(
    'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')
  )
const ink = (...points) => ({ size: 7, color: '#201f25', points })
const device = [
  [320, 325],
  [640, 300],
  [910, 413],
  [192, 122],
]
const dt = 1 / 60
function advance(s, seconds, width = 800, height = 400) {
  const l = s.layout(width, height)
  for (let i = 0; i < seconds * 60; i++) s.step(dt, l, null)
  return s.pose(l)
}

test('travel preserves the full drawing, personality and silhouette', () => {
  for (const profile of samples) {
    const code = encodeProfile(profile)
    assert.match(code, /^v1\.[\w-]+$/)
    const decoded = decodeProfile(code)
    assert.deepEqual(decoded, profile)
    assert.equal(new Actor(decoded.drawing).seed, new Actor(profile.drawing).seed)
  }
  assert.equal(new Set(samples.map(s => new Actor(s.drawing).temper)).size, 4)
  assert.equal(readProfile({ ...samples[0], name: ' 🍞\n  ' }).name, '🍞')
})
test('reject damaged or oversized cards, unbounded coordinates and invalid pens', () => {
  for (const entry of [
    null,
    { name: 'a' },
    [],
    { drawing: [ink()], name: 'A' },
    { name: 'B', drawing: [ink([Infinity, 1])] },
    { name: 'C', drawing: [{ ...ink([0, 0]), color: 'red' }] },
    { name: 'D', drawing: Array(129).fill(ink([2, 3])) },
  ])
    assert.throws(() => readProfile(entry))
  const bad = Buffer.from(deflateSync(strToU8(' '.repeat(250000) + '[]'))).toString('base64url')
  for (const code of ['', 'bad', 'v1.AAA', 'v2.abc', 'v1.' + bad, 'v1.' + 'a'.repeat(240001)])
    assert.throws(() => decodeProfile(code))
})
test('one mark, flat lines and disconnected islands have finite anchors', () => {
  const scatter = [ink([1, 4]), ink([80, 24]), ink([210, 150]), ink([160, 120])]
  for (const drawing of [
    [ink([2, 2])],
    [ink([12, 65], [12, 65])],
    [ink([12, 65], [12, 8192])],
    [ink([-8100, -1], [8100, -1])],
    scatter,
  ]) {
    const s = new Shift(drawing)
    for (const [w, h] of device) {
      const pose = advance(s, 2, w, h)
      assert.ok([pose.size, pose.x, pose.y, s.actor.aspect, s.actor.height].every(Number.isFinite))
      assert.ok(s.actor.height * pose.size < h)
    }
  }
  assert.ok(rig(scatter, inkBounds(scatter)).bridges.length >= 2)
})
test('paired dots and a separate little smile keep the drawn mouth', () => {
  const drawing = [
    ink([0, 0], [100, 0], [100, 100], [0, 100], [0, 0]),
    ink([37, 48]),
    ink([63, 48]),
    ink([43, 54], [50, 57], [56, 54]),
  ]
  assert.equal(rig(drawing, inkBounds(drawing)).marks?.mouth, true)
})
test('bounded cart queue is FIFO and exactly-once for each temperament', () => {
  for (const sample of samples) {
    const events = []
    const state = new Shift(sample.drawing, {
      deliver: (item, n, human) => events.push([item, n, human]),
    })
    assert.equal(state.enqueue('invalid'), false)
    assert.equal(state.enqueue('toast'), true)
    state.enqueue('apple')
    state.enqueue('cake')
    advance(state, 17, 644, 363)
    assert.deepEqual(events, [
      ['toast', 1, false],
      ['apple', 2, false],
      ['cake', 3, false],
    ])
    for (let n = 0; n < 32; n++) assert.ok(state.enqueue('cake'))
    assert.equal(state.enqueue('apple'), false)
  }
})
test('the eighth pending order changes the boss only in the toy', () => {
  for (const [w, h] of device) {
    const state = new Shift(samples[0].drawing, { prank: true })
    state.enqueue('cake')
    advance(state, 6, w, h)
    assert.equal(state.count, 1)
    for (let i = 0; i < 8; i++) state.enqueue('apple')
    advance(state, 3.6, w, h)
    assert.equal(state.phase, 'manual')
    assert.equal(state.help(), true)
    assert.equal(state.count, 2)
    assert.equal(state.queue, 7)
    state.resume()
    advance(state, 45, w, h)
    assert.equal(state.count, 9)
    assert.equal(state.helped, 1)
    assert.equal(state.queue, 0)
  }
})
test('progress follows reported work, handles failure and re-arms after retry', () => {
  const s = new Shift(samples[3].drawing)
  s.start()
  s.report(0.36)
  s.report(-1)
  s.report(0.1)
  s.report(NaN)
  advance(s, 4)
  assert.equal(s.progress, 0.36)
  assert.equal(s.phase, 'working')
  s.resolve(false)
  advance(s, 0.7)
  assert.equal(s.phase, 'failure')
  s.start()
  s.report(0.72)
  s.resolve(true)
  advance(s, 2.1)
  assert.equal(s.phase, 'success')
  assert.equal(s.progress, 1)
})
test('a grabbed employee collides with both the ceiling and the floor, then settles', () => {
  const s = new Shift(samples[1].drawing)
  const l = s.layout(350, 380)
  assert.ok(s.grab())
  s.moveGrab(-900, 12, l)
  s.release(-4, 5)
  advance(s, 4, 350, 380)
  assert.ok(s.x >= l.edge && s.x <= 1 - l.edge)
  assert.equal(s.z, 0)
  assert.equal(s.falling, false)
  assert.ok(Math.abs(s.squash) < 0.001)
})
test('long simulated shift remains bounded during idle, resume and job changes', () => {
  const s = new Shift(samples[2].drawing)
  const l = s.layout(320, 240)
  for (let sec = 0; sec < 6 * 3600; sec++) {
    if (sec % 240 === 0) s.enqueue('toast')
    if (sec % 240 === 60) s.start()
    if (sec % 240 === 62) s.resolve(sec % 480 === 62)
    if (sec % 240 === 90) s.setJob('pet')
    for (let k = 0; k < 20; k++) s.step(0.05, l, null)
    const p = s.pose(l)
    assert.ok([p.x, p.y, p.squash, p.speed, p.stride, p.tilt].every(Number.isFinite))
    assert.ok(p.x > 0 && p.x < l.w)
  }
  assert.equal(s.count, 90)
  assert.equal(s.queue, 0)
  assert.equal(s.awake, false)
  s.notice()
  assert.equal(s.awake, true)
})
