# LANCE homepage demo

The homepage uses `lance-recovery-captioned-2.5x.mp4`: a silent, 960 × 660 H.264 MP4, approximately 15.47 seconds long. A 120-pixel caption band above the original camera frame explains the task, initial wrong grasp, release, retry, and correct tape grasp. Object callouts identify the target and red marker; the marker callouts follow its visible red cap. The final frame is held for two seconds so the success caption can be read. Robot motion remains at 2.5× speed.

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

Render the captioned version after creating the clean clip (requires FFmpeg with libass and Python with OpenCV):

```sh
python scripts/render-lance-captions.py
```

Edit `lance-captions.json` to change the instruction, phase wording, timings, colors, or callout positions. The renderer also writes `lance-captions.ass` for inspection or editing in a subtitle editor. The displayed instruction is an English description of the visible tape pick-and-place task rather than a verbatim transcript of a recorded command.

The original capture is kept outside the website repository. `scripts/lance-demo.js` initially shows the teaser and loads the edited video when a visitor hovers over it, taps it, or activates it with the keyboard. Moving the mouse away immediately pauses playback and restores the teaser through a 240 ms crossfade; each new hover plays from the beginning. If playback ends while the pointer remains over the media, the final frame stays visible until the pointer leaves. Reduced-motion visitors get an immediate switch without animation. There is no caption or button row below the image. If loading or playback fails, the teaser stays visible; the direct MP4 link remains available beside the paper link.
