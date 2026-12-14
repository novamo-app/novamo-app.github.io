# Novamo AI coach: setup for a parent (about 10 minutes, free)

Novamo's AI coach chat runs on a tiny free server at Cloudflare. A Cloudflare account must belong to an adult, so we need a parent to own it. It costs nothing on the free plan, and no card is needed.

## 1. Make the free account
1. Go to https://dash.cloudflare.com/sign-up and sign up with your email.
2. Confirm the email Cloudflare sends you.
3. Tell Yvonne it's done.

## 2. Put the coach server online (Yvonne and Claude can guide you, about 5 minutes)
Claude can do these steps with you on the laptop. Cloudflare will ask you to approve the sign-in.
1. On a computer with Node.js: `cd coach-ai` in the Novamo code, then `npx wrangler login` (approve in the browser).
2. `npx wrangler kv namespace create LIMITS` and paste the id it prints into `wrangler.toml`.
3. `npx wrangler deploy`. It prints a web address like `https://novamo-coach.<name>.workers.dev`. Send that address to Yvonne.

## What it does and doesn't do
- Teens chat with "Novamo Coach", an AI. The app says clearly that it's an AI.
- Serious messages (self-harm, abuse, fainting, chest pain) never go to the AI. They get helpline and trusted-adult info straight away.
- Each teen gets 25 chats a day, and there are 250 a day in total, so the free plan is never exceeded.
- A teen's progress summary (goal, streak, sleep, mood) is sent only if they switch it on. Names, emails and photos are never sent. Nothing is stored on the server, apart from a daily chat count.

## Later (optional, only if you agree): a smarter model
You can switch to Claude Haiku 5.5 with prepaid credits from https://console.anthropic.com (for example $10, auto-reload off, which is about 20,000 chats; credits last 1 year). Then run `npx wrangler secret put ANTHROPIC_API_KEY` and set `PROVIDER = "anthropic"` and `MODEL = "claude-haiku-5-5"`.
