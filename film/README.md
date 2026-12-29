# DoodleShift · The 43-second film

[简体中文](README.zh-CN.md) · [Back to the studio](../README.md)

Ten minutes into picking lunch, I drew a desktop pet and handed it the menu. Whatever it caught, I’d eat.

Choose an MP4 for the 1080p film with sound. To switch languages mid-scene, [open the studio](https://zevin17.github.io/DoodleShift/en.html) and choose **Watch trailer**. Pause at 0:23, switch to Mandarin and see who’s on the sketchpad.

| Language | Film | Subtitles | Artwork |
| --- | --- | --- | --- |
| English | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer.mp4) | [SRT](../public/media/trailer.srt) · [WebVTT](../public/media/trailer.vtt) | [Cover](../public/media/poster.png) · [Loop](../docs/media/trailer.webp) |
| 简体中文 | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer-zh.mp4) | [SRT](../public/media/trailer-zh.srt) · [WebVTT](../public/media/trailer-zh.vtt) | [封面](../public/media/poster-zh.png) · [动图](../docs/media/trailer-zh.webp) |

## A workday with my desktop pet

- **0–7 s** · I can’t decide on lunch. I open a tab, draw a pet and give it a job.
- **7–18 s** · I write the menu. My pet casts a line. Beef noodles? Deal.
- **18–28 s** · I close the tab. The little window stays open. I type my report and my pet draws me as a cup of coffee.
- **28–39 s** · One more revision, right before I leave? I direct a five-second nap and send the GIF to the team.
- **39–43 s** · Scan the QR code to draw your own pet or follow the GitHub link.

## Captions, previews and offline playback

The English narration has 18 cues and Mandarin has 17. Each track has its own SRT and WebVTT timings. The narration and original score were made with OpenAI Sound.

Use Node.js 22.12+ and Chrome. Run these commands from the project root.

```sh
npm ci
npm run film:readme
FILM_CAPTIONS=1 npm run film:review
npm run film:pack
```

[The README script](readme.mjs) turns each MP4 into a silent 8 fps loop. [Playback checks](review.mjs) cover captions, audio and decoded frames. See the [report](release-check.json). To watch offline, unzip `release/DoodleShift-films.zip` and open `index.html`.

[The original renderer](render.mjs) preserves the earlier animation and sound design. Running `npm run film` writes that cut to `.lab/v4/film/out/`. The two MP4s in [public/media](../public/media/) are the masters for the current narrated edition.

[Font and dependency notices](../public/NOTICES.txt) · [Design references](../docs/RESEARCH.md)
