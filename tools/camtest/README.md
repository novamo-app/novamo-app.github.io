# Camera coach test on real videos

Plays a real person's video into the app's real camera coach and reports what it counted and said.

    sh tools/camtest/run.sh clip.mp4 "Standing hip circles" 10

- `landmarks.py` turns the video into the 33 body points per frame that MediaPipe gives the app (frames go to a temp folder that is removed at once).
- `replay.js` feeds those points into `index.html#mintest,fctest` at the video's speed and prints reps, points and coach messages.
- `run.sh` runs both, then **deletes the video**. It keeps only the body points (33 dots per frame, numbers, no picture) in the project's private files (`/mnt/project-files/camtest/points`), so `retest.sh` can test every new camera-coach version on them again (Yvonne 2026-12-17). Never commit videos or points to this public repo (`.gitignore`). Only with the person's OK.
- Linux needs `pip install mediapipe` and `apt-get install libegl1 libgles2`.
- `split.js` takes the "Download camera test file" from the app (team account only, 2026-12-21) and writes one points file per move into `$KEEP`, with what the app counted live (`app`), so `retest.sh` can replay real workouts: `node tools/camtest/split.js novamo-camtest-....json`.
- `fittest.js` checks the quiz's fitness test (2026-12-25): 21 made-up people doing right and wrong push-ups, squats and planks, and what must count. Run `python3 -m http.server 8123` in the repo, then `node tools/camtest/fittest.js`. No video needed, about 15 seconds.
