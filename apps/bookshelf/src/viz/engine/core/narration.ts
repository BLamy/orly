import { captionParts, partStarts } from './caption-parts';
import {
  captionFades,
  captionOpacity,
  changesBetween,
  mergeSpans,
  sceneState,
} from './timeline';
import type { CaptionInfo, CaptionItem, Span, TimelineLike } from './timeline';

/**
 * Playing a scene against its recorded voice.
 *
 * Scenes are authored at comfortable visual timings; the recording has its own
 * pace. `fitToNarration` returns a VIEW of the scene on the recording's clock.
 * Time is warped as a whole, so every frame shown is a frame the author made
 * and things timed together stay together. The scene itself is never edited,
 * which is what lets a chapter, the feed and a blog section share it.
 */

export interface Narration {
  /** when each caption's first word is spoken, in seconds, in caption order */
  cues?: readonly number[];
  /** length of the recording in seconds */
  duration?: number;
}

/** What it takes to fit a scene to a recording. Structural on purpose: some
 *  scenes are built with the published viz-engine package's own Timeline. */
export interface NarratedSource extends TimelineLike {
  readonly version?: number;
  describe(): { captions: CaptionInfo[] };
}

export interface NarrationTimeMap {
  sourceDuration: number;
  playbackDuration: number;
  toPlayback(sourceTime: number): number;
  toSource(playbackTime: number): number;
}

/** Spoken captions change over faster than authored ones: the text should be
 *  readable for as long as the line is being said. */
const SPOKEN_FADE = 0.2;

const spokenOrder = (source: NarratedSource): CaptionInfo[] =>
  [...source.describe().captions].sort((a, b) => a.at - b.at);

/** Piecewise-linear lookup through two rising lists of matching times. */
function lookup(value: number, input: number[], output: number[]): number {
  const last = input.length - 1;
  if (value <= 0) return 0;
  if (value >= input[last]) return output[last];
  let i = 1;
  while (i < last && value > input[i]) i++;
  const u = (value - input[i - 1]) / (input[i] - input[i - 1]);
  return output[i - 1] + u * (output[i] - output[i - 1]);
}

/** Match the authored clock to the recording's: each caption's authored start
 *  lines up with the moment its line is spoken. */
export function createNarrationTimeMap(
  source: NarratedSource,
  { cues = [], duration }: Narration,
): NarrationTimeMap {
  const authored = [0];
  const spoken = [0];
  const captions = spokenOrder(source);
  cues.forEach((cue, i) => {
    const at = captions[i]?.at;
    if (at === undefined || !Number.isFinite(cue)) return;
    // Both clocks must keep moving forward for the map to have an inverse.
    if (at <= authored[authored.length - 1] || cue <= spoken[spoken.length - 1]) return;
    authored.push(at);
    spoken.push(cue);
  });

  const lastAt = authored[authored.length - 1];
  const lastCue = spoken[spoken.length - 1];
  const sourceDuration = Math.max(source.duration, lastAt + 0.001);
  // Without a recorded length, let the ending run at the pace of the rest.
  const pace = lastAt > 0 ? lastCue / lastAt : 1;
  const playbackDuration = Math.max(
    duration ?? lastCue + (sourceDuration - lastAt) * pace,
    lastCue + 0.001,
  );
  authored.push(sourceDuration);
  spoken.push(playbackDuration);

  return {
    sourceDuration,
    playbackDuration,
    toPlayback: (t) => lookup(t, authored, spoken),
    toSource: (t) => lookup(t, spoken, authored),
  };
}

/** Each caption, up from its first spoken word until the next line starts. */
function spokenCaptions(
  source: NarratedSource,
  { cues = [] }: Narration,
  map: NarrationTimeMap,
): CaptionInfo[] {
  const captions = spokenOrder(source);
  const starts = captions.map((c, i) =>
    Number.isFinite(cues[i]) ? cues[i] : map.toPlayback(c.at),
  );
  return captions.map((c, i) => ({
    ...c,
    at: starts[i],
    dur: Math.max(0, (starts[i + 1] ?? map.playbackDuration) - starts[i]),
  }));
}

/** The scene as it plays against its recording. */
export function fitToNarration(source: NarratedSource, narration: Narration): TimelineLike {
  const fit = () => {
    const map = createNarrationTimeMap(source, narration);
    const captions = spokenCaptions(source, narration, map).map((c) => {
      const parts = captionParts(c.text);
      return { ...c, parts, starts: partStarts(parts, c, c.words?.map(map.toPlayback)) };
    });
    const fades: Span[] = mergeSpans([
      ...captions.flatMap((c) => captionFades(c, SPOKEN_FADE)),
      ...captions.flatMap((c) => c.starts.slice(1).map((at) => ({ from: at - 0.001, to: at + 0.05 }))),
    ]);
    return { version: source.version, map, captions, fades };
  };
  let fitted = fit();
  // The Motion editor can retime the scene underneath us.
  const current = () => (fitted.version === source.version ? fitted : (fitted = fit()));

  return {
    get duration() {
      return current().map.playbackDuration;
    },
    get beats() {
      return current().captions.map((c) => c.at);
    },
    sample(t) {
      const { map, captions } = current();
      const time = Math.max(0, Math.min(t, map.playbackDuration));
      const sourceTime = map.toSource(time);
      const frame = source.sample(sourceTime);
      const shown: CaptionItem[] = [];
      for (const c of captions) {
        const u = captionOpacity(c, time, SPOKEN_FADE);
        if (u === null) continue;
        const { id, text, tex, parts } = c;
        shown.push({ id, text, tex, u, parts, part: Math.max(0, c.starts.findLastIndex((at) => at <= time)) });
      }
      return sceneState(sourceTime, shown, (ch) => frame.get(ch));
    },
    still(a, b, stageOnly = false) {
      const { map, fades } = current();
      return (
        !!source.still?.(map.toSource(a), map.toSource(b), true) &&
        (stageOnly || !changesBetween(fades, a, b))
      );
    },
    subscribe: (fn) => source.subscribe(fn),
  };
}
