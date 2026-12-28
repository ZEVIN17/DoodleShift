# DoodleShift · 56 秒主片

[English](README.md) · [回到画室](../README.zh-CN.md)

我画了个搭子，让它陪我赶稿、帮我钓午饭，还请它演了部电影。两版主片各有自己的画面文字、字幕和封面。点 MP4 获取带声音的 1080p 原片。

| 语言 | 影片 | 字幕 | 图片 |
| --- | --- | --- | --- |
| 简体中文 | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer-zh.mp4) | [SRT](../public/media/trailer-zh.srt) · [WebVTT](../public/media/trailer-zh.vtt) | [封面](../public/media/poster-zh.png) · [动图](../docs/media/trailer-zh.webp) |
| English | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer.mp4) | [SRT](../public/media/trailer.srt) · [WebVTT](../public/media/trailer.vtt) | [Cover](../public/media/poster.png) · [Loop](../docs/media/trailer.webp) |

**看到一半也能换语言。** 解压[项目包](https://github.com/ZEVIN17/DoodleShift/archive/refs/heads/main.zip)，打开 `DoodleShift.html`，点「看短片」。在第 23 秒切换语言，看看鱼竿下的菜单有什么变化。

## 一分钟不到，搭子干了什么

- **0–19 秒**　我画了 Pip，定了 30 秒专注计时，关掉画室。它在小窗里画我。双箭头表示快进。
- **19–30 秒**　中午吃什么呢 → 我写了份菜单 → 我让它来钓 → 好，今天就吃这个。片里是牛肉面，画室里从你写的菜单随机选。
- **30–42 秒**　我录了五秒，先跳起来，再装睡。换一只搭子，动作还能接上。
- **42–56 秒**　送吐司、打包照片、夜航点灯，全员谢幕。

## 从源码制作主片

准备好 Node.js 22.12+ 和 Chrome，在项目根目录依次运行。只想看样张的话，执行前两行即可。

```sh
npm ci
npm run film -- proof trailer-zh 1.8 16.3 23 39 53
npm run film -- lettering
npm run film
npm run film:readme
FILM_CAPTIONS=1 npm run film:review
npm run film:pack
```

[时间表和字幕](timing.mjs)驱动[画室里的同一套角色](stage.ts)。[声音工程](sound.mjs)把项目已有的 [OpenAI Sound 原创配乐](score.m4a)与铅笔、键盘和落水声混在一起。[逐帧渲染](render.mjs)使用本地字体和 FFmpeg。[首页动图脚本](readme.mjs)从两版主片生成每秒 8 帧的完整无声 WebP。

[回放报告](release-check.json)涵盖两版主片，共 3,360 帧、52 条字幕。[打包脚本](pack.mjs)生成 `release/DoodleShift-films.zip`。解压后打开 `index.html` 默认显示英文，也可用 `index.html#zh` 直接进入中文放映室。

[字体与依赖许可](../public/NOTICES.txt) · [创作参考](../docs/RESEARCH.zh-CN.md)
