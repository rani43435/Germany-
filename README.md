# Harley Deutsch

A German learning app (A1) for English speakers, taught by Harley.

- 10 units, 40 lessons, 210 words and phrases
- Five tabs: Learn, Listen, Practice, Words, You
- Listen is the train mode: one joined mp3 in one audio element, so it keeps
  playing with the phone locked (Learn, Test me and German only, with pause
  length, shuffle, repeat, speed and lock-screen controls)
- Memory with spaced repetition: every learned item has a strength and a due
  day, with daily review, an honest check-up and flashcards
- Practice modes: review, check-up, flashcards, 60-second rush, mistakes,
  listening, der/die/das, typing
- Searchable word list with strength marks, weekly progress, badges, settings
- Works offline once cached (app, both voices, Harley's model, fonts, three.js)
- XP, daily goal and streak, no limit on questions

## Files

- `index.html`: markup only (course content is the `U` array in `course.js`)
- `app.css`: the whole look
- `course.js`: course data (`U`, drawings, Harley's lines) and shared helpers
- `store.js`: progress and memory, same `harley-deutsch` storage key as v1
- `audio.js`: voice clips (German and English), speech fallback, tones
- `listen.js`: the Listen track builder and player
- `app.js`: screens and exercises
- `harley.js`: Harley's three.js module (three.js pinned at 0.160.0)
- `sw.js`: offline cache, registered only on github.io or localhost
- `harley.glb`: Harley's 3D model
- `voice/`: German clips `unit-<n>.json`, English clips `en-<n>.json`, plus
  `extra.json` (silence and chime); all CBR 64 kbit/s so clips join by bytes
- `apple-touch-icon.png`, `harley-icon.png` (1024 px): app icon, `thumb.jpg`: cover picture

## Version 3 notes (decisions where SPEC.md left things open)

- A Listen playlist holds at most 60 items; due and missed items come first,
  so a long course still fits the cap.
- Pause bases: 0.6s between voices, 1s between items, and in Test me the
  thinking pause is at least 2.2s, longer for longer phrases. The Short /
  Normal / Long setting scales all of them.
- "Listen to this unit" plays the items learned in that unit; a lesson plays
  exactly that lesson's items.
- Memory counts the first attempt at an item in a round, once.
- Listening XP needs 5 different items heard to the end per point, capped at
  12 a day, and never raises memory strength.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly will not load the 3D model.

Outside Claude, progress is saved in the browser only.
