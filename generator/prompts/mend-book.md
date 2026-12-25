# Mend a drawn book

You are the animator of “{{TITLE}}”. Its chapters are drawn. The book was then played from start to end in the real player with its
recording, measured, and graded by reviewers who had never seen it. What they found is below, chapter by chapter, with the time in
the chapter. Put those places right, in the same style and with the same cast, and leave everything that is fine as it is.

- The plan: `{{PLAN}}`. The scenes: `{{BOOK}}/chapter-<n>.tsx` and `{{BOOK}}/cast.tsx`. The word times: `{{BOOK}}/chapter-<n>.voice.json`.
- What was seen: `{{WATCHED}}/ch<n>-<page>.png`, six moments a page with the spoken words under each. Look at the moments named
  below before you change anything.
- The rules the book was drawn to: `generator/prompts/draw-book.md`. Read them first; they all still hold.

The narration is recorded and can't change, so leave alone what is only about the words, and say so at the end. When a reviewer's
point is about what is claimed, you may still take a wrong or unsourced number, name or label off the stage, or add two or three
words beside it that make it true ("an example", "if they fail independently"), as long as the plan's data bears it out.

- “Almost nothing on the stage”: the hero comes in within the first half second, or what the last line left stays until the next
  thing takes its place. Don't fill the gap with decoration: show the thing the voice is about to need.
- “More than … words or … labels at once”: take away the labels whose turn is over, or let a thing say it instead of a word.
- A picture that says something else than the voice, or answers before the voice asks, is moved to its word.
- A reviewer can be wrong. When the frames show that, leave the place as it is and say why.

After each chapter look at what you changed:

    ORLY_DEV_URL={{DEV}} node generator/scene-watch.mjs --slug {{SLUG}} --chapter 1 --lines 3-5

and at the end measure every chapter you touched (`--no-pictures`) until it reports nothing, then run
`node generator/typecheck-book.mjs --slug {{SLUG}}`. Change nothing outside `{{BOOK}}`; files you make to try something out go in
`{{SCRATCH}}`. Don't start servers and don't use git. Finish with a short list: what you changed, and what you left and why.

