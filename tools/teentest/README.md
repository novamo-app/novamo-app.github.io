# teentest: use the app like real teens

Offline browser checks for `index.html`. Nothing is sent anywhere and all people are made up. Each script takes the repo folder.

- `node tools/teentest/newvisitor.js .` three new teens go from the welcome page through the quiz, sign-in box and tour to the coach
- `tell.js .` types every serious sentence in Ask: help card, the "tell an adult I trust" button, and nothing sent to any server
- `followup.js .` the coach remembers yesterday's check-in, and the mic in Ask with a pretend speech service
- `means.js . <server file>` runs the coach server file with a pretend model, then the app against it: the hidden "means" line must work and never show
- `speak.js .` the coach reads replies aloud, with a pretend phone voice; serious replies must stay silent
- `checkin.js .` the check-in as a chat, answered by five different teens
- `slim.js .` what Ask says when teens of different sizes want to lose weight; `slim-words.js` is the word check on its own
- `foodlog.js .` typed meals, plate photo with a pretend server, no internet, food worries
- `pick.js .` "Pick a workout" (every body part, time and level) and "What this did for you" after a workout
- `outside.js`: "Walk or run with me": every coached walk and run from start to end (what the coach says and when), pause, reload, a sleeping phone, sore knees, pain, voice off.
- `medals.js .` private medals: earned for quiet wins, one note on Home, never in what friends see
- `break.js .` "I need a break": time off, the streak waits, nothing nags, coming back early or on time
- `day1.js .`: that new teen's first day through the coach button (check in, workout, water, bedtime), then the next morning. Run `newvisitor.js` first.
- `node tools/teentest/progress.js .` weeks of saved progress, 9 days off, a Streak Saver day and a first day; checks that streaks, minutes and settings survive
- `node tools/teentest/workout.js .` a whole workout with a fast clock, and one that is quit
- `node tools/teentest/music.js .` workout music: plays, goes quiet while the coach talks, stops on pause and at the end, remembers Off, works without internet
- `node tools/teentest/sound.js .` is there sound on an iPhone the very first time (fitness test): voice blocked until a real tap, silent switch on, older iPhones, Chinese
- `node tools/teentest/reach.js . member phone` can every feature in `features.json` still be reached by tapping from the coach? `paths.json` holds the known ways and it searches when one is gone. The last word can be `phone`, `small`, `laptop`, `tablet` or `landscape`.

- `node tools/teentest/pages.js . phone` opens every page: does it fit the screen, is there a way back
- `node tools/teentest/days.js .` past midnight, sick day and other modes, serious messages in the chat, no internet, damaged saved data
- `node tools/teentest/care-test.js .` serious sentences that must open a help card, and ordinary ones that must not (`care.js` is a wider check the app can use)

- `node tools/teentest/bodygoal.js .` body goals of slim and bigger teens: no weight-loss plan for a slim teen, never under 1,800 kcal
- `node tools/teentest/goalreach.js .` "will I reach it?": weeks of weigh-ins (on track, slow, flat, too fast, reached, food worry), goals set by hand, the strength goal and the daily goal line
- `node tools/teentest/welcome.js .` scrolls the welcome page to the end, and checks that a 12-year-old is stopped

- `node tools/teentest/daytimes.js . checked` what the coach says at 9 times of the day (also `member` = not checked in yet, `back` = after days off)

- `node tools/teentest/better.js .` "What got better" must match the saved days and never mention weight

- `node tools/teentest/ask.js .` what happens to 43 things teens type in Ask: the app acts, the AI answers, or a help card opens

- `node tools/teentest/askworkout.js .` "give me a 1 hour workout" in Ask gives a real workout with a Start button (English, Chinese, Malay); questions about workouts still go to the AI
- `mychat.js`: the coach chat knows the teen's day (today on top, own-day questions answered on the device, buttons under AI answers) and sends nothing about them before they say yes.
- `asklang.js`: asking for a workout and about your own day in 11 other languages, and the questions that must stay questions.
- `node tools/coachcheck/run.js .` every workout the app can make against the coach rulebook (see tools/coachcheck/README.md)

- `node tools/gametest/play.js .` plays the game Nova Run with a made-up body in front of a pretend camera (add `0` to `7` for one part only)

A script ends with "all good" or lists what is wrong. Screenshots go to `/tmp/tt`. When a feature moves, add its new way to `paths.json`.
