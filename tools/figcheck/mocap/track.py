# Real-person motion capture for move figures.
# python3 track.py video.mp4 out_dir [fps]
#  -> out_dir/frames/*.jpg (frames of the video), out_dir/track.json (3D body points per frame, metres, from MediaPipe Pose
#     "world" landmarks: hips centre at 0, x = person's left->right as seen, y down, z toward the camera),
#     out_dir/sheet.jpg (frames with the tracked skeleton drawn on, to check by eye that the tracking is right).
# Needs: pip install mediapipe pillow numpy; ffmpeg; the pose model (downloaded on first run).
import sys, os, json, subprocess, urllib.request, glob
import numpy as np
from PIL import Image, ImageDraw
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
src, out = sys.argv[1], sys.argv[2]; fps = sys.argv[3] if len(sys.argv) > 3 else '12'
here = os.path.dirname(os.path.abspath(__file__)); model = os.path.join(here, 'pose_full.task')
if not os.path.exists(model):
    urllib.request.urlretrieve('https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task', model)
fr = os.path.join(out, 'frames'); os.makedirs(fr, exist_ok=True)
for f in glob.glob(fr + '/*.jpg'): os.remove(f)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', src, '-vf', f'fps={fps},scale=480:-2', os.path.join(fr, '%04d.jpg')], check=True)
lm = vision.PoseLandmarker.create_from_options(vision.PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path=model), running_mode=vision.RunningMode.IMAGE))
files = sorted(glob.glob(fr + '/*.jpg')); res = []
for f in files:
    img = mp.Image.create_from_file(f); r = lm.detect(img)
    if not r.pose_world_landmarks: res.append(None); continue
    w = [[p.x, p.y, p.z, p.visibility] for p in r.pose_world_landmarks[0]]
    s = [[p.x, p.y] for p in r.pose_landmarks[0]]
    res.append({'w': w, 's': s})
json.dump({'src': os.path.basename(src), 'fps': float(fps), 'frames': res}, open(os.path.join(out, 'track.json'), 'w'))
# contact sheet with the skeleton drawn on
B = [(11, 12), (11, 13), (13, 15), (12, 14), (14, 16), (11, 23), (12, 24), (23, 24), (23, 25), (25, 27), (27, 31), (24, 26), (26, 28), (28, 32)]
step = max(1, len(files) // 24); thumbs = []
for i in range(0, len(files), step):
    im = Image.open(files[i]).convert('RGB'); d = ImageDraw.Draw(im); W, H = im.size
    if res[i]:
        s = res[i]['s']
        for a, b in B: d.line([(s[a][0] * W, s[a][1] * H), (s[b][0] * W, s[b][1] * H)], fill=(212, 255, 58), width=4)
    d.text((6, 6), str(i), fill=(255, 0, 0)); thumbs.append(im)
if thumbs:
    tw, th = thumbs[0].size; cols = 6; rows = (len(thumbs) + cols - 1) // cols
    sh = Image.new('RGB', (tw * cols, th * rows), 'white')
    for k, t in enumerate(thumbs): sh.paste(t.resize((tw, th)), ((k % cols) * tw, (k // cols) * th))
    sh.save(os.path.join(out, 'sheet.jpg'), quality=80)
print(len(files), 'frames,', sum(1 for r in res if r), 'with a body found ->', out)
os._exit(0)
