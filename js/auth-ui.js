/* ValueVille MALL: show/hide password + strong-password rules.
   - Every password box gets an eye button (show while typing).
   - Sign-up and reset-password enforce a strong password with a live checklist and strength bar.
   - Log-in only gets the eye button, so existing customers with older passwords can still get in.
   Loaded on /login and /signup after /js/app.js. */
(function () {
  'use strict';

  var COMMON = ['password', 'passw0rd', '12345678', '123456789', '1234567890', 'qwertyuiop', 'iloveyou', 'admin123', 'welcome1', 'abc12345', '11111111', '00000000', 'valueville', 'letmein', 'nigeria', 'akwaibom', 'asdfghjkl', 'zxcvbnm', '12341234', '987654321', 'football', 'monkey', 'dragon', 'abcdefgh', 'uyo12345'];
  var MIN = 10;

  /* ---------- password rules ---------- */
  function rules(pw, c) {
    c = c || {};
    var low = pw.toLowerCase(), bits = [];
    if (c.email) bits.push(String(c.email).split('@')[0]);
    String(c.name || '').split(/\s+/).forEach(function (x) { bits.push(x) });
    var ph = String(c.phone || '').replace(/\D/g, '');
    if (ph.length >= 7) bits.push(ph.slice(-7));
    return [
      { ok: pw.length >= MIN, t: 'At least ' + MIN + ' characters' },
      { ok: /[a-z]/.test(pw), t: 'A lowercase letter (a-z)' },
      { ok: /[A-Z]/.test(pw), t: 'An uppercase letter (A-Z)' },
      { ok: /\d/.test(pw), t: 'A number (0-9)' },
      { ok: /[^A-Za-z0-9]/.test(pw), t: 'A symbol (! @ # $ % & *)' },
      {
        ok: !COMMON.some(function (w) { return low.indexOf(w) > -1 }) &&
          !/(.)\1{3,}/.test(pw) &&
          !/(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf|zxcv)/.test(low) &&
          !bits.some(function (x) { return x && x.length >= 4 && low.indexOf(x.toLowerCase()) > -1 }),
        t: 'Nothing guessable (common words, 1234, your name, email or phone)'
      }
    ];
  }
  function strength(pw, c) {
    if (!pw) return 0;
    var r = rules(pw, c), met = r.filter(function (x) { return x.ok }).length;
    if (met < r.length) return met >= 4 ? 2 : 1;
    return pw.length >= 14 ? 4 : 3;
  }
  function why(bad) {
    return /^Nothing guessable/.test(bad.t)
      ? 'Please avoid common words, 1234 style runs, and your own name, email or phone.'
      : 'Please choose a stronger password. Missing: ' + bad.t.charAt(0).toLowerCase() + bad.t.slice(1) + '.';
  }
  var LAB = ['', 'Weak', 'Fair', 'Strong', 'Very strong'], COL = ['#d4d4d8', '#c92a2a', '#e67700', '#2b8a3e', '#12803f'];

  function suggest() {
    var U = 'ABCDEFGHJKLMNPQRSTUVWXYZ', L = 'abcdefghijkmnopqrstuvwxyz', N = '23456789', S = '!@#$%&*?',
      all = U + L + N + S, out = [];
    function rnd(n) {
      var a = new Uint32Array(1);
      (window.crypto || window.msCrypto).getRandomValues(a);
      return a[0] % n;
    }
    function pick(s) { return s.charAt(rnd(s.length)) }
    out.push(pick(U), pick(L), pick(N), pick(S));
    while (out.length < 14) out.push(pick(all));
    for (var i = out.length - 1; i > 0; i--) { var j = rnd(i + 1), t = out[i]; out[i] = out[j]; out[j] = t }
    var p = out.join('');
    return rules(p).every(function (x) { return x.ok }) ? p : suggest();
  }

  /* ---------- styles ---------- */
  var st = document.createElement('style');
  st.textContent =
    '.pw-wrap{position:relative;display:block}' +
    '.pw-wrap>input{width:100%;padding-right:48px!important}' +
    '.pw-eye{position:absolute;top:50%;right:6px;transform:translateY(-50%);width:36px;height:36px;display:grid;place-items:center;border:0;border-radius:999px;background:none;color:#52525b;cursor:pointer;padding:0}' +
    '.pw-eye:hover{background:rgba(0,0,0,.06);color:#18181b}' +
    '.pw-eye:focus-visible{outline:2px solid #12803f;outline-offset:1px}' +
    '.pw-eye svg{width:20px;height:20px;pointer-events:none}' +
    '.pw-eye .off{display:none}.pw-eye[aria-pressed=true] .on{display:none}.pw-eye[aria-pressed=true] .off{display:block}' +
    '.pw-meter{display:flex;gap:4px;margin:2px 0 6px}.pw-meter i{flex:1;height:5px;border-radius:3px;background:#e4e4e7;transition:background .15s}' +
    '.pw-lab{font-size:13px;font-weight:600;margin:0 0 6px;min-height:18px}' +
    '.pw-list{list-style:none;margin:0 0 4px;padding:0;display:grid;gap:3px;font-size:13px;color:#71717a}' +
    '.pw-list li{display:flex;gap:8px;align-items:flex-start;line-height:1.35}' +
    '.pw-list li::before{content:"";flex:none;width:14px;height:14px;margin-top:1px;border-radius:50%;border:1.5px solid #a1a1aa;box-sizing:border-box}' +
    '.pw-list li.ok{color:#166534}.pw-list li.ok::before{background:#12803f url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 14 14\'%3E%3Cpath d=\'M3.5 7.2l2.3 2.3 4.7-4.9\' fill=\'none\' stroke=\'%23fff\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E") center/14px no-repeat;border-color:#12803f}' +
    '.pw-sug{justify-self:start;background:none;border:0;padding:2px 0;font:inherit;font-size:13px;font-weight:600;color:#12803f;cursor:pointer;text-decoration:underline;text-underline-offset:3px}' +
    '.pw-mm{font-size:13px;font-weight:600;margin:-2px 0 0}' +
    '.pw-modal{position:fixed;inset:0;background:rgba(9,9,11,.55);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto}' +
    '.pw-card{background:#fff;color:#18181b;max-width:440px;width:100%;margin-top:6vh;border-radius:18px;padding:22px;display:grid;gap:12px;font:15px/1.45 inherit}' +
    '.pw-card h3{margin:0;font-size:20px}.pw-card p{margin:0}' +
    '.pw-err{color:#c92a2a;font-weight:600;min-height:18px}';
  document.head.appendChild(st);

  var EYE = '<svg class="on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' +
    '<svg class="off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0112 19C5.6 19 2 12 2 12a18 18 0 015.1-5.9M9.9 5.2A9.7 9.7 0 0112 5c6.4 0 10 7 10 7a18 18 0 01-2.2 3.2M1 1l22 22"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/></svg>';

  /* ---------- eye button on every password box ---------- */
  function eye(inp) {
    if (inp.dataset.pwEye) return;
    inp.dataset.pwEye = '1';
    var w = document.createElement('div');
    w.className = 'pw-wrap';
    inp.parentNode.insertBefore(w, inp);
    w.appendChild(inp);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pw-eye';
    b.setAttribute('aria-label', 'Show password');
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = EYE;
    b.addEventListener('mousedown', function (e) { e.preventDefault() }); /* keep focus and caret in the box */
    b.addEventListener('click', function () {
      var show = inp.type === 'password', s = inp.selectionStart, e2 = inp.selectionEnd;
      inp.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', show ? 'true' : 'false');
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      try { inp.focus(); inp.setSelectionRange(s, e2) } catch (x) {}
    });
    w.appendChild(b);
    return w;
  }
  function eyes(root) {
    [].forEach.call((root || document).querySelectorAll('input[type=password]'), eye);
  }

  /* ---------- strength meter + checklist ---------- */
  function meter(after) {
    var box = document.createElement('div');
    box.innerHTML = '<div class="pw-meter" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="pw-lab" aria-live="polite"></p><ul class="pw-list"></ul>';
    after.parentNode.insertBefore(box, after.nextSibling);
    var bars = box.querySelectorAll('i'), lab = box.querySelector('.pw-lab'), ul = box.querySelector('.pw-list');
    return function (pw, c) {
      var s = strength(pw, c), r = rules(pw, c);
      [].forEach.call(bars, function (b, i) { b.style.background = i < s ? COL[s] : '' });
      lab.textContent = pw ? LAB[s] : '';
      lab.style.color = COL[s];
      ul.innerHTML = r.map(function (x) { return '<li class="' + (x.ok ? 'ok' : '') + '">' + x.t + '</li>' }).join('');
    };
  }

  /* ---------- sign-up form ---------- */
  function signup(f) {
    var pw = f.password, pw2 = f.password2, wrap = pw.closest('.pw-wrap') || pw;
    pw.minLength = MIN; pw2.minLength = MIN;
    pw.setAttribute('placeholder', 'Create a strong password');
    var ctx = function () { return { email: f.email.value, name: f.name.value, phone: f.phone.value } };
    var paint = meter(wrap);
    paint('', ctx());
    var sug = document.createElement('button');
    sug.type = 'button'; sug.className = 'pw-sug'; sug.textContent = 'Suggest a strong password';
    var list = wrap.nextSibling.querySelector('.pw-list');
    list.parentNode.insertBefore(sug, list.nextSibling);
    var mm = document.createElement('p');
    mm.className = 'pw-mm';
    (pw2.closest('.pw-wrap') || pw2).insertAdjacentElement('afterend', mm);
    function match() {
      if (!pw2.value) { mm.textContent = ''; return }
      var same = pw.value === pw2.value;
      mm.textContent = same ? 'Passwords match' : 'Passwords do not match yet';
      mm.style.color = same ? '#166534' : '#c92a2a';
    }
    pw.addEventListener('input', function () { paint(pw.value, ctx()); match() });
    pw2.addEventListener('input', match);
    ['name', 'email', 'phone'].forEach(function (n) { f[n].addEventListener('input', function () { paint(pw.value, ctx()) }) });
    sug.addEventListener('click', function () {
      var p = suggest();
      pw.value = p; pw2.value = p;
      [pw, pw2].forEach(function (i) {
        i.type = 'text';
        var b = i.parentNode.querySelector('.pw-eye');
        if (b) { b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', 'Hide password') }
      });
      paint(p, ctx()); match();
      var m = document.getElementById('am');
      if (m) m.textContent = 'Strong password filled in. Save it in your password manager or write it down before you continue.';
    });
    /* capture phase: runs before the site's own submit handler */
    f.addEventListener('submit', function (e) {
      var bad = rules(pw.value, ctx()).filter(function (x) { return !x.ok })[0];
      if (bad) {
        e.preventDefault(); e.stopImmediatePropagation();
        var m = document.getElementById('am');
        if (m) m.textContent = why(bad);
        pw.focus();
      }
    }, true);
  }

  /* ---------- reset link: set a new strong password ---------- */
  function recovery() {
    var h = location.hash;
    if (!/type=recovery/.test(h) || !/access_token=/.test(h)) return;
    var tok = new URLSearchParams(h.slice(1)).get('access_token');
    var o = document.createElement('div');
    o.className = 'pw-modal';
    o.innerHTML = '<form class="pw-card" novalidate><h3>Set a new password</h3>' +
      '<input id="pw-n1" type="password" autocomplete="new-password" placeholder="New password">' +
      '<input id="pw-n2" type="password" autocomplete="new-password" placeholder="Confirm new password">' +
      '<p class="pw-err" id="pw-e" role="alert"></p><button class="btn" type="submit">Save password</button></form>';
    document.body.appendChild(o);
    var n1 = o.querySelector('#pw-n1'), n2 = o.querySelector('#pw-n2'), e = o.querySelector('#pw-e');
    eyes(o);
    var paint = meter(n1.parentNode);
    paint('', {});
    n1.addEventListener('input', function () { paint(n1.value, {}) });
    o.querySelector('form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var bad = rules(n1.value, {}).filter(function (x) { return !x.ok })[0];
      if (bad) return e.textContent = why(bad);
      if (n1.value !== n2.value) return e.textContent = 'Passwords do not match.';
      try {
        var r = await vvf('/auth/v1/user', { method: 'PUT', headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ password: n1.value }) });
        var d = await r.json().catch(function () { return {} });
        if (!r.ok) throw new Error(d.msg || d.error_description || d.message || 'Could not update the password');
        history.replaceState(null, '', location.pathname + location.search);
        o.querySelector('form').innerHTML = '<h3>Password updated</h3><p>You can now log in with your new password.</p><button class="btn" type="button" id="pw-ok">Log in</button>';
        o.querySelector('#pw-ok').onclick = function () { o.remove() };
      } catch (x) { e.textContent = x.message }
    });
  }

  /* send reset emails back to the login page so the box above can open */
  if (typeof window.ar === 'function') {
    var _ar = window.ar;
    window.ar = function (p, b) {
      if (p === '/recover') p = '/recover?redirect_to=' + encodeURIComponent(location.origin + '/login');
      return _ar(p, b);
    };
  }

  function init() {
    eyes();
    var f = document.getElementById('af');
    if (f && f.dataset.mode === 'signup' && f.password && f.password2) signup(f);
    recovery();
    if (window.MutationObserver) new MutationObserver(function () { eyes() }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
