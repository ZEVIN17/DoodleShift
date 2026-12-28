import { noteText } from '../engine/passport'
import { samples, type Take } from './rehearsal'
import { town } from './daily'
import { plan } from './flight'
import type { Point } from '../engine/types'

// A second, optional plain text chunk. The old ID is still readable without
// this one. Save the performed positions, never raw events or wall clock times.
export type Invitation =
  | { job: 'show'; text: string; take: Take }
  | { job: 'night'; index: number; points: Point[]; score: number }
export function printTake(text: string, take: Take) {
  return 'show1.' + JSON.stringify([encodeURIComponent(noteText(text, 18)), take])
}
export function printRoute(index: number, points: Point[]) {
  return 'night1.' + JSON.stringify([index, points])
}
export function isTake(rows: unknown): rows is Take {
  if (!Array.isArray(rows) || rows.length !== samples) return false
  if (
    !rows.every(
      p =>
        Array.isArray(p) &&
        p.length === 3 &&
        p.every(Number.isInteger) &&
        p[0] >= 92 &&
        p[0] <= 388 &&
        p[1] >= 246 &&
        p[1] <= 399 &&
        p[2] >= 0 &&
        p[2] <= 3
    )
  )
    return false
  // Bound the distance per simulation tick just like the recorder does.
  if (
    rows.some(
      ([x, y], i) => i && (Math.abs(x - rows[i - 1][0]) > 21 || Math.abs(y - rows[i - 1][1]) > 18)
    )
  )
    return false
  return true
}
export function unpackTake(raw: string) {
  if (!raw.startsWith('show1.') || raw.length > 6000) return
  try {
    const data: unknown = JSON.parse(raw.slice(6))
    if (!Array.isArray(data) || data.length !== 2) return
    const [title, rows] = data
    if (typeof title !== 'string' || title.length > 216 || !isTake(rows)) return
    return { job: 'show' as const, text: noteText(decodeURIComponent(title), 18), take: rows }
  } catch {
    return
  }
}
export function unpack(raw: string): Invitation | undefined {
  if (!raw || raw.length > 70000) return
  if (raw.startsWith('show1.')) return unpackTake(raw)
  try {
    const dot = raw.indexOf('.')
    const kind = raw.slice(0, dot)
    const data: unknown = JSON.parse(raw.slice(dot + 1))
    if (!Array.isArray(data) || data.length !== 2) return
    const [first, rows] = data
    if (!Array.isArray(rows)) return
    if (kind === 'night1' && Number.isInteger(first) && rows.length > 0 && rows.length <= 1500) {
      if (
        !rows.every(
          p =>
            Array.isArray(p) &&
            p.length === 2 &&
            p.every(Number.isFinite) &&
            p[0] >= 30 &&
            p[0] <= 450 &&
            p[1] >= 70 &&
            p[1] <= 383
        )
      )
        return
      // The printed number is never a high score. Re-fly the submitted line.
      const n = town(first)
      if (!n) return
      const route = plan(n, rows)
      if (!route.error)
        return { job: 'night', index: first, points: rows, score: Math.ceil(route.miles) }
    }
  } catch {
    // A damaged or later edition may still contain a perfectly good ID.
  }
}
