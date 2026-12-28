# 把涂鸦带到自己的网页

[English](COMPONENT.md) · [回到画室](../README.zh-CN.md) · [独立示例](../public/examples/index.html) · [终端搭档包](TERMINAL.zh-CN.md)

复制[一个浏览器脚本](../public/lib/doodleshift.js)，就能在网页里放一个 `<doodle-shift>` [自定义元素](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_custom_elements)。每个元素有独立的画布、开放模式的 Shadow DOM和动画状态。你可以决定哪些操作需要它响应。无需框架、账号或服务器。

## 先让它送一个苹果

把 `doodleshift.js` 和新建的 `index.html` 放进同一个文件夹。将下面的代码存入 HTML 文件，双击打开。点击「加个苹果」，等苹果送进购物车，计数就会增加。选择一张 DoodleShift 的 PNG 原图，就能把 Pip 换成你画的角色。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>我的小店员</title>
<script src="./doodleshift.js"></script>
<doodle-shift id="helper" job="cart" lang="zh"></doodle-shift>
<button id="buy">加个苹果</button>
<label>换个搭子 <input id="card" type="file" accept="image/png"></label>
<output id="message">购物车空空的</output>
<script>
  const helper = document.querySelector('#helper')
  const message = document.querySelector('#message')
  document.querySelector('#buy').onclick = () => {
    if (!helper.deliver('apple')) message.value = '这次没接到单'
  }
  helper.addEventListener('shift:delivery', ({ detail }) => {
    message.value = '已送达 ' + detail.count + ' 个苹果'
  })
  let latestRead = 0
  document.querySelector('#card').onchange = async event => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    const attempt = ++latestRead
    const loaded = await helper.loadCard(file)
    if (attempt !== latestRead) return
    message.value = loaded ? '可以接单了' : '请换一张 PNG 原图'
  }
</script>
</html>
```

要让页面每次打开都显示指定角色，在画室点「嵌入」，下载脚本并复制 HTML。用生成的两个标签替换上面加载脚本和创建元素的两行，记得把元素的 ID 改回 `id="helper"`。`doodle` 属性里有它的名字和笔迹。同一页只需加载一次脚本。

也可以从本地仓库直接打开[示例页面](../public/examples/index.html)。先点两份零食，趁第一件还在路上，点「换个搬运工」读入员工证。示例页面自己记录尚未送达的订单，并在 `shift:ready` 时重新交给新搭子。再点另一栏的「故意写错一次」，看 JSON 检查员怎么反应。展开任一示例的代码区，选择「保存 HTML」。将 `doodleshift.js` 放在该文件旁边。在线页面可以点「下载脚本」，从磁盘双击打开示例时，直接从 `public/lib/` 复制脚本即可。

## 怎样读入一张 PNG

用 `await helper.loadCard(file)` 传入不超过 6 MiB 的 `File` 或 `Blob`。员工证、画像、双人合影或短笺都要用 DoodleShift 导出的 **PNG 原文件**。组件只取第一位角色的名字和笔迹。要查看纪念章、第二位角色或信的内容，请用画室打开。截图和经平台处理过的图片可能丢失存档。

- 读取成功返回 `true`。当 `doodle` 的值发生变化，组件会创建新角色，重新计数。重复读取相同角色时，可能不会再次触发 `shift:ready`。
- 文件无效、已有更新的读取请求或元素已离开文档时，返回 `false`。坏文件会保留原角色。重置组件或换成其他角色也会使在途读取失效。
- 直接给 `doodle` 设置无效值会隐藏画布并触发 `shift:error`。移除该属性即可恢复 Pip。这里只接受以 `v1.` 开头的角色编码。带纪念章的存档和完整分享链接交给画室处理。

组件不会上传文件、读取旁边的输入框、保存搭子名单或播放声音。宿主页面能读到导入后的角色属性。显示外来名字时用 [`textContent`](https://developer.mozilla.org/zh-CN/docs/Web/API/Node/textContent)。账号、权限和订单由业务系统管理。用户切换标签页或离开页面时，动画可能暂停或中断。

## 给它换份工作

只关心成败时，把一个 Promise 交给 `track`。调用者仍可拿到原来的结果，或捕获同一个错误。下面用浏览器在本地解析 JSON。

```js
async function inspect(text) {
  const actor = document.querySelector('#helper')
  return actor.track(new Response(text).json())
}
```

任务有真实进度时，把以下函数接到传输回调。根据已传输的字节数上报进度，等任务确认完成再通知角色庆祝。

```js
const actor = document.querySelector('#helper')
function started() { actor.start() }
function changed(loaded, total) {
  if (total > 0) actor.progress(loaded / total)
}
function finished() { actor.success() }
function interrupted() { actor.fail() }
```

一只搭子同一时间只能演一份工作。切换工作会清空待播放的任务。连续调用两次 `track` 时，后一次决定角色的表现，两个 Promise 仍分别返回结果。想同时显示两种进度，就放两个元素。

要让搭子跟着终端命令工作，点「嵌入 → 终端搭档包」。解压后将 `Desk.html`、`shift.mjs`、`status.css` 留在同一目录。用浏览器打开 HTML，在该目录用 Node.js 22.12 或更高版本执行 `node shift.mjs -- node --version`。小窗从本地文件读取状态。详见[退出码与可选钩子](TERMINAL.zh-CN.md)。终端和专注小窗是独立页面，组件的 `job` 属性只控制网页内的三种工作。

## 让网站上的搭子学一段动作

在[口袋片场](http://127.0.0.1:4271/?lang=zh#show)录一段或点「示范」，保存 PNG 原图。也可以先试 [Ziggy 的这段](../public/media/recast-zh.png)。`learn` 只取动作，搭子还是网页里原来那只。举例来说，可以在访客提交作品成功后调用 `perform()`。

```js
async function teach(helper, file) {
  if (!await helper.learn(file)) return false
  return helper.perform()
}
```

用默认的 `job="pet"` 试。要长期保留，片场导出 HTML，双击打开后展开「在你的网页里用这个动作」。下载脚本，复制 HTML。生成的 `motion` 属性是动作，`doodle` 属性是演员，两者可以分开换。无需托管原图或回传片名。开着「减少动态效果」时，演出会缩成 0.8 秒的定格。

- `learn(file)` 成功后返回 `true`。新版片场原图才有可学的动作。读不到、被新读取替代或组件重置时返回 `false`。之前学会的动作可以继续用。
- `perform()` 成功开始返回 `true`。角色被提着、正在演出、缺少动作，或正在送货、跟踪任务时，返回 `false`。`performing` 可读当前播放状态。`paused` 仍然有效。
- 完整演出结束会发出 `shift:performed`，`detail.name` 是演员名。点角色、调用 `poke()`、更换工作、重置或移除元素会中断演出。业务代码应自行判断操作是否完成。

## 属性和方法

| 名称 | 用法 |
| --- | --- |
| `job` | `pet` 日常陪伴（默认）、`cart` 送货、`pack` 跟踪进度。 |
| `doodle` | 从画室「复制 HTML」得到的角色编码。省略时使用 Pip。 |
| `lang` | 给元素本身设置 `lang="zh"` 或 `lang="zh-CN"` 切换到中文。默认英文。 |
| `paused` | 属性存在时暂停动画，移除后继续。`paused="false"` 也会暂停。 |
| `poke()` | 让搭子注意到你。空闲时它会跳一下。 |
| `deliver(item)` | 切到 `cart`，按顺序接收 `toast`（默认）、`apple`、`cake`。品种无效、角色不可用或队列已满 32 件时返回 `false`。 |
| `start()`、`progress(ratio)` | 开始 `pack` 任务并上报进度。有限数值会限制在 0 到 1 之间。忽略倒退的进度和任务之外的更新。 |
| `success()`、`fail()` | 通知当前任务的结果。空闲时也能直接触发一小段反应。 |
| `track(promise)` | 开始一份 `pack` 任务，跟踪传入的 Promise，返回 Promise。 |
| `status` | 当前快照，含 `phase`、`job`、`count`、`queue`、`progress` 和 `temper`。元素断开连接或角色无效时为 `null`。 |
| `reset()` | 根据当前属性重建角色，清空计数。 |

画室里连下八单后反过来让你送货的彩蛋只在游戏内触发。嵌入网页的店员会自己送完。

| 事件 | `event.detail` |
| --- | --- |
| `shift:ready` | 初始化完成，返回 `{ name, temper }` |
| `shift:state` | 动画状态变化，返回 `{ phase }` |
| `shift:delivery` | 货物送达，返回 `{ item, count, human }`。组件里的 `human` 恒为 `false`。 |
| `shift:error` | `doodle` 属性无效，返回 `{ reason: 'invalid-profile' }` |

事件会冒泡并穿过影子 DOM 边界。如果要接到第一次 `shift:ready`，请先注册监听器，再插入元素。异步加载脚本时，先用 `await customElements.whenDefined('doodle-shift')` [等待注册](https://developer.mozilla.org/zh-CN/docs/Web/API/CustomElementRegistry/whenDefined)，然后调用方法。移除元素会释放观察器和动画回调。重新插入时从头开始。

## 尺寸与类型

默认尺寸为 320 × 180 CSS 像素，最大宽度为容器宽度。直接给元素写样式即可调整。

```css
doodle-shift {
  width: min(100%, 440px);
  height: 220px;
  background: #fff9e9;
  border-radius: 16px;
}
```

可以在画布内拖动角色，也能聚焦画布后按回车或空格。标签页隐藏或元素离开视口时，动画会暂停。系统开启减少动态效果时，角色会收敛部分动作。

将 [doodleshift.d.ts](../public/lib/doodleshift.d.ts) 加入 TypeScript 项目，就能获得标签和事件类型。声明文件与源码同目录时，可用 `import type { DoodleShiftElement } from './doodleshift'` 显式标注。服务端渲染的页面也需要在浏览器端加载 JavaScript。想改动画或新增职业，见[开发文档](DEVELOPMENT.zh-CN.md)。
