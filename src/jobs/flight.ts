import type { Point } from '../engine/types'
import { clamp, mix } from '../engine/face'

export interface Night {
  day?: number
  title: [string, string]
  lights: Point[]
  storms: Point[]
  fuel: number
  via: Point[]
}
export const port: Point = [60, 335]
export const tower: Point = [420, 288]
export const nights: Night[] = [
  {
    title: ['Milk Run', '牛奶街'],
    lights: [
      [126, 207],
      [236, 135],
      [352, 184],
    ],
    storms: [],
    fuel: 720,
    via: [],
  },
  {
    title: ['The Gap', '两朵云之间'],
    lights: [
      [109, 153],
      [240, 303],
      [362, 136],
    ],
    storms: [
      [225, 180],
      [341, 290],
    ],
    fuel: 870,
    via: [],
  },
  {
    title: ['Crosswind', '横风巷'],
    lights: [
      [175, 302],
      [187, 127],
      [352, 189],
    ],
    storms: [
      [121, 205],
      [288, 221],
      [264, 343],
    ],
    fuel: 850,
    via: [
      [175, 302],
      [195, 197],
      [187, 127],
      [282, 125],
      [352, 189],
    ],
  },
  {
    title: ['The Switchback', '回头湾'],
    lights: [
      [319, 339],
      [129, 149],
      [358, 111],
    ],
    storms: [
      [160, 282],
      [287, 211],
      [389, 217],
    ],
    fuel: 1040,
    via: [
      [144, 363],
      [319, 339],
      [213, 242],
      [129, 149],
      [358, 111],
      [442, 159],
    ],
  },
  {
    title: ['Star Knots', '打个星星结'],
    lights: [
      [89, 151],
      [270, 317],
      [248, 111],
      [414, 144],
    ],
    storms: [
      [129, 251],
      [212, 204],
      [298, 222],
      [353, 308],
    ],
    fuel: 1070,
    via: [
      [62, 236],
      [89, 151],
      [148, 164],
      [167, 220],
      [270, 317],
      [255, 223],
      [248, 111],
      [414, 144],
    ],
  },
]
export function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

// Distance to *entry* in a disk, not the closest vertex. Both a slow hand and
// a two-tap line can cross a light or get caught in a storm between samples.
export function contact(a: Point, b: Point, p: Point, r: number) {
  const d = distance(a, b)
  const x = p[0] - a[0],
    y = p[1] - a[1]
  const outside = x * x + y * y - r * r
  if (outside <= 0) return 0
  if (!d) return Infinity
  const along = ((b[0] - a[0]) * x + (b[1] - a[1]) * y) / d
  const delta = along * along - outside
  if (along < 0 || delta < 0) return Infinity
  const enter = along - Math.sqrt(delta)
  return enter <= d ? enter : Infinity
}
export const stormRadius = 33
export const catchRadius = 27
export function plan(night: Night, points: Point[]) {
  const track = [port, ...points, tower]
  const lengths = [0]
  let miles = 0,
    danger = Infinity
  const pickups = night.lights.map(() => Infinity)
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1],
      b = track[i]
    night.lights.forEach(
      (p, j) => (pickups[j] = Math.min(pickups[j], miles + contact(a, b, p, catchRadius)))
    )
    night.storms.forEach(p => (danger = Math.min(danger, miles + contact(a, b, p, stormRadius))))
    miles += distance(a, b)
    lengths.push(miles)
  }
  const end = Math.min(miles, danger, night.fuel)
  const count = (d: number) => pickups.filter(m => m <= Math.min(d, end)).length
  const error: 'cloud' | 'fuel' | 'star' | '' =
    danger <= end ? 'cloud' : miles > night.fuel ? 'fuel' : count(end) === pickups.length ? '' : 'star'
  function at(d: number): Point {
    d = clamp(d, 0, miles)
    let low = 1,
      high = track.length - 1
    while (low < high) {
      const mid = (low + high) >> 1
      if (lengths[mid] < d) low = mid + 1
      else high = mid
    }
    const a = track[low - 1],
      b = track[low]
    const u = (d - lengths[low - 1]) / (lengths[low] - lengths[low - 1] || 1)
    return [mix(a[0], b[0], u), mix(a[1], b[1], u)]
  }
  return { night, track, lengths, miles, pickups, count, end, error, at }
}
export type Route = ReturnType<typeof plan>
export function guide(n: Night) {
  return n.via.length ? n.via : n.lights
}
