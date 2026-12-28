# 画室关掉以后

[English](FIELD-NOTES.md) · [最初的动画与美术调研](RESEARCH.zh-CN.md)

我们保留了 DoodleShift 这个名字。Shift 既指上班，也暗示角色互换。第一版里，忙不过来的小家伙会雇你。第二版里，它拿起铅笔，画板上坐着的是你。

## 重玩第一版

改动前给 `5964c01` 留了本地标签，复制了能直接运行的站点、影片和压缩包，检查校验和，重录了首次体验。画一团有棱角的蓝线，起名「面团」。先送蛋糕，再下八单苹果，替它搬一件，最后缩小照片。刷新后语言还在，画纸上却只剩 Pip。导出的离线玩具能继续送吐司，之前的工作记录跟不过去。

以下是本地实操和独立代理试玩的观察，没有面向公众开展用户研究。

| 视角 | 值得留下 | 哪里断了 |
| --- | --- | --- |
| 第一次来玩 | 一支笔，一个醒目的按钮 | 刷新就可能丢掉刚画的角色 |
| 喜欢桌宠 | 走路、偷懒的节奏各有差异 | 喜欢好几只也没有一起收藏的地方 |
| 想要个人陪伴 | 链接能还原原来的线条和脾气 | 换浏览器后升职经历不见了 |
| 博客作者 | 下载的组件离线也能更新购物篮 | 打开示例页，自己的角色和界面语言都丢了 |
| 在终端里跟 AI 工具协作 | 组件能响应 Promise 的失败 | 想跟随一条命令还得自己搭网页 |
| 短视频创作者 | 八个订单就能反客为主 | 打包照片和换岗之后导出的 GIF 逐字节相同 |
| 开源维护者 | 浏览器端轻巧，无需后台 | 中文界面里仍然只有讲送货的英文片 |

## 2026 年 12 月 28 日重新取样

选案例时看了仓库首页、安装入口、演示、提交和问题区。当时 GitHub 页头显示 [Pixel Agents](https://github.com/pixel-agents-hq/pixel-agents) 约 1.08 万星、[Clawd on Desk](https://github.com/rullerzhou-afk/clawd-on-desk) 约七千星、[VS Code Pets](https://github.com/tonybaloney/vscode-pets) 约四千二百星。数字会变化，也无法据此判断留存。项目没有复用它们的角色、贴图或录屏。

- [Pixel Agents 的更新记录](https://github.com/pixel-agents-hq/pixel-agents/blob/main/CHANGELOG.md)展示了把工作过程变成表演的吸引力。[PeonPing](https://github.com/PeonPing/peon-ping)把静音和注意力管理放在显眼位置。搭档包由使用者明确指定命令，不扫描会话，也不猜测测试进度。
- [VS Code Pets 的问题区](https://github.com/tonybaloney/vscode-pets/issues)和[状态恢复讨论](https://github.com/tonybaloney/vscode-pets/pull/652)促使我们实测关窗、重开、清除与迁移。[Web Mascot](https://github.com/CommentOut64/web-mascot/blob/main/README_en.md)让角色走进别人的网站。这里的入口是一份可以自己托管的脚本和一张能恢复笔迹的图片。
- [Rusty’s Retirement](https://store.steampowered.com/app/2666510/Rustys_Retirement/)呈现了贴着屏幕边缘运转的小世界。[Tomodoro](https://github.com/lazy-guy/tomodoro)已有悬浮时钟。如果专注结束后是自己画的家伙拿出一幅新画，才更有理由下次再来。
- [Finch 玩家的小游戏讨论](https://www.reddit.com/r/finch/comments/1lqsflc)和[计时器使用者的分歧](https://news.ycombinator.com/item?id=35471129)提醒我们注意打扰的代价。提前结束没有惩罚，浏览器允许本地存储时，暂停后刷新还能接上。
- [WigglyPaint 的社区](https://itch.io/t/3351870/wigglypaint)会把绘图工具带去别的作品里。[draw.io 可编辑 PNG](https://www.drawio.com/blog/xml-in-png) 和 [Excalidraw 的导出讨论](https://github.com/excalidraw/excalidraw/discussions/3778)让员工证同时成为图片和入场券。
- [Platen](https://github.com/winchxyz/platen)让输入动作有机械感。[动画贺卡](https://cardpetal.com/en/)提醒我们同样用心设计收件体验。这里的邮差只对便条输入框里的输入作出反应。
- [Drawception](https://drawception.com/)让拿到画的人接着创作。[Open Letter](https://open-letter-box.vercel.app/)把拆信做成一个值得期待的过程。我们试着在撰写页再加一排按钮，320 像素宽的屏幕上，输入框和导出都在抢位置。最终给收件人单独做了拆信页，可以画一只回信，也能直接合影。
- [片场记录](../film/README.zh-CN.md)另列剪辑、音效、字幕与构图依据。

## 怎样做取舍

1. 浏览器原型给一张 PNG 增加 447 字节的身份信息，解码后没有一个像素改变。Chrome 和 WebKit 都恢复了自画的角色。成品用 [png-tools](https://github.com/mattdesl/png-tools) 和 [PNG 文字数据块](https://www.w3.org/TR/png-3/)，接收原图后先预览。截图或压缩可能删掉这些数据。
2. 4.2 秒的小窗原型在原网页关掉后照样翻出了画板。[文档画中画](https://developer.chrome.com/docs/web-platform/document-picture-in-picture)依附于发起窗口，因此主体验用独立小窗。考虑到[后台回调会降频](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)，计时按截止时刻计算。[本地文件存储行为](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)取决于浏览器。
3. 本地事件流能跑，但得多留一个服务。另存一张状态图或一个样式表也能让两个浏览器在离线时更新。选择可读的样式表，短命令结束后仍能接到最后状态。结果来自 [Node 子进程](https://nodejs.org/api/child_process.html)。工具主动报信会单独标明，详见[终端接入](TERMINAL.zh-CN.md)。
4. 一高一矮合影时，手掌原本错开了。增加双手落点约束，在两种浏览器各检查 50 对角色的 90 个姿态。还试过把密集墨迹强制改用软件绘制，在[同一像素内一万二千点的实验](evidence/actor-software.json)中，首绘约 1,026 毫秒，同组[默认路径](evidence/actor-default.json)仅约 35 毫秒，保留后者。
5. 试玩时有人把纸飞机原图塞进了合影框，意外把寄信人请了进来。我们把这个发现变成收件页上的直接入口。合影可加题字、选姿势，原信不会跟进回信。心形贴纸也移到了不压字的纸角。[跨浏览器回礼检查](../tests/social.spec.mjs)覆盖图片、链接和不同选人顺序。小窗原有画像簿不容易发现，于是在「我的搭子」加了另一个翻看入口。靠原始线条和期数就能在本机重绘，免存大图。

外部链接说明参考项目。所有关于 DoodleShift 的操作和数字均来自本地。
