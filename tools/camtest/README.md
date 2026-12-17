# Camera coach test on real videos

Plays a real person's video into the app's real camera coach and reports what it counted and said.

    sh tools/camtest/run.sh clip.mp4 "Standing hip circles" 10

- `landmarks.py` turns the video into the 33 body points per frame that MediaPipe gives the app (frames go to a temp folder that is removed at once).
- `replay.js` feeds those points into `index.html#mintest,fctest` at the video's speed and prints reps, points and coach messages.
- `run.sh` runs both, then **deletes the video and the body points** (Yvonne 2026-12-17: delete test videos after testing). Never commit videos or points (`.gitignore`).
- Linux needs `pip install mediapipe` and `apt-get install libegl1 libgles2`.
