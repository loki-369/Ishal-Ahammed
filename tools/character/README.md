# Character pipeline (offline; nothing here runs on the site)

Turns the uploaded 10 s video into the transparent gesture sheets in `assets/character/anim/`.
The original video is never modified; everything works on extracted copies.

```bash
mkdir -p work/frames work/keyed
ffmpeg -i character.mp4 -an work/frames/f%03d.png      # 240 frames, 1280×720, 24 fps (audio dropped)
python3 keyall.py 108 240                              # key the waist-up frames → work/keyed/kNNN.png
python3 sheets.py ../../assets/character/anim          # crop, scale 0.72, clean edges, pack sheets + posters
```

`key.py` models the paper background row by row, removes it by colour distance (weighted towards
the paper's yellowness), keeps the floor shadow out, and un-mixes the paper colour from soft edges.
`sheets.py` chokes the matte slightly, re-colours edge pixels from the solid body next to them, drops
paper trapped in narrow gaps, then writes one WebP sheet per gesture at 12 fps plus a still per gesture.

Needs Python 3 with numpy, scipy and Pillow, and ffmpeg.
