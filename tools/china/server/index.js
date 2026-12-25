// Tencent CloudBase cloud function "novamo". The person's id comes from CloudBase itself, never from the request.
"use strict";
const tcb = require("@cloudbase/node-sdk");
const { cloudStore } = require("./store");
const { api } = require("./api");
const { makeCoach } = require("./coach");
const app = tcb.init({ env: tcb.SYMBOL_CURRENT_ENV });
const handle = api({ store: cloudStore(app.database()), adminUid: process.env.ADMIN_UID || "", coach: makeCoach(process.env) });
exports.main = async (event) => {
  const u = app.auth().getUserInfo();
  return handle(u.isAnonymous ? "" : u.uid, event || {});
};
