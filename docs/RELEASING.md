# Releasing Snipshot

Snipshot keeps **source private** (`fabwaseem/snipshot`) and publishes
installers to a **public releases repo** (`fabwaseem/snipshot-releases`).

```
snipshot  (private)     →  CI builds Tauri bundles
        │
        └── uploads to →  snipshot-releases  (public)  GitHub Releases
```

## One-time setup

### 1. Public releases repository

Already created: [fabwaseem/snipshot-releases](https://github.com/fabwaseem/snipshot-releases)

Seed `main` with the README from `assets/brand/RELEASES_REPO_README.md` if the repo is empty (required so `releaseCommitish: main` exists).

### 2. Personal access token

Create a fine-grained PAT (or classic) with:

- Resource: repository `fabwaseem/snipshot-releases`
- Permission: **Contents → Read and write**

In the **private** repo (`snipshot`) → Settings → Secrets → Actions:

| Secret                  | Value   |
| ----------------------- | ------- |
| `RELEASES_GITHUB_TOKEN` | the PAT |

> Use the secret name `RELEASES_GITHUB_TOKEN`. The workflow maps it to `GITHUB_TOKEN` for `tauri-action` (required by the action).

### 3. Icons (optional before release)

```bash
pnpm icons
```

Regenerates `src-tauri/icons/*`, `public/logo.svg`, and `public/favicon.png` from `assets/brand/logo.svg`.

## Cut a release

1. Bump versions in sync:
   - `package.json` → `"version"`
   - `src-tauri/tauri.conf.json` → `"version"`
   - `src-tauri/Cargo.toml` → `version` (optional but recommended)

2. Commit and tag:

```bash
git add -A
git commit -m "chore: release v1.0.0"
git tag v1.0.0
git push origin main --tags
```

3. CI runs `.github/workflows/release.yml`, builds Windows installers, and opens a **draft** release on `fabwaseem/snipshot-releases`.

4. Review the draft on GitHub → publish when ready.

Or trigger **Actions → Release → Run workflow** manually.

## Local production build

```bash
pnpm install
pnpm icons          # if logo changed
pnpm tauri build
```

Artifacts land in `src-tauri/target/release/bundle/` (NSIS / MSI on Windows).

## Checklist

- [ ] Public `snipshot-releases` repo has a `main` branch with README
- [ ] `RELEASES_GITHUB_TOKEN` secret set on private repo
- [ ] Version bumped in `package.json` + `tauri.conf.json`
- [ ] Tag pushed (`vX.Y.Z`)
- [ ] Draft release reviewed and published
