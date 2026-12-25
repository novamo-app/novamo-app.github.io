// Everything the China app asks its server for. One request = { op, ... }, one answer = { ok, ... } or { ok: false, code }.
"use strict";
const crypto = require("crypto");
const { make } = require("./rules");
const COLS = ["users", "profiles", "invites", "pairs", "blocks", "stats", "users_public", "requests", "feed", "reports", "paused", "leagueMeta", "leagues"];
const FIELDS = ["members", "to", "from", "by", "nickLower", "handleLower", "at"];
const fail = (code) => { const e = new Error(code); e.code = code; throw e; };
const plain = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const BAD = ["__proto__", "constructor", "prototype"];

// Firestore's "merge": maps join, everything else is replaced.
function merge(a, b) { const o = Object.assign({}, a); Object.keys(b).forEach((k) => { if (!BAD.includes(k)) o[k] = plain(b[k]) && plain(o[k]) ? merge(o[k], b[k]) : b[k]; }); return o; }
// Firestore's "update": each key replaces that field; "a.b" goes one level in.
function patch(a, b) {
  const o = JSON.parse(JSON.stringify(a));
  Object.keys(b).forEach((path) => {
    const p = path.split("."), last = p.pop(); if (p.concat(last).some((k) => BAD.includes(k))) fail("invalid-argument");
    let at = o; p.forEach((k) => { if (!plain(at[k])) at[k] = {}; at = at[k]; }); at[last] = b[path];
  });
  return o;
}
const times = (x, now) => (Array.isArray(x) ? x.map((y) => times(y, now)) : plain(x) ? (x.__novamo === "time" ? now : Object.keys(x).reduce((o, k) => { if (!BAD.includes(k)) o[k] = times(x[k], now); return o; }, {})) : x);

function api({ store, adminUid, coach, now }) {
  now = now || (() => Date.now());
  const rules = make({ adminUid, now });
  const key = (c, id) => { if (!COLS.includes(c) || typeof id !== "string" || !id || id.length > 200 || id.includes("/")) fail("invalid-argument"); };

  const ops = {
    async get(me, b) {
      key(b.col, b.id);
      const d = await store.get(b.col, b.id), look = async (c, id) => { const x = await store.get(c, id); return x && x.data; };
      if (!(await rules.canGet(me, b.col, b.id, d && d.data, look))) fail("permission-denied");
      return { exists: !!d, data: d ? d.data : null, v: d ? d.v : "" };
    },
    async query(me, b) {
      if (!COLS.includes(b.col)) fail("invalid-argument");
      const w = Array.isArray(b.where) ? b.where : [], limit = +b.limit || 0, order = b.order || null;
      if (w.length > 2 || w.some((x) => !Array.isArray(x) || !FIELDS.includes(x[0]) || !["==", "array-contains", ">=", "<="].includes(x[1]) || typeof x[2] !== "string")) fail("invalid-argument");
      if (order && (!FIELDS.includes(order[0]) || !["asc", "desc"].includes(order[1]))) fail("invalid-argument");
      if (!rules.canQuery(me, b.col, w, limit)) fail("permission-denied");
      return { docs: await store.query(b.col, w, limit, order) };
    },
    // reads = what the app looked at, with stamps; if any changed since, nothing is saved and the app tries again.
    async commit(me, b) {
      if (!me) fail("permission-denied");
      const reads = Array.isArray(b.reads) ? b.reads : [], writes = Array.isArray(b.writes) ? b.writes : [], seen = {};
      if (!writes.length || writes.length > 10 || reads.length > 10) fail("invalid-argument");
      writes.forEach((w) => { if (w.t === "add") { w.id = crypto.randomBytes(12).toString("hex"); w.t = "set"; } key(w.col, w.id); const k = w.col + "/" + w.id; if (seen[k]) fail("invalid-argument"); seen[k] = 1; if (w.t !== "delete" && !plain(w.data)) fail("invalid-argument"); });
      reads.forEach((r) => key(r.col, r.id));
      await store.tx(async (t) => {
        const cache = {}, get = async (c, id) => { const k = c + "/" + id; if (!(k in cache)) cache[k] = await t.get(c, id); return cache[k]; };
        const look = async (c, id) => { const x = await get(c, id); return x && x.data; };
        for (const r of reads) { const d = await get(r.col, r.id); if ((d ? d.v : "") !== (r.v || "")) fail("aborted"); }
        const todo = [];
        for (const w of writes) {
          const cur = await get(w.col, w.id), before = cur ? cur.data : null, data = w.t === "delete" ? null : times(w.data, now());
          if (w.t === "update" && !before) fail("not-found");
          const after = w.t === "delete" ? null : w.t === "update" ? patch(before, data) : w.merge && before ? merge(before, data) : data;
          if (after && JSON.stringify(after).length > 900000) fail("resource-exhausted");
          if (!(await rules.canWrite(me, w.col, w.id, before, after, look))) fail("permission-denied");
          if (after || before) todo.push([w, after]);
        }
        for (const [w, after] of todo) { if (after) await t.set(w.col, w.id, after); else await t.del(w.col, w.id); }
      });
      return { ids: writes.map((w) => w.id) };
    },
    async feedback(me, b) {
      const s = (x, n) => String(x == null ? "" : x).slice(0, n), f = b.fields || {}, day = new Date(now()).toISOString().slice(0, 10);
      if (!s(f.fix, 2000).trim()) fail("invalid-argument");
      if (await over("fb:" + (me || s(b.device, 40) || "anon"), 30, day)) fail("resource-exhausted");
      await store.tx((t) => t.set("feedback", crypto.randomBytes(12).toString("hex"), { stars: s(f.stars, 2), fix: s(f.fix, 2000), love: s(f.love, 2000), mail: s(f.mail, 120), by: me || "", at: now() }));
      return {};
    },
    async coach(me, b) { return { answer: await coach(b.body || {}, { me, over: (k, n) => over(k, n, new Date(now()).toISOString().slice(0, 10)) }) }; },
    // Deleting an account removes every document about that person, not only the saved progress.
    async deleteMe(me) {
      if (!me) fail("permission-denied");
      const kill = [["users", me], ["profiles", me], ["stats", me], ["users_public", me], ["feed", me]], add = async (c, w) => (await store.query(c, w, 5000)).forEach((d) => kill.push([c, d.id]));
      await add("pairs", [["members", "array-contains", me]]); await add("requests", [["to", "==", me]]); await add("requests", [["from", "==", me]]);
      await add("blocks", [["by", "==", me]]); await add("invites", [["from", "==", me]]); await add("feedback", [["by", "==", me]]);
      for (const [c, id] of kill) await store.tx(async (t) => { if (await t.get(c, id)) await t.del(c, id); });
      for (const d of await store.query("leagues", [], 5000)) if ((d.data.m || {})[me]) await store.tx(async (t) => { const cur = await t.get("leagues", d.id); if (!cur || !cur.data.m[me]) return; delete cur.data.m[me]; await t.set("leagues", d.id, cur.data); });
      // The sign-in itself (phone number or email) is removed by the team from this list, in the CloudBase console.
      await store.tx((t) => t.set("deletions", me, { at: now() }));
      return {};
    }
  };
  async function over(k, max, day) {
    const id = crypto.createHash("sha256").update(day + ":" + k).digest("hex");
    return store.tx(async (t) => { const c = await t.get("limits", id), n = c ? c.data.n : 0; if (n >= max) return true; await t.set("limits", id, { n: n + 1, day }); return false; });
  }
  return async function handle(me, body) {
    const op = body && Object.prototype.hasOwnProperty.call(ops, body.op) ? ops[body.op] : null;
    if (!op) return { ok: false, code: "invalid-argument" };
    try { return Object.assign({ ok: true }, await op(me || "", body)); }
    catch (e) {
      const known = ["invalid-argument", "permission-denied", "not-found", "aborted", "resource-exhausted"];
      if (known.includes(e.code)) return { ok: false, code: e.code };
      if (/TRANSACTION_CONFLICT|WriteConflict/i.test(String(e.code) + String(e.message))) return { ok: false, code: "aborted" };
      console.error("novamo", body.op, e.code || "", e.message);
      return { ok: false, code: "unavailable" };
    }
  };
}
module.exports = { api, merge, patch };
