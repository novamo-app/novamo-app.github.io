/* Novamo China parts. Loaded only in the China copy, before the app.
   The app talks to "firebase"; here that name is answered by Tencent CloudBase instead, so index.html needs no China code.
   Sign-in: phone or email + a 6-digit code. Saving, friends, leagues: the cloud function "novamo" (tools/china/server).
   window.NVCN = settings written by build.mjs. Tests can set window.__nvcnBackend to use a pretend server. */
(function () {
  "use strict";
  var CFG = window.NVCN || {}, listeners = [], user = null, known = false, starting = null, be = null;
  function err(code) { var e = new Error(code); e.code = code; return e; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function loadSdk() {
    return window.NVCN_SDK ? Promise.resolve() : new Promise(function (res, rej) {
      var el = document.createElement("script"); el.src = "cn/cloudbase.js"; el.onload = function () { res(); }; el.onerror = function () { el.remove(); rej(err("cn/network")); }; document.head.appendChild(el);
    });
  }

  // ---------- the real server: Tencent CloudBase ----------
  function cloudbaseBackend() {
    var app, auth;
    function person(u) { return u && u.id ? { uid: String(u.id), phone: u.phone || "", email: u.email || "", created: u.created_at || "" } : null; }
    function check(r) { if (!r || r.error) throw err(authCode(r && r.error)); return r.data || {}; }
    function open() {
      app = window.NVCN_SDK.init({ env: CFG.env, region: "ap-shanghai", accessKey: CFG.key }); auth = app.auth;
      return auth.getSession().then(function (r) { return r && r.data && r.data.session ? person(r.data.user || r.data.session.user) : null; });
    }
    return {
      start: function () { return CFG.env ? loadSdk().then(open) : Promise.reject(err("auth/operation-not-allowed")); },
      send: function (to) { // to = { phone } or { email }; gives back a function that checks the code
        return auth.signInWithOtp(Object.assign({ options: { shouldCreateUser: true } }, to)).then(check).then(function (d) {
          return function (code) { return d.verifyOtp({ token: code }).then(check).then(function (x) { return person(x.user || (x.session && x.session.user)); }); };
        });
      },
      out: function () { return auth.signOut(); },
      call: function (body) { return app.callFunction({ name: "novamo", data: body, parse: true }).then(function (r) { return typeof r.result === "string" ? JSON.parse(r.result) : r.result; }); }
    };
  }
  function authCode(e) {
    var s = String((e && (e.code || e.error)) || "") + " " + String((e && e.message) || "");
    if (/resource_exhausted|too.?many|rate|limit|频繁|上限/i.test(s)) return "cn/too-many";
    if (/invalid_verification|verification|code|验证码/i.test(s) && /invalid|expired|wrong|incorrect|错误|过期|不正确/i.test(s)) return "cn/bad-code";
    if (/network|timeout|fetch|unreachable/i.test(s)) return "cn/network";
    if (/invalid_(phone|email)|phone.*invalid|email.*invalid|invalid_argument/i.test(s)) return "cn/bad-address";
    return "cn/other";
  }
  function start() {
    if (starting) return starting;
    be = window.__nvcnBackend || cloudbaseBackend();
    starting = Promise.resolve().then(be.start).then(function (u) { setUser(u); }, function (e) { starting = null; throw e; });
    return starting;
  }
  window.addEventListener("online", function () { if (fb.apps.length && !starting) start().catch(function () {}); }); // opened without internet: pick up the saved sign-in later
  function call(body) {
    return start().then(function () { return be.call(body); }).then(function (r) {
      if (!r || typeof r !== "object") throw err("unavailable");
      if (!r.ok) throw err(r.code || "unavailable");
      return r;
    }, function (e) { throw e && /^(permission|not-found|aborted)/.test(e.code || "") ? e : err("unavailable"); });
  }
  // Tencent needs a space after the country code ("+60 123456789"); without it, +1... numbers are read as +14 or +86.
  var CODES = /^(1|7|2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58]|[2-9]\d\d)(\d+)$/;
  function phoneOf(v) { // what a person typed -> "13800000001" (mainland), "+60 123456789" (anywhere else) or "" (not a phone number)
    v = v.replace(/[\s().-]/g, "").replace(/^＋/, "+").replace(/^00/, "+");
    if (v.charAt(0) !== "+") return /^(86)?1[3-9]\d{9}$/.test(v) ? v.slice(-11) : "";
    var m = CODES.exec(v.slice(1)); if (!m) return "";
    if (m[1] === "86") return /^1[3-9]\d{9}$/.test(m[2]) ? m[2] : "";
    var n = m[1] === "39" ? m[2] : m[2].replace(/^0/, ""); // +60 012... is really +60 12...; Italy keeps its 0
    return (m[1] === "1" ? /^[2-9]\d{9}$/ : /^\d{6,12}$/).test(n) && (m[1] + n).length <= 15 ? "+" + m[1] + " " + n : "";
  }
  function mask(p) { var v = phoneOf(String(p.phone || "")); return !v ? "" : v.charAt(0) === "+" ? v.split(" ")[0] + " ****" + v.slice(-4) : v.slice(0, 3) + "****" + v.slice(-4); }
  function setUser(p) {
    known = true;
    user = p ? {
      uid: p.uid, email: p.email || null, displayName: mask(p) || p.email || null, metadata: { creationTime: p.created || "" },
      delete: function () { return call({ op: "deleteMe" }).then(function () { return be.out().catch(function () {}); }).then(function () { setUser(null); }); },
      reauthenticateWithPopup: function () { return Promise.resolve(); }, sendEmailVerification: function () { return Promise.resolve(); }
    } : null;
    if (document.body) document.body.classList.toggle("cnx-noemail", !!user && !user.email);
    listeners.slice().forEach(function (f) { try { f(user); } catch (e) { setTimeout(function () { throw e; }, 0); } });
  }

  // ---------- database, shaped like Firestore ----------
  function snap(id, r) { return { id: id, exists: !!(r && r.exists), data: function () { return r && r.exists ? r.data : undefined; }, _v: (r && r.v) || "" }; }
  function docRef(col, id) {
    return {
      id: id, _c: col,
      get: function () { return call({ op: "get", col: col, id: id }).then(function (r) { return snap(id, r); }); },
      set: function (d, o) { return commit([], [{ t: "set", col: col, id: id, data: d, merge: !!(o && o.merge) }]); },
      update: function (d) { return commit([], [{ t: "update", col: col, id: id, data: d }]); },
      delete: function () { return commit([], [{ t: "delete", col: col, id: id }]); }
    };
  }
  function commit(reads, writes) { return call({ op: "commit", reads: reads, writes: writes }); }
  function query(col, w, lim, ord) {
    return {
      where: function (f, op, v) { return query(col, w.concat([[f, op, v]]), lim, ord); },
      limit: function (n) { return query(col, w, n, ord); },
      orderBy: function (f, dir) { return query(col, w, lim, [f, dir || "asc"]); },
      get: function () {
        return call({ op: "query", col: col, where: w, limit: lim, order: ord }).then(function (r) {
          var docs = r.docs.map(function (d) { return snap(d.id, { exists: true, data: d.data }); });
          return { docs: docs, size: docs.length, empty: !docs.length, forEach: function (f) { docs.forEach(f); } };
        });
      }
    };
  }
  function collection(col) {
    return Object.assign(query(col, [], 0, null), {
      doc: function (id) { return docRef(col, String(id)); },
      add: function (d) { return call({ op: "commit", writes: [{ t: "add", col: col, data: d }] }).then(function (r) { return docRef(col, r.ids[0]); }); }
    });
  }
  function runTransaction(fn) { // same promise as Firestore: if someone else saved in between, look again and redo it
    var tries = 0;
    function once() {
      var reads = [], writes = [];
      var t = {
        get: function (ref) { return ref.get().then(function (d) { reads.push({ col: ref._c, id: ref.id, v: d._v }); return d; }); },
        set: function (ref, d, o) { writes.push({ t: "set", col: ref._c, id: ref.id, data: d, merge: !!(o && o.merge) }); return t; },
        update: function (ref, d) { writes.push({ t: "update", col: ref._c, id: ref.id, data: d }); return t; },
        delete: function (ref) { writes.push({ t: "delete", col: ref._c, id: ref.id }); return t; }
      };
      return Promise.resolve(fn(t)).then(function (out) {
        if (!writes.length) return out;
        return commit(reads, writes).then(function () { return out; }, function (e) {
          if (e.code !== "aborted" || ++tries >= 6) throw e;
          return wait(60 * tries + Math.random() * 120 * tries).then(once);
        });
      });
    }
    return once();
  }

  // ---------- sign-in sheet ----------
  // written in English like the app; lang/nv-lang.js shows it in Chinese (words.mjs)
  var MSG = {
    "cn/too-many": "Too many codes. Wait a little and try again.",
    "cn/bad-code": "That code is wrong or too old. Check it again.",
    "cn/network": "The internet seems to be off. Check it and try again.",
    "cn/bad-address": "That phone number or email does not look right.",
    "auth/operation-not-allowed": "Sign-in is not switched on yet.",
    "cn/other": "That did not work. Try again."
  };
  function sheet() {
    return new Promise(function (res, rej) {
      var old = document.getElementById("cnSign"); if (old) old.remove();
      var by = "phone", verify = null, left = 0, timer = 0, busy = false, last = document.activeElement, box = document.createElement("div");
      box.id = "cnSign"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "cnT");
      box.innerHTML = '<form class="cnx-card" novalidate><button type="button" class="cnx-x" aria-label="Close">&times;</button>' +
        '<h3 id="cnT">Sign in to Novamo</h3><p class="cnx-n">New here? This makes your account too.</p>' +
        '<div class="cnx-tabs"><button type="button" data-by="phone" aria-pressed="true">Phone</button><button type="button" data-by="email" aria-pressed="false">Email</button></div>' +
        '<label class="cnx-l" for="cnTo"></label><div class="cnx-to"><input id="cnCc" type="tel" inputmode="tel" maxlength="5" autocomplete="tel-country-code" aria-label="Country code" value="+86"><input id="cnTo"></div><p class="cnx-h" id="cnHint">Outside mainland China: change +86 to your country code, like +60.</p>' +
        '<label class="cnx-l" for="cnCode">6-digit code</label><div class="cnx-row"><input id="cnCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6"><button type="button" class="cnx-send"></button></div>' +
        '<label class="cnx-ok"><input type="checkbox" id="cnOk"><span>I am 14 or older and I agree to the <a href="privacy.html" target="_blank" rel="noopener">privacy policy</a></span></label>' +
        '<p class="cnx-e" role="alert" hidden></p><button class="cnx-go" type="submit">Sign in</button></form>';
      document.body.appendChild(box);
      var q = function (s) { return box.querySelector(s); }, to = q("#cnTo"), cc = q("#cnCc"), code = q("#cnCode"), send = q(".cnx-send"), ok = q("#cnOk");
      function say(t) { var e = q(".cnx-e"); e.textContent = t || ""; e.hidden = !t; }
      function paint() {
        box.querySelectorAll("[data-by]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-by") === by)); });
        q('label[for="cnTo"]').textContent = by === "phone" ? "Phone number" : "Email (QQ, 163 and others)";
        to.type = by === "phone" ? "tel" : "email"; to.autocomplete = by === "phone" ? "tel-national" : "email"; to.maxLength = by === "phone" ? 24 : 100;
        q(".cnx-h").hidden = cc.hidden = by !== "phone"; if (by === "phone") to.setAttribute("aria-describedby", "cnHint"); else to.removeAttribute("aria-describedby");
        send.disabled = left > 0; send.textContent = left > 0 ? left + "s" : "Send code";
      }
      function address() {
        var v = to.value.trim();
        if (by === "phone") { if (!/^\s*([+＋]|00)/.test(v)) { var c = cc.value.replace(/\D/g, "").replace(/^00/, ""); if (!c) return null; v = c === "86" ? v : "+" + c + v; } v = phoneOf(v); return v ? { phone: v } : null; }
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? { email: v } : null;
      }
      function close() { clearInterval(timer); box.remove(); document.removeEventListener("keydown", keys, true); try { last && last.focus(); } catch (e) {} }
      function cancel() { close(); rej(err("auth/popup-closed-by-user")); }
      function keys(e) {
        if (e.key === "Escape") { e.stopPropagation(); cancel(); return; }
        if (e.key !== "Tab") return;
        var f = [].filter.call(box.querySelectorAll("button,input,a"), function (x) { return !x.disabled; }), a = f[0], z = f[f.length - 1];
        if (!box.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
      function agreed() { if (ok.checked) return true; say("Tick the box first."); return false; }
      box.addEventListener("click", function (e) {
        var b = e.target.closest("[data-by]"); if (b) { if (by !== b.getAttribute("data-by")) { by = b.getAttribute("data-by"); to.value = ""; code.value = ""; verify = null; say(""); paint(); } to.focus(); return; }
        if (e.target.closest(".cnx-x") || e.target === box) cancel();
      });
      send.addEventListener("click", function () {
        if (busy || left > 0) return;
        var a = address(); if (!a) { say(MSG["cn/bad-address"]); to.focus(); return; }
        if (!agreed()) return; // nothing is sent before they agree
        busy = true; say(""); send.disabled = true;
        be.send(a).then(function (v) {
          busy = false; verify = v; left = 60; paint(); code.focus();
          timer = setInterval(function () { left--; if (left <= 0) clearInterval(timer); paint(); }, 1000);
        }, function (e) { busy = false; paint(); say(/^\+/.test(a.phone || "") && !/network|too-many/.test(e && e.code) ? "We could not send a code to that number. Use your email instead." : MSG[e && e.code] || MSG["cn/other"]); });
      });
      to.addEventListener("input", function () { verify = null; }); cc.addEventListener("input", function () { verify = null; });
      cc.addEventListener("focus", function () { cc.select(); });
      q("form").addEventListener("submit", function (e) {
        e.preventDefault(); if (busy) return;
        if (!agreed()) return;
        if (!verify) { say("Tap Send code first."); return; }
        var c = code.value.replace(/\D/g, ""); if (c.length !== 6) { say("Type the 6-digit code."); code.focus(); return; }
        busy = true; say(""); q(".cnx-go").disabled = true;
        verify(c).then(function (p) { if (!p) throw err("cn/other"); close(); setUser(p); res({ user: user }); }, null).catch(function (x) { busy = false; if (!box.isConnected) return; q(".cnx-go").disabled = false; say(MSG[x && x.code] || MSG["cn/other"]); });
      });
      document.addEventListener("keydown", keys, true); paint(); setTimeout(function () { to.focus(); }, 30);
    });
  }

  // ---------- the "firebase" the app sees ----------
  var auth = {
    onAuthStateChanged: function (f) { listeners.push(f); if (known) f(user); return function () { listeners = listeners.filter(function (x) { return x !== f; }); }; },
    signInWithPopup: function () { return start().then(sheet); },
    signOut: function () { return Promise.resolve(be && be.out()).catch(function () {}).then(function () { setUser(null); }); },
    createUserWithEmailAndPassword: function () { return start().then(sheet); },
    signInWithEmailAndPassword: function () { return start().then(sheet); },
    sendPasswordResetEmail: function () { return Promise.reject(err("auth/operation-not-allowed")); }
  };
  var fb = { apps: [], initializeApp: function () { fb.apps.push({}); start().catch(function () { setUser(null); }); }, auth: function () { return auth; }, firestore: function () { return { collection: collection, runTransaction: runTransaction }; } };
  fb.auth.GoogleAuthProvider = function () { this.setCustomParameters = function () {}; };
  fb.firestore.FieldValue = { serverTimestamp: function () { return { __novamo: "time" }; } };
  window.firebase = fb;

  // ---------- coach server and feedback form: the app "fetches" cn:coach and cn:form ----------
  var realFetch = window.fetch.bind(window), realOpen = window.open;
  var FIELDS = { "entry.418083094": "stars", "entry.1061458710": "fix", "entry.2048240633": "love", "entry.385265416": "mail" };
  function reply(o) { return new Response(JSON.stringify(o), { status: 200, headers: { "Content-Type": "application/json" } }); }
  function orStop(p, o) { var s = o && o.signal; return s ? Promise.race([p, new Promise(function (_, no) { s.addEventListener("abort", function () { no(new DOMException("Aborted", "AbortError")); }); })]) : p; }
  window.fetch = function (url, o) {
    if (url === "cn:coach") return orStop(call({ op: "coach", body: JSON.parse(o.body) }).then(function (r) { return reply(r.answer); }), o);
    if (typeof url === "string" && url.indexOf("cn:form") === 0) {
      var f = {}; o.body.forEach(function (v, k) { if (FIELDS[k]) f[FIELDS[k]] = v; });
      return call({ op: "feedback", fields: f }).then(reply);
    }
    return realFetch(url, o);
  };
  window.open = function (url) { return typeof url === "string" && url.indexOf("cn:") === 0 ? null : realOpen.apply(window, arguments); };
})();
