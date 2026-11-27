# Security Policy

## Reporting a vulnerability
Please **do not** open a public issue for security problems. Instead, use
**GitHub → Security → Report a vulnerability** (private advisory) on this
repository, or email the maintainer listed in the repository profile.
We aim to acknowledge reports within a few days.

## Handling student data
This project is built for K–12 use and is designed to run inside a school's
**own** Google Cloud project and Google Workspace for Education tenant.

- No public leaderboards; individual mastery is private to each student.
- Advisory reflections are returned only to the owning student and are never
  included in any class-facing response.
- The app requests the minimum Google OAuth scopes needed (see `src/config.js`).
- Do not commit secrets. Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  and `SESSION_SECRET` as environment variables (or Google Secret Manager).
- Operators are responsible for FERPA/COPPA compliance in their deployment.
