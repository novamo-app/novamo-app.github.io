# Languages

The app is written in English in `index.html`. `lang/nv-lang.js` swaps the words on screen for the chosen language as they appear, and only then loads that language's list (`lang/<code>.js`). English visitors load no list. A phrase that is not in a list yet stays in English, so a new feature never breaks a language.

- `lang/ready.js`: the languages in the picker with the version of their list (`add.js` raises it), and `__nvAuto`: the ones a first-time visitor gets by their browser's language.
- `lang/nv-care.js`: finds serious messages (suicide, violence, eating worries, pain) in all languages. `node tools/lang/care-test.js` must say "all good".
- The choice is saved as `novamo.lang`; a link can set it: `/?lang=zh`.
- Do not wrap new English text in any function. Write it as usual. Text that must never change (names, codes) can go in an element with `data-nolang`.

## After the app changes

Needs once, outside the repo: `npm i acorn opencc-js` and `NODE_PATH` pointing there.

1. `node tools/lang/todo.js` shows what is missing for each language.
2. `node tools/lang/todo.js es > es.txt` gives `number|English`. Write `number|translation` lines by hand following the rules below. A line that is code, a name or a search keyword: `number|-`.
3. `node tools/lang/add.js es es-done.txt` checks the slots, adds the lines and raises the version. The numbers only fit the same `index.html`, so add before pulling a new one.
4. After Chinese: `node tools/lang/hant.js` makes Traditional Chinese from Simplified.
5. `node tools/lang/care-test.js`, then open the changed screens with `?lang=es`.

New words in a phrase that is put together on screen and not found by `todo.js` go in `more.txt` (one English phrase per line, `{}` for a value). `skip.txt` holds code and names.

## Rules for the translations

- Voice: a warm, encouraging coach talking to a teenager. Informal "you" (tú, você, du, tu, 반말-free friendly 해요체, friendly です/ます, kamu, awak, तुम, คุณ/เธอ in a friendly natural tone). Short, natural, how a native speaker would write a good app. Never word for word.
- Keep it as short as the English where you can: most are buttons, labels and cards on a phone.
- `{}` = a value filled in at run time (number, name, word). Keep the same number of slots. To change the order use {1}, {2} ... = 1st, 2nd slot of the English. Never drop or add one.
- Many lines are pieces of a sentence that sit next to another piece (e.g. ", or log {}", "of moving.", "days in a row"). Look at neighbouring lines and make a piece that reads fine in place. Keep leading or trailing punctuation.
- Keep emoji, ★, →, ⚡, numbers, URLs, "Novamo", "XP", "Google", "YouTube" as they are. "Novamo" is never translated.
- Lines whose English starts with `=` are headings cut into word pieces: the English shows the pieces with spaces. Write the translation starting WITHOUT `=`, split into pieces with `|` (piece 1 | piece 2 | ...), at most as many pieces as the English has words plus punctuation; the piece in the position of the highlighted word gets the highlight. If unsure write the whole sentence without any `|`.
- Skip (leave out) lines that are clearly code, ids, CSS or not text.
- Words: workout = one session. Easy day = a light day. Streak = days in a row. Streak Saver = item that protects the streak. Bolts ⚡ = points you spend in the shop. Check-in = the daily check-in form (not hotel). Ring = the round menu. Good plate = half vegetables, a palm of protein, a fist of rice. Moves: use the names local gyms and coaches really use (Mountain climbers, Lunges, Plank, Dead bug...), correct body parts, left/right and safety. A wrong exercise instruction can hurt someone.
- Food: keep Malaysian dishes (nasi lemak, roti, dhal, mee goreng) as names. Units stay metric.
- Never add diet talk, shame or medical claims that the English doesn't have.
- Lines about suicide, self-harm, danger or help phone numbers: translate with great care. Keep the numbers in the English and ADD the official, currently working helplines and emergency numbers for the main countries of your language. Check each on an official page with WebSearch first; if you cannot confirm a number, leave it out. Findahelpline.com follows the "Other countries:" text.

## Arabic

- Arabic reads from right to left. `nv-lang.js` sets `dir="rtl"` and mirrors every style rule of the app when the page loads, so write new CSS as usual with left and right. New sliders that use `scrollLeft` need `direction:ltr` on their container (see the end of the Arabic part), and new arrow or chevron icons their path in the same list.
- Numbers change the noun: write the plural in the list ("{} دقائق") and `NOUN` in `nv-lang.js` picks the right form (5 دقائق, 20 دقيقة). A noun that is not in `NOUN` stays as written.
- Digits stay 0-9, times are 12-hour with ص and م. Talk to the reader with the general masculine form.

## Words with two meanings

`"Back"` in the lists is the go-back button, `"Back (body)"` the body part; `"Set"` is the button, `"Set (done)"` the small tag. `two()` in `nv-lang.js` picks by the place on screen: a plain button goes back, body part chips are listed in `BODY`. Add a new word with two meanings the same way (and its second key to `more.txt`).

## The coach's voice

`say()` in index.html sends every spoken line through `talk()` in nv-lang.js. It cuts the line into the longest pieces the word list knows ("Well done. Catch your breath. Coming up," + move + tip). A piece with no translation is left out, so English is never read aloud in another language. When you write new spoken lines: use complete sentences, keep a number or a move name as the only changing part of a sentence, and always go through `say()`. Then run `node tools/lang/voice-test.js zh,es,ar`: it says every line of every move and lists what is left out. Add those pieces to more.txt.
