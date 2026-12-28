import { unpackTake, isTake } from './encore'
import { samples, type Take } from './rehearsal'

// Fixed-size base64url. Only quantized foot positions and the cue go into
// the element attribute, never a private title, drawing or contact details.
export function motionCode(take: Take) {
  if (!isTake(take)) throw new Error('Bad take')
  let bytes = ''
  for (const [x, y, cue] of take) bytes += String.fromCharCode(x & 255, y - 246, ((x >>> 8) << 2) | cue)
  return 'm1.' + btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_')
}
export function parseMotion(code: string): Take | undefined {
  if (code.length !== 3 + samples * 4 || !/^m1\.[a-zA-Z0-9_-]+$/.test(code)) return
  const raw = atob(code.slice(3).replace(/-/g, '+').replace(/_/g, '/'))
  const take = []
  for (let i = 0; i < raw.length; i += 3) {
    const hi = raw.charCodeAt(i + 2)
    take.push([raw.charCodeAt(i) + (hi >> 2) * 256, raw.charCodeAt(i + 1) + 246, hi & 3])
  }
  if (isTake(take)) return take
}
export function motionFromExtra(extra: string) {
  if (!extra.startsWith('show1.')) return
  const play = unpackTake(extra)
  if (play?.job === 'show') return motionCode(play.take)
}
