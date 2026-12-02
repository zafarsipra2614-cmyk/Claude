#!/bin/sh
# Join the rendered segments and add the soundtrack, loudness-normalised for YouTube (-14 LUFS).
set -e
cd "$(dirname "$0")"
ffmpeg -y -loglevel error -f concat -safe 0 -i render/list.txt -c copy render/video.mp4
ffmpeg -y -loglevel error -i render/video.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy \
  -af loudnorm=I=-14:TP=-1.5:LRA=14 -ar 48000 -c:a aac -b:a 256k -movflags +faststart procrastination.mp4
ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,r_frame_rate -of compact procrastination.mp4
