/**
 * classroom.js — thin wrapper around the Classroom Add-ons API surface
 * this suite uses. Keeping every Google call in one file makes API
 * version bumps and scope audits trivial for the IT admin.
 */
const { google } = require('googleapis');

function client(auth) {
  return google.classroom({ version: 'v1', auth });
}

/**
 * Resolve who is opening the iframe. Classroom's addOnContext tells us
 * whether the signed-in user is the teacher or a student for this post,
 * so we never trust a ?role= query param.
 */
async function getAddOnContext(auth, courseId, itemId) {
  const res = await client(auth).courses.courseWork.getAddOnContext({
    courseId,
    itemId,
  });
  return res.data; // { courseId, postId, studentContext? , teacherContext? }
}

/**
 * Create the add-on attachment on a piece of coursework during the
 * Attachment Setup flow. maxPoints enables grade passback.
 */
async function createAttachment(auth, { courseId, itemId, addOnToken, title, path, maxPoints }) {
  const base = process.env.APP_BASE_URL;
  const q = 'courseId={courseId}&itemId={itemId}&itemType={itemType}&attachmentId={attachmentId}';
  const res = await client(auth).courses.courseWork.addOnAttachments.create({
    courseId,
    itemId,
    addOnToken,
    requestBody: {
      title,
      teacherViewUri:       { uri: `${base}/${path}?view=teacher&${q}` },
      studentViewUri:       { uri: `${base}/${path}?view=student&${q}` },
      studentWorkReviewUri: { uri: `${base}/${path}?view=review&${q}&submissionId={submissionId}` },
      maxPoints: maxPoints ?? undefined,
    },
  });
  return res.data;
}

/**
 * Grade passback: write a point value onto the student's submission for
 * this attachment. Classroom syncs it into the teacher's gradebook as a
 * draft grade the teacher can review before returning.
 */
async function passBackGrade(auth, { courseId, itemId, attachmentId, submissionId, points }) {
  const res = await client(auth)
    .courses.courseWork.addOnAttachments.studentSubmissions.patch({
      courseId,
      itemId,
      attachmentId,
      submissionId,
      updateMask: 'pointsEarned',
      requestBody: { pointsEarned: points },
    });
  return res.data;
}

/** Full student roster — used by Squad-Lock team formation and the dashboard. */
async function listStudents(auth, courseId) {
  const students = [];
  let pageToken;
  do {
    const res = await client(auth).courses.students.list({ courseId, pageSize: 100, pageToken });
    (res.data.students || []).forEach((s) =>
      students.push({ userId: s.userId, name: s.profile?.name?.fullName || 'Student' })
    );
    pageToken = res.data.nextPageToken;
  } while (pageToken);
  return students;
}

/** Coursework list + submission states — powers QuestMap unlocking and EcoRealm resources. */
async function listCourseWork(auth, courseId) {
  const res = await client(auth).courses.courseWork.list({ courseId, pageSize: 200 });
  return res.data.courseWork || [];
}

async function listSubmissions(auth, courseId, courseWorkId, userId = '-') {
  const res = await client(auth).courses.courseWork.studentSubmissions.list({
    courseId,
    courseWorkId,
    userId, // '-' = all students (teacher only); specific id for a student
    pageSize: 200,
  });
  return res.data.studentSubmissions || [];
}

/** Teacher's course list for the dashboard picker. */
async function listCourses(auth) {
  const res = await client(auth).courses.list({ teacherId: 'me', courseStates: ['ACTIVE'] });
  return res.data.courses || [];
}

module.exports = {
  getAddOnContext,
  createAttachment,
  passBackGrade,
  listStudents,
  listCourseWork,
  listSubmissions,
  listCourses,
};
