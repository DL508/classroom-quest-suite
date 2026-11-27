# Replacing the illustrations with real screenshots

The images in `docs/images/` (`banner.png` and the `screenshot-*.png` files)
are **polished illustrations** that represent the real screens. You can swap in
actual screenshots at any time — the README will pick them up automatically as
long as you keep the same file names.

## Capture real screenshots (5 minutes)
1. Run the suite locally or open the demo files:
   - `npm start`, then visit `http://localhost:8080/questboard?demo=1` (and `?view=teacher` variants), **or**
   - open the files in `demo/` directly in your browser.
2. Use your OS screenshot tool to capture each screen:
   - `screenshot-student.png` — a student add-on view (e.g. QuestBoard `?demo=1`).
   - `screenshot-teacher.png` — a teacher console (e.g. `questboard-teacher-console-demo.html`).
   - `screenshot-subjects.png` — one of the subject worlds (Story Quest / Math Level-Up / Character & Crew).
3. (Optional) `banner.png` — a wide hero image (~1280×420) if you want to replace the generated banner.
4. Save them into `docs/images/` with those exact names, overwriting the placeholders.
5. Commit and push. The README and the repo’s Pages demo update automatically.

> Tip: capture at 2× (Retina) for crisp images, and avoid including any real
> student names or data — use the `?demo=1` sample data, which is fictional.
