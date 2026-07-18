# Releasing Snipshot

Snipshot keeps **source private** (`fabwaseem/snipshot-v2`) and publishes
installers to a **public releases repo** (`fabwaseem/snipshot-releases`).

```
snipshot-v2  (private)     →  pnpm release  (local one-shot)
        │                     or GitHub Actions on tag
        └── uploads to →  snipshot-releases  (public)
```

## Recommended: one-shot local release

Same flow as [civitai-browser](https://github.com/fabwaseem/civitai-browser) —
bump, build, tag, upload in a single command.

### Auth

Use the same secret name as Actions. Either:

1. **`.env`** (gitignored) at the repo root:

```env
RELEASES_GITHUB_TOKEN=ghp_…   # Contents: write on snipshot-releases
```

2. Or export `RELEASES_GITHUB_TOKEN` / `GH_TOKEN` in the shell  
3. Or rely on `gh auth login`

Copy from `.env.example` if needed.

### Cut a release

```bash
# patch bump + build + push private repo + publish public release
pnpm release -- --bump patch --notes "What changed"

pnpm release -- --bump minor --notes "Bigger update"
pnpm release -- --version 1.1.0 --notes "Exact version"
```

Flags:

| Flag | Meaning |
|------|---------|
| `--bump patch\|minor\|major` | Semver bump in package / tauri / Cargo |
| `--version X.Y.Z` | Set exact version |
| `--notes "…"` | Release notes |
| `--skip-build` | Reuse existing `tauri build` output |
| `--skip-git` | Don’t commit / tag / push private repo |
| `--draft` | Create draft release (review before publish) |
| `--force-tag` | Recreate an existing local/remote tag |
| `--dry-run` | Print steps only |

### What the script does

1. Bumps `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`
2. Runs `pnpm tauri build`
3. Commits + tags `vX.Y.Z` on **snipshot-v2** and pushes
4. Creates the GitHub Release on **snipshot-releases** and uploads NSIS/MSI
5. Verifies the installer download URL returns HTTP 200

## Alternative: GitHub Actions

Secret on **private** repo `snipshot-v2`:

| Secret | Value |
|--------|-------|
| `RELEASES_GITHUB_TOKEN` | PAT with Contents: write on `snipshot-releases` |

Then:

```bash
git tag v1.0.1 && git push origin v1.0.1
```

Or **Actions → Release → Run workflow**. CI opens a **draft** release on the public repo.

## Icons

```bash
pnpm icons
```

## Checklist

- [ ] `RELEASES_GITHUB_TOKEN` in `.env` (local) and/or Actions secrets
- [ ] Public `snipshot-releases` has a `main` branch
- [ ] `pnpm release -- --bump patch --notes "…"`
- [ ] Smoke-test the installer
