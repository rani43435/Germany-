# Harley Deutsch, version 3: work order

A German course (A1) for English speakers, used mostly on an iPhone from the Home Screen, often on a train. The owner has finished the first unit and wants to: practise finished lessons again, LISTEN to what he learned with the phone locked, be sure he really remembers it, and have a look that feels more expensive and more fun without being cringe.

UI language: English. Teacher: Harley (3D robot in `harley.glb`). German voice: Katja. English voice: Kristin.

## 1. Rules that must not break

- Plain HTML, CSS and JS. No framework, no build step, no new libraries. three.js stays pinned at 0.160.0 from jsdelivr through the import map.
- Split `index.html` into: `index.html` (markup), `app.css`, `course.js` (U, D/O/R/S/PIC, LINES), `store.js` (progress and memory), `audio.js` (clips, speech, tones), `listen.js` (track builder and player), `app.js` (screens and exercises), `harley.js` (the three.js module). Classic scripts in that order; only `harley.js` is a module. Relative paths only. No bundling, readable code.
- The page also runs inside a sandboxed iframe on claude.ai with a strict CSP: no alert/confirm/prompt, no downloads, no fetch to other hosts, no service worker there (register `sw.js` only when `location.hostname` ends with `github.io` or is `localhost`, inside try/catch). `localStorage` can throw: keep try/catch.
- Keep in `index.html` `<head>`: title, both meta descriptions (`claude:search`, viewport), the `artifact-thumbnail` link, apple-touch-icon, the apple-mobile-web-app tags.
- NEVER reword the German strings in `U`: they are the ids of saved progress. Keep the storage key `harley-deutsch` and every existing field of `P` (xp, streak, best, last, today, done, weak, days, perfect, rush, set). Old saves must load. Keep the `window.claude` db sync, `merge()` validation, tts fallback and `claude.hot` snapshot/resume.
- Escape anything put in innerHTML with `esc()`. Buttons at least 44px. Works at 360px wide with no sideways scroll, on iPhone (Safari, Home Screen app) and on desktop (keep the three-column layout from 1000px). Respect prefers-reduced-motion.
- One screen file must not throw at load: a script error blanks the app.

## 2. Audio files (already in `voice/`)

- `voice/unit-N.json`: 21 base64 mp3 strings, German, in course order (12 words, then 9 phrases).
- `voice/en-N.json`: the same 21 items in English.
- `voice/extra.json`: `{silence_half_second, chime}`.
- All are CBR 64 kbit/s, 44.1 kHz mono, raw frames with no headers. So clips can be joined by simply concatenating their bytes, and duration in seconds is exactly `bytes * 8 / 64000`.

All 10 units have voices now: load them on demand and cache them in memory.

## 3. Memory (spaced repetition): `P.mem`

- `P.mem[germanText] = {s: 0..5, d: 'YYYY-MM-DD'}`: strength and next due day. An item enters memory when its lesson is finished (s 1, due tomorrow). For old saves with `done` lessons and no `mem`, create entries with s 1 due today.
- Right answer on a due item (first time that day): s+1, next due in 1, 3, 7, 14, 30 days for s 1..5. Right on an item that is not due: no change. Wrong: s = max(0, s-2), due today, and it goes to `weak` as now.
- `merge()` must validate and combine `mem` from two devices (known ids only, s an integer 0..5, d a date; keep the one with the later d; on a tie the higher s).
- Labels: s 0-1 "New", 2-3 "Getting there", 4-5 "Solid".

## 4. Screens

Bottom tabs, five: Learn, Listen, Practice, Words, You.

### Learn
1. Harley hero, as now but calmer.
2. "Today": three slim rows, each with a ring that fills: "Learn something new" (one lesson), "Keep what you know" (due reviews: "12 due" or "All caught up"), "Listen for 5 minutes". Tapping a row starts it. Below: the main button, which does the most useful next thing (reviews first if 8 or more are due, else the next lesson).
3. Units as large chapter cards instead of the zigzag path: the unit's drawing big and partly cropped at the card's edge, title, subtitle, four lesson steps in one row (done / current / not yet), and "x of 21 solid". Tap a card: a sheet with the 4 lessons, plus for a unit with anything done: "Practise this unit" and "Listen to this unit".
4. Tapping a finished lesson never feels like a dead end: "Do it again", "Practise it harder" (no multiple choice: build, type, listen only), "Listen to it".

### Listen (the train mode, the most important new thing)
A real audio player, usable without looking.
- Choose what: "Everything I've learned", "Due today", "The ones I miss" (weak), or any unit with a finished lesson. If nothing is finished yet, offer unit 1 lesson 1 as a preview.
- Choose how: "Learn" = German, pause, English, German again. "Test me" = English, long pause so he can say it aloud, chime, German, German. "German only" = German twice.
- Pause length: Short / Normal / Long (multiplier 0.7 / 1 / 1.6). Shuffle on/off. Repeat on/off (default on).
- IMPORTANT for the locked phone: build ONE mp3 Blob for the whole playlist (up to 60 items; concatenate clip bytes, silence and chime) and play it in ONE `<audio>` element. Never depend on timers or on switching `src` between items, because iOS stops those when the screen is locked. Keep a timeline `[{start, end, item, parts}]` in seconds, computed from byte lengths, and derive the current item from `audio.currentTime` in `timeupdate`. Previous/next = seeking in the same file. Repeat = `audio.loop`.
- Media Session: title = the German, artist = the English (in "Test me" show the English as title and hide the German until it is spoken), album "Harley Deutsch", artwork `harley-icon.png`; handlers for play, pause, previoustrack, nexttrack, seekto; `setPositionState`.
- Player look: big current phrase (German large, English under it; in "Test me" the German is hidden behind a soft blur until spoken), which part is playing, progress line, large play button, previous, next, "Again" (replay this item), and a speed control 0.8 / 1 / 1.2 (`playbackRate`, preservesPitch). Harley is on screen and moves her mouth while a voice is speaking. A list of the coming items below; tap one to jump.
- A mini player above the tab bar keeps going while he uses other tabs. Starting a lesson pauses it.
- Listening counts: 1 XP per 5 different items heard to the end, at most 12 XP a day this way, and it fills the "Listen for 5 minutes" ring (store seconds in `P.heard = {day, sec}`). It does not raise memory strength, because hearing is not remembering.

### Practice
- Top card: "Review" (due items, up to 15, mixed exercise types, harder ones for stronger items).
- "Do I really know it?" check-up: 12 random learned items, no hints and no multiple choice (build from tiles, type, or hear and build), each asked once, no repeats of mistakes. At the end an honest result: score, the items he missed with a play button each, and "Practise the misses".
- Flashcards: one card at a time, front German with play button (or English first: a switch), tap to flip, then "Not yet" / "Got it" (also swipe left/right). Counts for memory as wrong/right.
- Then the existing: 60-second rush, Fix my mistakes, Listening, der/die/das, Typing.

### Words
As now, plus on every learned row a small 5-step strength mark and its label; filters All / Learned / Shaky (s under 3) / Mistakes; a "Play these" button that opens Listen with exactly the filtered list.

### You
As now, plus "Memory": one horizontal bar split into New / Getting there / Solid with counts, and "due tomorrow: n". Badges: keep, and add "Train ride" (30 minutes listened in total, `P.heardTotal`) and "Solid ground" (50 items at Solid).

## 5. Look: more expensive, still playful

Reference feeling: Apple Music, Linear, a premium headset's companion app. NOT Duolingo.
- Remove the toy look: no thick coloured bottom edges under buttons, no bouncing labels, no falling confetti, no heavy 2px outlines on everything. Buttons press by scaling to 0.97 with a soft light change.
- Dark violet stays: ink #0d0a16, violet #8a5cff, lavender #c9b8ff, near-white #f0ecf8; green and coral only for right and wrong. Add depth with quiet layered surfaces, 1px hairlines at low contrast and one soft light source behind Harley. Generous space, larger type contrast. Unbounded only for titles and big numbers, Figtree for the rest. Nothing under 13px, no all-caps labels, no emoji.
- Motion: 200-350 ms, ease-out, purposeful: cards slide, the progress line glides, strength marks fill. End of a lesson: Harley spins once, a ring of light expands, numbers count up.
- Exercises: calmer option rows, selected state is a violet fill, right/wrong a short clear change. The feedback panel slides up.
- Tone of `LINES`: dry, short, a little cheeky, never childish or hyper. Few exclamation marks. Rewrite them, about 8 per list. Good: "Correct. Annoyingly good." / "Close. The verb disagrees." / "That one goes back in the pile." Bad: "Yay!!", "You're a superstar!".

## 6. Offline (for the train): `sw.js`
Cache the app files, all `voice/*.json`, `harley.glb`, icons, and at runtime the fonts and three.js from the CDN. Page files: network first with a 3 s timeout, then cache, so updates arrive. Voice, model and CDN: cache first. A version constant clears old caches. In You > Settings show "Ready offline" once everything is cached.

## 7. Done means
- `node --check` passes on every JS file; `python3 -m http.server` serves it with no console errors.
- No leftover reference to removed elements or functions.
- Report in at most 12 lines: what changed per file, what you tested and how, open problems. Commit locally with clear messages. Do not push.
