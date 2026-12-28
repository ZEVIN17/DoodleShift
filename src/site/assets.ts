// The double-click edition supplies embedded assets through an esbuild alias.
// The web build keeps the big files lazy and relative to the deployment path.
export const assets = {
  logo: './logo.svg',
  movie(cn: boolean) {
    const suffix = cn ? '-zh' : ''
    const film = './media/trailer' + suffix
    return {
      src: film + '.mp4',
      captions: film + '.vtt',
      poster: './media/poster' + suffix + '.png',
      release() {},
    }
  },
  examples: './examples/index.html',
  desk: './lib/desk.html',
  runner: './lib/shift.mjs',
  script: './lib/doodleshift.js',
}
