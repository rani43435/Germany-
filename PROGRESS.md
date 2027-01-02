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

### What v6 does

- harley.js is one stage behind the page (#stage). It draws the fog, Harley and the objects; the page only keeps empty places (`[data-obj]`, `.perch`, `.slot`) and the stage reads where they are. Objects off screen are not drawn; the fog alone runs at about 12 frames a second.
- chapters.glb is made by tools/models.py from the shapes in tools/pictures.py, without rendering. Every moving part is its own node. objects.js holds the materials and one motion per object.
- Harley glides between places: top of Learn, each chapter, the opened chapter, lesson, end, and the title of every other screen. On phones she keeps to the right margin while she travels; on a wide page she folds into a small light while she crosses the text and opens again where she lands.
- Without WebGL the pic/*.webp pictures and the flat face stay. With reduced motion nothing flies or moves by itself.
- Line icons are gone from the nav, the rings, Practice, Words and the badges. Practice opens with the number of words due; a lesson ends with the chapter's object, its progress line and one sentence you can now say.
- If a phone cannot keep up, the stage lowers its own resolution (not below 1.25x).
- Unchanged: audio.js, listen.js, store.js, every German string, the storage key.

### Tested in v6 (Chromium, software graphics, no GPU)

- Every screen at 390x844, 360x640 and 1440x900; morning, day and evening; no WebGL; reduced motion.
- One full lesson to the end at all three sizes, progress there after a reload. An old save without memory data keeps XP, streak, words, goal and rush record.
- Service worker reaches "Ready offline"; with the network off the app reloads with Harley and the objects.
- Moving parts checked against each other through each motion (tools/models.py output): none cut into another that they do not already touch at rest.
- Also looked at: rush, check-up, result with misses, dialogue reading, role and result, player and mini player. Dialogues now scroll to your line (the code scrolled the wrong element before).
- Scrolling Learn: about 11 frames a second without a GPU. The app's own code takes 1 to 4 ms of each frame; about 27 draw calls.
- Not tested: a real iPhone or Safari, real frame rate on a GPU, listening with the phone locked (its code did not change), the look of lusion.co (the page opened but stayed on its loading screen: its files come from a host the build machine cannot reach).

- Taps are silent: nav, chapters, options, word tiles and poking Harley. A right answer is silent too. Only wrong and finished make a sound.
- Wrong options look like the right one: questions among questions, nouns with an article among nouns, verbs among verbs; a gap offers words of the same kind (KIND in app.js; add the words of new sentences there). The full stop and exclamation mark are not shown on options.

### Review before publishing (2 Jan 2027, evening)

- Long dialogue titles ran into Harley's hand: smaller title and place. All ten titles now leave at least 16 px at 390, 360 and 320.
- Checked again: one lesson to its end, saved progress, every screen for text running out of the page, and the version without WebGL.
