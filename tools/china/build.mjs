// Makes the China copy of Novamo from the normal app: npm ci && node build.mjs   (README.md explains the rest)
// Out: dist/site (the website) and dist/functions/novamo (the server). index.html is only read, never changed.
// --release also refuses to finish while a setting in config.json, the Chinese language file or the privacy page is missing.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import swaps, { BLOCKED } from "./swaps.mjs";
import words, { LANGS } from "./words.mjs";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "../.."), release = process.argv.includes("--release");
const out = path.join(here, "dist/site"), fn = path.join(here, "dist/functions/novamo"), mods = path.join(here, "node_modules");
const cfg = JSON.parse(fs.readFileSync(path.join(here, "config.json"), "utf8"));
const read = (p) => fs.readFileSync(p, "utf8"), problems = [], missing = [];
const put = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

for (const k of ["site", "env", "key", "adminUid", "contact", "company", "icp"]) if (!cfg[k]) missing.push("config.json: " + k);
if (cfg.ai.on && !(cfg.ai.name && cfg.ai.record)) problems.push("config.json: ai.on needs the model name and its registration number (ai.name, ai.record).");
if (cfg.site && !/^https:\/\/[^/]+\/$/.test(cfg.site)) problems.push('config.json: site must look like "https://novamo.cn/".');
const stamp = crypto.createHash("sha256").update(JSON.stringify(words) + cfg.site).digest("hex").slice(0, 6); // a new word list gets a new address, so phones do not keep the old one
const site = cfg.site || "https://novamo.invalid/", host = new URL(site).host;

// The server's rules are a copy of firestore.rules in another language. A change there must be copied by hand, then stamped here.
const hash = crypto.createHash("sha256").update(read(path.join(root, "firestore.rules"))).digest("hex").slice(0, 16);
if (cfg.rulesHash !== hash) problems.push(`firestore.rules changed. Make the same change in server/rules.js, run the tests, then set rulesHash to "${hash}" in config.json.`);

let html = read(path.join(root, "index.html"));
for (const [from, to, times = 1] of swaps({ site, host, adminUid: cfg.adminUid })) {
  const parts = from instanceof RegExp ? html.split(new RegExp(from.source.replace(/\((?!\?)/g, "(?:").replace(/\\\(\?:/g, "\\("), "g")) : html.split(from), n = parts.length - 1;
  if (times === "all" ? n < 1 : n !== times) { problems.push(`swaps.mjs: found ${n} times instead of ${times}: ${String(from).slice(0, 110)}`); continue; }
  html = parts.join(to);
}

// the China parts go in front of the app; the Chinese language file is used unless the person picks another language
const settings = { env: cfg.env, key: cfg.key, ai: !!cfg.ai.on };
const head = `<link rel="stylesheet" href="cn/novamo-cn.css">\n<script>window.NVCN=${JSON.stringify(settings).replace(/</g, "\\u003c")};try{localStorage.getItem("novamo.lang")||localStorage.setItem("novamo.lang",/^zh-(hant|tw|hk|mo)/i.test(navigator.language)?"zh-hant":"zh")}catch(e){}</script>\n<script src="cn/novamo-cn.js"></script>\n`;
if (html.split("</head><body>").length !== 2) problems.push("index.html: expected exactly one </head><body>."); else html = html.replace("</head><body>", () => "</head><body>\n" + head);
html = html.replace("<html>", '<html lang="zh-CN">');
const foot = [cfg.company && esc(cfg.company), cfg.icp && `<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">${esc(cfg.icp)}</a>`, cfg.ai.on && `AI 模型：${esc(cfg.ai.name)}（${esc(cfg.ai.record)}）`, '<a href="privacy.html">Privacy policy</a>'].filter(Boolean).join(" · ");
html = html.replace("<!--CN-FOOT-->", () => `<p class="cnx-foot">${foot}</p>`);

// comments in the code may still name Google things; anything that runs or shows may not
const left = html.split("\n").map((l) => (/^\s*(\/\/|\/\*[^*]*\*\/\s*$)/.test(l) ? "" : l)).map((l, i) => [i + 1, l.match(new RegExp(`.{0,50}(?:${BLOCKED.source}).{0,30}`, "i"))]).filter((x) => x[1]);
left.forEach(([n, m]) => problems.push(`still in the China copy, line ${n}: ${m[0]}`));

// a swap must never leave broken code behind
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="(?!text\/javascript))[^>]*>([\s\S]*?)<\/script>/g)) try { new vm.Script(m[1]); } catch (e) { problems.push(`a script no longer reads as code (starts at line ${html.slice(0, m.index).split("\n").length}): ${e.message}`); }

const lang = path.join(root, "lang");
if (!fs.existsSync(path.join(lang, "zh.js")) || !/lang\/ready\.js/.test(html)) missing.push("the Chinese language file (lang/zh.js) and its line in index.html");
let privacy = read(path.join(here, "client/privacy.html")).replaceAll("{{contact}}", esc(cfg.contact || "（待填写）")).replaceAll("{{company}}", esc(cfg.company || "（待填写：公司名称）")).replaceAll("{{ai}}", cfg.ai.on ? `你发给 AI 教练的文字和餐食照片会交给已备案的模型 ${esc(cfg.ai.name)} 处理，只用来回答你。` : "AI 功能尚未开放，不会把你的内容发给任何 AI 模型。");
if (/DRAFT/.test(privacy)) missing.push("client/privacy.html is still a draft (a lawyer checks it, then remove the DRAFT line)");

if (release) problems.push(...missing.map((m) => "missing for release: " + m));
if (problems.length) { console.error("The China copy was NOT built:\n- " + problems.join("\n- ")); process.exit(1); }

fs.rmSync(path.join(here, "dist"), { recursive: true, force: true });
put(path.join(out, "index.html"), html); put(path.join(out, "privacy.html"), privacy);
put(path.join(out, "robots.txt"), "User-agent: *\nAllow: /\n");
for (const f of ["favicon.svg", "favicon-32.png", "favicon-192.png", "apple-touch-icon.png", "answers.json", "coach-plan.json", "story", "voice", "lang", "games"]) if (fs.existsSync(path.join(root, f))) fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true });

// languages: only LANGS + English. The word lists look sentences up by their exact text, so our web address changes there too.
if (fs.existsSync(lang)) {
  for (const f of fs.readdirSync(path.join(out, "lang"))) if (/^[a-z]{2}(-[a-z]+)?\.js$/.test(f) && !LANGS.includes(f.slice(0, -3)) && f !== "nv-care.js" && f !== "nv-lang.js") fs.rmSync(path.join(out, "lang", f));
  const ready = path.join(out, "lang/ready.js");
  fs.appendFileSync(ready, `\nwindow.__nvReady = (function (r) { var o = {}; ${JSON.stringify(LANGS)}.forEach(function (c) { if (r[c]) o[c] = r[c] + ".${stamp}"; }); return o; })(window.__nvReady || {}); window.__nvAuto = [];\n`);
  LANGS.forEach((code, i) => {
    const f = path.join(out, "lang", code + ".js");
    fs.writeFileSync(f, read(f).replaceAll("https://novamo-app.github.io/", site).replaceAll("novamo-app.github.io", host) + `\n__nvD(${JSON.stringify(Object.fromEntries(words.map((w) => [w[0], w[i + 1]])))});\n`);
  });
}

await build({ entryPoints: [path.join(here, "client/sdk-entry.js")], outfile: path.join(out, "cn/cloudbase.js"), bundle: true, minify: true, target: "es2018", legalComments: "linked", logLevel: "error" });
await build({ entryPoints: [path.join(here, "client/novamo-cn.js")], outfile: path.join(out, "cn/novamo-cn.js"), minify: true, target: "es2018", charset: "utf8", logLevel: "error" });
fs.copyFileSync(path.join(here, "client/novamo-cn.css"), path.join(out, "cn/novamo-cn.css"));

const FONTS = [["Archivo", "archivo", "archivo-latin-wdth-normal", "100 900", "62% 125%"], ["Inter", "inter", "inter-latin-wght-normal", "100 900"], ["Orbitron", "orbitron", "orbitron-latin-wght-normal", "400 900"], ["Space Grotesk", "space-grotesk", "space-grotesk-latin-wght-normal", "300 700"]];
put(path.join(out, "cn/fonts.css"), FONTS.map(([name, pkg, file, w, s]) => {
  fs.copyFileSync(path.join(mods, "@fontsource-variable", pkg, "files", file + ".woff2"), path.join(out, "cn", file + ".woff2"));
  fs.copyFileSync(path.join(mods, "@fontsource-variable", pkg, "LICENSE"), path.join(out, "cn", pkg + "-LICENSE.txt"));
  return `@font-face{font-family:"${name}";font-weight:${w};${s ? `font-stretch:${s};` : ""}font-display:swap;src:url(${file}.woff2) format("woff2")}`;
}).join("\n") + "\n");
for (const f of fs.readdirSync(path.join(mods, "@mediapipe/pose"))) if (/^pose/.test(f)) { fs.mkdirSync(path.join(out, "pose"), { recursive: true }); fs.copyFileSync(path.join(mods, "@mediapipe/pose", f), path.join(out, "pose", f)); }

// server: the same serious-message check as the app, copied out of index.html
const care = html.match(/\n {2}function careMore\([\s\S]*?\n {2}\}\n/);
if (!care) { console.error("careMore() was not found in index.html"); process.exit(1); }
for (const f of fs.readdirSync(path.join(here, "server"))) if (f !== "care.gen.js") { fs.mkdirSync(fn, { recursive: true }); fs.copyFileSync(path.join(here, "server", f), path.join(fn, f)); }
const other = fs.existsSync(path.join(lang, "nv-care.js")) ? read(path.join(lang, "nv-care.js")) : ""; // the same check for Chinese and other languages
put(path.join(fn, "care.gen.js"), `"use strict";\nconst window = {};\n${other}\n${care[0]}\nmodule.exports = { careMore };\n`);

console.log("China copy built: tools/china/dist" + (missing.length ? "\nStill needed before it can go live (--release checks these):\n- " + missing.join("\n- ") : "\nReady to upload."));
