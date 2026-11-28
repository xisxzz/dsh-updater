<div align="center">
  <img src="assets/deepseek-maid.png" width="120" alt="DSH Updater mascot">
  <h1>DSH Updater</h1>
  <p>A startup update checker for the DeepSeek Harness Web UI.</p>
  <p>
    <img alt="DSH Web" src="https://img.shields.io/badge/DSH-Web%20Plugin-4d6bfe">
    <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-22c55e">
  </p>
  <p><a href="README.md">中文</a> · <a href="#install">Install</a> · <a href="#how-it-works">How it works</a> · <a href="#troubleshooting">Troubleshooting</a></p>
</div>

---

**DSH Updater** checks npm for a newer `@deepseek-ai/dsh` when the DSH Web UI opens. It shows the current and latest versions, and lets you update now, pause checks with a custom duration, or ignore the notice until the next launch. The paused state is a draggable DeepSeek maid avatar button that remembers where you put it

> Community plugin, not an official DeepSeek product. “Update now” runs a global `npm install`; make sure that matches how DSH was installed

> Note: The plugin is entirely made by DeepSeek

## Features

- Check on every DSH launch, or once per launch day
- Show current → latest versions
- Update now via `npm install -g @deepseek-ai/dsh@latest`
- Ignore until the next launch with the `×` button
- Pause for a custom number of days/hours:
  - days `0–365`, hours `0–24`
  - minimum `0 days 1 hour`, maximum `365 days 24 hours`
- Draggable paused-state avatar with saved position
- Paused popover with:
  - **Check now**
  - **Check on next launch**
  - **Custom pause duration**
- Detect a newer version on disk while DSH itself is still running, and ask for a restart
- Show install errors, the tail of the npm log, and a manual command

## Install

### From GitHub (recommended)

```powershell
dsh plugin --profile web add github:xisxzz/dsh-updater
```

Refresh the DSH Web page after installation

### From a local checkout

```powershell
dsh plugin --profile web add link:E:\DeepSeek\dsh-updater
```

The bundle patch inserts the Host entry; `dsh.client` loads the Web client entry

## Pause behavior

- **Every launch**: one startup check per DSH launch. An unhandled update remains eligible for another prompt
- **Once per day**: records the local calendar day, so later launches/refreshes that day skip the check. Midnight triggers a new check
- **Paused**: no npm registry queries during the pause, including restarts and refreshes
- **When the pause expires while DSH is running**: the pause ends, but no popup is shown and no check runs. The next DSH launch checks again
- **Ignored**: no check/popup for the current DSH launch; the next launch resumes

Settings live in `dsh-updater.settings.v1`; button position lives in `dsh-updater.paused-button-position.v1` in browser `localStorage`

## How it works

The Host half reads the running CLI’s `package.json`, queries `registry.npmjs.org`, and executes the global npm update. The Client half renders the card, pause popover, and draggable avatar

| Endpoint | Purpose |
| --- | --- |
| `GET /dsh-updater/info` | Launch ID, running/on-disk versions, restart requirement, process token |
| `GET /dsh-updater/status` | npm `latest`, comparison; `?force=1` bypasses the cache |
| `POST /dsh-updater/update` | Run the global npm update |
| `GET /dsh-updater/reset` | Clear the current browser’s pause/check markers |
| `GET /dsh-updater/maid.png` | Avatar asset |

Security:

- The update POST requires a same-origin request, a loopback hostname, and an in-process random token.
- Non-loopback access (LAN IP or public reverse proxy) is rejected for the update action; use the manual command.
- The update command runs in the DSH Host process, not through a model tool.
- No session-log writes and no telemetry

## Troubleshooting

### No update card

Open this URL in the **same browser**:

```text
http://127.0.0.1:3080/dsh-updater/reset
```

It clears pause/ignore/check markers and returns to DSH

### Update failed

- Check access to the npm registry
- On Windows, if files are locked, exit DSH and run:

```powershell
npm install -g @deepseek-ai/dsh@latest
```

### Button or popover missing

Force-refresh with `Ctrl+F5`; if it still fails, use the reset URL above

## Development

```text
dsh-updater/
├─ index.js          # Host: version check, npm update, same-origin routes
├─ client.js         # Client: card, pause popover, draggable avatar
├─ cordis.patch.yml  # DSH bundle patch
├─ locale/           # English/Chinese metadata
├─ assets/           # Avatar
├─ icon.svg
└─ README.md
```

```powershell
node --check index.js
node --check client.js
```

## License

MIT — see [LICENSE](LICENSE).

The avatar `assets/deepseek-maid.png` comes from [DeepSeek-Balance-Whale-Widget](https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget) (MIT, Copyright (c) 2026 MeteorNOX). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
