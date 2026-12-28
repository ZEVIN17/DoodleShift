import { buildDesk } from './desk.mjs'
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
const dependencies = ['perfect-freehand', 'fflate']
const license = await Promise.all(
  dependencies.map(
    async name => name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8'))
  )
)
license.push('png-tools\n' + (await readFile('node_modules/png-tools/LICENSE.md', 'utf8')))
const own = await readFile('LICENSE', 'utf8')
await mkdir('public/lib', { recursive: true })
const result = await build({
  entryPoints: ['src/element.ts'],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  legalComments: 'none',
  banner: { js: '/*!\n' + [own, ...license].join('\n\n') + '\n*/' },
  write: false,
})
const js = result.outputFiles[0].contents
await writeFile('public/lib/doodleshift.js', js)
console.log('DoodleShift component:', js.length, 'bytes,', gzipSync(js).length, 'gzip')
const extras = [
  ['gifenc', 'gifenc/LICENSE.md'],
  ['Fredoka', '@fontsource-variable/fredoka/LICENSE'],
  ['Kalam', '@fontsource/kalam/LICENSE'],
  ['Nunito', '@fontsource-variable/nunito/LICENSE'],
]
const notices = await Promise.all(
  extras.map(async ([name, path]) => name + '\n' + (await readFile('node_modules/' + path, 'utf8')))
)
// The published ts-webp package declares MIT without a separate license file.
notices.push(
  '@stacksjs/ts-webp · MIT · Chris Breuer and contributors\nhttps://github.com/stacksjs/ts-webp\n\n' +
    own.slice(own.indexOf('Permission is hereby granted'))
)
await writeFile(
  'public/NOTICES.txt',
  [own, ...license, ...notices].join('\n\n').replace(/[ \t]+$/gm, '')
)

await buildDesk()
