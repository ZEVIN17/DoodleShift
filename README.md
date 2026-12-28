<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/media/wordmark-dark.png">
    <img alt="DoodleShift" width="302" src="public/media/wordmark.png">
  </picture>
</p>

<p align="center">
  <strong>I drew a buddy. Thirty seconds later, it drew me as a slice of toast.</strong><br>
  Turn a scribble into a focus buddy, a lunch picker or the star of a five-second movie.
</p>

<p align="center">
  <a href="https://zevin17.github.io/DoodleShift/en.html"><img width="298" src="docs/media/play.png" alt="Play online"></a><br>
  <strong>No download. No sign-up. Just draw.</strong><br>
  <a href="https://github.com/ZEVIN17/DoodleShift/releases/latest/download/DoodleShift.zip"><strong>↓ Download the offline studio</strong></a> · <a href="https://github.com/ZEVIN17/DoodleShift/releases/latest">Release notes</a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer.mp4"><img width="672" src="docs/media/trailer.webp" alt="I draw Pip. Pip paints my portrait, catches beef noodles for lunch and stars in a tiny movie. Open the English film with sound."></a><br>
  <strong>↓ 56s MP4 with sound</strong> · <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer.mp4">English</a> · <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer-zh.mp4">中文</a> · <a href="film/README.md">Captions</a>
</p>

## Your first shift

[Open the studio](https://zevin17.github.io/DoodleShift/en.html), draw a potato and give it one lopsided ear. Hit **Bring to life** and pick a job. Your camera stays off.

**Play offline.** Unzip the [offline studio](https://github.com/ZEVIN17/DoodleShift/releases/latest/download/DoodleShift.zip) and double-click **`DoodleShift.html`**. The whole studio and both films live in that one file. No installer or Node.js needed.

Want to change the code? [Get the source ZIP](https://github.com/ZEVIN17/DoodleShift/archive/refs/heads/main.zip).

<p align="center">
  <img width="810" src="docs/media/trio.png" alt="Pip at the easel, on the pond and under the stage lights.">
</p>

**Focus buddy**　I set a 30-second timer and closed the studio. Pip stayed in the little window. I typed. Pip sketched. Apparently I have a crust and wear headphones.

**Decision pond**　What’s for lunch? I wrote a menu, one dish per line, and let Pip fish for it. Beef noodles it is.

**Pocket stage**　I recorded five seconds of jumping and falling asleep. Then I gave the part to a sprout. Same jump. Same nap.

Open **[New jobs](docs/JOBS.md)** to deliver snacks, shrink a photo or fly a paper plane through a sleeping town. Try ordering eight snacks in a row.

## Your doodle can take the next scene

<p align="center">
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/recast.png"><img width="28%" src="public/media/recast.png" alt="Ziggy’s five-second performance"></a>
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/mail.png"><img width="28%" src="public/media/mail.png" alt="A note from Pip inviting you for cake"></a>
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/duet.png"><img width="28%" src="public/media/duet.png" alt="Pip and Ziggy in a two-person photo"></a>
</p>

Save [Ziggy’s original PNG](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/recast.png). Open it in **My crew → Play &amp; recast → Recast**. Now your drawing knows the moves. Send the new PNG to a friend and see who gets cast next.

The [letter](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/mail.png) and [photo](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/duet.png) work too. Keep the original files. Screenshots lose the ink, and shared PNGs can carry names, drawings and notes.

## Take your doodle to Codex

When your agent gets stuck, your doodle breaks a sweat. When the work is ready, up goes the little green check.

Pick **Bring to life → Take home → Agent pet**. Preview nine actions, then **Download ZIP**. Unzip and move the folder containing `pet.json` and `spritesheet.webp` into `~/.codex/pets/`. Refresh the pets in Codex and pick your drawing. [Setup for macOS, Windows and Linux](docs/PETS.md)

## For developers

The studio runs in the browser. A tiny rig finds room for eyes and feet in your strokes. The same actor can deliver a real order on your site or celebrate when [your tests pass](docs/TERMINAL.md).

With Node.js 22.12+ and npm, run these commands from the project folder.

```sh
npm ci
npm run dev
```

Open [the local studio](http://127.0.0.1:4271/?lang=en). Use `npm run build` to refresh `DoodleShift.html` and the static site in `dist/`.

<details>
<summary><strong>Give your website a toast courier</strong></summary>

Put [doodleshift.js](public/lib/doodleshift.js) beside an HTML file and paste this in. The basket updates when the delivery arrives.

```html
<script src="./doodleshift.js"></script>
<doodle-shift id="buddy" job="cart"></doodle-shift>
<button id="order">One toast, please</button>
<output id="basket">Basket empty</output>
<script>
  const buddy = document.querySelector('#buddy')
  document.querySelector('#order').onclick = () => buddy.deliver('toast')
  buddy.addEventListener('shift:delivery', event => {
    document.querySelector('#basket').value = event.detail.count + ' delivered'
  })
</script>
```

Use **Embed** in the studio for your own actor. Try `await buddy.track(task)` to follow a promise or `await buddy.loadCard(file)` to bring back a drawing.

[Try both examples](https://zevin17.github.io/DoodleShift/examples/index.html?lang=en) · [Example source](public/examples/index.html) · [Web component API](docs/COMPONENT.md)

</details>

[All jobs](docs/JOBS.md) · [Development](docs/DEVELOPMENT.md) · [Tests](docs/TESTS.md) · [Contributing](CONTRIBUTING.md) · [Films &amp; artwork](film/README.md)

[MIT](LICENSE) · [Third-party notices](public/NOTICES.txt) · Your drawings stay yours.
