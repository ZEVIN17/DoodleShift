# Put a drawing on your page

[简体中文](COMPONENT.zh-CN.md) · [Studio](../README.md) · [Working examples](../public/examples/index.html) · [Terminal kit](TERMINAL.md)

Use [one browser script](../public/lib/doodleshift.js) and a `<doodle-shift>` [custom element](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements). The element has its own canvas, open shadow root and animation state. Your page chooses which events it sees. No framework, account or server is required.

## Start with a file

Save `doodleshift.js` beside `index.html`, paste the following into the HTML file and open it. Click **Add an apple**. The counter advances when the apple reaches the basket. Choose an original DoodleShift PNG to replace Pip.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>My shop assistant</title>
<script src="./doodleshift.js"></script>
<doodle-shift id="helper" job="cart"></doodle-shift>
<button id="buy">Add an apple</button>
<label>Change coworker <input id="card" type="file" accept="image/png"></label>
<output id="message">Basket empty</output>
<script>
  const helper = document.querySelector('#helper')
  const message = document.querySelector('#message')
  document.querySelector('#buy').onclick = () => {
    if (!helper.deliver('apple')) message.value = 'Order declined'
  }
  helper.addEventListener('shift:delivery', ({ detail }) => {
    message.value = detail.count + ' delivered · ' + detail.item
  })
  let latestRead = 0
  document.querySelector('#card').onchange = async event => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    const attempt = ++latestRead
    const loaded = await helper.loadCard(file)
    if (attempt !== latestRead) return
    message.value = loaded ? 'Ready for orders' : 'Try the original PNG'
  }
</script>
</html>
```

For a permanent character, choose **Embed → Get script** and **Copy HTML** in the studio. Replace the script and element lines above with the generated tags, keeping `id="helper"` on the element. The `doodle` attribute holds the name and drawing. Load the script once per page.

The [example page](../public/examples/index.html) also opens directly from a clone. Order two items. Choose **Switch couriers** and load an ID while the first item is on its way. The page keeps a list of unfilled orders and replays them on `shift:ready`. Click **Try a typo** to see the second worker handle a JSON error independently. Expand either code panel and choose **Save HTML**. Keep `doodleshift.js` beside that file. Use **Get script** on a hosted page or copy the script from `public/lib/` when opening the example from disk.

## Bring your own PNG

`await helper.loadCard(file)` accepts a `File` or `Blob` up to 6 MiB. Pass the **original** ID, portrait, two-person photo or letter PNG. The element reads the first character’s name and strokes. The studio handles stamps, the second character and the message. A screenshot or an image service that strips metadata loses the save data.

- A successful read returns `true`. A different `doodle` value starts a new worker with fresh counters. Reading the same code again can succeed without another `shift:ready`.
- A malformed file, a superseded read or a detached element returns `false`. A bad file leaves the current drawing in place. The most recent read wins. Resetting or replacing the character also invalidates pending reads.
- Setting a malformed `doodle` attribute directly hides the canvas and fires `shift:error`. Remove the attribute to return to Pip. Pass the plain `v1.` profile code here. Stamped studio tickets and complete share URLs belong in the studio.

The component does not upload files, read surrounding fields, save a crew or play sound. A host page can read the resulting attribute. Treat names as untrusted text and display them with [`textContent`](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent). Keep accounts, permissions and order records in your own application. An animation can pause or disappear during navigation.

## Give it a different job

For a task with a single result, pass a promise to `track`. The caller receives its value or original rejection. Here the browser parses JSON locally.

```js
async function inspect(text) {
  const actor = document.querySelector('#helper')
  return actor.track(new Response(text).json())
}
```

For measurable work, call these functions from your transfer callbacks. Report actual bytes. Only signal success once your operation has succeeded.

```js
const actor = document.querySelector('#helper')
function started() { actor.start() }
function changed(loaded, total) {
  if (total > 0) actor.progress(loaded / total)
}
function finished() { actor.success() }
function interrupted() { actor.fail() }
```

One worker shows one task at a time. Switching jobs drops pending visual work. If two tracked promises overlap, the latest task controls the drawing. Both promises still settle for their callers. For independent jobs, use separate elements.

For a process outside the browser, choose **Embed → Terminal kit**. Extract the ZIP and open `Desk.html` alongside `shift.mjs` and `status.css`. With Node.js 22.12 or newer, run `node shift.mjs -- node --version` in that folder. The local desk reads a status file. See [commands, exit codes and optional hooks](TERMINAL.md). The focus timer and terminal desk are separate pages, outside the element’s `job` API.

## Teach your website’s coworker a move

Record a take or choose **Demo** in [Pocket stage](http://127.0.0.1:4271/?lang=en#show). Save the PNG or try [Ziggy’s original](../public/media/recast.png). `learn` reads only the motion, keeping your site’s actor. For example, call `perform()` after a visitor successfully submits a drawing.

```js
async function teach(helper, file) {
  if (!await helper.learn(file)) return false
  return helper.perform()
}
```

Try this on an idle `job="pet"`. To ship a move, download HTML from Pocket stage. Open the file and expand **Use this move on your site**. Save the script next to your page and copy the HTML. `motion` holds the steps and `doodle` holds the actor. You can replace either independently. The snippet omits the film title and runs without the PNG. Reduced motion shows a single pose for 0.8 seconds.

- `learn(file)` returns `true` on success. A damaged or superseded file, reset, or a PNG without a performance returns `false`. An invalid file leaves the current motion intact.
- `perform()` returns `true` if playback starts. It returns `false` on a missing take, a held or performing actor, or a cart or pack worker. Read `performing` for playback state. The `paused` attribute still applies.
- A completed performance emits `shift:performed` with the actor’s `detail.name`. A tap, `poke()`, job change, reset or disconnect interrupts the show. Use your own business logic for task completion.

## Host API

| Attribute or method | Behavior |
| --- | --- |
| `job` | `pet` by default, `cart` for deliveries or `pack` for progress. |
| `doodle` | Encoded drawing from **Copy HTML**. Omit for Pip. |
| `lang` | Set `lang="zh"` or `lang="zh-CN"` on the element for Chinese. The default is English. |
| `paused` | Stops animation while present. Remove it to resume. `paused="false"` still pauses. |
| `poke()` | Get the worker’s attention. An idle worker can jump. |
| `deliver(item)` | Switches to `cart`. Accepts `toast` (default), `apple` or `cake` in arrival order. Returns `false` for an invalid item, an unavailable worker or a full queue of 32. |
| `start()`, `progress(ratio)` | Start a `pack` task and advance its target. Finite ratios are clamped to 0–1. Lower updates and updates outside a running task are ignored. |
| `success()`, `fail()` | Give the active task its outcome or trigger a short reaction from idle. |
| `track(promise)` | Start a `pack` task and follow the promise. Returns a promise. |
| `status` | Read a snapshot of `phase`, `job`, `count`, `queue`, `progress` and `temper`. Returns `null` when disconnected or invalid. |
| `reset()` | Rebuild the worker from current attributes and clear its counters. |

The studio’s eight-order role swap is a game rule. Embedded workers finish their own queues.

| Event | `event.detail` |
| --- | --- |
| `shift:ready` | `{ name, temper }` after initialization |
| `shift:state` | `{ phase }` on a visual state change |
| `shift:delivery` | `{ item, count, human }` on arrival. `human` is always `false` in this component. |
| `shift:error` | `{ reason: 'invalid-profile' }` for an invalid `doodle` attribute |

Events bubble and cross shadow boundaries. To catch the first `shift:ready`, register before inserting the element. For asynchronous scripts, [wait for registration](https://developer.mozilla.org/en-US/docs/Web/API/CustomElementRegistry/whenDefined) with `await customElements.whenDefined('doodle-shift')` before calling methods. Removing an element releases its observers and animation callbacks. Reconnecting starts fresh.

## Layout and types

The default box is 320 × 180 CSS pixels with a maximum width of 100%. You can style the host directly.

```css
doodle-shift {
  width: min(100%, 440px);
  height: 220px;
  background: #fff9e9;
  border-radius: 16px;
}
```

Drag the character inside its canvas or focus it and press Enter or Space. Hidden tabs and offscreen instances pause animation. Reduced motion limits secondary movement.

Include [doodleshift.d.ts](../public/lib/doodleshift.d.ts) in your TypeScript project for tag and event types. With that file beside your source, use `import type { DoodleShiftElement } from './doodleshift'` for explicit annotations. Load the JavaScript in the browser even when rendering markup on a server. See [how to add a new job](DEVELOPMENT.md) for changes to the renderer itself.
