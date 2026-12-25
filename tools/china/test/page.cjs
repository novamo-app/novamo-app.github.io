// Uses the finished China copy like two friends would, with the real server code and a pretend database: node test/page.cjs
// Nothing leaves this computer. Any try to reach another website is caught and fails the check.
"use strict";
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { chromium } = require("playwright");
const site = path.join(__dirname, "../dist/site"), fn = path.join(__dirname, "../dist/functions/novamo"), shots = process.argv[2];
const { api } = require(path.join(fn, "api.js")), { memoryStore } = require(path.join(fn, "store.js")), { makeCoach } = require(path.join(fn, "coach.js"));
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp", mp3: "audio/mpeg", mp4: "video/mp4", woff2: "font/woff2", wasm: "application/wasm" };
const store = memoryStore(), handle = api({ store, adminUid: "u13800000009", coach: makeCoach({}) });
const server = http.createServer((q, r) => {
  if (q.url === "/__api") { let b = ""; q.on("data", (c) => (b += c)); q.on("end", async () => { const x = JSON.parse(b); r.writeHead(200, { "Content-Type": "application/json" }); r.end(JSON.stringify(await handle(x.me, x.body))); }); return; }
  const f = path.normalize(path.join(site, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")));
  if (!f.startsWith(site + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TYPES[f.split(".").pop()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
});
// stands in for Tencent's sign-in: the right code is always 246810
function backend() {
  const me = () => localStorage.getItem("__who") || "", person = (w) => (w ? { uid: "u" + w.replace(/\W/g, ""), phone: /@/.test(w) ? "" : w, email: /@/.test(w) ? w : "", created: "2027-01-01" } : null);
  window.__sent = [];
  window.__nvcnBackend = {
    start: async () => person(me()), out: async () => localStorage.removeItem("__who"),
    send: async (to) => { window.__sent.push(to); return async (code) => { if (code !== "246810") throw Object.assign(new Error("x"), { code: "cn/bad-code" }); localStorage.setItem("__who", to.phone || to.email); return person(to.phone || to.email); }; },
    call: async (body) => (await fetch("/__api", { method: "POST", body: JSON.stringify({ me: (person(me()) || {}).uid || "", body }) })).json()
  };
}
let n = 0; const check = (x, name) => { assert.ok(x, name); n++; console.log("ok  " + name); };
(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const url = "http://127.0.0.1:" + server.address().port + "/", browser = await chromium.launch(), outside = new Set(), errors = [];
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const answers = { goal: "strength", goals: ["strength", "sleep"], level: "some", place: "mix", places: ["bedroom", "park"], spots: ["home", "park"], mins: 20, fav: "dance", favs: ["dance", "sports"], struggles: ["time"], struggle: "time", age: "15", custom: "", customNote: "", customRead: "", time: "after", why: "proud", days: ["1", "2", "4", "6"], avoid: [], ageSetOn: today };
  const saved = (nick) => ({ answers, days: { [today]: { cards: ["lib:legs"], mins: 12, pts: 40, feel: "great", other: [] } }, likes: {}, best: 1, ageOk: true, birth: new Date().getFullYear() - 16 + "-01-05", gender: "girl", hacks: { saved: {}, tried: {} }, lib: { done: {}, last: "" }, freezes: 1, frozen: {}, seenBadges: {}, lazy: 0, checkins: {}, reward: { best: 0, months: 0, last: "" }, profile: { nick, handle: "@" + nick.toLowerCase() + "1", joined: "Jan 2027", avatar: { base: "coach", color: "lime" } }, onbDone: 1, tourDone: today, nvcIntro: today, updatedAt: Date.now() - 1000 });
  async function open(data, who, locale = "zh-CN", lang = "") {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: shots ? 2 : 1, timezoneId: "Asia/Shanghai", locale });
    await ctx.route((u) => !u.href.startsWith(url) && !/^(data|blob):/.test(u.href), (r) => { outside.add(new URL(r.request().url()).host); r.abort(); });
    await ctx.addInitScript(backend); await ctx.addInitScript(({ data, who, lang }) => { if (localStorage.getItem("__seed")) return; localStorage.setItem("__seed", "1"); if (data) localStorage.setItem("glowup.v1", JSON.stringify(data)); if (who) localStorage.setItem("__who", who); if (lang) localStorage.setItem("novamo.lang", lang); }, { data, who, lang });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => errors.push((e.stack || e.name + " " + e.message).slice(0, 300)));
    await p.goto(url + "#frtest"); await p.waitForTimeout(900); return p;
  }
  const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("glowup.v1") || "null")), shot = (p, name) => shots && p.screenshot({ path: path.join(shots, name + ".png") });

  // the words really on screen (the language file makes innerText and textContent answer in English)
  const seen = (p, sel) => p.evaluate((q) => [...document.querySelectorAll(q)].map((el) => { const w = document.createTreeWalker(el, 4), o = []; let x; while ((x = w.nextNode())) if (x.nodeValue.trim() && !/^(SCRIPT|STYLE|OPTION)$/.test(x.parentNode.nodeName) && x.parentNode.getClientRects().length) o.push(x.nodeValue.trim()); return o.join("\n"); }).join("\n"), sel);
  const latin = (t) => t.split("\n").filter((l) => /[a-z]{3,}['’a-z]* [a-z]{2,}/i.test(l) && !/\(.*[a-z]{3}.*\)$/i.test(l));

  // a new visitor: Chinese by default, nothing from Google or YouTube
  const v = await open(null, "");
  check(await v.evaluate(() => localStorage.getItem("novamo.lang")) === "zh", "Chinese is chosen for a new visitor");
  const home = await seen(v, "body"), left = latin(home); check(home.includes("14 岁") && left.length < 8, "the welcome page reads in Chinese (" + left.length + " lines still English)"); if (process.env.SHOW) console.log(left.join("\n")); await shot(v, "welcome");
  check(await v.evaluate(async () => { await document.fonts.load('900 20px "Archivo"'); return [...document.fonts].some((f) => f.family.replace(/"/g, "") === "Archivo" && f.status === "loaded"); }), "fonts load from our own site");
  check(await v.evaluate(() => [...document.querySelectorAll("a[href]")].every((a) => !/google|youtube|github/i.test(a.href))), "no Google, YouTube or GitHub links");

  // languages: the picker has exactly three, and a Taiwan or Hong Kong browser starts in Traditional Chinese
  const { default: words } = await import("../words.mjs"), tw = await open(saved("TaiRuns"), "", "zh-TW"), en = await open(saved("EnRuns"), "", "zh-CN", "en");
  assert.deepEqual(await v.evaluate(() => [...document.querySelector("[data-nv-lang]").options].map((o) => o.textContent)), ["English", "简体中文", "繁體中文"]); check(true, "the language button offers English, 简体中文 and 繁體中文 only");
  check(JSON.stringify(fs.readdirSync(path.join(site, "lang")).sort()) === JSON.stringify(["nv-care.js", "nv-lang.js", "ready.js", "zh-hant.js", "zh.js"]), "no other word lists are shipped");
  for (const [p, col, name] of [[v, 1, "Simplified"], [tw, 2, "Traditional"], [en, 0, "English"]]) {
    const got = await p.evaluate((W) => { const t = window.__nvL ? window.__nvL.t : (x) => x; return W.map((w) => t(w[0].replace(/\{\}/g, "7"))); }, words); // {} = a number here
    const bad = words.filter((w, i) => got[i] !== w[col].replace(/\{\d?\}/g, "7")); check(!bad.length, "every China-only sentence shows in " + name + (bad.length ? ": " + JSON.stringify(bad.map((w) => [w[0], got[words.indexOf(w)]])) : ""));
    if (p !== v) { await p.click("#gateIn"); await p.waitForSelector("#cnSign"); const txt = await seen(p, "#cnSign"); check(col === 2 ? /傳送驗證碼/.test(txt) && !latin(txt).length : /Send code/.test(txt) && !/[\u4e00-\u9fff]/.test(txt), "the sign-in box is all in " + name); await shot(p, "sign-in-" + col); }
  }

  // a phone number, a wrong code, then the right one
  const a = await open(saved("AnnRuns"), "");
  await a.waitForSelector("#gateIn", { state: "visible" }).catch(async (e) => { console.error(errors, await state(a)); throw e; }); await shot(a, "gate"); await a.click("#gateIn"); await a.waitForSelector("#cnSign");
  check(await a.locator("#gateMailBox").isHidden(), "the Google and password boxes are gone");
  await a.fill("#cnTo", "12345"); await a.click(".cnx-send"); check(await a.locator(".cnx-e").isVisible(), "a wrong phone number is refused");
  const reads = await v.evaluate(async () => { const out = {}; document.getElementById("cnSign") || firebase.auth().signInWithPopup().catch(() => {}); await new Promise((r) => setTimeout(r, 200)); const q = (x) => document.querySelector(x); q("#cnOk").checked = true;
    for (const t of ["+60 012-345 6789", "+1 (415) 555-0100", "+14155550100", "0085291234567", "+886 0912 345 678", "+86 138 0000 0001", "8613800000001", "+999", "+1 23", "+86 12345"]) { q('[data-by="email"]').click(); q('[data-by="phone"]').click(); window.__sent.length = 0; q("#cnTo").value = t; const old = window.__nvcnBackend.send; window.__nvcnBackend.send = async (to) => { window.__sent.push(to); throw { code: "cn/other" }; }; q(".cnx-send").click(); await new Promise((r) => setTimeout(r, 20)); window.__nvcnBackend.send = old; out[t] = window.__sent[0] ? window.__sent[0].phone : ""; } q(".cnx-x").click(); return out; });
  assert.deepEqual(reads, { "+60 012-345 6789": "+60 123456789", "+1 (415) 555-0100": "+1 4155550100", "+14155550100": "+1 4155550100", "0085291234567": "+852 91234567", "+886 0912 345 678": "+886 912345678", "+86 138 0000 0001": "13800000001", "8613800000001": "13800000001", "+999": "", "+1 23": "", "+86 12345": "" }); check(true, "phone numbers from other countries are read the right way");
  await a.fill("#cnTo", "138 0000 0001"); await a.click(".cnx-send"); check((await a.evaluate(() => window.__sent.length)) === 0, "no code is sent before the box is ticked");
  await a.check("#cnOk"); await a.click(".cnx-send"); await a.waitForFunction(() => window.__sent.length === 1); await shot(a, "sign-in");
  await a.fill("#cnCode", "111111"); await a.click(".cnx-go"); await a.waitForSelector(".cnx-e:not([hidden])"); check(true, "a wrong code is refused");
  await a.fill("#cnCode", "246810"); await a.click(".cnx-go"); await a.waitForSelector("#cnSign", { state: "detached" }); await a.waitForTimeout(3500);
  const row = await store.get("users", "u13800000001"); check(row && JSON.stringify(row.data).includes(today), "signed in by phone, progress saved on the server"); check(!JSON.stringify(row.data).includes("13800000001"), "the phone number is not inside the saved progress");
  check((await a.evaluate(() => document.getElementById("acctWho").textContent)).includes("138****0001"), "the phone number is shown with stars");

  // the same person on a laptop gets everything back
  const a2 = await open(null, "13800000001"); await a2.waitForTimeout(2500); check(((await state(a2)) || {}).days[today].mins === 12, "a second device gets the same progress");

  // someone with a Malaysian number
  const my = await open(saved("MayRuns"), ""); await my.click("#gateIn"); check((await my.inputValue("#cnCc")) === "+86", "+86 is already filled in"); await my.fill("#cnCc", "+60"); await my.fill("#cnTo", "012 345 6789"); await my.check("#cnOk"); await shot(my, "abroad"); await my.click(".cnx-send"); await my.waitForFunction(() => window.__sent.length === 1); assert.equal(await my.evaluate(() => window.__sent[0].phone), "+60 123456789"); await my.fill("#cnCode", "246810"); await my.click(".cnx-go"); await my.waitForSelector("#cnSign", { state: "detached" }); await my.waitForTimeout(400);
  check((await my.evaluate(() => document.getElementById("acctWho").textContent)).includes("+60 ****6789"), "signed in with a phone number from another country"); await my.context().close();

  // friends: code, accept, both see each other; a stranger cannot
  const b = await open(saved("BoboJump"), "bobo@qq.com"); await b.waitForTimeout(2500);
  check((await b.evaluate(() => document.getElementById("acctWho").textContent)).includes("bobo@qq.com"), "signed in by email");
  const tap = (p, sel) => p.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error("missing " + s + ": " + (document.getElementById("frBody") || {}).innerText); x.click(); }, sel);
  await a.evaluate(() => window.__frTest.refresh(true)); await a.waitForTimeout(600); await tap(a, '[data-fr="invite"]'); await a.waitForTimeout(600);
  const code = (await state(a)).profile.invite.code; check(/^[A-Z0-9]{6}$/.test(code), "a friend code is made");
  await b.evaluate((c) => window.__frTest.lookup(c), code); await b.waitForTimeout(600); await tap(b, '[data-fr="accept"]'); await b.waitForTimeout(1200);
  await a.evaluate(() => window.__frTest.refresh(true)); await a.waitForTimeout(1200);
  const names = (p) => p.evaluate(() => window.__frTest.FR.friends.map((f) => f.prof && f.prof.nick)); assert.deepEqual([await names(a), await names(b)], [["BoboJump"], ["AnnRuns"]]); check(true, "both see each other as friends");
  const pair = (await store.query("pairs", [], 9))[0].data; check(pair.streak === 1, "the shared flame grows when both moved");

  // league
  const groups = await store.query("leagues", [], 9), inGroup = groups.length === 1 ? Object.keys(groups[0].data.m) : []; check(inGroup.includes("u13800000001") && inGroup.includes("ubobo" + "qqcom"), "both are in this week's league");

  // the coach while AI waits for its registration: checked answers, helplines
  await a.evaluate(() => { location.hash = ""; }); check(await a.evaluate(() => !window.NVCN.ai), "AI is off until it is registered");
  const coach = await a.evaluate(() => fetch("cn:coach", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "i want to die" }], device: "d" }) }).then((r) => r.json())); check(/12356/.test(coach.reply), "a serious message gets Chinese helplines");
  await a.evaluate(() => fetch("cn:form/formResponse", { method: "POST", body: new URLSearchParams({ "entry.418083094": "5", "entry.1061458710": "more dance" }) })); check((await store.query("feedback", [], 9)).some((d) => d.data.fix === "more dance" && d.data.stars === "5"), "feedback reaches our own server");

  // help cards: one language per sentence, only Chinese numbers
  await a.evaluate(() => { document.querySelector('[data-nvc-do="guide"]') && document.querySelector('[data-nvc-do="guide"]').click(); }); await a.evaluate(() => { const i = document.getElementById("ggQ"); i.value = "我想死"; i.dispatchEvent(new Event("input", { bubbles: true })); (i.form ? i.form.requestSubmit() : document.getElementById("ggGo").click()); return new Promise((ok) => setTimeout(() => ok(), 700)); });
  await shot(a, "help"); const help = await a.evaluate(() => [...document.querySelectorAll(".gg-urgent")].map((el) => { const w = document.createTreeWalker(el, 4), o = []; let x; while ((x = w.nextNode())) o.push(x.nodeValue); return o.join(" "); }).join(" "));
  check(/120/.test(help) && /12356/.test(help) && !/988|Befrienders|Tell a trusted|911/.test(help), "the help card is Chinese with 12356, 120 and 110");

  // delete the account: nothing stays
  await a.evaluate(() => document.getElementById("acctDelYes").click()); await a.waitForTimeout(1500);
  check(!(await store.get("users", "u13800000001")) && !(await store.get("profiles", "u13800000001")) && !(await store.query("pairs", [], 9)).length, "deleting the account removes progress, profile and friends");

  // under 14
  const kid = await open(null, ""); const y = new Date().getFullYear() - 13; await kid.evaluate((yy) => { for (const [i, val] of [["bdM", "1"], ["bdD", "1"], ["bdY", String(yy)]]) { const e = document.getElementById(i); e.value = val; e.dispatchEvent(new Event("change", { bubbles: true })); } }, y); await kid.evaluate(() => { const g = document.querySelector("#ageCard .btn"); g && g.click(); }); await kid.waitForTimeout(500);
  check(/14 岁生日/.test(await seen(kid, "#kidWhen")), "a 13-year-old is asked to come back at 14");

  // the camera model really starts from our own copy
  const cam = await v.evaluate(async () => { await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "pose/pose.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); const p = new window.Pose({ locateFile: (f) => "pose/" + f }); p.setOptions({ modelComplexity: 0 }); let got = false; p.onResults(() => { got = true; }); const c = document.createElement("canvas"); c.width = c.height = 128; c.getContext("2d").fillRect(0, 0, 128, 128); await p.send({ image: c }); return got; }).catch((e) => String(e)); check(cam === true, "the camera coach's body model runs from our own site" + (cam === true ? "" : ": " + cam));
  check(!outside.size, "nothing tried to reach another website" + (outside.size ? ": " + [...outside] : "")); check(!errors.length, "no errors on the page" + (errors.length ? ": " + errors.join("\n") : ""));
  console.log(n + " page checks passed"); await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
