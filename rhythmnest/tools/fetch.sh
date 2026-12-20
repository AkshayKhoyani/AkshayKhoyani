#!/usr/bin/env bash
# Drive (Anyone with link) से फ़ाइलें लाना:  fetch.sh <dest-dir> <file-name>...   (IDs: videos/backlog_drive_ids.json)
set -euo pipefail; D="$1"; shift; mkdir -p "$D"; J="$(dirname "$0")/../videos/backlog_drive_ids.json"
for n in "$@"; do id=$(python3 -c "import json,sys;print(json.load(open('$J'))[sys.argv[1]])" "$n")
  [ -s "$D/$n" ] || curl -sfL -m 1800 -o "$D/$n" "https://drive.usercontent.google.com/download?id=$id&export=download&confirm=t"; echo "$n $(stat -c%s "$D/$n")"; done
