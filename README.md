# Snipshot

<p align="center">
  <img src="assets/brand/logo.svg" width="96" height="96" alt="Snipshot" />
</p>

<p align="center">
  <strong>Capture · Frame · Annotate · Export</strong><br/>
  A fast desktop screenshot studio for Windows — built with Tauri 2 + React.
</p>

---

> **Source is private.** Public installers live at
> [`github.com/fabwaseem/snipshot-releases`](https://github.com/fabwaseem/snipshot-releases/releases).

## Features

- **Capture** — fullscreen, region, or window (multi-monitor)
- **Mockups** — styles, shadows, shape scenes, padding, backgrounds
- **Annotate** — rectangle, ellipse, arrow, line, text, spotlight
- **Export** — PNG / JPEG / WebP, 1×–3× scale, quick-save to folder
- **Surprise Me** — palette-driven looks from the shot
- **Tray + hotkeys** — capture while Snipshot sits in the tray

## Develop

```bash
pnpm install
pnpm tauri dev
```

### Scripts

| Command | Description |
|---------|-------------|
| `pnpm tauri dev` | Dev app with hot reload |
| `pnpm build` | Frontend production build |
| `pnpm tauri build` | Native installer (Windows) |
| `pnpm icons` | Regenerate icons from `assets/brand/logo.svg` |
| `pnpm release -- --bump patch` | One-shot: bump, build, tag, publish to releases repo |

## Brand / icons

Source logo: [`assets/brand/logo.svg`](assets/brand/logo.svg)

```bash
pnpm icons
```

Writes Tauri platform icons under `src-tauri/icons/` plus `public/logo.svg` and `public/favicon.png`.

## Releases

Private source → signed public binaries + auto-update on [`snipshot-releases`](https://github.com/fabwaseem/snipshot-releases).  
Full guide: [`docs/RELEASING.md`](docs/RELEASING.md).

```bash
# one-shot: bump, signed build, latest.json, publish
pnpm release -- --bump patch --notes "What changed"
```

Updater endpoint:

`https://github.com/fabwaseem/snipshot-releases/releases/latest/download/latest.json`

## Stack

- **Frontend** — React 19, Tailwind CSS 4, Zustand, Phosphor
- **Desktop** — Tauri 2
- **Capture** — Rust `xcap`, `arboard`, `image`

## License

Proprietary. All rights reserved.
