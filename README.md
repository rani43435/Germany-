# Harley Deutsch

A German learning app (A1) for English speakers, taught by Harley.

- 10 units, 40 lessons, 210 words and phrases
- Listen: a player for the train, one joined track that keeps going with the phone locked
- Memory: spaced repetition per word, review, an honest check-up and flashcards
- More practice: 60-second rush, mistakes, listening, der/die/das, typing
- Searchable word list, weekly progress, badges and settings
- Listening, word tiles, matching, der/die/das and typing exercises
- XP, daily goal and streak, no limit on questions

## Files

- `index.html`, `app.css`, `app.js`: screens and exercises
- `course.js`: the course (`U`; the German text is the id of saved progress) and Harley's lines
- `store.js`: progress and memory, `audio.js`: voices, `listen.js` and `listen-ui.js`: the player, `harley.js`: the 3D robot, `sw.js`: offline (raise `VERSION` when voice or model files change)
- `harley.glb`: Harley's 3D model
- `voice/`: German clips, one file per unit (voice: Katja, made with [ElevenLabs](https://elevenlabs.io)), and English clips `en-*` (Piper voice Kristin, public domain)
- `apple-touch-icon.png`, `harley-icon.png` (1024 px): app icon, `thumb.jpg`: cover picture

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not load the 3D model.

Outside Claude, progress is saved in the browser only and units without recorded clips use the device's own German voice.
