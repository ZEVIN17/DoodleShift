export type Cue =
  'pen' | 'tap' | 'pop' | 'land' | 'ding' | 'fail' | 'stamp' | 'snore' | 'pitch' | 'lift' | 'bounce'
let context: AudioContext | undefined
let enabled = true
try {
  enabled = localStorage.getItem('ds.mute') !== '1'
} catch {}
export function muted() {
  return !enabled
}
export function toggle() {
  enabled = !enabled
  try {
    localStorage.setItem('ds.mute', enabled ? '0' : '1')
  } catch {}
  unlock()
}
export function unlock() {
  if (!enabled || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => {})
  } catch {}
}
// Short, non-musical foley. Frequency and envelope follow an individual
// contact, with tiny variations so dropped parcels have a little weight.
export function cue(what: Cue) {
  const c = context
  if (!enabled || !c || c.state !== 'running') return
  const curves: Record<Cue, number[]> = {
    tap: [360, 175, 0.064],
    pen: [980, 350, 0.038],
    pop: [325, 921, 0.142],
    land: [126, 49, 0.18],
    ding: [1288, 1250, 0.31],
    fail: [300, 85, 0.38],
    stamp: [255, 40, 0.11],
    snore: [105, 230, 0.42],
    pitch: [428, 145, 0.23],
    lift: [226, 540, 0.14],
    bounce: [311, 90, 0.095],
  }
  const [a, b, len] = curves[what]
  const o = c.createOscillator(),
    g = c.createGain(),
    t = c.currentTime
  o.type = what === 'fail' || what === 'stamp' ? 'triangle' : 'sine'
  o.frequency.setValueAtTime(a * (0.96 + Math.random() * 0.08), t)
  o.frequency.exponentialRampToValueAtTime(b, t + len * 0.64)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(what === 'pen' ? 0.025 : 0.074, t + 0.009)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g)
  g.connect(c.destination)
  o.start(t)
  o.stop(t + len + 0.01)
}
