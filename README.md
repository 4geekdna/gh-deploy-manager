# GitHub Deploy Manager

A **mobile-first**, pure client-side web dashboard for managing GitHub Deployments, Environments, and Actions workflows.

Optimized for **iOS Chrome / Safari** (and any modern browser). Runs entirely in the browser using the GitHub REST API — no backend required. Hosted on GitHub Pages with full automation via GitHub Actions.

**Live URL (after one-time setup below):**  
**https://4geekdna.github.io/gh-deploy-manager/**

---

## Features

- Secure local authentication with Personal Access Token (PAT) stored only in browser `localStorage`
- Browse repositories (public + private)
- View **Deployments** history with live status badges
- Inspect **Environments**
- List **Actions workflows** and trigger `workflow_dispatch`
- Create new deployments (ref, environment, description, payload)
- Touch-optimized for iPhone, dark mode, safe-area support
- Offline-capable after first load

---

## Detailed Step-by-Step Deployment (Maximum Automation)

The repository already contains a ready-to-use GitHub Actions workflow (`.github/workflows/deploy-pages.yml`).  
Once you complete the **one-time** Pages configuration below, **every future push to `main` automatically deploys** the site. You can also trigger deployments manually from the Actions tab.

### Step 1 — One-time: Enable GitHub Pages with Actions (required)

1. Open the repository: [https://github.com/4geekdna/gh-deploy-manager](https://github.com/4geekdna/gh-deploy-manager)
2. Click **Settings** (top menu of the repository).
3. In the left sidebar, under **Code and automation**, click **Pages**.
4. Under **Build and deployment** → **Source**, change the dropdown from “Deploy from a branch” to **GitHub Actions**.
5. Click **Save** (if shown).

That is the **only manual step**. Everything else is automated.

### Step 2 — Trigger the first deployment (optional but recommended)

The workflow runs automatically on every push to `main`. Because we just added the workflow file, you can force it now:

**Option A (easiest – from phone or desktop):**
1. Go to the **Actions** tab of the repository.
2. In the left sidebar click **Deploy to GitHub Pages**.
3. Click the **Run workflow** dropdown → **Run workflow** (branch: main).
4. Wait 30–60 seconds. The workflow will show a green checkmark when finished.

**Option B (from any git client):** just push any small change (or an empty commit).

### Step 3 — Verify the live site

After the workflow succeeds, open:

**https://4geekdna.github.io/gh-deploy-manager/**

You should see the login screen. Bookmark it or “Add to Home Screen” on iOS.

### Step 4 — Create a Personal Access Token (for using the app)

1. Go to [https://github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new) (Fine-grained tokens).
2. Name: e.g. `Deploy Manager iOS`
3. Expiration: 30–90 days (or custom).
4. Repository access: **All repositories** (or select specific ones).
5. Permissions needed:
   - Contents → **Read-only**
   - Deployments → **Read and write**
   - Environments → **Read and write**
   - Actions → **Read and write**
   - Metadata → **Read-only** (required)
6. Generate → **copy the token immediately**.

### Step 5 — Use on iOS Chrome / Safari

1. Open Chrome (or Safari) on your iPhone.
2. Go to `https://4geekdna.github.io/gh-deploy-manager/`.
3. Paste the token → tap **Connect**.
4. You are ready. The token never leaves your device.

---

## Future Updates Are Fully Automatic

- Edit any file in the repo (via GitHub web, Codespaces, local git, or this chat).
- Push / commit to `main`.
- The **Deploy to GitHub Pages** workflow runs automatically.
- Within ~1 minute the live site is updated.

You can also trigger a deployment at any time from the **Actions** tab → **Run workflow**.

---

## How the Automation Works

The workflow (`.github/workflows/deploy-pages.yml`) does the following on every push to `main` or manual trigger:

1. Checks out the repository.
2. Configures Pages.
3. Uploads the entire static site (root) as an artifact.
4. Deploys it to the `github-pages` environment using the official `actions/deploy-pages`.

Permissions are scoped to the minimum required (`pages: write`, `id-token: write`).

---

## Security Notes

- The PAT you enter in the app is stored only in **your browser’s localStorage**.
- Always log out on shared devices.
- Prefer fine-grained tokens limited to the repositories you actually manage.
- Never commit a token into any repository.

---

## File Structure

```
gh-deploy-manager/
├── .github/
│   └── workflows/
│       └── deploy-pages.yml   ← Automated Pages deployment
├── index.html
├── styles.css
├── app.js
├── api.js
├── .nojekyll
├── LICENSE
└── README.md
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Site shows 404 | Make sure Source is set to **GitHub Actions** (not “Deploy from a branch”) and the workflow has run successfully. |
| Workflow fails | Check the Actions tab for the error. Most common: Pages not yet switched to Actions source. |
| Token rejected | Confirm the fine-grained token has Deployments + Actions + Environments write permissions. |
| Rate limited | The app shows remaining requests. Wait or use a token with higher limits. |

---

Built for practical iOS use. Once the single Pages setting is changed, the entire system is hands-off.
