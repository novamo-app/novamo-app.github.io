// Who may read and write what in the China version. This is firestore.rules, line for line, as plain JavaScript,
// because Tencent CloudBase has no Firestore rules. If firestore.rules changes, change this file too
// (build.mjs stops when the two are out of step, see RULES_HASH in ../config.json).
"use strict";
const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
const only = (o, keys) => Object.keys(o || {}).every((k) => keys.includes(k));
const same = (a, b) => stable(a) === stable(b);
function stable(v) { return JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, q) => { o[q] = x[q]; return o; }, {}) : x)); }
// Same as Firestore's a.diff(b).affectedKeys()
function changed(after, before) {
  const a = after || {}, b = before || {}, keys = new Set(Object.keys(a).concat(Object.keys(b)));
  return [...keys].filter((k) => !has(a, k) || !has(b, k) || !same(a[k], b[k]));
}
const isStr = (x, max) => typeof x === "string" && x.length <= max;
const isInt = (x) => Number.isInteger(x);
const okEntry = (e) => !!e && typeof e === "object" && only(e, ["nick", "av", "xp", "at"]) && isStr(e.nick, 16) && isInt(e.xp) && e.xp >= 0 && e.xp <= 10000;

// look(col, id) gives another document (or null). now = server time in ms.
function make(opts) {
  const adminUid = opts.adminUid || "", now = opts.now || (() => Date.now());
  const admin = (me) => !!adminUid && me === adminUid;
  const paused = async (me, look) => !!(await look("paused", me));
  const blocked = async (by, who, look) => !!(await look("blocks", by + "_" + who));
  const paired = async (a, b, look) => !!((await look("pairs", a + "_" + b)) || (await look("pairs", b + "_" + a)));

  async function canGet(me, col, id, doc, look) {
    if (!me) return false;
    switch (col) {
      case "users": return me === id;
      case "profiles": return me === id || paired(me, id, look);
      case "invites": return true;
      case "pairs": return !!doc && (doc.members || []).includes(me);
      case "blocks": return !!doc && doc.by === me;
      case "stats": return me === id || admin(me);
      case "users_public": return true;
      case "requests": return !!doc && (doc.to === me || doc.from === me);
      case "feed": return me === id || paired(me, id, look);
      case "reports": return admin(me);
      case "paused": return me === id || admin(me);
      case "leagueMeta": case "leagues": return true;
      default: return false;
    }
  }

  // w = [[field, op, value], ...]. Only the searches the app makes are allowed.
  function canQuery(me, col, w, limit) {
    if (!me) return false;
    const eq = (f) => w.length === 1 && w[0][0] === f && w[0][1] === "==" && w[0][2] === me;
    switch (col) {
      case "pairs": return w.length === 1 && w[0][0] === "members" && w[0][1] === "array-contains" && w[0][2] === me;
      case "requests": return eq("to") || eq("from");
      case "blocks": return eq("by");
      case "users_public": return limit > 0 && limit <= 20;
      case "stats": case "reports": case "paused": return admin(me);
      default: return false;
    }
  }

  // before = null on create, after = null on delete.
  async function canWrite(me, col, id, before, after, look) {
    if (!me) return false;
    const create = !before && !!after, update = !!before && !!after, del = !after;
    switch (col) {
      case "users": return me === id;
      case "profiles":
        if (me !== id) return false;
        return del || (create ? !has(after, "founding") : !changed(after, before).includes("founding"));
      case "invites":
        if (create) return after.from === me && !(await paused(me, look));
        return del && !!before && before.from === me;
      case "pairs": {
        if (del) return !!before && (before.members || []).includes(me);
        if (update) {
          return (before.members || []).includes(me) && changed(after, before).every((k) => ["days", "streak", "best", "last", "updated"].includes(k))
            && changed(after.days, before.days).every((k) => k === me);
        }
        const inv = after.inviter, m = after.members;
        if (after.by !== me || inv === me || typeof inv !== "string" || !inv || await paused(me, look)) return false;
        if (after.code === "req") { const r = await look("requests", inv + "_" + me); if (!r || r.to !== me) return false; }
        else { const c = await look("invites", String(after.code || "")); if (!c || c.from !== inv || !(c.exp > now())) return false; }
        return Array.isArray(m) && m.length === 2 && m.includes(me) && m.includes(inv) && (id === me + "_" + inv || id === inv + "_" + me)
          && !(await blocked(inv, me, look)) && !(await blocked(me, inv, look));
      }
      case "blocks":
        if (create) return after.by === me && id === me + "_" + after.blocked;
        return del && !!before && before.by === me;
      case "stats": return me === id;
      case "users_public":
        if (del) return me === id || admin(me);
        return me === id && !(await paused(me, look)) && only(after, ["nick", "nickLower", "handle", "handleLower", "avatar", "streak", "updated"]) && isStr(after.nick, 16);
      case "requests":
        if (del) return !!before && (before.to === me || before.from === me);
        return create && after.from === me && after.to !== me && id === me + "_" + after.to && only(after, ["from", "to", "nick", "handle", "avatar", "at"])
          && !(await paused(me, look)) && !(await blocked(after.to, me, look));
      case "feed":
        if (me === id) return true;
        return update && (await paired(me, id, look)) && changed(after, before).every((k) => k === "h5")
          && changed(after.h5, before.h5).every((k) => k === me) && Array.isArray((after.h5 || {})[me]) && after.h5[me].length <= 30;
      case "reports":
        if (create) return after.by === me && only(after, ["by", "about", "handle", "txt", "at"]) && isStr(after.txt, 800);
        return del && admin(me);
      case "paused": return admin(me);
      case "leagueMeta":
        if (del || !only(after, ["g", "c"])) return false;
        if (create) return after.g === 1 && after.c === 1;
        return (after.g === before.g && after.c === before.c + 1 && after.c <= 30) || (after.g === before.g + 1 && after.c === 1 && before.c >= 30);
      case "leagues": {
        if (del) return false;
        const e = (after.m || {})[me];
        if (create) return only(after, ["m"]) && Object.keys(after.m || {}).join() === me && okEntry(e);
        const old = (before.m || {})[me];
        return changed(after, before).every((k) => k === "m") && changed(after.m, before.m).every((k) => k === me) && okEntry(e)
          && (!old || e.xp >= old.xp) && Object.keys(after.m).length <= 30;
      }
      default: return false;
    }
  }
  return { canGet, canQuery, canWrite, admin };
}
module.exports = { make, stable };
