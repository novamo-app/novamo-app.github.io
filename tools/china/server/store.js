// Where documents live. Two versions with the same shape: Tencent CloudBase (real) and memory (tests).
// Each document is kept as one JSON string (j) plus the few fields the app searches by, so keys with dots are safe.
// v is a random stamp that changes on every save; it lets two devices notice they are saving over each other.
"use strict";
const crypto = require("crypto");
const SEARCH = ["members", "to", "from", "by", "nickLower", "handleLower", "at"];
const stamp = () => crypto.randomBytes(9).toString("base64url");
function pack(data) { const r = { j: JSON.stringify(data), v: stamp() }; SEARCH.forEach((k) => { if (data[k] !== undefined) r[k] = data[k]; }); return r; }
const open = (row) => (row ? { data: JSON.parse(row.j), v: row.v } : null);

function memoryStore() {
  const cols = new Map(), col = (c) => { if (!cols.has(c)) cols.set(c, new Map()); return cols.get(c); };
  let chain = Promise.resolve();
  const match = (row, [f, op, v]) => {
    const x = row[f];
    if (op === "==") return x === v;
    if (op === "array-contains") return Array.isArray(x) && x.includes(v);
    if (op === ">=") return x >= v;
    if (op === "<=") return x <= v;
    return false;
  };
  const get = async (c, id) => open(col(c).get(id));
  return {
    get,
    async query(c, where, limit, order) {
      let rows = [...col(c)].filter(([, r]) => where.every((w) => match(r, w)));
      if (order) rows.sort((a, b) => ((a[1][order[0]] || 0) - (b[1][order[0]] || 0)) * (order[1] === "desc" ? -1 : 1));
      return rows.slice(0, limit || 5000).map(([id, r]) => ({ id, data: open(r).data }));
    },
    tx(fn) { // one at a time, all or nothing
      const run = chain.then(async () => {
        const w = [];
        const out = await fn({ get, set: async (c, id, d) => { w.push(() => col(c).set(id, pack(d))); }, del: async (c, id) => { w.push(() => col(c).delete(id)); } });
        w.forEach((f) => f()); return out;
      });
      chain = run.catch(() => {}); return run;
    },
    _cols: cols
  };
}

function cloudStore(db) {
  const _ = db.command;
  const ok = (r) => { if (r && r.code) { const e = new Error(r.message || r.code); e.code = r.code; throw e; } return r; };
  const one = (r) => { const d = ok(r).data; return Array.isArray(d) ? d[0] || null : d || null; };
  const cond = (where) => {
    const q = {};
    where.forEach(([f, op, v]) => {
      const c = op === "==" ? _.eq(v) : op === "array-contains" ? _.all([v]) : op === ">=" ? _.gte(v) : _.lte(v);
      q[f] = q[f] ? _.and(q[f], c) : c;
    });
    return q;
  };
  return {
    async get(c, id) { return open(one(await db.collection(c).doc(id).get())); },
    async query(c, where, limit, order) {
      const out = [], max = Math.min(limit || 5000, 5000);
      while (out.length < max) {
        const n = Math.min(100, max - out.length);
        let q = db.collection(c).where(cond(where)); if (order) q = q.orderBy(order[0], order[1]);
        const rows = ok(await q.skip(out.length).limit(n).get()).data || [];
        rows.forEach((r) => out.push({ id: r._id, data: open(r).data }));
        if (rows.length < n) break;
      }
      return out;
    },
    tx(fn) {
      return db.runTransaction((t) => fn({
        get: async (c, id) => open(one(await t.collection(c).doc(id).get())),
        set: async (c, id, d) => { ok(await t.collection(c).doc(id).set(pack(d))); },
        del: async (c, id) => { ok(await t.collection(c).doc(id).delete()); }
      }), 3);
    }
  };
}
module.exports = { memoryStore, cloudStore };
