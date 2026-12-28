import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'
import type { Drawing } from './types'

export const MAX_POINTS = 12000
export const MAX_STROKES = 128
const LIMIT = 240000
export type Profile = { name: string; drawing: Drawing }

export function cleanName(s: string) {
  return (
    Array.from(s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '').trim())
      .slice(0, 18)
      .join('') || 'Pip'
  )
}

/** Both the standalone component and the app accept the same bounded data.
 * No file metadata, object URLs, DOM fragments or executable strings travel. */
export function readProfile(input: unknown): Profile {
  const bad = () => {
    throw new TypeError('This employee card is smudged.')
  }
  if (!input || typeof input !== 'object') return bad()
  const { name, drawing } = input as Profile
  if (
    typeof name !== 'string' ||
    !Array.isArray(drawing) ||
    !drawing.length ||
    drawing.length > MAX_STROKES
  )
    return bad()
  let count = 0
  const valid = (n: number) => Number.isFinite(n) && Math.abs(n) <= 8192
  const tenth = (n: number) => Math.round(n * 10) / 10
  const ink: Drawing = drawing.map(stroke => {
    if (!stroke || typeof stroke !== 'object') return bad()
    const { color, size, points } = stroke
    if (
      typeof color !== 'string' ||
      !/^#[a-f0-9]{6}$/i.test(color) ||
      !valid(size) ||
      size < 1 ||
      size > 80 ||
      !Array.isArray(points) ||
      !points.length
    )
      return bad()
    count += points.length
    if (count > MAX_POINTS) return bad()
    return {
      color,
      size: tenth(size),
      points: points.map(p => {
        if (!Array.isArray(p) || p.length !== 2 || !p.every(valid)) return bad()
        return [tenth(p[0]), tenth(p[1])]
      }),
    }
  })
  return { name: cleanName(name), drawing: ink }
}
export function encodeProfile(input: Profile) {
  const { name, drawing } = readProfile(input)
  const bytes = strToU8(
    JSON.stringify([
      name,
      ...drawing.map(({ color, size, points }) => {
        let a = 0,
          b = 0
        return [
          color,
          size,
          ...points.flatMap(([x, y]) => {
            const u = Math.round(10 * x),
              v = Math.round(10 * y),
              dx = u - a,
              dy = v - b
            a = u
            b = v
            return [dx, dy]
          }),
        ]
      }),
    ])
  )
  if (bytes.length > LIMIT) throw new RangeError('Drawing too large.')
  const zip = deflateSync(bytes, { level: 8 })
  let text = ''
  for (let i = 0; i < zip.length; i += 8192) text += String.fromCharCode(...zip.subarray(i, i + 8192))
  return 'v1.' + btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export function decodeProfile(code: string): Profile {
  if (code.length > LIMIT || !/^v1\.[A-Za-z0-9_-]+$/.test(code))
    throw new TypeError('Unknown employee card.')
  const zip = Uint8Array.from(atob(code.slice(3).replace(/-/g, '+').replace(/_/g, '/')), c =>
    c.charCodeAt(0)
  )
  const bytes = inflateSync(zip, { out: new Uint8Array(LIMIT + 1) })
  if (bytes.length > LIMIT) throw new RangeError('Employee card too large.')
  const data = JSON.parse(strFromU8(bytes))
  if (!Array.isArray(data) || data.length > MAX_STROKES + 1) throw new TypeError('Bad card.')
  const [name, ...paths] = data
  return readProfile({
    name,
    drawing: paths.map(p => {
      if (!Array.isArray(p) || p.length < 4 || p.length % 2 !== 0) throw new TypeError('Bad path.')
      const points = []
      let x = 0,
        y = 0
      for (let i = 2; i < p.length; i += 2) {
        if (!Number.isInteger(p[i]) || !Number.isInteger(p[i + 1])) throw new TypeError('Bad point.')
        x += p[i]
        y += p[i + 1]
        points.push([x / 10, y / 10])
      }
      return { color: p[0], size: p[1], points }
    }),
  })
}
