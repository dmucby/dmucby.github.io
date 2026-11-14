# LANCE homepage demo

`lance-recovery-2.5x.mp4` is a silent, 960 × 540 H.264/yuv420p MP4 with fast-start metadata, approximately 13.47 seconds long. The 2.5× speed is encoded into the file; the browser plays it at its normal rate.

Source: the author-provided `抓错后放下.mp4` (38 seconds, 1280 × 720). The continuous interval **00:01.500–00:35.000** preserves the approach, wrong-object grasp, put-down, and correct-object re-grasp/lift. Only the beginning and end are trimmed; there are no internal cuts or synthetic frames.

Rebuild from the repository root with FFmpeg:

```sh
ffmpeg -ss 1.5 -t 33.5 -i /path/to/抓错后放下.mp4 \
  -an -vf 'setpts=(PTS-STARTPTS)/2.5,scale=960:540' \
  -r 30 -vsync vfr -c:v libx264 -preset slow -crf 23 \
  -pix_fmt yuv420p -movflags +faststart -map_metadata -1 \
  videos/lance-recovery-2.5x.mp4
```

The original capture is kept outside the website repository. `scripts/lance-demo.js` loads the edited video only after the teaser has been visible for two seconds or a visitor presses Play. It pauses playback off screen, respects reduced motion, and keeps the teaser and direct MP4 link available when autoplay is blocked or JavaScript is disabled.
