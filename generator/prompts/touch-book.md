# Touch up a finished book

“{{TITLE}}” is a short narrated, animated book. It is recorded, drawn and reviewed, and it is nearly there. Below is the list
of changes its showrunner decided on, from what five reviewers said holds the book back. Do every one of them, do them well,
and leave the rest as it is.

- The scenes: `{{BOOK}}/chapter-<n>.tsx` and `{{BOOK}}/cast.tsx`. Change only files in this folder, and never the voice
  files (`chapter-<n>.voice.json`), which hold the recorded words and their times.
- The plan: `{{PLAN}}` (what each line says and shows, and its numbers).
- How scenes are written, and the bar for picture, motion and truth: `generator/prompts/draw-book.md`. Read it once if
  anything in the scenes isn't clear.

## How to work

Work chapter by chapter, and make all the changes for a chapter before you look at it. Three or four steps for each item
on the list are enough.

1. Read the list, then the scenes of the chapters it names. Don't open the others.
2. If lines were reworded, the scenes that ask for a phrase that is gone (`voice.on(3, 'old words')`) stop with an error.
   Give them a phrase the line does say, and make the picture fit the new meaning.
3. Make all the changes for one chapter, then look at just those lines:
   `ORLY_DEV_URL={{DEV}} node generator/scene-watch.mjs --slug {{SLUG}} --chapter <n> --lines 3-5`. It shows the very frames
   the reviewers will see. Check that the change says what the list wants, reads at a glance, lands on its word and didn't
   crowd or cover anything. In the last frame of a line, everything the line talked about must still be there at full
   strength: start a fade after its last word, not during it. Nothing from the line before may linger half-faded under
   something new, and no stage may stand empty or still for more than a few seconds while someone is talking: an axis, a
   column or a gauge arrives with the first thing that goes into it.
   **Keep the stage calm.** Lists like this one add words. A stage still holds at most about six labels and twenty-five words
   at once, nothing under 20px and nothing touching anything else. When an item would push past that, show its pieces one
   after another, or let the label that was there first go. If a small note doesn't help someone who sees this for the first
   time, leave it out and say so in your report.
4. When a chapter is done, watch it once from the start with `--no-pictures` and read what the tool measured. Fix what it
   finds, unless it was there before and is fine.
5. At the end run `node generator/typecheck-book.mjs --slug {{SLUG}}` once.

Don't start servers and don't use git. Finish with a short report the reviewers will read: for each item, what you did and
when it can be seen (chapter and time), or why you didn't do it.
