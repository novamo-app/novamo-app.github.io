// Checks the China server's rules with a pretend database: node test/server.cjs (run build.mjs once before, it makes care.gen.js)
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const dir = path.join(__dirname, "../dist/functions/novamo"); if (!fs.existsSync(path.join(dir, "care.gen.js"))) { console.error("Run node build.mjs first."); process.exit(1); }
const { api } = require(path.join(dir, "api.js")), { memoryStore } = require(path.join(dir, "store.js")), { makeCoach } = require(path.join(dir, "coach.js"));
let clock = Date.UTC(2027, 0, 4, 4), n = 0;
const store = memoryStore(), h = api({ store, adminUid: "boss", coach: makeCoach({}), now: () => clock });
const get = (me, col, id) => h(me, { op: "get", col, id }), one = (me, t, col, id, data, x) => h(me, Object.assign({ op: "commit", writes: [Object.assign({ t, col, id, data }, x)] })), q = (me, col, where, limit, order) => h(me, { op: "query", col, where, limit, order });
const ok = async (p, name) => { const r = await p; assert.equal(r.ok, true, name + " → " + r.code); n++; return r; }, no = async (p, name, code = "permission-denied") => { const r = await p; assert.equal(r.code, code, name + " → " + JSON.stringify(r).slice(0, 200)); n++; };
(async () => {
  // saved progress is private
  await ok(one("ann", "set", "users", "ann", { S: { days: { a: 1 } }, updatedAt: { __novamo: "time" } }), "own progress");
  const d = await ok(get("ann", "users", "ann"), "read own"); assert.equal(d.data.updatedAt, clock);
  await no(get("bob", "users", "ann"), "read another's progress"); await no(one("bob", "set", "users", "ann", { x: 1 }), "write another's progress"); await no(get("", "users", "ann"), "signed out"); await no(one("bob", "delete", "users", "ann"), "delete another's");
  await ok(one("ann", "set", "users", "ann", { S: { days: { b: 2 } } }, { merge: true }), "merge"); assert.deepEqual((await get("ann", "users", "ann")).data.S.days, { a: 1, b: 2 });
  await no(q("ann", "users", [], 10), "list everyone's progress"); await no(q("ann", "stats", [], 10), "list stats"); await no(get("ann", "deletions", "ann"), "unknown collection", "invalid-argument"); await no(get("ann", "feedback", "x"), "feedback is not readable", "invalid-argument");
  // two phones at once: the second save must look again
  const v = (await get("ann", "users", "ann")).v, w = [{ t: "set", col: "users", id: "ann", data: { z: 1 } }], reads = [{ col: "users", id: "ann", v }];
  await ok(h("ann", { op: "commit", reads, writes: w }), "first phone"); await no(h("ann", { op: "commit", reads, writes: w }), "second phone", "aborted");
  // no tricks with field names
  await no(one("ann", "update", "users", "ann", { "__proto__.x": 1 }), "proto", "invalid-argument"); await h("ann", JSON.parse('{"op":"commit","writes":[{"t":"set","col":"users","id":"ann","merge":true,"data":{"__proto__":{"evil":1}}}]}')); assert.equal({}.evil, undefined);
  await no(h("ann", { op: "constructor" }), "unknown op", "invalid-argument"); await no(h("ann", null), "nothing sent", "invalid-argument"); await no(one("ann", "update", "users", "nobody", { x: 1 }), "update of a missing one", "not-found").catch(async () => no(one("ann", "update", "users", "nobody", { x: 1 }), "update of a missing one"));
  // friend profiles, reports, team page
  await ok(one("ann", "set", "profiles", "ann", { nick: "Ann" }), "own profile"); await no(get("bob", "profiles", "ann"), "a stranger's profile"); await no(one("cat", "set", "profiles", "cat", { nick: "C", founding: true }), "self-made founding badge");
  await ok(one("ann", "add", "reports", undefined, { by: "ann", about: "bob", handle: "bob#1", txt: "rude", at: clock }), "report"); await no(q("ann", "reports", [], 50), "reports are for the team"); await ok(q("boss", "reports", [], 50), "the team reads reports");
  await ok(h("", { op: "feedback", fields: { stars: 5, fix: "more dance" } }), "feedback without an account"); await no(h("", { op: "feedback", fields: { fix: " " } }), "empty feedback", "invalid-argument");
  // coach: off, but a serious message still gets the helplines
  const say = async (t) => (await h("", { op: "coach", body: { messages: [{ role: "user", content: t }], device: "x" } })).answer;
  assert.equal((await say("How do I get stronger?")).off, true); const u = await say("i want to die"); assert.equal(u.care, "urgent"); assert.match(u.reply, /12356/); n += 2;
  for (const t of ["我想死", "不想活了", "有人打我"]) { assert.equal((await say(t)).care, "urgent", t); n++; } assert.equal((await say("怎么变强壮？")).care, undefined);
  let sent = 0; const on = makeCoach({ AI_ON: "yes", AI_RECORD: "R1", AI_BASE: "https://model.example/v1", AI_KEY: "k", AI_MODEL: "m" }, async (url, o) => { sent++; assert.equal(url, "https://model.example/v1/chat/completions"); return new Response(JSON.stringify({ choices: [{ message: { content: "[[means:pain]]\n先休息一下。" } }] })); });
  assert.deepEqual(await on({ messages: [{ role: "user", content: "my knee is sore" }] }, { me: "ann", over: async () => false }), { reply: "先休息一下。", means: "pain", care: "" }); await on({ messages: [{ role: "user", content: "i want to kill myself" }] }, { me: "ann", over: async () => false }); assert.equal((await on({ messages: [{ role: "user", content: "我想死\n\n(Please answer in 简体中文.)" }] }, { me: "ann", over: async () => false })).care, "urgent"); assert.equal(sent, 1, "urgent never reaches the model");
  assert.equal((await on({ messages: [{ role: "user", content: "hi" }] }, { me: "ann", over: async () => true })).limit, true); n += 3;
  // deleting an account leaves nothing behind
  await ok(h("ann", { op: "deleteMe" }), "delete account"); assert.equal(await store.get("users", "ann"), null); assert.equal(await store.get("profiles", "ann"), null); await no(h("", { op: "deleteMe" }), "delete while signed out");
  console.log(n + " server checks passed");
})().catch((e) => { console.error(e); process.exit(1); });
