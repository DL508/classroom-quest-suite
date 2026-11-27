# Classroom Quest Suite — IT Administrator Deployment Guide

**Audience:** School IT administrator / Google Workspace super admin
**Scope:** Deploying the QuestMap, EcoRealm, and Squad-Lock Google Classroom Add-ons and the teacher dashboard for grades 6–8
**Estimated time:** 3–4 hours for first deployment; most of it is one-time Google Cloud setup
**Last updated:** July 2026

---

## Part 0 — Prerequisites and licensing (do this first)

Classroom **add-ons** are a licensed Google feature. Verify these before touching any code:

1. **Workspace edition.** Confirm your school has **Google Workspace for Education Plus** or the **Teaching & Learning** upgrade. Every teacher *and student* who will use the add-ons needs one of these licenses assigned (Admin console → **Billing → Subscriptions**, then **Directory → Users → Licenses** or auto-licensing by OU). Users on Education Fundamentals will not see the Add-ons button in Classroom.
2. **Admin access.** You need: Google Workspace **super admin** (for Marketplace domain install and app allowlisting) and **Owner or Editor** on a Google Cloud project (you'll create one below).
3. **Google Cloud billing.** Attach a billing account to the project. App Engine F2 with min 1 instance for a middle school typically runs **$15–40/month**; the Classroom API itself is free.
4. **A hostname.** Either use the auto-generated App Engine/Cloud Run URL (fine for a private app) or a school subdomain such as `quests.yourschool.edu` (nicer for teachers, requires a DNS CNAME).
5. **Two documents published on your school website** (Google requires the URLs even for private apps): a **privacy policy** and **terms of service** covering this app. Your existing student-data-privacy policy page usually suffices; confirm with your district's data privacy officer (see Part 8).
6. **Test accounts.** One test teacher and two–three test student accounts in a sandbox OU, plus a test Classroom course. Never test against a live class.

---

## Part 1 — Create the Google Cloud project

1. Go to **https://console.cloud.google.com** signed in as your admin account (or a dedicated service admin account — recommended, so the project doesn't depend on one person's login).
2. Click the project picker → **New Project**.
   - Name: `classroom-quest-suite`
   - Organization: your school's Workspace organization (**important** — this is what lets you publish the app privately to your domain).
3. Click **Create**, then select the new project.
4. Open **APIs & Services → Library** and enable each of the following (search, open, click **Enable**):
   - **Google Classroom API**
   - **Google Workspace Marketplace SDK**
   - **Cloud Build API** (needed by App Engine/Cloud Run deploys)
   - *(Optional)* **Secret Manager API** — recommended for storing the OAuth client secret
   - *(Optional)* **Cloud Scheduler API** — for EcoRealm's nightly resource sweep (Part 6, step 5)

---

## Part 2 — Configure the OAuth consent screen

1. **APIs & Services → OAuth consent screen**.
2. User type: **Internal**. This is critical — it restricts sign-in to your Workspace domain and exempts you from Google's external app verification review.
3. Fill in:
   - App name: `Classroom Quest Suite`
   - User support email: your IT helpdesk address
   - App logo: optional (used on the consent screen)
   - Authorized domains: your school domain and the app's hosting domain
   - Developer contact: IT admin email
4. Click **Save and Continue** to the **Scopes** step and add exactly these scopes (they must match `src/config.js` — a mismatch is the #1 cause of install failures):
   ```
   openid
   https://www.googleapis.com/auth/userinfo.email
   https://www.googleapis.com/auth/userinfo.profile
   https://www.googleapis.com/auth/classroom.addons.teacher
   https://www.googleapis.com/auth/classroom.addons.student
   https://www.googleapis.com/auth/classroom.rosters.readonly
   https://www.googleapis.com/auth/classroom.student-submissions.students.readonly
   https://www.googleapis.com/auth/classroom.courses.readonly
   ```
5. Save. No verification submission is needed for an Internal app.

---

## Part 3 — Create OAuth credentials

1. **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. Application type: **Web application**. Name: `quest-suite-web`.
3. **Authorized JavaScript origins:** your app's base URL, e.g. `https://quests.yourschool.edu` (or the App Engine URL you'll get in Part 4 — you can come back and add it).
4. **Authorized redirect URIs:** `https://quests.yourschool.edu/auth/callback` (exact path, must match `GOOGLE_REDIRECT_URI` in the env file).
5. Click **Create** and record the **Client ID** and **Client secret**. Store the secret in Secret Manager or your password vault — never in the repo.

---

## Part 4 — Deploy the application

You can use App Engine (simplest) or Cloud Run (more control). Steps for App Engine:

1. On your workstation, install the gcloud CLI (`https://cloud.google.com/sdk`) and run:
   ```bash
   gcloud auth login
   gcloud config set project classroom-quest-suite
   gcloud app create --region=us-central   # pick a region near your school
   ```
2. Unzip the codebase and configure the environment:
   ```bash
   cd classroom-quest-suite
   cp .env.example .env
   ```
   Edit `.env` and set: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `APP_BASE_URL`, a fresh 64-character `SESSION_SECRET` (`openssl rand -hex 32`), and `ALLOWED_DOMAIN=yourschool.edu`.
   *Production note:* App Engine doesn't read `.env` automatically — either copy the values into `env_variables:` in `app.yaml`, or (recommended) store them in Secret Manager and grant the App Engine service account the **Secret Manager Secret Accessor** role.
3. Deploy:
   ```bash
   npm install
   gcloud app deploy app.yaml
   ```
4. Verify: open `https://PROJECT_ID.uc.r.appspot.com/healthz` — you should see `ok`. Then open `/dashboard` — you should see the dashboard in sample-data mode; `/questmap?demo=1` should render the demo skill tree; `/questboard?demo=1` should render the student progression dashboard; and `/questboard/builder?demo=1` should render the teacher quest-builder console.
5. *(If using a custom domain)* App Engine → **Settings → Custom domains** → map `quests.yourschool.edu`, add the DNS records it gives you, wait for the managed SSL certificate, then update the OAuth client's origins/redirect URI and the `.env`/`app.yaml` values, and redeploy.
6. **Persistence upgrade (recommended before go-live).** The suite ships with a JSON-file store (`src/store.js`) that works on a single instance but resets on redeploys. For production, swap its four functions for Firestore (Native mode) — the file's header documents the interface. Until you do, set `max_instances: 1` in `app.yaml` so all traffic shares one store.

---

## Part 5 — Configure the add-on in the Google Workspace Marketplace SDK

This is what makes the app appear inside Classroom's Add-ons menu.

1. In the Cloud console, go to **APIs & Services → Google Workspace Marketplace SDK** and open the **App Configuration** tab.
2. **App visibility:** `Private` — the app will only ever be installable in your domain.
3. **Installation settings:** `Admin install only` (recommended for K-8: teachers can't individually install; you control rollout by OU).
4. **App integration:** check **Classroom add-on**, then fill in:
   - **Attachment Setup URI:** `https://quests.yourschool.edu/questmap?view=setup`
     (This is the screen teachers see when they first click the add-on on an assignment. QuestMap is the default; teachers reach QuestBoard, EcoRealm and Squad-Lock from the links it presents, or you may register the suite multiple times — see the note below.)
   - **Allowed Attachment URI Prefixes** (Classroom refuses to load any iframe URL not under these prefixes):
     ```
     https://quests.yourschool.edu/questboard
     https://quests.yourschool.edu/storyquest
     https://quests.yourschool.edu/mathlevelup
     https://quests.yourschool.edu/charactercrew
     https://quests.yourschool.edu/questmap
     https://quests.yourschool.edu/ecorealm
     https://quests.yourschool.edu/squadlock
     ```
   - **Supported attachment types:** check both *activity-type* (graded — QuestMap, Squad-Lock, QuestBoard, Story Quest Studio, and Math Level-Up Engine when attached to a graded item) and *content-type* (ungraded — EcoRealm's pinned world, the QuestBoard student dashboard, and Character & Crew, which is SEL/advisory and ungraded by design). The three subject add-ons — **Story Quest Studio** (`/storyquest`, ELA), **Math Level-Up Engine** (`/mathlevelup`, Math), and **Character & Crew** (`/charactercrew`, Advisory/SEL) — each expose a student iframe and a teacher console (open the teacher console with `?view=teacher`). QuestBoard is designed to attach to any item type Classroom supports for add-ons: assignments, quiz assignments, questions, materials, and announcements. The QuestBoard **teacher console** (drag-and-drop quest builder, XP/badge rules, auto-award, class progress, intervention flags) lives at `/questboard/builder` and is opened from the web dashboard, not from inside the iframe.
5. **OAuth scopes:** paste the same eight scopes from Part 2, verbatim.
6. **Developer info:** IT helpdesk name/email/website.
7. Open the **Store Listing** tab:
   - App name, short + detailed description (crib from README.md).
   - Icons: 128×128 and 32×32 PNG.
   - At least one 1280×800 screenshot — screenshots of `/dashboard` and `/questmap?demo=1` work well.
   - Category: Education / Academic resources.
   - **Privacy policy URL** and **Terms of service URL** from Part 0, step 5.
   - Support URL: your helpdesk portal.
8. Click **Publish**. Because visibility is Private and the consent screen is Internal, there is **no Google review queue** — it publishes to your domain immediately.

> **Optional — three separate Marketplace listings.** If you'd rather teachers see "QuestMap", "EcoRealm", and "Squad-Lock" as three distinct add-ons in the Classroom picker, repeat Part 5 three times in the same Cloud project won't work — the Marketplace SDK allows one listing per project. Instead create three lightweight Cloud projects, each with its own consent screen/credentials pointing at the same deployed app but with a different Attachment Setup URI (`/questmap?view=setup`, `/ecorealm`, `/squadlock?view=setup`). Most schools ship the single-suite listing first and split later.

---

## Part 6 — Google Admin console configuration

Signed in at **https://admin.google.com** as super admin:

1. **Domain-install the app.** **Apps → Google Workspace Marketplace apps → Apps list → Install app** (or "Add app to Domain Install list") → search your private app → **Admin install**. Scope it to the **OU or Group containing your grade 6–8 teachers and students** rather than the whole domain. Accept the data-access (scope) prompt on behalf of the domain — this is what removes the per-student consent screen.
2. **Allowlist the Marketplace.** If you run Marketplace in allowlist mode (**Apps → Google Workspace Marketplace apps → Settings**), add Classroom Quest Suite to the allowlist so it isn't blocked for under-18 users.
3. **Mark the app trusted for API access.** **Security → Access and data control → API controls → App access control → Manage third-party app access** → find the app by its OAuth client ID → **Trusted**. Under-18 accounts are blocked from unconfigured apps by default, so skipping this step is the #1 cause of "students see an error, teachers don't."
4. **Verify Classroom add-ons are enabled.** **Apps → Google Workspace → Classroom** → confirm the service is ON for the target OUs, and in Classroom settings confirm add-ons aren't restricted for the student OUs.
5. *(Optional)* **EcoRealm nightly sweep.** In the Cloud console: **Cloud Scheduler → Create job** → frequency `0 18 * * 1-5` (6 pm school-nights), target HTTP `POST https://quests.yourschool.edu/ecorealm/api/sweep`, OIDC auth with a service account you've allowed in the app. Without this, teachers trigger sweeps manually from the EcoRealm teacher panel — perfectly fine for a pilot.

---

## Part 7 — Verification and pilot testing

Run this checklist with your test accounts before announcing anything:

1. **Teacher attach flow.** As the test teacher, open the test course → **Classwork → Create → Assignment → Add-ons** → Classroom Quest Suite appears → clicking it loads the setup iframe (no blank frame, no login wall thanks to domain install).
2. **QuestMap gate.** Build a 3-node quest from three existing assignments. As a test student, confirm node 2 shows 🔒 until the teacher returns a grade ≥ 80% on node 1, then unlocks on refresh. Complete all nodes, choose a mastery path, have the teacher mark it complete, and confirm the grade appears as a **draft grade** in the teacher's gradebook (grade passback writes drafts; the teacher still clicks Return).
3. **EcoRealm.** Attach EcoRealm to a pinned material at the top of Classwork. Award resources from the teacher panel, open a vote, vote from both student accounts (tallies visible, names not), close the vote, confirm the upgrade appears in the world and in the dashboard.
4. **Squad-Lock asymmetry.** Run a battle with three student accounts. Confirm the Decoder account's network responses never contain the Architect's pieces (DevTools → Network — the role filtering is server-side, this is worth spot-checking once). Submit as the Scribe and confirm one squad grade lands in the gradebook.
5. **Dashboard.** As the teacher, open `https://quests.yourschool.edu/dashboard`, pick the test course, and confirm the HUD, quest table, realm vitals, squad cards, and attention flags populate.
6. **Pilot.** Roll out to 2–3 volunteer teachers for two weeks before school-wide enablement. Widen the OU scope in Part 6 step 1 when ready.

---

## Part 8 — Student data privacy (COPPA / FERPA)

Share this section with your data privacy officer:

- **What the app stores** (in your own Google Cloud project — data never leaves your tenant + this app): student Google user IDs and display names from the roster, quest progress/chosen paths, world resources and anonymous vote tallies, squad assignments/answers, and OAuth tokens. It stores **no** grades of record (grades live in Classroom; the app only writes draft grades back), no email content, no free-text profiles.
- **COPPA:** the school acts as the parental-consent agent for school-directed use, which is the standard posture for domain-installed, Internal-visibility Workspace apps. Because the app is Internal and admin-installed, students never see an OAuth consent screen.
- **FERPA:** progress data is an education record; it stays inside infrastructure the school controls. Add the app to your district's approved-software register and data inventory.
- **Retention:** wipe per-course data at year end — delete the relevant keys from the store (or the Firestore collections) and rotate `SESSION_SECRET`.
- **Design guardrails already in the product:** no public leaderboards, EcoRealm votes are tallied anonymously, Squad-Lock grades are squad-level, and the dashboard is teacher-only (Classroom's addOnContext — not a URL parameter — decides who is a teacher).

---

## Part 9 — Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Add-on shows a **blank white iframe** | CSP or cookies | Confirm the deployed app still sends `frame-ancestors https://classroom.google.com` (it does out of the box — check reverse proxies aren't stripping it). Also confirm Chrome policy allows third-party cookies for `[*.]google.com`, since the session cookie is `SameSite=None`. |
| Teachers see the add-on, **students get an access error** | App not trusted for under-18 API access | Part 6, step 3. |
| **"Scope mismatch"** during install | Consent-screen scopes ≠ Marketplace SDK scopes ≠ `src/config.js` | Make all three lists identical, republish, reinstall. |
| `400 addOnToken invalid` when attaching | Setup took > a few minutes; token expired | Teacher closes and reopens the add-on; tokens are single-use and short-lived. |
| Grade never appears in gradebook | Passback writes **draft** grades only | Teacher must open the assignment and click **Return**; also confirm the attachment was created with `maxPoints`. |
| Node won't unlock despite passing grade | Grade not **returned**, only drafted | Same as above — QuestMap reads `assignedGrade`, which exists only after Return. |
| Add-ons button missing entirely in Classroom | Licensing | Part 0, step 1 — Education Plus / Teaching & Learning license for that user. |
| Data disappeared after a deploy | JSON-file store reset | Part 4, step 6 — migrate to Firestore, or export `data.json` before deploys. |

---

## Part 10 — Ongoing maintenance

1. **Monthly:** review Cloud Logging for 4xx/5xx spikes; check App Engine cost report.
2. **Quarterly:** `npm audit` and dependency updates; redeploy to the sandbox first.
3. **Yearly (summer):** rotate the OAuth client secret and `SESSION_SECRET`; purge last year's course data (Part 8); re-run the Part 7 checklist against the new school year's test course; re-confirm licenses after enrollment changes.
4. **Watch Google's changelog** for the Classroom Add-ons API (workspace.google.com/blog and developers.google.com/workspace/classroom) — iframe and scope requirements occasionally change between school years.

**Recommended background for whoever maintains this:** [Google I/O: Building Education Apps with Google](https://www.youtube.com/watch?v=feAahFti-BA) — the official session on the Classroom developer ecosystem, licensing, and integration resources.
