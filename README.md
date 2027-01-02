# Harley Deutsch

A German learning app (A1) for English speakers, taught by Harley.

- 10 units, 40 lessons, 210 words and phrases
- Listen: a player for the train, one joined track that keeps going with the phone locked
- Memory: spaced repetition per word, review, an honest check-up and flashcards
- Dialogues: five real-life scenes (station, bakery, doctor, university office, flat), heard line by line, then take a role
- Sentence builder and fill-the-gap from words already learned
- More practice: 60-second rush, mistakes, listening, der/die/das, typing
- Weekly look back: what sticks, what is shaky, what to do next
- Searchable word list, weekly progress, badges and settings
- Listening, word tiles, matching, der/die/das and typing exercises
- XP, daily goal and streak, no limit on questions

## Files

- `index.html`, `app.css`, `app.js`: screens and exercises
- `course.js`: the course (`U`; the German text is the id of saved progress) and Harley's lines
- `store.js`: progress and memory, `audio.js`: voices, `dialogues.js`: the scenes, `listen.js` and `listen-ui.js`: the player, `harley.js`: the stage behind the page with the 3D robot, `objects.js`: the chapter objects and their motion, `sw.js`: offline (raise `VERSION` when voice or model files change)
- `harley.glb`: Harley's 3D model, `chapters.glb`: the ten chapter objects (made by `tools/models.py`)
- `voice/`: German clips, one file per unit (voice: Katja, made with [ElevenLabs](https://elevenlabs.io)), and English clips `en-*` (Piper voice Kristin, public domain)
- `apple-touch-icon.png`, `harley-icon.png` (1024 px): app icon, `thumb.jpg`: cover picture

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not load the 3D model.

Outside Claude, progress is saved in the browser only and units without recorded clips use the device's own German voice. Dialogue lines also use the device voice. New German sentences and their source checks are in `NEW_GERMAN.md`; build and test notes are in `PROGRESS.md`.
