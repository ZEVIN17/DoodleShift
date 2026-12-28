# Your drawing got a job in the terminal

[简体中文](TERMINAL.zh-CN.md)

Run a test from the terminal. Watch your drawing react to the **actual exit code**. Close the studio, close the browser, then reopen the desk after lunch. It still has the last result.

## Bring your own coworker

1. Draw or choose a character in DoodleShift. Choose **Embed → Terminal kit**. Extract the ZIP into a trusted, writable folder on your computer.
2. Keep `Desk.html`, `shift.mjs` and `status.css` together. Open **Desk.html** directly in a desktop browser. Leave that window where you can see it. You can close the studio.
3. In a terminal inside the extracted folder, check `node --version`. Use Node.js 22.12 or newer. No npm install is needed for the kit.
4. Try a command that deliberately exits with code 1. Then give your coworker another chance with code 0.

```sh
node ./shift.mjs -- node -e "setTimeout(() => process.exit(1), 2400)"
node ./shift.mjs -- node -e "setTimeout(() => process.exit(0), 2400)"
```

For a real test, **stay in your own project**. Type `node` and a space, drag the extracted `shift.mjs` file into a terminal that supports dropping paths, then append ` -- npm test`. You can also type the path yourself. Quote paths with spaces.

```sh
node "/path/to/my desk/shift.mjs" -- npm test
```

On Windows, an example PowerShell invocation is

```powershell
node "C:\My Desk\shift.mjs" -- node --test
```

The arguments after `--` select one executable. Run only commands you trust. The command inherits your working directory, environment and terminal streams. The wrapper preserves its exit code. It doesn't evaluate a command string. Shell aliases, pipes and built-ins follow your shell's own rules. For a pipeline, wrap a script you already use. On Windows, the wrapper looks for the npm or npx CLI shipped next to Node. Other `.cmd` or `.bat` launchers may require invoking their underlying executable directly. The Windows path is unverified on hardware.

## What the little desk knows

| What happened | What the desk receives |
| --- | --- |
| A wrapped command starts | `running`, with no estimated percentage |
| The command exits with code 0 | `pass` |
| It exits with a nonzero code | `fail` |
| A child is terminated by a signal, or the wrapper handles an interrupt | `stopped` after the child exits |
| The sheet is missing or a command loses its heartbeat | `offline`, with the outcome unknown |

An exit code of 0 means the process reported success. The wrapper cannot tell how many tests ran, whether a build warned or whether an agent's answer was correct. A command that finishes between two reads may go straight to its outcome. A hidden tab polls less often. A suspended browser may catch up only when reopened.

**One desk follows one job at a time.** The latest command or signal to take the desk owns it. A slower, older process can finish normally without overwriting the newer result. Use separate extracted folders for concurrent dashboards.

## Send an explicit signal

A tool can report its own phase without wrapping a command. In the kit folder try

```sh
node ./shift.mjs signal running
node ./shift.mjs signal waiting
node ./shift.mjs signal ready
```

Also accepted are `pass`, `fail` and `stopped`. A signal is a statement from the sender. It persists until replaced. Use `signal ready` to clear a stale signal. Send explicit signals and wrapped commands to separate kits if they run independently.

### Optional coding agent hooks

A client that supports command hooks can invoke these same fixed commands. The following is a **configuration fragment**, with an example absolute path for a POSIX shell. Replace that path with the location of a kit you trust. Merge only the events you want into your client's existing hook configuration. Check the [Codex hook guide](https://developers.openai.com/codex/hooks/) or [Claude Code hook reference](https://code.claude.com/docs/en/hooks) for the current event and review workflow.

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "hooks": [{ "type": "command", "command": "node '/path/to/my desk/shift.mjs' signal running" }] }
    ],
    "PermissionRequest": [
      { "hooks": [{ "type": "command", "command": "node '/path/to/my desk/shift.mjs' signal waiting" }] }
    ],
    "Stop": [
      { "hooks": [{ "type": "command", "command": "node '/path/to/my desk/shift.mjs' signal ready" }] }
    ]
  }
}
```

A permission request marks the desk as waiting until the next signal. The helper leaves permission decisions to the client. A turn ending only means the agent stopped responding, so the example sends `ready`. For an actual test result, wrap the test runner. The signal command ignores hook input and is silent on success. Keep prompts, tool inputs and secrets out of hook command strings. We tested the signal commands locally. We did not install hooks into a live account.

## Privacy, limits and troubleshooting

- The browser opens a local stylesheet. The wrapper publishes a state, a random ticket for deduplication, its source and a temporary timestamp while a command runs. It writes no command strings, paths, output, prompts or test names into the sheet. Other processes with file access can see or alter it. Treat the desk as a display. Keep the folder out of shared or synced storage if activity is private.
- The kit starts no server, installs no service and changes no shell or agent settings. The page has no command channel. A program you run still has its usual permissions and network behavior. Share a fresh kit from the studio if you want to give away your character.
- The wrapper updates its heartbeat every five seconds. After about twenty seconds without a pulse the page reports a lost connection. An OS sleep, force quit or clock change can interrupt updates. On POSIX, an interrupt goes to the direct child. A signaled child yields 128 plus the signal number. Commands that manage their own subprocess trees handle those separately.
- Open the extracted HTML directly with a `file:` URL. A ZIP preview, hosted page or browser that restricts local stylesheets can leave the desk offline. Try desktop Chrome or extract a fresh copy in a writable local folder. Keep the supplied sheet intact. A missing or invalid sheet causes a terminal warning and the supplied command still runs. Missing executables yield 127, other launch failures yield 126. Invalid helper syntax yields 2.
- To stop, close the desk and finish the command. To remove the kit, delete its folder after all its commands have ended. Remove any optional hooks you configured before removing the helper.

The implementation uses [Node's child process API](https://nodejs.org/api/child_process.html#child_processspawncommand-args-options), [file replacement](https://nodejs.org/api/fs.html#fsrenamesyncoldpath-newpath) and [CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties) read through [getComputedStyle](https://developer.mozilla.org/en-US/docs/Web/API/Window/getComputedStyle). Browsers may handle [local file origins](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#file_origins) differently.
