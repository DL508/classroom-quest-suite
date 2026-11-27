# Contributing

Thanks for helping make classrooms more motivating! Contributions from
teachers, students, parents, and developers are all welcome — you do **not**
need to be a programmer to help (feedback, docs, translations, and classroom
testing are hugely valuable).

## Ways to contribute
- **Report a bug** or **request a feature** via the issue templates.
- **Improve the docs** (the setup guides in `docs/` are meant for non-technical admins).
- **Test it with a class** and tell us what worked and what didn't.
- **Write code** — see local setup below.

## Design principles (please keep these)
This project makes deliberate choices. PRs that break them are unlikely to merge:
- **No leaderboards / no public ranking of individuals.** The only ranking is team-vs-team.
- **Private by default.** Student mastery and advisory reflections never appear in class views.
- **Effort over speed.** Revising, persisting, and helping peers earn as much as first-try accuracy.
- **Accessible.** Keep everything keyboard-reachable, honor reduced motion, and don't regress the Access options. See `docs/INCLUSIVE-DESIGN.md`.

## Local setup
```bash
git clone https://github.com/YOUR-USERNAME/classroom-quest-suite.git
cd classroom-quest-suite
npm install
npm start
# open http://localhost:8080/              (landing page)
#      http://localhost:8080/questboard?demo=1   (add ?demo=1 to any add-on for sample data)
npm test                                   # runs the smoke test
```
No Google credentials are needed to work on the UI — `?demo=1` renders every
view with sample data. Credentials are only needed for live Classroom calls.

## Project layout
```
server.js            Express app: routes, security headers, static files
src/                 engine, progression, OAuth, Classroom API wrappers, add-on routers
views/               one HTML file per add-on (student + teacher), plus landing & dashboard
public/a11y.js       shared Access options (accessibility) layer
demo/                static build of the landing + demos used by GitHub Pages
docs/                setup/deployment guides and images
test/smoke.js        CI smoke test (no network required)
```

## Pull requests
- Branch from `main`, keep PRs focused, and make sure `npm test` passes.
- Never include secrets or real student data (not even in screenshots).
- By contributing, you agree your contributions are licensed under the MIT License.
