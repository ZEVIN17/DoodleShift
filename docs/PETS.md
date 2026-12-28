# Draw a pet for Codex

[简体中文](PETS.zh-CN.md) · [Play online](https://zevin17.github.io/DoodleShift/en.html) · [Home](../README.md)

1. Draw a buddy. Pick **Bring to life**. Tap its name if you want to change it.
2. Pick **Take home → Agent pet**. Try **Working** to see your drawing at a tiny laptop. Try **Review** to see what comes back.
3. Choose **Download ZIP** and extract it. Find the folder that contains both `pet.json` and `spritesheet.webp`.

<p align="center"><img width="372" src="media/pet.png" alt="Pip holding a check mark above nine animation buttons in the Your Codex pet preview"></p>

## Give your drawing a home

Copy that **whole folder** to the pets directory. Create the directory if needed.

| System | Where to put the folder |
| --- | --- |
| macOS | Finder → **Go → Go to Folder…** (⇧⌘G) → `~/.codex/pets/` |
| Linux | Open `~/.codex/pets/` in the file manager. |
| Windows | Paste `%USERPROFILE%\.codex\pets\` into File Explorer. |
| Custom Codex home | Use the `pets` directory inside `CODEX_HOME`. |

The final path should look like this. The name of your own folder can differ.

```text
.codex/
└── pets/
    └── doodle-pip-1wz11w2/
        ├── pet.json
        ├── spritesheet.webp
        └── README.txt
```

Refresh the custom pets list in Codex or restart the app, then select your doodle. In Codex CLI, type `/pets` in a terminal with graphics support. If the name is missing, check for an extra folder created by your unzip tool. Older clients may lack custom pets.

## What goes with it

The browser draws 57 frames from your strokes. The ZIP contains the display name, pet ID, a transparent WebP and setup notes. Your photos, notes, command output and raw paths stay out of the pack. Save the **ID card** too if you want to edit the original strokes later.

The [renderer](../src/site/agent-pet.ts) uses the [Codex pet format](https://github.com/openai/skills/blob/main/skills/.curated/hatch-pet/SKILL.md) and [animation timings](https://github.com/openai/codex/blob/main/codex-rs/tui/src/pets/model.rs). Each cell measures 192 × 208 px on an 8 × 9 sheet. Codex controls when each animation plays.

Want to react to real commands in a separate browser window? Try the [terminal kit](TERMINAL.md).
