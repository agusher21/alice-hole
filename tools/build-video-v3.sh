#!/bin/bash
# build-video.sh — Alice Hole demo video v3 (run-cycle fix) (16:9, ~41.5s) from REAL motion frames.
# Motion rule (Toni 2 Dec): no zoompan stills as video body — gameplay must
# move. Only the title card is a zoompan still; the end card is the game's
# own win screen held (a real gameplay frame).
# Run from ~/workspace/meshy-game-on/alice-hole/tools
set -e
cd "$(dirname "$0")"
MF=video-frames
NAR=narration
OUT=../alice-hole-demo-v3.mp4
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf

# Segments (video): title 6.0 | descent 6.0 (90f@15) | teacups 4.53 (68f@15)
#   | grow 5.0 (75f@15) | cat 7.0 (105f@15) | gate 7.0 (105f@15) | end 6.0 (win hold)
# Total 41.53s. Narration clips start at segment start +0.4s.
rm -f scene*.mp4 concat.txt "$OUT"

# S1 title card (only still allowed): slow zoompan over title.png, 6.0s
ffmpeg -v error -y -i "$MF/title.png" -vf "scale=2560:1440,zoompan=z='min(zoom+0.00045,1.12)':d=180:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1280x720:fps=30" -frames:v 180 -c:v libx264 -pix_fmt yuv420p -r 30 scene01.mp4
echo "file 'scene01.mp4'" >> concat.txt

# S2-S6 motion clips: 15fps sequences, 1280x720, out 30fps
for pair in "02 descent" "03 teacups" "04 grow" "05 cat" "06 gate"; do
  set -- $pair; sc=$1; dir=$2
  ffmpeg -v error -y -framerate 15 -i "$MF/$dir/f%04d.jpg" -vf "scale=1280:720:flags=lanczos" -c:v libx264 -pix_fmt yuv420p -r 30 "scene$sc.mp4"
  echo "file 'scene$sc.mp4'" >> concat.txt
done

# S7 end card: win screen held 6.0s
ffmpeg -v error -y -loop 1 -t 6.0 -i "$MF/win.png" -vf "scale=1280:720:flags=lanczos" -c:v libx264 -pix_fmt yuv420p -r 30 scene07.mp4
echo "file 'scene07.mp4'" >> concat.txt

ffmpeg -v error -y -f concat -safe 0 -i concat.txt -c copy video-nocap.mp4

# Captions (match narration; windows = narration start/end)
mkdir -p captions
printf 'This is Alice Hole.\nAlice is falling through the Rabbit House.\nHer curiosity keeps her falling.' > captions/c1.txt
printf 'She falls fast — and look, she runs!\nLegs pumping, arms swinging as she drops,\nand her curiosity drains away.' > captions/c2.txt
printf 'Teacups top her curiosity back up.\nChain them, and the combo grows.' > captions/c3.txt
printf 'Eat Me cake makes Alice grow.\nBigger and faster, but curiosity drains quicker.' > captions/c4.txt
printf 'Drink Me shrinks her down.\nSmaller target, slower drain.\nThe Cat hunts only while you can see it.' > captions/c5.txt
printf 'Two hundred and thirty meters down,\nthe Wonderland Gate waits.' > captions/c6.txt
printf 'Reach the gate before the fall gets boring.\nAlice Hole, made with Meshy.\nPlay it free, in your browser.' > captions/c7.txt

# Boundaries: S1 0-6.0, S2 6.0-12.0, S3 12.0-16.53, S4 16.53-21.53, S5 21.53-28.53, S6 28.53-35.53, S7 35.53-41.53
# Narration windows (+0.4s): c1 0.4-5.9, c2 6.4-11.9, c3 12.4-16.4, c4 16.93-21.4, c5 21.93-28.4, c6 28.93-35.4, c7 35.93-41.4
DT="drawtext=fontfile=$FONT:textfile=captions/c1.txt:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h-150:enable='between(t,0.4,5.9)',drawtext=fontfile=$FONT:textfile=captions/c2.txt:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h-150:enable='between(t,6.4,11.9)',drawtext=fontfile=$FONT:textfile=captions/c3.txt:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h-150:enable='between(t,12.4,16.4)',drawtext=fontfile=$FONT:textfile=captions/c4.txt:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h-110:enable='between(t,16.93,21.4)',drawtext=fontfile=$FONT:textfile=captions/c5.txt:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h-150:enable='between(t,21.93,28.4)',drawtext=fontfile=$FONT:textfile=captions/c6.txt:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h-110:enable='between(t,28.93,35.4)',drawtext=fontfile=$FONT:textfile=captions/c7.txt:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=14:x=(w-text_w)/2:y=h-150:enable='between(t,35.93,41.4)'"

# Audio: brown-noise room tone + 7 narration clips at scene starts (+0.4s)
ffmpeg -v error -y -i video-nocap.mp4 \
  -f lavfi -i "anoisesrc=color=brown:duration=41.6:amplitude=0.25" \
  -i "$NAR/n01.mp3" -i "$NAR/n02.mp3" -i "$NAR/n03.mp3" -i "$NAR/n04.mp3" -i "$NAR/n05.mp3" -i "$NAR/n06.mp3" -i "$NAR/n07.mp3" \
  -filter_complex "\
[1:a]lowpass=f=300,volume=0.10[tone];\
[2:a]adelay=400|400[n1];[3:a]adelay=6400|6400[n2];[4:a]adelay=12400|12400[n3];\
[5:a]adelay=16930|16930[n4];[6:a]adelay=21930|21930[n5];[7:a]adelay=28930|28930[n6];[8:a]adelay=35930|35930[n7];\
[tone][n1][n2][n3][n4][n5][n6][n7]amix=inputs=8:normalize=0,volume=0.9[aout]" \
  -map 0:v -map "[aout]" -vf "$DT" -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 128k -shortest "$OUT"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,width,height,r_frame_rate -of default=noprint_wrappers=1 "$OUT"
ls -la "$OUT"
