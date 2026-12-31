# Harley Deutsch

A German learning app (A1) for English speakers, taught by Harley.

- 10 units, 40 lessons, 210 words and phrases
- Practice modes: 60-second rush, mistakes, listening, der/die/das, typing
- Searchable word list, weekly progress, badges and settings
- Listening, word tiles, matching, der/die/das and typing exercises
- XP, daily goal and streak, no limit on questions

## Files

- `index.html`: the whole app (course content is the `U` array in the first script)
- `harley.glb`: Harley's 3D model
- `voice/`: German clips, one file per unit (voice: Katja, made with [ElevenLabs](https://elevenlabs.io))
- `apple-touch-icon.png`, `harley-icon.png` (1024 px): app icon, `thumb.jpg`: cover picture

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not load the 3D model.

Outside Claude, progress is saved in the browser only and units without recorded clips use the device's own German voice.
