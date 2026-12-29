# Bringing an older book up to date

The books made before December 2026 share three faults, in every one that was played and graded: nobody wrote down where
their statements come from, their pictures are small and sparse (labels of 10 to 16 pixels, a few boxes on an empty stage,
still for a quarter to two thirds of the time), and they are read fast and quietly. `renew-book.mjs` repairs all three and
keeps the recording, which is the expensive part.

```sh
npm run renew -- run <slug> … --to audit     # hear, research, direct, audit: several books side by side
npm run renew -- changes <slug> …            # read this before paying for the recording
npm run renew -- run <slug> … --from record  # record, draw, watch, grade
npm run renew -- polish <slug> …             # a graded book that doesn't pass: a second round
npm run renew -- restore <slug>              # the old book again, if the new one isn't better
```

A finished step is skipped; `--again` repeats it. Playing and grading are finished when they are of the book as it is now. A
drawing that was cut off, by a restart or a plan limit, goes on from the chapters it has. `--until 0.85` stops starting new work
when that share of the week's Claude plan is used, and the same command goes on later.

| step | who | what it does |
|---|---|---|
| `hear` | whisper, on this machine | sets the old book aside and times every word of its recording |
| `research` | Haiku 5.5 | finds the source of every line, quoted word for word, the lines that are wrong or overstated, and what an expert would ask that the book never answers |
| `direct` | Sonnet 5.5 | says what each line shows, rewords the few lines that need it, gives one line to the expert's first question, writes an article if there is none |
| `audit` | Haiku 5.5 | holds the reworded lines against their quotes, and their pictures against them; looks at an old line that calls something real while its picture is made up, or says what its picture's plan warns against ("not as 'ten times'"); then reads the whole book once for a picture that disagrees with its words, a thing that is counted two ways, a conclusion that doesn't follow, or a word nobody explains; is asked about every number that has no quote |
| `changes` | you | was, now, and the quotes |
| `record` | ElevenLabs | buys the reworded lines only and sets them into the recording; slows hurried lines, adds rests, evens the loudness; reads again a kept line the old voice got wrong; encodes again when a player would trip over a place in the MP3 (`dead-spots.mjs`) |
| `draw` | Opus 5.5 | draws every scene again, each change on its spoken word |
| `watch` | the player | puts the book back on the shelf with its sources and article, plays it, and keeps what it shows |
| `grade` | three Haiku graders | grades it as any other ([paper-books.md](paper-books.md#how-the-grade-works)) |
| `reword` | Sonnet 5.5 | after a grade: says better the lines the graders stumbled on, at most eight, with their evidence |
| `mend` | Opus 5.5 | after a grade: puts right on the stage what was measured or seen wrong, and moves the pictures of reworded lines to their new words |
| `quotes` | Haiku 5.5 | finds the quotes that numbers lack, and changes nothing that is said or drawn (about $0.02). `audit` starts with it as long as the book isn't drawn; a finished book gets it by itself, then `watch` and `grade` |

**What may be said differently.** Everything the research shows to be wrong, and at most six lines or 900 characters
otherwise (about 450 voice credits). An overstated line that a good teacher may say can stay (`keep`); its source is published with
the exact words, so a reader sees both. A book is not rewritten because it could be phrased better. A correction that a check asks
for (the audit, a grader, or a person reading the changes) is marked `found` in the plan and doesn't count.

**One line for the expert.** Depth was the lowest mark of the first 37 renewed books (6.8), and the graders gave nearly always
the same reason: nothing says what the idea costs, when it breaks or what was given up for it. So the researcher writes down two
to four questions that somebody who builds such things would ask at once (`asks` in `facts.json`), each with an answer that a
source gives in so many words. The director gives the first one a line, in place of the one that says least.

**A source has to open over https.** `source-text.mjs` asks for a plain `http` address over `https` and refuses it when that
doesn't answer; `book-sources.mjs` would refuse it later, when the scenes are already drawn.

**Nothing is recorded before it is checked.** `record` refuses a book whose new lines haven't been audited, and `draw` refuses
one whose plan says a line differently from its recording. The checker is not always right either: it has brought back a claim
the research had corrected, and misread a table. Read every correction with `changes` before paying for it.

**A second round.** `polish` takes a book whose last grade doesn't pass: `reword`, `audit`, `record`, `mend`, `watch` and
`grade` again. A scene waits for the words it was drawn on (`voice.on(3, 'splits')`), so a reworded line can leave it waiting for
a word that is gone; `node generator/stale-words.mjs <slug>` lists those, and `mend` is told which lines were reworded.
`drawn.json` in the book's folder keeps the words each scene was drawn to. A second round costs $4 to $6 and moved no grade
beyond the graders' own spread on the first five books (-0.07 to 0), so it is spent only on books whose grade names a
critical fault: a number on the stage that contradicts the voice, a label from the wrong table. There it pays: five such
books lost all their critical faults, and their grades moved by 0.17 on average (-0.19 to +0.31).

**A conclusion that doesn't follow.** Three books in a row came back with a critical fault that no quote could have shown: a
screw that starts half an inch lower "had to get longer" (it reaches deeper, so it doesn't), equal diagonals that make a
rectangle "square", and one user's month set against the five billion rows of all users. The research and the audit now work
out every sum, share, comparison and "so", in the voice and on the stage. When such a line is found after the grade, write it
yourself: put the new words, their quote and their picture in `direction.json`, then `check`, `audit <slug> --again`,
`changes` (read what the audit did to them), `record`, `mend`, and `run <slug> --from watch`.

**A number without its quote.** The commonest larger complaint about the first 42 renewed books was a number nobody can check:
the voice or the stage gives it, and no quote in the book has it. `bare-numbers.mjs` finds them, in digits and in words, and
leaves out what a line calls an example and what it shows the sum of ("14 GB ÷ 2 TB/s = 7 ms"). A sum counts only when the viewer
sees it: a first version let any two numbers of a quote make a third, and with a table row in the quote that is nearly every
number. 265 lines of the 42 books give such a number. It also looks through the fetched sources for the passages that have them,
and 98 of those lines had one that nobody had copied. The researcher and the director see both in their checker (`LOOK`),
`quotes` copies the right ones, and the audit is asked about every one that is left: "an example" or the sum on the stage, or a
correction. It lists the ones it got no answer about. All this makes a book easier to check, not easier to pass: the first
finished book that got quotes (kt-tuning-home, for six of the seven lines the first version found) lost the complaints about
them, the graders found others, and its grade stayed where it was (7.31, then 7.25).

**When a word is said.** ElevenLabs gives the time of every letter when it makes a recording, but the older books kept only
the start of each line. Whisper's attention finds the words again. Against four recordings whose times are known, half the
words land within 0.08 seconds and nine in ten within 0.16.

**Hurried lines.** A line read faster than 168 words a minute is slowed to that, but never stretched by more than 22%. If it
still runs above 188, `record` has it read again: at most four such lines a book.

**Slips of the voice.** Whisper hears every chapter twice, in clips cut at the pauses, and a word that seems only missing or only
added a third time, by itself. Signs, units and words that sound alike are compared as they are said: "W + R > N", "2 TB/s",
"2x4s" (two-by-fours), "$1,200" (twelve hundred dollars), "2607.13285" (twenty-six oh seven, point one three two eight five)
and "cores" for "cause" are not slips. The first checker took them for slips, lowered the sound grade of books that had none,
and refused recordings that were right. What was heard is kept with each take, and today's checker reads it again: a slip it
can explain away is no longer one.

**A silent book.** `hear` measures the loudness. If a book's recording has no sound at all, every line is bought, so every
line may also be said better.

**An article it already has** keeps its text. The stills of the old scenes come out, and each chapter gets the live window
that the newer books have.

**Where things are.** Each book has a folder in `.orly-work/renew/`, which is never committed. It has the old scenes, manifest
and article (`old/`), the sources as text, the researcher's findings and the director's plan. The old recordings are in
`.orly-work/voice/<slug>/`. Scenes that several books shared (`viz/explainers/`) stay where they are: the book gets its own.

**What it needs** is what [paper-books.md](paper-books.md#what-it-needs) lists. Sources are public pages, papers (web page or
PDF) and repositories. A book about a private project keeps the lines nobody can check, and says so by leaving them without a
source. When the public code is another version than the one a book describes, the book isn't corrected against it.

**Shipping.** `record` puts the new sound into `public/generated/<slug>/audio/` before the scenes are drawn on it, so the
checkout where books are renewed is never released as it is. Finished books are copied into a clean checkout of main:

```sh
git worktree add ../older-release -b older-books-1 origin/main
node generator/stage-release.mjs ../older-release <slug> …   # only books drawn, graded, and unchanged since
node generator/grade-book.mjs --publish --date <today> --note "…"   # then generator/book-grades.mjs, in that checkout
```

A book goes out only if it is exactly what its graders saw (the same fingerprint), every chapter is drawn, and no scene
waits for a word its recording no longer says. Its grade goes out with it, passing or not.

**Disk space.** A book takes about 60 MB in `.orly-work/`: its voice, its frames and the text of its sources. Fetched
repositories keep only their text files: a clone without blobs over 400 KB, and only the files that came with it.

## What the first books gained

Each grade is the median of three graders who had never seen the book. "Old" is the book as it was, played and graded the same
way; "renewed" is its first grade after drawing (after it, in brackets, once the corrections of its audit were recorded).

| book | old | renewed | second round | cost |
|---|---|---|---|---|
| key-value-store | 6.88 | 7.69 (7.81) | 7.81 | $10.97, then $5.37 |
| social-feed | 6.63 | 7.63 | 7.63 | $9.74 drawing, then $3.77 |
| explained-inference | 6.75 | 7.56 (7.94) | 7.88 | $18.08, then $6.47 |
| deepseek-v41-kv-cache | 6.88 | 8.00 | 7.94 | $11.21, then $5.13 |
| kt-first-token | (6.63 in October, read) | 7.63 | 7.56 | $8.20 drawing, then $4.47 |

The second round fixed most of what the graders had named (explained-inference went from six major faults to four) but moved
no grade by more than the graders' own spread, -0.07 to 0. It is kept for books with a critical fault. None passes yet. The pictures gained most (measured faults 196 to 293 a book down to 0 to 11, still frames from a quarter or
more of the time to none), then accuracy, now that most lines have a source. What holds them back is what the graders could
not check on the stage: example numbers not marked as examples, terms used before they are explained, a label off the edge.

### All of them so far

By December 29, 2026, 146 older books had been renewed and graded. 145 of them had a grade from October, read from their
transcripts: 6.89 on average then, 7.56 played now. None passes. Lowest first: depth 7.09, accuracy 7.12, clarity 7.37, visual 7.42, curiosity 7.75, story 7.76, sound 7.82, sync 8.17.
Every one of them is in [the grades' README](book-grades/README.md).

Asking the researcher what an expert would want to know and the book never says (`asks` in the find-sources prompt) was tried on
one book, sds-mint. Its depth came out at 6.5; three sister books made without it got 6, 6.5 and 7. So it is no shortcut to depth.
It stays because every answer it adds has a source.
