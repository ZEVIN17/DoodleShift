import { chunkNameToType, encodeChunk, reader } from 'png-tools'
import { encodeProfile, decodeProfile, type Profile } from './profile'

// A ticket is public, editable game data. It has no authority over host jobs.
// It contains no files, commands, dates, browser IDs or task labels.
export interface Stamps {
  trips: number
  photos: number
  portraits: number
  boss: boolean
}
export type Member = Profile & Stamps & { note?: string; nap?: boolean }
// A note travels on a postcard, never in the worker's saved ID or crew.
export const NOTE_LENGTH = 48
export const CAPTION_LENGTH = 18
export function noteText(raw: string, limit = NOTE_LENGTH) {
  return Array.from(
    raw
      .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  )
    .slice(0, limit)
    .join('')
}
export function souvenir(member: Member, guest?: Member, message?: string, nap = false) {
  return (
    ticket(member, member) +
    (guest ? '~' + ticket(guest, guest) + (nap ? '*' : '') : '') +
    (message ? ':' + encodeURIComponent(noteText(message, guest ? CAPTION_LENGTH : NOTE_LENGTH)) : '')
  )
}
export const blank = (): Stamps => ({ trips: 0, photos: 0, portraits: 0, boss: false })
export const MAX_COUNT = 99999
export const MAX_FILE = 6 * 1024 * 1024
export function ticket(p: Profile, s: Stamps = blank()) {
  const a = [s.trips, s.photos, s.portraits].map(n => Math.min(MAX_COUNT, Math.max(0, Math.floor(n))))
  return encodeProfile(p) + '!' + [...a, Number(s.boss)].join('.')
}
export function restore(text: string): Member {
  if (typeof text !== 'string' || text.length > 240030) throw new Error('Invalid ID')
  const [code, stats, bad] = text.split('!')
  if (bad !== undefined) throw new Error('Invalid ID')
  const p = decodeProfile(code)
  if (stats === undefined) return { ...p, ...blank() }
  if (!/^\d{1,5}\.\d{1,5}\.\d{1,5}\.[01]$/.test(stats)) throw new Error('Invalid stamps')
  const [trips, photos, portraits, boss] = stats.split('.').map(Number)
  return { ...p, trips, photos, portraits, boss: boss === 1 }
}
export function mergeStamps(a: Stamps, b: Stamps): Stamps {
  return {
    trips: Math.min(MAX_COUNT, Math.max(a.trips, b.trips)),
    photos: Math.min(MAX_COUNT, Math.max(a.photos, b.photos)),
    portraits: Math.min(MAX_COUNT, Math.max(a.portraits, b.portraits)),
    boss: a.boss || b.boss,
  }
}
const label = 'DoodleShift\0'
const bonus = 'DoodleShiftReplay\0'
const EXTRA_LIMIT = 70000
const TEXT = chunkNameToType('tEXt')
const END = chunkNameToType('IEND')
const PIXELS = chunkNameToType('IDAT')
// Canvas generated PNGs always end with the twelve-byte IEND chunk.
// Insert one plain-ASCII tEXt entry without reading or re-encoding pixels.
export async function cardFile(
  canvas: HTMLCanvasElement,
  member: Member,
  guest?: Member,
  message?: string,
  nap = false,
  play = ''
) {
  const png = await new Promise<Blob>((ok, fail) =>
    canvas.toBlob(blob => (blob ? ok(blob) : fail(new Error('PNG export failed'))), 'image/png')
  )
  const entry = souvenir(member, guest, message, nap)
  const data = new TextEncoder().encode(label + entry)
  const chunks = [encodeChunk({ type: TEXT, data })]
  if (play) {
    if (play.length > EXTRA_LIMIT || /[^\x20-\x7e]/.test(play)) throw new Error('Invalid replay')
    chunks.push(encodeChunk({ type: TEXT, data: new TextEncoder().encode(bonus + play) }))
  }
  return new Blob([png.slice(0, -12), ...chunks, png.slice(-12)], {
    type: 'image/png',
  })
}
export function parseTicket(text: string) {
  if (text.length > 480662) throw new Error('Oversized ID')
  // A literal ~ survives encodeURIComponent, so split the message off first.
  const i = text.indexOf(':')
  if (i >= 0 && text.length - i > 600) throw new Error('Oversized note')
  const entries = (i < 0 ? text : text.slice(0, i)).split('~')
  if (entries.length > 2) throw new Error('Too many workers')
  const nap = entries.length === 2 && entries[1].endsWith('*')
  if (nap) entries[1] = entries[1].slice(0, -1)
  const list = entries.map(restore)
  if (nap) list.forEach(m => (m.nap = true))
  if (i >= 0) {
    const message = noteText(
      decodeURIComponent(text.slice(i + 1)),
      list.length === 2 ? CAPTION_LENGTH : NOTE_LENGTH
    )
    // In a pair the caption belongs to the frame, whichever person opens it.
    list.forEach(m => (m.note = message))
  }
  return list
}
export async function readCard(file: Blob) {
  return (await readDelivery(file)).items
}
export async function readDelivery(file: Blob) {
  if (file.size > MAX_FILE) throw new Error('Oversized PNG')
  const bytes = new Uint8Array(await file.arrayBuffer())
  let chunks = 0,
    pixels = false,
    end = false,
    entry = '',
    extra = '',
    seen = false
  reader(bytes, { copy: false, checkCRC: true }, (type, data) => {
    if (++chunks > 4096) throw new Error('Too many chunks')
    if (type === PIXELS && data.length) pixels = true
    if (type === END && !data.length) end = true
    if (type !== TEXT || data.length > 480680) return
    if (
      data.length >= bonus.length &&
      data.subarray(0, bonus.length).every((v, i) => v === bonus.charCodeAt(i))
    ) {
      extra =
        seen || data.length > EXTRA_LIMIT + bonus.length
          ? ''
          : new TextDecoder().decode(data.subarray(bonus.length))
      seen = true
      return
    }
    if (
      data.length <= label.length ||
      !data.subarray(0, label.length).every((v, i) => v === label.charCodeAt(i))
    )
      return
    if (entry) throw new Error('Ambiguous ID')
    entry = new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(label.length))
  })
  if (!entry || !pixels || !end) throw new Error('No employee in this PNG')
  return { items: parseTicket(entry), extra }
}
