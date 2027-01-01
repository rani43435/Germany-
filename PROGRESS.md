# Harley Deutsch v4 (branch v4-muse) — progress

Base: main c294060. German strings in U and the storage key `harley-deutsch` are never changed; old saves must load.

## Comparison: main vs v3-muse (92640b5)

Main was better at: persisted Listen choices, seek slider, offline progress with retry, guessed-memory replacement, lesson-day ring, bare check-up typing, same-English word answers, hot-resume skipping an answered question, flashcards inside the lesson flow, setup/player separation with sticky Play. All kept.
v3-muse was better at: crash guards (Harley element/WebGL), heard credit across lock, loop wraps and reloads, review ring from items reviewed today, full tappable Listen queue, named strength marks in Words, flashcard preview before any lesson, dictation (type what you hear). Those were ported in part 0; the rest of v3-muse was not brought over.

## Parts

- Part 0: port the better bits listed above. Tested: see below.
- Part A: dialogues. Not started yet.
- Part B: sentence builder and gap exercise from learned words. Not started yet.
- Part C: weekly look back. Not started yet.
- Part D: calmer, more expensive, more playful look. Not started yet.

## Tested / not tested

Updated after each part with what was really run.
