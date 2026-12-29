<p align="center">
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/media/wordmark-dark.png">
    <img alt="DoodleShift" width="302" src="public/media/wordmark.png">
  </picture>
</p>

<p align="center">
  <strong>我画了只桌宠。它把我画成了一杯咖啡。</strong><br>
  随手涂两笔，就有一只小家伙陪你赶稿、帮你钓午饭，还能主演一部五秒小电影。
</p>

<p align="center">
  <a href="https://zevin17.github.io/DoodleShift/zh.html"><img width="298" src="docs/media/play-zh.png" alt="在线试玩"></a><br>
  <strong>打开网页就能画，无需下载或注册。</strong><br>
  <a href="https://github.com/ZEVIN17/DoodleShift/releases/latest/download/DoodleShift.zip"><strong>↓ 一键下载离线版</strong></a> · <a href="https://github.com/ZEVIN17/DoodleShift/releases/latest">版本说明</a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer-zh.mp4"><img width="672" src="docs/media/trailer-zh.webp" alt="我画的桌宠替我钓了一碗牛肉面，把我画成咖啡杯，还帮我演了张装睡的动图。点开听中文旁白。"></a><br>
  <strong>↓ 下载 43 秒配音主片</strong> · <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer-zh.mp4">中文</a> · <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/trailer.mp4">English</a> · <a href="film/README.zh-CN.md">字幕与封面</a>
</p>

## 第一次上班

[打开在线画室](https://zevin17.github.io/DoodleShift/zh.html)，画颗土豆，给它添只歪耳朵。点「**让它活过来**」，再给它挑份工作。摄像头可以一直关着。

**带走整间画室。** 解压[离线版](https://github.com/ZEVIN17/DoodleShift/releases/latest/download/DoodleShift.zip)，双击 **`DoodleShift.html`**。画室和两支主片都装在这一个文件里，断网能玩，无需安装 Node.js。

想改代码？[下载源码包](https://github.com/ZEVIN17/DoodleShift/archive/refs/heads/main.zip)。

<p align="center">
  <img width="810" src="docs/media/trio-zh.png" alt="专注搭子、钓答案和口袋片场。">
</p>

**专注搭子**　我定了 30 秒，关掉画室。它还在小窗里埋头画。我敲键盘，它画我。时间一到，画板翻过来。好家伙，咖啡杯还戴着我的耳机。

**钓答案**　中午吃什么呢 → 我写了份菜单 → 我让它来钓 → 好，今天就吃这个。牛肉面！

**口袋片场**　我录了五秒，让它跳起来，落地装睡。换颗小豆芽来演，起跳一模一样，连睡姿都没变。

点开「**[新工作](docs/JOBS.zh-CN.md)**」，还能往购物车搬零食、打包照片、开纸飞机给小镇点灯。对了，试试一口气下八单。

## 这张图，能让你的搭子接着演

<p align="center">
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/recast-zh.png"><img width="28%" src="public/media/recast-zh.png" alt="Ziggy 的五秒演出"></a>
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/mail-zh.png"><img width="28%" src="public/media/mail-zh.png" alt="Pip 寄来的蛋糕邀请函"></a>
  <a href="https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/duet-zh.png"><img width="28%" src="public/media/duet-zh.png" alt="Pip 和 Ziggy 的双人合照"></a>
</p>

保存 [Ziggy 的演出原图](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/recast-zh.png)。回到画室，在「我的搭子」里打开它，点「**回放，换我来演 → 换演员**」。刚才那颗土豆就会演了。把新存的 PNG 发给朋友，看看下一棒谁来接。

[纸飞机](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/mail-zh.png)和[双人合照](https://raw.githubusercontent.com/ZEVIN17/DoodleShift/main/public/media/duet-zh.png)也能读回画室。记得发 PNG 原图，截图会丢掉笔迹。原图可能带有名字、画作和留言，分享前看一眼。

## 把它带去 Codex

Agent 卡住了，它跟着冒汗。活儿干完了，它就举起一张打了绿勾的小纸条。

点 **让它活过来 → 带它回家 → Agent 宠物**，试试它的九个动作，再点「**下载宠物包**」。解压后，把含 `pet.json` 和 `spritesheet.webp` 的整个文件夹放进 `~/.codex/pets/`。在 Codex 里刷新宠物列表，选中你画的那只即可。[查看安装图解](docs/PETS.zh-CN.md)

## 给开发者

画室在浏览器里运行。程序沿着墨迹找地方安放眼睛和脚。同一只搭子也能去你的网站送货，或在[终端测试通过](docs/TERMINAL.zh-CN.md)时给你庆祝。

准备好 Node.js 22.12+ 和 npm，在项目文件夹里运行下面两条命令。

```sh
npm ci
npm run dev
```

打开[本机画室](http://127.0.0.1:4271/?lang=zh)。运行 `npm run build` 可更新 `DoodleShift.html` 和 `dist/` 里的静态网站。

<details>
<summary><strong>给自己的网站雇一只吐司搬运工</strong></summary>

把 [doodleshift.js](public/lib/doodleshift.js) 放在 HTML 文件旁边，粘贴下面这段代码。吐司送到，购物篮才会加一。

```html
<script src="./doodleshift.js"></script>
<doodle-shift id="buddy" lang="zh" job="cart"></doodle-shift>
<button id="order">来一片吐司</button>
<output id="basket">购物篮空空的</output>
<script>
  const buddy = document.querySelector('#buddy')
  document.querySelector('#order').onclick = () => buddy.deliver('toast')
  buddy.addEventListener('shift:delivery', event => {
    document.querySelector('#basket').value = '已送达 ' + event.detail.count + ' 件'
  })
</script>
```

在画室点「嵌入」就能换成你画的搭子。用 `await buddy.track(task)` 跟进一个 Promise，或用 `await buddy.loadCard(file)` 读回一张原图。

[在线体验两个示例](https://zevin17.github.io/DoodleShift/examples/index.html?lang=zh) · [示例源码](public/examples/index.html) · [网页组件接口](docs/COMPONENT.zh-CN.md)

</details>

[完整玩法](docs/JOBS.zh-CN.md) · [开发指南](docs/DEVELOPMENT.zh-CN.md) · [测试记录](docs/TESTS.zh-CN.md) · [参与贡献](CONTRIBUTING.zh-CN.md) · [成片与封面](film/README.zh-CN.md)

[MIT 许可](LICENSE) · [第三方声明](public/NOTICES.txt) · 你画的搭子归你。
