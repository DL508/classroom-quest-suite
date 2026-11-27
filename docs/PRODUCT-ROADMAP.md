# QuestBoard — Product Roadmap

*A gamification layer for Google Classroom that fills real gaps for K-12 teachers and students*

---

## 1. The opportunity

Google Classroom already does the heavy lifting for K-12: it hosts assignments, quiz assignments, questions, materials, and announcements; it supports third-party **add-ons** that attach directly to that work; it handles **grade passback**; and its **practice sets** deliver adaptive hints and real-time feedback with celebratory moments like confetti. What Classroom does *not* ship is a motivation and progression system — the XP, badges, quests, and mastery tracking that keep middle-school students engaged over a whole unit.

That gap is where QuestBoard lives. The design rule is simple and it shapes every decision below: **layer on top of Classroom's existing workflow; never replace it.** Teachers keep grading where they grade. Students keep turning work in where they turn it in. QuestBoard reads the events those workflows already produce and turns them into visible, motivating progress.

A second rule follows from the first: **reduce teacher work, don't add a platform to manage.** One of the pain points Google itself calls out is that grading and feedback are time-consuming across tools. A gamification layer that makes teachers hand-award points student by student would make that worse. QuestBoard's auto-award engine reads posted grades and rubric scores and applies the teacher's rules automatically.

---

## 2. Why not a leaderboard

The obvious gamification move — a class leaderboard — is the wrong one for grades 6-8. Ranking rewards speed and top scores, exposes struggling students, and demotivates exactly the students who most need encouragement. QuestBoard deliberately avoids it. Instead the model rewards **effort and improvement**:

- XP is earned for completion, on-time submission, revision, collaboration, and reaching mastery — not for being first or highest.
- Mastery progress is **private to each student**. Only the learner sees their own skill bars.
- Where the design wants shared momentum, it uses **cooperative class goals** that the whole group advances together, so class culture pulls everyone up rather than sorting them.

This mirrors what already works in Classroom's practice sets: progress feels like advancement in manageable steps, and success is celebrated, without turning the room into a contest.

---

## 3. The concept

QuestBoard adds XP, levels, badges, quest chains, and mastery tracking directly inside Google Classroom. It attaches to the same item types Classroom already supports for add-ons, so teachers keep Classroom as the hub while the add-on supplies motivation, progression, and student-facing rewards.

**Core features**

- **XP** for completion, revision, collaboration, and growth — effort and improvement, not speed.
- **Level progression** tied to units or standards, with a gentle early curve so every student gets on the board fast.
- **Badges** for both academic milestones (first mastery, skill collector, comeback) and behavior milestones (on-time streaks, helping a classmate, team player).
- **Quest chains** that wrap existing assignments into locked/unlocked step sequences, where a step opens once the prior step reaches mastery.
- **A student dashboard** showing level, XP-to-next, earned and upcoming badges, current quests, a private mastery view, and shared class goals.

---

## 4. Teacher experience

A teacher builds a quest from work they already have, then decides what earns points and badges — for example, XP for on-time submission, revision quality, peer feedback, or mastery on a practice set. Because Classroom's practice sets already provide the adaptive instruction, QuestBoard's job is only to sit on top and reward the outcomes.

The teacher console includes:

- **A drag-and-drop quest builder.** Create a quest, add steps, drag to reorder, tag each step with the Classroom item type it wraps (assignment, quiz assignment, question, material, announcement), and set the XP each step is worth.
- **Badge and XP rules.** Per-class control over how much each behavior is worth and which rules are active.
- **Auto-award from grades and rubric scores.** Point QuestBoard at a graded item; it reads each student's grade, applies the rules, and awards XP and mastery in one pass. Nothing in the gradebook changes.
- **Class and group progress views.** See the whole roster, or group students by level band (getting started / building / soaring) to plan support.
- **Intervention flags.** Automatic surfacing of students who have gone quiet, are active but haven't reached mastery, or whose on-time streak just broke — the earliest, cheapest moment to check in.

The throughline: every feature either saves the teacher a manual step or points them at the one student who needs them next.

---

## 5. Student experience

Students open a clean, game-like dashboard inside Classroom: level ring, XP bar to the next level, earned badges alongside greyed-out ones still to unlock, current quests with clear next steps, and instant feedback when they complete something — a celebratory toast and confetti in the same spirit as practice sets, tuned so progress is visible without making anyone feel exposed or punished.

The student design includes:

- **A personal progress map** — level, XP, and the quest steps ahead.
- **Friendly achievement messages** — encouraging, effort-focused, never comparative.
- **Optional avatars and class themes** — a small dose of ownership and identity.
- **A private mastery view** — per-skill progress only the student sees, so sensitive progress is never on display.
- **Cooperative team goals** — shared targets the whole class advances together.

For grades 6-8 this matters because motivation works best when progress is broken into small, reachable steps, and when learning feels like advancement rather than compliance.

---

## 6. Roadmap: Now / Next / Later

### Now — shipped in this build
- QuestBoard add-on attaching alongside the existing quest games, on all supported Classroom item types.
- Cross-cutting progression engine: XP, a level curve with titles, and a two-family badge catalog (academic + behavior).
- Student dashboard: level ring, XP bar, badge grid (earned + locked), next-up unlocks, private mastery bars, cooperative class goals, avatar/theme customization, and confetti-backed instant feedback.
- Teacher console: drag-and-drop quest builder, editable XP/badge rules, auto-award from grades (with mastery threshold and a growth bonus for improved revisions), class + group-by-level progress views, intervention flags, and team-goal management.
- Auto-award endpoint that walks graded submissions and applies rules class-wide in one action.
- File-backed storage behind a small interface, ready to swap for Firestore.

### Next — the following term
- **Rubric-criterion awarding.** Map individual rubric criteria to specific badges and mastery standards (adds the Classroom rubrics read scope).
- **Standards catalog + auto-tagging.** Pull a district standards set so mastery attaches to real standard codes without hand-typing, and level progression can be tied to units automatically.
- **Deeper practice-set signals.** Read practice-set attempt data (hints used, retries) to reward persistence, not just the final score.
- **Teacher badge authoring.** Let teachers define custom badges with their own criteria in the console.
- **Guardian-visible summaries.** An opt-in, effort-focused progress summary surfaced through Classroom's existing guardian email, never a ranking.

### Later — the platform bets
- **Cross-class and cross-year progression** so a student's level and mastery follow them, with appropriate privacy controls.
- **Firestore + multi-tenant scale** for district-wide deployment beyond a single pilot instance.
- **Analytics for coaches and admins**: aggregate mastery and engagement trends by class or standard, always de-identified for students.
- **Accessibility + localization pass** to WCAG AA, including reduced-motion alternatives to the celebration animations.
- **Interoperability** with LTI and other SIS/LMS environments so the progression layer isn't Classroom-only.

---

## 7. How the pieces fit together

The existing quest games become *sources of events* that feed the same progression engine:

- **QuestMap** skill-tree completions and mastery-path choices award completion and mastery XP.
- **EcoRealm** cooperative wins map naturally onto QuestBoard's team goals.
- **Squad-Lock** boss victories award battle XP and the Boss Slayer / Perfect Landing badges.

So QuestBoard isn't a fourth silo bolted on — it's the connective layer that lets XP, badges, levels, and mastery span everything a class already does inside Classroom.

---

## 8. Guardrails that ship with the product

- **Privacy of progress.** Mastery is per-student and private; team goals are the only shared surface, and they show collective progress, not individuals.
- **No ranking, anywhere student-facing.** Teacher views can sort for planning; students never see a leaderboard.
- **Grades stay canonical.** QuestBoard reads grades and writes XP; it never overwrites a grade. Passback remains a draft the teacher returns.
- **COPPA/FERPA posture.** The school acts as consent agent; data is minimized to what progression needs, and a year-end purge is documented in the IT deployment guide.

---

## References

- Google for Developers — *Google Classroom add-ons* overview and attachment types: https://developers.google.com/workspace/classroom/add-ons
- Google Workspace Admin / Classroom Help — add-ons, licensing, and grading: https://support.google.com/edu/classroom
- The Keyword (Google) — *Introducing practice sets*, adaptive feedback and real-time celebration: https://blog.google/outreach-initiatives/education/introducing-practice-sets/
- Session for the ecosystem, licensing, and developer resources: [Google I/O: Building Education Apps with Google](https://www.youtube.com/watch?v=feAahFti-BA)

*Deployment specifics — GCP setup, Marketplace SDK configuration, OU-scoped install, and the COPPA/FERPA checklist — are in `docs/IT-ADMIN-DEPLOYMENT-GUIDE.md`.*
