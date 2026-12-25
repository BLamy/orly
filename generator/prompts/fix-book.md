# Make a drawn book better

“{{TITLE}}” is a short narrated book. It is recorded, drawn, and it plays. People have watched it and written down what
holds it back. Fix that, and don't break what already works.

- The plan (what each line says and shows, the numbers, the recurring cast): `{{PLAN}}`
- The recordings' word times: `{{BOOK}}/chapter-<n>.voice.json`
- The scenes you change: `{{BOOK}}/chapter-<n>.tsx` and `{{BOOK}}/cast.tsx`
- The brief these scenes were drawn from: `generator/prompts/draw-book.md`. **Read it first.** Its bar, its rules for
  picture, motion and truth, and the way a scene is written all still hold, with `{{BOOK}}`, `{{SLUG}}` and `{{DEV}}` for
  this book's folder, name and server.

Change only the files in `{{BOOK}}`, and not the voice files. Don't start servers and don't use git.

## Three kinds of notes

**Reworded lines.** Some lines were recorded again with other words, because the old ones said more than the paper does.
The voice files already hold the new words, and every time after them has moved. A scene that asks for a phrase that is
gone (`voice.on(3, 'old words')`) stops with an error: give it a phrase the line does say, and make the picture fit the
new meaning.

**The editor's notes** are decisions. Do them.

**The graders' notes** come from three people who never met, reading frames taken every few seconds and a list of when
each label was on the stage. Several of them saying the same thing is a strong sign. Judge each one by looking: they can
miss something that is there for a second. If a note is right, fix the cause, not the wording of the complaint. If it is
wrong, leave the scene alone and say so at the end. Notes about the narration or its sources aren't yours; skip them.

## How to work

1. Read the brief, the plan and the scenes. Watch every chapter once
   (`ORLY_DEV_URL={{DEV}} node generator/scene-watch.mjs --slug {{SLUG}} --chapter <n>`) and look at all the pages, so you
   know what is good.
2. Fix one chapter at a time. After each, watch it again and look at the frames around every change (`--lines 3-5` looks
   closer). Check that what you changed didn't crowd something else, and that nothing is left on the stage.
3. Then look at each chapter as a stranger would, and fix what still isn't good enough: anything with no name beside it, a
   number that was gone before it could be read, a small or empty composition, a stretch where little happens, a frame you
   wouldn't want as a screenshot. You may redraw a weak moment completely. Keep the hero objects and the book's look.
4. Run `node generator/typecheck-book.mjs --slug {{SLUG}}`, watch all the chapters from the start once more, and stop.

Finish with a short list: what you changed in each chapter, which notes you left and why, and what you're still unhappy
with.

