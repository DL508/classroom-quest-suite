/**
 * Classroom Quest Suite — server entry point.
 *
 * Route map (these URIs go into the Google Workspace Marketplace SDK
 * add-on configuration — see docs/IT-ADMIN-DEPLOYMENT-GUIDE.md):
 *
 *   /questboard  QuestBoard progression layer — student dashboard (attachment)
 *                + /builder teacher console (drag-drop quests, XP/badge rules,
 *                auto-award, class progress, intervention flags, team goals)
 *   /questmap    Attachment Setup / Teacher View / Student View / Work Review
 *   /ecorealm    Persistent class-world attachment
 *   /squadlock   Boss-battle attachment
 *   /dashboard   Teacher web dashboard (outside the iframe)
 *   /            Public teacher landing page (marketing + demo links)
 *   /auth/*      OAuth 2.0
 *   /healthz     Uptime probe for App Engine / Cloud Run
 */
const express = require('express');
const session = require('express-session');
const path = require('path');
const config = require('./src/config');
const { handleCallback } = require('./src/auth');

const app = express();
app.set('trust proxy', 1);

// Classroom embeds our pages in an iframe — the frame-ancestors directive
// below is REQUIRED or Classroom will show a blank frame.
app.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "frame-ancestors 'self' https://classroom.google.com https://*.google.com"
  );
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none', // required for cookies inside the Classroom iframe
      httpOnly: true,
      maxAge: 8 * 3600000,
    },
  })
);

app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/docs', express.static(path.join(__dirname, 'docs')));   // teacher/IT guides linked from the UI

// OAuth
app.get('/auth/callback', handleCallback);

// Add-ons + dashboard
app.use('/questboard', require('./src/addons/questboard'));
app.use('/storyquest', require('./src/addons/storyquest'));
app.use('/mathlevelup', require('./src/addons/mathlevelup'));
app.use('/charactercrew', require('./src/addons/charactercrew'));
app.use('/questmap', require('./src/addons/questmap'));
app.use('/ecorealm', require('./src/addons/ecorealm'));
app.use('/squadlock', require('./src/addons/squadlock'));
app.use('/dashboard', require('./src/dashboard'));

app.get('/healthz', (_req, res) => res.send('ok'));
app.get(['/', '/landing'], (_req, res) =>
  res.sendFile(path.join(__dirname, 'views', 'landing.html')));

app.listen(config.port, () => {
  console.log(`Classroom Quest Suite listening on :${config.port}`);
  console.log(`Base URL: ${config.baseUrl}`);
});
