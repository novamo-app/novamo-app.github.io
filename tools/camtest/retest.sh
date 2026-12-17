#!/bin/sh
# Re-test every saved clip (body points only) against the current app. File names start with the move's name.
KEEP=${KEEP:-/mnt/project-files/camtest/points}; here=$(cd "$(dirname "$0")" && pwd)
for f in "$KEEP"/*.json; do [ -e "$f" ] || continue; mv=$(python3 -I -c "import json,sys; print(json.load(open(sys.argv[1])).get('move',''))" "$f"); node "$here/replay.js" "$here/../../index.html" "$f" "$mv"; done
