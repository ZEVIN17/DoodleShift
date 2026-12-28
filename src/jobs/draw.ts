/** A finite bag of distinct options. Equal text gets one ticket. */
export function choices(input: string) {
  const entries = input
    .normalize('NFC')
    .split(/[\r\n,，、;；]+/u)
    .map(line =>
      line
        .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/gu, ' ')
        .replace(/\s+/gu, ' ')
        .trim()
    )
    .filter(Boolean)
  const options = Array.from(new Set(entries))
  const error: 'few' | 'many' | 'long' | null =
    options.length < 2
      ? 'few'
      : options.length > 24
        ? 'many'
        : options.some(v => Array.from(v).length > 24)
          ? 'long'
          : null
  return { options, error, duplicate: entries.length !== options.length }
}
export function drawOne(
  options: string[],
  source: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]
) {
  if (!options.length) throw new Error('Empty pond')
  const limit = Math.floor(2 ** 32 / options.length) * options.length
  let sample = source()
  while (sample >= limit) sample = source()
  return options.splice(sample % options.length, 1)[0]
}
