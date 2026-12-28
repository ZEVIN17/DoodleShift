# Three jobs on the paper and more to explore

[简体中文](JOBS.zh-CN.md) · [Studio](../README.md) · [56-second film](../public/media/trailer.mp4)

Unzip the [project](https://github.com/ZEVIN17/DoodleShift/archive/refs/heads/main.zip) and open `DoodleShift.html` or run `npm ci && npm run dev` and [open the studio](http://127.0.0.1:4271/?lang=en). Choose **Bring to life**. Pick Focus buddy, Decision pond or Pocket stage directly on the paper. Try the 30-second session in the separate focus window. Close the pond or stage to return to the drawing. The drafts stay until you reload or change drawings.

![Three front-row choices and New jobs](../public/media/jobs.png)

Open [New jobs](http://127.0.0.1:4271/?lang=en#jobs) for Cart courier, Photo packer or Night flight. Pick **End shift** on the paper to finish delivering or packing. The arrow in Night flight returns to the board. Shortcuts use your latest coworker or Pip on a first visit.

![Pip in the three extra jobs](../public/media/openings.png)

## Let a fish choose lunch

[Decision pond](http://127.0.0.1:4271/?lang=en#fish) comes with a few lunch ideas. Try the first cast, then make your own list. Put in names to decide who tells the first embarrassing story of the week.

- Enter 2–24 distinct choices. Each can contain up to 24 Unicode code points. Newlines, commas, ideographic commas and semicolons separate entries. Spaces are trimmed and collapsed. Letter case counts. Some emoji use multiple code points.
- Each unique choice gets one ticket. Refill after everyone has had a turn. Editing the list starts a new round. This casual picker has no weights or audit log.
- In a hurry? Hit **Reel it in now**. The PNG and GIF show the chosen answer. The PNG carries the actor’s ID. The list stays in memory for the current studio session.

## Deliver stars by paper plane

On a [Night flight](http://127.0.0.1:4271/?lang=en#night), start at the plane on the left. Tap stars for straight lines or draw a curve. A check marks a star you have reached. **Fly to the tower** adds the dotted final leg. It costs fuel and can collect stars too. A red cross means a storm or an empty tank. Undo removes a stroke. **Show route** replaces your line with a safe one.

Tab to the map. Arrows extend the line by 16 canvas units. Shift and an arrow fine-tune by four. Backspace undoes a stroke. Enter flies. All five towns have a safe route. Skim the edge of a star to save fuel.

[Daily](http://127.0.0.1:4271/?lang=en#daily) uses your local date when you enter Night flight. Reopen it after midnight for a new map. The studio stores only a date and one low score in `ds.daily.1`, shared across your crew. If storage is unavailable, your score lasts for the current session. Switching between **5 towns** and **Daily** keeps each sketch.

<a href="../public/media/flight.png"><img width="340" src="../public/media/flight.png" alt="Can you beat Pip’s fuel cost?"></a>

Save [Pip’s flight PNG](../public/media/flight.png). Open it in **My crew** and pick **Beat … fuel**. Try **Their route**, then fly your own. Fuel rounds up. Lower wins. Yesterday’s invitation still opens yesterday’s map. The studio checks the submitted route and calculates its fuel again. A friend’s challenge leaves your daily score alone.

## Pass the part to a friend

In [Pocket stage](http://127.0.0.1:4271/?lang=en#show), type a title of up to 18 Unicode code points. The yellow menu picks a star. Try **Demo** for a quick rehearsal.

1. Tap or drag the stage to start. Let go to drop and bounce. Or hit **Record** and use the arrow keys. Left and right move, up jumps and down dives.
2. Press `1` to wave, `2` to gasp or `3` to nap. The buttons do the same. You direct the first five seconds. The show adds a landing and a curtain call.
3. Scrub to a moment and save the PNG while paused to keep that frame. Saving during playback uses a preset still. **Recast** hands the part to another drawing.
4. Save [Ziggy’s original](../public/media/recast.png). Draw a new character. Load the file in **My crew**, choose **Play & recast → Recast**, then hand your new PNG to the next director.

<a href="../public/media/recast.png"><img width="340" src="../public/media/recast.png" alt="Ziggy’s original stage invitation"></a>

| Stage download | What you get |
| --- | --- |
| Original PNG | 1,200 × 1,200. The selected actor, title, positions and cues for playback and recasting. |
| GIF | A 480 × 480 six-second loop for viewing. No replay data. |
| HTML | A standalone show. Double-click the file and press **Applaud!**. Recast using a PNG. Expand the footer for a [working web component example](COMPONENT.md). |

Each job’s PNG includes the current actor’s strokes, name and stamps. Night flight adds the map ID and path. Pocket stage adds the title and motion. Only share content you are happy to reveal. Send the original file. Screenshots and recompression can lose its data. Playing an invitation is optional. Tap the coworker’s name to keep the actor. Closing the studio, switching drawings or refreshing discards unsaved rehearsals, lists and routes.

## Design notes

- [Wheel of Names](https://wheelofnames.com/faq/saving) and [Picksy](https://github.com/joiellantero/picksy) informed the no-repeat round. [The draw](../src/jobs/draw.ts) uses [browser random values](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues) with rejection sampling.
- [PenPen](https://penpen.ch/) and [fixed time steps](https://new.gafferongames.com/post/fix_your_timestep/) informed the [recorder](../src/jobs/rehearsal.ts). It samples foot positions and cues at 60 steps a second. Each new actor performs with its own rig.
- [Box2D’s collision guide](https://box2d.org/documentation/md_collision.html) helped narrow the geometry to a [segment entering a disk](../src/jobs/flight.ts). Two distant taps can collect a star in between. The [W3C guidance on dragging](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) informed the tap and keyboard alternatives in both interactive scenes.
