# GitHub Deploy Manager

A **mobile-first**, pure client-side web dashboard for managing GitHub Deployments, Environments, and Actions workflows.

Optimized for **iOS Chrome / Safari** (and any modern browser). Runs entirely in the browser using the GitHub REST API — no backend required. Host it on GitHub Pages from this very repository.

## Features

- **Secure local authentication** with Personal Access Token (PAT) stored only in your browser’s `localStorage`
- Browse your repositories (public + private if token allows)
- View **Deployments** history with real-time status (success / failure / pending / in_progress)
- Inspect **Environments** and their protection rules
- List **Actions workflows** and trigger `workflow_dispatch` events
- Create new deployments (choose environment, ref/branch/tag/SHA, description, payload)
- Responsive, touch-friendly UI with large targets, dark mode, and safe-area support for notched iPhones
- Works offline for previously loaded data (token + last repos cached)

## Live Demo / Your Instance

Once GitHub Pages is enabled (see below):

**https://4geekdna.github.io/gh-deploy-manager/**

## Quick Start (Deploy to your own GitHub Pages)

1. Fork this repo **or** use the existing `4geekdna/gh-deploy-manager`.
2. Go to **Settings → Pages**.
3. Under “Build and deployment”:
   - Source: **Deploy from a branch**
   - Branch: `main` / `/ (root)`
4. Save. After ~1 minute the site will be live at `https://<your-username>.github.io/gh-deploy-manager/`.

## How to Use

### 1. Create a Fine-Grained Personal Access Token (recommended)

1. Go to [GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens](https://github.com/settings/personal-access-tokens/new)
2. Give it a name (e.g. `Deploy Manager – iOS`)
3. Expiration: 30–90 days (or custom)
4. Repository access: **All repositories** (or only the ones you want to manage)
5. Permissions (minimum required):
   - **Repository permissions**
     - Contents: **Read-only**
     - Deployments: **Read and write**
     - Environments: **Read and write**
     - Actions: **Read and write**
     - Metadata: **Read-only** (always required)
6. Generate token → **copy it immediately** (you won’t see it again).

> Classic tokens also work (scopes: `repo`, `workflow`) but fine-grained are safer.

### 2. Open the app on your iPhone

- Open **Chrome** (or Safari) on iOS.
- Navigate to your Pages URL.
- Paste the token and tap **Connect**.
- The token is stored only in this browser’s localStorage. It never leaves your device.

### 3. Manage deployments

- Select a repository from the list.
- Switch between tabs: **Deployments**, **Environments**, **Workflows**.
- Use the **+ New Deployment** button to create one.
- Trigger workflow dispatches directly from the Workflows tab.

### Security Notes

- The PAT is stored in `localStorage`. Clear it with the **Logout** button or by clearing site data.
- On a shared device, always log out when finished.
- Prefer fine-grained tokens limited to specific repositories.
- Never commit a token into this (or any) repository.

## Technical Details

- Pure HTML + CSS + Vanilla JS (no frameworks, no build step)
- Uses GitHub REST API v3 (`https://api.github.com`)
- Responsive design with CSS custom properties, flexbox/grid, and `env(safe-area-inset-*)`
- Touch targets ≥ 44 × 44 px
- Dark mode follows system preference + manual toggle
- Rate-limit aware (shows remaining requests)

## File Structure

```
gh-deploy-manager/
├── index.html          # Main SPA shell
├── styles.css          # Mobile-first styles + dark mode
├── app.js              # UI logic, routing, state
├── api.js              # GitHub API wrapper
├── README.md           # This file
└── LICENSE             # MIT
```

## Limitations (by design)

- Client-side only → subject to GitHub API rate limits (5 000 req/h with PAT)
- Cannot manage organization secrets or advanced protection rules that require higher privileges
- Workflow run logs are linked to GitHub (not embedded) for security/size reasons
- No real-time WebSocket updates (refresh button available)

## Contributing / Extending

Feel free to open issues or PRs. Ideas for future enhancements:

- Multi-repo dashboard view of recent deployments
- Deployment status polling with auto-refresh
- Support for GitHub Apps / OAuth instead of PAT
- PWA manifest + service worker for “Add to Home Screen” on iOS

---

Built for practical iOS use. Enjoy managing your deployments from anywhere.
