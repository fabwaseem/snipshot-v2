# Snipshot

Modern screenshot and annotation tool built with **Tauri 2 + React**. Successor to the Wails-based Snipshot.

## Features

- **Fullscreen / region / window** capture (Windows via `xcap`)
- **Annotation editor** — rectangle, ellipse, arrow, line, text, spotlight
- **Framing** — padding, corner radius, shadow, background, aspect ratios
- **Export** — copy to clipboard, quick save, Save As (PNG/JPEG)
- **System tray** + global hotkeys
- Glass UI with settings for hotkeys, save folder, and export format

## Develop

```bash
pnpm install
pnpm tauri dev
```

## Build

```bash
pnpm tauri build
```

## Stack

- Tauri 2, React 19, Tailwind CSS 4, Zustand, Konva
- Rust: `xcap`, `arboard`, `image`
