# 画一只宠物，带去 Codex

[English](PETS.md) · [在线试玩](https://zevin17.github.io/DoodleShift/zh.html) · [回到主页](../README.zh-CN.md)

1. 画个小家伙，点「**让它活过来**」。想给它起名字，点一下姓名牌。
2. 点「**带它回家 → Agent 宠物**」。选「工作中」，它会掏出一台迷你电脑。再点「交卷啦」，看看它举起了什么。
3. 点「**下载宠物包**」，解压 ZIP，找到同时装着 `pet.json` 和 `spritesheet.webp` 的文件夹。

<p align="center"><img width="372" src="media/pet-zh.png" alt="带我去 Codex 的预览界面，Pip 举着绿色对勾，下方有九个动作和下载宠物包按钮"></p>

## 给它安个家

把这个文件夹**整个放进**下面的宠物目录。如果没有 `pets` 文件夹，新建一个就行。

| 环境 | 去哪里找 |
| --- | --- |
| macOS | 在访达按 ⇧⌘G，输入 `~/.codex/pets/`。 |
| Linux | 在文件管理器中打开 `~/.codex/pets/`。 |
| Windows | 在文件资源管理器的地址栏输入 `%USERPROFILE%\.codex\pets\`。 |
| 自定义目录 | 如果设过 `CODEX_HOME`，使用该目录里的 `pets` 文件夹。 |

以 Pip 为例，你画的角色会有自己的文件夹名。

```text
.codex/
└── pets/
    └── doodle-pip-1wz11w2/
        ├── pet.json
        ├── spritesheet.webp
        └── README.txt
```

在 Codex 里刷新自定义宠物列表，或重启应用，再选中你画的那只。使用 Codex CLI 时，在支持图形显示的终端输入 `/pets`。如果找不到它，检查解压时是否多套了一层文件夹，以及客户端是否支持自定义宠物。

## 这一包带走了什么

浏览器用你画的笔迹绘制 57 帧动画。包里有角色名字、标识、透明 WebP 动作图和安装说明。包内不含照片、留言、终端输出或原始笔迹数据。还想回来改画的话，记得顺手保存一张「**员工证**」。

[绘制程序](../src/site/agent-pet.ts)按 [Codex 宠物格式](https://github.com/openai/skills/blob/main/skills/.curated/hatch-pet/SKILL.md)和[动作时序](https://github.com/openai/codex/blob/main/codex-rs/tui/src/pets/model.rs)排列九组动作，每格 192 × 208 像素，共 8 列 9 行。什么时候播放哪个动作，由 Codex 决定。

想让搭子在单独的小窗里陪你跑真实命令，可以试试[终端搭档包](TERMINAL.zh-CN.md)。
