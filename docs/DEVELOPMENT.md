# Inside DoodleShift

[简体中文](DEVELOPMENT.zh-CN.md) · [Studio](../README.md) · [Component API](COMPONENT.md) · [Terminal kit](TERMINAL.md) · [Contributing](../CONTRIBUTING.md)

## Choose a starting point

- **Play offline.** [Download the portable studio](https://github.com/ZEVIN17/DoodleShift/releases/latest/download/DoodleShift.zip), unzip it and open `DoodleShift.html`. The single file includes both films at 720p.
- **Run the source edition.** Extract the [project ZIP](https://github.com/ZEVIN17/DoodleShift/archive/refs/heads/main.zip) and double-click `DoodleShift.html`. Keep `public/media/` beside it for the 1080p films. Run `npm run build` after source changes to refresh this entry and `dist/`. Use `npm run check:portable -- --repo` to test the source ZIP edition in Chrome.

- **Build something with your own drawing.** Open [the two examples](../public/examples/index.html) from a clone, import an ID and save the HTML. Copy `public/lib/doodleshift.js` beside it. This path needs only a browser.
- **Change the studio or the animation.** Use Node.js 22.12 or newer and npm. Run the following commands from the repository root. They install locked dependencies and serve the studio on [127.0.0.1:4271](http://127.0.0.1:4271/?lang=en).

```sh
npm ci
npm run dev
```

The studio imports TypeScript source. Downloads and [the examples](http://127.0.0.1:4271/examples/index.html?lang=en) use files generated in `public/lib/`. The dev command refreshes them at startup. If you edit the engine, component, companion or terminal helper while the server is running, run `npm run component` and reopen the example or download a fresh copy.

## Publish the offline studio

`npm run portable` builds `release/DoodleShift.zip`. Run `npm run check:portable` to try its HTML offline in Chrome. The [release workflow](../.github/workflows/release.yml) publishes when a versioned note such as [v2.3.0.md](../.github/releases/v2.3.0.md) reaches `main` in this repository. The filename must match the version in `package.json` with a `v` prefix. Use a new version for a new build. The workflow leaves existing releases intact.

The ZIP contains only `DoodleShift.html`. The workflow compares the extracted file to the build, tests the studio offline, then uploads the ZIP and includes its SHA-256 checksum in the bilingual release notes. Keep the asset name `DoodleShift.zip` so the download links on both homepages keep working.

## Update the live studio

[Play online](https://zevin17.github.io/DoodleShift/en.html) · [中文版](https://zevin17.github.io/DoodleShift/zh.html)

Run `npm run build:pages` from the public checkout. It reads `homepage` in `package.json` for the sharing links and checks that the two main films have matching captions. To release, publish the contents of `dist/` including `.nojekyll` at the root of [`gh-pages`](https://github.com/ZEVIN17/DoodleShift/tree/gh-pages). Pushing to `main` alone leaves the live site unchanged. Check both links above after deployment.

## Where a stroke goes

| Layer | Responsibility |
| --- | --- |
| [Editor](../src/site/editor.ts) and [ink](../src/engine/ink.ts) | Record colored paths and single taps. Keep up to 48 undo steps and change the camera on resize. Convert the original points to outlines with perfect-freehand. |
| [Rig](../src/engine/rig.ts) and [actor](../src/engine/actor.ts) | A 144 × 144 occupancy grid with a four-cell rim finds the outside of the paper, closed regions and possible facial features. The actor paints the original paths, adds hands and planted shoes, and derives a repeatable temperament from the drawing. |
| [Shift](../src/engine/shift.ts), [scene](../src/engine/scene.ts) and [surface](../src/engine/surface.ts) | Advance the simulation, translate gestures, size the canvas and pause offscreen work. The simulation consumes elapsed time and explicit events. |
| [Studio](../src/site/workplace.ts) and [component](../src/element.ts) | The studio adds game rules, storage and export controls. Each custom element owns an independent worker and reports events to its host. |
| [Sharing](../src/site/social.ts) and [GIF export](../src/site/loop.ts) | [Two actors](../src/site/duet.ts) share a pose, or [a messenger](../src/site/post.ts) unfolds a note. GIFs redraw six seconds at 480 × 480, 15 frames per second. Closing the dialog cancels the export. |

For a new pose, pass `Actor.paint(ctx, pose)` a floor contact point `x, y` in drawing coordinates, the longer ink dimension in `size` and `time` in seconds. Standing height is `actor.height * size`. Positive `lift` raises the body above its shadow. `tilt` is in radians. At the original bounds, `wake: 0` gives the sketch and `wake: 1` the live pose. Compare a dot, a tall stroke and a face with drawn eyes before changing the rig.

## Add a job

1. **Host feedback.** Use `track(promise)` for a result or `start()`, measured `progress(ratio)` and `success()` or `fail()` for a transfer. For work that can overlap, keep operation IDs and pending orders in the host. The [example page](../public/examples/index.html) replays unfilled orders after a courier swap. See the [component guide](COMPONENT.md).
2. **A scene the studio can export.** Write a renderer that takes the character, canvas and elapsed time. Reuse the same drawing function for the live preview, a chosen still and the GIF. Keep user input and async actions outside the frame function. The [paper plane](../src/site/post.ts) is one example.
3. **A new physical task.** Add the job, phases and transitions in [shift.ts](../src/engine/shift.ts). Clear pending work in `setJob`. Anchor props at the bottom center in [props.ts](../src/engine/props.ts) and share layout calculations with hit testing. Provide keyboard and touch controls. For public jobs, update the adapter, [type declarations](../public/lib/doodleshift.d.ts), both API guides and tests for interruption, completion and reconnection.

## Add a job to the illustrated board

For the interactive [scenes](JOBS.md), see the small `Job` interface in [stage.ts](../src/jobs/stage.ts). Provide a square preview and a `start` function, then register it in [hall.ts](../src/jobs/hall.ts). The direct controls live in [workplace.ts](../src/site/workplace.ts). Courier and packer use `onShift` to work on the main canvas. Use the shared `Actor`, a 480-unit scene and `stage.point` for pointer coordinates. Store drafts in the workspace’s in-memory `desk`. Use `stage.loop` for frames and `stage.signal` for other listeners. Stop them on both Back and Close. A gift renderer should snapshot immutable inputs and draw from the supplied time so that the encoder can sample frames out of order.

The night map checks line segments against circles. [Daily](../src/jobs/daily.ts) tries at most 80 layouts and checks the 24 orders of four stars. Its date number, the first five map indices and the geometry are part of the portable game format. Version them before changing their meaning. The actor’s five-second take records integer foot positions and a cue at 60 steps per second, plus 0.6 seconds for landing. A 0.22-second curtain opening and the closing curtain fit inside the six-second export.

## Character data and privacy

The [profile codec](../src/engine/profile.ts) accepts up to 128 strokes, 12,000 points in total and an 18-code-point name. It quantizes coordinates to tenths, delta-encodes each path, compresses JSON with DEFLATE and prefixes the unpadded base64url payload with `v1.`. Use the studio’s generated attribute or `loadCard` in a host page.

[The passport code](../src/engine/passport.ts) adds optional studio data. A ticket takes the form `profile!trips.photos.portraits.boss`. The first three counters range from 0 to 99,999. The last bit records whether the human delivered an item during the role swap. When the same profile returns, each counter takes the higher value and a previously earned boss stamp survives. A plain legacy profile starts with no stamps.

| Where | Data |
| --- | --- |
| Element’s `doodle` attribute | Profile alone |
| Employee ID or portrait | One ticket |
| Photo booth | `ticketA~ticketB` in the order saved. Append `*` for the nap pose and optionally `:encodeURIComponent(caption)` for a caption of up to 18 code points. |
| Paper plane | `ticket:encodeURIComponent(note)`, with up to 48 Unicode code points after cleanup |

The studio places the payload in a [PNG](https://www.w3.org/TR/png-3/) `tEXt` chunk with keyword `DoodleShift`, a zero byte and the ASCII payload. Use the existing reader to check chunk integrity, file size (6 MiB maximum) and profile bounds. A share link carries the payload in the URL fragment. The studio offers a file instead when the URL exceeds 12,000 characters. Recipients can inspect and change it. Anyone who has the picture or link can read its message. Treat it as public content. Never use a stamp to grant access or interpolate a name into HTML.

[My crew](../src/site/crew.ts) stores up to 12 recent characters in `localStorage`. With storage blocked it can fall back to memory. The studio also saves language and sound preferences. The focus page can remember its timer. Notes stay out of the crew and timer records. A saved file, shared link or browser history can still contain one. [Local file storage varies across browsers](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage). Keep original PNGs for recovery. An embedded worker takes only the first profile, even in a group photo.

The [photo packer](../src/site/packer.ts) accepts JPEG, PNG and WebP up to 12 MiB. It rejects images over 40 megapixels after decoding. The long edge of the output is at most 1,280 px. The file and preview stay separate from character data.

[Pocket stage and Night flight](../src/jobs/encore.ts) can add a second, optional `DoodleShiftReplay` text chunk, capped at 70,000 ASCII bytes. `show1.` prefixes a JSON pair of URI-encoded title and 337 integer frames. `night1.` prefixes a map index or local date number and up to 1,500 waypoints in a JSON pair. Read a replay only from a single-actor card. Ignore unknown replay versions and reject invalid paths, motion ranges or frame counts. Clear the drafts on leaving the drawing. The daily low score uses `ds.daily.1`, a date and an integer. A component’s `m1.` attribute holds 337 triples packed into 1,011 bytes before base64url encoding. See [the codec](../src/jobs/motion.ts).

## Two independent desks

[The desk builder](../scripts/desk.mjs) bundles [the companion](../src/companion/app.ts), styles, fonts and notices into `public/lib/desk.html`. [The studio](../src/site/depart.ts) opens it with a language and ticket in the fragment or writes a personalized HTML download. Closing the studio leaves the companion running in its own window.

- **Focus.** The [clock](../src/companion/clock.ts) uses a deadline for running time and a remaining duration for pauses. A completed session advances the portrait count. The [portrait](../src/companion/postcard.ts) comes from the character and its edition. It needs no camera or input from other applications.
- **Terminal.** Keep `Desk.html`, `shift.mjs` and `status.css` in the same folder. The [Node wrapper](../scripts/shift.mjs) runs a command explicitly supplied by the user. [The page](../src/companion/watch.ts) reads local CSS status values. A command exit, explicit signal and lost connection are distinct outcomes. The page receives no command text or output. Only run trusted programs. See [setup and limits](TERMINAL.md) for the working directory, signals and hooks.

## Build and check

| Command | Result |
| --- | --- |
| `npm run component` | Rebuild `public/lib/doodleshift.js` and `desk.html`, copy `shift.mjs` and refresh [notices](../public/NOTICES.txt). Maintain the adjacent declaration file by hand. |
| `npm run build` | Type-check, refresh generated files and build the static site in `dist/`. |
| `npm run preview` | Serve an existing build on [127.0.0.1:4272](http://127.0.0.1:4272/). |
| `npm run portable` | Create `release/DoodleShift.zip`, the single-document download for GitHub Releases. Rebuild the site, produce `release/DoodleShift.html` and zip the static site as `release/DoodleShift-site.zip`. |
| `npm run check:portable` | Exercise the existing single-file studio offline in Chrome. Append `-- --webkit` to include WebKit. |
| `npm test` | Run Node tests, including the terminal wrapper. |
| `npm run test:browser` or `npm run test:webkit` | Build and run the browser suite with one worker on port 4273. Run these commands separately. |
| `npm run stress` | Probe extreme drawings, rendering time and ink consistency in Chrome. |
| `npm run check:jobs` | After building, test two locales and engines across 20 sizes on port 4277. |
| `npm run film:jobs` | Render both three-panel GIF strips. |
| `npm run film:pack` | Bundle both main films, covers, captions and the offline screening room. |
| `npm run soak -- 1200` | Run the built example for 20 minutes on port 4276. Build first. |
| `npm run capture` | Refresh the bilingual studio, working desk, portrait and terminal screenshots plus the demo downloads. Runs both timers in real time on port 4275. |
| `npm run art` and `npm run readme` | Refresh still artwork and check the two README layouts and links, respectively. |
| `npm run film:review` and `npm run film:readme` | Check both narrated films and captions, then regenerate the README previews. The earlier animation can be rendered separately. See [film notes](../film/README.md). |

Install Google Chrome for the Chrome suite, artwork and browser diagnostics. To keep an optional Playwright WebKit install inside the project in a POSIX shell, run the following in the same session.

```sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.lab/browsers"
npx playwright install webkit
npm run test:webkit
```

Serve the contents of `dist/` over HTTP, preserving its folder layout. [Vite](../vite.config.ts) uses relative paths. For a double-clickable studio use the [portable build](../scripts/portable.mjs), which embeds assets locally. Regenerate it after changing media. An individual offline toy contains only one character. Keep the [MIT license](../LICENSE) and applicable dependency notices with distributions. FFmpeg is used by development tools and stays out of the browser package.
