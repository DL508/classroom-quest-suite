# Admin Setup & Beta Pilot Guide
### For a Google Workspace for Education administrator with no prior deployment experience

This guide takes you from nothing to a working Classroom Quest Suite that one or two teachers can pilot — and then to a school-wide rollout. It assumes **no experience** with Google Cloud, hosting, or Classroom add-ons. Every step says exactly where to click. You will not install any software on your computer; everything is done in the browser.

Budget about **2–3 focused hours** for the first setup. You can stop after Part 8 and pilot for as long as you like before doing Part 11 (rollout).

---

## The 60-second mental model

You are going to do three things:

1. **Host the app** — put the Quest Suite software onto Google's servers so it has a web address (a URL). This uses **Google Cloud**, which is separate from your Admin console.
2. **Register it as a Classroom add-on** — tell Google "this URL is an add-on that may appear inside Classroom." This uses the **Google Workspace Marketplace SDK**.
3. **Install it for your teachers** — from your familiar **Admin console**, switch it on for a small group first (the pilot), then everyone.

A few terms you'll meet, in plain English:

| Term | What it means for you |
|---|---|
| **Google Cloud project** | A container that holds the hosted app and its settings. You'll make one. |
| **App Engine** | The Google service that runs the app and gives it a URL. You don't manage servers. |
| **Cloud Shell** | A free command-line terminal *inside your browser*. It already has every tool you need. |
| **OAuth** | How the app asks "may I sign this teacher in with their school Google account?" |
| **Marketplace SDK** | The screen where you declare the add-on's name, icon, and web addresses. |
| **Organizational Unit (OU)** | A folder of users in your Admin console. You'll make one for pilot teachers. |
| **Scopes** | The specific permissions the app requests (e.g., "read the class roster"). |

> **Two different consoles — don't mix them up.** The **Admin console** (admin.google.com) is where you manage users and turn apps on. The **Google Cloud console** (console.cloud.google.com) is where you host and configure the app. This guide tells you which one each step uses.

---

## Part 0 — Confirm your school can use Classroom add-ons

Classroom add-ons only work if the *teacher's* account has one of these licenses:

- **Teaching and Learning add-on** (sits on top of Education Fundamentals or Education Standard), **or**
- **Google Workspace for Education Plus**.

Education Fundamentals or Standard **alone will not show add-ons** in Classroom.

**Check what you have:** Admin console → **Billing → Subscriptions**. If you only see Education Fundamentals/Standard, you can start a free trial of the Teaching and Learning add-on: Admin console → **Billing → Get more services** (or *Buy or upgrade*) → **Teaching and Learning add-on → Start free trial**. You only need enough licenses for your **pilot teachers** right now (one or two).

> You do not need to license the whole school to run the pilot. Assign licenses only to the pilot teachers in Part 9.

---

## Part 1 — Create the Google Cloud project *(Google Cloud console)*

1. Go to **console.cloud.google.com** and sign in with your **admin** account.
2. If this is your first time, accept the Terms of Service.
3. At the very top, click the **project drop-down** (it may say "Select a project") → **New Project**.
4. **Name:** `classroom-quest-suite`. Leave Organization/Location as offered. Click **Create**.
5. Wait ~30 seconds, then click the project drop-down again and **select** `classroom-quest-suite`. 

> **Billing:** Hosting this small app typically costs little to nothing per month, but Google requires a billing account to be attached. Go to **Billing** in the left menu and link or create one if prompted. A pilot for two teachers stays comfortably within the low-usage range.

---

## Part 2 — Turn on the services the app needs *(Google Cloud console)*

For each of the following, use the top **search bar**, type the name, open the result, and click **Enable**. Do all four:

1. **Google Classroom API**
2. **Google Workspace Marketplace SDK**
3. **App Engine Admin API**
4. **Cloud Build API**

Each takes a few seconds. If a button says "Manage" instead of "Enable," it's already on — move on.

---

## Part 3 — Host the app with Cloud Shell *(Google Cloud console)*

This is the part that sounds scary and isn't. You'll paste a few lines into a browser terminal.

1. In the Google Cloud console, click the **Activate Cloud Shell** icon — the `>_` terminal icon at the **top-right**. A black terminal opens at the bottom. Click **Continue** if asked.
2. Get the app into Cloud Shell. **Easiest (if the project is on GitHub):** clone it —
   ```bash
   git clone https://github.com/YOUR-USERNAME/classroom-quest-suite.git
   cd classroom-quest-suite
   ```
   **Or, from the release zip:** in the Cloud Shell toolbar click **⋮ → Upload**, choose `classroom-quest-suite.zip`, then run `unzip classroom-quest-suite.zip && cd classroom-quest-suite`.
3. You're now in the app folder (it contains `app.yaml` and `server.js`). Continue below.

5. Create the App Engine application (you only do this once). Pick the region closest to your school:

   ```bash
   gcloud app create --region=us-central
   ```
   *(Common choices: `us-central`, `us-east1`, `europe-west`, `australia-southeast1`. This choice is permanent for the project.)*

6. Deploy the app:

   ```bash
   gcloud app deploy
   ```
   When it shows the target URL and asks **"Do you want to continue (Y/n)?"**, type **Y** and press Enter. The first deploy takes 3–8 minutes.

7. When it finishes, get your app's web address:

   ```bash
   gcloud app browse --no-launch-browser
   ```
   It prints a URL like **`https://classroom-quest-suite.uc.r.appspot.com`**. **Copy it and keep it somewhere** — you'll paste it several times. This guide calls it **`APP_URL`**.

8. Quick check: open `APP_URL` in a new tab. You should see the **Classroom Quest Suite landing page**. Open `APP_URL/questboard?demo=1` to see a student demo. (These demo pages work now because they use sample data; the real Classroom features get switched on in the next parts.)

> **Nothing to maintain.** App Engine keeps the app running and applies security patches to the underlying platform. To update the app later, upload a new zip and run `gcloud app deploy` again.

---

## Part 4 — Set up sign-in (OAuth) *(Google Cloud console)*

This lets teachers and students sign in to the add-on with their existing school Google accounts. Since 2024 these settings live under **Google Auth Platform**.

1. Left menu (☰) → **Google Auth Platform → Branding** (or use the search bar for "OAuth"). If you see **"Google Auth platform not configured yet,"** click **Get Started**.
2. **App Information:** App name = `Classroom Quest Suite`; User support email = your admin email. Click **Next**.
3. **Audience:** choose **Internal**. 

   > **Internal is the key choice.** It means only people in *your* school's Google Workspace can use the app. This also means you **skip Google's public app-verification process** and teachers will **not** see any "unverified app" warning. Click **Next**.
4. **Contact Information:** enter your email. Finish the wizard.
5. Now open **Google Auth Platform → Data Access → Add or remove scopes**. Add these **eight** scopes (paste each into the filter box, tick it, then **Update** / **Save**). They must match the app exactly:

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
6. Open **Google Auth Platform → Clients → Create client**. 
   - **Application type:** Web application. 
   - **Name:** `Quest Suite web client`. 
   - Under **Authorized redirect URIs**, click **Add URI** and enter exactly:
     ```
     APP_URL/auth/callback
     ```
     (e.g., `https://classroom-quest-suite.uc.r.appspot.com/auth/callback`)
   - Click **Create**. A box shows your **Client ID** and **Client secret**. **Copy both.**

---

## Part 5 — Give the app its credentials and redeploy *(Cloud Shell)*

The app needs the Client ID/secret and its own URL. Back in Cloud Shell (still in the `classroom-quest-suite` folder), run this, pasting your real values between the quotes:

```bash
gcloud app deploy --set-env-vars \
GOOGLE_CLIENT_ID="PASTE_CLIENT_ID",\
GOOGLE_CLIENT_SECRET="PASTE_CLIENT_SECRET",\
GOOGLE_REDIRECT_URI="APP_URL/auth/callback",\
APP_BASE_URL="APP_URL",\
ALLOWED_DOMAIN="yourschool.edu",\
SESSION_SECRET="make-up-a-long-random-string-here"
```

- Replace `APP_URL` with your real URL (twice), `yourschool.edu` with your Workspace domain, and invent a long random `SESSION_SECRET`.
- Type **Y** to confirm. Wait for the deploy to finish.

> **`ALLOWED_DOMAIN`** locks sign-in to your school's accounts only — a good safety default.
>
> **More secure option (optional):** instead of putting secrets on the command line, store them in **Secret Manager** and reference them. For a small pilot the above is fine; ask your security lead if they prefer Secret Manager before school-wide rollout.

---

## Part 6 — Register the add-on in the Marketplace SDK *(Google Cloud console)*

1. Left menu (☰) → **APIs & Services → Enabled APIs & services → Google Workspace Marketplace SDK** (or search "Marketplace SDK"). Open it.
2. Click the **App Configuration** tab. Fill it in:
   - **App visibility:** **Private** — *"only [your domain] can find and install."*
   - **Installation settings:** **Admin Only Install.** *(You, the admin, decide who gets it — teachers can't self-install.)*
   - **App integration:** tick **Google Workspace Add-on** is not needed here; instead tick **Classroom add-on** (also called *Classroom integration*).
   - **Attachment Setup URI:** 
     ```
     APP_URL/questboard
     ```
     *(This is the screen a teacher first sees when adding the add-on to a post.)*
   - **Allowed Attachment URI Prefixes** — click **Add** for each of these (they must be literal; wildcards aren't allowed):
     ```
     APP_URL/questboard
     APP_URL/storyquest
     APP_URL/mathlevelup
     APP_URL/charactercrew
     APP_URL/questmap
     APP_URL/ecorealm
     APP_URL/squadlock
     ```
   - **OAuth scopes:** add the **same eight scopes** from Part 4. *(They must match, or install fails.)*
   - **Developer email:** your admin email.
   - Click **Save**.
3. Click the **Store Listing** tab. Fill in the required fields:
   - **App name:** `Classroom Quest Suite`
   - **Short & long description:** a sentence or two (e.g., "Gamified quests, XP, and badges that work inside Google Classroom.")
   - **App icon / graphics:** upload a square logo and the required screenshots. (Any simple PNG works for a private app; you can screenshot the demo pages.)
   - **Developer name, website, privacy policy URL, terms URL:** your school's site is fine.
   - Choose the **region(s)** your school is in.
4. Click **Publish** (or **Save draft** then **Publish**).

> **Do we need Google's review?** No — not for a **Private** add-on installed inside your own organization. The multi-week Marketplace review only applies to **public** add-ons listed to every school in the world. Yours is internal, so it's available to your domain right away.

---

## Part 7 — (Optional now) Use a friendly custom domain

For a pilot, the `appspot.com` URL is perfectly fine — **you can skip this** and come back before rollout. When you're ready to use something like `quests.yourschool.edu`, follow **`LANDING-PAGE-DEPLOYMENT.md`** (Option A → "Custom domain + HTTPS"). If you change the URL later, update the redirect URI (Part 4), the env vars (Part 5), and the Marketplace URIs (Part 6) to match.

---

## Part 8 — Make a place for pilot users *(Admin console)*

Now switch to the **Admin console** (admin.google.com).

You'll scope the pilot to a small group so nobody else is affected. The cleanest way is an **Organizational Unit (OU)**:

1. **Directory → Organizational units → Create organizational unit.**
2. Name it `Quest Pilot`. Click **Create**.
3. **Directory → Users.** For each pilot teacher (and, if you want student testers, the pilot students), open the user → **More options → Change organizational unit → `Quest Pilot` → Change.**

> Prefer not to move users between OUs? You can instead create a **Group** (Directory → Groups) and target that in the next steps. OUs are simplest for a first-timer; groups avoid moving people around. Either works.

---

## Part 9 — Install the add-on for the pilot only *(Admin console)*

1. Admin console → **Apps → Google Workspace Marketplace apps → Apps list.**
2. You should see **Classroom Quest Suite** listed as an **internal app**. Click it. *(If you don't see it, wait a few minutes after Part 6, then refresh.)*
3. Click **Install** (or **Admin install**).
4. When asked for the **installation scope**, choose **Selected organizational units** (or **Groups**) and pick **`Quest Pilot`** — **not** the whole organization.
5. **Review the permissions** (they'll match your eight scopes) and click **Accept / Finish.**
6. **Assign licenses to the pilot teachers:** Admin console → **Billing → Subscriptions → Teaching and Learning add-on** (or Education Plus) → assign a seat to each pilot teacher, or assign it to the `Quest Pilot` OU.

> **Trust the app for data access (if your school restricts third-party apps).** If Admin console → **Security → Access and data control → API controls** is set to block unconfigured apps, open **API controls → Manage Google Workspace Marketplace apps**, find Classroom Quest Suite, and set it to **Trusted**. Since it's your own internal app, this is safe.

Changes can take a few minutes to a few hours to reach users (usually minutes).

---

## Part 10 — The beta pilot: let 1–2 teachers experiment

The goal of the pilot is for a couple of trusted teachers to use the suite with a **small, real (or test) class** for 2–4 weeks before anyone else sees it.

### 10a. Decide who the students are
Two safe options:
- **A single real class** whose students are also in the `Quest Pilot` OU/group (so the add-on loads for them too). Move those students in Part 8.
- **Test student accounts** you create (e.g., `queststudent1@yourschool.edu`) placed in `Quest Pilot`. This keeps real students out entirely until you're confident. Create them under **Directory → Users → Add new user.**

> **Why students must be in the pilot group:** an add-on has both a teacher view and a student view. For the student side to open, the add-on must be installed for the student's account too — which happens automatically because they're in the `Quest Pilot` OU/group you installed it for.

### 10b. Teacher's first run (share this mini-script with your pilot teachers)
1. Go to **classroom.google.com** and open (or create) a class — e.g., "Period 3 Math — Pilot."
2. Click **Classwork → Create → Assignment.**
3. Under the attachment row (where you'd add a file or link) click **Add-ons**, then choose **Classroom Quest Suite.**
4. The add-on opens in a panel. Set up a quest/board (or attach one of the subject add-ons). To let the game send a score back to the gradebook later, give the assignment a **point value**.
5. Click **Assign.** Students now see the add-on inside that assignment.
6. Have a test student open the assignment and play through it. Confirm the **teacher console** shows their progress and that any **grade** appears as a *draft* for the teacher to review and return.

### 10c. Run it for 2–4 weeks and collect feedback
Give teachers a simple feedback channel (a Google Form or a shared Doc). Useful prompts:
- Did adding the add-on to an assignment feel obvious?
- Did students get stuck signing in or loading anything?
- Did grades appear correctly in the gradebook?
- Which add-on (QuestBoard, Story Quest, Math Level-Up, Character & Crew, the games) fit your class best?
- Did the **Access options** (bigger buttons, reduce motion, easier reading, calm mode) help any students?

### 10d. Success criteria before rollout
Consider the pilot successful when: teachers can attach and use it without help, students load both views reliably, grade passback lands correctly, and no privacy or access surprises appeared. Fix anything surfaced (usually a URL or scope typo from Parts 4–6) and redeploy before widening.

---

## Part 11 — Roll out to the whole school

When the pilot is a success:

1. **(Recommended) Put it behind your school domain** — do Part 7 now if you skipped it, so students see `quests.yourschool.edu`.
2. **Widen the install:** Admin console → **Apps → Google Workspace Marketplace apps → Classroom Quest Suite → change installation** from `Quest Pilot` to **Everyone / the whole organization** (or the specific OUs/grade levels you want). 
3. **Assign licenses** to all teachers who will use it (Billing → the Teaching and Learning add-on or Education Plus).
4. **Tell teachers.** Share the landing page (`APP_URL/`), which has student and teacher demos they can click, plus the one-page "Teacher's first run" steps from 10b.
5. **Point them to accessibility & inclusion.** Share `INCLUSIVE-DESIGN.md` so teachers know about the built-in supports and how to align XP rules with IEP/504 plans.
6. **Move pilot users back** to their normal OU if you moved them, now that everyone has access.

---

## Quick troubleshooting

| Symptom | Most likely cause & fix |
|---|---|
| Add-on doesn't appear in Classroom's Add-ons menu | Teacher lacks a Teaching and Learning / Education Plus **license**, or the app isn't **installed for their OU/group** (Part 9). Also confirm add-ons show only when creating an **assignment/quiz/question/material/announcement**. |
| "Access blocked / app not verified" or sign-in fails | Audience wasn't set to **Internal** (Part 4-3), or the **redirect URI** doesn't exactly match `APP_URL/auth/callback` (Part 4-6). |
| "Scope" or "invalid_scope" error on install | The eight scopes in the **Marketplace SDK** (Part 6) don't exactly match those in **Data Access** (Part 4-5) and the app. Make them identical. |
| Add-on panel loads but student view is blank / won't open | The **student** isn't in the OU/group the app is installed for (Part 10a). |
| Grades don't reach the gradebook | The assignment had **no point value**, or the teacher hasn't **returned** the draft grade yet. |
| Changed the app's URL and now nothing works | Update the redirect URI (Part 4), env vars (Part 5), and Marketplace URIs (Part 6) to the new URL, then redeploy. |
| Need to update the app | Upload the new zip in Cloud Shell and run `gcloud app deploy` again. |

---

## One-page checklist

- [ ] Confirmed Teaching & Learning add-on or Education Plus is available (Part 0)
- [ ] Created Cloud project + linked billing (Part 1)
- [ ] Enabled Classroom API, Marketplace SDK, App Engine, Cloud Build (Part 2)
- [ ] Deployed the app in Cloud Shell; have `APP_URL` (Part 3)
- [ ] Configured Google Auth Platform: Internal, 8 scopes, web client + redirect URI (Part 4)
- [ ] Redeployed with credentials/env vars (Part 5)
- [ ] Marketplace SDK: Private, Admin-only, Attachment Setup URI, 7 prefixes, 8 scopes, published (Part 6)
- [ ] Created `Quest Pilot` OU/group and added 1–2 teachers (+ test students) (Part 8)
- [ ] Installed the add-on to `Quest Pilot` only; assigned licenses; trusted the app (Part 9)
- [ ] Pilot teacher attached the add-on to an assignment and verified progress + grade passback (Part 10)
- [ ] Collected feedback for 2–4 weeks, fixed issues (Part 10)
- [ ] Widened install + licenses for school-wide rollout (Part 11)

---

*Companion documents in the `docs/` folder: `IT-ADMIN-DEPLOYMENT-GUIDE.md` (fuller technical runbook), `LANDING-PAGE-DEPLOYMENT.md` (custom domain & hosting options), `INCLUSIVE-DESIGN.md` (accessibility & IEP/504 alignment). Console names and locations were current as of September 2026; Google occasionally renames menus — if a menu has moved, use the Cloud console search bar with the term in bold.*
