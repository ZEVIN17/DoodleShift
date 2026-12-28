# DoodleShift 开发指南

[English](DEVELOPMENT.md) · [回到画室](../README.zh-CN.md) · [组件接入](COMPONENT.zh-CN.md) · [终端搭档包](TERMINAL.zh-CN.md) · [参与贡献](../CONTRIBUTING.zh-CN.md)

## 从哪里开始

- **离线体验。** [下载离线画室](https://github.com/ZEVIN17/DoodleShift/releases/latest/download/DoodleShift.zip)并解压，双击 `DoodleShift.html`。单文件内嵌两支 720p 主片。
- **运行源码版。** 解压[源码包](https://github.com/ZEVIN17/DoodleShift/archive/refs/heads/main.zip)，双击 `DoodleShift.html`，保留同目录下的 `public/media/` 以便播放 1080p 原片。修改源码后运行 `npm run build` 可刷新入口和 `dist/`，运行 `npm run check:portable -- --repo` 可在 Chrome 离线验收。

- **想把自己画的角色放进网站。** 用浏览器直接打开仓库里的[两个示例](../public/examples/index.html)，读入员工证，保存喜欢的示例 HTML。把 `public/lib/doodleshift.js` 复制到它旁边即可运行。
- **想改画室或动画。** 准备 Node.js 22.12 或更高版本和 npm。在仓库根目录依次运行下面两条命令，安装锁定版本的依赖，然后打开[本机画室](http://127.0.0.1:4271/?lang=zh)。

```sh
npm ci
npm run dev
```

开发中的画室直接读取 TypeScript 源码。[独立示例](http://127.0.0.1:4271/examples/index.html?lang=zh)和用户下载的文件则使用 `public/lib/` 里的构建产物。启动开发服务时会生成一遍。如果服务已在运行，改过动画引擎、组件、小窗或终端脚本后，请再跑一次 `npm run component`，然后重开示例或重新下载。

## 发布离线画室

`npm run portable` 生成 `release/DoodleShift.zip`。运行 `npm run check:portable`，即可在 Chrome 里断网验证。将类似 [v2.3.0.md](../.github/releases/v2.3.0.md) 的双语版本说明合入本仓库 `main` 分支，会触发[发布流程](../.github/workflows/release.yml)。文件名中的版本号须与 `package.json` 一致，前缀用 `v`。更新离线包时请使用新版本号，已有版本会保留。

ZIP 中只有一个 `DoodleShift.html`。发布流程比对解压文件与构建产物，断网试玩通过后上传 ZIP，并在版本说明里附上 SHA-256 校验值。两份主页都用 `DoodleShift.zip` 作为固定下载文件名。

## 更新在线画室

[中文试玩](https://zevin17.github.io/DoodleShift/zh.html) · [English](https://zevin17.github.io/DoodleShift/en.html)

在公开仓库的工作目录里运行 `npm run build:pages`。脚本会根据 `package.json` 的 `homepage` 生成分享链接，检查站点只包含中英两支横屏主片及其字幕。发布时，把 `dist/` 里的全部内容连同 `.nojekyll` 一起提交到 [`gh-pages`](https://github.com/ZEVIN17/DoodleShift/tree/gh-pages) 分支根目录。单独更新 `main` 不会触发网站更新。部署完成后，用上方两个链接分别试玩。

## 从一笔涂鸦到一个角色

| 模块 | 负责什么 |
| --- | --- |
| [编辑器](../src/site/editor.ts)和[笔迹](../src/engine/ink.ts) | 记录带颜色的折线和单独点按，保留最近 48 步撤销记录。窗口变化时移动视图，保留原坐标。用 perfect-freehand 生成笔画外轮廓。 |
| [骨架](../src/engine/rig.ts)和[角色](../src/engine/actor.ts) | 在 144 × 144 的网格外留四格边缘，区分纸张外部、封闭区域和可能的五官。角色按原笔迹绘制身体，添加手脚，并根据笔迹确定性格。 |
| [工作状态](../src/engine/shift.ts)、[场景](../src/engine/scene.ts)和[画布](../src/engine/surface.ts) | 状态机接收时间增量和明确的操作事件。场景解释手势，画布负责尺寸、像素密度和离屏暂停。 |
| [画室](../src/site/workplace.ts)和[组件](../src/element.ts) | 画室管理游戏规则、保存和导出。每个网页组件各自管理一个角色，把发生的事通知宿主页面。 |
| [互动](../src/site/social.ts)和[动图导出](../src/site/loop.ts) | [双人合影](../src/site/duet.ts)让两只角色同框，[纸飞机](../src/site/post.ts)把便条展开。导出时以 480 × 480 像素、每秒 15 帧重绘六秒。关闭弹窗可取消导出。 |

设计新动作时，给 `Actor.paint(ctx, pose)` 传入画布上的落脚点 `x, y`、笔迹长边 `size` 和以秒计的 `time`。站立高度为 `actor.height * size`。正的 `lift` 让身体离开地面阴影，`tilt` 以弧度表示。使用原画边界时，`wake: 0` 还原静态草图，`wake: 1` 启用完整动作。改骨架时建议对照一个点、一条高瘦的线和一张自带眼睛的脸。

## 新增一份工作

1. **让已有动作响应业务。** 只有最终结果时用 `track(promise)`。需要展示进度时，依次调用 `start()`、`progress(ratio)`，最后根据真实结果调用 `success()` 或 `fail()`。多个任务可能交叠时，业务页面自己保存任务编号和待办清单。[独立示例](../public/examples/index.html)展示了换人后如何继续送完剩下的货。详见[组件接入](COMPONENT.zh-CN.md)。
2. **做一段能导出的互动。** 给绘制函数传入角色、画布和经过的秒数，预览、定格图和 GIF 共用一套画法。输入处理和异步操作放在绘制函数外。可以从[纸飞机的实现](../src/site/post.ts)开始。
3. **设计新的身体动作与任务流程。** 在 [shift.ts](../src/engine/shift.ts) 增加工作类型、阶段和转换条件，在 `setJob` 中清理上份工作。道具以底边中点为锚，写入 [props.ts](../src/engine/props.ts)。绘制和点击判定共用坐标计算，保留键盘和触屏操作。若对外开放该职业，同步修改组件、[类型声明](../public/lib/doodleshift.d.ts)、两份接入指南，并测试中断、完成和重新连接。

## 在工作簿里增加一个岗位

[交互场景](JOBS.zh-CN.md)使用 [stage.ts](../src/jobs/stage.ts) 中的 `Job` 接口。实现正方形预览和 `start`，再到 [hall.ts](../src/jobs/hall.ts) 注册。画纸上的主按钮在 [workplace.ts](../src/site/workplace.ts)。送货和打包直接在画布工作，通过 `onShift` 回调进入。共用 `Actor` 和 480 单位的场景，通过 `stage.point` 取得指针坐标。草稿只留在当前画室的 `desk`。用 `stage.loop` 注册帧回调，其他监听器绑定 `stage.signal`。返回工作簿和关闭对话框都要释放。导出时先固定输入，再按传入的时间绘制，编码器会跳着取样。

航线判断每条线段与圆的交点。[每日地图](../src/jobs/daily.ts)最多尝试 80 种布局，检查四颗星星的 24 种访问顺序。日期数字、五幅固定地图的索引和判定几何都是挑战原图的一部分，改变含义前要升级存档版本。片场每秒记 60 步，每步有脚底位置和表情动作号。录 5 秒，再留 0.6 秒着地。导出的 6 秒还含开幕 0.22 秒和闭幕动作。

## 存档格式与隐私

[角色编码](../src/engine/profile.ts)最多容纳 128 笔、合计 12,000 个点和 18 个 Unicode 码点的名字。坐标量化到十分之一，每一笔独立记录坐标差。JSON 经 DEFLATE 压缩，转换为不带填充的 base64url，再加 `v1.` 前缀。网页接入时直接复制画室生成的属性值，或调用 `loadCard` 即可。

[员工证](../src/engine/passport.ts)把纪念章附在角色编码之后，格式为 `profile!trips.photos.portraits.boss`。前三项依次是送货、照片打包和画像次数，每项上限 99,999。最后一项用 0 或 1 记录换班期间玩家是否亲手送达过商品。相同角色回到画室时，各项次数分别取较大值，当过老板的记录继续保留。旧版只有角色编码的存档从零开始。

| 用途 | 内容 |
| --- | --- |
| 组件 `doodle` 属性 | 只有角色编码 |
| 员工证或画像 | 单份带纪念章的存档 `ticket` |
| 双人合影 | `ticketA~ticketB`，顺序和保存时一致。打盹姿势在后面加 `*`，题字再追加 `:encodeURIComponent(caption)`，最多 18 个码点 |
| 纸飞机 | `ticket:encodeURIComponent(note)`，便条规范化后最多 48 个 Unicode 码点 |

画室把数据写入 [PNG 规范](https://www.w3.org/TR/png-3/)中的 `tEXt` 块，由 `DoodleShift` 关键字、一个零字节和 ASCII 数据组成。复用现有读取函数检查块完整性、文件大小（上限 6 MiB）和角色数据边界。分享链接把数据放进网址片段，完整网址超过 12,000 个字符时会提示改用文件。拿到原图或链接的人能读到便条，也能改动这些数据。请按公开内容处理，避免用纪念章判断权限。显示外部传来的名字时用文本节点。

[我的搭子](../src/site/crew.ts)用 `localStorage` 保存最近 12 位角色。存储不可用时，当前页面可以暂存在内存中。画室也会保存语言和声音偏好，专注小窗可以记录计时状态。便条正文不会写入搭子名单和计时记录，但可能留在导出文件、分享链接和浏览历史里。[不同浏览器对本地文件存储的处理各有差异](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/localStorage)，长期保留角色请保存 PNG 原图。网页组件读到合影也只使用第一位的名字和笔迹。

[照片打包员](../src/site/packer.ts)接收不超过 12 MiB 的 JPEG、PNG 和 WebP。解码后检查像素总数，超过 4,000 万像素会停止。导出副本长边最多 1,280 像素。照片和预览纹理独立于角色存档。

[口袋片场与点灯飞行员](../src/jobs/encore.ts)可以另写一个 `DoodleShiftReplay` 文本块，最多 70,000 字节 ASCII。`show1.` 后的 JSON 数组保存 URI 编码的片名和 337 帧整数记录。`night1.` 后保存固定地图编号或本地日期数字，以及最多 1,500 个航点。只在单人原图上读取回放。遇到不支持的版本或无效动作，仍可读取独立且有效的角色资料。每日最低油耗在 `ds.daily.1` 中只占一个日期和一个整数。[组件动作编码](../src/jobs/motion.ts)将 337 帧压成 1,011 字节，经 base64url 编码后加上 `m1.` 前缀。

## 小窗离开画室以后

[小窗构建脚本](../scripts/desk.mjs)把[入口代码](../src/companion/app.ts)、样式、字体和声明打进 `public/lib/desk.html`。[画室](../src/site/depart.ts)可以用网址片段传入语言和存档，或把角色写进独立 HTML 再下载。关掉画室后，已打开的小窗可以继续运行。

- **专注搭子。** [计时器](../src/companion/clock.ts)运行时依据截止时间，暂停时保存剩余时长。完整结束一轮后，画像次数增加。[画像](../src/companion/postcard.ts)由角色和画到第几张决定，无需摄像头，也不读取其他应用的输入。
- **终端搭档。** 解压后将 `Desk.html`、`shift.mjs` 和 `status.css` 放在一起。[Node 脚本](../scripts/shift.mjs)运行用户明确传入的程序，[小窗](../src/companion/watch.ts)从本地 CSS 文件读取状态。命令退出、显式信号和连接中断分别处理。命令文本和输出不会写入状态文件。只运行自己信任的程序，工作目录和可选钩子见[终端接入说明](TERMINAL.zh-CN.md)。

## 构建与检查

| 命令 | 用途 |
| --- | --- |
| `npm run component` | 重建 `public/lib/doodleshift.js` 和 `desk.html`，复制 `shift.mjs`，更新[第三方声明](../public/NOTICES.txt)。同目录的声明文件需手动维护。 |
| `npm run build` | 检查类型、刷新构建产物，生成 `dist/` 静态站点。 |
| `npm run preview` | 在 [127.0.0.1:4272](http://127.0.0.1:4272/?lang=zh) 预览已有构建。 |
| `npm run portable` | 生成 GitHub Release 的单文件离线包 `release/DoodleShift.zip`。重新构建站点，生成单文件 `release/DoodleShift.html` 和静态站点压缩包 `release/DoodleShift-site.zip`。 |
| `npm run check:portable` | 在 Chrome 中断网检查已有单文件。追加 `-- --webkit` 可同时检查 WebKit。 |
| `npm test` | 运行 Node 测试，包含终端命令脚本。 |
| `npm run test:browser` 或 `npm run test:webkit` | 重新构建，在 4273 端口用单个进程执行对应浏览器测试。两条命令请分开执行。 |
| `npm run stress` | 用 Chrome 检查极端笔迹、绘制耗时和墨迹一致性。 |
| `npm run check:jobs` | 构建后，用两个引擎、两种语言和 20 种尺寸检查工作簿，使用端口 4277。 |
| `npm run film:jobs` | 渲染中英文三联动图。 |
| `npm run film:pack` | 把两版主片、封面、字幕和离线放映室打包。 |
| `npm run soak -- 1200` | 在 4276 端口持续运行独立示例 20 分钟，需先构建。 |
| `npm run capture` | 用 4275 端口实拍中英文画室、小窗、画像和终端，顺便刷新下载示例。两个计时器按真实时间运行。 |
| `npm run art` 与 `npm run readme` | 前者刷新静态宣传图，后者检查两种语言的 README 布局与链接。 |
| `npm run film` 与 `npm run film:review` | 渲染并检查双语主片、封面与字幕。用 `npm run film:readme` 生成首页动图。详见[影片工程](../film/README.zh-CN.md)。 |

Chrome 测试、宣传图和浏览器诊断需要安装 Google Chrome。还想测 WebKit 时，可在同一个 POSIX 终端会话执行下面的命令，把 Playwright 浏览器留在本项目内。

```sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.lab/browsers"
npx playwright install webkit
npm run test:webkit
```

部署静态站点时，保留 `dist/` 内的目录结构并通过 HTTP 提供访问。[Vite 配置](../vite.config.ts)使用相对路径。需要双击打开整间画室时，使用[单文件构建](../scripts/portable.mjs)。媒体更新后重新打包。单独导出的离线玩具只含一位角色。分发时附上 [MIT 许可](../LICENSE)和适用的第三方声明。FFmpeg 只在开发工具中使用，浏览器包里没有编码器程序。
