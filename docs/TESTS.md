# Film checks for 2.3.1

[简体中文](TESTS.zh-CN.md) · [Bilingual films](../film/README.md) · [Playback report](../film/release-check.json)

Both films run for 43 seconds at 30 fps, with 1,290 frames each. Playback checks sampled all 18 English cues, 17 Mandarin cues and both end cards, for 37 samples. The shot holds on the blinking cursor in the team chat between 0:29 and 0:31.

Chrome and WebKit kept the playhead at 0:23 when switching languages while paused. Both played the captioned 1080p source edition and the 720p single-file edition offline.

## Archived checks for 2.3.0

[简体中文](TESTS.zh-CN.md) · [Download v2.3.0](https://github.com/ZEVIN17/DoodleShift/releases/download/v2.3.0/DoodleShift.zip) · [Release notes and SHA-256](https://github.com/ZEVIN17/DoodleShift/releases/tag/v2.3.0)

- **Release download.** Both homepages link to the same ZIP. We downloaded it from the public link, checked the SHA-256 digest and extracted a single `DoodleShift.html`. Chrome 159 and Playwright WebKit 27.2 ran the studio offline, including the two captioned 720p films, the focus window, lunch draw, recasting, Codex pet export and developer kit.
- **Live studio.** All 67 public files checked against the Pages build matched. A 30-second focus session ended with a portrait. Both 1080p films played with the correct captions. The two localized pages also exported a pet and opened the job shortcuts.
- **Films.** The sun and wordmark stay visible across all 3,360 frames of the two [main films](https://github.com/ZEVIN17/DoodleShift/blob/v2.3.0/film/release-check.json). Their audio tracks match the previous cut.
- **Scope.** Phone layouts used simulated viewports. We did not test on physical phones.

## Archived checks for 2.2

[简体中文](TESTS.zh-CN.md) · [Movies](../film/README.md) · [Decode and playback report](https://github.com/ZEVIN17/DoodleShift/blob/v2.3.0/film/release-check.json)

Local checks on 28 December 2026, on an Apple silicon Mac with Chrome 159, Playwright WebKit 27.2 and Node.js 25.2.1.

| Check | Result |
| --- | --- |
| `npm run readme` | Both languages in light desktop and narrow dark layouts. Only the two main films linked. Both examples delivered offline. |
| `npm test` | 24 passed. |
| `npm run build && npx playwright test` | Chrome and WebKit each paused both editions at 23 seconds, switched languages and read the matching captions without losing the scene. |
| `npm run check:jobs` | 640 combinations of window size, state, language and engine. No overflow beyond the two-pixel tolerance. |
| `npm run check:portable -- --repo --webkit` | Both engines opened the root studio offline, played both 1080p masters with captions and checked the desk, recast, cart and terminal kit. |
| [Playback report](https://github.com/ZEVIN17/DoodleShift/blob/v2.3.0/film/release-check.json) | 3,360 frames, 52 caption cues and 54 playback samples. No black frames, extended stills or dropped frames reported on this Mac. |

Phone sizes used emulated viewports. Physical phones, social media transcoding and the public deployment were outside these tests.

## Archived checks for 2.1

[简体中文](TESTS.zh-CN.md) · [Job board](JOBS.md) · [Results](evidence/jobs-2.1.json)

Local run on 28 December 2026 with Node.js 25.2.1, Chrome 159.0.8154.112 and Playwright WebKit 27.2 on an Apple silicon Mac.

| Check | Result |
| --- | --- |
| `npm test` | All 24 passed. Coverage includes the finite draw, route geometry, fuel, recorded motion, invites, element encoding and maps for 3,653 consecutive dates. |
| `npm run build && npx playwright test` | 73 passed, 0 failed and 1 skipped. Chrome passed 37. WebKit passed 36 and skipped the raw touch stream that requires Chromium CDP. Both ran the 10 [job board tests](../tests/jobs.spec.mjs). |
| `npm run check:jobs` | 2 languages × 2 engines × 20 sizes × 8 states. All 640 checks were within two pixels of allowed overflow. The stage also recorded simulated taps. |
| `npm run stress` | 500 seeded drawings and 20 ink and replay checks. [Actor results](evidence/actor-2.1.json). |
| `npm run portable` and `npm run check:portable -- --webkit` | Both engines passed offline. Checks included a draw, a daily challenge, a recast, the encore file, the four original films with captions and the existing exports. |
| `npm run readme` | Both languages in desktop light and narrow dark layouts. Checked four film links, relative file paths and two standalone examples. |

Browser checks include freehand routes, a challenge opened the following day, an exchange between isolated sessions, interrupted exports, keyboard controls, bad images, reduced motion and selected axe checks. Phone checks used emulation. No device lab, messaging app, screen reader certification or public user study. The older stability run below belongs to 2.0.

---

## Archived checks for 2.0

[简体中文](TESTS.zh-CN.md) · [Development](DEVELOPMENT.md) · [Design decisions](FIELD-NOTES.md)

Local run on 28 December 2026, Apple silicon Mac, Node.js 25.2.1, Chrome 159.0.8154.112 and Playwright WebKit 27.2. Tests used local files and isolated browser sessions. Phone checks used emulated touch and browser viewports. Physical phones and messaging apps remain untested. Independent agent walkthroughs helped uncover problems. We have no public usability or retention data.

## Reproduce

Use Node.js 22.12 or newer, npm and Google Chrome. The commands below use a POSIX shell. Download WebKit once. Browser tests use port 4273 and the long run uses 4276. The studio can stay open on 4271.

```sh
npm ci
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.lab/browsers"
npx playwright install webkit
npm test
npm run portable
npx playwright test
npm run check:portable -- --webkit
npm run readme
npm run stress
DOODLESHIFT_DESK_BROWSER=chrome node --test tests/shift.test.mjs
DOODLESHIFT_DESK_BROWSER=webkit node --test tests/shift.test.mjs
npm run soak -- 1200
```

## What we exercised

| Check | What happened |
| --- | --- |
| [Engine](../tests/engine.test.mjs) and [terminal](../tests/shift.test.mjs) | 16 Node tests passed. They cover collisions, ordering, recovery, six simulated hours of job changes, exit codes, arguments, streams, signals and overlapping commands. A separate run of eight terminal checks per engine overlaps seven of these tests and adds the offline watcher, reconnect and cleanup. |
| [Studio](../tests/studio.spec.mjs) | Drew a dot, thin strokes, disconnected islands, tangles and a face with pointer events. Erased, restored, renamed, switched languages, rotated and exported. After one delivery, eight pending orders prompted a reversal. A manual drop left seven. A corrupt JPEG failed, then a valid 1920 × 1080 photo downloaded and decoded at 1280 × 720. |
| [ID](../tests/passport.spec.mjs) | A new session recovered the ink, temperament, name and boss stamp. Tried legacy links, damaged input, long names and blocked storage. |
| [Focus and terminal](../tests/desk.spec.mjs) | Closed the studio and waited a real 30 seconds for a portrait. Imported the saved picture. Also used simulated time to check suspension and earlier editions. Unpacked the terminal ZIP and watched an actual Node test fail and pass in a different directory. |
| [Mail and photo booth](../tests/social.spec.mjs) | Opened and dismissed the sample with ink and undo intact. Opened a letter in a fresh context, drew a reply, signed it and chose the sleepy pose. The PNG and link restored the cast, caption and pose. The reply link omitted the incoming message. The draft survived a rename and cleared on partner change. Checked the sketchbook, GIF cancellation and all four film entries. |
| [External hosts](../tests/examples.spec.mjs) | Took the drawing to a separate page and ran both downloaded hosts offline. Replaced a courier with orders in flight. Parsed invalid JSON and recovered with valid input. Also exercised racing promises and reconnection. |
| [Single-file studio](../scripts/check-portable.mjs) | Passed offline in both engines. Imported eight sample PNGs and sent a reply from a Chinese studio to a fresh English one, retaining both coworkers, the nap pose and a Chinese caption. Checked dimensions and caption languages for four movies, the desk, booth, letter, toy, GIF and examples. Compared the downloaded library and CLI byte for byte. Opening a saved desk gave a fresh timer in Chrome. WebKit resumed an unfinished session for the same coworker. |
| [README](../scripts/readme-check.mjs) and film | Rendered both languages at 1080 px in light mode and 400 px in dark mode. Checked assets, relative paths and trailer targets. Ran the HTML copied directly from each tutorial offline and waited for a real delivery. The [screening notes](../film/README.md) cover playback, listening and subtitles. |

[Browser results by case](evidence/browser.json) cover the built site. Chrome passed 27 tests and WebKit passed 26. WebKit skipped one raw finger path test that uses the Chromium DevTools Protocol. Both ran tap and landscape layout checks. Automated axe checks cover selected serious and critical violations. Screen reader testing is still needed.

Three earlier failures led to two changes. A pair of selectors now look inside the roster to disambiguate small labels. Repeated taps also exposed a moving hit area. Only the snack bounces now. We repeated the touch test three times successfully before the full run. Other visual checks included 320 × 568, 375 × 667, 390 × 844, 568 × 320, 844 × 390, tablet and desktop layouts.

## Cost and stability

- [Actor stress run](evidence/actor.json) rendered 500 seeded sketches. Twenty pixel comparisons checked replay and static ink before waking. One 174 px actor, a 360 × 360 canvas and a one-pixel readback per timed frame. Pip's warm p95 over 360 frames was 0.3 ms. At 128 strokes and 12,000 scattered points the first paint took 18.1 ms, then 0.4 ms at p95 over 120 frames. A single 12,000-point cluster took 32.5 ms on first paint. These are isolated drawing costs.
- In a separate comparison, first paint for the dense cluster took 1026.1 ms with a [software cache](evidence/actor-software.json) and 35.4 ms with the [default path](evidence/actor-default.json). We kept the default cache. Results depend on the browser, hardware and load.
- [Five GIF exports in round three](evidence/gifts.json) used Pip with fixture stamps for courier, packer, idle, booth and mail. The resulting clips differed. Each was 480 × 480, 90 frames and six seconds. One run per clip took 414–496 ms from click to download event. The `frames` field counts browser callbacks while waiting.
- The [two-worker example](evidence/browser-soak.json) ran in a foreground tab for [20 real minutes](../scripts/soak.mjs) during round three. Of 250 accepted orders, 250 were delivered, with no pending orders or sequence errors. The other worker saw 250 parser requests and responded with 83 failures for 83 deliberately invalid inputs. No uncaught page errors.
- We sampled 72,002 animation callback intervals across 40 windows of roughly 30 seconds. The highest window p95 was 16.8 ms with no gaps over 100 ms. The document held 114 elements outside shadow trees. Peak sampled JS heap was 3.17 MiB. These figures exclude GPU and whole-process memory. Longer runs could still expose leaks. The fourth round's inbox and sketchbook received separate regressions on both engines.
- The standalone script measured 64,953 bytes, or 26,640 with Node's default gzip. The desk template was 185,220 bytes. The website's main script measured 138,218 bytes and CSS 45,830 bytes, plus fonts and on-demand resources. The single-file studio includes the movies and weighs about 47 MiB.

## Limits

- The desk lives in a separate browser window. Keep it open. Sleeping tabs can delay a reveal and floating support varies. For another device, save the original PNG. Keep both stores the workers. Save the actual photo to retain the caption. GIFs are for watching.
- My crew holds twelve coworkers. Face placement relies on the shape of the drawing and can struggle with dense or very thin ink. Portraits vary across eight themes and can repeat. Photos have a 12 MiB file limit. The 40 megapixel check runs after decoding, so large images can still use considerable memory.
- Anyone with the original PNG or link can read or edit it. Keep secrets out and treat stamps as souvenirs. Messaging apps may strip metadata. A `127.0.0.1` link only works on the host computer. The terminal desk follows explicit commands and signals, showing the latest state per directory. Our terminal checks ran on macOS. Windows and Linux still need verification.
- Local Markdown previews cannot verify the live GitHub media player, image proxy or social previews. No uploads were performed.
