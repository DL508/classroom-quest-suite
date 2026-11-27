# Inclusive Design for Neurodivergent Students

**Audience:** Teachers, special-education coordinators, and IT administrators.
**Scope:** How the Classroom Quest Suite supports students with ADHD, autism, dyslexia, executive-function differences, and motor differences — what is built in, what teachers control, and the research each decision rests on.

The suite treats inclusive design as a default, not an add-on: every feature below is available in every add-on, requires no separate login, and needs no teacher configuration unless noted. Nothing here singles a student out — accommodations are either universal (on for everyone) or self-selected privately by the student.

---

## 1. What students get, everywhere

### An always-visible "next step"
Each student view opens with one plainly stated next action — the active chapter's first task in Story Quest Studio, the first open skill (or a recovery skill) in Math Level-Up Engine, today's habit or a short reflection in Character & Crew, and the next quest node in QuestBoard. Students never have to infer what to do from a dashboard.
*Why:* UDL 3.0 asks designers to clarify the meaning and purpose of goals (checkpoint 8.1) and to scaffold lower-level steps so they demand less executive processing (Strategy Development guideline). A single visible next step is the most direct form of both.

### Streaks that forgive a missed day
A practice or habit streak continues across one missed calendar day; it resets only after two consecutive missed days. This is enforced in the shared engine, so it applies identically in Math Level-Up Engine and Character & Crew.
*Why:* All-or-nothing streaks turn one bad day into a reason to quit — a well-documented failure mode for students with ADHD, for whom motivation is highly sensitive to reward contingencies. UDL 8.5 calls for action-oriented, mastery-focused feedback rather than punishment. Reviews of gamified learning also warn that extrinsic-reward designs produce short-term gains that fade with overexposure (Ratinho & Martins, 2023); forgiving streaks lean toward sustained habit rather than fragile compliance.

### Optional timers
Squad-Lock's battle timer is a display, not an enforcement mechanism, and a teacher can set it to **0 (untimed)** when creating a battle. No other add-on imposes a time limit.
*Why:* WCAG 2.2 requires that any time limit be adjustable or removable (2.2.1 Timing Adjustable, Level A) and treats "no timing" as the enhanced target (2.2.3). Extended time is the single most common 504/IEP accommodation; an untimed mode honours it without a per-student workaround.

### Chunked quests as executive-function scaffolds
QuestBoard's quest builder breaks a unit into short, ordered nodes; Story Quest Studio does the same with chapters and tasks; Math Level-Up Engine unlocks one skill cluster at a time. Progress bars and level rings make "how far along am I" visible without reading.
*Why:* UDL's Strategy Development guideline recommends scaffolding higher-level executive skills — planning, sequencing, monitoring progress — rather than assuming them. In the autism literature, gamified digital interventions show a significant pooled benefit for executive functions across randomized trials (Liu et al., 2025), with immediate feedback and clear goal structure proposed as the mechanism.

### Private progress, no public ranking
There are no leaderboards anywhere in the suite. Mastery detail is visible only to the student and teacher; Character & Crew reflections are visible only to the student and advisor and are never included in any class-level payload. The only ranking is crew-versus-crew in Character & Crew — teams, never individuals.
*Why:* UDL 7.4 asks designers to address threats and distractions; public comparison is a threat for many students, and especially for neurodivergent students who may already feel singled out.

---

## 2. Access options (student-controlled)

Every view carries an **Access options** button (bottom-left, 44 px, keyboard-reachable). Choices are saved on the device and applied before the page paints, so nothing flashes. No account, no teacher setup.

| Option | What it does | Standard / evidence |
|---|---|---|
| **Bigger buttons** | Every control becomes at least 44 × 44 CSS px with generous spacing | Exceeds WCAG 2.2 SC 2.5.8 Target Size (Minimum, AA: 24 px); meets 2.5.5 Target Size (Enhanced, AAA: 44 px). Small, tightly packed targets disproportionately raise error rates for users with tremor or limited dexterity. |
| **Reduce motion** | Disables confetti, transitions, and animations; also switches on automatically when the device's *prefers-reduced-motion* setting is on | WCAG 2.2 SC 2.3.3 Animation from Interactions; 2.2.2 Pause, Stop, Hide. Reduces vestibular and sensory load. |
| **Easier reading** | Switches to Atkinson Hyperlegible (a sans-serif, roman, high-distinction typeface), enlarges text ~8%, widens letter/word spacing and line height, removes italics | Eye-tracking studies with readers with dyslexia found sans-serif, roman, and monospaced fonts read faster and italics slowest (Rello & Baeza-Yates, 2013, 2016), and that larger sizes and wider spacing speed reading (Rello & Baeza-Yates, 2017). Spacing stays within the range WCAG 2.2 SC 1.4.12 requires layouts to tolerate. |
| **Calm mode** | Softens colour saturation and removes celebration effects while keeping the feedback message | UDL 7.4 (address distractions); supports students with sensory sensitivities without removing information. |

Baseline (always on, not toggles): visible keyboard focus on every control; every interactive element is a real `<button>` or link, so screen readers and keyboards work — including Character & Crew habit chips and Squad-Lock's puzzle pieces, which were converted from non-focusable elements.

---

## 3. Motor accessibility

Some students in a mainstream grade 6–8 classroom have motor differences from conditions such as cerebral palsy or pediatric stroke — reduced fine-motor precision, one-handed use, or fatigue. The suite supports them through the same universal choices: bigger targets, no drag-and-drop required for any student task (QuestBoard's drag-and-drop builder is teacher-side only), no simultaneous inputs, no hover-only information, and no time pressure.

> **Scope note.** The pediatric references below (Novak et al., 2020; Gordon et al., 2011, 2022) are cited only to describe this student population and the value of task-oriented, high-repetition practice in motor learning. They are clinical rehabilitation studies and do **not** evaluate software interfaces; the interface decisions rest on WCAG 2.2 and the usability literature above.

---

## 4. Aligning XP rules with IEP and 504 plans

XP rules in QuestBoard are class-wide. The goal is to make the default rules accommodation-friendly so no student needs a visibly different rule set.

- **Weight effort at least as heavily as first-try accuracy.** Keep *revision* and *persistence* XP at or above *completion* XP. A student who revises three times has done the work the standard asks for.
- **Treat on-time as a bonus, never a penalty.** A late submission still earns full completion XP; only the on-time bonus is missed. This matches extended-deadline accommodations without a per-student exception.
- **Use the recovery path, not a lower ceiling.** In Math Level-Up Engine, assign the *support* path for pacing, but let every student reach every skill; a missed boss opens recovery practice automatically and mastering through it earns the Comeback badge.
- **Set Squad-Lock timers to 0** for classes or sessions where extended time applies. Untimed is announced neutrally ("take the time you need"), not flagged as an accommodation.
- **Point students to Access options** at the start of a unit — once, for the whole class, so choosing it carries no stigma.
- **Read flags as prompts, not verdicts.** Intervention flags ("hasn't revised yet", "streak lapsed") are visible only to the teacher and are written as conversation starters.

Nothing in the suite stores, displays, or infers disability status. Accommodations are behaviours of the interface, not labels on the student.

---

## 5. Mapping to CAST UDL Guidelines 3.0

| UDL guideline / checkpoint | Where it shows up |
|---|---|
| 7.1 Optimize choice and autonomy | Access options; avatar/theme choice; path choice in Math |
| 7.3 Nurture joy and play | Themed worlds, badges, celebrations (all optional via calm mode) |
| 7.4 Address biases, threats, and distractions | No leaderboards; private mastery and reflections; calm mode |
| 8.1 Clarify the meaning and purpose of goals | Always-visible next step; quest nodes with plain titles |
| 8.2 Optimize challenge and support | Support / core / advanced paths; recovery path; chapter unlocks |
| 8.3 Foster collaboration and interdependence | EcoRealm, Squad-Lock, book-group quests, crews and missions |
| 8.5 Offer action-oriented feedback | Immediate XP messages; growth bonus; forgiving streaks |
| Executive Function — Strategy Development | Chunked quests; visible progress; one-step-at-a-time unlocks |
| Executive Function — Emotional Capacity (9.3) | Private reflections and goal check-ins in Character & Crew |

---

## 6. Known limits and what to watch

- The evidence base for gamified digital tools with neurodivergent learners is promising but still young: the autism meta-analysis rates most outcomes as low-certainty evidence and calls for larger trials (Liu et al., 2025); reviews of gamified learning note motivation can decline with overexposure (Ratinho & Martins, 2023). Treat the suite as a support for good teaching, not a substitute for it, and watch for students for whom the game layer becomes noise — calm mode and reduced motion exist for exactly that case.
- Access options are stored per device. A student who switches Chromebooks will need to re-select them (a one-tap action). Server-side persistence tied to the student's account is a reasonable next step.
- Easier-reading mode changes typography and spacing; it does not read text aloud. Pair it with the read-aloud tools already in Chromebooks/Google Classroom where a student needs them.

---

## References

CAST. (2024). *Universal Design for Learning Guidelines version 3.0*. Lynnfield, MA: Author. https://udlguidelines.cast.org/

Bryant, B. R., Sisk, M. R., & McGuire, J. F. (2024). Efficacy of gamified digital mental health interventions for pediatric mental health conditions: A systematic review and meta-analysis. *JAMA Pediatrics, 178*(11), 1136–1146. https://doi.org/10.1001/jamapediatrics.2024.3139

Gordon, A. M., Hung, Y.-C., Brandao, M., et al. (2011). Bimanual training and constraint-induced movement therapy in children with hemiplegic cerebral palsy: A randomized trial. *Neurorehabilitation and Neural Repair, 25*(8), 692–702.

Gordon, A. M., Ramey, S. L., & Fuchs, H. M. (2022). Neuromotor rehabilitation interventions after pediatric stroke: A focused review. *Journal of Pediatric Rehabilitation Medicine*.

Liu, Y., Ma, C., Zhang, M., Ma, X., Liu, T., Jia, F., & Du, L. (2025). Efficacy of gamified digital health interventions for children and adolescents with autism spectrum disorder: A systematic review and meta-analysis. *Child and Adolescent Psychiatry and Mental Health, 20*, 3. https://doi.org/10.1186/s13034-025-01009-w

Novak, I., Morgan, C., Fahey, M., et al. (2020). State of the evidence traffic lights 2019: Systematic review of interventions for preventing and treating children with cerebral palsy. *Current Neurology and Neuroscience Reports, 20*, 3.

Oh, S., Choi, J., Han, D. H., & Kim, E. (2024). Effects of game-based digital therapeutics on attention deficit hyperactivity disorder in children and adolescents as assessed by parents or teachers: A systematic review and meta-analysis. *European Child & Adolescent Psychiatry, 33*(2), 481–493. https://doi.org/10.1007/s00787-023-02174-z

Ratinho, E., & Martins, C. (2023). The role of gamified learning strategies in student's motivation in high school and higher education: A systematic review. *Heliyon*. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10448467/

Rello, L., & Baeza-Yates, R. (2013). Good fonts for dyslexia. In *Proceedings of the 15th International ACM SIGACCESS Conference on Computers and Accessibility (ASSETS '13)*, Article 14. https://doi.org/10.1145/2513383.2513447

Rello, L., & Baeza-Yates, R. (2016). The effect of font type on screen readability by people with dyslexia. *ACM Transactions on Accessible Computing, 8*(4), Article 15. https://doi.org/10.1145/2897736

Rello, L., & Baeza-Yates, R. (2017). How to present more readable text for people with dyslexia. *Universal Access in the Information Society, 16*, 29–49.

W3C. (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation. https://www.w3.org/TR/WCAG22/ — see Understanding documents for SC 1.4.12, 2.2.1, 2.2.3, 2.3.3, 2.5.5, 2.5.7, 2.5.8 at https://www.w3.org/WAI/WCAG22/Understanding/

*Every reference above was verified against its publisher or an indexed record before inclusion. The earlier-supplied references on Parkinson's disease, functional neurological disorder, brain stimulation, and the gut–brain axis were reviewed and deliberately not used: they do not address students, learning, or interface design.*
