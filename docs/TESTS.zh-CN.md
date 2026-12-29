# 2.3.1 主片验收

[English](TESTS.md) · [双语主片](../film/README.zh-CN.md) · [回放报告](../film/release-check.json)

两支主片各 43 秒、1,290 帧。英文 18 条字幕，中文 17 条。播放检查覆盖每句字幕和两版片尾，共 37 个采样点。第 29 到 31 秒，镜头在群聊的输入框上停留，光标闪烁。

Chrome 和 WebKit 都已验证第 23 秒暂停换语言后进度不变，并在断网状态下播放了源码包的 1080p 主片和单文件版的 720p 主片。

## 2.3.0 发布验收归档

[English](TESTS.md) · [下载 v2.3.0](https://github.com/ZEVIN17/DoodleShift/releases/download/v2.3.0/DoodleShift.zip) · [版本说明与 SHA-256](https://github.com/ZEVIN17/DoodleShift/releases/tag/v2.3.0)

- **离线下载。** 从中英文主页共用的公开链接取回 ZIP，核对 SHA-256，解压后只有一个 `DoodleShift.html`。Chrome 159 和 Playwright WebKit 27.2 在断网状态下通过测试，覆盖两支 720p 主片与字幕、专注小窗、钓答案、接戏、Codex 宠物导出和开发者工具包。
- **在线画室。** 逐一比对 GitHub Pages 上的 67 个公开文件，均与本地构建一致。30 秒专注结束后收到画像。两支 1080p 影片都能播放并显示对应字幕。中英文入口均通过宠物导出和工作快捷入口测试。
- **主片。** 两支[横屏主片](https://github.com/ZEVIN17/DoodleShift/blob/v2.3.0/film/release-check.json)合计 3,360 帧，每帧左上角都能看到小太阳与 DoodleShift 字标。音轨与前版一致。
- **设备。** 手机布局使用模拟视口，尚未做真机测试。

## 2.2 本地验收归档

[English](TESTS.md) · [成片](../film/README.zh-CN.md) · [解码与回放记录](https://github.com/ZEVIN17/DoodleShift/blob/v2.3.0/film/release-check.json)

2026 年 12 月 28 日在 Apple 芯片 Mac 上使用 Chrome 159、Playwright WebKit 27.2 和 Node.js 25.2.1 验证。

| 检查 | 结果 |
| --- | --- |
| `npm run readme` | 中英主页、桌面亮色和窄屏深色布局。首页仅链接两版主片，两份组件示例都能离线送达。 |
| `npm test` | 24 项通过。 |
| `npm run build && npx playwright test` | Chrome 和 WebKit 各验证了两版主片，在第 23 秒暂停并切换语言，保留进度并读到对应字幕。 |
| `npm run check:jobs` | 2 种语言、2 个引擎、20 个尺寸、8 种状态。640 组都在两像素溢出容差内。 |
| `npm run check:portable -- --repo --webkit` | Chrome 和 WebKit 离线打开项目根目录画室，播放两版 1080p 主片，验证字幕、离线小窗、接戏、购物车和终端包。 |
| [主片回看](https://github.com/ZEVIN17/DoodleShift/blob/v2.3.0/film/release-check.json) | 双语合计 3,360 帧、52 条字幕、54 个采样点。未检出黑帧、长静帧或本机播放掉帧。 |

小屏使用模拟视口，未在实体手机、社交平台转码或线上部署环境验证。

## 2.1 本地验收归档

[English](TESTS.md) · [岗位与操作](JOBS.zh-CN.md) · [实测记录](evidence/jobs-2.1.json)

2026 年 12 月 28 日在 Apple 芯片 Mac 运行。Node.js 25.2.1、Chrome 159.0.8154.112、Playwright WebKit 27.2。

| 项目 | 结果 |
| --- | --- |
| `npm test` | 24 项通过，包括整轮不重复、碰撞与燃料、表演边界、原图数据、组件编码和 3,653 个连续日期的地图检查。 |
| `npm run build && npx playwright test` | 74 项中 73 项通过，0 项失败。Chrome 37 项通过，WebKit 36 项通过，跳过只适用 Chromium CDP 的原始手指轨迹。两引擎都运行了 10 项[工作簿用例](../tests/jobs.spec.mjs)。 |
| `npm run check:jobs` | 2 种语言 × 2 个引擎 × 20 个尺寸 × 8 个状态。640 组视口检查均未超过 2 像素滚动容差。另用模拟触控完成舞台录制。 |
| `npm run stress` | 固定种子测试了 500 份涂鸦与 20 项笔迹和重播检查。详见[角色绘制记录](evidence/actor-2.1.json)。 |
| `npm run portable` 和 `npm run check:portable -- --webkit` | 两个引擎都在断网模式下运行整间画室。钓取、每日图挑战、换角、单文件谢幕卡、原有四部有声影片和旧版主要导出通过。 |
| `npm run readme` | 用两个语言版本、桌面亮色和窄屏深色检查排版，验证 4 个影片链接、相对文件路径与两份可离线运行的示例。 |

浏览器覆盖包含手绘路线、跨天挑战、两份独立会话传回演出、取消导出、输入设备替代、错误图片、减少动态效果与部分 axe 检查。小屏为模拟视口，没有真机、微信内置浏览器、读屏认证或公开用户实验。旧版长测保留如下，未把它计入 2.1 结果。

---

## 2.0 本地验收归档

[English](TESTS.md) · [开发指南](DEVELOPMENT.zh-CN.md) · [作品与迭代](../ACCEPTANCE.zh-CN.md)

2026 年 12 月 28 日，Apple 芯片 Mac，Node.js 25.2.1，Google Chrome 159.0.8154.112 与 Playwright WebKit 27.2。使用本机浏览器、隔离会话和测试图片。小屏验证使用视口及触控模拟，尚未覆盖 iPhone、安卓真机或微信等内置浏览器。独立试玩由代理完成，未做公开用户调查。

## 如何复现

准备 Node.js 22.12 或更高版本、npm 和 Google Chrome。下面是 POSIX 终端用法。第一次运行时才需要下载 WebKit。已有开发服务可继续使用 4271，浏览器回归使用 4273，长测使用 4276。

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

## 真实用户路径

| 检查 | 观察 |
| --- | --- |
| [引擎](../tests/engine.test.mjs)与[终端](../tests/shift.test.mjs) | Node 通过 16 项。包括碰撞、顺序、错误恢复、模拟六小时换岗，还验证子进程的退出码、参数、输入输出、信号和并发覆盖。另对每个浏览器跑了 8 项终端测试，其中 7 项与 Node 套件重复，新增断线恢复与清理。 |
| [画室](../tests/studio.spec.mjs) | 用鼠标路径画一点、细长线、孤岛、乱线和自带脸的轮廓。依次尝试擦除、撤销、改名、换语言、旋转和导出。先送一件，再积压八件。玩家接手送一件后剩七件。无效 JPEG 报错后，1920 × 1080 合法图能另存并解码为 1280 × 720。 |
| [员工证](../tests/passport.spec.mjs) | 新会话找回笔迹、性格、名字和换班记录。检查老链接、损坏数据、禁用存储和长名字。 |
| [专注与命令](../tests/desk.spec.mjs) | 关闭画室，实际等完 30 秒，保存画像并导回。另用模拟时间覆盖休眠和跨期翻页。下载终端 ZIP，在另一目录执行真实的失败、成功两轮 Node 测试并观察小窗。 |
| [来信与合影](../tests/social.spec.mjs) | 空名单试读 Pip 的示例，关信后原画与撤销记录仍在。在全新会话收信，画一只回信，题字并切换到打盹。PNG 和链接都能恢复两位角色、姿势与题字。原信正文没有进入回信链接。改名后同一组合保留草稿，换搭子清空。另验画册、取消动图和两种语言的四个播放入口。 |
| [外部网页](../tests/examples.spec.mjs) | 让自己的角色进独立页面，断网跑两份下载示例。换人时处理未完成订单，解析无效 JSON 后能再解析有效输入。另验两个 Promise 先后返回和重新挂载。 |
| [双击版](../scripts/check-portable.mjs) | 两个浏览器断网通过。8 张中英文样品原图逐一导入，另在中文画室回信、全新英文画室开图，找回两只搭子、打盹姿势和中文题字。分别读出四片尺寸和字幕语言，检查小窗、合影、纸飞机、个人玩具、动图和外部示例，逐字节比对下载的组件及命令脚本。双击保存的小窗时，Chrome 进入待命，WebKit 接上同一角色尚未完成的计时。 |
| [README](../scripts/readme-check.mjs) 与影片 | 本机渲染中英文、1080 像素浅色和 400 像素深色版。检查图片、相对路径和主片入口。提取两份教程的 HTML 原文，离线点击按钮，等待篮子实际收到一件吐司。四片的原速回放、声音和字幕检查详见[看片记录](../film/README.zh-CN.md)。 |

[浏览器分项记录](evidence/browser.json)涵盖正式构建。Chrome 27 项通过，WebKit 26 项通过。WebKit 跳过 1 项使用 Chromium 调试协议的原始手指轨迹测试，普通点按和横屏布局仍在两个引擎运行。两边都做了部分 axe 严重问题检查，未进行读屏认证。

曾经一轮出现 3 项失败。两处测试误选了多个小字标签，随后限定到名单。另一处是真的点不稳，连点时整颗按钮会上下跳。现在只让零食图案弹动，点击区固定。专项重复三次通过，再跑全套。另看过 320 × 568、375 × 667、390 × 844、568 × 320、844 × 390、平板和桌面布局。

## 成本与稳定性

- [角色绘制](evidence/actor.json)以固定种子生成 500 份涂鸦，抽 20 份逐像素检查重播和苏醒前墨迹。360 × 360 画布、174 像素角色，计入一次单像素回读。Pip 预热后 360 帧的 p95 为 0.3 毫秒。128 笔共 12,000 个散点的首绘为 18.1 毫秒，后续 120 帧 p95 为 0.4 毫秒。12,000 个点挤在一个像素内，首绘为 32.5 毫秒。这里测量单个角色的绘制时间。
- 另一次同输入对照，密集墨迹缓存强制[软件路径](evidence/actor-software.json)首绘 1026.1 毫秒，[默认路径](evidence/actor-default.json)为 35.4 毫秒。保留默认缓存。主机负载、显卡和浏览器会影响结果。
- [第三轮动图样本](evidence/gifts.json)使用 Pip 和测试纪念章，分别导出搬运、打包、闲玩、合影与来信。五份内容有区别，各为 480 × 480、90 帧、6 秒。每种仅测一次，从点击到下载事件 414–496 毫秒。数据中的 `frames` 是等待时记录的浏览器回调数。
- [第三轮独立示例长测](evidence/browser-soak.json)在一个前台标签内运行 [20 分钟](../scripts/soak.mjs)，使用真实时间。搬运工接单 250、送达 250、队列归零，顺序错误 0。另一位做了 250 次 JSON 检查，83 次故意给错，观察到 83 次失败，未捕获异常 0。
- 40 个约 30 秒的采样窗口共 72,002 个动画回调间隔。最高窗口 p95 为 16.8 毫秒，无超过 100 毫秒的间隔。文档元素数保持 114，不含影子树。采样的 JavaScript 堆最高约 3.17 MiB。未测 GPU 或整个进程，无法据此排除长周期泄漏。第四轮收信页和画册另做了两种引擎的回归。
- 本次独立组件为 64,953 字节，Node 默认 gzip 后为 26,640 字节。小窗模板为 185,220 字节。站点主 JS 为 138,218 字节，CSS 为 45,830 字节，另有字体和按需加载的资源。单文件画室把影片也装在里面，分发时约 47 MiB。

## 使用边界

- 小窗是单独的浏览器页面。请让它开着，休眠时显示会延迟。置顶依赖浏览器。不同设备不自动同步，换设备前请带走原始 PNG。合影的「留下两位」只保存角色，题字需另存原图。GIF 用于观看。
- 角色名单最多 12 位。判断五官依靠轮廓，密集笔迹和细长线可能挡脸。画像有八种主题和细节变化，可能重复。照片不超过 12 MiB，解码之后才检查 4,000 万像素上限，大图仍可能短时占用较多内存。
- 原图和链接都可读写，不适合承载秘密或证明身份。聊天软件可能压缩图片。`127.0.0.1` 链接只在本机有效。终端搭档只跟随显式命令或信号，一个目录显示最近的状态。当前实测环境为 macOS，Windows 和 Linux 仍需单独验证。
- 本地 Markdown 预览无法保证 GitHub 的实际媒体播放、图片代理或社交平台展示效果。未向任何平台上传。
