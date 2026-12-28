# DoodleShift · The 56-second film

[简体中文](README.zh-CN.md) · [Back to the studio](../README.md)

I draw a coworker, ask it to pick lunch and give it a starring role. A smiling sun and the DoodleShift name stay in the upper left from the first stroke. Both editions have their own lettering, captions and cover. Click a language to get the 1080p film with sound.

| Language | Film | Subtitles | Artwork |
| --- | --- | --- | --- |
| English | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer.mp4) | [SRT](../public/media/trailer.srt) · [WebVTT](../public/media/trailer.vtt) | [Cover](../public/media/poster.png) · [Loop](../docs/media/trailer.webp) |
| 简体中文 | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer-zh.mp4) | [SRT](../public/media/trailer-zh.srt) · [WebVTT](../public/media/trailer-zh.vtt) | [封面](../public/media/poster-zh.png) · [动图](../docs/media/trailer-zh.webp) |

**Switch mid-scene.** [Open the online studio](https://zevin17.github.io/DoodleShift/en.html) and choose **Watch trailer**. Switch languages at 0:23 to see the same fishing line dip into a different menu.

## What happens on screen

- **0–19 s** · I draw Pip, start a 30-second focus timer and close the studio. Pip draws me. The double arrow marks a time jump.
- **19–30 s** · What’s for lunch? I made a menu. I let Pip fish for it. Okay, that’s my lunch! The film catches beef noodles. The studio picks at random.
- **30–42 s** · I record five seconds of jumping and napping. Another doodle takes the part.
- **42–56 s** · Toast delivery, a smaller photo, a night flight and a curtain call.

## Rebuild the film

Use Node.js 22.12+ and Chrome from the project root. For a quick preview, stop after the proof frames.

```sh
npm ci
npm run film -- proof trailer 1.8 16.3 23 39 53
npm run film -- lettering
npm run film
npm run film:readme
FILM_CAPTIONS=1 npm run film:review
npm run film:pack
```

[Timing and captions](timing.mjs) drive [the same actors as the studio](stage.ts). [Sound](sound.mjs) combines the project's original [OpenAI Sound score](score.m4a) with pencil, typing and splash effects. [Rendering](render.mjs) uses local fonts and FFmpeg. [The README build](readme.mjs) makes two silent, full-length WebP loops at 8 fps.

The [playback report](release-check.json) covers 3,360 frames and 52 cues across both languages. The [packager](pack.mjs) creates `release/DoodleShift-films.zip`. Unzip it and open `index.html` for an English screening room, or use `index.html#zh` for Chinese.

[Font and dependency notices](../public/NOTICES.txt) · [Design references](../docs/RESEARCH.md)
