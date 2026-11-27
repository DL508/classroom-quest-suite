# Publish on GitHub — Step by Step (no prior GitHub experience)

This guide takes you from a zip file on your computer to a public GitHub repository with:
- the full source code,
- a polished **About** section (description, topics, website),
- a **live demo** on GitHub Pages, and
- a tagged **v1.0.0 release** (and how to publish later versions).

No command line is required — the main path uses GitHub's website uploader. A faster Git path is included at the end for people who want it. Budget **30–45 minutes**.

> **One important find-and-replace.** Throughout the files, the placeholder **`YOUR-USERNAME`** stands in for your GitHub username. Step 6 fixes these automatically after upload — or you can do it before uploading with a text editor's "Find in Files."

---

## Part 1 — Create a GitHub account and the repository

1. Go to **github.com** and sign up (free). Verify your email.
2. Click the **+** at the top-right → **New repository**.
3. Fill in:
   - **Repository name:** `classroom-quest-suite`
   - **Description:** paste this:
     > Gamified Google Classroom add-ons for grades 6–8 — XP, badges, quests, and streaks that work inside the normal Google Classroom workflow. MIT-licensed, self-hosted.
   - **Public** (so others can use it).
   - **Do not** tick "Add a README", ".gitignore", or "license" — this project already includes them.
4. Click **Create repository**. You'll land on an empty repo page with upload instructions. Keep this tab open.

---

## Part 2 — Upload the project files (website, no tools)

1. Unzip the delivered **`classroom-quest-suite-repo.zip`** on your computer. You'll get a `classroom-quest-suite` folder containing `README.md`, `src/`, `docs/`, `demo/`, and so on.
2. On your empty repo page, click **"uploading an existing file"** (the link in the quick-setup box). If you don't see it, go to **Add file → Upload files**.
3. Open the unzipped `classroom-quest-suite` folder, **select everything inside it** (not the folder itself — its contents), and **drag it all** onto the upload page. Subfolders upload too.
   - If your browser won't drag folders, drag the files you can, then use **Add file → Upload files** again for each subfolder. (The Git path in Part 7 avoids this entirely.)
   - GitHub's web uploader **silently skips folders whose names start with a dot** (like `.github/`). That's fine — the live demo does **not** need it. The `.github/` folder only adds an optional automated test badge; if you want it, add it later with **Add file → Upload files** and drag in just that folder, or use the Git path in Part 7 (which uploads everything).
4. At the bottom, in **Commit changes**, type `Initial commit` and click **Commit changes**.
5. Refresh — your files and the README (with its banner and screenshots) now show on the repo home page.

---

## Part 3 — Fill in the "About" section (the sidebar)

The **About** box is the short summary that appears at the top-right of your repo and in search results.

1. On the repo home page, click the **⚙️ gear** next to **About** (top-right).
2. **Description:** paste the same one-liner from Part 1.3.
3. **Website:** paste your demo URL (you'll have it after Part 4):
   `https://YOUR-USERNAME.github.io/classroom-quest-suite/`
4. **Topics** (type each, press Enter): paste these one by one:
   ```
   google-classroom   classroom-addon   education   edtech
   gamification   k12   middle-school   udl   accessibility
   nodejs   google-cloud   open-source
   ```
5. Tick **Use your repository description** and, optionally, **Releases** and **Packages**.
6. Click **Save changes**.

---

## Part 4 — Turn on the live demo (GitHub Pages)

The interactive demo lives in the **`docs/`** folder. Publishing it is three clicks — no workflow, no Actions.

1. In your repo, go to **Settings → Pages** (left sidebar).
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Two dropdowns appear below. Set **Branch: `main`** and **Folder: `/docs`**, then click **Save**.
4. Wait about 1 minute, then reload the Pages screen — a banner appears: *"Your site is live at …"*. Your demo is at:
   **`https://YOUR-USERNAME.github.io/classroom-quest-suite/`**
   (the full path including `/classroom-quest-suite/` — the bare `YOUR-USERNAME.github.io` will 404).
5. Open it and click a few **Student demo** / **Teacher console** buttons to confirm. Paste that URL into **About → Website** (Part 3.3).

> **Why /docs and not "GitHub Actions"?** Both work, but "Deploy from a branch → /docs" needs nothing hidden and no workflow run — the simplest, most reliable path for a static demo. The "Get started with GitHub Actions" cards and the "GitHub Pages Jekyll / Static HTML" suggestions are generic starters; you do **not** need any of them.

## Part 5 — Publish version 1.0.0 (a release with a tag)

"Different versions" on GitHub are **Releases**, each marked by a **tag** like `v1.0.0`.

1. On the repo home page, click **Releases** (right sidebar) → **Create a new release** (or **Draft a new release**).
2. Click **Choose a tag**, type **`v1.0.0`**, and choose **Create new tag: v1.0.0 on publish**.
3. **Release title:** `v1.0.0 — First public release`.
4. **Describe this release:** paste the top section of [`CHANGELOG.md`](../CHANGELOG.md) (what's included).
5. **(Optional) Attach the ready-to-deploy zip:** drag the delivered `classroom-quest-suite.zip` (the app, ready for Cloud Shell) into the **"Attach binaries"** area, so admins can download just the app without cloning.
6. Click **Publish release**. It appears on your **Releases** page, and the version badge in the README resolves.

### Publishing a later version (e.g. v1.1.0)
When you change the app:
1. Update the code (Part 6 or Part 7), and add a new section to `CHANGELOG.md`.
2. Bump the `"version"` in `package.json` (e.g. `1.1.0`).
3. Repeat Part 5 with the tag **`v1.1.0`**.
Use the numbers meaningfully: **patch** (1.0.**1**) for fixes, **minor** (1.**1**.0) for new features, **major** (**2**.0.0) for breaking changes.

---

## Part 6 — Replace `YOUR-USERNAME` (one quick pass)

Several files link to your repo and demo using the placeholder `YOUR-USERNAME`. Fix them all at once on the website:

1. Press **`.`** (period) on your repo page — this opens a full web editor (github.dev) in the browser.
2. Click the **Search** icon (magnifying glass) in the left bar.
3. Search for `YOUR-USERNAME`, click the **"Replace"** expander, type your real username, and click **Replace All**.
4. Open the **Source Control** icon (branch), type a message like `Set repository URLs`, and click **Commit & Push** (or **✓**).

Files affected include `README.md`, `package.json`, `CHANGELOG.md`, the issue template config, and the demo's "For IT" links.

---

## Part 7 — (Optional) The faster Git path

If you're comfortable installing one tool, this uploads everything — hidden files included — in four commands.

1. Install **Git** from [git-scm.com](https://git-scm.com) (or GitHub Desktop for a clickable version).
2. In a terminal, from inside the unzipped `classroom-quest-suite` folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/classroom-quest-suite.git
   git push -u origin main
   ```
3. Then do Parts 3, 4, 5, and 6 on the website as above.

---

## Checklist

- [ ] Repo created, **Public**, named `classroom-quest-suite` (Part 1)
- [ ] All files uploaded, including the `.github/` folder (Part 2)
- [ ] **About** description, website, and topics set (Part 3)
- [ ] **Pages → Deploy from a branch → main → /docs**; demo is live (Part 4)
- [ ] **v1.0.0** release published, app zip attached (Part 5)
- [ ] `YOUR-USERNAME` replaced everywhere (Part 6)
- [ ] (Optional) `.github/` uploaded for the CI check

---

*GitHub occasionally adjusts button labels; if one has moved, the equivalent is usually in the same menu. The Pages and Releases features used here are free on public repositories.*
