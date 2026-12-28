declare module 'png-tools' {
  export function reader(
    bytes: Uint8Array,
    options: { copy: boolean; checkCRC: boolean },
    read: (type: number, data: Uint8Array) => void
  ): void
  export function chunkNameToType(name: string): number
  export function encodeChunk(chunk: { type: number; data: Uint8Array }): Uint8Array<ArrayBuffer>
}
