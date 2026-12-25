import { composeVhs, drawVhsSpine, type VhsSpec } from './vhs';

// Compose an O'Reilly-style book cover onto a canvas: white field, a colored
// "O'REILLY" banner, a colored title block (title + rule + subtitle), the
// generated animal engraving in the lower-right, and the author line. Publisher
// is always O'Reilly; author defaults to Brett Lamy.

export interface BookMeta {
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  role: string;
  color: string; // banner/title-block hue
  animal: string; // path to the engraving png
  href: string;
  series?: string; // books sharing a series name are grouped on the shelf
  seriesOrder?: number; // order within the series
  chapters?: { number?: number; title: string; duration?: number }[];
  createdAt?: string; // ISO timestamp, used for the "Recently Added" shelf
  paperDate?: string; // Daily Papers: the day it was the paper of the day (YYYY-MM-DD)
  hidden?: boolean; // unlisted: absent from every shelf surface, URL-only
  kind?: 'book' | 'film'; // films are VHS tapes on the shelf (library/vhs.ts), not O'RLY books
  vhs?: VhsSpec; // film sleeve details (subject banner, theme, clip-art)
  runtime?: number; // film runtime in seconds
}

// A colourful O'Reilly-ish palette (assign per book for a varied shelf).
export const PALETTE = [
  '#d6202b', '#1f6fb2', '#3a8b3a', '#e07b1a', '#6a3f9e',
  '#198a8a', '#b0277a', '#c79100', '#41607f', '#a01f3c',
];

export function colorForSlug(slug: string): string {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Helvetica Neue', Arial, sans-serif";
const PAPER = '#fbfbf9';

function fitOneLine(
  ctx: CanvasRenderingContext2D, text: string, maxW: number,
  family: string, weight: string, startPx: number, minPx: number,
): number {
  let size = startPx;
  for (; size > minPx; size -= 1) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) break;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** The title on one line, or on two of much the same length if one would be too small. */
function fitTitle(ctx: CanvasRenderingContext2D, title: string, maxW: number, H: number): { size: number; lines: string[] } {
  const oneLine = fitOneLine(ctx, title, maxW, SERIF, '400', Math.round(H * 0.13), Math.round(H * 0.05));
  const longest = (lines: string[]) => Math.max(...lines.map((line) => ctx.measureText(line).width));
  if (longest([title]) <= maxW) return { size: oneLine, lines: [title] };
  const words = title.split(/\s+/);
  let lines = [title];
  for (let i = 1; i < words.length; i++) {
    const broken = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    if (longest(broken) < longest(lines)) lines = broken;
  }
  return { size: Math.min(Math.round(H * 0.068), Math.floor((oneLine * maxW) / longest(lines))), lines };
}

/** Where the drawing is in an engraving. They come with uneven blank margins. */
function inkBounds(img: HTMLImageElement): { x: number; y: number; w: number; h: number } {
  const w = img.naturalWidth, h = img.naturalHeight;
  const n = 256;
  const canvas = document.createElement('canvas');
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, n, n);
  ctx.drawImage(img, 0, 0, n, n);
  const { data } = ctx.getImageData(0, 0, n, n);
  let left = n, top = n, right = -1, bottom = -1;
  for (let i = 0; i < n * n; i++) {
    if (Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 215) continue; // paper
    const x = i % n, y = Math.floor(i / n);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right < left) return { x: 0, y: 0, w, h };
  // a little to spare, for the tips of whiskers
  left = Math.max(0, left - 2);
  top = Math.max(0, top - 2);
  right = Math.min(n, right + 3);
  bottom = Math.min(n, bottom + 3);
  return { x: (left / n) * w, y: (top / n) * h, w: ((right - left) / n) * w, h: ((bottom - top) / n) * h };
}

export function drawCover(
  ctx: CanvasRenderingContext2D, W: number, H: number, b: BookMeta,
  animal: HTMLImageElement | null,
) {
  const color = b.color || '#d6202b';

  // field
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // top "O'REILLY" banner
  const bannerH = Math.round(H * 0.05);
  const bannerY = Math.round(H * 0.028);
  const bannerX = Math.round(W * 0.06);
  // Parody publisher — "O'RLY", never the real "O'Reilly".
  ctx.font = `800 ${Math.round(bannerH * 0.62)}px ${SANS}`;
  const orW = ctx.measureText("O'RLY").width;
  const bannerW = orW + bannerH * 1.3;
  ctx.fillStyle = color;
  ctx.fillRect(bannerX, bannerY, bannerW, bannerH);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText("O'RLY", bannerX + bannerH * 0.42, bannerY + bannerH * 0.56);
  ctx.font = `800 ${Math.round(bannerH * 0.5)}px ${SANS}`;
  ctx.fillText('?', bannerX + bannerH * 0.42 + orW + bannerH * 0.12, bannerY + bannerH * 0.56);

  // title block
  const padX = W * 0.045;
  const blockX = Math.round(W * 0.06);
  const blockW = Math.round(W * 0.8);
  const blockTop = Math.round(H * 0.135);
  const innerW = blockW - padX * 2;

  const { size: titleSize, lines: titleLines } = fitTitle(ctx, b.title, innerW, H);
  ctx.font = `600 ${Math.round(H * 0.022)}px ${SANS}`;
  const subLines = wrapLines(ctx, b.subtitle.toUpperCase(), innerW).slice(0, 3);
  const subSize = Math.round(H * 0.022);
  const subLineH = subSize * 1.32;

  const titleLeading = titleSize * 1.12;
  const titleH = titleSize * 1.02 + (titleLines.length - 1) * titleLeading;
  const ruleGap = H * 0.022;
  const subTop = ruleGap + H * 0.02;
  const blockH = Math.round(H * 0.05 + titleH + subTop + subLines.length * subLineH + H * 0.03);

  ctx.fillStyle = color;
  ctx.fillRect(blockX, blockTop, blockW, blockH);

  // title
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `400 ${titleSize}px ${SERIF}`;
  let titleBaseline = blockTop + H * 0.05 + titleSize * 0.82;
  titleLines.forEach((line, i) => {
    if (i) titleBaseline += titleLeading;
    ctx.fillText(line, blockX + padX, titleBaseline);
  });

  // thin rule
  const ruleY = titleBaseline + ruleGap;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, H * 0.0015);
  ctx.beginPath();
  ctx.moveTo(blockX + padX, ruleY);
  ctx.lineTo(blockX + blockW - padX, ruleY);
  ctx.stroke();

  // subtitle
  ctx.font = `600 ${subSize}px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  let sy = ruleY + subTop + subSize;
  for (const line of subLines) {
    ctx.fillText(line, blockX + padX, sy);
    sy += subLineH;
  }

  // animal engraving, bottom-right: as large as fits between the title and the author
  if (animal && animal.complete && animal.naturalWidth) {
    const ink = inkBounds(animal);
    const top = blockTop + blockH + H * 0.02, bottom = H * 0.9;
    const scale = Math.min((W * 0.89) / ink.w, (bottom - top) / ink.h);
    const dw = Math.round(ink.w * scale), dh = Math.round(ink.h * scale);
    const x = Math.round(W * 0.955) - dw, y = Math.round(bottom) - dh;
    ctx.drawImage(animal, ink.x, ink.y, ink.w, ink.h, x, y, dw, dh);
    // Its paper is seldom quite white. Bring it up to white, then to the colour of the
    // cover, so that its edges don't show.
    for (const [blend, tint] of [['color-dodge', '#121212'], ['multiply', PAPER]] as const) {
      ctx.globalCompositeOperation = blend;
      ctx.fillStyle = tint;
      ctx.fillRect(x, y, dw, dh);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // author, under it
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1a1a1a';
  const nameSize = Math.round(H * 0.03);
  ctx.font = `400 ${nameSize}px ${SERIF}`;
  ctx.fillText(b.author, W - W * 0.045, H - H * 0.06);
  ctx.font = `700 ${Math.round(H * 0.016)}px ${SANS}`;
  ctx.fillStyle = '#444';
  ctx.fillText(b.role, W - W * 0.045, H - H * 0.035);
}

// A book spine in the same visual language as the cover: white field, colored
// band at head and tail, the parody "O'RLY?" mark in the head band, the title
// running down the spine, and the series number (if any) near the tail.
export function drawSpine(
  ctx: CanvasRenderingContext2D, W: number, H: number, b: BookMeta,
  seriesIndex?: number,
) {
  if (b.kind === 'film') return drawVhsSpine(ctx, W, H, b);
  const color = b.color || '#d6202b';

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // head band with the parody mark
  const headH = Math.round(H * 0.085);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, headH);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(W * 0.26)}px ${SANS}`;
  ctx.fillText("O'RLY?", W / 2, headH * 0.54);

  // tail band
  const tailH = Math.round(H * 0.03);
  ctx.fillStyle = color;
  ctx.fillRect(0, H - tailH, W, tailH);

  // series number near the tail
  let tailTop = H - tailH;
  if (seriesIndex) {
    ctx.fillStyle = color;
    ctx.font = `800 ${Math.round(W * 0.3)}px ${SANS}`;
    ctx.fillText(String(seriesIndex), W / 2, H - tailH - W * 0.34);
    tailTop = H - tailH - W * 0.62;
  }

  // title down the spine (reads top → bottom)
  ctx.save();
  ctx.translate(W / 2, headH + H * 0.025);
  ctx.rotate(Math.PI / 2);
  const maxLen = tailTop - headH - H * 0.05;
  const size = fitOneLine(ctx, b.title, maxLen, SERIF, '600', Math.round(W * 0.42), Math.round(W * 0.17));
  ctx.font = `600 ${size}px ${SERIF}`;
  ctx.fillStyle = '#211c14';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.title, 0, 0);
  ctx.restore();

  roundSpine(ctx, W, H);
}

/** Lights a finished spine from the upper left, so it reads as the back of a bound book
 *  and not as a flat label: a lit left shoulder, a shaded right one, and a little less
 *  light at the head, under the shelf above. */
function roundSpine(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const across = ctx.createLinearGradient(0, 0, W, 0);
  across.addColorStop(0, 'rgba(46, 26, 8, 0.30)');
  across.addColorStop(0.035, 'rgba(46, 26, 8, 0.10)');
  across.addColorStop(0.14, 'rgba(46, 26, 8, 0)');
  across.addColorStop(0.6, 'rgba(46, 26, 8, 0.02)');
  across.addColorStop(0.88, 'rgba(46, 26, 8, 0.16)');
  across.addColorStop(1, 'rgba(46, 26, 8, 0.42)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, W, H);
  const glint = ctx.createLinearGradient(0, 0, W * 0.34, 0);
  glint.addColorStop(0.1, 'rgba(255, 255, 255, 0)');
  glint.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
  glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glint;
  ctx.fillRect(0, 0, W * 0.34, H);
  const down = ctx.createLinearGradient(0, 0, 0, H);
  down.addColorStop(0, 'rgba(40, 22, 8, 0.20)');
  down.addColorStop(0.16, 'rgba(40, 22, 8, 0.03)');
  down.addColorStop(0.8, 'rgba(40, 22, 8, 0)');
  down.addColorStop(1, 'rgba(40, 22, 8, 0.09)');
  ctx.fillStyle = down;
  ctx.fillRect(0, 0, W, H);
}

const bench = document.createElement('canvas');

/** Puts a finished cover in `canvas`, at the size the page gives it. Covers are drawn several
 *  times larger than most places show them, and scaling down that far in one step skips pixels
 *  and leaves the lettering ragged. So it goes down by halves first. */
export function showCover(canvas: HTMLCanvasElement | null, cover: HTMLCanvasElement) {
  const ctx = canvas?.getContext('2d');
  const half = bench.getContext('2d');
  if (!canvas || !ctx || !half) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
  let from = cover;
  let { width, height } = cover;
  while (width >= canvas.width * 2) {
    if (from === cover) {
      bench.width = width / 2;
      bench.height = height / 2;
    }
    half.globalCompositeOperation = 'copy';
    half.drawImage(from, 0, 0, width, height, 0, 0, width / 2, height / 2);
    from = bench;
    width /= 2;
    height /= 2;
  }
  ctx.drawImage(from, 0, 0, width, height, 0, 0, canvas.width, canvas.height);
}

// Shared composed-cover cache: composing a 600×800 cover (image decode + text
// layout) is the expensive part, so do it once per slug across every view.
const COVER_CACHE = new Map<string, Promise<HTMLCanvasElement>>();

export function composeCover(
  b: BookMeta, W: number, H: number, animalUrl: string | null,
): Promise<HTMLCanvasElement> {
  const hit = COVER_CACHE.get(b.slug);
  if (hit) return hit;
  if (b.kind === 'film') {
    // a film's "cover" is its VHS clamshell front (the sleeve art, not the animal)
    const v = composeVhs(b, W, H, b.vhs?.art ?? null);
    COVER_CACHE.set(b.slug, v);
    return v;
  }
  const p = new Promise<HTMLCanvasElement>((resolve) => {
    const cover = document.createElement('canvas');
    cover.width = W;
    cover.height = H;
    const ctx = cover.getContext('2d');
    if (!ctx) return resolve(cover);
    const finish = (img: HTMLImageElement | null) => {
      drawCover(ctx, W, H, b, img);
      resolve(cover);
    };
    if (!animalUrl) return finish(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = animalUrl;
  });
  COVER_CACHE.set(b.slug, p);
  return p;
}
