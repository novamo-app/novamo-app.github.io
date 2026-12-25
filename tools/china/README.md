# Novamo for mainland China

One app, two websites. This folder reads the normal `index.html` and makes a China copy with every feature. `index.html` is never changed here. **After any update of the app, build again and upload: the China site then has the same update.**

| In the normal app | In the China copy |
|---|---|
| Google / password sign-in | phone number or email with a 6-digit code (Tencent CloudBase) |
| Firebase: saving, friends, leagues, team page | our cloud function `novamo` + CloudBase database in Shanghai, same privacy rules |
| Cloudflare coach server | the same function; AI stays off until the model is registered, questions get the checked Guide answers |
| YouTube searches | Bilibili searches |
| Google Form for feedback and reports | saved in our own database |
| Google fonts, camera files from jsDelivr | our own copies |
| Google Calendar button | "add to phone calendar" file |
| 999 / 988 / Befrienders ... | 12356, 120, 110 |
| 13+ | 14+ |
| all languages | 简体中文, 繁體中文 and English only (`words.mjs`) |

China and the normal app have separate accounts and separate databases. Friends and leagues do not cross between them.

## Build and test

```
cd tools/china
npm ci
npm test              # builds, then checks the server rules and uses the site like two friends (needs Playwright)
npm run release       # same build, but refuses while a setting, the Chinese language file or the checked privacy page is missing
```

Out: `dist/site` (upload as the website) and `dist/functions/novamo` (upload as the cloud function).

When the build stops:
- **"found 0 times instead of 1"**: that sentence changed in `index.html`. Change it in `swaps.mjs` too.
- **"still in the China copy"**: a new Google, YouTube or other blocked address was added. Add a swap for it.
- **English shows in a Chinese sentence**: a swap replaced half a paragraph. Swap the whole paragraph in `swaps.mjs` (English) and add its Chinese to `words.mjs`.
- **"firestore.rules changed"**: copy the change to `server/rules.js`, test, then update `rulesHash`.

## Before it can go live (an adult does these)

1. Company and business licence in mainland China; a Tencent Cloud account in the company's name.
2. A domain name, then the ICP filing (备案) for it. The number goes in `config.json` as `icp`.
3. In CloudBase: make an environment in **Shanghai**; switch on sign-in by SMS code and by email code; get the SMS signature approved; add the domain to the security domains.
   - **Phone numbers from other countries** (+60, +1, +852 ...): the app accepts them, but one CloudBase text-message setting covers either mainland China (`TENCENT_CN`) or abroad (`TENCENT_INTL`), not both. To serve both, set the SMS type to `apis` with our own `SendVerificationCode` method, which picks the right Tencent SMS template by country code. That method is not written yet: it needs the real account to see the exact request. Until then, people abroad see a hint to use email.
   - Buy the international SMS bundle first, open only the countries we need, and set a daily limit, because fake sign-ups can run up the bill.
4. Fill in `config.json`: `site`, `env`, `key` (the *publishable* key; never a secret key), `contact`, `company`, `icp`. `adminUid` is the user id of the team account, after its first sign-in.
5. Make the database collections `users profiles invites pairs blocks stats users_public requests feed reports paused leagueMeta leagues limits feedback deletions` and set each to **no direct access for users** (only the cloud function reads and writes them).
6. Upload the function, set `ADMIN_UID`, give it a 60 second limit, and upload the site.
7. A lawyer checks `client/privacy.html`; then delete its DRAFT line.
8. AI: register the feature (needs a registered Chinese model). Then set `AI_ON=yes AI_RECORD AI_BASE AI_KEY AI_MODEL AI_VISION_MODEL` on the function, and `ai` in `config.json`.

Deleting an account removes all of a person's data at once and adds their id to `deletions`; the team then removes the sign-in itself in the CloudBase console.

Not tested yet, because it needs the real account: SMS and email codes arriving, the real CloudBase database, and speed from inside China.
