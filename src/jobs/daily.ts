import type { Point } from '../engine/types'
import { type Night, contact, distance, nights, port, tower, stormRadius } from './flight'

// Integer day and seeded integer coordinates keep gifts identical across
// locales, time zones and later visits. This generator is part of night1.
export function dayKey(date = new Date()) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}
export function isDay(day: number) {
  if (!Number.isInteger(day) || day < 10000101 || day > 99991231) return false
  return (
    day === dayKey(new Date(Math.floor(day / 10000), (Math.floor(day / 100) % 100) - 1, day % 100, 12))
  )
}
function permutations(items: number[]): number[][] {
  if (!items.length) return [[]]
  return items.flatMap(i => permutations(items.filter(j => i !== j)).map(order => [i, ...order]))
}
const orders = permutations([0, 1, 2, 3])
export function town(key: number) {
  if (!Number.isInteger(key)) return
  if (key >= 0 && key < nights.length) return nights[key]
  if (isDay(key)) return daily(key)
}
export function daily(day: number): Night {
  const date = String(day).slice(4, 6) + '/' + String(day).slice(6)
  const title: [string, string] = [date, date]
  let n = day
  const roll = (s: number) => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return Math.floor((n / 4294967296) * s)
  }
  // Rejection sampling keeps the moon, tower, plane and neighbouring targets
  // clear. Among 24 visit orders, keep a short route with steering clearance.
  for (let attempt = 0; attempt < 80; attempt++) {
    const points: Point[] = []
    for (let i = 0; i < 80 && points.length < 7; i++) {
      const p: Point = [62 + roll(351), 106 + roll(237)]
      if (
        distance(p, port) < 96 ||
        distance(p, tower) < 88 ||
        distance(p, [55, 58]) < 89 ||
        distance(p, [418, 212]) < 55
      )
        continue
      if (points.every(q => distance(p, q) >= (points.length < 4 ? 96 : 79))) points.push(p)
    }
    if (points.length !== 7) continue
    const lights = points.slice(0, 4),
      storms = points.slice(4)
    let via: Point[] = [],
      cost = 1060
    for (const order of orders) {
      const path = order.map(i => lights[i])
      let from = port,
        total = 0
      for (const to of [...path, tower]) {
        if (storms.some(p => contact(from, to, p, stormRadius + 7) !== Infinity)) {
          total = Infinity
          break
        }
        total += distance(from, to)
        from = to
      }
      if (total < cost) {
        via = path
        cost = total
      }
    }
    if (via.length && cost > 565)
      return { title, lights, storms, via, fuel: Math.ceil((cost + 72) / 10) * 10, day }
  }
  // The number of attempts is bounded even for a pathological input day.
  return { ...nights[4], title, day }
}
export function record(day: number, fuel?: number) {
  // Only the current day and one number, shared across the local crew.
  if (day !== dayKey()) return
  const key = 'ds.daily.1'
  try {
    const [stored, last] = (localStorage.getItem(key) ?? '').split('.').map(Number)
    const best =
      day === stored && Number.isInteger(last) && last >= 360 && last <= 1200 ? last : Infinity
    if (fuel !== undefined && fuel < best) localStorage.setItem(key, day + '.' + fuel)
    const minimum = Math.min(best, fuel ?? Infinity)
    if (Number.isFinite(minimum)) return minimum
  } catch {
    return fuel
  }
}
