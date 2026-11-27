require('dotenv').config();

module.exports = {
  port: process.env.PORT || 8080,
  baseUrl: process.env.APP_BASE_URL || 'http://localhost:8080',
  sessionSecret: process.env.SESSION_SECRET || 'dev-only-secret',
  allowedDomain: process.env.ALLOWED_DOMAIN || null,

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI,
  },

  // OAuth scopes. Keep this list in sync with the Google Workspace
  // Marketplace SDK "App Configuration" screen — they must match exactly
  // or domain install will fail with a scope mismatch error.
  scopes: [
    'openid',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
    // Add-on iframe context (teacher + student)
    'https://www.googleapis.com/auth/classroom.addons.teacher',
    'https://www.googleapis.com/auth/classroom.addons.student',
    // Roster: squad formation + dashboard name resolution
    'https://www.googleapis.com/auth/classroom.rosters.readonly',
    // Read submission state to unlock QuestMap nodes and feed EcoRealm
    'https://www.googleapis.com/auth/classroom.student-submissions.students.readonly',
    // Course list for the teacher dashboard course picker
    'https://www.googleapis.com/auth/classroom.courses.readonly',
  ],

  questmap: {
    unlockThreshold: Number(process.env.QUESTMAP_UNLOCK_THRESHOLD || 80),
  },
};
