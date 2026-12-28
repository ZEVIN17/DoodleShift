# Contributing to DoodleShift

[简体中文](CONTRIBUTING.zh-CN.md) · [Development guide](docs/DEVELOPMENT.md) · [Component API](docs/COMPONENT.md)

A drawing with a funny walk makes an excellent bug report. A patch can start with a single crooked line.

## Share a reproducible problem

- Say where it happened. The studio, an embedded worker, an offline desk and the terminal kit have different lifetimes. Include the browser, OS, viewport and input device. For a terminal issue, include your Node version and a harmless command that shows the same behavior.
- Give the shortest steps, what you expected and what occurred. A sketch, a few points or a cropped screenshot often suffice. For a rendering problem, say whether the drawing changed after a resize, a reload or a trip through a PNG.
- Use a disposable drawing for file bugs. Original PNGs and links can carry names, strokes, stamps, a second drawing or a personal message. Keep personal photos, private paths, credentials and terminal transcripts out of public reports.

## Try a small change

Use Node.js 22.12 or newer with npm. From the repository root, run `npm ci` and `npm run dev`. Open [the studio](http://127.0.0.1:4271/?lang=en). To change only the host example, open [its HTML file](public/examples/index.html) directly.

- **New integration.** Connect a real action in the host. Keep business data and permissions there. An operation that stops or loses contact needs a distinct outcome. The [terminal kit](docs/TERMINAL.md) is one example.
- **New artwork or motion.** Compare a dot, a tall line and a face. Try a narrow screen, reduced motion, touch and keyboard controls. For film changes, start with [a proof frame](film/README.md).
- **New export or interface.** Check English and Simplified Chinese. Keep an old ID working, preview unfamiliar files before adopting a character, and test with storage unavailable. Keep the basic toy usable offline without an account.

## Check the patch

```sh
npm test
npm run test:browser
```

The browser command builds the site before launching Chrome. For file handling, test WebKit too when available. For changes to embedded assets, run `npm run portable` followed by `npm run check:portable`. The [development guide](docs/DEVELOPMENT.md) lists the other checks.

Include a short regression case and report the checks you ran, along with any gaps. For visual changes, a before-and-after pair from the same drawing helps. Review regenerated files in `public/lib/` and `public/NOTICES.txt` with the source changes. Keep declarations and both language guides in sync. Leave temporary files, private drawings, `dist/` and `release/` out of the patch.

Use original work or include compatible terms and attribution for any new assets. Contributions are made under the project’s [MIT license](LICENSE).
