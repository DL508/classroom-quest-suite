<div align="center">

<img src="docs/images/banner.png" alt="Classroom Quest Suite" width="100%" />

# Classroom Quest Suite

**Gamified Google Classroom add-ons for K-12 — XP, badges, quests, and streaks that live inside the workflow teachers already use.**

[![License: MIT](https://img.shields.io/badge/License-MIT-5B4CE0.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-2F6FED.svg)](CHANGELOG.md)
[![CI](https://github.com/YOUR-USERNAME/classroom-quest-suite/actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/demo-GitHub%20Pages-21A67A.svg)](https://YOUR-USERNAME.github.io/classroom-quest-suite/)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-FF7A59.svg)](CONTRIBUTING.md)
[![Built for K–12](https://img.shields.io/badge/built%20for-K–12%20schools-E8A33D.svg)](#why-we-built-this-for-k12)

[**Live demo**](https://dl508.github.io/classroom-quest-suite/) · [**Set it up (for admins)**](docs/ADMIN-SETUP-AND-PILOT.md) · [**Deploy to Google Cloud**](docs/IT-ADMIN-DEPLOYMENT-GUIDE.md) · [**Inclusive design**](docs/INCLUSIVE-DESIGN.md)

</div>

---

## About

**Classroom Quest Suite turns everyday classwork into progress students can see — without pulling them out of Google Classroom.** Teachers add a quest, a skill tree, or a subject world to any post the same way they attach a file or a link. Students open it right inside the assignment, earn XP and badges, build streaks, and unlock the next step. Teachers get a quiet progress view, and — for supported attachments — a draft grade flows straight into the Classroom gradebook they already use.

It's **free and open source** under the MIT license, and it runs in your school's **own** Google Cloud project and Google Workspace for Education — no third-party data broker in the middle, no ads, no public leaderboards. You own the data and the deployment.

There are seven add-ons, all built on one shared progression engine, so a class can mix and match without students juggling seven different scorecards.

<div align="center">
<img src="docs/images/screenshot-student.png" alt="Student quest board: level ring, XP bar, quest nodes, badges, and an always-visible next step" width="80%" />
</div>

## Why I built this for K–12 school

Most classroom games pull students *out* of the tools a teacher already runs, create a second gradebook, and rank kids against each other on a public leaderboard. That's backwards for a middle-school classroom. I decided to built Classroom Quest Suite on four convictions:

- **Motivation should live where the work lives.** If a tool makes a teacher manage a second system, it won't last. These add-ons attach to normal Google Classroom posts and pass grades back to the normal gradebook.
- **No child should be ranked in public.** There are no leaderboards. Progress is measured against a student's own last effort; individual mastery and advisory reflections stay private to the student and teacher.
- **Effort deserves points, not just speed.** Revising, persisting, and helping a peer earn as much as getting it right the first time — which is exactly what grades 6–8 need to build confidence.
- **Inclusion is a default, not an upgrade.** Neurodivergent and motor-different students are in every mainstream class, so an always-visible next step, forgiving streaks, optional timers, and student-controlled accessibility options are built into every screen — grounded in the [CAST UDL Guidelines 3.0](https://udlguidelines.cast.org/) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/). See [`docs/INCLUSIVE-DESIGN.md`](docs/INCLUSIVE-DESIGN.md).

It runs in a school's own Google environment so student data never leaves it, which keeps FERPA/COPPA decisions in the school's hands.

## Features

**The progression layer**
- **QuestBoard** — XP, levels, badges, and private mastery that attach to any post in any subject
- Drag-and-drop quest builder; auto-award XP from the grades and rubric scores you already give
- Class progress view with quiet intervention flags — never public shame

**Quest games (any subject)**
- **QuestMap** — a skill-tree unit where nodes unlock on real Classroom grades
- **EcoRealm** — a cooperative class world that grows only from collective wins
- **Squad-Lock** — synchronous team boss battles where no one can win alone

**Subject worlds**
- **Story Quest Studio** (ELA) — chapters, plot points for revision, comprehension/vocabulary/craft badges, book-group quests
- **Math Level-Up Engine** (math) — standards as a skill tree, streaks, boss levels, support/core/advanced paths, automatic recovery path
- **Character & Crew** (advisory/SEL) — crews, habit streaks, class missions, and **private** reflections

**Inside the Google Classroom workflow**
- Assign to a specific subject; attach to assignments, quiz assignments, questions, materials, and announcements
- Grade passback to the Classroom gradebook for supported attachments
- Students sign in with their existing school Google account — nothing new to install

**Inclusive by default**
- An always-visible "your next step" on every student screen
- Streaks that forgive one missed day instead of resetting to zero
- Optional (removable) timers
- A per-view **Access options** panel: bigger targets, reduced motion, easier-reading text, and a calm mode

<div align="center">
<img src="docs/images/screenshot-teacher.png" alt="Teacher console: class roster with levels and mastery, intervention flags, and XP rules" width="80%" />
<br/><br/>
<img src="docs/images/screenshot-subjects.png" alt="The three subject worlds: Story Quest Studio, Math Level-Up Engine, and Character & Crew" width="90%" />
</div>

## Live demo

A click-through demo (sample data, no sign-in) is published with GitHub Pages:

**→ https://dl508.github.io/classroom-quest-suite/**

Every student and teacher view is reachable from the demo landing page. You can also open the files in [`docs/`](docs/) directly in a browser (start with `docs/index.html`), or run the app locally and add `?demo=1` to any add-on route.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Admin setup & pilot](docs/ADMIN-SETUP-AND-PILOT.md) | Beginner, click-by-click: deploy, register the add-on, and pilot with 1–2 teachers |
| [Google Cloud deployment](docs/IT-ADMIN-DEPLOYMENT-GUIDE.md) | Fuller technical runbook (Firestore, security, OAuth consent) |
| [Landing-page hosting](docs/LANDING-PAGE-DEPLOYMENT.md) | Custom domain and HTTPS options |
| [Inclusive design](docs/INCLUSIVE-DESIGN.md) | Accessibility features, UDL/WCAG mapping, IEP/504 alignment, references |
| [GitHub setup](docs/GITHUB-SETUP-GUIDE.md) | Upload this repo, publish the demo, and cut releases — no prior GitHub experience needed |
| [Product roadmap](docs/PRODUCT-ROADMAP.md) | Design thinking and what's planned next |

## Run it locally

No Google account is needed to explore the UI — `?demo=1` renders every view with sample data.

```bash
git clone https://github.com/YOUR-USERNAME/classroom-quest-suite.git
cd classroom-quest-suite
npm install
npm start
# open http://localhost:8080/                 (landing page)
#      http://localhost:8080/questboard?demo=1 (any add-on + ?demo=1)
npm test                                       # smoke test
```

## Deploy for your school

The suite runs as a single Node.js app you host in your **own** Google Cloud project and publish privately to your domain through the Google Workspace Marketplace. The beginner guide walks a first-time admin through the whole thing in about 2–3 hours:

**→ [`docs/ADMIN-SETUP-AND-PILOT.md`](docs/ADMIN-SETUP-AND-PILOT.md)**

Requirements: Google Workspace for Education with the **Teaching and Learning** add-on or **Education Plus** (this is what unlocks Classroom add-ons), and a Google Cloud project with billing enabled.

## Versions

Releases follow [Semantic Versioning](https://semver.org) and are published as **GitHub Releases** with a git tag (`v1.0.0`, `v1.1.0`, …). See the [CHANGELOG](CHANGELOG.md) and the [Releases page](../../releases) for what changed in each version and a downloadable archive.

## Contributing

Contributions from teachers, students, parents, and developers are all welcome — you don't need to be a programmer to help. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md), and keep the design principles (no leaderboards, private by default, effort over speed, accessible) intact.

## License

[MIT](LICENSE) © Classroom Quest Suite contributors.

Google Classroom and Google Workspace are trademarks of Google LLC. This project is an independent, community-built add-on and is **not** affiliated with, endorsed by, or sponsored by Google LLC.

---

<div align="center">
<sub>Built so that the work students already do can feel like progress — right where they already do it.</sub>
</div>
