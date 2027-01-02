# Harley Deutsch v4 (branch v4-muse) — progress

Base: main c294060. German strings in U and the storage key `harley-deutsch` are never changed; old saves must load.

## Comparison: main vs v3-muse (92640b5)

Main was better at: persisted Listen choices, seek slider, offline progress with retry, guessed-memory replacement, lesson-day ring, bare check-up typing, same-English word answers, hot-resume skipping an answered question, flashcards inside the lesson flow, setup/player separation with sticky Play. All kept.
v3-muse was better at: crash guards (Harley element/WebGL), heard credit across lock, loop wraps and reloads, review ring from items reviewed today, full tappable Listen queue, named strength marks in Words, flashcard preview before any lesson, dictation (type what you hear). Those were ported in part 0; the rest of v3-muse was not brought over.

## Parts

- Part 0: port the better bits listed above. Tested: see below.
- Part A: dialogues — 5 scenes (station, bakery, doctor, university office, flat), 48 lines, hear line by line or tap a line, English on/off, take either role and build your lines from tiles, score and best % saved in P.dlg, XP first completion 10–20 then 5. New German listed in NEW_GERMAN.md with source checks. Dialogue voice is the device voice (no recorded clips for new sentences).
- Part B: sentence builder (8 rounds: template sentences from learned nouns with correct articles + learned phrases) and fill-the-gap (article/verb/noun gaps in those sentences + learned-phrase gaps). Preview from lesson 1 when nothing is learned, with no memory/weak writes. Patterns listed in NEW_GERMAN.md.
- Part C: weekly look back on You — 7-day XP/active days/dialogues, what sticks (solid count + strongest five), what is shaky (count, due now/next 7 days, weakest five, tap to hear), next-step buttons (review due, practise shaky, listen to shaky). A weekly snapshot (P.snap) is stored so later weeks can show solid/shaky change; the first week has no delta to show, and current strength lists are labelled right now.
- Part D: look — soft top light, breathing hero glow, speech-bubble tail, nav pill, today chevrons, animated rings, chapter picture hover, dialogue line stagger, card flip-in, tile pop, selected dot, week-bar gradients, mini-player progress hairline, button sheen, end-number count-up. All motion off under prefers-reduced-motion.

## Tested / not tested

- Part 0/A: `node --check` on every JS file passed; dialogue data loaded in Node (5 dialogues, 48 lines, 6 already course strings, 42 new); P.dlg merge validation checked in Node.
- Old saves checked in Node: v2 save, main-v3 save (mem/heard/listen settings) and v3-muse save (mem/review) all load with XP and memory preserved; fresh save loads empty. U byte-identical to main; storage key unchanged; no TODO/console.log in app files.
- Part B generators checked in Node with a 63-item save: tiles always contain the answer, gap options always contain the answer once, no `den Nachbar` generated.
- Browser test at 390/360/desktop: NOT RUN yet. The headless-Chrome download approval timed out on 2027-01-01 and must not be retried without Rane's go-ahead; the system Chromium refuses to start without a Hatch WebGL policy. Harness is ready at /tmp/v4-test.js (old-save seed, screenshots, console-error capture).
- Locked-phone Listen playback and real 3D rendering: not tested here.

## v5 look (2 Jan 2027)

- The app now speaks the Harley website's visual language: light large Unbounded, hairlines instead of boxes, paper-white main button, one violet light with grain, floating glass bar. Home greets in German by the time of day.
- Chapter pictures are 3D renders (pic/*.webp, 600 px), made by tools/pictures.py with Blender as a Python module.
- harley.js gives the visor one clean colour and smooth normals; the texture had scratches there.
- Tested in Chromium at 390x844, 360x640 and 1440x900: every screen, morning/day/evening greeting, one full lesson to the end screen with progress saved. Not tested on a real iPhone.

## v6 alive: what the app still lacked next to the Harley website

Both were opened side by side at 390x844 and 1440x900 (the website from its repository, served locally).

1. The website has one stage: fog, light and Harley share a canvas behind the text. The app had a small canvas in a box and a CSS gradient that never moves.
2. Harley travels on the website and comments on each chapter. In the app she scrolled away with the top and the rest of Learn was silent.
3. The chapter objects were pictures: same angle always, no light that changes, no life.
4. The website gives each chapter a screen and a big light title. The app's chapters 2 to 10 were small rows with a bold title, like a list.
5. Line icons everywhere (nav, rings, Practice, badges, speaker on every word) made the other screens look like a template.
6. Practice had a gradient card, Words and You were plain lists; Harley was not on any of them.
7. Screens cut from one to the next, and a lesson ended on three numbers.
8. On desktop the app was three narrow columns and did not use its width.
