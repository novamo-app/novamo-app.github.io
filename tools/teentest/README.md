# teentest: use the app like real teens

Offline browser checks for `index.html`. Nothing is sent anywhere and all people are made up. Each script takes the repo folder.

- `node tools/teentest/newvisitor.js .` three new teens go from the welcome page through the quiz, sign-in box and tour to the coach
- `node tools/teentest/progress.js .` weeks of saved progress, 9 days off, a Streak Saver day and a first day; checks that streaks, minutes and settings survive
- `node tools/teentest/workout.js .` a whole workout with a fast clock, and one that is quit
- `node tools/teentest/reach.js . member phone` can every feature in `features.json` still be reached by tapping from the coach? `paths.json` holds the known ways and it searches when one is gone. The last word can be `phone`, `small` or `laptop`.

A script ends with "all good" or lists what is wrong. Screenshots go to `/tmp/tt`. When a feature moves, add its new way to `paths.json`.
