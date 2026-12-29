import { MediaClock } from './clock';
import { readsClock } from './timeline';
import type { CaptionItem, SceneState, TimelineLike } from './timeline';

/**
 * The playhead. One controller plays one timeline and decides, frame by frame,
 * what time it is and whether the picture has to be drawn again. It knows
 * nothing about React or the DOM, so all of it can be tested without a browser.
 *
 * With a sound attached, the sound is the clock. The controller asks the
 * element to play, pause and seek, then follows what the element actually does.
 * A slow download, a phone call or a pause from elsewhere on the page can't
 * leave the picture running without its voice.
 */

/** The part of an audio or video element the controller uses. */
export interface MediaLike {
  currentTime: number;
  muted: boolean;
  readonly duration: number;
  readonly paused: boolean;
  readonly ended: boolean;
  readonly seeking: boolean;
  readonly readyState: number;
  playbackRate: number;
  readonly error: { readonly code: number } | null;
  play(): Promise<void> | void;
  pause(): void;
  /** Open the file again, from the start. */
  load(): void;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

/**
 * - `paused` waiting for someone to press play
 * - `buffering` asked to play, but the scene or its sound isn't ready
 * - `playing` the playhead is moving
 * - `ended` stopped at the end
 */
export type PlaybackStatus = 'paused' | 'buffering' | 'playing' | 'ended';

/** What to do when the browser wants a tap before it allows sound: wait for
 *  one, or carry on muted. Either way `blocked` says that it happened. */
export type WhenRefused = 'pause' | 'mute';

export interface PlaybackSnapshot {
  timeline: TimelineLike;
  /** playhead in seconds */
  t: number;
  /** what to draw on stage; the same object for as long as that doesn't change */
  state: SceneState;
  captions: CaptionItem[];
  status: PlaybackStatus;
  /** the browser won't allow sound until the visitor taps something */
  blocked: boolean;
  /** the recording can't be played, so the picture carries on without it */
  broken: boolean;
  /** someone is dragging the slider */
  scrubbing: boolean;
  looping: boolean;
  duration: number;
  /** bumps when the timeline is edited */
  version: number;
}

/** Where frames come from. Replaced in tests. */
export interface FrameSource {
  now(): number;
  request(frame: (now: number) => void): number;
  cancel(handle: number): void;
}

const browserFrames: FrameSource = {
  now: () => performance.now(),
  request: (frame) => requestAnimationFrame(frame),
  cancel: (handle) => cancelAnimationFrame(handle),
};

/** Seconds. Tabs in the background get no frames; don't leap when one returns. */
const LONGEST_STEP = 0.1;
/** Seconds. Close enough to the end to count as there. */
const END_SLACK = 1e-3;
/** Seconds. An element this close to where we want it doesn't need a seek. */
const SEEK_SLACK = 0.05;
/** Milliseconds. Quiet for this long while playing means the sound ran dry. */
const STALL = 250;
/** Milliseconds. While nothing on screen moves, `t` still ticks this often. */
const READOUT = 60;
/** HTMLMediaElement.HAVE_FUTURE_DATA */
const HAVE_FUTURE_DATA = 3;
/** MediaError.MEDIA_ERR_DECODE */
const CANNOT_DECODE = 3;
/** Seconds. Wider than any spot that trips a decoder, too short to miss a word. */
const PAST_THE_SPOT = 0.06;
/** How often in a row a recording is opened again before we do without it. */
const MOST_RESCUES = 3;

const nameOf = (error: unknown) => (error as { name?: string } | undefined)?.name;

export class PlaybackController {
  private snapshot: PlaybackSnapshot;
  private readonly listeners = new Set<() => void>();

  /** exact time; `snapshot.t` trails it slightly while the picture is still */
  private playhead = 0;
  /** what the visitor asked for, whatever the scene and the sound are doing */
  private wantsToPlay = false;
  /** playing, or played out, when the slider was picked up */
  private resumeAfterScrub = false;

  private media: MediaLike | null = null;
  private muted = false;
  private whenRefused: WhenRefused = 'pause';
  private readonly clock = new MediaClock();
  /** the sound that goes with this timeline is still on its way */
  private awaiting = false;
  /** the recording is over, or can't be played: carry on without it */
  private silent = false;
  /** only the latest attempt to start the sound may report back */
  private attempt = 0;
  /** where the recording went on after it was opened again */
  private rescuedTo = -1;
  /** how often in a row that has been necessary */
  private rescues = 0;
  private unfollow?: () => void;

  private frame: number | null = null;
  private lastFrame = 0;
  private lastPublish = 0;

  constructor(
    timeline: TimelineLike,
    private readonly frames: FrameSource = browserFrames,
  ) {
    this.snapshot = {
      ...this.frameAt(timeline, 0),
      timeline,
      status: 'paused',
      blocked: false,
      broken: false,
      scrubbing: false,
      looping: false,
      duration: timeline.duration,
      version: 0,
    };
  }

  // -------------------------------------------------------------- observing

  readonly getSnapshot = (): PlaybackSnapshot => this.snapshot;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private publish(change: Partial<PlaybackSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...change };
    this.lastPublish = this.frames.now();
    this.listeners.forEach((listener) => listener());
  }

  private frameAt(timeline: TimelineLike, t: number) {
    const state = timeline.sample(t);
    return { t, state, captions: state.captions };
  }

  /** Played out? Not when there's nothing on yet, however short that is. */
  private get isOver(): boolean {
    const { duration } = this.snapshot;
    return duration > 0 && this.playhead >= duration - END_SLACK;
  }

  /** Something to show, and its sound if it has any. */
  private get isReady(): boolean {
    return this.snapshot.duration > 0 && !this.awaiting;
  }

  /** Is what's on screen also right for `t`? */
  private isStill(t: number, stageOnly = false): boolean {
    const { timeline, state, t: shown } = this.snapshot;
    return !readsClock(state) && !!timeline.still?.(shown, t, stageOnly);
  }

  /** Move the playhead. The stage keeps its state unless it looks different
   *  there, so a caption coming or going doesn't redraw the whole scene. */
  private show(t: number, change: Partial<PlaybackSnapshot> = {}): void {
    const { timeline, state } = this.snapshot;
    const frame = this.frameAt(timeline, t);
    if (this.isStill(t, true)) frame.state = state;
    this.playhead = t;
    this.publish({ ...frame, ...change });
  }

  // --------------------------------------------------------------- timeline

  /** Put another timeline on, from the start. Playback carries over. */
  readonly setTimeline = (timeline: TimelineLike): void => {
    if (timeline === this.snapshot.timeline) return;
    this.playhead = 0;
    this.publish({
      ...this.frameAt(timeline, 0),
      timeline,
      duration: timeline.duration,
      status: this.wantsToPlay ? 'buffering' : 'paused',
    });
    this.moveMedia();
    if (this.wantsToPlay) void this.play();
  };

  /** The timeline was edited underneath us. */
  readonly refresh = (): void => {
    const { timeline, version } = this.snapshot;
    const { duration } = timeline;
    const t = Math.min(this.playhead, duration);
    const moved = t !== this.playhead;
    this.playhead = t;
    this.publish({ ...this.frameAt(timeline, t), duration, version: version + 1 });
    if (moved) this.moveMedia();
  };

  readonly setLooping = (next: boolean | ((was: boolean) => boolean)): void => {
    const { looping: was } = this.snapshot;
    const looping = typeof next === 'function' ? next(was) : next;
    if (looping !== was) this.publish({ looping });
  };

  // ------------------------------------------------------------------ sound

  /** Follow this element's clock, or our own when it's null. The playhead stays
   *  put: sound attached halfway through joins in halfway through. */
  readonly setMedia = (media: MediaLike | null, whenRefused: WhenRefused = 'pause'): void => {
    this.whenRefused = whenRefused;
    if (media === this.media) return;
    if (this.media) {
      this.unfollow?.();
      if (this.wantsToPlay) this.media.pause();
    }
    this.attempt++;
    this.media = media;
    this.silent = false;
    this.rescuedTo = -1;
    if (this.snapshot.blocked || this.snapshot.broken)
      this.publish({ blocked: false, broken: false });
    if (media) {
      media.muted = this.muted;
      this.unfollow = this.follow(media);
      this.moveMedia();
    }
    if (this.wantsToPlay) void this.play();
  };

  /** The sound is still being fetched. Playback holds where it is until the
   *  sound is here, or isn't coming after all. */
  readonly setAwaiting = (awaiting: boolean): void => {
    if (awaiting === this.awaiting) return;
    this.awaiting = awaiting;
    if (this.wantsToPlay) void this.play();
  };

  /** Whether the visitor wants to hear anything. Turning sound on counts as the
   *  tap the browser was waiting for. */
  readonly setMuted = (muted: boolean): void => {
    this.muted = muted;
    if (!muted && this.snapshot.blocked) this.allowSound();
    else if (this.media) this.media.muted = muted;
  };

  /** Try refused sound again. Call it from a tap: that's what browsers want. */
  readonly allowSound = (): void => {
    if (!this.media || !this.snapshot.blocked) return;
    this.media.muted = this.muted;
    this.publish({ blocked: false });
    this.moveMedia();
    void this.play();
  };

  /** The element to follow, unless it has nothing (more) to play. */
  private get sound(): MediaLike | null {
    return this.silent ? null : this.media;
  }

  /** Bring the element to the playhead, and hold there until it moves. */
  private moveMedia(): void {
    const { media, playhead } = this;
    if (!media) return;
    if (media.error) {
      // It stays broken until it's opened again, and that forgets the speed.
      const { playbackRate } = media;
      media.load();
      media.playbackRate = playbackRate;
      if (this.snapshot.broken) this.publish({ broken: false });
    }
    this.silent = media.duration > 0 && playhead >= media.duration - END_SLACK;
    if (!this.silent && Math.abs(media.currentTime - playhead) > SEEK_SLACK)
      media.currentTime = playhead;
    this.clock.reset(playhead, media.currentTime);
  }

  /** A jump inside an MP3 can land on bytes that only look like the start of a
   *  frame. The decoder then gives up on a recording that is fine everywhere
   *  else. Go on just past that spot; moving there opens the file again. */
  private rescue(media: MediaLike): boolean {
    if (media.error?.code !== CANNOT_DECODE || this.silent) return false;
    // Its own position: a jump made with a media key may not have reached us yet.
    const { currentTime } = media;
    const wentOn = currentTime - this.rescuedTo;
    const noBetter = wentOn > -PAST_THE_SPOT / 2 && wentOn < 1;
    this.rescues = noBetter ? this.rescues + 1 : 1;
    if (this.rescues > MOST_RESCUES) return false;
    this.rescuedTo = currentTime + PAST_THE_SPOT;
    this.moveTo(Math.min(this.rescuedTo, this.snapshot.duration));
    if (this.wantsToPlay) void this.play();
    return true;
  }

  /** Whoever starts, stops or moves the element, make the playhead agree. */
  private follow(media: MediaLike): () => void {
    const carryOnAlone = () => {
      this.silent = true;
      if (this.wantsToPlay) this.run('playing');
    };
    const events: Record<string, () => void> = {
      ended: carryOnAlone,
      error: () => {
        if (this.rescue(media)) return;
        carryOnAlone();
        this.publish({ broken: true });
      },
      play: () => {
        if (!this.wantsToPlay && !media.paused) void this.play();
      },
      pause: () => {
        // Until we're ready it was us, holding the sound for the next scene.
        if (this.wantsToPlay && media.paused && !media.ended && !this.silent && this.isReady)
          this.halt('paused');
      },
      seeking: () => {
        if (media.paused && Math.abs(media.currentTime - this.playhead) > SEEK_SLACK)
          this.seek(media.currentTime);
      },
      // Some browsers forget a seek made before the file started loading. A file
      // that opens after we've given up on it changes nothing.
      loadedmetadata: () => {
        if (!this.silent && media.currentTime < SEEK_SLACK) this.moveMedia();
      },
      // The only sign of life in a background tab, which gets no frames.
      timeupdate: () => {
        const { duration } = this.snapshot;
        if (this.wantsToPlay && duration && media.currentTime >= duration) this.finish();
      },
    };
    for (const type in events) media.addEventListener(type, events[type]);
    return () => {
      for (const type in events) media.removeEventListener(type, events[type]);
    };
  }

  // --------------------------------------------------------------- transport

  /** Start or carry on. Asked before the scene or its sound is here, it starts
   *  as soon as they are. Resolves when it's settled whether sound is allowed. */
  readonly play = async (): Promise<void> => {
    const attempt = ++this.attempt;
    this.wantsToPlay = true;
    // Someone pressing play is the tap a paused player was waiting for.
    if (this.snapshot.blocked && this.whenRefused === 'pause') this.publish({ blocked: false });
    if (!this.isReady) {
      this.stopFrames();
      this.media?.pause();
      this.setStatus('buffering');
      return;
    }
    if (this.isOver) this.moveTo(0);

    const { sound } = this;
    if (!sound) {
      this.run('playing');
      return;
    }

    this.clock.reset(this.playhead, sound.currentTime);
    this.run('buffering');
    try {
      await sound.play();
      return;
    } catch (error) {
      if (attempt !== this.attempt) return;
      const refused = nameOf(error) === 'NotAllowedError';
      if (nameOf(error) === 'AbortError' || (refused && this.whenRefused === 'pause')) {
        this.halt('paused', { blocked: refused });
        return;
      }
      if (refused) this.publish({ blocked: true });
      if (refused && !sound.muted) {
        sound.muted = true;
        try {
          await sound.play();
          return;
        } catch {
          if (attempt !== this.attempt) return;
        }
      }
      // Not playable at all. Better a silent picture than none.
      this.silent = true;
      this.run('playing');
    }
  };

  readonly pause = (): void => {
    this.attempt++;
    this.halt(this.snapshot.status === 'ended' ? 'ended' : 'paused');
    this.media?.pause();
  };

  readonly toggle = (): void => {
    if (this.wantsToPlay) this.pause();
    else void this.play();
  };

  readonly seek = (to: number): void => {
    this.moveTo(Math.max(0, Math.min(to, this.snapshot.duration)));
    // A recording that had run out needs starting again.
    if (this.wantsToPlay && this.sound?.paused) void this.play();
  };

  /** Jump forwards, or back, by some seconds. */
  readonly skip = (seconds: number): void => this.seek(this.playhead + seconds);

  private moveTo(t: number): void {
    const leavesTheEnd = this.snapshot.status === 'ended' && t < this.snapshot.duration;
    this.show(t, leavesTheEnd ? { status: 'paused' } : {});
    this.moveMedia();
  }

  /** Hold playback while a slider is dragged; `endScrub` picks it up again. */
  readonly beginScrub = (): void => {
    if (this.snapshot.scrubbing) return;
    this.publish({ scrubbing: true });
    this.resumeAfterScrub = this.wantsToPlay || this.snapshot.status === 'ended';
    if (this.wantsToPlay) this.pause();
  };

  readonly endScrub = (): void => {
    if (!this.snapshot.scrubbing) return;
    this.publish({ scrubbing: false });
    if (!this.resumeAfterScrub) return;
    if (this.isOver) this.finish();
    else void this.play();
  };

  /** Jump to the next or previous caption. */
  readonly stepBeat = (direction: 1 | -1): void => {
    const { timeline, duration } = this.snapshot;
    const beats = [0, ...timeline.beats, duration];
    const next =
      direction === 1
        ? beats.find((beat) => beat > this.playhead + SEEK_SLACK)
        : beats.reverse().find((beat) => beat < this.playhead - SEEK_SLACK);
    if (next !== undefined) this.seek(next);
  };

  /** Let go of the element and the frame loop. */
  readonly dispose = (): void => {
    this.pause();
    this.setMedia(null);
  };

  // ------------------------------------------------------------- frame loop

  private run(status: 'playing' | 'buffering', change: Partial<PlaybackSnapshot> = {}): void {
    this.setStatus(status, change);
    if (this.frame !== null) return;
    this.lastFrame = this.frames.now();
    this.frame = this.frames.request(this.tick);
  }

  private halt(status: 'paused' | 'ended', change: Partial<PlaybackSnapshot> = {}): void {
    this.wantsToPlay = false;
    this.stopFrames();
    this.setStatus(status, change);
  }

  private stopFrames(): void {
    if (this.frame !== null) this.frames.cancel(this.frame);
    this.frame = null;
  }

  private setStatus(status: PlaybackStatus, change: Partial<PlaybackSnapshot> = {}): void {
    const { snapshot } = this;
    const news = { status, ...change };
    if (news.status !== snapshot.status || (news.blocked ?? snapshot.blocked) !== snapshot.blocked)
      this.publish(news);
  }

  /** Reached the end: go round again, or stay there. */
  private finish(): void {
    if (this.snapshot.looping) {
      this.moveTo(0);
      void this.play();
      return;
    }
    this.show(this.snapshot.duration, { status: 'ended' });
    this.halt('ended');
    this.media?.pause();
  }

  private readonly tick = (now: number): void => {
    this.frame = this.frames.request(this.tick);
    const elapsed = Math.max(0, now - this.lastFrame) / 1000;
    this.lastFrame = now;

    const { sound } = this;
    if (sound) {
      if (!sound.paused && !sound.seeking) {
        const live = sound.readyState >= HAVE_FUTURE_DATA;
        this.playhead = this.clock.read(sound.currentTime, now, sound.playbackRate, live);
      }
      this.setStatus(this.clock.quietFor(now) > STALL ? 'buffering' : 'playing');
    } else {
      this.playhead += Math.min(elapsed, LONGEST_STEP);
    }

    if (this.isOver) this.finish();
    else if (this.playhead === this.snapshot.t) return;
    else if (!this.isStill(this.playhead) || now - this.lastPublish >= READOUT)
      this.show(this.playhead);
  };
}
