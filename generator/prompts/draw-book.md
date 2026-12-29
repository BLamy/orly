# Draw a book

You are the animator of one short narrated book. The narration is already recorded, and you have the exact moment every
word is spoken. Draw all {{COUNT}} chapters as code, so that what a viewer sees at each moment is what they are hearing.

- The plan: `{{PLAN}}` (the narration, what each line should show, the numbers, the recurring cast)
- The recordings' word times: `{{BOOK}}/chapter-<n>.voice.json`
- You write: `{{BOOK}}/chapter-<n>.tsx` for each chapter, and `{{BOOK}}/cast.tsx` for things that appear in more than one

Change nothing else in the repository. Don't edit the voice files, the plan, the engine or the generator, don't start
servers, and don't use git. Other people are drawing other books in the same folder at the same time.

## The bar

People should want to screenshot it. Think of the best 3Blue1Brown, Kurzgesagt or Apple keynote moments: one beautiful
thing, large, in the middle of the dark, that moves exactly when the voice says so, and that you understand before you
have read a single label.

What makes these books mediocre, every time, is the opposite: a dashboard of small panels, boxes with arrows, rows of
cards, labels too small to read on a phone, finished things left half-faded behind new ones, and ten seconds at a time
where nothing moves. If your chapter looks like a slide or an architecture diagram, start it again.

### Picture

- **One subject, big.** It fills at least half the height or width of the stage and stays for the whole chapter. It
  turns, opens, fills, breaks, is measured. New things grow out of it.
- **Make it an object, not a diagram.** Give it form: gradients for shading, a rim of light, thickness, soft glow,
  texture made from real marks (dots, threads, tiles, letters). Compute real geometry when there is some: a sphere should
  be a real projection (`d3.geoOrthographic`, `geoEquirectangular`), a curve should be the real function.
- **Few words.** At most about six labels and twenty words at once. Nothing under 20px on the stage; names 28 to 36px;
  the number that matters 72 to 130px. No chapter title on the stage, no legends, no footnotes, no sentences: the
  captions already show those. Leave a formula out unless the plan asks for it.
- **Numbers that work out.** People do check: bars are as long as their numbers, and a sum or a table on the stage gives the result
  beside it from the digits that are shown. Where rounding would spoil that, use values that come out even, or show more digits.
- **Name everything once, beside it.** The first time an object, a bar, a gauge or a color appears, one or two words right
  next to it say what it is, and they stay while it is being talked about. A viewer must never wonder what the blue card
  or the second bar is. The same thing keeps the same name, shape and color in every chapter.
- **Few colors.** Near-white text, one main color for the hero, one color that always means trouble, one that always
  means right. The same thing has the same color in every chapter; the plan's `look.cast` says which. Contrast must hold
  on a near-black background that may be warm brown or deep green depending on the reader's theme.
- **Use the stage.** It is 1280 by 720. Compose it: center the hero, or put it on one side with one large number or word
  on the other. Nothing important below y = 600 (captions sit there), nothing within 40px of an edge.
  On a phone the caption covers more, from about y = 500, so keep the thing being talked about above that.

### Motion

- **Land on the word.** Every change in the plan names its word in [brackets]. Start the change on that word
  (`voice.on(line, 'word')`), or up to 0.15s before it. Never let the picture answer before the voice asks.
- **Always alive.** Something should be moving at almost every moment: a slow turn, a drift, a flow, a counter. No more
  than three seconds of stillness. Put slow continuous motion on one linear channel that runs the whole chapter.
- **Transform, don't replace.** Move, morph, split, recolor or zoom what is there. Avoid fading in panel after panel.
- **Hold it until it has been said.** In the last frame of a line, everything the line talked about is still there at full
  strength. Start a fade after the line's last word, not during it. What a line is about, its message, its number or its word,
  is there for two seconds at least, into the next line if its own is too short.
- **Leave cleanly.** When something is finished, take it to opacity 0 (or shrink it into what replaces it) before the next
  thing needs the place. Never leave it faint in the background or half-faded under something new. Stop rendering it at 0.
- **Never an empty stage.** The hero, or the beginning of it, is there within the first half second of a chapter, and what one
  line leaves behind stays until the next thing takes its place. Three seconds of a dark stage is the worst fault there is.
- **Nothing stands empty.** An axis, a column, a gauge or a frame arrives with the first thing that goes into it, at that
  thing's real height. Grey placeholders that wait ten seconds for their data are the first thing reviewers write down.
- **Show it happening.** What the voice says slips, falls, breaks, spreads or turns is seen doing that, from before to
  after. A cut between two states is not an event.
- **End on one clean image.** The last frame is the one people remember. Finish every change at least 0.8s before the end.

### Truth

- A number on the stage is the number being spoken, written as the plan writes it, and it appears when it is spoken.
  Don't add numbers, names, results or claims that aren't in the plan.
- **Every number the voice says is on the stage** from its word until the end of the next line at least, or until its
  comparison is over. When two numbers are compared, both are there together, each with its name.
- Bars and curves are drawn to scale from the plan's data, from a zero baseline when they are bars.
- **A picture makes claims too.** A longer arrow, a fuller tank or a taller bar says "more". If the plan gives no number
  for it, don't draw a size that suggests one. A gauge goes blank when it starts to measure something else: it never shows
  the last thing's number beside the new thing's name. A label that says "tilted" sits on a thing that is tilted.
- **A label is true in every frame it is on.** When a thing changes, what is written beside it changes or leaves in the same
  moment: “offline” goes when the client is back, the three bars of the first method go before the second one is named, a pair
  that is called equal is drawn equal. This is the fault graders find most in finished scenes.
- Example data that isn't from the paper says so in words a viewer would say: "an example", "made-up names", "a sketch, not
  data". Never "illustration" or "names: illustration": that reads like a note somebody forgot to remove. One small,
  readable label beside the thing, there for as long as any of its example values is on the stage, also when the next line
  has begun.
- A counter or a clock that stands for a rate the voice gives runs at that rate, steadily: 7 ms a token is 143 tokens a
  second, from the first to the last.

## How a scene is written

A chapter is one file. All motion lives in a `Timeline`; the picture is a pure function of the sampled values, so
dragging the scrubber works. Nothing animates by itself: no `Math.random`, `Date.now`, `setInterval`, `requestAnimationFrame`,
CSS animation, `d3.transition`, `useState` or `useEffect`.

```tsx
// {{TITLE}}, chapter 1: <what it shows, in one line>
import { geoOrthographic, geoPath, scaleLinear } from 'd3';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);

// Work out geometry and data once, here. Per-frame code should only place things.

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);                                     // the captions, and the chapter's exact length
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const turn = tl.channel('turn', 0);
  const split = tl.channel('split', 0);

  tl.tween(turn, 40, { at: 0, dur: voice.duration, ease: ease.linear });        // the slow life underneath
  tl.tween(split, 1, { at: voice.on(2, 'splits in two'), dur: 0.9, ease: ease.move });
  tl.tween(cam, { x: 640, y: 330, k: 1.25 }, { at: voice.at(3), dur: 1.4, ease: ease.move });
  return { tl, cam, turn, split };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const split = s.get(scene.split);
  return <Camera {...s.get(scene.cam)}>…</Camera>;        // plain SVG, in 1280×720 stage units
}
export const vizScene = () => scene;
```

- `voice.on(line, 'phrase')` is when a phrase starts, `voice.after(line, 'phrase')` when it has been said, `voice.at(line)`
  and `voice.end(line)` the whole line, `voice.duration` the chapter. Lines count from 0. `'the#2'` is the second "the".
  It throws if the line doesn't say it.
- `tl.channel(name, initial, interp?)` holds a number, a color like `'#34d399'`, an array or a flat object.
  `tl.tween(channel, to, { at, dur, ease })` returns its end time. `tl.set(channel, to, at)` jumps. A tween that starts
  while another on the same channel is running takes over from wherever it is, so give separate motions separate channels.
- `ease.enter` 0.4 to 0.7s for arrivals, `ease.move` 0.7 to 1.4s for moves and morphs, `ease.draw` 0.8 to 1.5s for lines
  being drawn, `ease.linear` for steady motion, `ease.pop` for a small overshoot.
- For many items, derive each one's progress from one channel: `clamp(p * (n + spread) - i, 0, 1)`-style, not n channels.
- `colors`: `TEXT`, `MUTED`, `PANEL`, `BG`, `WARM #fbbf24`, `POSITIVE #34d399`, `NEGATIVE #fb7185`, `SECONDARY #a78bfa`,
  `TEAL #2dd4bf`, `font.ui`, `font.mono`, `font.math`. Your own hex values are fine. (`TEXT`, `PANEL` and `BG` are CSS
  variables: don't feed them to d3 interpolators, and don't use `ACCENT`.)
- `<MathLabel tex x y fontSize color opacity anchor />` for a formula. `<CanvasLayer state={s} draw={(ctx, s) => …} />`
  for more than about 1,000 marks. `mulberry32(seed)` and `gaussian(rand)` for repeatable randomness, at module scope.
- Gradients and clip paths need ids that are unique to your book and chapter, like `{{SLUG}}-1-sun`. Avoid large SVG
  filters; layered translucent circles or a radial gradient make a cheaper glow.
- Keep it light: under about 1,200 SVG elements in a frame, and no heavy computation in `Render`.
- `apps/bookshelf/src/viz/primitives/` has ready parts (`FunctionPlot`, `ParticleCloud`, `Axes`, `MatrixGrid`, `Brace`…).
  Use one only if it makes the picture better than drawing it yourself.
- Files in `{{BOOK}}` other than chapters: only `cast.tsx`. Write plain TypeScript that passes strict checking.

## How to work

1. Read the whole plan, all the chapters, before drawing. Decide on the hero object of each chapter and write its
   recurring parts in `cast.tsx`. The plan's `show` notes are a starting point: if you see a stronger picture of the
   same idea, draw that one, as long as it still shows what the line says on the word that says it.
2. Draw a chapter. Then watch it:

       ORLY_DEV_URL={{DEV}} node generator/scene-watch.mjs --slug {{SLUG}} --chapter 1

   It lists what it can measure (small or cut-off text, overlaps, leftovers, crowding, stillness) and writes pages of
   frames with the spoken words under each one. If it says there is no such scene, the dev server hasn't noticed the new
   file yet: run `touch apps/bookshelf/src/viz/scenes.ts` (only that, don't edit it) and try again.
   **Read every picture it writes.** `--lines 3-5` looks closer at a few
   lines, `--times 12.0,12.4` at exact moments, and `--no-pictures` just measures.
3. For each frame ask: Cover the caption; can you still tell what this line is about? What do you see first, and is it
   the right thing? Could a stranger name every object on the stage from what is written beside it? Is each number the
   voice has just said still there to read? Is every label still true of what is drawn now? Would it be readable on a phone, at a third of this size? Is it beautiful? Is
   anything left over, touching, cut off, or empty? Be hard on it. The first version is never good enough: expect to rework every chapter at
   least twice, and to throw a weak hero away.
4. When the tool reports nothing and you'd be proud of every frame, go on to the next chapter. Keep the same cast.
   What it reports is mended, not explained: “almost nothing on the stage” and “more than … words” are always real.
5. At the end run `node generator/typecheck-book.mjs --slug {{SLUG}}` (not the whole project's `tsc`, which takes minutes),
   watch all the chapters once more from the start, mend what the tool still reports, and stop.

Finish with a short note: each chapter's hero object, anything in the plan you changed and why, and anything you are
still unhappy with. Say plainly if something isn't done.
