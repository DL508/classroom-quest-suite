/**
 * QuestMap — "Guided Autonomy" skill trees for grades 6–8.
 *
 * Teachers chain 3–5 existing Classroom assignments/Forms into a visual
 * micro-quest. A node unlocks only when the Classroom API confirms the
 * previous node's grade meets the threshold (default 80%). The final node
 * splits into 2–3 mastery paths (Scribe / Architect / Orator); whichever
 * path the student completes passes its grade back to the gradebook.
 */
const express = require('express');
const path = require('path');
const store = require('../store');
const config = require('../config');
const cls = require('../classroom');
const { requireAuth } = require('../auth');

const router = express.Router();
const key = (c, a) => `questmap:${c}:${a}`;

/** Serve the single-page iframe UI (switches on ?view=setup|teacher|student|review). */
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', '..', 'views', 'questmap.html'));
});

/** Attachment Setup: teacher posts the quest graph; we register the attachment. */
router.post('/api/setup', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, addOnToken, quest } = req.body;
    // quest = { title, threshold, nodes:[{courseWorkId, label, icon}], paths:[{id,label,icon,courseWorkId,maxPoints}] }
    const attachment = await cls.createAttachment(req.googleAuth, {
      courseId,
      itemId,
      addOnToken,
      title: `QuestMap: ${quest.title}`,
      path: 'questmap',
      maxPoints: quest.paths?.[0]?.maxPoints || 100,
    });
    store.set(key(courseId, attachment.id), {
      quest,
      threshold: quest.threshold || config.questmap.unlockThreshold,
      progress: {}, // userId -> { unlocked:[], chosenPath, completedAt }
    });
    res.json({ ok: true, attachmentId: attachment.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** Student/teacher state: compute unlocked nodes live from Classroom grades. */
router.get('/api/state', requireAuth, async (req, res) => {
  try {
    const { courseId, itemId, attachmentId } = req.query;
    const ctx = await cls.getAddOnContext(req.googleAuth, courseId, itemId);
    const data = store.get(key(courseId, attachmentId));
    if (!data) return res.status(404).json({ error: 'Quest not found' });

    const isTeacher = Boolean(ctx.teacherContext);
    if (isTeacher) {
      return res.json({ role: 'teacher', quest: data.quest, threshold: data.threshold, progress: data.progress });
    }

    // Student: check each node's grade to compute the unlock frontier.
    const nodes = [];
    let frontierOpen = true;
    for (const node of data.quest.nodes) {
      let pct = null;
      const subs = await cls.listSubmissions(req.googleAuth, courseId, node.courseWorkId, 'me');
      const sub = subs[0];
      if (sub?.assignedGrade != null && sub.courseWorkMaxPoints) {
        pct = Math.round((sub.assignedGrade / sub.courseWorkMaxPoints) * 100);
      } else if (sub?.draftGrade != null) {
        pct = null; // graded but not returned yet — stays locked, shows "awaiting grade"
      }
      const passed = pct != null && pct >= data.threshold;
      nodes.push({
        ...node,
        unlocked: frontierOpen,
        pct,
        passed,
        state: !frontierOpen ? 'locked' : passed ? 'complete' : sub?.state === 'TURNED_IN' ? 'awaiting' : 'active',
      });
      frontierOpen = frontierOpen && passed;
    }

    const prog = data.progress[req.userId] || {};
    res.json({
      role: 'student',
      title: data.quest.title,
      threshold: data.threshold,
      nodes,
      paths: data.quest.paths,
      pathsUnlocked: frontierOpen,
      chosenPath: prog.chosenPath || null,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/** Student locks in a mastery path (Scribe / Architect / Orator). */
router.post('/api/choose-path', requireAuth, express.json(), async (req, res) => {
  const { courseId, attachmentId, pathId } = req.body;
  const data = store.get(key(courseId, attachmentId));
  if (!data) return res.status(404).json({ error: 'Quest not found' });
  data.progress[req.userId] = { ...(data.progress[req.userId] || {}), chosenPath: pathId, chosenAt: Date.now() };
  store.set(key(courseId, attachmentId), data);
  res.json({ ok: true });
});

/**
 * Teacher (or a Forms trigger via Apps Script webhook) marks the chosen
 * path complete; we pass the grade back onto this attachment's submission.
 */
router.post('/api/complete', requireAuth, express.json(), async (req, res) => {
  try {
    const { courseId, itemId, attachmentId, submissionId, points } = req.body;
    await cls.passBackGrade(req.googleAuth, { courseId, itemId, attachmentId, submissionId, points });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
