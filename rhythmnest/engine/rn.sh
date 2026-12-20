#!/usr/bin/env bash
# RhythmNest बिल्ड ड्राइवर।  उपयोग:  rhythmnest/engine/rn.sh <video-folder> <step...>
# steps: setup serve still <t...> | quota voice words music cues audio render thumbs shorts | all
set -euo pipefail
ENG="$(cd "$(dirname "$0")" && pwd)"; V="$(cd "$1" && pwd)"; shift
PY="python3 $ENG/py"; export PYTHONPATH="$ENG/py"
SERVE="${RN_SERVE:-/tmp/rn-serve}"; PORT="${RN_PORT:-8765}"; export RN_URL="http://127.0.0.1:$PORT"
cd "$V"; mkdir -p out final final/shorts img
serve() {
  mkdir -p "$SERVE"; ln -sfn "$ENG/mg" "$SERVE/mg"; ln -sfn "$V" "$SERVE/v"
  if ! curl -s -o /dev/null "$RN_URL/mg/index.html"; then
    setsid -f python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$SERVE" </dev/null >/tmp/rn-http.log 2>&1; sleep 1
  fi
  # serve हमेशा इसी वीडियो फ़ोल्डर की ओर इशारा करे
  ln -sfn "$V" "$SERVE/v"
}
step() { echo "== $1"; case "$1" in
  setup) [ -d "$ENG/mg/node_modules" ] || (cd "$ENG/mg" && npm install --silent)
         [ -f "$ENG/mg/geo.js" ] || (cd "$ENG/mg" && node prep.js)
         fc-list | grep -q "Noto Sans Devanagari" || apt-get install -y -q fonts-noto-core >/dev/null
         python3 -c "import numpy, PIL" 2>/dev/null || pip install -q numpy pillow ;;
  serve) serve ;;
  quota) $PY/quota.py ;;
  voice) $PY/genvo.py ;;
  words) $PY/words.py | head -3 ;;
  music) $PY/music.py ;;
  cues)  serve; node "$ENG/mg/render.js" cues cues.json ;;
  audio) $PY/sfx.py; $PY/post.py ;;
  render)
    serve; N=$(python3 -c "import json;print(int(json.load(open('timing.json'))['TOTAL']*30)+1)"); J=${RN_JOBS:-4}; C=$(( (N + J - 1) / J ))
    pids=(); for i in $(seq 0 $((J-1))); do a=$((i*C)); b=$(( a+C < N ? a+C : N )); node "$ENG/mg/render.js" chunk $a $b out/c$i.mp4 & pids+=($!); done
    for p in "${pids[@]}"; do wait $p; done
    : > out/list.txt; for i in $(seq 0 $((J-1))); do echo "file 'c$i.mp4'" >> out/list.txt; done
    ffmpeg -y -loglevel error -f concat -safe 0 -i out/list.txt -c copy out/video.mp4
    SLUG=$(python3 -c "import json;print(json.load(open('video.json'))['slug'])")
    ffmpeg -y -loglevel error -i out/video.mp4 -i mix.wav -vf "ass=subs.ass:fontsdir=/usr/share/fonts/truetype/noto:shaping=complex" \
      -c:v libx264 -preset medium -b:v 3600k -maxrate 5000k -bufsize 8000k -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -shortest -movflags +faststart "final/$SLUG.mp4"
    ffprobe -v error -show_entries format=duration,size -of csv=p=0 "final/$SLUG.mp4" ;;
  thumbs) serve; [ -f thumb.html ] && RN_OUT=final node "$ENG/mg/thumbr.js" A B C || echo "thumb.html नहीं है — छोड़ा" ;;
  shorts) $PY/shorts.py ;;
  all) for s in setup quota voice words music cues audio render thumbs shorts; do step $s; done ;;
  *) echo "अनजान step: $1"; exit 2 ;;
esac; }
if [ "${1:-}" = still ]; then shift; serve; mkdir -p out/still; node "$ENG/mg/render.js" still out/still "$@"; ls out/still | head; exit; fi
for s in "$@"; do step "$s"; done
