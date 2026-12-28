# After the tab closes

[简体中文](FIELD-NOTES.zh-CN.md) · [Original animation research](RESEARCH.md)

We kept the name. A shift is both the job a drawing does and the moment the roles change. In the first release a drawing hired you. In the second release the drawing picks up a pencil and makes a portrait of you.

## What happened at the first desk

We kept the runnable first release at commit `5964c01`. Before changing it we copied its build, media, archives and checksums and captured a fresh session. We drew an angular blue creature, named it 面团, gave it cake, ordered eight apples, helped with one and resized a photo. Reloading brought back the language setting and Pip. 面团 was gone. An exported file could still serve toast. The portrait, chores and old job never met again.

The following observations come from our own browser sessions and independent agent reviews. We did not run a public user study.

| Perspective | What worked | Where we lost the thread |
| --- | --- | --- |
| First visit | One bold button and a visible drawing | The hand-drawn character could disappear on refresh |
| Pet collector | Good slapstick, different gait and nap times | No place to revisit more than one coworker |
| Personal companion | The same outline and temper survive a link | A replacement browser forgot the promotion |
| Blog author | A real basket updated from a downloaded component offline | The example desk forgot the visitor's drawing and language |
| Coding assistant user | The promise adapter understood errors | It required building a host page before it could follow a command |
| Video creator | The eighth snack turned the user into staff | The GIF exported after packing a photo was byte-identical to the one after the role swap |
| Maintainer | Small browser runtime, no server setup | The old film showed a game even when opened in the Chinese interface |

## References revisited on 28 December 2026

Popularity is a discovery signal here. It does not establish retention. The GitHub headers returned during this review showed roughly 10.8k stars for [Pixel Agents](https://github.com/pixel-agents-hq/pixel-agents), 7k for [Clawd on Desk](https://github.com/rullerzhou-afk/clawd-on-desk) and 4.2k for [VS Code Pets](https://github.com/tonybaloney/vscode-pets). Counts change. We looked at the first visible demo, install paths, activity, extension points and issues. We copied no character designs, recordings or sprites.

- [Pixel Agents’ release history](https://github.com/pixel-agents-hq/pixel-agents/blob/main/CHANGELOG.md) illustrates the appeal of watching work happen. [PeonPing](https://github.com/PeonPing/peon-ping) makes muting and attention management part of the feature. A command in DoodleShift opts in. No session discovery, inferred test counts or always-on alerts.
- [The VS Code Pets issue tracker](https://github.com/tonybaloney/vscode-pets/issues) and [a restoration discussion](https://github.com/tonybaloney/vscode-pets/pull/652) made us test shutdown and re-entry. [Web Mascot](https://github.com/CommentOut64/web-mascot/blob/main/README_en.md) shows the value of carrying a recognizable character to an unrelated site. We keep a self-hosted script and a portable, editable pen identity.
- [Rusty’s Retirement](https://store.steampowered.com/app/2666510/Rustys_Retirement/) demonstrates how a small edge-of-screen world can share attention with real work. [Tomodoro](https://github.com/lazy-guy/tomodoro) already offers a floating timer. Another timer alone was a weak reason to return. The reward here is a different drawing by the coworker you made.
- [Finch players discussing minigames](https://www.reddit.com/r/finch/comments/1lqsflc) and [people comparing timers](https://news.ycombinator.com/item?id=35471129) disagree on how much intervention helps. An incomplete session leaves no penalty. A pause survives a reload when local storage works.
- [WigglyPaint’s community](https://itch.io/t/3351870/wigglypaint) repurposes the drawing tool in other projects. [draw.io’s editable PNGs](https://www.drawio.com/blog/xml-in-png) and [Excalidraw’s scene export discussion](https://github.com/excalidraw/excalidraw/discussions/3778) offered a better invitation than another account or invite code. A PNG can be both a picture and a way back to the drawing.
- [Platen](https://github.com/winchxyz/platen) connects a physical-looking machine with web typing. [Animated greeting cards](https://cardpetal.com/en/) are a useful reminder that the recipient's experience matters. Local input events and a short replay let the drawing perform a personal message.
- [Drawception](https://drawception.com/) gives the next player something to do with a drawing. [Open Letter](https://open-letter-box.vercel.app/) treats receiving a note as an event. We tried adding another row of controls to the composer. On a 320 px screen the writing field and exports competed with the invitation. The final inbox offers a fresh drawing or a pose together. The old note does not travel into the reply.
- See the [film notes](../film/README.md) for camera, sound, trailer and typography references.

## From experiments to decisions

1. A browser test put 447 bytes of employee data in a PNG without changing a single decoded pixel of the sample. Chrome and WebKit restored a custom drawing with the same facial marks. The shipped reader uses [png-tools](https://github.com/mattdesl/png-tools), [PNG text chunks](https://www.w3.org/TR/png-3/) and a preview before adoption. A screen capture or image optimizer can lose this metadata.
2. A 4.2 second prototype in a separate browser window reached its drawing reveal after the originating tab closed. [Document Picture-in-Picture](https://developer.chrome.com/docs/web-platform/document-picture-in-picture) is optional and tied to its opener. We made the standalone window primary. It computes time from deadlines because [hidden tabs throttle callbacks](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API). [Storage on file URLs](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) varies by browser.
3. A loopback event stream worked but required a running service. A tiny sidecar image and a local stylesheet both updated in offline Chrome and WebKit. We kept the readable stylesheet. It supports the last result after a fast command ends. Results come from the [Node child process](https://nodejs.org/api/child_process.html). A tool's explicit signal is labeled separately. See [terminal integration](TERMINAL.md).
4. A two-person camera test got both drawings into a single frame. The high five looked wrong when one partner was tall. We added explicit grip positions, then checked 50 pairs over 90 poses each in both engines. We also tested forcing software rasterization for dense outlines. In one stress sample, 12,000 points in a single pixel took about 1,026 ms on first paint versus 35 ms on the default canvas path. We kept the faster path. Edge antialiasing can vary by renderer.

5. A fresh recipient first found the way to invite a paper plane's sender by dropping the PNG in the booth. We made this a direct action, added a choice of poses and a caption, and moved the heart sticker off the first line of a long note. The return journey is exercised in [social.spec.mjs](../tests/social.spec.mjs). The reviewer also missed the focus window's album. A second entrance in My crew now opens the same drawings without starting another timer. The stored ink and edition number regenerate the image locally.

Research links describe other projects. Product claims and measurements refer only to local exercises of this repository.
