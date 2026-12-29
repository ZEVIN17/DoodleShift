# DoodleShift · 43 秒主片

[English](README.md) · [回到画室](../README.zh-CN.md)

外卖挑了十分钟，我把菜单交给了自己画的桌宠。它钓到什么，我就吃什么。

点 MP4 看 1080p 原片。想边看边换语言，打开[在线画室](https://zevin17.github.io/DoodleShift/zh.html)，点「看短片」。试试在第 23 秒暂停，切换成英文，接着看它画的到底是谁。

| 语言 | 影片 | 字幕 | 图片 |
| --- | --- | --- | --- |
| 简体中文 | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer-zh.mp4) | [SRT](../public/media/trailer-zh.srt) · [WebVTT](../public/media/trailer-zh.vtt) | [封面](../public/media/poster-zh.png) · [动图](../docs/media/trailer-zh.webp) |
| English | [MP4](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer.mp4) | [SRT](../public/media/trailer.srt) · [WebVTT](../public/media/trailer.vtt) | [Cover](../public/media/poster.png) · [Loop](../docs/media/trailer.webp) |

## 跟我的桌宠上一天班

- **0–7 秒**　午饭拿不定主意，我打开网页，画了只桌宠。
- **7–18 秒**　我写菜单，它下竿。牛肉面？好，今天就吃这个。
- **18–28 秒**　关掉网页，它还在小窗里陪我写周报。等等，它把我画成了一杯咖啡？
- **28–39 秒**　快下班了，同事又发来「再改一版？」。我让桌宠装睡，存成动图回过去。
- **39–43 秒**　扫片尾二维码打开画室，也可以用画面上的仓库地址找到项目。

## 字幕、预览与离线放映

两版旁白分别录制，中文 17 句，英文 18 句。SRT 和 WebVTT 都跟随各自的声音。旁白与原创配乐使用 OpenAI Sound 制作。

安装 Node.js 22.12+ 和 Chrome 后，在项目根目录运行以下命令。

```sh
npm ci
npm run film:readme
FILM_CAPTIONS=1 npm run film:review
npm run film:pack
```

[首页动图脚本](readme.mjs)从两支主片生成 8 帧/秒的无声循环预览。[回放检查](review.mjs)核对字幕、音轨和画面，结果见[检查记录](release-check.json)。解压 `release/DoodleShift-films.zip`，打开 `index.html#zh` 即可离线观看。

[早期动画工程](render.mjs)保留了上一版的分镜与音效。运行 `npm run film` 会把早期版本输出到 `.lab/v4/film/out/`。当前配音版以 [public/media](../public/media/) 下的两支 MP4 为准。

[字体和依赖声明](../public/NOTICES.txt) · [设计参考](../docs/RESEARCH.md)
