// The books and tapes that stand in the desktop bookcase.
import { useEffect, useRef, useState } from 'react';
import { composeCover, drawSpine, showCover, type BookMeta } from './cover';
import { DownloadButton } from './DownloadButton';
import { assetUrl, openBook, resolveAnimal, useLazyVisible } from './shared';
import { composeVhs, VHS_ASPECT, VHS_SPINE_RATIO } from './vhs';

const COVER_W = 600;
const COVER_H = 800;

/** CSS pixels; canvases are drawn at up to twice this. Matches .lib-book and .lib-tape in library.css. */
interface Size {
  height: number;
  face: number;
  spine: number;
}
export const BOOK: Size = { height: 288, face: 216, spine: 48 };
const TAPE_H = 236;
const TAPE: Size = {
  height: TAPE_H,
  face: Math.round(TAPE_H * VHS_ASPECT),
  spine: Math.round(TAPE_H * VHS_SPINE_RATIO) + 4,
};

function paint(canvas: HTMLCanvasElement | null, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw(ctx);
}

function coverOf(book: BookMeta): Promise<HTMLCanvasElement> {
  const animal = resolveAnimal(book);
  return composeCover(book, COVER_W, COVER_H, animal ? assetUrl(animal) : null);
}

const hint = (book: BookMeta) => (book.subtitle ? `${book.title} — ${book.subtitle}` : book.title);

/** One book standing cover out, for a group small enough to show that way. */
export function FrontBook({ book }: { book: BookMeta }) {
  const rootRef = useRef<HTMLButtonElement | null>(null);
  const faceRef = useRef<HTMLCanvasElement | null>(null);
  const visible = useLazyVisible(rootRef);

  useEffect(() => {
    if (!visible) return;
    let dead = false;
    void coverOf(book).then((cover) => {
      if (!dead) showCover(faceRef.current, cover);
    });
    return () => {
      dead = true;
    };
  }, [visible, book]);

  return (
    <button ref={rootRef} className="lib-front" onClick={() => openBook(book)} aria-label={`Open ${book.title}`} title={hint(book)}>
      <canvas ref={faceRef} className="lib-front-canvas" style={{ width: BOOK.face, height: BOOK.height }} />
      <DownloadButton slug={book.slug} />
    </button>
  );
}

/** Which book in a group is showing its cover: the one under the pointer or the one with
 *  keyboard focus, whichever was used last. One answer for the whole group, so two covers
 *  never open at once. */
export function useTurned() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  // From a keystroke until the pointer moves again. Books that glide past a pointer lying
  // still aren't being pointed at.
  const pointerRests = useRef(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const settle = (n: number | null, wait: number) => {
    window.clearTimeout(timer.current);
    if (wait) timer.current = window.setTimeout(() => setHovered(n), wait);
    else setHovered(n);
  };
  return {
    turned: hovered ?? focused,
    /** What book `n` needs to report to this group. */
    book: (n: number): TurnEvents => ({
      // Hover intent: a short delay, so sweeping the pointer along the shelf doesn't ripple every
      // book, and the same on the way out: while a neighbour glides into place the pointer can
      // cross a seam for a frame or two, and closing on that would read as a flicker.
      onHover: (on) => {
        if (!pointerRests.current) settle(on ? n : null, 55);
      },
      onMove: () => {
        if (!pointerRests.current) return;
        pointerRests.current = false;
        settle(n, 55);
      },
      onTap: () => settle(n, 0),
      onFocus: (on) => {
        if (on) {
          pointerRests.current = true;
          settle(null, 0);
        }
        setFocused((now) => (on ? n : now === n ? null : now));
      },
    }),
  };
}

/** Which way book `n` moves for the one that is turned, if both are among the `count` books
 *  from `first` on. An open book goes left with the ones before it: its cover opens to the right. */
export function partFor(n: number, turned: number | null, first: number, count: number): 'left' | 'right' | undefined {
  if (turned === null || turned < first || turned >= first + count) return undefined;
  return n > turned ? 'right' : 'left';
}

export interface TurnEvents {
  onHover: (on: boolean) => void;
  /** The pointer moved while over this book. */
  onMove: () => void;
  /** Touch has no hover: the first tap shows the cover, the next one opens the book. */
  onTap: () => void;
  onFocus: (on: boolean) => void;
}

/** One book (or a film, as a VHS tape) standing spine out. Turned, it shows its cover: two
 *  canvas planes joined at the hinge and moved by one CSS transition, so nothing is
 *  redrawn on the way. */
export function SpineBook({
  book,
  seriesIndex,
  open,
  parts,
  onHover,
  onMove,
  onTap,
  onFocus,
}: TurnEvents & {
  book: BookMeta;
  seriesIndex?: number;
  open: boolean;
  /** The way it moves to make room for a cover, its own or a neighbour's (partFor). */
  parts?: 'left' | 'right';
}) {
  const rootRef = useRef<HTMLButtonElement | null>(null);
  const faceRef = useRef<HTMLCanvasElement | null>(null);
  const spineRef = useRef<HTMLCanvasElement | null>(null);
  const touch = useRef(false);
  const visible = useLazyVisible(rootRef);
  const tape = book.kind === 'film';
  const size = tape ? TAPE : BOOK;

  useEffect(() => {
    if (!visible) return;
    let dead = false;
    const spine = () => paint(spineRef.current, size.spine, size.height, (ctx) => drawSpine(ctx, size.spine, size.height, book, seriesIndex));
    // a tape's lettering is ready once its case is drawn; a book's spine needs nothing loaded
    if (!tape) spine();
    void (tape ? composeVhs(book, size.face * 2, size.height * 2, book.vhs?.art ?? null) : coverOf(book)).then((cover) => {
      if (dead) return;
      if (tape) spine();
      showCover(faceRef.current, cover);
    });
    return () => {
      dead = true;
    };
  }, [visible, book, seriesIndex, size, tape]);

  return (
    <button
      ref={rootRef}
      className={`lib-book${tape ? ' lib-tape' : ''}${open ? ' is-open' : ''}${parts ? ` parts-${parts}` : ''}`}
      onPointerEnter={(e) => { if (e.pointerType !== 'touch') onHover(true); }}
      onPointerLeave={(e) => { if (e.pointerType !== 'touch') onHover(false); }}
      onPointerMove={(e) => { if (e.pointerType !== 'touch') onMove(); }}
      onPointerDown={(e) => { touch.current = e.pointerType === 'touch'; }}
      onClick={() => {
        if (touch.current && !open) onTap();
        else openBook(book);
        touch.current = false;
      }}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) onFocus(true); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) onFocus(false); }}
      aria-label={`${tape ? 'Play' : 'Open'} ${book.title}`}
      title={hint(book)}
    >
      <span className="lib-stage">
        <span className="lib-turn">
          <canvas ref={faceRef} className="lib-face lib-face-cover" style={{ width: size.face, height: size.height }} />
          <canvas ref={spineRef} className="lib-face lib-face-spine" style={{ width: size.spine, height: size.height }} />
        </span>
      </span>
      {!tape && <DownloadButton slug={book.slug} />}
    </button>
  );
}
