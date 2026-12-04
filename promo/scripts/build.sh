#!/usr/bin/env bash
# One-shot build of the shrey.online promo film.
#
#   promo/scripts/build.sh            # 4K60 master + 1080p60 web cut
#   CAPTURE=1 promo/scripts/build.sh  # re-capture the site first (needs it on :3100)
#
# Requires: node + playwright (global), python3 with numpy/scipy/pillow, ffmpeg.
set -euo pipefail
cd "$(dirname "$0")/.."
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
OUT=out
mkdir -p "$OUT"

if [[ "${CAPTURE:-0}" == "1" ]]; then
  node scripts/capture.mjs "${SITE_URL:-http://localhost:3100}"
fi
# Full-page captures → viewport bands, wall and card crops (see slice.py).
python3 scripts/slice.py

# 1. Cue sheet from the composition, then the score cut to it.
node scripts/render.mjs cues
python3 scripts/score.py "$OUT/cues.json" "$OUT/score.wav"

# 2. Picture: 4K60 master (deviceScaleFactor 2 over a 1920×1080 stage).
node scripts/render.mjs video --fps 60 --dsf 2 --workers "${WORKERS:-3}" --crf "${CRF:-16}" --out video-2160p60.mp4

# 3. Loudness: two-pass EBU R128 to -14 LUFS, -1.5 dBTP (AAC overshoots ~0.5 dB; delivered ≤ -1 dBTP).
read -r I TP LRA THRESH OFFSET < <(ffmpeg -hide_banner -nostats -i "$OUT/score.wav" \
  -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 |
  python3 -c "import sys,json; t=sys.stdin.read(); d=json.loads(t[t.rindex('{'):]); print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")
ffmpeg -hide_banner -loglevel error -y -i "$OUT/score.wav" \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$I:measured_TP=$TP:measured_LRA=$LRA:measured_thresh=$THRESH:offset=$OFFSET:linear=true,aresample=48000" \
  -c:a pcm_s16le "$OUT/score-mastered.wav"

# 4. Mux: 4K master and a supersampled 1080p60 cut for the web.
ffmpeg -hide_banner -loglevel error -y -i "$OUT/video-2160p60.mp4" -i "$OUT/score-mastered.wav" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart \
  "$OUT/shrey-online-promo-2160p60.mp4"
ffmpeg -hide_banner -loglevel error -y -i "$OUT/video-2160p60.mp4" -i "$OUT/score-mastered.wav" \
  -map 0:v -map 1:a -vf "scale=1920:1080:flags=lanczos" -c:v libx264 -preset slow -crf "${CRF_WEB:-17}" -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 320k -shortest -movflags +faststart \
  "$OUT/shrey-online-promo-1080p60.mp4"

ls -lh "$OUT"/shrey-online-promo-*.mp4
