/* Renewables Vault: shared account helpers (do not edit) */
var RV = {
  /* Some browsers (company settings, "Block all cookies") stop websites from saving anything. Signing in needs it,
     so the pages say so clearly instead of showing a connection error. */
  storageOk: function () { try { var k = 'rv_st'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } },
  storageMsg: 'Your browser is blocking this website from saving data, which is needed to keep you signed in. Please allow cookies and site data for renewablesvault.com in your browser settings, or use another browser.',
  api: function () { return (typeof RV_API === 'string' && /^https:\/\//.test(RV_API)) ? RV_API : ''; },
  key: function (email, pass) {
    var d = new TextEncoder().encode(String(email).toLowerCase().trim() + '|' + pass + '|RV');
    return crypto.subtle.digest('SHA-256', d).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  },
  /* Every call to the server gives up after a while (90 seconds, 5 minutes for a file upload), so a dead mobile
     connection ends with a clear message instead of a button that waits forever. */
  /* When many people use the site at the same moment, Google can turn a request away (it runs at most 30 at once
     for this site) and the server can answer 'server_busy'. The request is then sent again after a short, growing,
     slightly random pause (about 3, 6 and 12 seconds), only when that is certainly safe:
     - Google turned it away (an error page or status, the script never ran): any request;
     - the server says server_busy with retry: nothing was saved or sent yet;
     - the connection failed: only requests that just read (sending them twice changes nothing). */
  busyMsg: 'Many people are using the website at this moment. Please wait a minute and try again.',
  READS: /^(ping|login|session|home|asset_status|asset_docs|draft_get|photo_get|investor_status|listings|admin_list|admin_photos|admin_person)$/,
  send: function (url, body, ms) {
    var act = String(body && body.action || ''), read = RV.READS.test(act), tries = 0;
    var once = function () {
      var ctl = window.AbortController ? new AbortController() : null;
      var t = ctl ? setTimeout(function () { ctl.abort(); }, ms || window.RV_TIMEOUT_MS || 90000) : 0;
      var o = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) };
      if (ctl) o.signal = ctl.signal;
      var again = function (why) {
        if (tries >= 3) return null;
        tries++;
        var wait = (window.RV_RETRY_MS || 3000) * Math.pow(2, tries - 1) * (0.6 + Math.random() * 0.8);
        return new Promise(function (res) { setTimeout(res, wait); }).then(once);
      };
      return fetch(url, o).then(function (r) {
        return r.text().then(function (txt) {
          clearTimeout(t);
          var j = null; try { j = JSON.parse(txt); } catch (e) {}
          if (j && j.error === 'server_busy') { var p = j.retry ? again('busy') : null; return p || j; }
          if (j) return j;
          var turnedAway = r.status === 429 || r.status === 503 || /too many|simultaneous|try again later|invoked too many/i.test(txt);
          var p2 = (turnedAway || read) ? again('refused') : null;
          if (p2) return p2;
          throw new Error('not json');
        });
      }, function (e) {
        clearTimeout(t);
        var timedOut = e && e.name === 'AbortError';
        var p3 = (read && !timedOut) ? again('network') : null;
        if (p3) return p3;
        throw e;
      });
    };
    return once();
  },
  /* A dashboard asks for everything it shows on opening in one request ('home'), instead of 3 or 4 at the same
     moment. Each part is then handed to the code that asks for it, once. With an older server, or if anything goes
     wrong, each part is simply asked for on its own as before. */
  _pre: {}, _preAt: 0,
  preload: function (parts, u, extra) {
    if (!u || !u.email || !RV.api() || !window.Promise) return;
    var b = RV.userKey(u).then(function (k) {
      if (!k) throw new Error('no key');
      var body = { action: 'home', parts: parts, email: u.email, key: k };
      for (var x in (extra || {})) body[x] = extra[x];
      return RV.send(RV.api(), body);
    }).then(function (r) { if (!r || !r.ok || !r.parts) throw new Error('no bundle'); return r.parts; });
    b.catch(function () {});
    RV._pre = {}; RV._preAt = Date.now();
    parts.forEach(function (k) { var one = b.then(function (ps) { if (!ps[k]) throw new Error('missing'); return ps[k]; }); one.catch(function () {}); RV._pre[k] = one; });
  },
  take: function (body) {
    var k = body && body.action, pr = k && RV._pre[k];
    if (!pr || Date.now() - RV._preAt > 60000) { if (k && k !== 'session') RV._pre = {}; return null; }   // anything else asked: the bundle is no longer current
    delete RV._pre[k];
    return pr.then(null, function () { return RV.send(RV.api(), body); });
  },
  post: function (body, ms) { return RV.take(body) || RV.send(RV.api(), body, ms); },
  /* Save an account returned by the server on this browser and log in. Only the one-way key is kept, never the password. */
  restore: function (profile, assets, key) {
    var email = String(profile.email).toLowerCase(), users = [];
    try { users = JSON.parse(localStorage.getItem('rv_users')) || []; } catch (e) {}
    var old = users.filter(function (u) { return String(u.email).toLowerCase() === email; })[0];
    users = users.filter(function (u) { return String(u.email).toLowerCase() !== email; });
    var u = {}; for (var k in profile) u[k] = profile[k];
    u.k = key; delete u.password; u.status = 'pending'; u.consent = true;
    u.approved = !!(old && old.approved);
    users.push(u);
    localStorage.setItem('rv_users', JSON.stringify(users));
    localStorage.setItem('rv_user', JSON.stringify(u));
    if (profile.type === 'developer' && assets) {
      var key = 'rv_assets_' + email, local = [];
      try { local = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}
      var ids = {}; assets.forEach(function (a) { ids[a.id] = 1; });
      local.forEach(function (a) { if (!ids[a.id]) assets.push(a); });
      localStorage.setItem(key, JSON.stringify(assets));
    }
    return u;
  },
  ascii: function (s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/\u066C/g, ',').replace(/\u066B/g, '.');
  },
  /* A code typed with an Arabic or Persian keyboard (١٢٣ or ۱۲۳) is the same code */
  digits: function (s) { return RV.ascii(s).replace(/\D/g, ''); },
  /* Register on the server first. cb(result): 'new' | 'restored' (same email+password existed) | 'exists' | 'check' (looked automated: press again) | 'verify' (code emailed) | 'busy' (sign-ups paused) | 'offline' */
  serverRegister: function (body, pass, cb, knownKey) {
    if (!RV.api()) return cb('offline');
    (knownKey ? Promise.resolve(knownKey) : RV.key(body.email, pass)).then(function (k) { body.key = k; return RV.post(body); }).then(function (r) {
      if (r && r.ok && r.existing) { RV.restore(r.profile, r.assets, r.session || body.key); cb('restored', r.session || body.key); }
      else if (r && r.ok) cb('new', r.session || body.key);
      else if (r && r.error === 'exists') cb('exists');
      else if (r && r.error === 'check') cb('check');
      else if (r && r.error === 'busy') cb('busy');
      else if (r && r.error === 'server_busy') cb('server_busy');
      else if (r && /^(verify|wrong_code|verify_expired)$/.test(r.error)) cb(r.error, null, r);
      else if (r && typeof r.error === 'string' && /^Please /.test(r.error)) cb('msg', null, r);   // the server's own reason (server v62 checks the form again)
      else cb('offline');
    }).catch(function () { cb('offline'); });
  },
  /* The key for a logged in user. Older sessions that still hold the password are upgraded once: the password is replaced by the key. */
  userKey: function (u) {
    if (u && RV.isCred(u.k)) return Promise.resolve(u.k);
    if (!u || !u.password) return Promise.resolve('');
    return RV.key(u.email, u.password).then(function (k) {
      u.k = k; delete u.password;
      try {
        var cur = JSON.parse(localStorage.getItem('rv_user') || 'null');
        if (cur && String(cur.email).toLowerCase() === String(u.email).toLowerCase()) { cur.k = k; delete cur.password; localStorage.setItem('rv_user', JSON.stringify(cur)); }
        var us = JSON.parse(localStorage.getItem('rv_users') || '[]');
        us.forEach(function (x) { if (String(x.email).toLowerCase() === String(u.email).toLowerCase()) { x.k = k; delete x.password; } });
        localStorage.setItem('rv_users', JSON.stringify(us));
      } catch (e) {}
      return k;
    });
  },
  /* What the browser keeps after login: a session pass (rvs1...) from the server, or an older login key */
  isCred: function (k) { return /^[a-f0-9]{64}$/.test(k || '') || /^rvs1\.[a-z0-9]{6,12}\.[a-f0-9]{64}$/.test(k || ''); },
  /* v73: keep a new session pass for this account on this browser (after "Log out on all other devices") */
  setPass: function (email, k) {
    var e = String(email || '').toLowerCase();
    try {
      var cur = JSON.parse(localStorage.getItem('rv_user') || 'null');
      if (cur && String(cur.email).toLowerCase() === e) { cur.k = k; delete cur.password; localStorage.setItem('rv_user', JSON.stringify(cur)); }
      var us = JSON.parse(localStorage.getItem('rv_users') || '[]');
      us.forEach(function (x) { if (x && String(x.email).toLowerCase() === e) { x.k = k; delete x.password; } });
      localStorage.setItem('rv_users', JSON.stringify(us));
    } catch (x) {}
  },
  /* v73 (server v65): ends this account's session on every other phone and computer; this browser gets a new pass.
     cb('ok' | 'auth' | 'busy' | 'old' | 'offline' | 'error') */
  logoutOthers: function (u, cb) {
    RV.userKey(u).then(function (k) {
      if (!k) { cb('auth'); return null; }
      return RV.post({ action: 'logout_all', email: u.email, key: k }, 30000).then(function (r) {
        if (r && r.ok && RV.isCred(r.session)) { u.k = r.session; RV.setPass(u.email, r.session); cb('ok'); }
        else if (r && r.error === 'auth') cb('auth');
        else if (r && (r.error === 'busy' || r.error === 'server_busy')) cb('busy');
        else if (r && r.error === 'Unknown action') cb('old');
        else cb('error');
      });
    }).catch(function () { cb('offline'); });
  },
  home: function (u) { return u.type === 'investor' ? 'dashboard-investor.html' : 'dashboard-developer.html'; },
  /* Optional profile photo or company logo. mode 'cover' crops a photo to a square, 'contain' fits a logo on white. cb(dataUrl) or cb(null, message) */
  pickPhoto: function (mode, cb) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; document.body.removeChild(inp);
      if (!f) return;
      if (!/^image\//.test(f.type || 'image/')) return cb(null, 'Please choose an image file (JPG or PNG).');
      if (f.size > 15 * 1024 * 1024) return cb(null, 'This image is too large. Please choose one under 15 MB.');
      var rd = new FileReader();
      rd.onerror = function () { cb(null, 'Could not read this image. Please try a JPG or PNG.'); };
      rd.onload = function () {
        var img = new Image();
        img.onerror = function () { cb(null, 'Could not read this image. Please try a JPG or PNG.'); };
        img.onload = function () {
          var S = 240, c = document.createElement('canvas'); c.width = S; c.height = S;
          var x = c.getContext('2d'), w = img.naturalWidth, h = img.naturalHeight;
          x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
          if (mode === 'contain') { var k = Math.min((S - 24) / w, (S - 24) / h); x.drawImage(img, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k); }
          else { var m = Math.min(w, h); x.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, S, S); }
          var q = 0.85, out = c.toDataURL('image/jpeg', q);
          while (out.length > 40000 && q > 0.4) { q -= 0.15; out = c.toDataURL('image/jpeg', q); }
          cb(out);
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    inp.click();
  },
  /* LinkedIn profile or company page: returns a clean https link, or '' if it is not a LinkedIn link */
  linkedin: function (s) {
    s = String(s || '').trim().replace(/\s+/g, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    s = s.replace(/^http:/i, 'https:').split(/[?#]/)[0];
    return /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|company|pub|profile|school)(\/[^\/\s"'<>`\\]+)+\/?$/i.test(s) ? s : '';   // same rule as the server (v64)
  },
  photoOk: function (v) { return typeof v === 'string' && v.length <= 45000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(v); },   // same rule as the server
  avatar: function (img, name, size, square) {
    var ini = String(name || '?').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
    var st = 'width:' + size + 'px;height:' + size + 'px;border-radius:' + (square ? '12px' : '50%') + ';flex-shrink:0;';
    if (RV.photoOk(img)) return '<img src="' + img + '" alt="" style="' + st + 'object-fit:cover;border:1px solid #d1e8d8;background:#fff;">';   // only a real picture: nothing in it can end the attribute
    return '<div style="' + st + 'background:#1A472A;color:#4ADE80;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:' + Math.round(size * 0.38) + 'px;">' + ini.replace(/[<>&"]/g, '') + '</div>';
  }
};

/* Older versions of the site kept the password itself in this browser. Any that are left are replaced once by the
 * one-way key, so no readable password stays on the device. */
(function () {
  try {
    var read = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
    var todo = read('rv_users', []).concat([read('rv_user', null)]).filter(function (x) { return x && x.email && x.password; });
    if (!todo.length || !window.crypto || !crypto.subtle) return;
    var keys = {};
    Promise.all(todo.map(function (x) {
      return RV.key(x.email, x.password).then(function (k) { keys[String(x.email).toLowerCase() + '|' + x.password] = k; });
    })).then(function () {
      var fix = function (x) {
        if (!x || !x.password) return x;
        var k = keys[String(x.email).toLowerCase() + '|' + x.password];
        if (k) { if (!/^[a-f0-9]{64}$/.test(x.k || '')) x.k = k; delete x.password; }
        return x;
      };
      localStorage.setItem('rv_users', JSON.stringify(read('rv_users', []).map(fix)));   // read again: the page may have changed it meanwhile
      var cur = read('rv_user', null);
      if (cur && cur.password) localStorage.setItem('rv_user', JSON.stringify(fix(cur)));
    }).catch(function () {});
  } catch (e) {}
})();

/* Session passes. Browsers that still hold the older login key swap it once for a session pass, which reveals nothing
 * about the password and expires 30 days after login. Keys of other accounts once used on this browser are removed.
 * An expired pass logs the browser out. */
(function () {
  try {
    var read = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
    var cur = read('rv_user', null), me = cur && String(cur.email || '').toLowerCase();
    var us = read('rv_users', []), changed = false;
    us.forEach(function (x) { if (x && String(x.email || '').toLowerCase() !== me && /^[a-f0-9]{64}$/.test(x.k || '')) { delete x.k; changed = true; } });
    if (changed) localStorage.setItem('rv_users', JSON.stringify(us));
    if (!cur) return;
    var m = /^rvs1\.([a-z0-9]+)\./.exec(cur.k || '');
    if (m && parseInt(m[1], 36) < Date.now()) {                      // pass expired: log out on this browser
      localStorage.removeItem('rv_user');
      localStorage.setItem('rv_users', JSON.stringify(read('rv_users', []).filter(function (x) { return String(x && x.email || '').toLowerCase() !== me; })));
      return;
    }
    if (!/^[a-f0-9]{64}$/.test(cur.k || '') || !RV.api()) return;
    RV.post({ action: 'session', email: cur.email, key: cur.k }).then(function (r) {
      if (!r || !r.ok || !r.session) return;
      var fix = function (x) { if (x && String(x.email || '').toLowerCase() === me && /^[a-f0-9]{64}$/.test(x.k || '')) x.k = r.session; return x; };
      if (window.U && typeof window.U === 'object') fix(window.U);   // the dashboard's own copy, so it never saves the old key back
      var now = read('rv_user', null); if (now) localStorage.setItem('rv_user', JSON.stringify(fix(now)));
      localStorage.setItem('rv_users', JSON.stringify(read('rv_users', []).map(fix)));
    }).catch(function () {});
  } catch (e) {}
})();

/* Dashboards only. After logging out, the browser's Back button can bring the previous page back exactly as it was,
   and a dashboard open in another tab stays on screen. Both now check who is signed in: if that changed, the page
   hides itself and goes to the login page (or reloads for the new account). */
(function () {
  if (!/dashboard-(developer|investor)(\.html)?$/.test(location.pathname)) return;
  var who = function () { try { var u = JSON.parse(localStorage.getItem('rv_user')); return u && u.email ? String(u.email).toLowerCase() : ''; } catch (e) { return null; } };
  var first = who();
  var check = function () {
    var now = who();
    if (now === null || now === first) return;
    document.documentElement.style.visibility = 'hidden';
    if (now) location.reload(); else location.replace('login.html');
  };
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });
  window.addEventListener('storage', function (e) { if (e.key === 'rv_user' || e.key === null) check(); });
})();
