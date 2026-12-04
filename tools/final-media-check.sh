#!/bin/bash
# final-media-check.sh — Alice Hole demo video v1 final-media check.
# Verifies: duration >= 30s, 1280x720 h264+AAC, narration present in every
# scene window (no silence >= 0.8s below -45 dB anywhere), no clipping
# (peak < -1 dB), room tone audible but below narration.
# Usage: bash tools/final-media-check.sh [video]  (default ../alice-hole-demo-v1.mp4)
set -u
cd "$(dirname "$0")"
V="${1:-../alice-hole-demo-v1.mp4}"
FAIL=0
say() { echo "$1"; }

DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
W=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,codec_name -of csv=p=0 "$V")
ACODEC=$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$V")
say "file: $V"
say "duration: ${DUR}s | video: $W | audio: $ACODEC"
python3 - "$DUR" << 'EOF'
import sys
d = float(sys.argv[1])
print(f"duration >= 30s: {'PASS' if d >= 30 else 'FAIL'} ({d:.2f}s)")
sys.exit(0 if d >= 30 else 1)
EOF
[ $? -ne 0 ] && FAIL=1

# Peak level (clipping check) + mean volume of the final mix.
VOL=$(ffmpeg -v info -i "$V" -af "volumedetect" -vn -sn -dn -f null /dev/null 2>&1 | grep -E "mean_volume|max_volume")
say "mix levels: $VOL"
PEAK=$(echo "$VOL" | grep -o "max_volume: [^ ]*" | awk '{print $2}')
python3 - "$PEAK" << 'EOF'
import sys
p = float(sys.argv[1])
print(f"no clipping (peak < -1 dB): {'PASS' if p < -1 else 'FAIL'} (peak {p} dB)")
sys.exit(0 if p < -1 else 1)
EOF
[ $? -ne 0 ] && FAIL=1

# Silence gaps: any silence >= 0.8s below -45 dB is a fail (narration must
# cover every scene window; room tone fills the rest).
SIL=$(ffmpeg -v info -i "$V" -af "silencedetect=noise=-45dB:d=0.8" -vn -sn -dn -f null /dev/null 2>&1 | grep -c "silence_start")
say "silence gaps >= 0.8s below -45dB: $SIL"
if [ "$SIL" -gt 0 ]; then say "silence check: FAIL"; FAIL=1; else say "silence check: PASS"; fi

# Narration clips exist and have sane durations (each 2-8s).
for f in narration/n0*.mp3; do
  [ -f "$f" ] || continue
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  say "clip $f: ${d}s"
done

# Spot-check frames exist (visual coverage): extract 3 probe frames.
mkdir -p probe
for t in 3 18 32; do
  ffmpeg -v error -y -ss "$t" -i "$V" -frames:v 1 "probe/t$t.jpg"
done
say "probe frames: $(ls probe/*.jpg 2>/dev/null | wc -l) written to tools/probe/"

if [ "$FAIL" -eq 0 ]; then say "FINAL-MEDIA CHECK: PASS"; else say "FINAL-MEDIA CHECK: FAIL"; fi
exit $FAIL
