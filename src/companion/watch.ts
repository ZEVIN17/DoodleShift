// A file:// desk has no server, no background process and no browser permissions.
// It reads only the custom properties in its own adjacent stylesheet.
export type ShiftSignal = 'ready' | 'running' | 'waiting' | 'pass' | 'fail' | 'stopped' | 'offline'
export type DeskEvent = {
  state: ShiftSignal
  ticket: string
  source: 'command' | 'signal' | 'desk'
  /** First snapshot on opening or recovering. Do not count it as a new result. */
  replay: boolean
}

type Snapshot = Omit<DeskEvent, 'replay'>
const offline: Snapshot = { state: 'offline', ticket: '0', source: 'desk' }

function readSheet(): Snapshot {
  const style = getComputedStyle(document.documentElement)
  const value = (key: string) => style.getPropertyValue('--ds-' + key).trim()
  const state = value('state')
  const source = value('source')
  const ticket = value('ticket')
  if (
    !/^(ready|running|waiting|pass|fail|stopped)$/.test(state) ||
    !/^[a-z0-9-]{1,64}$/.test(ticket) ||
    (source !== 'command' && source !== 'signal' && source !== 'desk')
  )
    return offline
  if (state === 'running' && source === 'command') {
    // A crash or force quit can leave a running marker with no final result.
    const pulse = Number(value('pulse'))
    if (!Number.isFinite(pulse) || Math.abs(Date.now() - pulse) > 20000) return offline
  }
  return { state: state as ShiftSignal, source, ticket }
}

export function watch(callback: (event: DeskEvent) => void): () => void {
  if (location.protocol !== 'file:') {
    callback({ ...offline, replay: true })
    return () => {}
  }

  let closed = false
  let last: Snapshot | undefined
  let pending: HTMLLinkElement | undefined
  let timer = 0
  let seq = 0
  function clearPending() {
    window.clearTimeout(timer)
    if (!pending) return
    pending.onload = pending.onerror = null
    pending.remove()
    pending = undefined
  }
  function sample(next: Snapshot) {
    if (closed) return
    clearPending()
    const prev = last
    last = next
    const busy = next.state === 'running'
    const delay = document.hidden
      ? busy
        ? 1500
        : 4000
      : busy
        ? 260
        : next.state === 'offline'
          ? 2000
          : 650
    timer = window.setTimeout(poll, delay)
    if (prev?.ticket === next.ticket && prev.state === next.state && prev.source === next.source) return
    callback({ ...next, replay: !prev || prev.state === 'offline' })
  }
  function poll() {
    if (closed) return
    clearPending()
    const sheet = document.createElement('link')
    pending = sheet
    sheet.rel = 'stylesheet'
    // Reusing an identical file: URL can return the first cached sheet in WebKit.
    sheet.href = new URL('status.css?v=' + Date.now() + '-' + ++seq, location.href).href
    sheet.onload = () => sample(readSheet())
    sheet.onerror = () => sample(offline)
    timer = window.setTimeout(() => sample(offline), 5000)
    document.head.appendChild(sheet)
  }
  document.addEventListener('visibilitychange', poll)
  poll()
  return () => {
    closed = true
    document.removeEventListener('visibilitychange', poll)
    clearPending()
  }
}
