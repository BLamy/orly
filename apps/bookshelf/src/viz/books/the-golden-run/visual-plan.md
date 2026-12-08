# The Golden Run: visual plan

Planned and authored by Claude Fable 5.2 (`claude-fable-5-2`) at the user's request, for every role (plan, scenes,
blog, sources). Slug `the-golden-run`. Unlisted (`hidden: true` in `library.json`).

**Subject.** Training as search. The DeepSearch paper moves Monte Carlo tree search into the training loop of a
language model, which is cheap because a state is a text prefix. An agent acting inside real software has no such
prefix. A deterministic recording that can be forked at any step (the `full-stack-osx-demo` fork work) gives it one.
The book explains the paper, what the repo does today, and a proposed loop that joins them.

**Throughline noun:** the golden run (one recording of the task done right).

**Honesty rule.** Three kinds of statement, never blurred:
- *the paper says* (DeepSearch, arXiv 2509.25454): cite the paper.
- *the repo does* (`replayio/full-stack-osx-demo@9152c0247d50b83ded187cebe6b79b98aef6d8f8`, `apps/inspector/`): cite the
  plan, the tickets and `src/sim/`. On screen these carry the green `in the repo` tag.
- *the proposal* (the loop that joins them; nothing in the repo implements it, and nothing here has trained a model):
  worded as a proposal, drawn dashed in purple, tagged `proposal`.

## Sources

- Paper: Wu, Xuan, Qi, Lu, Tu, Li, Choi, "DeepSearch: Overcome the Bottleneck of Reinforcement Learning with
  Verifiable Rewards via Monte Carlo Tree Search", https://arxiv.org/abs/2509.25454 (v1 read in full, 29 Sep 2025).
- Repo: `apps/inspector/plans/deterministic-simulation-testing.md`, `apps/inspector/plans/closing-the-fork-gaps.md`,
  `apps/inspector/tasks/epic-3-simulation/E3-T75-seeds-from-a-fork.md`, `apps/inspector/src/sim/loop.js`,
  `invariants.js`, `kept.js`, `shrink.js`, `from-fork.js`, `hot.js`.
- Chapter 7 adds `apps/inspector/tasks/epic-3-simulation/E3-T76-seeds-with-a-page.md` and four papers: Koh, McAleer,
  Fried, Salakhutdinov, "Tree Search for Language Model Agents", https://arxiv.org/abs/2407.01476 (read in full);
  Schulman, Levine, Moritz, Jordan, Abbeel, "Trust Region Policy Optimization", https://arxiv.org/abs/1502.05477 (the
  vine method, read in full); Qi et al., "WebRL", https://arxiv.org/abs/2411.02337 (abstract); Ecoffet et al.,
  "Go-Explore", https://arxiv.org/abs/1901.10995 (abstract).

## Shared language (`kit.tsx`)

- GOLD = the golden run. FORK (blue) = anything that left the recording. PASS / FAIL = a check held / broke.
  IDEA (purple, dashed) = proposal.
- `LoopCard`: the ten-line loop. Shown whole at the end of chapter 2; chapters 3 to 6 close by lighting their lines
  (3: line 3. 4: line 4. 5: lines 5, 6, 7. 6: lines 8, 9, then all).
- `GoldenTape`: the recording as a gold bar with step ticks. It is the persistent object of chapters 3 to 6.
- `narrator(tl).line(text)`: captions run back to back; motion is anchored to the caption it belongs to.
- Stage 1280 x 720. Nothing load-bearing below y = 630, and below y = 598 while a three-line caption shows (the
  player's caption box covers the stage from there). Text never smaller than 13 px. One spotlight per beat;
  everything else at 0.15 or less. Clean last frame.

## Chapters (captions are the narration contract: do not reword them)

### 1. Search Is Cheap in Text
One machine: a grid of training problems on the left, a search tree growing from one hard problem on the right.
The grid filters down to the hard set; the tree's winning path drops into a buffer; the chapter ends on the path
drawn as a text prefix.

### 2. A Browser Is Not a Prefix
One machine: a row of forty steps (an agent's trajectory through a web app) with a "state" stack under the playhead.
The text prefix from chapter 1 forks freely above it; the app's state will not. To branch at step 25 the playhead
rewinds to 0 and replays 24 steps (cost meter fills); the second trip lands beside the first (drift: masked ids,
ports, hashes; a different order number). Three problems are named. Ends by revealing the loop card.

### 3. Fork at Any Step
One machine: the golden tape, two lanes (page, server) on one shared timeline. A playhead picks a moment; both
lanes are cut at the same instant; a blue fork peels off and keeps running. Receipts from forks match the recorded
ones at orders 0, 1, 2; the fork after order 3 makes a fourth order that never happened. Memory bars: fork vs parent.

### 4. From Seeds to a Search Tree
One machine: from one fork point on the golden tape, seeded walks fan out as thin lines made of named action chips;
99 of 100 end red ("lost receipt"). Then the fan regroups into a tree: shared prefixes merge, edges thicken with
visit counts, and the selection rule appears as KaTeX. The swap of `choose` is drawn dashed (proposal).

### 5. Score It Against the Recording
One machine: a blue branch laid under the golden tape, compared boundary by boundary as small world cards (stock,
orders, receipts). They match, match, then differ: the first difference is ringed, and the two actions at that
boundary lift out as a pair. Then the kept lost-receipt case shrinks: 6 requests to 3, 19 actions to 13 (the repo's
own `kept/lost-receipt.json` and its `.shrunk.json`).

### 6. Move the Frontier Back
One machine: the golden tape with a frontier marker near its end and a success meter above it. Each time the meter
crosses the threshold the marker steps earlier. The tape then drops into a tray of golden runs (the buffer). Two
policies appear over the tape (clicks, edits); a hot-loaded price changes a receipt. The honest list. Recap: prefix,
recording, fork, tree, score, frontier; the loop card fully lit.

### 7. A Gym for Browser Agents
Added on request as an applied coda: chapter 6 still closes the general loop, and this one aims it at reinforcement
learning for agents that use a browser. One machine: an agent box and a page mock (a small shop with eight things to
click) joined by an observation arrow and an action arrow, standing on the golden run's two lanes (page, server).
Beats: the loop; a live test site as one grey timeline that resets and replays 16 actions to back up one step, with
the Buy button ringed as hard to undo (Koh et al.); the timeline turns gold and a fork becomes the page (106 ms for a
fork, a click and a read; what a fork sends out goes to the simulator); three calls tagged `in the repo` (reset,
observe, step) and a fourth tagged `proposal` (fork); the page fans into eight copies, one click each, each gets a
return, and the siblings' mean is subtracted (the formula is this book's sketch; the vine method's reset condition is
quoted); two world cards compared as the reward; a success profile along the recording with forks placed at its two
cliffs; one moment under three conditions (reply arrives, late, never); a stack of recordings as tasks; four red gap
chips; the loop again with "a state you can return to exactly".
Everything schematic says so on screen: the returns, the success profile and the task names are invented, and nothing
has trained an agent. Sessions from real users would raise consent and privacy questions the book does not settle (said
in the blog).
It was narrated alone with `.orly-work/narrate-chapter.mjs`-style code (the `extractScene` + `synthesizeChapter` path of
`generator/video.mjs`), because `video.mjs` narrates every chapter and would have re-voiced chapters 1 to 6.

The exact captions, beat by beat, live in each `chapter-<n>.tsx` (they are the script `generator/video.mjs` narrates).
