import { interpolate } from 'd3';

/**
 * The scrubbability invariant: nothing in the viz suite animates itself.
 * All time lives in one Timeline; `sample(t)` is a pure function of t, so
 * seeking, scrubbing, and replaying are exact. (This is deliberately NOT
 * d3.transition, which is fire-and-forget and cannot seek.)
 *
 * Timelines are also EDITABLE: every keyframe/caption gets a stable id (its
 * creation order, deterministic because scenes are built deterministically),
 * the Motion Studio retimes them via updateKeyframe/updateCaption, and
 * subscribers re-render on `version` bumps. exportOverrides() captures edits
 * as a compact diff that applyOverrides() can replay next session.
 *
 * Playing a scene never edits it. One scene module is shared by every surface
 * that shows it, so fitting it to a recording or cutting a section out of it
 * is done with views (see narration.ts) that leave the authored times alone.
 */

export type Ease = (u: number) => number;

export interface ChannelRef<T> {
  readonly key: string;
  /** phantom — carries T for inference; never set */
  readonly __type?: T;
}

export interface CaptionItem {
  id: number;
  text: string;
  tex?: string;
  /** fade envelope 0..1 (in/out over CAPTION_FADE seconds) */
  u: number;
  /** The text in pieces for a narrow screen, and the one being said now. Only
   *  a scene that plays against its recording has them (see caption-parts). */
  parts?: readonly string[];
  part?: number;
}

export interface SceneState {
  readonly t: number;
  get<T>(ch: ChannelRef<T>): T;
  captions: CaptionItem[];
}

/** Anything a player can play: an authored Timeline, or a view of one. */
export interface TimelineLike {
  readonly duration: number;
  readonly beats: number[];
  sample(t: number): SceneState;
  subscribe(fn: () => void): () => void;
  /** True when nothing on screen differs between the two times; `stageOnly`
   *  leaves the captions out of it. Players redraw on every frame when a
   *  timeline doesn't offer this. */
  still?(a: number, b: number, stageOnly?: boolean): boolean;
}

interface Keyframe<T> {
  id: number;
  at: number;
  dur: number;
  to: T;
  ease: Ease;
}

type Interpolator<T> = (a: T, b: T) => (u: number) => T;

/** A keyframe with its starting value resolved. */
interface Segment<T> {
  at: number;
  end: number;
  from: T;
  to: T;
  ease: Ease;
  blend?: (u: number) => T;
}

interface Channel<T> {
  initial: T;
  interp: Interpolator<T>;
  keys: Keyframe<T>[];
  /** compiled from `keys` on first use, dropped on any edit */
  segments?: Segment<T>[];
}

/** A stretch of time during which something on screen changes. */
export interface Span {
  from: number;
  to: number;
}

interface Caption {
  id: number;
  at: number;
  dur: number;
  text: string;
  tex?: string;
  /** when each word of the text starts, for scenes drawn on a recording */
  words?: readonly number[];
}

/** Read-only structure for the timeline editor. */
export interface KeyframeInfo {
  id: number;
  at: number;
  dur: number;
  label: string;
}
export interface ChannelInfo {
  key: string;
  keys: KeyframeInfo[];
}
export interface CaptionInfo {
  id: number;
  at: number;
  dur: number;
  text: string;
  tex?: string;
  words?: readonly number[];
}

export interface TimelineOverrides {
  keyframes?: Record<number, { at?: number; dur?: number }>;
  captions?: Record<number, { at?: number; dur?: number; text?: string }>;
}

export interface NarrationLine {
  id: number;
  at: number;
  text: string;
}

export const CAPTION_FADE = 0.35;

const clamp01 = (u: number) => (u < 0 ? 0 : u > 1 ? 1 : u);

/** A caption's opacity at `t`, or null when it isn't on screen. */
export function captionOpacity(
  c: { at: number; dur: number },
  t: number,
  fade = CAPTION_FADE,
): number | null {
  if (t < c.at || t > c.at + c.dur) return null;
  return clamp01(Math.min((t - c.at) / fade, (c.at + c.dur - t) / fade));
}

/** The stretches in which a caption fades in or out. */
export function captionFades(c: { at: number; dur: number }, fade = CAPTION_FADE): Span[] {
  const end = c.at + c.dur;
  if (c.dur <= fade * 2) return [{ from: c.at, to: end }];
  return [
    { from: c.at, to: c.at + fade },
    { from: end - fade, to: end },
  ];
}

/** Sort spans and join the ones that touch. */
export function mergeSpans(spans: Span[]): Span[] {
  const merged: Span[] = [];
  for (const span of [...spans].sort((a, b) => a.from - b.from)) {
    const last = merged[merged.length - 1];
    if (last && span.from <= last.to) last.to = Math.max(last.to, span.to);
    else merged.push({ ...span });
  }
  return merged;
}

/** Does anything in these merged spans change between the two times? */
export function changesBetween(spans: Span[], a: number, b: number): boolean {
  const from = Math.min(a, b);
  const to = Math.max(a, b);
  if (from === to) return false;
  // first span that is still running after `from`
  let lo = 0;
  let hi = spans.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid].to > from) hi = mid;
    else lo = mid + 1;
  }
  return lo < spans.length && spans[lo].from < to;
}

/** States whose scene asked for the time itself (a pulse driven by `s.t`, a
 *  model viewport). Those change on every frame even when no channel does. */
const clockReaders = new WeakSet<SceneState>();
export const readsClock = (state: SceneState): boolean => clockReaders.has(state);

/** Build a sampled state that notices when a scene reads the clock. */
export function sceneState(
  t: number,
  captions: CaptionItem[],
  get: SceneState['get'],
): SceneState {
  const state: SceneState = {
    get t() {
      clockReaders.add(state);
      return t;
    },
    captions,
    get,
  };
  return state;
}

/** Value inside one segment. `t` is at or after its start. */
function valueIn<T>(segment: Segment<T>, interp: Interpolator<T>, t: number): T {
  if (t >= segment.end) return segment.to;
  const u = segment.ease((t - segment.at) / (segment.end - segment.at));
  if (segment.blend) return segment.blend(u);
  const blend = interp(segment.from, segment.to);
  // d3's object and array interpolators hand back one shared, mutated result,
  // so keeping them would let a later sample rewrite an earlier frame.
  if (typeof segment.to !== 'object') segment.blend = blend;
  return blend(u);
}

/** Resolve where each keyframe starts from. A keyframe that begins while an
 *  earlier one is still moving takes over from wherever the value is by then. */
function compile<T>(channel: Channel<T>): Segment<T>[] {
  const segments: Segment<T>[] = [];
  for (const k of channel.keys) {
    const previous = segments[segments.length - 1];
    segments.push({
      at: k.at,
      end: k.at + k.dur,
      from: previous ? valueIn(previous, channel.interp, k.at) : channel.initial,
      to: k.to,
      ease: k.ease,
    });
  }
  return segments;
}

const byStart = (a: Keyframe<unknown>, b: Keyframe<unknown>) => a.at - b.at || a.dur - b.dur;

function labelOf(v: unknown): string {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(2);
  if (typeof v === 'string') return v;
  try {
    const s = JSON.stringify(v);
    return s.length > 24 ? `${s.slice(0, 21)}…` : s;
  } catch {
    return '·';
  }
}

export class Timeline implements TimelineLike {
  private channels = new Map<string, Channel<unknown>>();
  private captionList: Caption[] = [];
  private minDuration = 0;
  private nextId = 1;
  private originals = new Map<number, { at: number; dur: number; text?: string }>();
  private listeners = new Set<() => void>();
  private _version = 0;
  // Derived from the keyframes on first use; `touch` drops them after a change.
  private cachedDuration?: number;
  private cachedActivity?: { stage: Span[]; captions: Span[] };

  get version(): number {
    return this._version;
  }

  /** Notified after any edit (retime, caption change, overrides). */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private bump(): void {
    this._version++;
    this.listeners.forEach((fn) => fn());
  }

  /** Forget everything derived from the times that just changed. */
  private touch(channel?: Channel<unknown>): void {
    this.cachedDuration = undefined;
    this.cachedActivity = undefined;
    if (!channel) return;
    channel.keys.sort(byStart);
    channel.segments = undefined;
  }

  /**
   * Declare a value with its initial state. The default interpolator is
   * d3.interpolate (numbers, colors, arrays, plain objects); pass `interp`
   * for anything it can't handle.
   */
  channel<T>(key: string, initial: T, interp?: (a: T, b: T) => (u: number) => T): ChannelRef<T> {
    if (this.channels.has(key)) throw new Error(`Timeline: duplicate channel "${key}"`);
    this.channels.set(key, {
      initial,
      interp: (interp ??
        ((a: T, b: T) =>
          (interpolate as (x: unknown, y: unknown) => (u: number) => T)(a, b))) as Interpolator<unknown>,
      keys: [],
    });
    return { key };
  }

  /** Schedule a change; returns the end time so beats can chain. */
  tween<T>(ch: ChannelRef<T>, to: T, o: { at: number; dur: number; ease?: Ease }): number {
    const c = this.channels.get(ch.key);
    if (!c) throw new Error(`Timeline: unknown channel "${ch.key}"`);
    const id = this.nextId++;
    const dur = Math.max(0, o.dur);
    c.keys.push({ id, at: o.at, dur, to, ease: o.ease ?? ((u) => u) });
    this.touch(c);
    this.originals.set(id, { at: o.at, dur });
    return o.at + o.dur;
  }

  /** Step change (dur 0). */
  set<T>(ch: ChannelRef<T>, to: T, at: number): number {
    return this.tween(ch, to, { at, dur: 0 });
  }

  caption(o: Omit<Caption, 'id'>): number {
    const id = this.nextId++;
    this.captionList.push({ id, ...o });
    this.touch();
    this.originals.set(id, { at: o.at, dur: o.dur, text: o.text });
    return o.at + o.dur;
  }

  /** Stillness — extends the timeline without changing anything. */
  hold(at: number, dur: number): number {
    this.minDuration = Math.max(this.minDuration, at + dur);
    this.touch();
    return at + dur;
  }

  get duration(): number {
    if (this.cachedDuration === undefined) {
      let d = this.minDuration;
      for (const c of this.channels.values())
        for (const k of c.keys) d = Math.max(d, k.at + k.dur);
      for (const c of this.captionList) d = Math.max(d, c.at + c.dur);
      this.cachedDuration = d;
    }
    return this.cachedDuration;
  }

  /** Caption start times — the Player's beat-step targets. */
  get beats(): number[] {
    const set = new Set(this.captionList.map((c) => c.at));
    return [...set].sort((a, b) => a - b);
  }

  // ---------------------------------------------------------------- editing

  /** Read-only structure for the timeline editor UI. */
  describe(): { channels: ChannelInfo[]; captions: CaptionInfo[] } {
    const channels: ChannelInfo[] = [];
    for (const [key, c] of this.channels) {
      if (c.keys.length === 0) continue;
      channels.push({
        key,
        keys: c.keys.map((k) => ({ id: k.id, at: k.at, dur: k.dur, label: labelOf(k.to) })),
      });
    }
    return {
      channels,
      captions: this.captionList.map((c) => ({ ...c })),
    };
  }

  updateKeyframe(id: number, patch: { at?: number; dur?: number }): void {
    for (const c of this.channels.values()) {
      const k = c.keys.find((k) => k.id === id);
      if (!k) continue;
      if (patch.at !== undefined) k.at = Math.max(0, patch.at);
      if (patch.dur !== undefined) k.dur = Math.max(0, patch.dur);
      this.touch(c);
      this.bump();
      return;
    }
  }

  updateCaption(id: number, patch: { at?: number; dur?: number; text?: string }): void {
    const c = this.captionList.find((c) => c.id === id);
    if (!c) return;
    if (patch.at !== undefined) c.at = Math.max(0, patch.at);
    if (patch.dur !== undefined) c.dur = Math.max(0.2, patch.dur);
    if (patch.text !== undefined) c.text = patch.text;
    this.touch();
    this.bump();
  }

  /** Compact diff vs the authored scene — persist this, not the whole doc. */
  exportOverrides(): TimelineOverrides {
    const out: Required<TimelineOverrides> = { keyframes: {}, captions: {} };
    for (const c of this.channels.values()) {
      for (const k of c.keys) {
        const o = this.originals.get(k.id);
        if (!o) continue;
        const patch: { at?: number; dur?: number } = {};
        if (k.at !== o.at) patch.at = k.at;
        if (k.dur !== o.dur) patch.dur = k.dur;
        if (Object.keys(patch).length) out.keyframes[k.id] = patch;
      }
    }
    for (const c of this.captionList) {
      const o = this.originals.get(c.id);
      if (!o) continue;
      const patch: { at?: number; dur?: number; text?: string } = {};
      if (c.at !== o.at) patch.at = c.at;
      if (c.dur !== o.dur) patch.dur = c.dur;
      if (o.text !== undefined && c.text !== o.text) patch.text = c.text;
      if (Object.keys(patch).length) out.captions[c.id] = patch;
    }
    return out;
  }

  applyOverrides(o: TimelineOverrides): void {
    for (const [id, patch] of Object.entries(o.keyframes ?? {})) {
      for (const c of this.channels.values()) {
        const k = c.keys.find((k) => k.id === Number(id));
        if (!k) continue;
        if (patch.at !== undefined) k.at = Math.max(0, patch.at);
        if (patch.dur !== undefined) k.dur = Math.max(0, patch.dur);
        this.touch(c);
        break;
      }
    }
    for (const [id, patch] of Object.entries(o.captions ?? {})) {
      const c = this.captionList.find((c) => c.id === Number(id));
      if (!c) continue;
      if (patch.at !== undefined) c.at = Math.max(0, patch.at);
      if (patch.dur !== undefined) c.dur = Math.max(0.2, patch.dur);
      if (patch.text !== undefined) c.text = patch.text;
    }
    this.touch();
    this.bump();
  }

  /** Discard all edits, back to the authored scene. */
  resetOverrides(): void {
    for (const c of this.channels.values()) {
      for (const k of c.keys) {
        const o = this.originals.get(k.id);
        if (!o) continue;
        k.at = o.at;
        k.dur = o.dur;
      }
      this.touch(c);
    }
    for (const c of this.captionList) {
      const o = this.originals.get(c.id);
      if (!o) continue;
      c.at = o.at;
      c.dur = o.dur;
      if (o.text !== undefined) c.text = o.text;
    }
    this.touch();
    this.bump();
  }

  /** The narration script (ordered captions) — input to the publish step. */
  exportNarration(): NarrationLine[] {
    return [...this.captionList]
      .sort((a, b) => a.at - b.at)
      .map((c) => ({ id: c.id, at: c.at, text: c.text }));
  }

  // --------------------------------------------------------------- sampling

  /** PURE: the complete visual state at time t. Channels are sampled lazily. */
  sample(t: number): SceneState {
    const time = Math.max(0, Math.min(t, this.duration));

    const captions: CaptionItem[] = [];
    for (const c of this.captionList) {
      const u = captionOpacity(c, time);
      if (u !== null) captions.push({ id: c.id, text: c.text, tex: c.tex, u });
    }

    const values = new Map<string, unknown>();
    return sceneState(time, captions, <T>(ch: ChannelRef<T>): T => {
      if (!values.has(ch.key)) values.set(ch.key, this.valueAt(ch.key, time));
      return values.get(ch.key) as T;
    });
  }

  private valueAt(key: string, t: number): unknown {
    const c = this.channels.get(key);
    if (!c) throw new Error(`Timeline: unknown channel "${key}"`);
    const segments = (c.segments ??= compile(c));
    // The most recently started keyframe owns the value.
    for (let i = segments.length - 1; i >= 0; i--)
      if (segments[i].at <= t) return valueIn(segments[i], c.interp, t);
    return c.initial;
  }

  /** True when nothing on screen differs between the two times, so a player
   *  can keep the frame it already drew. */
  still(a: number, b: number, stageOnly = false): boolean {
    const { stage, captions } = (this.cachedActivity ??= this.measureActivity());
    return !changesBetween(stage, a, b) && (stageOnly || !changesBetween(captions, a, b));
  }

  private measureActivity(): { stage: Span[]; captions: Span[] } {
    const stage: Span[] = [];
    for (const c of this.channels.values())
      for (const k of c.keys)
        // An instant change happens on arrival at `at`, so its span ends there.
        stage.push(k.dur > 0 ? { from: k.at, to: k.at + k.dur } : { from: k.at - 1e-9, to: k.at });
    return {
      stage: mergeSpans(stage),
      captions: mergeSpans(this.captionList.flatMap((c) => captionFades(c))),
    };
  }
}

/** Start times for n items entering as a group (40–80ms apart reads best). */
export function stagger(
  n: number,
  o: { at: number; each?: number; dur: number; ease?: Ease },
): Array<{ at: number; dur: number; ease?: Ease }> {
  const each = o.each ?? 0.06;
  return Array.from({ length: n }, (_, i) => ({ at: o.at + i * each, dur: o.dur, ease: o.ease }));
}
