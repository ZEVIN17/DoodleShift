// Wall clock time survives background throttling, display sleep and page reload.
// Drawing frames are never used to count minutes.
export const lengths = [30, 60, 300, 900, 1500, 2700, 3600]
type State = 'ready' | 'working' | 'paused' | 'done'
export type Clock = {
  phase: State
  duration: number
  until: number
  remaining: number
  edition: number
}
export const ready = (duration = 30, edition = 0): Clock => ({
  phase: 'ready',
  duration,
  until: 0,
  remaining: duration * 1000,
  edition,
})
export function resume(s: Clock, now: number): Clock {
  return { ...s, phase: 'working', until: now + s.remaining }
}
export function remaining(s: Clock, now: number) {
  return s.phase === 'working' ? Math.max(0, Math.min(s.duration * 1000, s.until - now)) : s.remaining
}
export function suspend(s: Clock, now: number): Clock {
  return { ...s, phase: 'paused', until: 0, remaining: remaining(s, now) }
}
export function finish(s: Clock): Clock {
  return { ...s, phase: 'done', remaining: 0, until: 0 }
}
export function readClock(raw: string | null, edition: number): Clock {
  if (raw && raw.length < 300) {
    try {
      const v = JSON.parse(raw)
      if (
        lengths.includes(v.duration) &&
        ['ready', 'working', 'paused', 'done'].includes(v.phase) &&
        Number.isSafeInteger(v.edition) &&
        v.edition >= 0 &&
        v.edition < 100000 &&
        Number.isSafeInteger(v.until) &&
        v.until >= 0 &&
        Number.isSafeInteger(v.remaining) &&
        v.remaining >= 0 &&
        v.remaining <= v.duration * 1000 &&
        v.edition >= edition - (v.phase === 'done' ? 1 : 0)
      )
        return v
      if (lengths.includes(v.duration)) return ready(v.duration, edition)
    } catch {}
  }
  return ready(30, edition)
}
export function digits(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}
