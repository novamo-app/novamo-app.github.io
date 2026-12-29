# The Novamo coach rulebook

Every workout the app makes follows these ten rules, whoever or whatever put the moves together. The idea of a written rulebook plus an automatic check comes from Keepace.ai's public 1.5 report; the rules and words are our own.

1. **Warm up for what comes next.** The first moves are gentle, moving and never a jump, and they wake up the part you train most. A workout that starts hard gets a warm-up by itself.
2. **Held stretches come last**, after the last hard move, never before one.
3. **Stretch what you trained.** Every muscle group that was the main worker of a move gets a stretch at the end.
4. **One trip to the floor.** Standing moves together, floor moves together. No up, down, up, down.
5. **Jumps are spread out.** Two in a row at most, when there is another move to put in between.
6. **Enough rest after a hard move**: beginner 15 s, medium 12 s, strong 10 s or more (tabata and run intervals keep their own rhythm).
7. **No repeats**, except rounds and sets that are meant to repeat.
8. **It fits the level.** No pull-ups, tuck jumps or hollow holds for a beginner; ages 13-14 train with body weight only.
9. **It respects your body.** What the teen said to be careful with (knees, wrists, back, jumping...) stays out, in the warm-up and stretches too.
10. **It fits the place.** No lying down at school or on the street, no jumping in a hotel or on stairs.

These are made for healthy teens doing everyday workouts. They are not medical advice and no coach has signed them off yet. Background: ACSM stretching guidance (hold 10-30 s, every major muscle group), youth strength-training guides (warm up first, form before weight).

## In the app

`COACH RULEBOOK` in `index.html`: `coachOrder(moves)` puts the moves in order and changes nothing when the order is fine, `warmCool(moves)` picks the warm-up and stretches, `lvlSwap` / `careSwap` / `applyNoMat` swap moves that don't fit. `timerSteps` runs the order once more before the timer starts, so a new kind of workout follows the rules too. When you add a move: give it `BODY`, `MUS` and `MT_OF` entries, add it to `LIE_MAT` or `KNEE_MAT` if it is on the floor, and to the lists at the top of `rules.js`.

"Give me a 1 hour workout" in Ask is `nvwkAsk` (understands it), `nvwkMake` / `nvwkBlock` (builds it) and `nvwkCard` (shows it).

## Check it

- `node tools/coachcheck/run.js .` builds about 23,000 workouts with the app's own code (library, 40 days of plans, my own, pick, asked for, programs, coach, all levels, places and careful bodies) and checks the exact steps the timer would run. Takes about 40 seconds. Add `show` for more examples. Run it after every change to moves, plans or programs.
- `node tools/coachcheck/swap.js .` swapping a move changes the move you tapped.
- `node tools/teentest/askworkout.js .` asking for a workout in Ask.
