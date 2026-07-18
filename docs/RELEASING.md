# Releasing Snipshot

Snipshot keeps **source private** (`fabwaseem/snipshot-v2`) and publishes
signed installers + updater manifests to **public** `fabwaseem/snipshot-releases`.

```
snipshot-v2  (private)     →  pnpm release  (signed build + latest.json)
        │
        └── uploads to →  snipshot-releases  (public)
                              └── latest.json  ← app auto-update endpoint
```

## Auto-update (same as Civitai Browser)

| Piece | Value |
|-------|--------|
| Endpoint | `https://github.com/fabwaseem/snipshot-releases/releases/latest/download/latest.json` |
| Signing key | `%USERPROFILE%\.tauri\snipshot.key` |
| Public key | `tauri.conf.json` → `plugins.updater.pubkey` |
| Launch UX | Banner ~1.5s after start |
| Manual UX | Settings → Updates → Check |

### One-time signing setup

Already done on this machine. If you need a new key:

```bash
pnpm tauri signer generate -w %USERPROFILE%\.tauri\snipshot.key
```

Paste the printed **public** key into `src-tauri/tauri.conf.json` → `plugins.updater.pubkey`.  
**Never commit or lose the private key** — without it you cannot ship updates for existing installs.

## Recommended: one-shot local release

### Auth

`.env` (gitignored):

```env
RELEASES_GITHUB_TOKEN=ghp_…   # Contents: write on snipshot-releases
```

### Cut a release

```bash
pnpm release -- --bump patch --notes "What changed"
```

This will:

1. Bump versions in `package.json` / `tauri.conf.json` / `Cargo.toml`
2. Build a **signed** NSIS installer + `.nsis.zip` updater package
3. Write `latest.json` (signature + download URL)
4. Commit + tag on **snipshot-v2**, push
5. Create the GitHub Release on **snipshot-releases** and upload:
   - setup `.exe` (+ `.sig`)
   - updater `.nsis.zip` (+ `.sig`)
   - `latest.json`
6. Verify installer + `latest.json` URLs return HTTP 200

| Flag | Meaning |
|------|---------|
| `--bump patch\|minor\|major` | Semver bump |
| `--version X.Y.Z` | Exact version |
| `--notes "…"` | Release notes (also shown in update UI) |
| `--skip-build` | Reuse existing build |
| `--skip-git` | Don’t commit / tag / push |
| `--draft` | Draft release |
| `--force-tag` | Recreate tag |
| `--dry-run` | Print steps only |

### Verify update flow

1. Install an older release
2. `pnpm release -- --bump patch --notes "Test update"`
3. Launch the older app — banner offers **Update now**
4. Or Settings → Updates → **Check**
5. App downloads, installs, relaunches

## Alternative: GitHub Actions

Add secrets on private `snipshot-v2`:

| Secret | Value |
|--------|-------|
| `RELEASES_GITHUB_TOKEN` | PAT → snipshot-releases |
| `TAURI_SIGNING_PRIVATE_KEY` | private key contents or path (for CI builds) |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | password or empty |

Tag push still works for drafts; prefer local `pnpm release` until CI signing is configured.

## Icons

```bash
pnpm icons
```
