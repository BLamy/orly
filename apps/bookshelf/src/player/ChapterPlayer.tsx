import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CaptionText, type CaptionItem } from '../viz/core';
import { useVideoAnalytics } from '../analytics';
import { assetUrl } from '../library/shared';
import { fmtDur, type ChapterV3 } from './BookPlayer';
import { ChapterStage } from './ChapterStage';
import { PlayIcon, SoundIcon } from './icons';
import { useMusicBed } from './music-bed';
import { speechSupported, useSpokenCaption } from './speech';
import { narrationUrl, useChapter, usePreload } from './useChapter';

/** Closed-caption pill for the sampled caption envelope (crossfades on cue).
 *  A long caption is written in pieces: a narrow stage shows only the one that
 *  is being said (index.css), a wide one all of them. */
function CaptionPill({ c }: { c: CaptionItem }) {
  const { parts = [], part } = c;
  return (
    <div
      className="captions-pill"
      style={{ opacity: c.u, transform: `translateY(${(1 - c.u) * 8}px)` }}
    >
      {parts.length > 1 && !c.tex
        ? parts.map((text, i) => (
            <span key={i} className={i === part ? 'captions-part now' : 'captions-part'}>
              {text}{' '}
            </span>
          ))
        : <CaptionText c={c} />}
    </div>
  );
}

/** Seconds the finished picture stands alone before the end card comes in. */
const LAST_PICTURE_S = 1.6;
/** Seconds the end card counts down before the next chapter starts. */
const UP_NEXT_S = 5;
/** How far an arrow key moves the slider. */
const SEEK_STEP_S = 5;

/** Comes in over the bottom of the last picture once a chapter is over. Moves on by itself after a countdown. */
function EndCard({
  slug,
  chapter,
  next,
  onNext,
  onReplay,
  onExit,
}: {
  slug: string;
  chapter: ChapterV3;
  next?: ChapterV3;
  onNext?: () => void;
  onReplay: () => void;
  onExit: () => void;
}) {
  const [countdown, setCountdown] = useState(UP_NEXT_S);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShown(true), LAST_PICTURE_S * 1000);
    return () => clearTimeout(id);
  }, []);
  const counting = shown && !!onNext;
  useEffect(() => {
    if (!counting) return;
    const iv = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(iv);
  }, [counting]);
  useEffect(() => {
    if (countdown <= 0) onNext?.();
  }, [countdown, onNext]);
  usePreload({ scene: next?.scene, audio: narrationUrl(slug, next) });

  if (!shown) return null;
  return (
    <div className="bp-endcard" onClick={(e) => e.stopPropagation()}>
      <div>
        <div className="bp-end-eyebrow">{onNext ? 'Up next' : 'End of the book'}</div>
        <div className="bp-end-title">{next ? next.title : chapter.title}</div>
      </div>
      <div className="bp-end-actions">
        {onNext && (
          <button className="bp-end-go" onClick={onNext}>
            Play now →
          </button>
        )}
        <button className="bp-end-alt" onClick={onReplay}>
          Replay
        </button>
        <button className="bp-end-alt" onClick={onExit}>
          Home
        </button>
      </div>
      {onNext && (
        <div className="bp-end-countbar">
          <span style={{ width: `${(1 - countdown / UP_NEXT_S) * 100}%` }} />
        </div>
      )}
    </div>
  );
}

/**
 * One chapter = one authored viz scene + one narration MP3.
 *
 * The MP3 is the playback clock and the scene is fitted to it (see
 * useChapter), so narration and animation can never drift. If the MP3 is
 * missing or breaks, the scene runs on its own clock and the browser's voice
 * reads the captions out.
 *
 * Give the same player the next chapter; don't mount a new one. Browsers allow
 * sound per <audio> element, and Safari would refuse to play a fresh one until
 * the next click.
 */
export function ChapterPlayer({
  slug,
  chapter,
  bookTitle,
  index,
  count,
  next,
  onPrev,
  onNext,
  onExit,
}: {
  /** the book, as in public/generated/<slug>/ */
  slug: string;
  chapter: ChapterV3;
  bookTitle: string;
  index: number;
  count: number;
  /** the chapter after this one */
  next?: ChapterV3;
  onPrev?: () => void;
  onNext?: () => void;
  onExit: () => void;
}) {
  /** the recording that wouldn't play, if any */
  const [brokenAudio, setBrokenAudio] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  // Closed captions: on by default, sticky across chapters/sessions.
  const [ccOn, setCcOn] = useState(() => {
    try {
      return localStorage.getItem('orly-cc') !== 'off';
    } catch {
      return true;
    }
  });
  const toggleCc = () =>
    setCcOn((v) => {
      try {
        localStorage.setItem('orly-cc', v ? 'off' : 'on');
      } catch { /* private mode — session-only */ }
      return !v;
    });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seekRef = useRef<HTMLInputElement | null>(null);
  const audioUrl = narrationUrl(slug, chapter);
  const narrated = !!audioUrl && audioUrl !== brokenAudio;
  const { scene, failed, recording, pb } = useChapter(chapter, {
    audioRef,
    audioSrc: narrated ? audioUrl : null,
    muted,
  });
  const { play, toggle, skip, broken } = pb;
  const ended = pb.status === 'ended';
  // Without `recording`, it's the chapter before that was broken.
  useEffect(() => {
    if (broken && recording) setBrokenAudio(audioUrl);
  }, [broken, recording, audioUrl]);
  // optional Strudel music (generator/book-score.mjs), mirrored off the narration
  const { music } = chapter;
  useMusicBed(audioRef, music ? assetUrl(`generated/${slug}/${music.audio}`) : null, {
    gain: music?.gain,
    muted,
    enabled: narrated,
  });

  // Autoplay (the chapter click is the user gesture). If the browser disagrees
  // the player comes back paused, showing the big play button.
  useLayoutEffect(() => void play(), [play, chapter]);

  useVideoAnalytics({
    contentId: `${slug}/${chapter.number}`,
    title: `${bookTitle} — ${chapter.title}`,
    duration: chapter.duration || pb.duration,
    currentTime: pb.t,
    playing: pb.status === 'playing',
    ended,
    source: 'chapter_player',
  });

  // Only ONE caption line on screen at a time, like real closed captions:
  // where two overlap, show the one that started last.
  const caption = pb.captions.at(-1);

  // No recorded narration → speak the captions with the browser's best voice.
  const speechNarration = !narrated && speechSupported();
  useSpokenCaption({
    text: caption?.text ?? null,
    enabled: speechNarration && pb.status === 'playing' && !muted,
  });

  // Keyboard: space play/pause, ←/→ chapters (or through this one, from the
  // slider), Esc back to the menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Browser shortcuts, and keys a video in the blog post has dealt with.
      // (Escape is ours even so: the phone drawer claims it, then does nothing.)
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.defaultPrevented && e.key !== 'Escape') return;
      const onSlider = e.target === seekRef.current;
      if (e.target instanceof HTMLInputElement && !onSlider) return;
      switch (e.key) {
        case ' ':
          toggle();
          break;
        case 'ArrowLeft':
          if (onSlider) skip(-SEEK_STEP_S);
          else onPrev?.();
          break;
        case 'ArrowRight':
          if (onSlider) skip(SEEK_STEP_S);
          else onNext?.();
          break;
        case 'Escape':
          onExit();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, skip, onPrev, onNext, onExit]);

  // The recording's length is known before the scene has loaded.
  const seekMax = pb.duration || chapter.duration || 0.001;
  const soundAvailable = narrated || speechNarration;

  return (
    <div className="bp-player">
      <header className="bp-topbar">
        <button className="bp-chip bp-home" onClick={onExit}>
          ← Home
        </button>
        <div className="bp-topbar-title">
          <span className="bp-topbar-book">{bookTitle}</span>
          <span className="bp-topbar-chapter">
            <b>{String(chapter.number).padStart(2, '0')}</b> {chapter.title}
          </span>
        </div>
        <span className="bp-topbar-count">
          {index + 1} / {count}
        </span>
      </header>

      <div className="bp-stagewrap" onClick={() => scene && !ended && toggle()}>
        {failed ? (
          <div className="bp-stage-msg">This chapter’s scene isn’t available.</div>
        ) : !scene ? (
          <div className="bp-spinner" role="status" aria-label="Loading animation" />
        ) : (
          <div className="bp-stage">
            <ChapterStage scene={scene} pb={pb} label={`${bookTitle}: ${chapter.title}`} />
            {ccOn && caption && (
              <div className="captions" aria-live="polite">
                <CaptionPill key={caption.id} c={caption} />
              </div>
            )}
            {!pb.playing && !ended && !pb.scrubbing && (
              <div className="bp-bigplay" aria-hidden>
                <PlayIcon playing={false} />
              </div>
            )}
            {ended && (
              <EndCard
                slug={slug}
                chapter={chapter}
                next={next}
                onNext={onNext}
                onReplay={() => void play()}
                onExit={onExit}
              />
            )}
          </div>
        )}
      </div>

      <footer className="bp-controls">
        <input
          ref={seekRef}
          className="bp-seek"
          type="range"
          min={0}
          max={seekMax}
          step={0.05}
          value={Math.min(pb.t, seekMax)}
          onChange={(e) => pb.seek(Number(e.target.value))}
          onPointerDown={pb.beginScrub}
          onPointerUp={(e) => {
            pb.endScrub();
            // After a drag the arrow keys go back to changing chapter.
            e.currentTarget.blur();
          }}
          onPointerCancel={pb.endScrub}
          aria-label="Seek"
        />
        <div className="bp-controls-row">
          <div className="bp-controls-left">
            <button className="bp-btn" onClick={onPrev} disabled={!onPrev} aria-label="Previous chapter">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
                <path d="M6 5h2v14H6zM20 5l-11 7 11 7z" />
              </svg>
            </button>
            <button className="bp-btn bp-play" onClick={toggle} aria-label={pb.playing ? 'Pause' : 'Play'}>
              <PlayIcon playing={pb.playing} />
            </button>
            <button className="bp-btn" onClick={onNext} disabled={!onNext} aria-label="Next chapter">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
                <path d="M16 5h2v14h-2zM4 5l11 7-11 7z" />
              </svg>
            </button>
            <span className="bp-time">
              {fmtDur(pb.t) || '0:00'}
              <em> / {fmtDur(seekMax) || '0:00'}</em>
            </span>
          </div>
          <div className="bp-controls-right">
            <button
              className={`bp-btn bp-cc${ccOn ? ' on' : ''}`}
              onClick={toggleCc}
              title={ccOn ? 'Hide captions' : 'Show captions'}
              aria-label={ccOn ? 'Hide closed captions' : 'Show closed captions'}
              aria-pressed={ccOn}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
                <path d="M10.5 10.2a2.4 2.4 0 1 0 0 3.6M17 10.2a2.4 2.4 0 1 0 0 3.6" strokeLinecap="round" />
              </svg>
            </button>
            <button
              className={`bp-btn${muted || !soundAvailable ? '' : ' on'}`}
              onClick={() => setMuted((m) => !m)}
              disabled={!soundAvailable}
              title={soundAvailable ? (muted ? 'Unmute' : 'Mute') : 'No narration audio'}
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              <SoundIcon on={!muted && soundAvailable} />
            </button>
          </div>
        </div>
      </footer>

      {audioUrl && (
        // useChapter points it at the recording
        <audio ref={audioRef} preload="auto" />
      )}
    </div>
  );
}
