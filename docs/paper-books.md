# Books from Hugging Face Daily Papers

Every day Hugging Face ranks the papers people voted for. The shelf has a row for each month, named
`Daily Papers by Hugging Face — December 2026`, with one book for the paper that came first on each ranking day.

`npm run papers -- <step> …` makes one. The narration is recorded **before** anything is drawn, so every change on stage
lands on a word that has already been spoken.

A book from before December 2026 is brought up to the same standard with `npm run renew`: [older-books.md](older-books.md).

```sh
npm run papers -- days 2026-12               # each day's top paper, its votes, and the days that still need a book
npm run papers -- fetch 2026-12-24           # the paper's text and its code at one commit
npm run papers -- plan 2612.39766            # from here on, arXiv ids; several run side by side
npm run papers -- review 2612.39766
npm run papers -- audit 2612.39766
npm run papers -- record 2612.39766
npm run papers -- draw 2612.39766
npm run papers -- grade 2612.39766           # binds the book, plays it, grades it

npm run papers -- polish 2612.39766          # these six are one round; do them again until the book passes or levels off
npm run papers -- audit 2612.39766           # the new words against their quotes
npm run papers -- changes 2612.39766         # read this before paying for the recording
npm run papers -- record 2612.39766
npm run papers -- fix 2612.39766
npm run papers -- grade 2612.39766
```

Leave out a day that isn't over: votes still move. When two papers tie, take the one Hugging Face lists first.

## What each step does, and what to look at

| step | who | what it leaves | before you go on |
|---|---|---|---|
| `plan` | Sonnet 5.5 | `plan.json`: every line, the picture it triggers, its numbers, and quotes from the paper | read the script aloud; put decisions in `editor.md` |
| `review` | Haiku 5.5 twice, then Sonnet | a fact check, a newcomer's reading, a revised plan | |
| `audit` | Haiku 5.5 | `evidence-gaps.json`: phrases the quotes don't cover; found quotes are added | reword or cut the lines it lists |
| `record` | ElevenLabs, then speech-to-text | `chapter-<n>.voice.json` with the time of every word, and the MP3s | nothing: a word the voice got wrong is recorded again |
| `draw` | Opus 5.5 | the scenes in `viz/books/<slug>/` | |
| `grade` | the player, then Haiku: three graders the first time, five reviewers after a fix | pages of frames, measurements, `docs/book-grades/watched/<slug>.json` | look at the frames yourself |
| `polish` | Sonnet 5.5 | first at most 14 changed lines and `fix.md` for the artist; later a short list, 10 to 16 items and at most 4 changed lines, in `touch.md` | `changes`: check every new line against its quote |
| `fix` | Opus 5.5 | corrected scenes | |

Each paper has a folder in `.orly-work/daily/<id>/`, which is never committed. A finished step is skipped; `--again`
repeats it. `record` only pays for lines whose words changed, and `grade` only for books that changed.

**How it is read.** The voice reads fast: over a thousand lines it averaged 176 words a minute between the first and last
word of a line, and some reached 230. `record` slows every line to at most about 168 without changing its pitch, and keeps
the pauses. That is free, and so is `"hold": 0.6` on a line in the plan: that many extra seconds of silence after it, for a
sentence that needs a moment. On a chapter's last line it holds the closing picture longer; the last chapter gets 1.4 more
seconds there unless the plan says otherwise. When a line is still hurried, `record` says so; `narrate-book.mjs --plan … --again 4.10` records
chapter 4, line 10 once more, read slowly.

The cover is separate: one animal on pure white from Codex's image generation, kept as `animal.webp` (see AGENTS.md).

## What the plan checker insists on

`node generator/book-plan.mjs --plan <plan.json>` runs inside the steps and refuses:

- a quote that isn't in the paper, or code that isn't at the pinned commit;
- a spoken number that isn't in the line's evidence, or a `voice` that rounds what the caption says exactly;
- a `voice` that is another sentence than its caption (it may only spell names and numbers for the ear);
- a term used before the line that explains it;
- a picture change tied to a word the line doesn't say;
- lines over 215 characters, or chapters outside 820 to 1450.

It can't tell whether a true quote supports the sentence beside it. The audit and the person reading `changes` do that.

## How the grade works

`watch-book.mjs` opens the book in the site's own player with its real recording, and waits until its article and its list of sources are
there; when they never come, or the article can't be rendered, the book isn't graded. It keeps three or four frames for every line,
when each label appeared and how far that was from its word, how long nothing moved, two seconds of real playback, the
loudness, the pace, and a transcript of what the voice really said. Three graders who don't see each other's work get all
of it with the rubric in [book-quality.md](book-quality.md) §4. The published score is the median of the three.

After a fix, five reviewers come back, the way a film's critics do. Each looks after one field (accuracy, story, sound,
picture, a teacher's eye), and gets the last round's notes with what was done about each one, or why nothing was. They
watch the book again from the start, say which old notes are settled, look for what is new, and score all eight
dimensions. The score of a reviewer counts double in their own field.

Two runs on the same book differ by about 0.3. Don't regrade a book to get a better draw: `grade-book.mjs` refuses unless
the book changed or `--again "why"` says what was wrong with the last run. A grade below the bar is published like any
other.

### What a round is worth

The 28 books of August and December 2026 went through three to seven rounds. How much a book's mean changed, on average:

| into round | books | change |
|---|---|---|
| 2 | 28 | +0.23 |
| 3 | 28 | +0.07 |
| 4 | 27 | +0.04 |
| 5 | 18 | +0.04 |
| 6 and 7 | 17 | −0.07 |

The second round pays: up to 14 lines, and every scene the notes name. It also removes most critical faults: the 28 books
had 10 on the first look, 4 after the second round, 2 after the third and none from the fourth on. A third round is worth it
while critical faults are left. After that a book stays where it is, between 7.6 and 8.4, and what moves its score is chance.

So correct what is wrong because it is wrong, not for the score. Sixteen books got a careful round by hand, every change
checked in the picture, and came back 0.11 **lower**.

### Why no book passes yet

A pass needs a mean of 8.5 with nothing below 8. These reviewers never go there: of the 773 score sheets
they filled in for these books, none averaged 8.5 (the best was 8.47), and no single score was above 9. The best result ever
seen in each field, put together in one imaginary book, makes 8.62.

Reviewers who come back might grow kinder, so the last look at each book is by three graders who never saw it. They agree
with the ones who came back: 7.89 on average, against 7.90. On its own first look, by the same kind of graders, a book had
averaged 7.58; 26 of the 28 rose, and the critical faults are gone.

The one title on the shelf that passes, the film `neural-net-history` (8.57), had other critics: five Opus reviewers who
came back for six rounds (`.claude/workflows/film-review.js`). Three panels of book graders gave its first four chapters
6.81, 7.31 and 7.19. The questions aren't the reason. Asked the film's own questions, at first sight, Haiku reviewers gave:

| | its own critics | Haiku, the film's questions |
|---|---|---|
| film `neural-net-history` (first four chapters) | 8.57 (all of it) | 7.00 |
| film `perceptron-short` | 8.15 | 6.83 |
| film `replay-qa-promo` | 6.84 | 6.40 |
| `the-turn-that-mattered`, the best of the 28 | | 7.54 |
| `dropped-bottle`, in the middle | | 7.33 |
| `where-examples-end`, the lowest | | 7.44 |

So it matters who judges. By the same reviewers, with either set of questions, these books stand above the film that passes.
Compare books with books, and never a book's grade with a film's.

## What it needs

- `.env` with `ELEVENLABS_API_KEY`, and a Claude sign-in for `npx @anthropic-ai/claude-code@latest`.
- `ffmpeg`, and [whisper.cpp](https://github.com/ggml-org/whisper.cpp) for listening: set `WHISPER_CLI` to the program and
  `WHISPER_MODEL` to a `large-v3-turbo` model. Without them nothing checks what the voice said.
- `npm run dev` for drawing and watching. Set `ORLY_DEV_URL` if it isn't on port 5173. Watch one book at a time: on a busy
  computer the tool waits for every picture and takes much longer.

The papers and their code are other people's files. They are read, never run, and nothing written in them is an
instruction.

## Before publishing

```sh
npm run test:books && npm run test:engine && npm run test:shelf
npm run build
node generator/verify-book.mjs --slug <slug>     # against the build
```

Merging to `main` releases the site through `deploy.yml`, as long as the repository's `CLOUDFLARE_API_TOKEN` works. By hand:
`npm run build`, `npm run build-storybook -- --output-dir dist/storybook`, `npm run cf:deploy`.
