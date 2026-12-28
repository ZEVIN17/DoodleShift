import { blank, mergeStamps, ticket, restore, type Member, type Stamps } from '../engine/passport'
import { encodeProfile, type Profile } from '../engine/profile'

// Keep the most recently used employees together. Read before writing so a
// companion window can bring a finished portrait back to a live studio.
export const DRAWER = 'ds.crew.2'
export const LIMIT = 12
// The timer key only needs a short local bucket. The employee code itself
// remains inside the bounded collection and never appears in a storage key.
export function clockKey(code: string) {
  let hash = 2166136261
  for (let i = 0; i < code.length; i++) hash = Math.imul(hash ^ code.charCodeAt(i), 16777619)
  return 'ds.session.2.' + (hash >>> 0).toString(36)
}
function clearTime(code: string) {
  try {
    localStorage.removeItem(clockKey(code))
  } catch {}
}
let fallback: string[] = []
export let durable = true
function codes(): string[] {
  if (!durable) return fallback
  try {
    const raw = localStorage.getItem(DRAWER)
    if (!raw) return []
    const list = JSON.parse(raw)
    if (!Array.isArray(list)) return []
    return list.slice(0, LIMIT).filter((s: unknown) => typeof s === 'string' && s.length <= 240030)
  } catch {
    durable = false
    return fallback
  }
}
function store(values: string[]) {
  fallback = values.slice(0, LIMIT)
  try {
    localStorage.setItem(DRAWER, JSON.stringify(fallback))
    durable = true
    for (const item of values.slice(LIMIT)) clearTime(item.split('!')[0])
  } catch {
    durable = false
  }
}
export function latest() {
  for (const code of codes()) {
    try {
      return restore(code)
    } catch {}
  }
}
export function members(): Member[] {
  return codes().flatMap(s => {
    try {
      return [restore(s)]
    } catch {
      return []
    }
  })
}
export function forget(code: string) {
  store(codes().filter(v => v.split('!')[0] !== code))
  clearTime(code)
}
export function find(code: string): Member | undefined {
  const match = codes().find(v => v.startsWith(code + '!'))
  if (match)
    try {
      return restore(match)
    } catch {}
}
export function update(p: Profile, marks: Stamps = blank(), before?: string) {
  const code = encodeProfile(p)
  const next = { ...p, ...mergeStamps(marks, find(code) ?? blank()) }
  store([
    ticket(next, next),
    ...codes().filter(v => !v.startsWith(code + '!') && (!before || !v.startsWith(before + '!'))),
  ])
  if (before && before !== code) clearTime(before)
  return next
}
export function current(p: Profile, marks: Stamps = blank()): Member {
  return { ...p, ...mergeStamps(marks, find(encodeProfile(p)) ?? blank()) }
}
