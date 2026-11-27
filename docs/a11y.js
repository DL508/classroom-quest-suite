/**
 * a11y.js — Inclusive-design layer shared by every add-on view.
 *
 * Injects an "Access options" control that lets a student (or teacher) turn on:
 *   • Bigger targets      — 44×44 CSS px minimum on every control (WCAG 2.5.5 Enhanced;
 *                            exceeds the 24 px floor of 2.2's 2.5.8 Target Size Minimum)
 *   • Reduce motion       — no confetti, no transitions/animations (2.3.3; also honours the
 *                            OS prefers-reduced-motion setting automatically)
 *   • Easier reading      — Atkinson Hyperlegible, larger size, wider letter/word/line
 *                            spacing, no italics (Rello & Baeza-Yates 2013/2016/2017;
 *                            spacing in the range WCAG 1.4.12 requires layouts to tolerate)
 *   • Calm mode           — softer colours + no celebration effects for sensory comfort
 *
 * Preferences persist per device in localStorage under `cqs_a11y` and apply before first
 * paint so the page never "flashes" into the accommodated state. No account required.
 *
 * Include with one line in <head>:  <script src="/public/a11y.js" defer></script>
 */
(function () {
  var KEY = 'cqs_a11y';
  var html = document.documentElement;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* private mode */ } }

  var prefs = load();
  // Honour the OS setting unless the student has chosen explicitly.
  if (prefs.rm === undefined && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) prefs.rm = true;

  function apply() {
    ['large', 'rm', 'dys', 'calm'].forEach(function (k) {
      if (prefs[k]) html.setAttribute('data-a11y-' + k, ''); else html.removeAttribute('data-a11y-' + k);
    });
    if (prefs.dys && !document.getElementById('a11yFont')) {
      var l = document.createElement('link'); l.id = 'a11yFont'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap';
      document.head.appendChild(l);
    }
  }
  apply(); // before first paint (script is in <head>)

  // ── styles ──────────────────────────────────────────────────────────────
  var css = document.createElement('style');
  css.textContent = [
    /* universal visible focus */
    ':focus-visible{outline:3px solid #5B4CE0!important;outline-offset:2px!important;border-radius:6px}',
    /* bigger targets */
    'html[data-a11y-large] button,html[data-a11y-large] .btn,html[data-a11y-large] a.btn,html[data-a11y-large] select,',
    'html[data-a11y-large] input:not([type=color]):not([type=checkbox]),html[data-a11y-large] textarea,',
    'html[data-a11y-large] .habit,html[data-a11y-large] .task,html[data-a11y-large] .pill,html[data-a11y-large] .chip{',
    '  min-height:44px!important;min-width:44px!important;padding:10px 16px!important;font-size:1.05em!important}',
    'html[data-a11y-large] .btn.sm{padding:10px 16px!important;font-size:1em!important}',
    'html[data-a11y-large] input[type=checkbox]{width:24px;height:24px}',
    /* reduce motion */
    'html[data-a11y-rm] *,html[data-a11y-rm] *::before,html[data-a11y-rm] *::after{transition-duration:0s!important;animation:none!important;scroll-behavior:auto!important}',
    'html[data-a11y-rm] #fx{display:none!important}',
    /* easier reading (dyslexia-friendly) */
    'html[data-a11y-dys] body,html[data-a11y-dys] body *:not(.a11y-ico){font-family:"Atkinson Hyperlegible",Verdana,Arial,sans-serif!important;font-style:normal!important}',
    'html[data-a11y-dys] body{font-size:1.08em;letter-spacing:.06em;word-spacing:.16em;line-height:1.7;text-align:left}',
    'html[data-a11y-dys] p,html[data-a11y-dys] li{margin-bottom:.6em}',
    'html[data-a11y-dys] em,html[data-a11y-dys] i{font-style:normal!important;font-weight:600}',
    /* calm mode */
    'html[data-a11y-calm] body{filter:saturate(.72)}',
    'html[data-a11y-calm] #fx{display:none!important}',
    'html[data-a11y-calm] .demoflag{display:none!important}',
    /* the control itself */
    '.a11y-btn{position:fixed;left:14px;bottom:14px;z-index:9990;min-width:44px;min-height:44px;border-radius:999px;border:1px solid rgba(0,0,0,.15);',
    '  background:#fff;color:#16172A;font:600 14px/1 Inter,system-ui,sans-serif;padding:0 14px 0 10px;display:inline-flex;align-items:center;gap:8px;cursor:pointer;',
    '  box-shadow:0 6px 24px -8px rgba(0,0,0,.35)}',
    '.a11y-btn .a11y-ico{font-size:20px;line-height:1}',
    '.a11y-panel{position:fixed;left:14px;bottom:68px;z-index:9991;width:min(320px,calc(100vw - 28px));background:#fff;color:#16172A;border:1px solid #E5E8F4;border-radius:16px;',
    '  padding:16px;box-shadow:0 20px 50px -20px rgba(0,0,0,.45);font:14px/1.5 Inter,system-ui,sans-serif}',
    '.a11y-panel[hidden]{display:none}',
    '.a11y-panel h2{margin:0 0 4px;font:700 16px/1.2 "Space Grotesk",Inter,sans-serif}',
    '.a11y-panel p{margin:0 0 12px;color:#565A78;font-size:12.5px}',
    '.a11y-row{display:flex;align-items:flex-start;gap:12px;padding:10px 6px;border-radius:10px;cursor:pointer;min-height:44px}',
    '.a11y-row:hover{background:#F4F6FC}',
    '.a11y-row input{width:22px;height:22px;margin:2px 0 0;flex:none;accent-color:#5B4CE0}',
    '.a11y-row b{display:block;font-weight:600}',
    '.a11y-row span{color:#565A78;font-size:12.5px}',
    '.a11y-close{margin-top:8px;width:100%;min-height:44px;border:0;border-radius:10px;background:#EEEBFC;color:#4636C4;font:600 14px Inter,sans-serif;cursor:pointer}'
  ].join('\n');
  document.head.appendChild(css);

  // ── control ─────────────────────────────────────────────────────────────
  function build() {
    if (document.querySelector('.a11y-btn')) return;
    var btn = document.createElement('button');
    btn.className = 'a11y-btn'; btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="a11y-ico" aria-hidden="true">⚙︎</span>Access options';

    var panel = document.createElement('div');
    panel.className = 'a11y-panel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Access options');
    var opts = [
      ['large', 'Bigger buttons', 'Larger tap and click targets, more space between them.'],
      ['rm', 'Reduce motion', 'No confetti or animations.'],
      ['dys', 'Easier reading', 'Clearer font, larger text, more spacing.'],
      ['calm', 'Calm mode', 'Softer colours and no celebration effects.']
    ];
    panel.innerHTML = '<h2>Access options</h2><p>Your choices are saved on this device.</p>' +
      opts.map(function (o) {
        return '<label class="a11y-row"><input type="checkbox" data-k="' + o[0] + '"' + (prefs[o[0]] ? ' checked' : '') + '>' +
          '<div><b>' + o[1] + '</b><span>' + o[2] + '</span></div></label>';
      }).join('') + '<button type="button" class="a11y-close">Done</button>';

    function toggle(open) {
      panel.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      if (open) { var f = panel.querySelector('input'); f && f.focus(); } else btn.focus();
    }
    btn.addEventListener('click', function () { toggle(panel.hidden); });
    panel.querySelector('.a11y-close').addEventListener('click', function () { toggle(false); });
    panel.addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-k'); if (!k) return;
      prefs[k] = e.target.checked; save(prefs); apply();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) toggle(false); });
    document.body.appendChild(btn); document.body.appendChild(panel);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();

  // Expose for views that want to check (e.g. skip confetti when calm/rm is on).
  window.cqsA11y = { get: function () { return Object.assign({}, prefs); } };
})();
