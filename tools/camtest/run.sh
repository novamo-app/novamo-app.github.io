#!/bin/sh
# Test the camera coach on a real video. The VIDEO is always deleted afterwards.
# Yvonne 2026-12-17: keep the moves for later testing -> the body points (33 dots per frame, numbers only, no picture)
# are kept in $KEEP (default: the project's private files, never this public repo), named by move, so every new
# version of the camera coach can be tested on them again with replay.js. Only with the person's OK.
# sh run.sh video.mp4 "Move name" [expected reps] [label]
set -e
here=$(cd "$(dirname "$0")" && pwd); KEEP=${KEEP:-/mnt/project-files/camtest/points}
slug=$(printf '%s' "$2" | tr 'A-Z' 'a-z' | tr -cs 'a-z0-9' '-'); pts="$KEEP/$slug-${4:-clip}-$(date +%Y%m%d%H%M%S).json"
mkdir -p "$KEEP"; trap 'rm -f "$1"; echo "Deleted the video. Kept only the body points: $pts"' EXIT
python3 -I "$here/landmarks.py" "$1" "$pts" 15 "$2"
node "$here/replay.js" "$here/../../index.html" "$pts" "$2" "$3"
