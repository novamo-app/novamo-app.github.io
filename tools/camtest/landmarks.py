# Camera coach test, step 1: a video of a real person -> the body points the app's camera coach sees.
# python3 -I landmarks.py video.mp4 out.json [fps]
# Writes the same numbers the app gets from MediaPipe Pose in the browser: per frame 33 points {x, y, v},
# x and y from 0 to 1 across the (unmirrored) video, v = how sure the model is the point is visible.
# PRIVACY (Yvonne 2026-12-17): the video is deleted after the test (run.sh). Only these numbers are kept, to re-test later.
# Needs: pip install mediapipe; ffmpeg; the pose model (downloaded on first run, next to this file, not committed).
import sys, os, json, subprocess, glob, tempfile, shutil, urllib.request
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
src, out = sys.argv[1], sys.argv[2]; fps = float(sys.argv[3]) if len(sys.argv) > 3 else 15.0; move = sys.argv[4] if len(sys.argv) > 4 else ''
here = os.path.dirname(os.path.abspath(__file__)); model = os.path.join(here, 'pose_full.task')
if not os.path.exists(model):
    urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task', model)
tmp = tempfile.mkdtemp(prefix='camtest-')
try:
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', src, '-vf', f'fps={fps},scale=640:-2', os.path.join(tmp, '%05d.jpg')], check=True)
    files = sorted(glob.glob(tmp + '/*.jpg'))
    lm = vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path=model), running_mode=vision.RunningMode.VIDEO))
    frames, W, H = [], 0, 0
    for i, f in enumerate(files):
        img = mp.Image.create_from_file(f); W, H = img.width, img.height
        r = lm.detect_for_video(img, int(i * 1000 / fps))
        frames.append([{'x': p.x, 'y': p.y, 'v': p.visibility} for p in r.pose_landmarks[0]] if r.pose_landmarks else None)
    json.dump({'move': move, 'fps': fps, 'ar': W / H if H else 4 / 3, 'frames': frames}, open(out, 'w'))
    print(len(frames), 'frames,', sum(1 for x in frames if x), 'with a body ->', out, flush=True)
finally:
    shutil.rmtree(tmp, ignore_errors=True)  # the video frames never stay on disk
os._exit(0)
