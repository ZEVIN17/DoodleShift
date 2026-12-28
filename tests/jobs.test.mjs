import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
const load = async file => {
  const { outputFiles } = await build({
    entryPoints: [file],
    bundle: true,
    format: 'esm',
    target: 'es2022',
    write: false,
    platform: 'node',
  })
  return import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
}
const { choices, drawOne } = await load('src/jobs/draw.ts')
test('the pond has one ticket per distinct option, including comma lists, combining marks and emoji', () => {
  const { options, error, duplicate } = choices('咖啡、 西瓜，西瓜 🍉\nCafé, Cafe\u0301；西瓜')
  assert.deepEqual(options, ['咖啡', '西瓜', '西瓜 🍉', 'Café'])
  assert.equal(duplicate, true)
  assert.equal(error, null)
  assert.equal(choices('  x \r\n x').error, 'few')
  assert.equal(choices('x,' + '🍕'.repeat(24)).error, null)
  assert.equal(choices('x,' + '🍕'.repeat(25)).error, 'long')
  assert.equal(choices(Array.from({ length: 25 }, (_, i) => i).join(',')).error, 'many')
})
test('a finite pond exhausts every ticket exactly once, including a rejected draw', () => {
  const source = [2 ** 32 - 1, 5, 7, 5],
    bag = ['A', 'B', 'C']
  assert.deepEqual(
    [1, 2, 3].map(() => drawOne(bag, () => source.shift())),
    ['C', 'B', 'A']
  )
  assert.equal(source.length, 0)
  assert.throws(() => drawOne([]))
  for (let n = 2; n <= 24; n++) {
    const original = Array.from({ length: n }, (_, i) => 'item' + i),
      remaining = original.slice()
    const drawn = original.map(() => drawOne(remaining))
    assert.deepEqual(drawn.sort(), original.sort())
  }
})

const { plan, guide, port, tower, nights, contact } = await load('src/jobs/flight.ts')
test('every district has a reachable flight, with a precise landing and room for wobbles', () => {
  assert.equal(nights.length, 5)
  for (const n of nights) {
    const r = plan(n, guide(n))
    assert.equal(r.error, '', n.title[0])
    assert.ok(n.fuel - r.end >= 40)
    assert.deepEqual(r.at(-1), port)
    assert.deepEqual(r.at(r.end + 1), tower)
    assert.equal(r.count(0), 0)
    assert.equal(r.count(r.end), n.lights.length)
    const repeated = plan(n, [port, ...guide(n).flatMap(p => [p, p]), tower])
    assert.equal(repeated.end, r.end)
    assert.equal(repeated.error, '')
    for (let i = 0; i < r.lengths.length; i++) {
      const p = r.at(r.lengths[i])
      assert.ok(p.every((x, j) => Math.abs(x - r.track[i][j]) < 1e-6))
    }
  }
})
test('continuous intersections work between events, in either direction, including tangency and misses', () => {
  assert.equal(contact([0, 0], [100, 0], [50, 0], 10), 40)
  assert.equal(contact([100, 0], [0, 0], [50, 0], 10), 40)
  assert.equal(contact([0, 0], [100, 0], [50, 10], 10), 50)
  assert.equal(contact([0, 0], [100, 0], [50, 11], 10), Infinity)
  assert.equal(contact([0, 0], [0, 0], [2, 0], 1), Infinity)
  assert.equal(contact([0, 0], [0, 0], [2, 0], 2), 0)
  assert.equal(plan(nights[0], [[232, 144]]).error, 'star')
  const r = plan(nights[1], [[390, 25]])
  assert.equal(r.error, 'cloud')
  assert.ok(r.end < r.miles)
  assert.equal(plan(nights[0], [[384, 72], port]).error, 'fuel')
})

const { Rehearsal, poseAt, stunt, samples, floor, ticks } = await load('src/jobs/rehearsal.ts')
test('the stage records impulses even between ticks, with bounded bounces and a consistent landing', () => {
  const tap = new Rehearsal()
  tap.grab([0, 0])
  tap.drop()
  const recorded = tap.finish()
  assert.equal(recorded.length, samples)
  assert.ok(recorded[9][0] < 185)
  assert.ok(recorded[9][1] < 335)
  assert.equal(recorded.at(-1)[1], floor)
  const touch = new Rehearsal()
  touch.key('ArrowRight', true)
  touch.key('ArrowRight', false)
  touch.key('ArrowUp', true)
  touch.cue(1)
  const leap = touch.finish()
  assert.ok(leap[24][0] > 248)
  assert.ok(leap[24][1] < 270)
  assert.ok(poseAt(leap, 0.15).wave > 0)
  assert.equal(poseAt(leap, 10).wave, 0)
  for (const take of [recorded, leap, stunt()]) {
    assert.equal(take.length, 337)
    take.forEach(([x, y, m], i) => {
      assert.ok(x >= 92 && x <= 388 && y >= 246 && y <= 399)
      const f = poseAt(take, i / ticks)
      assert.ok(Math.abs(f.x - x) < 1e-6 && Math.abs(f.y - y) < 1e-6)
      assert.equal(f.act, m)
    })
  }
  assert.deepEqual(stunt(), stunt())
})

const { unpack, printTake, printRoute } = await load('src/jobs/encore.ts')
test('an invitation carries a bounded performance or a flight that earns its own score', () => {
  const movie = stunt()
  assert.deepEqual(unpack(printTake('冰糖 🍎! <b>', movie)), {
    job: 'show',
    text: '冰糖 🍎! <b>',
    take: movie,
  })
  for (const [index, n] of nights.entries()) {
    const points = guide(n)
    assert.deepEqual(unpack(printRoute(index, points)), {
      job: 'night',
      index,
      points,
      score: Math.ceil(plan(n, points).miles),
    })
  }
  for (const bad of [
    'a'.repeat(70001),
    'night1.{}',
    'show2.[]',
    'show1.not-a-film',
    printRoute(1, [[100, 250]]),
    printRoute(1, [[225, 180]]),
    printRoute(0, [[null, 150], ...guide(nights[0])]),
    printRoute(-1, guide(nights[0])),
    printTake('oops', movie.slice(1)),
    ...[
      [240, 391, -1],
      [391, 330, 2],
      [92.2, 254, 1],
      [388, 246, 2],
    ].map(p => printTake('bad', [...movie.slice(0, -1), p])),
  ])
    assert.equal(unpack(bad), undefined)
  const lively = new Rehearsal()
  for (let i = 0; i < 300; i++) {
    lively.grab(i % 32 > 16 ? [550, 630] : [-100, -150])
    lively.step()
  }
  assert.deepEqual(unpack(printTake('flip', lively.finish()))?.take, lively.frames)
})

const { motionCode, parseMotion, motionFromExtra } = await load('src/jobs/motion.ts')
test('a component only learns motion, with a fixed-size round trip and bounded decoder', () => {
  const take = stunt()
  const data = motionFromExtra(printTake('no names', take))
  assert.equal(motionCode(take), data)
  assert.equal(data.length, 1351)
  assert.deepEqual(parseMotion(data), take)
  assert.equal(parseMotion('m1.' + 'A'.repeat(1348)), undefined)
  assert.equal(parseMotion(data.slice(1)), undefined)
  assert.equal(motionFromExtra(printRoute(1, guide(nights[1]))), undefined)
  assert.throws(() => motionCode([[20, 35, 1]]))
})

const { dayKey, daily, isDay } = await load('src/jobs/daily.ts')
test('3,653 consecutive dates generate distinct, reachable night shifts with a route that still works after mailing', () => {
  assert.equal(isDay(20260229), false)
  assert.equal(isDay(20280229), true)
  const layouts = new Set()
  for (let i = 0; i < 3653; i++) {
    const date = dayKey(new Date(2026, 0, 1 + i, 12))
    const n = daily(date)
    const f = plan(n, guide(n))
    assert.equal(f.error, '', String(date))
    assert.equal(f.count(f.end), 4)
    assert.ok(f.end < n.fuel - 40)
    layouts.add(JSON.stringify(n.lights))
    const info = unpack(printRoute(date, guide(n)))
    assert.equal(info?.score, Math.ceil(f.miles))
    assert.equal(info?.index, date)
  }
  assert.equal(layouts.size, 3653)
  assert.equal(unpack(printRoute(20270229, guide(nights[0]))), undefined)
})
