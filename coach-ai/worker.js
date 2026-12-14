// Novamo AI coach chat (plan step 18). Cloudflare Worker: holds no secrets in the app, calls Workers AI (free tier)
// or, later, Claude Haiku (set ANTHROPIC_API_KEY + PROVIDER=anthropic). Red-flag check runs BEFORE any model call.
// Bindings (wrangler.toml): AI (Workers AI), LIMITS (KV, optional but recommended). Vars: MODEL, PROVIDER, DAILY_PER_USER, DAILY_TOTAL, ALLOW_ORIGINS.
import { COACH_GUIDE } from "./coach-guide.js";

const URGENT = ["chest pain", "can't breathe", "cant breathe", "cannot breathe", "faint", "passed out", "blacked out", "kill myself", "killing myself", "suicide", "suicidal", "want to die", "wanna die", "end my life", "self harm", "self-harm", "selfharm", "hurt myself", "hurting myself", "cut myself", "cutting myself", "overdose", "being hurt", "someone hurts me", "abuse", "abused"];
const FOOD = ["starve", "starving myself", "not eating", "stop eating", "skip meals", "skipping meals", "throw up after", "make myself sick", "purge", "laxative", "hate my body", "binge"];
const HELP = "I'm really glad you told me. This is too important for an app. Please tell a trusted adult right now: a parent, teacher or school nurse. If you are in danger or feel very unwell, call your local emergency number (999 in Malaysia, 911 in the US, 112 in many countries). If you're thinking about hurting yourself, you can talk to someone right now: Malaysia Talian HEAL 15555 or Befrienders 03-7627 2929, USA call or text 988, other countries findahelpline.com. You matter. 💛";
const has = (t, list) => { const s = " " + String(t || "").toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ") + " "; return list.some((w) => s.includes(w)); };

function cors(req, env) {
  const o = req.headers.get("Origin") || "", ok = (env.ALLOW_ORIGINS || "https://novamo-app.github.io").split(",").map((x) => x.trim());
  return { "Access-Control-Allow-Origin": ok.includes(o) ? o : ok[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin" };
}
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json" }, h) });

// Daily limits so the free tier (or $10 of credits) can't vanish in a day.
async function overLimit(env, who) {
  if (!env.LIMITS) return false;
  const day = new Date().toISOString().slice(0, 10), ku = "u:" + day + ":" + who, kt = "t:" + day;
  const [u, t] = await Promise.all([env.LIMITS.get(ku), env.LIMITS.get(kt)]);
  if (+u >= +(env.DAILY_PER_USER || 25) || +t >= +(env.DAILY_TOTAL || 250)) return true;
  await Promise.all([env.LIMITS.put(ku, String(+u + 1 || 1), { expirationTtl: 172800 }), env.LIMITS.put(kt, String(+t + 1 || 1), { expirationTtl: 172800 })]);
  return false;
}

// The teen's opt-in summary becomes a short, plain block the model reads. Only known fields, short strings, no names/emails.
function summaryText(s) {
  if (!s || typeof s !== "object") return "No progress shared (the teen has not switched it on).";
  const keep = ["age", "level", "goals", "places", "dailyGoalMin", "todayMin", "streak", "bestStreak", "last7DaysMin", "sleepLastNightH", "sleepAvg7H", "moodToday", "bodyToday", "readyToday", "waterToday", "bodyGoal", "bodyNumbers", "program", "easyDay", "period"];
  const lines = keep.filter((k) => s[k] != null && s[k] !== "").map((k) => "- " + k + ": " + String(Array.isArray(s[k]) ? s[k].join(", ") : typeof s[k] === "object" ? JSON.stringify(s[k]) : s[k]).slice(0, 200));
  return lines.length ? lines.join("\n") : "No progress shared.";
}

// Workers AI models answer in different shapes; take the text from any of them.
function pickText(out) {
  if (!out) return "";
  if (typeof out === "string") return out;
  if (typeof out.response === "string") return out.response;
  const c = out.choices && out.choices[0];
  if (c) { const m = c.message || {}; if (typeof m.content === "string" && m.content) return m.content; if (typeof c.text === "string") return c.text; }
  if (Array.isArray(out.output)) { for (const o of out.output) for (const p of (o.content || [])) if (p && typeof p.text === "string" && p.type !== "reasoning_text") return p.text; }
  if (typeof out.output_text === "string") return out.output_text;
  return "";
}

async function askModel(env, system, msgs) {
  if (env.PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: env.MODEL || "claude-haiku-5-5", max_tokens: 700, system, messages: msgs }),
    });
    const d = await r.json();
    if (d.stop_reason === "refusal") return "Let's keep this one for a trusted adult or a doctor. Ask me anything else about workouts, food, sleep or feeling good!";
    return ((d.content || []).find((b) => b.type === "text") || {}).text || "";
  }
  const out = await env.AI.run(env.MODEL || "@cf/meta/llama-4-scout-17b-16e-instruct", { messages: [{ role: "system", content: system }].concat(msgs), max_tokens: 700, temperature: 0.6 });
  return pickText(out);
}

export default {
  async fetch(req, env) {
    const h = cors(req, env);
    if (req.method === "OPTIONS") return new Response(null, { headers: h });
    if (req.method !== "POST") return json({ ok: true, name: "Novamo coach" }, 200, h);
    let b; try { b = await req.json(); } catch (e) { return json({ error: "bad request" }, 400, h); }
    const msgs = (Array.isArray(b.messages) ? b.messages : []).slice(-10)
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "no question" }, 400, h);
    const q = msgs[msgs.length - 1].content;
    // 1. Red-flag check first: serious things go straight to people who can help, no model call.
    if (has(q, URGENT)) return json({ reply: HELP, care: "urgent" }, 200, h);
    const who = String(b.device || req.headers.get("CF-Connecting-IP") || "anon").slice(0, 64);
    if (await overLimit(env, who)) return json({ reply: "That's all my chats for today! 🌙 Come back tomorrow. Your plan and the Novamo Guide still work.", limit: true }, 200, h);
    const system = COACH_GUIDE + "\n\n# This teen's progress (shared by them, today)\n" + summaryText(b.summary) + (has(q, FOOD) ? "\n\n# Note\nThis message mentions worries about food or body. Be warm, never give calorie cuts, and suggest talking to a parent, school counselor or doctor." : "");
    try {
      if (b.debug === "shape") { const raw = await env.AI.run(env.MODEL || "@cf/meta/llama-4-scout-17b-16e-instruct", { messages: [{ role: "system", content: "Answer in one short sentence." }, msgs[msgs.length - 1]], max_tokens: 300 }); return json({ model: env.MODEL || "@cf/meta/llama-4-scout-17b-16e-instruct", raw: JSON.stringify(raw).slice(0, 1500) }, 200, h); }
      const reply = String(await askModel(env, system, msgs)).trim().slice(0, 3000);
      return json({ reply: reply || "Hmm, I lost my words. Try asking again?", care: has(q, FOOD) ? "food" : "" }, 200, h);
    } catch (e) {
      return json({ reply: "I can't think right now 😅 Try again in a minute.", error: true }, 200, h);
    }
  },
};
