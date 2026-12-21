# Figure checker

Checks every "learn the moves" stick figure in `index.html` automatically, so nobody has to look at 140 animations by hand.

```
node tools/figcheck/run.js            # check all moves; lists the ones that look wrong
node tools/figcheck/run.js --sheets   # also draws every move as 6 frames in out/sheets/*.png
```
Needs Node and Playwright (Chromium). Output goes to `tools/figcheck/out/` (not committed).

## What it checks
It loads the real app, plays each move's figure and tests every frame:
- **Body**: arms, legs and body keep their length (no rubber limbs), head stays on the neck, limbs stay attached,
  knees don't flip to bend backwards, feet don't flip backwards, the body doesn't fold flat onto the legs,
  nothing goes through the floor, nothing floats (unless the move jumps or hangs).
- **Steps**: the pose matches the move's own step text. "Lie on your back" → body lying down, "squat" → knees bend,
  "plank" → straight line, "hands on your hips", "arms up", "lift your knee", "rise onto your toes",
  "hold the bar / wall / bench" → hands touch it, hanging → feet off the floor, and more.

## Files
- `extract.js` dumps every move (steps + the frames the app really draws) to `out/figs.json`
- `check.js` runs the rules → `out/report.json` and `out/report.md`
- `accepted.json` flags a person looked at and said are fine, with the reason
- `sheet.js` contact sheets, `review.js` before/after page
- `pose.js` + `fixes.js` redraw broken figures from joint angles (bones keep their length).
  `node tools/figcheck/fixes.js` rewrites the `FIGURE CHECK FIXES` block in index.html. Edit `fixes.js`, not the block.

## Adding a new move
Add the move, then run `node tools/figcheck/run.js`. Fix anything it lists, or, if it's fine on purpose,
add it to `accepted.json` with a one-line reason.

## Copying real people's motion (mocap/)

1. Record a short video of a real person doing the move (whole body in view, 2-3 reps).
2. `python3 mocap/track.py video.mp4 /tmp/mc` tracks the body (MediaPipe Pose, 3D points) and writes `sheet.jpg`
   (frames with the tracked skeleton drawn on: look at it to make sure the tracking is right).
3. `node mocap/tofig.js /tmp/mc/track.json <figKey> front|side [startFrame endFrame]` keeps the real bone directions with
   the app's bone lengths, in a straight front or side view (worked out from the body, so a slightly angled video is fine).
4. `node mocap/preview.js mocap/figs/<figKey>.json out.png` to look at it, then `node fixes.js` puts it in the app.
Needs `pip install mediapipe pillow numpy`, ffmpeg, and on Linux `apt-get install libegl1 libgles2`.
