/**
 * auth.js — Google OAuth 2.0 for Classroom Add-on iframes.
 *
 * Flow (per Google's add-on model):
 *  1. Classroom opens our iframe with query params:
 *     courseId, itemId, itemType, attachmentId (post-setup), login_hint, addOnToken.
 *  2. If we hold a refresh token for login_hint, we proceed silently.
 *  3. Otherwise we bounce through /auth/start in a popup (iframes cannot
 *     host the Google sign-in page), then return to the iframe.
 */
const { google } = require('googleapis');
const config = require('./config');
const store = require('./store');

function oauthClient() {
  return new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
}

/** Build the consent URL. login_hint pre-selects the student/teacher account. */
function authUrl(loginHint, state) {
  return oauthClient().generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: config.scopes,
    login_hint: loginHint || undefined,
    hd: config.allowedDomain || undefined,
    state,
  });
}

/** Express middleware: attach an authenticated client or redirect to sign-in. */
async function requireAuth(req, res, next) {
  const userId = req.session.userId || req.query.login_hint;
  const tokens = userId ? store.get(`tokens:${userId}`) : null;

  if (!tokens) {
    const state = Buffer.from(JSON.stringify({ returnTo: req.get('referer') || '/' })).toString('base64url');
    const url = authUrl(req.query.login_hint, state);
    // API calls get JSON so the iframe UI can render its own sign-in button;
    // page loads get a minimal "connect" page that pops the OAuth window
    // (Classroom add-on iframes must not top-navigate to Google sign-in).
    if (req.path.includes('/api/')) {
      return res.status(401).json({ error: 'auth_required', authUrl: url });
    }
    return res.status(200).send(connectPage(url));
  }

  const client = oauthClient();
  client.setCredentials(tokens);
  client.on('tokens', (t) => store.set(`tokens:${userId}`, { ...tokens, ...t }));

  req.googleAuth = client;
  req.userId = userId;
  next();
}

/** GET /auth/callback — exchange code, verify domain, persist tokens. */
async function handleCallback(req, res) {
  const { code, state } = req.query;
  const client = oauthClient();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  const oauth2 = google.oauth2({ version: 'v2', auth: client });
  const { data: profile } = await oauth2.userinfo.get();

  if (config.allowedDomain && profile.hd !== config.allowedDomain) {
    return res.status(403).send('Please sign in with your school account.');
  }

  store.set(`tokens:${profile.email}`, tokens);
  store.set(`profile:${profile.email}`, { name: profile.name, picture: profile.picture });
  req.session.userId = profile.email;

  let returnTo = '/';
  try {
    returnTo = JSON.parse(Buffer.from(state, 'base64url').toString()).returnTo || '/';
  } catch { /* keep default */ }

  // Close the popup and refresh the add-on iframe underneath it.
  res.send(`<script>
    if (window.opener) { window.opener.location.href = ${JSON.stringify(returnTo)}; window.close(); }
    else { location.href = ${JSON.stringify(returnTo)}; }
  </script>`);
}

function connectPage(url) {
  return `<!doctype html><meta charset="utf-8">
  <body style="font-family:system-ui;display:grid;place-items:center;height:90vh;background:#F4F6FB">
    <div style="text-align:center">
      <p style="color:#1B2333;font-size:15px">Connect your school Google account to continue.</p>
      <button style="background:#2F6FED;color:#fff;border:0;border-radius:8px;padding:10px 20px;font-size:15px;cursor:pointer"
        onclick="window.open('${url.replace(/'/g, '')}','auth','width=480,height=640')">Sign in with Google</button>
    </div>
  </body>`;
}

module.exports = { requireAuth, handleCallback, oauthClient };
