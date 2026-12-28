# 给自己画的搭子安排一份终端工作

[English](TERMINAL.md)

测试跑完了，低头一看，小家伙也松了一口气。它看的是命令实际返回的退出码。关掉画室，午饭后再打开桌上的工作台，上一次的结果还在。

## 三分钟上岗

1. 在 DoodleShift 画一只搭子，也可以挑个现成的角色。点 **嵌入 → 终端搭档包**，把 ZIP 完整解压到电脑上一个可信、可写的文件夹。
2. 让 `Desk.html`、`shift.mjs`、`status.css` 留在同一个文件夹。用桌面浏览器直接打开 **Desk.html**，把小窗放到终端旁边。现在可以关掉画室。
3. 在解压目录打开终端，输入 `node --version`。搭档包需要 Node.js 22.12 或更高版本，无需安装 npm 依赖。
4. 先故意让一条命令以 1 退出。看它紧张一下，再运行第二条，让它看到退出码 0。

```sh
node ./shift.mjs -- node -e "setTimeout(() => process.exit(1), 2400)"
node ./shift.mjs -- node -e "setTimeout(() => process.exit(0), 2400)"
```

想用在自己的项目里，**终端留在项目目录**。输入 `node` 和一个空格，把解压出来的 `shift.mjs` 拖进支持拖放路径的终端，再补上 ` -- npm test`，回车。也可以手动写绝对路径。路径里有空格时记得加引号。

```sh
node "/替换成搭档包所在目录/shift.mjs" -- npm test
```

Windows PowerShell 可以这样写。

```powershell
node "C:\我的搭档\shift.mjs" -- node --test
```

`--` 后面接可执行程序和它的参数。只运行你信任的命令。它沿用原来的项目目录、环境变量和终端输入输出，退出码也会原样返回。脚本直接启动程序，不解析整段 shell 文本。别名、管道和内建命令遵循当前 shell 的规则。需要串联操作时，可以调用已有的项目脚本。Windows 上会优先找 Node 安装目录自带的 npm 或 npx 入口。其他 `.cmd`、`.bat` 启动器可能需要改用底层可执行程序。Windows 路径尚未做真机验证。

## 它能看懂多少

| 终端发生的事 | 工作台收到的状态 |
| --- | --- |
| 开始运行程序 | `running`，不猜进度百分比 |
| 程序以 0 退出 | `pass` |
| 程序以非零值退出 | `fail` |
| 子进程收到信号而终止，或搭档脚本收到中断 | 子进程结束后显示 `stopped` |
| 状态文件丢失，或运行中的命令长时间没有心跳 | `offline`，结果未知 |

退出码 0 表示程序报告成功。搭子不知道测试跑了几项、编译有没有警告，也无法判断 AI 的回答对不对。特别快的命令可能直接显示结果。后台标签页读取频率更低，浏览器休眠时可能要等切回来才能看到最新状态。

**一张桌子只看一份工作。** 同时运行多条命令时，最近一次接管工作台的命令或信号拥有显示权。旧任务依然照常结束，结果不会盖掉新任务。想并排盯几个项目，分别解压几份搭档包即可。

## 让其他工具给它递纸条

工具也可以只报状态。在搭档包目录里依次试试下面三行。

```sh
node ./shift.mjs signal running
node ./shift.mjs signal waiting
node ./shift.mjs signal ready
```

还可发送 `pass`、`fail` 和 `stopped`。这些信号由发送方指定，收到下一条之前会一直保留。想清空工作台状态就发 `signal ready`。两套互不相干的任务最好分开用两份搭档包，以免信号抢走正在运行的命令的显示权。

### 可选的编程助手接入

如果开发工具支持命令钩子，可以让它在指定事件发生时调用同一份脚本。下面是适用于 POSIX shell 的**配置片段**。先把示例绝对路径换成你信任的搭档包路径，再挑需要的事件，合并到已有配置里。具体接入和审核流程以 [Codex 官方钩子文档](https://developers.openai.com/codex/hooks/) 和 [Claude Code 官方钩子文档](https://code.claude.com/docs/en/hooks) 为准。

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [{ "type": "command", "command": "node '/替换成搭档包所在目录/shift.mjs' signal running" }] }
    ],
    "PermissionRequest": [
      { "hooks": [{ "type": "command", "command": "node '/替换成搭档包所在目录/shift.mjs' signal waiting" }] }
    ],
    "Stop": [
      { "hooks": [{ "type": "command", "command": "node '/替换成搭档包所在目录/shift.mjs' signal ready" }] }
    ]
  }
}
```

工具请求授权时，角色会一直等待到下一条信号。授权决定仍由原来的工具处理。一次对话结束只代表助手停下来了，所以示例发送 `ready`。要看测试是否通过，请让搭子跟随测试命令。信号脚本不读取钩子传入的内容，成功时也不会往终端打印文字。不要把提示词、工具输入或密钥插入钩子命令。这里的信号已在本机独立运行验证，未向真实账号安装任何钩子。

## 隐私、边界与排查

- 浏览器只从同目录的样式表读取状态。脚本写入状态枚举、用于去重的随机编号、信号来源，以及命令运行期间的临时时间戳。命令、路径、输出、提示词和测试名都不会写进样式表。有文件访问权的其他进程仍可看到或改动它。工作台仅供显示。重视隐私时请避免把搭档包放在共享目录或自动同步盘里。
- 搭档包不启动服务器、不安装后台服务，也不修改 shell 或编程助手设置。网页没有反向下发命令的接口。你调用的程序仍保留它原有的权限和联网行为。想把角色送给朋友时，可以从画室重新导出一份干净的搭档包。
- 脚本每 5 秒更新一次运行心跳。约 20 秒没有更新，页面会报告失去连接。电脑休眠、强制结束进程或修改系统时钟都可能影响显示。POSIX 系统上的中断会转发给直接子进程。如果子进程被信号终止，脚本返回 128 加信号编号。更深层的进程由原命令负责管理。
- 地址栏应显示本地 `file:` 地址。压缩包预览、部署到网站或浏览器限制本地样式表，都可能使工作台离线。可以换用桌面 Chrome，或重新解压到可写目录。请保留原始状态文件。缺少文件或格式错误时，终端会提醒，原命令仍会运行。找不到可执行文件返回 127，其他启动错误返回 126，搭档脚本参数错误返回 2。
- 退出时关掉工作台，让命令正常结束。卸载时，先移除自己添加的可选钩子，等相关任务结束，再删除解压目录。

技术实现使用 [Node 子进程接口](https://nodejs.org/api/child_process.html#child_processspawncommand-args-options)、[文件替换](https://nodejs.org/api/fs.html#fsrenamesyncoldpath-newpath) 和 [CSS 自定义属性](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)，通过 [getComputedStyle](https://developer.mozilla.org/en-US/docs/Web/API/Window/getComputedStyle) 读取。不同浏览器处理[本地文件来源](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#file_origins)的方式可能不同。
