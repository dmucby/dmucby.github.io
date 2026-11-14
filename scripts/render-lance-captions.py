#!/usr/bin/env python3
"""Render the editable LANCE caption timeline into a portable, silent MP4."""

import argparse
import json
from pathlib import Path
import subprocess


def marker_boxes(source):
    """Locate the red marker cap within the tabletop region in each frame."""
    import cv2

    capture = cv2.VideoCapture(str(source))
    fps = capture.get(cv2.CAP_PROP_FPS)
    boxes = []
    index = 0
    while True:
        ok, frame = capture.read()
        if not ok:
            break
        t = index / fps
        if 3 <= t <= 8.9:
            roi = frame[250:480, 410:565]
            blue, green, red = cv2.split(roi)
            mask = ((red > 135) & (green < red.astype(float) * 0.65)
                    & (blue < red.astype(float) * 0.7)).astype('uint8') * 255
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            if contours:
                contour = max(contours, key=cv2.contourArea)
                if cv2.contourArea(contour) > 20:
                    x, y, w, h = cv2.boundingRect(contour)
                    boxes.append((t, [x + 400, y + 240, w + 20, h + 20]))
        index += 1
    capture.release()
    return boxes


def interpolate(frames, t):
    if t <= frames[0][0]:
        return frames[0][1:]
    for left, right in zip(frames, frames[1:]):
        if left[0] <= t <= right[0]:
            fraction = (t - left[0]) / (right[0] - left[0])
            return [round(a + (b - a) * fraction) for a, b in zip(left[1:], right[1:])]
    return frames[-1][1:]


def timestamp(seconds):
    centiseconds = round(seconds * 100)
    return f'{centiseconds // 360000}:{centiseconds // 6000 % 60:02d}:{centiseconds // 100 % 60:02d}.{centiseconds % 100:02d}'


def ass_color(rgb):
    return f'&H{rgb[4:6]}{rgb[2:4]}{rgb[0:2]}&'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--timeline', type=Path, default=Path(__file__).resolve().parents[1] / 'videos/lance-captions.json')
    args = parser.parse_args()
    timeline = args.timeline.resolve()
    config = json.loads(timeline.read_text())
    root = timeline.parent
    source = root / config['source']
    output = root / config['output']
    ass = timeline.with_suffix('.ass')
    lines = ['''[Script Info]
ScriptType: v4.00+
PlayResX: 960
PlayResY: 660
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Header,DejaVu Sans,18,&H00FFFFFF,&H00FFFFFF,&H00141C26,&H00141C26,-1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: Title,DejaVu Sans,38,&H00FFFFFF,&H00FFFFFF,&H00141C26,&H00141C26,-1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: Detail,DejaVu Sans,25,&H00DCE4EA,&H00DCE4EA,&H00141C26,&H00141C26,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: Callout,DejaVu Sans,22,&H00FFFFFF,&H00FFFFFF,&H00141C26,&H00141C26,-1,0,0,0,100,100,0,0,1,2,0,5,0,0,0,1
Style: Shape,DejaVu Sans,1,&H00FFFFFF,&H00FFFFFF,&H00141C26,&H00141C26,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text''']

    def event(start, end, style, text, layer=1):
        lines.append(f'Dialogue: {layer},{timestamp(start)},{timestamp(end)},{style},,0,0,0,,{text}')

    for cue in config['cues']:
        start, end = cue['start'], cue['end']
        color = ass_color(cue['color'])
        event(start, end, 'Shape', f'{{\\an7\\pos(0,0)\\c{color}\\p1}}m 0 0 l 6 0 6 120 0 120')
        event(start, end, 'Header', f'{{\\pos(30,12)\\c{color}}}' + cue['label'])
        event(start, end, 'Title', r'{\pos(28,37)}' + cue['title'])
        event(start, end, 'Detail', r'{\pos(30,85)}' + cue['detail'])
        event(start, end, 'Header', r'{\an9\pos(934,12)\c&HAAAAAA&}LANCE  /  2.5x')

    tracked = marker_boxes(source) if any('track' in c for c in config['callouts']) else []
    for cue in config['callouts']:
        lx, ly = cue['label_position']
        ly += 120
        color = ass_color(cue['color'])
        # Reposition the brackets with the visible object rather than leaving
        # a fixed box behind as the handheld camera and robot move.
        t = cue['start']
        while t < cue['end'] - 0.000001:
            end = min(t + 0.05, cue['end'])
            box = cue['box']
            if cue.get('track') == 'red_marker':
                box = min(tracked, key=lambda point: abs(point[0] - t))[1]
            elif 'keyframes' in cue:
                box = interpolate(cue['keyframes'], t)
            x, y, width, height = box
            y += 120
            # Corner brackets leave the object itself unobstructed.
            length = min(12, width // 3, height // 3)
            paths = [f'm 0 {length} l 0 0 {length} 0',
                     f'm {width-length} 0 l {width} 0 {width} {length}',
                     f'm {width} {height-length} l {width} {height} {width-length} {height}',
                     f'm {length} {height} l 0 {height} 0 {height-length}']
            for path in paths:
                event(t, end, 'Shape', f'{{\\an7\\pos({x},{y})\\bord2\\1a&HFF&\\3c{color}\\p1}}' + path, 2)
            event(t, end, 'Shape', f'{{\\an7\\pos(0,0)\\bord1\\1a&HFF&\\3c{color}\\p1}}m {x+width} {y+height//2} l {lx-95} {ly}', 2)
            t = end
        fade = r'\fad(100,100)' if cue.get('fade', True) else ''
        event(cue['start'], cue['end'], 'Callout', f'{{\\pos({lx},{ly})\\c{color}{fade}}}' + cue['label'], 3)

    ass.write_text('\n'.join(lines) + '\n')
    # Apply captions before extending the final frame, so the success caption
    # remains readable for two extra seconds without slowing the robot motion.
    filters = f"pad=960:660:0:120:color=0x141c26,ass=filename='{ass.name}',tpad=stop_mode=clone:stop_duration={config['final_hold_seconds']}"
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'warning', '-i', str(source),
                    '-an', '-vf', filters, '-c:v', 'libx264', '-preset', 'slow',
                    '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                    '-map_metadata', '-1', '-threads', '4', '-y', str(output)],
                   cwd=root, check=True)
    print(output)


if __name__ == '__main__':
    main()
