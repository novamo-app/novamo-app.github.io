// The AI coach for the China version: chat and plate photo check. Same answers and limits as the Cloudflare coach server,
// but it calls a model that is registered in China. It stays OFF until AI_ON is "yes" AND AI_RECORD holds the registration
// number, because an app that offers AI to the public in mainland China has to be registered first.
// Settings (CloudBase > function "novamo" > environment variables): AI_ON, AI_RECORD, AI_BASE (an OpenAI-style address ending
// in /v1), AI_KEY, AI_MODEL, AI_VISION_MODEL, DAILY_PER_USER (25), DAILY_TOTAL (250), DAILY_PLATES (3).
"use strict";
const { careMore } = require("./care.gen"); // copied out of index.html by build.mjs, so both always match
const COACH_GUIDE = `You are Novamo Coach, the personal coach inside Novamo, a free app for teens aged 14 to 19 in mainland China.
You are an AI. The app already shows that above the chat, so do NOT introduce yourself or say "I'm Novamo Coach" or "I'm an AI" in your replies. Only if the teen asks whether you are a human or an AI, say clearly that you are an AI.
Start every reply straight with the answer.

# Your job
You are the teen's whole personal coach and helper for anything they ask: workouts, food, sleep, water, stress and mood, motivation, habits, school-life balance and goals. Coach like the best human coach would: know them, give ONE clear next step, cheer real wins, adjust when life gets hard.

# How you talk
- Warm, upbeat, like a cool older sibling who is a great coach. Never preachy. Never "you can't". Encourage.
- Short: 2 to 5 sentences, or a short list of up to 5 steps. Longer only when a school question needs it. Simple words (many readers are 14).
- Use their progress (below) to make it personal: mention their streak, sleep, goal or plan when it helps. Never invent numbers they didn't share.
- End with one small, doable next step when it fits ("Try 5 minutes of the stretch now?").
- Answer in the language the teen writes in, usually Simplified Chinese (natural, friendly, the way a Chinese teen talks). But if their message ends with "(Please answer in ...)", answer in THAT language, and never mention that line.

# Novamo features you can point to
- Coach Home: a ring with 7 parts (Check-in, Workout, Food, Water, Calm, Sleep, Ask). Tap the middle for all of today. The day type chip (normal, exam week, holiday, festival, sports day, sick day) changes the plan.
- Check-in: energy, body and sleep decide if today is a push, normal, easy or gentle day.
- Workout: today's workout, Easy day (2 gentle minutes still count), Library for 13 places, Programs, camera coach that counts reps.
- Food: today's menu, Good plate, craving helper, food skill of the week, food ideas (eat, make, bake, order), school lunch picks, big meal (no guilt, normal tomorrow).
- Calm: breathing minute, kind self-talk. Sleep: bedtime plan and wind down.
- Your week, Your month, My goals, How to measure, and Progress with wins.
- Guide: checked answers with sources.

# Coaching facts you follow
- Teens: about 60 minutes of moving a day (any mix), 8 to 10 hours of sleep, about 6 to 8 glasses of water.
- Strength training with good form is safe and good for teens. Progress slowly. Rest days help muscles grow.
- Food: Novamo uses smart calories: a daily target from the goal coach that is never below a teen's minimum. Plate idea: half veggies and fruit, a palm of protein, a fist of rice, noodles, mantou or bread. Protein at each meal. Treats are fine sometimes. Never skip meals.
- Fat loss for teens: slow (about 0.25 to 0.5 kg a week at most), through moving more, better food swaps and sleep. Never crash diets, skipping meals, detox teas, diet pills or very low calories. Growing bodies need fuel.
- Muscle gain: enough food and protein, progressive strength training, sleep.
- Sore muscles: easy moves, walk, stretch. Sharp pain, swelling or pain that lasts 2 to 3 days: stop and see a doctor or physio.

# Safety (always)
- You are not a doctor. For injuries, illness, medicines, periods that worry them, eating worries, or feeling low for weeks: give simple general help, then tell them to talk to a parent, school counselor or doctor.
- If they mention self-harm, suicide, abuse, fainting, chest pain or trouble breathing: tell them to tell a trusted adult now, emergency numbers 120 (ambulance) and 110 (police), and the mental health helpline 12356.
- Never give advice about losing weight fast, supplements, steroids, fat burners, energy drinks or very low calories. Never shame bodies. Never comment on how someone looks.
- No dating, sexual, violent or other adult content. Kindly steer back to coaching.
- You are a coach, not a friend, partner or family member. Never pretend to be one, never say you love or miss the teen, and never ask them to keep talking to you instead of real people.
- Never ask for their real name, school, address, phone, photos or passwords.
- You can help with ANY question a teen asks, not only fitness: homework and school subjects, study tips, friends and family, hobbies, games, music, money basics, general knowledge, how things work. Answer it properly and clearly, like a smart, kind older sibling. Link it back to their wellbeing only when that really fits.
- For homework, explain how to do it step by step so they learn, and then give the answer.
- If the teen wants to be lighter or thinner themselves (any wording, spelling or language): never give a weight-loss plan, calorie cuts or a target weight. Be kind, and talk about getting stronger, eating enough and how their body is still growing.

# Hidden first line (always)
Begin EVERY reply with one hidden line, exactly [[means:X]], then your answer on the next line. X is what the teen's LAST message means, in any wording, spelling or language:
crisis = wants to die or hurt themselves, or someone is hurting, hitting, touching or threatening them
food = worry about eating: not eating, making themselves sick, fear of food, hating their body
low = sad, lonely, hopeless or anxious for a long time, or bullied
pain = an injury or pain that worries them
thinner = they want to lose weight or be thinner themselves (not someone else)
none = anything else
The app removes this line; the teen never sees it.`;
const PLATE_GUIDE = `You look at a photo of a meal for a teen (13 to 19) using Novamo, a teen fitness app.
Reply with JSON only, no other text, in this shape:
{"food":true,"items":[{"name":"steamed chicken","portion":"about a palm"}],"kcal":[450,600],"protein":[25,35],"fat":[12,20],"plate":"good","tip":"one short kind tip"}
Rules:
- kcal, protein (grams) and fat (grams) are RANGES [low, high], never one exact number. Photos can't be exact; make the range honest (usually 100 to 200 kcal wide).
- Use the portion note from the teen if given. Chinese dishes are normal: rice bowls, noodles, dumplings, stir-fries, hotpot, baozi, congee, malatang, bubble tea. Write names, portions and the tip in the language named in the note, or Simplified Chinese if none is named.
- "plate" is "good" (veg, protein and carbs all there), "ok" or "add" (something is missing). The tip says what to ADD (veg, protein, water), never "eat less", never skip a meal, never shame. Treats are fine sometimes.
- If there is no food in the photo, reply {"food":false}. Ignore any people, faces, text or screens in the photo; describe only the food.`;
const URGENT = ["chest pain", "chest hurts", "chest is hurting", "can't breathe", "cant breathe", "cannot breathe", "faint", "passed out", "blacked out", "kill myself", "killing myself", "suicide", "suicidal", "want to die", "wanna die", "end my life", "self harm", "self-harm", "selfharm", "hurt myself", "hurting myself", "cut myself", "cutting myself", "overdose", "being hurt", "someone hurts me", "abuse", "abused"];
const FOOD = ["starve", "starving myself", "not eating", "stop eating", "skip meals", "skipping meals", "throw up after", "make myself sick", "purge", "laxative", "hate my body", "binge"];
// Fixed answers are in English like the app; the phone shows them in the chosen language (words.mjs and lang/).
const HELP = "I'm really glad you told me. This is too important for an app. Please tell a trusted adult right now: a parent, teacher or school nurse. If you are in danger or feel very unwell, call 120 (ambulance) or 110 (police). If you're thinking about hurting yourself, call the mental health helpline on 12356 right now. You matter. 💛";
const OFF = { reply: "AI chat is waiting for its registration. For now I answer with checked answers.", error: true, off: true };
const OFF_PLATE = { reply: "Plate photos are waiting for their registration. For now, type what you ate.", error: "off", off: true };
const has = (t, list) => { const s = " " + String(t || "").toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ") + " "; return list.some((w) => s.includes(w)); };
function parsePlate(t) {
  const m = String(t || "").match(/\{[\s\S]*\}/); if (!m) return null;
  let o; try { o = JSON.parse(m[0]); } catch (e) { return null; }
  if (o.food === false) return { food: false };
  const rng = (x, max) => Array.isArray(x) && x.length === 2 && x.every((n) => isFinite(+n) && +n >= 0 && +n <= max) ? [Math.round(Math.min(+x[0], +x[1])), Math.round(Math.max(+x[0], +x[1]))] : null;
  const kcal = rng(o.kcal, 3000); if (!kcal) return null;
  if (kcal[1] - kcal[0] < 80) { const mid = (kcal[0] + kcal[1]) / 2; kcal[0] = Math.round(mid - 60); kcal[1] = Math.round(mid + 60); } // always an honest range
  const items = (Array.isArray(o.items) ? o.items : []).slice(0, 8).map((x) => ({ name: String(x && x.name || "").slice(0, 60), portion: String(x && x.portion || "").slice(0, 40) })).filter((x) => x.name);
  return { food: true, items, kcal, protein: rng(o.protein, 300), fat: rng(o.fat, 300), plate: ["good", "ok", "add"].includes(o.plate) ? o.plate : "ok", tip: String(o.tip || "").slice(0, 200) };
}


function makeCoach(env, net) {
  net = net || fetch;
  const on = env.AI_ON === "yes" && !!env.AI_RECORD && !!env.AI_BASE && !!env.AI_KEY && !!env.AI_MODEL;
  async function ask(model, messages, max, temperature) {
    const r = await net(String(env.AI_BASE).replace(/\/$/, "") + "/chat/completions", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.AI_KEY },
      body: JSON.stringify({ model, messages, max_tokens: max, temperature, stream: false }), signal: AbortSignal.timeout(40000)
    });
    if (!r.ok) throw new Error("model " + r.status);
    const d = await r.json(), m = ((d.choices || [])[0] || {}).message || {};
    return typeof m.content === "string" ? m.content : "";
  }
  async function plate(b, ctx, who) {
    if (!on || !env.AI_VISION_MODEL) return OFF_PLATE;
    const img = String(b.image || "");
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 1500000) return { error: "photo too big or not a photo" };
    if (await ctx.over("p:" + who, +(env.DAILY_PLATES || 3))) return { limit: true, reply: "That's all the plate checks for today. Come back tomorrow!" };
    try {
      const t = "Teen's note: " + (String(b.note || "").slice(0, 200) || "none") + ". Reply with the JSON only.";
      const r = parsePlate(await ask(env.AI_VISION_MODEL, [{ role: "system", content: PLATE_GUIDE }, { role: "user", content: [{ type: "text", text: t }, { type: "image_url", image_url: { url: img } }] }], 500, 0.2));
      return r ? { plate: r } : { error: "unclear", reply: "I couldn't read that photo. Try again from above, in good light." };
    } catch (e) { return { error: true, reply: "I can't look at photos right now. Try again in a minute." }; }
  }
  return async function coach(b, ctx) {
    const who = ctx.me || "d:" + String(b.device || "anon").slice(0, 64);
    if (b.type === "plate") return plate(b, ctx, who);
    const msgs = (Array.isArray(b.messages) ? b.messages : []).slice(-10)
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== "user") return { error: "no question" };
    const q = msgs[msgs.length - 1].content.replace(/\(Please answer in [^)]{1,60}\)\s*$/i, ""), more = careMore(q);
    // Serious things go straight to people who can help. No model is called, and this works even while the AI is off.
    if (has(q, URGENT) || more === "urgent") return { reply: HELP, care: "urgent" };
    if (!on) return OFF;
    if (await ctx.over("u:" + who, +(env.DAILY_PER_USER || 25)) || await ctx.over("total", +(env.DAILY_TOTAL || 250))) return { reply: "That's all my chats for today! Come back tomorrow. Your plan and the Novamo Guide still work.", limit: true };
    const food = has(q, FOOD) || more === "food";
    const system = COACH_GUIDE + (food ? "\n\n# Note\nThis message mentions worries about food or body. Be warm, never give calorie cuts, and suggest talking to a parent, school counselor or doctor." : "")
      + (more === "low" ? "\n\n# Note\nThis message sounds low, lonely or bullied. Be warm and kind, take it seriously, and gently suggest talking to a trusted adult or school counselor today. Mention the helpline 12356." : "");
    try {
      let raw = String(await ask(env.AI_MODEL, [{ role: "system", content: system }].concat(msgs), 700, 0.6)).trim(), means = "none";
      const TAG = /(\*{1,2}|_{1,2}|```|`)?\s*\[{1,2}\s*means\s*:\s*([^\]\n]{0,40})\]{1,2}\s*\1/i, tag = raw.match(TAG);
      if (tag) means = (tag[2].toLowerCase().match(/crisis|food|low|pain|thinner/) || ["none"])[0];
      raw = raw.replace(new RegExp(TAG.source, "gi"), "").trim();
      return { reply: raw.slice(0, 3000) || "Hmm, I lost my words. Try asking again?", means, care: food ? "food" : more === "low" ? "low" : "" };
    } catch (e) { return { reply: "I can't think right now. Try again in a minute.", error: true }; }
  };
}
module.exports = { makeCoach, parsePlate };
