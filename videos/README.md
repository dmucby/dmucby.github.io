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

The original capture is kept outside the website repository. `scripts/lance-demo.js` initially shows the teaser and loads the edited video when a visitor hovers over it, taps it, or activates it with the keyboard. Moving the mouse away immediately pauses playback and restores the teaser through a 240 ms crossfade; each new hover plays from the beginning. If playback ends while the pointer remains over the media, the final frame stays visible until the pointer leaves. Reduced-motion visitors get an immediate switch without animation. There is no caption or button row below the image. If loading or playback fails, the teaser stays visible; the direct MP4 link remains available beside the paper link.
