/** Types for the adjacent, self-registering doodleshift.js browser script. */
export type DoodleItem = 'toast' | 'apple' | 'cake'
export type DoodleJob = 'pet' | 'cart' | 'pack'
export type DoodleTemper = 'eager' | 'dreamy' | 'grumpy' | 'nervous'
export type DoodlePhase =
  | 'idle' | 'seek' | 'catch' | 'walk' | 'send' | 'proud' | 'working' | 'success' | 'failure'

export interface DoodleStatus {
  phase: DoodlePhase
  job: DoodleJob
  count: number
  queue: number
  progress: number
  temper: DoodleTemper
}

export interface DoodleShiftElement extends HTMLElement {
  readonly status: DoodleStatus | null
  loadCard(file: Blob): Promise<boolean>
  learn(file: Blob): Promise<boolean>
  perform(): boolean
  readonly performing: boolean
  poke(): void
  deliver(item?: DoodleItem): boolean
  start(): void
  progress(value: number): void
  success(): void
  fail(): void
  reset(): void
  track<T>(task: PromiseLike<T>): Promise<T>
}

declare global {
  interface HTMLElementTagNameMap {
    'doodle-shift': DoodleShiftElement
  }

  interface HTMLElementEventMap {
    'shift:ready': CustomEvent<{ name: string; temper: DoodleTemper }>
    'shift:error': CustomEvent<{ reason: 'invalid-profile' }>
    'shift:delivery': CustomEvent<{ item: DoodleItem; count: number; human: false }>
    'shift:performed': CustomEvent<{ name: string }>
    'shift:state': CustomEvent<{ phase: DoodlePhase }>
  }
}
