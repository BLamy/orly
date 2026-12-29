import { useLayoutEffect, useMemo, useState, useSyncExternalStore, useEffect } from 'react';
import type { RefObject } from 'react';
import { PlaybackController } from './controller';
import type { PlaybackStatus, WhenRefused } from './controller';
import type { CaptionItem, SceneState, TimelineLike } from './timeline';

export interface Playback {
  t: number;
  duration: number;
  /** what to draw on stage; the same object for as long as that doesn't change */
  state: SceneState;
  captions: CaptionItem[];
  status: PlaybackStatus;
  /** asked to play, including while the scene or its sound gets ready */
  playing: boolean;
  /** the browser won't allow sound until the visitor taps something */
  blocked: boolean;
  /** the recording can't be played, so the picture carries on without it */
  broken: boolean;
  /** someone is dragging the slider */
  scrubbing: boolean;
  looping: boolean;
  play: () => Promise<void>;
  pause: () => void;
  toggle: () => void;
  seek: (t: number) => void;
  /** seek by some seconds, forwards or back */
  skip: (seconds: number) => void;
  /** wrap a slider drag: playback holds, then carries on where it's dropped */
  beginScrub: () => void;
  endScrub: () => void;
  /** try refused sound again, from inside a tap */
  allowSound: () => void;
  setLooping: (v: boolean | ((v: boolean) => boolean)) => void;
  stepBeat: (dir: 1 | -1) => void;
  /** bumps when the timeline is edited */
  version: number;
}

export interface PlaybackOptions {
  /** the <audio> element to play recordings through; players can share one */
  audioRef?: RefObject<HTMLAudioElement | null>;
  /** The recording that goes with this timeline. While there is one, it is the
   *  clock; without it the timeline runs on its own. */
  audioSrc?: string | null;
  /** There is a recording, but it's still being fetched: hold until it's here. */
  audioPending?: boolean;
  muted?: boolean;
  /** what to do when the browser wants a tap before it allows sound */
  whenRefused?: WhenRefused;
}

/**
 * Play a timeline. Given a recording, the <audio> element is the clock, so the
 * narration and the animation can't drift apart.
 *
 * Re-renders follow the playhead. Hand `state` to a <Picture> so that the scene
 * itself is only drawn again when something in it moves.
 */
export function usePlayback(
  timeline: TimelineLike,
  { audioRef, audioSrc, audioPending = false, muted = false, whenRefused = 'pause' }: PlaybackOptions = {},
): Playback {
  const [controller] = useState(() => new PlaybackController(timeline));
  const now = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

  // First, so that a scene swapped in along with it doesn't start without sound.
  useLayoutEffect(() => controller.setAwaiting(audioPending), [controller, audioPending]);

  useLayoutEffect(() => {
    controller.setTimeline(timeline);
    return timeline.subscribe(controller.refresh);
  }, [controller, timeline]);

  useLayoutEffect(() => controller.setMuted(muted), [controller, muted]);

  // Letting go in the cleanup matters when an element is shared: the player
  // giving it up lets go before the next one takes hold.
  useLayoutEffect(() => {
    const media = audioRef?.current;
    if (!media || !audioSrc) return;
    const { href } = new URL(audioSrc, document.baseURI);
    if (media.src !== href) media.src = href;
    controller.setMedia(media, whenRefused);
    return () => controller.setMedia(null);
  }, [controller, audioRef, audioSrc, whenRefused]);

  useLayoutEffect(() => controller.dispose, [controller]);

  // A timeline that has only just been swapped in reaches the controller after
  // this render, and its scene can't draw another timeline's state.
  const current = now.timeline === timeline;
  const opening = useMemo(() => {
    if (current) return null;
    const state = timeline.sample(0);
    return { t: 0, duration: timeline.duration, state, captions: state.captions };
  }, [current, timeline]);
  const status = !current && now.status === 'ended' ? 'paused' : now.status;

  return {
    t: now.t,
    duration: now.duration,
    state: now.state,
    captions: now.captions,
    ...opening,
    status,
    playing: status === 'playing' || status === 'buffering',
    blocked: now.blocked,
    broken: now.broken,
    scrubbing: now.scrubbing,
    looping: now.looping,
    version: now.version,
    play: controller.play,
    pause: controller.pause,
    toggle: controller.toggle,
    seek: controller.seek,
    skip: controller.skip,
    beginScrub: controller.beginScrub,
    endScrub: controller.endScrub,
    allowSound: controller.allowSound,
    setLooping: controller.setLooping,
    stepBeat: controller.stepBeat,
  };
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}
