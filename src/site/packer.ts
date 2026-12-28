export type Packed = {
  blob: Blob
  width: number
  height: number
  name: string
  preview: HTMLCanvasElement
}
export type Issue = 'type' | 'large' | 'broken' | 'encoding'
const maxBytes = 12 * 1024 * 1024
// Use only decoded pixels. The original filename, EXIF data and image bytes
// are never included in a profile or sent to the network.
export async function packPhoto(file: File, report: (done: number) => void): Promise<Packed> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('type')
  if (file.size > maxBytes) throw new Error('large')
  report(0.1)
  const source = await createImageBitmap(file).catch(() => {
    throw new Error('broken')
  })
  try {
    report(0.42)
    if (source.width * source.height > 40_000_000) throw new Error('large')
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 1280 / Math.max(source.width, source.height))
    const width = (canvas.width = Math.max(1, Math.round(source.width * ratio)))
    const height = (canvas.height = Math.max(1, Math.round(source.height * ratio)))
    const c = canvas.getContext('2d')!
    c.imageSmoothingQuality = 'high'
    c.drawImage(source, 0, 0, width, height)
    report(0.76)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        result => (result ? resolve(result) : reject(new Error('encoding'))),
        'image/webp',
        0.82
      )
    )
    report(1)
    // The prop uses a small separate texture. It is never serialized.
    const preview = document.createElement('canvas')
    preview.width = preview.height = 256
    const crop = Math.min(width, height)
    preview
      .getContext('2d')!
      .drawImage(canvas, (width - crop) / 2, (height - crop) / 2, crop, crop, 0, 0, 256, 256)
    const ext = blob.type === 'image/webp' ? '.webp' : '.png'
    return { blob, width, height, preview, name: 'doodleshift-' + width + 'x' + height + ext }
  } finally {
    source.close()
  }
}
