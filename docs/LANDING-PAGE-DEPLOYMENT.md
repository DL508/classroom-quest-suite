# Landing Page — Deployment & Publishing Guide (Google Cloud)

**Audience:** School IT administrator / Google Workspace super admin.
**Goal:** Publish the public teacher landing page (`/`) on Google Cloud with a custom domain and HTTPS.

The landing page lives in the same repository as the add-on app, at `views/landing.html`, and the app already serves it at the site root (`/` and `/landing`). That gives you two supported ways to publish it. Read the one-paragraph decision guide below, then follow that one section.

---

## Which option should we use?

| | **Option A — Serve from the app** *(recommended)* | **Option B — Standalone static hosting** |
|---|---|---|
| Best when | You want one thing to deploy and maintain | You want the marketing page on a separate public URL, or your app is locked to an internal audience |
| Where it runs | Same App Engine / Cloud Run service as the add-ons | Firebase Hosting **or** a Cloud Storage bucket behind a load balancer |
| Demo buttons | Work automatically (same origin as the add-ons) | Must be pointed at the app's public domain (one find-and-replace) |
| Extra cost | None beyond the app | Firebase: free tier is usually enough. Bucket + LB: a few dollars/month for the load balancer |
| Effort | Minimal — it's already wired | Moderate |

**Recommendation:** Use **Option A**. It is already configured, keeps the landing page and the live demos on one domain, and adds nothing new to run. Use Option B only if your communications team needs the page on a different domain than the add-on service.

---

## Prerequisites (both options)

- A Google Cloud project with billing enabled (the same project used for the add-on deployment).
- The `gcloud` CLI installed and authenticated: `gcloud auth login` and `gcloud config set project PROJECT_ID`.
- Owner or Editor on the project (Firebase Admin / Storage Admin / Compute Load Balancer Admin for Option B).
- A domain you control (e.g. `quests.yourschool.edu`) and access to its DNS.
- The repository checked out locally.

Throughout, replace the placeholders: `PROJECT_ID`, `quests.yourschool.edu` (app domain), and `explore.yourschool.edu` (optional separate marketing domain).

---

## Option A — Serve the landing page from the app (recommended)

The app entry point (`server.js`) already contains:

```js
app.get(['/', '/landing'], (_req, res) =>
  res.sendFile(path.join(__dirname, 'views', 'landing.html')));
```

So publishing the landing page **is** deploying the app. If the add-ons are already deployed, the landing page is already live at your service root.

### A1. Deploy (or redeploy) the app

Follow the full runbook in `IT-ADMIN-DEPLOYMENT-GUIDE.md`. In brief:

**App Engine**
```bash
gcloud app deploy app.yaml
```

**Cloud Run**
```bash
gcloud run deploy classroom-quest-suite \
  --source . --region us-central1 --allow-unauthenticated
```

> `--allow-unauthenticated` controls whether the **web pages** are reachable; the app still protects every `/api/*` route with its own OAuth check, so this only exposes the public landing page and the sample-data demos. Keep it on if you want teachers to reach the page without a Cloud IAM prompt.

### A2. Verify

```bash
curl -s https://PROJECT_ID.uc.r.appspot.com/healthz        # -> ok
curl -sI https://PROJECT_ID.uc.r.appspot.com/ | head -n 1  # -> HTTP/2 200
```

Open the root URL in a browser. You should see the landing page, and every **Student demo** / **Teacher console** button should open the matching add-on in sample-data mode (the buttons use same-origin links like `/questboard?demo=1`).

### A3. Custom domain + HTTPS

**App Engine:**
```bash
gcloud app domain-mappings create quests.yourschool.edu
```
Then add the DNS records Google prints (an `A`/`AAAA` set, or a `CNAME` to `ghs.googlehosted.com`). App Engine provisions a managed SSL certificate automatically within an hour.

**Cloud Run:**
```bash
gcloud beta run domain-mappings create \
  --service classroom-quest-suite --domain quests.yourschool.edu --region us-central1
```
Add the printed DNS record; Cloud Run issues and renews the certificate automatically.

### A4. Done

The landing page is live at `https://quests.yourschool.edu/`. Because the demos share that origin, nothing else is needed. To update the page later, edit `views/landing.html` and redeploy (A1).

---

## Option B — Standalone static hosting

Use this only if the marketing page must live on a **different** domain than the add-on service (for example, the page is public at `explore.yourschool.edu` while the app is restricted). You will host the single `landing.html` file and point its demo buttons at the app's public domain.

### B1. Prepare the static file

The demo buttons are root-relative (`/questboard?demo=1`). On a separate origin they must become absolute URLs to the app. From the repo:

```bash
mkdir -p site
sed -E 's#(href|data-route)="(/(questboard|questmap|ecorealm|squadlock|storyquest|mathlevelup|charactercrew|dashboard)[^"]*)"#\1="https://quests.yourschool.edu\2"#g' \
  views/landing.html > site/index.html
```

This rewrites every demo link to `https://quests.yourschool.edu/...` while leaving the page anchors (`#demos`, `#faq`, …) untouched. The app's demo pages are served **without** authentication (only `/api/*` requires login), so these public links safely show sample data.

> The two links in the "For IT" section point to `docs/…md`. Those are for your team, not teachers; either remove them from the static copy or upload the two Markdown files alongside `index.html`.

### B2a. Publish with Firebase Hosting (simplest)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting        # choose the project; set "public directory" = site; single-page app = No
firebase deploy --only hosting
```

Add the custom domain in the Firebase console (**Hosting → Add custom domain → `explore.yourschool.edu`**), then add the `TXT` (verification) and `A` records it shows. Firebase provisions SSL and serves over its global CDN automatically. This is the lowest-effort path and usually stays within the free tier.

### B2b. Publish with a Cloud Storage bucket + HTTPS load balancer

Use this if your school standardizes on Cloud Storage + Cloud CDN rather than Firebase.

**1) Create the bucket and upload**
```bash
gcloud storage buckets create gs://explore-yourschool-edu --location=US --uniform-bucket-level-access
gcloud storage cp site/index.html gs://explore-yourschool-edu/index.html \
  --cache-control="public, max-age=300"
gcloud storage buckets update gs://explore-yourschool-edu --web-main-page-suffix=index.html
```

**2) Make the object readable by anyone**
```bash
gcloud storage buckets add-iam-policy-binding gs://explore-yourschool-edu \
  --member=allUsers --role=roles/storage.objectViewer
```

**3) Put it behind an external HTTPS load balancer with a managed certificate and CDN**
```bash
# reserve a static IP
gcloud compute addresses create explore-ip --global

# backend bucket with Cloud CDN
gcloud compute backend-buckets create explore-backend \
  --gcs-bucket-name=explore-yourschool-edu --enable-cdn

# url map -> target proxy
gcloud compute url-maps create explore-urlmap --default-backend-bucket=explore-backend

# managed SSL certificate for the domain
gcloud compute ssl-certificates create explore-cert \
  --domains=explore.yourschool.edu --global

gcloud compute target-https-proxies create explore-proxy \
  --url-map=explore-urlmap --ssl-certificates=explore-cert

# forwarding rule on 443
gcloud compute forwarding-rules create explore-fr \
  --address=explore-ip --global --target-https-proxy=explore-proxy --ports=443
```

**4) DNS.** Point `explore.yourschool.edu` at the reserved IP:
```bash
gcloud compute addresses describe explore-ip --global --format="value(address)"
# create an A record: explore.yourschool.edu -> that IP
```
The managed certificate goes `ACTIVE` within ~15–60 minutes after DNS resolves.

---

## Caching & updates

- **Set a short cache** on the HTML (`Cache-Control: public, max-age=300`) so edits appear quickly. The page has no separate JS/CSS files — everything is inline — so there is nothing else to version.
- **Option A update:** edit `views/landing.html`, redeploy the app (A1). Users see the change on next load.
- **Option B (Firebase) update:** re-run the `sed` from B1, then `firebase deploy --only hosting`.
- **Option B (bucket) update:** re-upload and invalidate the CDN:
  ```bash
  gcloud storage cp site/index.html gs://explore-yourschool-edu/index.html --cache-control="public, max-age=300"
  gcloud compute url-maps invalidate-cdn-cache explore-urlmap --path="/index.html"
  ```

## Rollback

- **Option A:** App Engine keeps every deployed version — `gcloud app versions list`, then `gcloud app services set-traffic default --splits=OLDER_VERSION=1`. Cloud Run: `gcloud run services update-traffic classroom-quest-suite --to-revisions=OLDER_REVISION=100`.
- **Option B (Firebase):** **Hosting → Release history → Rollback**.
- **Option B (bucket):** keep the previous `index.html`; re-upload it and invalidate the cache. Enabling **object versioning** on the bucket lets you restore a prior generation.

---

## Verification checklist

- [ ] `https://<domain>/` returns HTTP 200 and shows the landing page.
- [ ] The page loads over HTTPS with a valid certificate (no browser warning).
- [ ] Every **Student demo** and **Teacher console** button opens the correct add-on in sample-data mode.
- [ ] The page renders correctly on a phone (open it on a mobile device or use browser devtools).
- [ ] The "For IT" links resolve (Option A: they point at the repo docs; Option B: removed or uploaded).
- [ ] `healthz` still returns `ok` and the add-ons still load (you didn't disturb the app).

---

## Notes on safety and privacy

- The landing page is **public and contains no student data**. It is safe to expose on the open internet.
- The demo links use `?demo=1`, which renders **sample data only** and never touches a real roster or the Classroom API — these pages require no sign-in, which is why they can be linked publicly.
- Real add-on use (non-demo) still requires a signed-in school Google account, and every data API remains behind the app's OAuth check regardless of how the landing page is hosted.
- Serving the landing page from the app (Option A) means it inherits the app's `Content-Security-Policy: frame-ancestors …` header. That is harmless for a page that isn't itself embedded, so no change is required.
