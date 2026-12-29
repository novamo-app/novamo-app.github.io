/* Novamo languages. The app is written in English; this file swaps the words on screen for the chosen language as they appear.
   English visitors: nothing here runs except the language list (and nv-care.js, the serious-message check for other languages).
   Word lists: lang/<code>.js, made by tools/lang (see tools/lang/README.md). A phrase that is not in a list yet simply stays in English.
   window.__nvLangs = the list, window.__nvL = the active language (missing in English). */
(function () {
  var LANGS = [ // code, own name, speech + date tag, [browser languages that pick it by themselves]
    ["en", "English", "en-US"], ["zh", "简体中文", "zh-CN"], ["zh-hant", "繁體中文", "zh-TW"], ["es", "Español", "es-MX"], ["pt", "Português (Brasil)", "pt-BR"],
    ["ja", "日本語", "ja-JP"], ["ko", "한국어", "ko-KR"], ["fr", "Français", "fr-FR"], ["de", "Deutsch", "de-DE"], ["id", "Bahasa Indonesia", "id-ID"],
    ["hi", "हिन्दी", "hi-IN"], ["ar", "العربية", "ar"], ["ms", "Bahasa Melayu", "ms-MY"], ["th", "ไทย", "th-TH"]
  ];
  var READY = window.__nvReady || {}, AUTO = window.__nvAuto || []; // set by lang/ready.js: languages in the picker, and the ones a new visitor gets by their browser language
  var KEY = "novamo.lang", q = (/[?&]lang=([\w-]+)/.exec(location.search) || [])[1], pick = "";
  function known(c) { c = String(c || "").toLowerCase(); return LANGS.some(function (l) { return l[0] === c; }) && (c === "en" || READY[c]) ? c : ""; }
  function fromBrowser() {
    var L = navigator.languages || [navigator.language || "en"];
    for (var i = 0; i < L.length; i++) {
      var c = String(L[i]).toLowerCase();
      if (/^zh/.test(c)) c = /hant|tw|hk|mo/.test(c) ? "zh-hant" : "zh"; else if (/^in(-|$)/.test(c)) c = "id"; else c = c.split("-")[0];
      if (c === "en") return c;
      if (known(c) && AUTO.indexOf(c) >= 0) return c;
    }
    return "en";
  }
  pick = known(q); if (pick) try { localStorage.setItem(KEY, pick); } catch (e) {}
  if (!pick) try { pick = known(localStorage.getItem(KEY)); } catch (e) {}
  if (!pick) pick = fromBrowser();
  window.__nvLangs = LANGS.filter(function (l) { return l[0] === "en" || READY[l[0]]; });
  window.__nvLangCode = pick;

  // the browser's Back button can bring back a page from before the language was changed
  window.addEventListener("pageshow", function (e) { if (!e.persisted) return; var c = ""; try { c = known(localStorage.getItem(KEY)); } catch (x) {} if (c && c !== pick) location.reload(); });

  // ---------- the picker (globe in the top bar: welcome page, quiz and members; also in Settings) ----------
  function setLang(c) { try { if (window.__nvKeepQuiz) window.__nvKeepQuiz(); } catch (e) {} try { localStorage.setItem(KEY, c); } catch (e) {} var u = location.href.replace(/([?&])lang=[\w-]+&?/, "$1").replace(/[?&]($|#)/, "$1"); if (u !== location.href) location.replace(u); else location.reload(); }
  function sel(cls) {
    var s = document.createElement("select"); s.className = cls; s.setAttribute("aria-label", "Language"); s.setAttribute("data-nolang", ""); s.setAttribute("data-nv-lang", "");
    window.__nvLangs.forEach(function (l) { var o = document.createElement("option"); o.value = l[0]; o.textContent = l[1]; o.selected = l[0] === pick; s.appendChild(o); });
    s.addEventListener("change", function () { setLang(s.value); }); return s;
  }
  function picker() {
    if (window.__nvLangs.length < 2) return;
    var g = document.querySelector("header.top .top-guest"), c = document.getElementById("setCard");
    var globe = function (cls) { var w = document.createElement("span"); w.className = "nvl-top" + cls; w.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.6 6 3.6 9S15 18 12 21c-3-3-3.6-6-3.6-9S9 6 12 3z"/></svg>'; w.appendChild(sel("nvl-sel")); return w; };
    if (g && !g.querySelector("[data-nv-lang]")) g.insertBefore(globe(""), g.firstChild);
    document.querySelectorAll("header.top > .me-btn, nav.tabs .side-note > .me-btn").forEach(function (m) { if (!m.parentNode.querySelector(":scope > .nvl-in")) m.parentNode.insertBefore(globe(" nvl-in"), m); });
    if (c && !c.querySelector("[data-nv-lang]")) {
      var r = document.createElement("div"); r.className = "set-row"; r.innerHTML = "<b>🌐 Language</b>"; r.appendChild(sel("nvl-set")); var at = c.querySelector(".set-row"); c.insertBefore(r, at);
    }
  }
  document.addEventListener("DOMContentLoaded", picker);
  var css = document.createElement("style");
  css.textContent = ".nvl-top{position:relative;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:999px;flex:none}.nvl-in{margin-inline-start:auto;color:#1C2024}body:not(.member):has(#vWelcome:not([hidden])) header.top>.nvl-in{display:none}.nvl-top svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7}.nvl-top:focus-within{outline:3px solid currentColor;outline-offset:1px}.nvl-sel{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}.nvl-set{font:inherit;font-size:16px;font-weight:700;min-height:44px;padding:8px 12px;border:1px solid #1C2024;border-radius:12px;background:#fff;color:#1C2024;max-width:100%}" +
    ":lang(zh) *,:lang(ja) *,:lang(ko) *,:lang(ar) *,:lang(hi) *,:lang(th) *{letter-spacing:0!important}:lang(ja) body,:lang(zh) body{line-break:strict}:is(:lang(zh),:lang(ja),:lang(ko),:lang(hi),:lang(th),:lang(ar)):is(.nvc-big,.nvs-w h2,.bl-head,.bl-l2,.tour-say h3){line-height:1.22!important}:lang(ar):is(h2,h3){line-height:1.35!important}:lang(ko) body{word-break:keep-all}:lang(de) p{hyphens:auto}html[lang] .cb-list li>div{min-width:0}html[lang] .cb-list li>div :is(b,small){overflow-wrap:anywhere;hyphens:auto}html[lang]:not(:lang(en)) .nvh2-l li{grid-template-columns:38px minmax(0,1.15fr) minmax(0,1fr)}html[lang]:not(:lang(en)) .nvh2-l li b{font-size:16px;line-height:1.2}html[lang]:not(:lang(en)) .nvh2-l li span{font-size:13px;line-height:1.2}@media(max-width:760px){html[lang]:not(:lang(en)) .nvh2-l{gap:6px}html[lang]:not(:lang(en)) .nvh2-l li{padding:6px 10px 6px 6px}html[lang]:not(:lang(en)) .nvh2:has(.nvh2-l) .nvh2-fig{width:min(56vw,26vh)}}[dir=rtl] input[type=range],[dir=rtl] video,[dir=rtl] canvas,[dir=rtl] svg,[dir=rtl] .nvs-frame,[dir=rtl] .nvc-ring,[dir=rtl] #nvcRing{direction:ltr}";
  document.head.appendChild(css);
  if (pick === "en") return;

  // ---------- word lookup ----------
  var L = LANGS.filter(function (l) { return l[0] === pick; })[0], D = {}, LOW = {}, PAT = [], PH = {}, PHP = [], OUT = new Set(), REV = new Map(), MEMO = new Map(), MISS = window.__nvMiss = new Set();
  function n1(s) { return s.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").replace(/\b(cat) and cow\b/gi, "$1-cow").trim(); } // "cat and cow" is one move, not a list
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function bare(s) { return s.replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]+ ?/gu, "").trim(); } // the app takes emoji out of some texts, so every phrase is also known without them
  window.__nvD = function (d) {
    for (var k in d) {
      var v = d[k]; if (!v) continue;
      if (k.charAt(0) === "=") { PH[k.slice(1)] = v.split("|"); if (k.indexOf("{}") > 0 && v.indexOf("|") > 0) PHP.push([new RegExp("^" + esc(n1(k.slice(1))).replace(/\\\{\\\}/g, "(.+?)") + "$"), v]); continue; }
      var k1 = n1(k); D[k1] = v; LOW[k1.toLowerCase()] = v;
      if (k1.indexOf("{}") >= 0) { var lit = k1.replace(/\{\}/g, "").replace(/[^A-Za-z]/g, ""); if (lit.length >= 3 || k1 === "Hi, {}!") PAT.push([k1, v, lit.length, null]); }
    }
    for (k in d) if (k.charAt(0) !== "=" && d[k] && (v = bare(k1 = n1(k))) !== k1 && /[A-Za-z]{2}/.test(v) && !D[v]) { D[v] = bare(d[k]); if (!LOW[v.toLowerCase()]) LOW[v.toLowerCase()] = D[v]; if (v.indexOf("{}") >= 0) { lit = v.replace(/[^A-Za-z]/g, "").length; if (lit >= 8) PAT.push([v, D[v], lit, null]); } }
    if (d["Back (body)"]) { NAVBACK = d.Back; D.Back = LOW.back = d["Back (body)"]; }
    PAT.sort(function (a, b) { return b[2] - a[2]; });
  };
  function fill(v, a) { var i = 0; return v.replace(/\{(\d?)\}/g, function (_, n) { var x = a[n ? n - 1 : i++]; return x == null ? "" : x; }); }
  function pat(s, weak) {
    for (var i = 0; i < PAT.length; i++) {
      var p = PAT[i]; if (p[2] > s.length || p[2] < 8 && (!weak || s.length > 60 || /, |: |[.!?] /.test(s) && !/, |: |[.!?] /.test(p[0]))) continue; // a short pattern ("{} min") is too weak for a long text, a list or two sentences
      if (!p[3]) p[3] = new RegExp("^" + esc(p[0]).replace(/\\\{\\\}/g, "(.*?)") + "$");
      var m = p[3].exec(s); if (m && m.slice(1).some(function (x, j) { return /[.!?] [A-Z]/.test(x.replace(/\d\. (Jan|Feb|Mär|Apr|Mai|Jun|Jul|Aug|Sep|Okt|Nov|Dez)/g, "")) && /^[.!?]/.test(p[0].split("{}")[j + 1]) || /[.!?] \d{1,3}( perfect)?$/.test(x) || / · /.test(x) && p[0].indexOf(" · ") < 0; })) continue; // "around {}." must not swallow the next sentence, "5 reps! 10 in a row!" is two sentences, "300 kcal · 24-30 g protein" two parts
      if (m) return fill(p[1], m.slice(1).map(function (x) { return /^e?s$/.test(x || "") ? "" : /^\d{1,2}\. \p{L}+\.?( \d{4})?$/u.test(x || "") ? x : /^\d+(st|nd|rd|th)$/.test(x || "") ? parseInt(x, 10) : x && /[A-Za-z]{2}/.test(x) ? t(x) : x; })); // English plural "s" and "50th" have no place in other languages
    }
    return "";
  }
  var CUT = [/(?<=[.!?…]["”']?)\s+(?=\S)/, /(?<=:) /, / (?=[·|•→+])|(?<=[·|•→+]) /, /(?<=,) /];
  function known2(s) { var n = []; return D[s] || LOW[s.toLowerCase()] || (n = [], s = s.replace(/\d+(?:[.,:]\d+)*/g, function (x) { n.push(x); return "{}"; }), n.length && D[s] ? fill(D[s], n) : ""); }
  function end(e) { return pick === "hi" && e === "." ? "।" : pick === "ar" && { ",": "،", ";": "؛", "?": "؟" }[e] ||  /^(zh|ja)/.test(pick) && { ".": "。", ":": "：", "!": "！", "?": "？" }[e] || e; }
  function look(s, deep) {
    if (D[s]) return D[s];
    var nums = [], z = s.replace(/\d+(?:[.,:]\d+)*/g, function (x) { nums.push(x); return "{}"; }), r;
    if (nums.length && D[z]) return fill(D[z], nums);
    if ((r = LOW[s.toLowerCase()])) return r;
    // symbols or emoji around the words: "🔥 Easy day:" -> look up "Easy day"
    var m = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(s);
    if (m && (m[1] || m[3]) && m[2] && m[2] !== s) { var tail = m[3]; for (var c = 0; c <= tail.length; c++) { r = D[m[2] + tail.slice(0, tail.length - c)] || LOW[(m[2] + tail.slice(0, tail.length - c)).toLowerCase()]; if (r) { var e = c ? tail.slice(tail.length - c) : ""; return m[1] + r + end(e); } } } // exact words first, patterns after
    if ((r = pat(s))) return r;
    if (m && (m[1] || m[3]) && m[2] && m[2] !== s && nums.length) { r = look(m[2], 9); if (r) return m[1] + r + end(m[3]); }
    if (deep === 9) return pat(s, 1);
    // several sentences, "Title: text", "a · b" or "a, b": every part must be known
    var zj = /^(zh|ja)/.test(pick);
    for (var q = 0; q < CUT.length; q++) {
      var cut = s.split(CUT[q]); if (cut.length < 2 || cut.length > 40) continue;
      var o = []; // longest run of parts that is known as one phrase first, then part by part
      for (var a = 0; a < cut.length;) {
        var r2 = "", e2 = Math.min(cut.length, a + 6); for (; e2 > a + 1; e2--) { r2 = known2(cut.slice(a, e2).join(" ")); if (r2) break; }
        if (!r2) r2 = /[A-Za-z]{2}/.test(cut[a]) ? look(cut[a], 1) : cut[a];
        if (!r2) { o = null; break; } o.push(r2); a = e2 > a + 1 ? e2 : a + 1;
      }
      if (!o) continue;
      return zj ? o.join("").replace(/,(?=[^\d\s])/g, "、").replace(/([^\x00-\x7f]):(?=[^\d\s])/g, "$1：") : o.join(" ");
    }
    return pat(s, 1);
  }
  var OWN = { zh: /\p{Script=Han}/u, "zh-hant": /\p{Script=Han}/u, ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, ko: /\p{Script=Hangul}/u, hi: /\p{Script=Devanagari}/u, ar: /\p{Script=Arabic}/u, th: /\p{Script=Thai}/u }[pick]; // already in this language (a name typed in it can still sit in an English sentence: "小星, your coach")
  var H24 = /^(de|fr|pt|id|ms|th|ar)$/.test(pick); // countries that write 22:00, not 10:00 pm (Malay and Arabic turn it back below: 10:00 malam, 10:00 م)
  function dayPart(r) { return !/^(ms|ar)$/.test(pick) ? r : r.replace(/\b(\d\d?)(:\d\d)\b/g, function (_, h, m) { return (h % 12 || 12) + m + (pick === "ar" ? h < 12 ? " ص" : " م" : h < 12 ? " pagi" : h < 14 ? " tengah hari" : h < 19 ? " petang" : " malam"); }); }
  function h24(s) { return s.replace(/\b(1[0-2]|[1-9])(:\d\d)? ?([ap])m\b/gi, function (_, h, m, x) { h = h % 12 + (/p/i.test(x) ? 12 : 0); return h + (m || ":00"); }); }
  // Arabic: the noun after a number changes with the number (5 أيام, 12 يومًا, 100 يوم), and arrows point the other way
  var NOUN = {}, NRE = null;
  if (pick === "ar") {
    "دقيقة,,دقائق|ثانية,,ثوانٍ|ساعة,,ساعات|يوم,يومًا,أيام|ليلة,,ليالٍ|أسبوع,أسبوعًا,أسابيع|شهر,شهرًا,أشهر|سنة,,سنوات|كوب,كوبًا,أكواب|خطوة,,خطوات|حركة,,حركات|تمرين,تمرينًا,تمارين|جولة,,جولات|مرة,,مرات|نقطة,,نقاط|صديق,صديقًا,أصدقاء|سؤال,سؤالًا,أسئلة|طبق,طبقًا,أطباق|قفزة,,قفزات|عدّة,,عدّات|مجموعة,,مجموعات|شارة,,شارات|مهمة,,مهمات|إجابة,,إجابات|سعرة,,سعرات|بديل,بديلًا,بدائل|جلسة,,جلسات|شيء,شيئًا,أشياء|نصيحة,,نصائح|درجة,,درجات|قبضة,,قبضات|جزء,جزءًا,أجزاء|حرف,حرفًا,أحرف|برنامج,برنامجًا,برامج".split("|").forEach(function (l) { var f = l.split(","); f[1] = f[1] || f[0]; f.forEach(function (w) { NOUN[w] = f; }); });
    NRE = new RegExp("(\\d+(?:[.,:]\\d+)*)( )(" + Object.keys(NOUN).sort(function (a, b) { return b.length - a.length; }).join("|") + ")(?:( )(متتالٍ|متتالية|متتاليًا))?(?![\\p{L}\\p{M}])", "gu");
  }
  function arab(s) {
    return s.replace(NRE, function (_, n, g, w, g2, adj) {
      var f = NOUN[w], x = n.replace(/,/g, ""), m = x % 100, i = /[.:]/.test(x) ? 0 : m >= 3 && m <= 10 || +x === 2 ? 2 : m > 10 ? 1 : 0;
      return n + g + f[i] + (adj ? g2 + (i === 2 || /ة$/.test(f[i]) ? "متتالية" : i === 1 ? "متتاليًا" : "متتالٍ") : "");
    }).replace(/([^\d\s]),(?=\s|$)/g, "$1،").replace(/[→←➜▸]/g, function (c) { return c === "←" ? "→" : c === "▸" ? "◂" : "←"; });
  }
  var DATE = /(\d{4}[年년] ?)?\d+ ?[月월] ?\d+ ?[日일]|\d+ (de )?[\p{L}\p{M}.॰]+( \d{4})?/gu; // a date the phone already wrote in this language
  function t(s) {
    if (typeof s !== "string" || !/[A-Za-z]{2}/.test(s) || OWN && OWN.test(s) && !/[a-z]{3}/.test(s)) return s;
    var k = n1(s); if (window.__nvSeen) window.__nvSeen.add(k); if (MEMO.has(k)) { var h = MEMO.get(k); return h ? s.match(/^\s*/)[0] + h + s.match(/\s*$/)[0] : s; }
    if (OUT.has(k)) return s;
    var r = ""; try { if (H24 && !D[k]) { var k2 = h24(k); if (k2 !== k) r = dayPart(/[A-Za-z]{2}/.test(k2) ? look(k2) : k2); } } catch (e) {}
    try { r = r || (OWN && OWN.test(k.replace(DATE, "")) ? pat(k) : look(k)); } catch (e) {}
    if (r && k.indexOf("...") < 0) r = r.replace(/([^.])\.\.+(?=\s|$)/g, "$1."); // "31. Aug." at the end of a sentence has one dot
    if (r && NRE) r = arab(r);
    if (MEMO.size > 8000) MEMO.clear();
    MEMO.set(k, r); if (!r) { MISS.add(k); return s; } OUT.add(n1(r)); REV.set(n1(r), k);
    return s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
  }

  // ---------- the coach's voice ----------
  // Spoken lines are put together from pieces ("Well done. Catch your breath. Coming up, " + move + tip). talk() finds the longest pieces it knows.
  // A piece with no translation yet is left out: silence is better than sudden English.
  var LEAD = /^(Next up,|Coming up,|First up,|First,|Then,)\s+(?=\S)/, UNIT = /\b(kcal|kg|cm|km|ml|min|Novamo|YouTube)\b/g, ENG = /\b(the|your|you|you're|and|with|then|this|that|of|is|it|it's|let's|keep|slowly|down|for)\b/i;
  function clean(k) { // the translation of k, or "" when any of it would still be English
    var r = known2(k) || /\.$/.test(k) && (r = known2(k.slice(0, -1))) && r + end("."), z; if (r) return NRE ? arab(r) : r;
    r = t(k); if (r === k && /[A-Za-z]{2}/.test(k) && !D[k] && !OUT.has(k)) return "";
    z = r.replace(UNIT, ""); return (OWN ? /[A-Za-z][a-z]/ : ENG).test(z) ? "" : r;
  }
  function slots(c) { // "Okay! {} instead.": every slot is a short piece that is known too
    for (var i = 0; i < PAT.length; i++) {
      var p = PAT[i], m; if (p[2] < 8 || p[2] > c.length || /[,.!?:]\s?\{\}$/.test(p[0])) continue; // "Next up,{}" would swallow the move and lose its tip
      if (!p[3]) p[3] = new RegExp("^" + esc(p[0]).replace(/\\\{\\\}/g, "(.*?)") + "$");
      if (!(m = p[3].exec(c))) continue;
      var a = m.slice(1).map(function (x) { return !/[A-Za-z]{2}/.test(x) ? x : /[.!?] /.test(x) ? "" : clean(x); });
      if (a.every(function (x, j) { return x || !m[j + 1]; })) return fill(p[1], a);
    }
    return "";
  }
  function talk(s) {
    var k = n1(String(s)), P = [], o = [], r; if (!/[A-Za-z]{2}/.test(k)) return k;
    if (D[k]) return clean(k);
    k.split(CUT[0]).forEach(function (x) { for (var m; (m = LEAD.exec(x)); x = x.slice(m[0].length)) P.push(m[1]); P.push(x); });
    for (var i = 0; i < P.length;) {
      for (var e = Math.min(P.length, i + 8), r = ""; e > i; e--) {
        var c = P.slice(i, e).join(" "); if (/^(First|Then),$/.test(P[i - 1])) c = c.charAt(0).toUpperCase() + c.slice(1);
        r = known2(c) ? clean(c) : fill(known2(c + " {}"), []).trim() || slots(c) || (e - i === 1 ? clean(c) : ""); // "Step 3." and "… so here's how." are only known with their text behind them
        if (r) break;
      }
      if (r) o.push(r); i = Math.max(e, i + 1);
    }
    return o.join(/^(zh|ja)/.test(pick) ? "" : " ");
  }

  // ---------- the page ----------
  var EN = new WeakMap(), ATT = ["placeholder", "aria-label", "title", "alt"], SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  // The teen's own words in the chat are never changed, except a question they tapped (a chip): that one is ours, a whole known phrase of 3 words or more.
  function own(el) { var s; return el.matches(".nvc-msg.u") && !((s = el.textContent.trim()).split(" ").length > 2 && D[s]); }
  function off(el) { if (!el || SKIP[el.nodeName] || (el.closest && el.closest("[data-nolang],[contenteditable=true]"))) return true; var u = el.closest && el.closest(".nvc-msg.u"); return !!u && own(u); }
  function put(n, en, out) { EN.set(n, { en: en, out: out }); if (n.nodeValue !== out) n.nodeValue = out; }
  // One English word, two meanings: "Back" is the go-back button only in a plain button, everywhere else (body part chips, "Back day") it is the body part. "Set" in a small tag means "already set".
  var NAVBACK = "", BODY = "[data-pt],[data-nvc-do^='pk:'],[data-lq-pt],[data-mis-p],[data-ez-p],[data-care-ez]";
  function two(n, v) {
    var m = /^(\s*[‹←<]?\s*)(Back|Set)(\s*)$/.exec(v), e = n.parentNode; if (!m || !e || !e.closest) return "";
    var r = m[2] === "Set" ? e.matches(".nvc-tag") && D["Set (done)"] : e.closest("button,a") && !e.closest(BODY) && NAVBACK; return r ? m[1] + r + m[3] : "";
  }
  function text(n) { var v = n.nodeValue, h = EN.get(n); if (h && h.out === v) return; if (h) EN.delete(n); if (NRE && /^[\s→←➜]+$/.test(v)) return put(n, v, arab(v)); if (NRE && /^[\d.,:\s\/+()]*\d ?[hdmL](?![A-Za-z])/i.test(v)) return put(n, v, v.replace(/(\d) ?([hdmL])(?![A-Za-z])/gi, function (_, x, u) { return x + " " + { h: "س", d: "ي", m: "د", l: "لتر" }[u.toLowerCase()]; })); if (!/[A-Za-z]{2}/.test(v)) return; var r = two(n, v) || t(v); if (r !== v) put(n, v, NRE ? after(n, r) : r); }
  function after(n, r) { // "42" and "days" in two boxes: the word still has to fit the number
    var w = /^\s*([\p{L}\p{M}]+)/u.exec(r); if (!w || !NOUN[w[1]]) return r;
    var b = n.previousSibling || n.parentNode.previousSibling, m = b && /(?:^|\D)(\d[\d.,]*)\s*$/.exec(b.textContent || ""); if (!m) return r;
    var o = arab(m[1] + " " + r.trim()); return r.replace(r.trim(), o.slice(m[1].length + 1));
  }
  function nodes(el) { var w = document.createTreeWalker(el, 4), a = [], n; while ((n = w.nextNode())) if (n.nodeValue.trim() && !SKIP[n.parentNode.nodeName]) a.push(n); return a; }
  // Sentences cut into pieces by <em>, <b> or word-by-word motion are translated whole ("=" entries), then shared over the pieces with "|".
  var WHOLE = "h1,h2,h3,p,li,.ln,.nvs-w h2,label,summary,button,.note,blockquote,small", SPLIT = ".nvc-big .ln, .nvs-w h2, .nvh2-t, .nvh2-s";
  function whole(el) {
    if (el.childElementCount === 0 || el.childElementCount > 40) return;
    var ns = nodes(el); if (ns.length < 2 || ns.length > 60) return; if (ns.some(function (n) { return EN.has(n) && EN.get(n).out === n.nodeValue; })) return;
    var raw = n1(ns.map(function (n) { return n.nodeValue; }).join(el.matches(SPLIT) ? " " : "")); if (raw.length > 400 || !/[A-Za-z]{2}/.test(raw)) return;
    var p = PH[raw]; PHP.some(function (x) { var m = !p && x[0].exec(raw); if (m) p = fill(x[1], m.slice(1).map(t)).split("|"); return p; }); // "Your <b>Get stronger</b> plan"
    if (!p && el.matches(SPLIT)) { var r = t(raw); if (r !== raw) p = [r]; }
    if (p) ns.forEach(function (n, i) { put(n, n.nodeValue, i < p.length ? (i === ns.length - 1 ? p.slice(i).join("") : p[i]) : ""); });
  }
  function attrs(el) { for (var i = 0; i < 4; i++) { var a = ATT[i], v = el.getAttribute(a); if (v && /[A-Za-z]{2}/.test(v)) { var r = v === "Back" && NAVBACK || t(v); if (r !== v) el.setAttribute(a, r); } } }
  function tree(el) {
    if (el.nodeType === 3) { if (!off(el.parentNode)) text(el); return; }
    if (el.nodeType !== 1 || off(el)) return;
    if (el.matches(WHOLE)) whole(el); el.querySelectorAll(WHOLE).forEach(function (x) { if (!off(x)) whole(x); });
    if (el.hasAttributes()) attrs(el); el.querySelectorAll("[placeholder],[aria-label],[title],[alt]").forEach(function (x) { if (!x.closest("[data-nolang]")) attrs(x); });
    var w = document.createTreeWalker(el, 5, function (n) { return n.nodeType === 1 && (SKIP[n.nodeName] || n.hasAttribute("data-nolang") || own(n)) ? 2 : n.nodeType === 3 ? 1 : 3; }), n, a = [];
    while ((n = w.nextNode())) a.push(n); a.forEach(text);
  }
  var MO = new MutationObserver(function (L) {
    var S = new Set();
    L.forEach(function (m) { if (m.type === "childList") m.addedNodes.forEach(function (n) { S.add(n); }); else if (m.type === "characterData") S.add(m.target); else if (m.target.nodeType === 1 && !off(m.target)) attrs(m.target); });
    S.forEach(function (n) { if (!n.isConnected) return; for (var p = n.parentNode; p; p = p.parentNode) if (S.has(p)) return; if (n.nodeType === 1 && n.parentNode && n.parentNode.matches && n.parentNode.matches(SPLIT)) n = n.parentNode; tree(n); });
  });
  MO.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATT });
  document.addEventListener("DOMContentLoaded", function () { tree(document.body); var ti = t(document.title); if (ti !== document.title) document.title = ti; });

  // App code that reads its own words back from the screen still gets the English ones.
  function patch(proto, name) {
    var d = Object.getOwnPropertyDescriptor(proto, name); if (!d || !d.get) return;
    Object.defineProperty(proto, name, { configurable: true, enumerable: d.enumerable, set: d.set, get: function () {
      if (this.nodeType !== 1) return d.get.call(this);
      var ns = nodes(this), any = ns.some(function (n) { return EN.has(n); }); if (!any) return d.get.call(this);
      if (name === "textContent") { var w = document.createTreeWalker(this, 4), o = "", n; while ((n = w.nextNode())) { var h = EN.get(n); o += h && h.out === n.nodeValue ? h.en : n.nodeValue; } return o; }
      return ns.filter(function (n) { return n.parentNode.getClientRects().length; }).map(function (n) { var h = EN.get(n); return (h && h.out === n.nodeValue ? h.en : REV.get(n1(n.nodeValue)) || n.nodeValue).trim(); }).join("\n"); // REV: a title that lost its emoji after it was translated
    } });
  }
  patch(Node.prototype, "textContent"); patch(HTMLElement.prototype, "innerText");

  // ---------- dates, voice, pop-ups, sharing, pictures ----------
  ["toLocaleDateString", "toLocaleTimeString", "toLocaleString"].forEach(function (f) { var o = Date.prototype[f]; Date.prototype[f] = function (l, a) { var r = o.call(this, l === undefined || Array.isArray(l) && !l.length ? L[2] + (pick === "ar" ? "-u-nu-latn-ca-gregory" : pick === "th" ? "-u-ca-gregory" : "") : l, a); return pick === "ar" && a && a.weekday === "short" ? r.replace(/^ال/, "") : r; }; });
  if (pick !== "fr") { var nl = Number.prototype.toLocaleString; Number.prototype.toLocaleString = function (l, a) { return nl.call(this, l === undefined ? L[2] + "-u-nu-latn" : l, a); }; } // 2.050 kcal in Brazil; French puts a space in numbers, which would split them in two
  ["alert", "confirm", "prompt"].forEach(function (f) { var o = window[f]; if (o) window[f] = function (m) { var a = [].slice.call(arguments); a[0] = t(String(m == null ? "" : m)); return o.apply(window, a); }; });
  try { if (navigator.share) { var sh = navigator.share.bind(navigator); navigator.share = function (d) { d = Object.assign({}, d); if (d.text) d.text = t(d.text); if (d.title) d.title = t(d.title); return sh(d); }; } } catch (e) {}
  try { var ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s) { var a = [].slice.call(arguments); a[0] = t(String(s)); return ft.apply(this, a); }; } catch (e) {}
  try {
    var sp = window.speechSynthesis, sk = sp && sp.speak.bind(sp), pre = L[2].slice(0, 2);
    var voice = function () { var V = sp.getVoices().filter(function (v) { return v.lang.replace("_", "-").toLowerCase().indexOf(pre) === 0; }), full = V.filter(function (v) { return v.lang.replace("_", "-").toLowerCase() === L[2].toLowerCase(); }), P = full.length ? full : V; return P.filter(function (v) { return /natural|neural|enhanced|premium|google/i.test(v.name); })[0] || P[0] || null; };
    if (sp) sp.speak = function (u) {
      var x = String(u.text), r = u.nv ? x : u.nvOwn ? t(x) : talk(x); // nv: say() translated it already; nvOwn: a chat reply, which can be in any language
      if (!r) { if (u.onend) setTimeout(function () { u.onend(); }, 0); return; }
      if (u.nvOwn && r === x && !(OWN && OWN.test(x))) return sk(u);
      u.text = r; u.lang = L[2]; u.voice = voice(); sk(u);
    };
  } catch (e) {}

  // ---------- small hooks used inside index.html ----------
  function grams(s) { s = String(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim(); var o = new Set(); if (/^(zh|ja|th)/.test(pick)) { s = s.replace(/ /g, ""); for (var i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); } else s.split(" ").forEach(function (w) { if (w.length > 2) o.add(w.length > 6 ? w.slice(0, 6) : w); }); return o; }
  var DF = null;
  window.__nvL = {
    code: pick, name: L[1], tag: L[2], t: t, say: talk,
    // Guide search for questions typed in this language: compares with the translated questions and answers
    find: function (txt, items) {
      var Q = grams(txt); if (!Q.size) return [];
      if (!DF) { DF = { q: items.map(function (x) { return grams(t(x[0])); }), a: items.map(function (x) { return grams(t(x[1])); }), n: {} }; DF.q.forEach(function (g, i) { new Set([].concat(Array.from(g), Array.from(DF.a[i]))).forEach(function (w) { DF.n[w] = (DF.n[w] || 0) + 1; }); }); }
      var tot = 0; Q.forEach(function (w) { tot += Math.log(1 + items.length / (DF.n[w] || items.length)); });
      return items.map(function (x, i) { var s = 0, hit = 0; Q.forEach(function (w) { var id = Math.log(1 + items.length / (DF.n[w] || items.length)); if (DF.q[i].has(w)) { s += 3 * id; hit += id; } else if (DF.a[i].has(w)) { s += id; hit += id * 0.6; } }); return { i: i, s: s, cov: tot ? hit / tot : 0 }; }).filter(function (r) { return r.cov > 0.3; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
    },
    chat: function (m) { return m + "\n\n(Please answer in " + L[1] + ".)"; }
  };
  // longer words: shrink the welcome headline to one line, and leave Log in to the link below when the top bar is too narrow
  function fit() {
    document.querySelectorAll(".bl-head .bl-l1, .bl-head .bl-l2").forEach(function (e) { e.style.fontSize = ""; var w = e.clientWidth, n = e.scrollWidth; if (w && n > w + 1) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * w / n * 0.98 + "px"; });
    var g = document.querySelector("header.top .top-guest"), b = g && g.querySelectorAll("button, a"); if (!b || b.length < 2) return;
    b[0].style.display = ""; if (g.getBoundingClientRect().right > innerWidth - 15 || document.documentElement.scrollWidth > innerWidth + 1) b[0].style.display = "none";
  }
  window.addEventListener("load", function () { fit(); setTimeout(fit, 1200); var r = document.getElementById("blRot"); if (r) new MutationObserver(function () { requestAnimationFrame(fit); }).observe(r, { childList: true, characterData: true, subtree: true }); });
  window.addEventListener("resize", fit);
  document.documentElement.lang = pick === "zh" ? "zh-Hans" : pick === "zh-hant" ? "zh-Hant" : pick;
  // ---------- right to left ----------
  // Arabic reads from the right. The app's own styles say left and right, so every rule is mirrored here when the page loads; new rules in an app update are mirrored too.
  if (pick === "ar") {
    document.documentElement.dir = "rtl";
    var LTR = /svg|canvas|video|input\[type|\.nvs-(frame|words|w\b|pic|cw|xw)|nvc-ring|#nvcRing|\[dir=/i, PAIR = [["margin-left", "margin-right"], ["padding-left", "padding-right"], ["border-left-width", "border-right-width"], ["border-left-style", "border-right-style"], ["border-left-color", "border-right-color"], ["border-top-left-radius", "border-top-right-radius"], ["border-bottom-left-radius", "border-bottom-right-radius"]], seen = new WeakSet();
    var swap = function (st, a, b) { var x = st.getPropertyValue(a), y = st.getPropertyValue(b), p = st.getPropertyPriority(a), q = st.getPropertyPriority(b); if (x === y || (!x && !y)) return; if (y) st.setProperty(a, y, q); else st.removeProperty(a); if (x) st.setProperty(b, x, p); else st.removeProperty(b); };
    var flip = function (rules, inKey) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i], st = r.style;
        if (r.cssRules && r.cssRules.length) flip(r.cssRules, r.type === 7);
        if (!st || inKey || r.selectorText && LTR.test(r.selectorText) || !/left|right|margin|padding|border|inset/.test(r.cssText)) continue;
        PAIR.forEach(function (p) { swap(st, p[0], p[1]); });
        var l = st.left, rt = st.right, al = st.textAlign, fl = st.cssFloat;
        if (l !== rt && !(/^50%$/.test(l) || /translate(X|3d)?\(-50%/.test(st.transform))) swap(st, "left", "right");
        if (al === "left" || al === "right") st.setProperty("text-align", al === "left" ? "right" : "left", st.getPropertyPriority("text-align"));
        if (fl === "left" || fl === "right") st.cssFloat = fl === "left" ? "right" : "left";
        if (/^(left|0(%|px)?)\b/.test(st.transformOrigin)) st.transformOrigin = st.transformOrigin.replace(/^(left|0(%|px)?)/, "right");
      }
    };
    var mirror = function () { [].forEach.call(document.styleSheets, function (s) { if (seen.has(s) || s.ownerNode === css) return; try { var R = s.cssRules; seen.add(s); flip(R); } catch (e) {} }); };
    mirror(); new MutationObserver(function (M) { if (M.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeName === "STYLE" || n.nodeName === "LINK"; }); })) mirror(); }).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", mirror);
    css.textContent += '[style*="text-align:left"]{text-align:right!important}:has(>.bll-track),#feed{direction:ltr}#feed>*,.bll-mini,.nvs-scr .nvs-pg:not(.nvs-app){direction:rtl}[dir=rtl] *{font-style:normal!important}.heat-days{font-size:.5rem}.heat-row{gap:4px}svg:has(> path:is([d^="m15 18-6-6"],[d^="m9 18 6-6"],[d^="M9 6l6 6"],[d^="M15 6l-6 6"],[d^="m12 5 7 7"],[d^="M12 5l7 7"],[d^="m12 19-7-7"])){transform:scaleX(-1)}body #vQuiz .opts-days .opt b{font-size:10.5px!important}'; // arrows and chevrons
  }
  var src = (document.currentScript && document.currentScript.src || "lang/nv-lang.js").replace(/nv-lang\.js.*$/, "") + pick + ".js?v=" + READY[pick];
  // slow or broken connection: try again without holding the page, then translate what is already on screen
  window.__nvRetry = function () { var n = 0; (function go() { if (n++ > 4) return; setTimeout(function () { var x = document.createElement("script"); x.src = src + "&r=" + n; x.onload = function () { MEMO.clear(); OUT.clear(); tree(document.body); }; x.onerror = go; document.head.appendChild(x); }, n * 1500); })(); };
  document.write('<script src="' + src + '" onerror="__nvRetry()"><\/script>');
})();
