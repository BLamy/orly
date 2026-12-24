import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { assetUrl } from '../library/shared';
import { Timeline, fitToNarration, usePlayback } from '../viz/core';
import type { Playback, PlaybackOptions, SceneState, TimelineLike } from '../viz/core';
import { VIZ_SCENES, type VizSceneEntry } from '../viz/scenes';
import type { ChapterV3, ManifestV3 } from './BookPlayer';
import { holdRecording, useRecording } from './recording';

/**
 * Playing chapters. The book page and the Browse feed both go through here, so
 * they agree on how a scene lines up with its narration.
 */

/** A chapter's scene on its recording's clock, ready to draw. */
export interface ChapterScene {
  timeline: TimelineLike;
  draw: (s: SceneState) => ReactNode;
}

export interface ChapterPlayback {
  /** null until it has loaded */
  scene: ChapterScene | null;
  /** there is no such scene, or it wouldn't load */
  failed: boolean;
  /** what the <audio> element plays from, once the recording is here */
  recording: string | null;
  pb: Playback;
}

/** On until the scene is here. Pressing play on it waits for one. */
const NOTHING_YET = new Timeline();

/** Scenes that have loaded. A chapter fetched ahead of time starts from here
 *  without a blank frame in between. */
const loadedScenes = new Map<string, VizSceneEntry>();

async function loadScene(slug: string): Promise<VizSceneEntry> {
  const known = loadedScenes.get(slug);
  if (known) return known;
  const load = VIZ_SCENES[slug];
  if (!load) throw new Error(`unknown scene “${slug}”`);
  const entry = await load();
  loadedScenes.set(slug, entry);
  return entry;
}

/** A scene from the registry: undefined while it loads (or when none was asked
 *  for), null when it can't be. */
export function useScene(slug?: string): VizSceneEntry | null | undefined {
  const [result, setResult] = useState<{ slug: string; entry: VizSceneEntry | null }>();
  useEffect(() => {
    if (!slug) return;
    let alive = true;
    const settle = (entry: VizSceneEntry | null) => alive && setResult({ slug, entry });
    loadScene(slug).then(settle, (error) => {
      console.warn('[player]', error);
      settle(null);
    });
    return () => {
      alive = false;
    };
  }, [slug]);

  if (!slug) return undefined;
  // `result` can still be about the scene before this one.
  return loadedScenes.get(slug) ?? (result?.slug === slug ? result.entry : undefined);
}

function useChapterScene(chapter?: ChapterV3): { scene: ChapterScene | null; failed: boolean } {
  const entry = useScene(chapter?.scene);
  const { cues, duration } = chapter ?? {};
  const scene = useMemo<ChapterScene | null>(() => {
    if (!entry) return null;
    const { tl } = entry.buildScene();
    const { Render } = entry;
    return {
      timeline: cues?.length || duration ? fitToNarration(tl, { cues, duration }) : tl,
      draw: (s) => <Render s={s} />,
    };
  }, [entry, cues, duration]);

  return { scene, failed: entry === null };
}

/** A chapter playing against its narration, however its scene and its recording
 *  are loading. */
export function useChapter(
  chapter?: ChapterV3,
  { audioSrc = null, ...options }: Omit<PlaybackOptions, 'audioPending'> = {},
): ChapterPlayback {
  const { scene, failed } = useChapterScene(chapter);
  const recording = useRecording(audioSrc);
  const pb = usePlayback(scene?.timeline ?? NOTHING_YET, {
    ...options,
    audioSrc: recording.src,
    audioPending: recording.pending,
  });
  return { scene, failed, recording: recording.src, pb };
}

/** Where a chapter's recording lives, or null when it has none. */
export const narrationUrl = (book: string, chapter?: ChapterV3): string | null =>
  chapter?.audio ? assetUrl(`generated/${book}/${chapter.audio}`) : null;

/** Fetch what a chapter needs before it's asked for. */
export function usePreload({ scene, audio }: { scene?: string; audio?: string | null }): void {
  useEffect(() => {
    if (scene) loadScene(scene).catch(() => {});
  }, [scene]);
  useEffect(() => (audio ? holdRecording(audio).release : undefined), [audio]);
}

/** Seconds from the end of a chapter at which to fetch the next one's voice. */
const FETCH_NEXT_S = 15;

/**
 * Play a whole book, one chapter after the other and round again, for as long
 * as `running` is true.
 */
export function useReel(
  book: string,
  running: boolean,
  { withSound, ...options }: Omit<PlaybackOptions, 'audioSrc' | 'audioPending'> & { withSound: boolean },
) {
  // null when the book wouldn't load
  const [chapters, setChapters] = useState<ChapterV3[] | null>([]);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    let alive = true;
    fetch(assetUrl(`generated/${book}/manifest.json`))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((m: ManifestV3) => alive && setChapters(m.chapters))
      .catch((error) => {
        console.warn('[player]', error);
        if (alive) setChapters(null);
      });
    return () => {
      alive = false;
    };
  }, [book]);

  const count = chapters?.length ?? 0;
  const chapter = chapters?.[index];
  const audioUrl = narrationUrl(book, chapter);
  const { scene, failed, pb } = useChapter(chapter, {
    ...options,
    audioSrc: withSound ? audioUrl : null,
  });
  const next = running ? chapters?.[(index + 1) % count] : undefined;
  usePreload({
    scene: next?.scene,
    audio: withSound && pb.t > 0 && pb.duration - pb.t < FETCH_NEXT_S ? narrationUrl(book, next) : null,
  });

  // Before the browser paints, so one chapter runs into the next without a
  // frame that looks paused in between.
  const { status, play, pause } = pb;
  useLayoutEffect(() => {
    if (running) void play();
    else pause();
  }, [running, index, play, pause]);
  useLayoutEffect(() => {
    if (status !== 'ended') return;
    if (count > 1) setIndex((i) => (i + 1) % count);
    else void play();
  }, [status, count, play]);

  return { count, chapter, index, audioUrl, scene, failed: failed || !chapters, pb };
}
