#!/bin/sh
# Test the camera coach on a real video, then DELETE the video and its body points (Yvonne 2026-12-17: delete after testing).
# sh run.sh video.mp4 "Move name" [expected reps]
set -e
here=$(cd "$(dirname "$0")" && pwd); pts=$(mktemp /tmp/camtest-XXXXXX.json)
trap 'rm -f "$pts" "$1"; echo "Deleted the video and its body points."' EXIT
python3 -I "$here/landmarks.py" "$1" "$pts" 15
node "$here/replay.js" "$here/../../index.html" "$pts" "$2" "$3"
