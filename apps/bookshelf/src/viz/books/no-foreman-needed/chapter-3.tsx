// No Foreman Needed, chapter 3: one corkboard of notes; claims go stale and mislead, the fixed-size team keeps finding
// them, SMAT edits them in place; then what each part buys on FFmpeg, drawn to scale.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { AMBER, CREAM, FONT, INK, Label, Note, QUIET, RUST, Shade, Worker, clamp, lerp, mix, span } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const R = (t: number, at: number, dur: number, e: (u: number) => number = ease.move) => e(clamp((t - at) / dur));
const SH = 'no-foreman-needed-3-shade';

// ── the board, on the left; numbers live in the column on the right
const BOARD = { x: 90, y: 66, w: 760, h: 440 };
const COL = 1052;
const cx = (c: number) => BOARD.x + 95 + 190 * c;
const cy = (r: number) => BOARD.y + 76 + 144 * r;
const CW = 140;
const CH = 96;

const T = {
  board: 0,
  notes: voice.on(0, 'short notes'),
  post: voice.on(0, 'post'),
  search: voice.on(0, 'search'),
  claim: voice.on(1, 'claim a job'),
  deal: voice.on(1, 'record a deal'),
  find: voice.on(1, 'share a finding'),
  says: voice.on(1, 'A claim says'),
  stale: voice.on(2, 'go stale'),
  readers: voice.on(2, 'readers'),
  misled: voice.on(2, 'can be misled'),
  shift: voice.on(2, 'shift'),
  finish: voice.on(2, 'finish'),
  oldClaims: voice.on(3, 'old claims'),
  searchable: voice.on(3, 'stayed searchable'),
  found: voice.on(3, 'found'),
  n484: voice.after(3, 'eighty-four'),
  smat: voice.at(4),
  edit: voice.on(4, 'edit'),
  rewrites: voice.on(4, 'rewrites'),
  withdraws: voice.on(4, 'withdraws'),
  never: voice.on(5, 'never retrieved'),
  pct: voice.on(5, 'two to seven'),
  own: voice.on(6, 'edit its own'),
  cant: voice.on(6, "can't stop"),
  staleNote: voice.on(6, 'stale note'),
  reprocess: voice.on(6, 'reprocess'),
  costsMore: voice.on(6, 'costs more'),
  costsEnd: voice.after(6, 'costs more'),
  fix: voice.on(7, 'fix'),
  later: voice.on(7, 'Every later search'),
  latest: voice.on(7, 'latest version'),
  oneFix: voice.on(7, 'one correction'),
  everyReader: voice.on(7, 'every later reader'),
  buys: voice.at(8),
  whatEach: voice.on(8, 'what each part buys'),
  ffmpeg: voice.on(8, 'FFmpeg'),
  fixedTeam: voice.on(8, 'fixed-size team'),
  tripled: voice.on(8, 'more than tripled'),
  two: voice.on(8, 'two more'),
  recruit: voice.on(9, 'recruit'),
  tripling: voice.on(9, 'tripling'),
  ten: voice.on(9, 'ten more'),
  add: voice.on(9, 'Add the board'),
  threeFour: voice.on(9, 'three to four points more'),
};

type Card = {
  x: number;
  y: number;
  rot: number;
  born: number;
  kind: 'lines' | 'claim' | 'deal' | 'find';
  text?: string;
  staleAt?: number;
  fixAt?: number;
  /** 'rewrite' edits it in place, 'withdraw' takes it down */
  fix?: 'rewrite' | 'withdraw';
  newText?: string;
  drop?: boolean;
};
const rot = mulberry32(31);
const tilt = () => (rot() - 0.5) * 7;
const CARDS: Card[] = [
  { x: cx(0), y: cy(0), rot: tilt(), born: T.notes, kind: 'claim', staleAt: T.stale, fixAt: T.withdraws + 0.7, fix: 'rewrite' },
  { x: cx(2), y: cy(0), rot: tilt(), born: T.notes + 0.15, kind: 'lines' },
  { x: cx(1), y: cy(1), rot: tilt(), born: T.notes + 0.3, kind: 'claim', staleAt: T.stale + 0.3, fixAt: T.withdraws + 1.0, fix: 'withdraw' },
  { x: cx(3), y: cy(2), rot: tilt(), born: T.notes + 0.45, kind: 'lines' },
  { x: cx(2), y: cy(1), rot: tilt(), born: T.post, kind: 'lines', drop: true },
  { x: cx(1), y: cy(0), rot: -2, born: T.claim, kind: 'claim', staleAt: T.stale + 0.6, fixAt: T.rewrites, fix: 'rewrite', drop: true },
  { x: cx(3), y: cy(0), rot: tilt(), born: T.deal, kind: 'deal', drop: true },
  { x: cx(0), y: cy(2), rot: tilt(), born: T.find, kind: 'find', drop: true },
  { x: cx(3), y: cy(1), rot: tilt(), born: T.notes + 0.6, kind: 'claim', staleAt: T.stale + 0.9, fixAt: T.withdraws, fix: 'withdraw' },
];
const AUDIO = 5;
const STALE_AGAIN = 4; // the note that goes stale in line 6 and is fixed on the board in line 7
// the fixed-size team's pile of outdated claims (line 3)
const PILE = Array.from({ length: 7 }, (_, i) => {
  const r = mulberry32(90 + i);
  const spots = [
    [cx(0) + 10, cy(1)],
    [cx(1) + 30, cy(2) - 10],
    [cx(2) - 10, cy(2) + 6],
    [cx(0) + 70, cy(1) + 40],
    [cx(2) + 80, cy(1) + 46],
    [cx(1) - 50, cy(2) + 34],
    [cx(3) - 40, cy(1) + 60],
  ];
  return { x: spots[i][0], y: spots[i][1], rot: (r() - 0.5) * 16, born: T.oldClaims + i * 0.18 };
});

// ── the chart (line 8 and 9), to scale: FFmpeg's hidden-test pass rate against dollars spent (Table 4), each line
// over its own real cost span, lowest spend to highest
const CH_X = (cost: number) => 180 + ((cost - 80) / 380) * 820;
// 14 px a point, from 18% at the axis to 54% at the top, using the stage's lower third: the board fixes' 3.7 points
// stand about a third as tall as recruiting's 9.8
const CH_Y = (pct: number) => 64 + (54 - pct) * 14;
const AXIS_Y = CH_Y(18);
type Run = { c0: number; c1: number; p0: number; p1: number };
const FIXED: Run = { c0: 132, c1: 428, p0: 22.62, p1: 24.96 };
const NOBOARD: Run = { c0: 118, c1: 388, p0: 37.59, p1: 47.35 };
const FULL: Run = { c0: 102, c1: 346, p0: 40.61, p1: 51.07 };
const FULLC = '#ffe6a8';
/** the run's line, drawn from its cheapest point up to fraction u */
function runPath(l: Run, u = 1) {
  const c = lerp(l.c0, l.c1, clamp(u));
  const p = lerp(l.p0, l.p1, clamp(u));
  return `M${CH_X(l.c0).toFixed(1)},${CH_Y(l.p0).toFixed(1)}L${CH_X(c).toFixed(1)},${CH_Y(p).toFixed(1)}`;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: CARDS[AUDIO].x, y: CARDS[AUDIO].y + 10, k: 2.2 }, { at: T.says, dur: 1.1, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(2) - 0.3, dur: 1.0, ease: ease.move });

  const board = tl.channel('board', 0);
  tl.tween(board, 1, { at: 0, dur: 0.9, ease: ease.enter });
  const postLbl = tl.channel('postLbl', 0);
  tl.tween(postLbl, 1, { at: T.post, dur: 0.5, ease: ease.enter });
  tl.tween(postLbl, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const sweep1 = tl.channel('sweep1', 0);
  tl.tween(sweep1, 1, { at: T.search, dur: 1.2, ease: ease.linear });
  const ill = tl.channel('ill', 0);
  tl.tween(ill, 1, { at: T.claim + 0.5, dur: 0.4, ease: ease.enter });
  tl.tween(ill, 0, { at: voice.at(2) - 0.4, dur: 0.4, ease: ease.enter });
  const staleLbl = tl.channel('staleLbl', 0);
  tl.tween(staleLbl, 1, { at: voice.on(2, 'stale'), dur: 0.5, ease: ease.enter });
  tl.tween(staleLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  const reader = tl.channel('reader', 0);
  tl.tween(reader, 1, { at: T.readers - 0.1, dur: 0.9, ease: ease.move });
  const misled = tl.channel('misled', 0);
  tl.tween(misled, 1, { at: T.misled, dur: 0.8, ease: ease.move });
  const deadEnd = tl.channel('deadEnd', 0);
  tl.tween(deadEnd, 1, { at: T.misled, dur: 0.45, ease: ease.enter });
  const readerOut = tl.channel('readerOut', 1);
  tl.tween(readerOut, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });

  const sweep2 = tl.channel('sweep2', 0);
  tl.tween(sweep2, 1, { at: T.searchable, dur: 1.3, ease: ease.linear });
  // the star and the two joined dots get their names as they are posted
  const cardNames = tl.channel('cardNames', 0);
  tl.tween(cardNames, 1, { at: T.deal, dur: 0.4, ease: ease.enter });
  tl.tween(cardNames, 0, { at: T.says - 0.2, dur: 0.3, ease: ease.enter });
  const pileLbl = tl.channel('pileLbl', 0);
  tl.tween(pileLbl, 1, { at: T.oldClaims + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(pileLbl, 0, { at: T.smat, dur: 0.4, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 484, { at: T.found, dur: T.n484 - T.found, ease: ease.enter });
  const countLbl = tl.channel('countLbl', 0);
  tl.tween(countLbl, 1, { at: T.found - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(countLbl, 0, { at: T.smat, dur: 0.5, ease: ease.enter });
  const pileOut = tl.channel('pileOut', 0);
  tl.tween(pileOut, 1, { at: T.smat, dur: 0.9, ease: ease.move });
  const editLbl = tl.channel('editLbl', 0);
  tl.tween(editLbl, 1, { at: T.edit, dur: 0.5, ease: ease.enter });
  tl.tween(editLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });

  const zero = tl.channel('zero', 0);
  tl.tween(zero, 1, { at: T.never, dur: 0.5, ease: ease.enter });
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: T.pct, dur: 0.9, ease: ease.enter });
  const l5Out = tl.channel('l5Out', 1);
  tl.tween(l5Out, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });

  const memory = tl.channel('memory', 0);
  tl.tween(memory, 1, { at: voice.at(6), dur: 0.7, ease: ease.enter });
  const strike = tl.channel('strike', 0);
  tl.tween(strike, 1, { at: T.own, dur: 0.6, ease: ease.draw });
  const mate = tl.channel('mate', 0);
  tl.tween(mate, 1, { at: T.staleNote - 0.6, dur: 0.8, ease: ease.move });
  const memLbl = tl.channel('memLbl', 0);
  tl.tween(memLbl, 1, { at: T.staleNote + 0.4, dur: 0.5, ease: ease.enter });
  const reread = tl.channel('reread', 0);
  tl.tween(reread, 1, { at: T.reprocess, dur: 2.2, ease: ease.linear });
  const keptLbl = tl.channel('keptLbl', 0);
  tl.tween(keptLbl, 1, { at: voice.at(6) + 0.3, dur: 0.5, ease: ease.enter });
  const redoneLbl = tl.channel('redoneLbl', 0);
  tl.tween(redoneLbl, 1, { at: T.reprocess + 0.5, dur: 0.5, ease: ease.enter });
  const costLbl = tl.channel('costLbl', 0);
  tl.tween(costLbl, 1, { at: T.costsMore - 0.05, dur: 0.3, ease: ease.enter });
  const costFill = tl.channel('costFill', 0);
  tl.tween(costFill, 1, { at: T.costsMore, dur: Math.max(0.4, T.costsEnd - T.costsMore), ease: ease.move });
  const memOut = tl.channel('memOut', 1);
  tl.tween(memOut, 0, { at: voice.at(7), dur: 0.5, ease: ease.enter });

  const readers = tl.channel('readers', 0);
  tl.tween(readers, 1, { at: T.later, dur: 0.8, ease: ease.enter });
  const copies = tl.channel('copies', 0);
  tl.tween(copies, 1, { at: T.everyReader, dur: 1.1, ease: ease.linear });
  const fixLbl = tl.channel('fixLbl', 0);
  tl.tween(fixLbl, 1, { at: T.oneFix, dur: 0.5, ease: ease.enter });
  const l7Out = tl.channel('l7Out', 1);
  tl.tween(l7Out, 0, { at: T.buys, dur: 0.6, ease: ease.enter });

  // the board makes way for the chart
  const away = tl.channel('away', 0);
  tl.tween(away, 1, { at: T.buys, dur: 1.2, ease: ease.move });
  const axes = tl.channel('axes', 0);
  tl.tween(axes, 1, { at: T.whatEach, dur: 1.0, ease: ease.draw });
  const ffName = tl.channel('ffName', 0);
  tl.tween(ffName, 1, { at: T.ffmpeg - 0.1, dur: 0.4, ease: ease.enter });
  const fixedLine = tl.channel('fixedLine', 0);
  tl.tween(fixedLine, 1, { at: T.fixedTeam - 0.05, dur: T.tripled - T.fixedTeam, ease: ease.move });
  const brace1 = tl.channel('brace1', 0);
  tl.tween(brace1, 1, { at: T.tripled - 0.05, dur: 0.5, ease: ease.move });
  const plus2 = tl.channel('plus2', 0);
  tl.tween(plus2, 1, { at: T.two, dur: 0.5, ease: ease.enter });
  const recLine = tl.channel('recLine', 0);
  tl.tween(recLine, 1, { at: T.recruit, dur: 1.4, ease: ease.draw });
  const brace2 = tl.channel('brace2', 0);
  tl.tween(brace2, 1, { at: T.tripling - 0.05, dur: 0.8, ease: ease.move });
  const plus10 = tl.channel('plus10', 0);
  tl.tween(plus10, 1, { at: T.ten, dur: 0.5, ease: ease.enter });
  const fullLine = tl.channel('fullLine', 0);
  tl.tween(fullLine, 1, { at: T.add, dur: 0.9, ease: ease.draw });
  const fullEnd = tl.channel('fullEnd', 0);
  tl.tween(fullEnd, 1, { at: T.add + 0.1, dur: 0.5, ease: ease.enter });
  const higher = tl.channel('higher', 0);
  tl.tween(higher, 1, { at: T.threeFour - 0.05, dur: 0.6, ease: ease.move });

  return {
    tl, life, cam, board, postLbl, sweep1, ill, staleLbl, reader, misled, readerOut, sweep2, count, countLbl, pileOut,
    editLbl, zero, grid, l5Out, memory, strike, mate, memLbl, reread, keptLbl, redoneLbl, costLbl, costFill, memOut, readers, copies, fixLbl, l7Out,
    away, axes, ffName, fixedLine, brace1, plus2, recLine, brace2, plus10, fullLine, fullEnd, higher, cardNames, pileLbl, deadEnd,
  };
}
const scene = buildScene();

function Board({ o }: { o: number }) {
  const { x, y, w, h } = BOARD;
  return (
    <g opacity={o}>
      <defs>
        <pattern id="no-foreman-needed-3-cork" width="26" height="26" patternUnits="userSpaceOnUse">
          <rect width="26" height="26" fill="#47311d" />
          <circle cx="4" cy="6" r="1.6" fill="#6b4a2a" />
          <circle cx="17" cy="3" r="1.1" fill="#2e1f12" />
          <circle cx="11" cy="15" r="1.8" fill="#5c3f23" />
          <circle cx="22" cy="19" r="1.2" fill="#6f4d2c" />
          <circle cx="6" cy="22" r="1" fill="#2a1b0f" />
          <circle cx="19" cy="11" r="0.9" fill="#7a5532" />
        </pattern>
        <linearGradient id="no-foreman-needed-3-frame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a6238" />
          <stop offset="1" stopColor="#4a321b" />
        </linearGradient>
        <radialGradient id="no-foreman-needed-3-light" cx="0.45" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffd28a" stopOpacity="0.16" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <rect x={x - 16} y={y - 16} width={w + 32} height={h + 32} rx={14} fill="url(#no-foreman-needed-3-frame)" />
      <rect x={x} y={y} width={w} height={h} rx={4} fill="url(#no-foreman-needed-3-cork)" />
      <rect x={x} y={y} width={w} height={h} rx={4} fill="url(#no-foreman-needed-3-light)" />
      <rect x={x} y={y} width={w} height={h} rx={4} fill="none" stroke="#000" strokeWidth={6} opacity={0.35} />
    </g>
  );
}

/** A soft band of light that moves across the board: a search. */
function Sweep({ u, color = CREAM }: { u: number; color?: string }) {
  if (u <= 0 || u >= 1) return null;
  const x = lerp(BOARD.x - 60, BOARD.x + BOARD.w + 60, u);
  return (
    <g>
      <defs>
        <linearGradient id="no-foreman-needed-3-sweep" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={color} stopOpacity="0" />
          <stop offset="0.5" stopColor={color} stopOpacity="0.32" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={x - 70} y={BOARD.y} width={140} height={BOARD.h} fill="url(#no-foreman-needed-3-sweep)" />
    </g>
  );
}
const sweepAt = (u: number) => lerp(BOARD.x - 60, BOARD.x + BOARD.w + 60, u);

/** a text that rubs itself out and writes the new one */
function rewrite(oldT: string, newT: string, u: number) {
  if (u <= 0) return { text: oldT, write: 1 };
  if (u < 0.5) return { text: oldT, write: 1 - u * 2 };
  return { text: newT, write: (u - 0.5) * 2 };
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const camS = s.get(scene.cam);
  const away = s.get(scene.away);
  const sweep1 = s.get(scene.sweep1);
  const sweep2 = s.get(scene.sweep2);
  const pileOut = s.get(scene.pileOut);
  const copies = s.get(scene.copies);

  // the board travels to the corner and goes
  const boardT = `translate(${lerp(0, 90, away)},${lerp(0, 45, away)}) scale(${lerp(1, 0.45, away)})`;
  const boardO = 1 - span(away, 0.1, 0.85);

  const cards = CARDS.map((c, i) => {
    const b = R(life, c.born, c.drop ? 0.6 : 0.5, c.drop ? ease.pop : ease.enter);
    let stale = c.staleAt !== undefined ? R(life, c.staleAt, 0.5, ease.enter) : 0;
    let o = b;
    let lift = (c.drop ? 1 - b : 0) * -40;
    let text = c.text;
    let write = 1;
    if (c.fixAt !== undefined) {
      const f = clamp((life - c.fixAt) / 1.0);
      if (c.fix === 'withdraw') {
        o *= 1 - f;
        lift -= f * 50;
      } else {
        stale *= 1 - R(life, c.fixAt + 0.4, 0.5, ease.enter);
        if (c.text && c.newText) ({ text, write } = rewrite(c.text, c.newText, f));
      }
    }
    if (i === STALE_AGAIN) {
      stale = Math.max(stale, R(life, T.cant, 0.5, ease.enter) * (1 - R(life, T.fix + 0.4, 0.5, ease.enter)));
    }
    // light from the searches
    let glow = 0;
    const near = (u: number) => Math.max(0, 1 - Math.abs(sweepAt(u) - c.x) / 110);
    if (sweep1 > 0 && sweep1 < 1) glow = Math.max(glow, near(sweep1));
    if (sweep1 >= 1 && (c.kind === 'claim') && life < voice.at(1)) glow = Math.max(glow, 0.8);
    if (sweep2 > 0 && stale > 0.5) glow = Math.max(glow, sweep2 >= 1 ? 0.7 * (1 - pileOut) : near(sweep2));
    if (i === STALE_AGAIN) {
      glow = Math.max(glow, R(life, T.cant, 0.5) * (1 - R(life, T.fix, 0.4)) * 0.8, R(life, T.latest, 0.5) * 1.0);
    }
    return { ...c, o, stale, lift, text, write, glow };
  });

  // line 2: a reader who trusts the stale claim and goes the wrong way
  const reader = s.get(scene.reader);
  const misled = s.get(scene.misled);
  const audio = CARDS[AUDIO];
  const rStart = { x: 990, y: 250 };
  const rRead = { x: audio.x + 110, y: audio.y + 78 };
  const wrongPath = (u: number) => {
    // a bend away from the board and down to nothing
    const p0 = rRead;
    const p1 = { x: 800, y: 470 };
    const p2 = { x: 1040, y: 430 };
    const a = { x: lerp(p0.x, p1.x, u), y: lerp(p0.y, p1.y, u) };
    const b = { x: lerp(p1.x, p2.x, u), y: lerp(p1.y, p2.y, u) };
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
  };
  const rp = misled > 0 ? wrongPath(misled) : { x: lerp(rStart.x, rRead.x, reader), y: lerp(rStart.y, rRead.y, reader) };
  const trail = misled > 0.01 ? Array.from({ length: 24 }, (_, k) => wrongPath((k / 23) * misled)) : [];
  const readerO = Math.min(1, reader * 3) * s.get(scene.readerOut);

  // line 1-2: the worker who posted the audio claim, until its duties shift
  const ownerIn = R(life, T.claim, 0.5, ease.enter);
  const ownerGo = R(life, T.shift, 1.6);
  const ownerP = { x: lerp(audio.x + 92, 720, ownerGo), y: lerp(audio.y + 58, 486, ownerGo) };
  const zoomHide = span(life, T.says - 0.2, T.says) * (1 - span(life, voice.at(2) - 0.4, voice.at(2)));
  const ownerO = ownerIn * (1 - zoomHide) * (1 - R(life, T.finish, 0.9, ease.enter));
  // line 4: an editor that visits each stale claim, rewriting or taking it down
  const stops = [
    { t: T.edit - 0.3, x: 1000, y: 300 },
    { t: T.rewrites - 0.3, x: CARDS[AUDIO].x + 92, y: CARDS[AUDIO].y + 58 },
    { t: T.withdraws - 0.3, x: CARDS[8].x - 92, y: CARDS[8].y + 58 },
    { t: CARDS[0].fixAt! - 0.2, x: CARDS[0].x + 92, y: CARDS[0].y + 58 },
    { t: CARDS[2].fixAt! - 0.2, x: CARDS[2].x + 92, y: CARDS[2].y + 58 },
    { t: voice.at(5) + 0.6, x: 1000, y: 330 },
  ];
  let ed = stops[0];
  for (let k = 1; k < stops.length; k++) {
    const a = stops[k - 1];
    const b = stops[k];
    if (life >= a.t) {
      const u = ease.move(clamp((life - a.t) / Math.min(1.1, b.t - a.t)));
      ed = { t: life, x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
    }
  }
  const edO = R(life, T.edit - 0.3, 0.5, ease.enter) * (1 - R(life, voice.at(5) + 0.6, 0.6, ease.enter));

  // line 6: one worker's private messages
  const memory = s.get(scene.memory) * s.get(scene.memOut);
  const strike = s.get(scene.strike);
  const reread = s.get(scene.reread);
  const mate = s.get(scene.mate);
  const staleCard = CARDS[STALE_AGAIN];
  const mateP = { x: lerp(980, staleCard.x + 105, mate), y: lerp(470, staleCard.y + 70, mate) };
  const BUB = [210, 150, 230, 180, 200];

  // line 7: three later readers pull copies of the fixed note
  const readers = s.get(scene.readers) * s.get(scene.l7Out);
  const RD = [0, 1, 2].map((k) => ({ x: 1000, y: 200 + k * 110 }));

  // line 5: one hundred notes, 2 to 7 of them edited
  const grid = s.get(scene.grid) * s.get(scene.l5Out);

  const axes = s.get(scene.axes);
  const count = s.get(scene.count);

  return (
    <g>
      <Shade id={SH} />
      <Camera {...camS}>
        <g transform={boardT} opacity={boardO}>
          <Board o={s.get(scene.board)} />
          {boardO > 0.01 && (
            <g>
              <Sweep u={sweep1} />
              {cards.map((c, i) => (
                <Note
                  key={i}
                  x={c.x}
                  y={c.y + c.lift}
                  w={CW}
                  h={CH}
                  rot={c.rot}
                  opacity={c.o}
                  stale={c.stale}
                  glow={c.glow}
                  text={away > 0.12 ? undefined : c.text}
                  write={c.write}
                  textSize={23}
                  icon={c.kind === 'deal' ? 'deal' : c.kind === 'find' ? 'find' : undefined}
                />
              ))}
              {PILE.map((p, i) => {
                const b = R(life, p.born, 0.5, ease.pop);
                const o = b * (1 - pileOut);
                const gl = sweep2 >= 1 ? 0.7 : sweep2 > 0 ? Math.max(0, 1 - Math.abs(sweepAt(sweep2) - p.x) / 110) : 0;
                return <Note key={i} x={p.x + pileOut * 300} y={p.y - (1 - b) * 40} w={CW} h={CH} rot={p.rot} opacity={o} stale={1} glow={gl * (1 - pileOut)} />;
              })}
              <Sweep u={sweep2} color="#ffb199" />
              {/* the claim that is narrowed: the old word struck through, the new scope written under it */}
              {away < 0.12 && cards[AUDIO].o > 0.01 && (() => {
                const a = cards[AUDIO];
                const ink = mix('#6b5a3e', '#3a1308', a.stale);
                const strikeU = R(life, T.rewrites, 0.5, ease.draw);
                const up = R(life, T.rewrites + 0.5, 0.4, ease.move);
                const writeU = clamp((life - T.rewrites - 0.8) / 0.7);
                const newT = 'AAC only';
                return (
                  <g transform={`translate(${a.x},${a.y + a.lift}) rotate(${a.rot})`} opacity={a.o}>
                    <g transform={`translate(0,${lerp(4, -12, up)})`}>
                      <text x={-4} y={0} fill={ink} fontFamily={FONT} fontSize={23} fontWeight={700} textAnchor="end" dominantBaseline="middle" textLength={62} lengthAdjust="spacingAndGlyphs">
                        audio
                      </text>
                      <text x={-4} y={0} fill={ink} fontFamily={FONT} fontSize={23} fontWeight={700} textAnchor="start" dominantBaseline="middle">
                        : mine
                      </text>
                      {strikeU > 0.01 && <line x1={-70} y1={1} x2={lerp(-70, 0, strikeU)} y2={1} stroke="#b42318" strokeWidth={3.5} strokeLinecap="round" />}
                    </g>
                    {writeU > 0.01 && (
                      <text x={0} y={24} fill="#9a3a12" fontFamily={FONT} fontSize={23} fontWeight={800} textAnchor="middle" dominantBaseline="middle">
                        {newT.slice(0, Math.round(newT.length * writeU))}
                      </text>
                    )}
                  </g>
                );
              })()}
              <Tag x={CARDS[6].x} y={CARDS[6].y + 72} text="agreement" o={s.get(scene.cardNames) * R(life, T.deal, 0.4, ease.enter)} />
              <Tag x={CARDS[7].x} y={CARDS[7].y - 72} text="finding" o={s.get(scene.cardNames) * R(life, T.find, 0.4, ease.enter)} />
              <Tag x={470} y={214} text="a few of the old claims" o={s.get(scene.pileLbl)} color="#ffb199" />
            </g>
          )}
        </g>
        {/* line 1: the claim's words are an example */}
      </Camera>
      {s.get(scene.ill) > 0.01 && (() => {
        // just above the claim card, wherever the camera has it
        const ex = 640 + (audio.x - camS.x) * camS.k;
        const ey = 360 + (audio.y - 76 - camS.y) * camS.k;
        return (
          <g opacity={s.get(scene.ill)}>
            <rect x={ex - 92} y={ey - 21} width={184} height={42} rx={21} fill="#120d08" opacity={0.9} />
            <Label x={ex} y={ey + 1} text="an example" size={28} weight={700} color={INK} />
          </g>
        );
      })()}
      <Label x={audio.x} y={audio.y + 74} text="stale claim" size={28} weight={700} color={RUST} opacity={s.get(scene.staleLbl)} />

      {ownerO > 0.01 && <Worker x={ownerP.x} y={ownerP.y} r={12} opacity={ownerO} lit={1 - ownerGo * 0.6} phase={life} shade={SH} />}
      {edO > 0.01 && <Worker x={ed.x} y={ed.y} r={13} opacity={edO} phase={life} shade={SH} glow={0.3} />}
      {/* line 2: the misled reader */}
      {readerO > 0.01 && (
        <g opacity={readerO}>
          {reader > 0.9 && misled < 0.2 && (
            <line x1={rp.x} y1={rp.y} x2={audio.x + 40} y2={audio.y + 30} stroke={CREAM} strokeWidth={2} strokeDasharray="4 6" opacity={0.7} />
          )}
          {trail.length > 1 && (
            <path d={trail.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('')} fill="none" stroke={RUST} strokeWidth={3} strokeDasharray="6 7" />
          )}
          <Worker x={rp.x} y={rp.y} r={13} phase={life} shade={SH} />
          {s.get(scene.deadEnd) > 0.01 && (
            <g opacity={s.get(scene.deadEnd)}>
              <g transform="translate(1088,430)">
                <line x1={-14} y1={-14} x2={14} y2={14} stroke={RUST} strokeWidth={5} strokeLinecap="round" />
                <line x1={14} y1={-14} x2={-14} y2={14} stroke={RUST} strokeWidth={5} strokeLinecap="round" />
              </g>
              <Label x={1072} y={352} text="dead end:" size={28} weight={700} color={RUST} />
              <Label x={1072} y={386} text="trusted a stale claim" size={26} />
            </g>
          )}
        </g>
      )}

      {/* right column words and numbers */}
      <Label x={COL} y={286} text="post · search" size={36} weight={700} opacity={s.get(scene.postLbl)} />
      {s.get(scene.countLbl) > 0.01 && (
        <g opacity={s.get(scene.countLbl)}>
          <Label x={COL} y={150} text="outdated claims" size={30} color={QUIET} />
          <Label x={COL} y={186} text="found" size={30} color={QUIET} />
          <Label x={COL} y={300} text={String(Math.round(count))} size={124} weight={800} color={RUST} />
          <Label x={COL} y={404} text="times, five programs" size={30} color={QUIET} />
        </g>
      )}
      <Label x={COL} y={286} text="edit · delete" size={36} weight={700} opacity={s.get(scene.editLbl)} />
      {s.get(scene.zero) * s.get(scene.l5Out) > 0.01 && (
        <g opacity={s.get(scene.zero) * s.get(scene.l5Out)}>
          <Label x={COL} y={104} text="outdated claims found" size={26} color={QUIET} />
          <Label x={COL} y={176} text="0" size={110} weight={800} color={AMBER} />
        </g>
      )}
      {grid > 0.01 && (
        <g opacity={grid}>
          {Array.from({ length: 100 }, (_, k) => {
            const gx = COL - 98 + (k % 10) * 20;
            const gy = 250 + Math.floor(k / 10) * 20;
            const edited = k < 2 ? 2 : k < 7 ? 1 : 0;
            const u = clamp(grid * 12 - k * 0.1);
            return (
              <rect
                key={k}
                x={gx}
                y={gy}
                width={15}
                height={15}
                rx={2}
                fill={edited === 2 ? AMBER : edited === 1 ? 'rgba(242,184,75,0.35)' : CREAM}
                stroke={edited === 1 ? AMBER : 'none'}
                strokeWidth={1.5}
                opacity={(edited ? 1 : 0.28) * u}
              />
            );
          })}
          <Label x={COL} y={478} text="2–7% of notes edited" size={28} />
        </g>
      )}

      {/* line 6: a worker's own past messages */}
      {memory > 0.01 && (
        <g opacity={memory}>
          <Worker x={COL - 110} y={116} r={14} phase={life} shade={SH} />
          <Label x={COL - 120} y={160} text="kept from before" size={24} color={QUIET} anchor="start" opacity={s.get(scene.keptLbl)} />
          <Label x={COL - 120} y={408} text="redone after the edit" size={24} weight={700} color={AMBER} anchor="start" opacity={s.get(scene.redoneLbl)} />
          {BUB.map((w, k) => {
            const y = 180 + k * 44;
            // the turns after the edit are erased and drawn again, twice over
            const redo = k > 2 && reread > 0 ? clamp(reread * 2.6 - (k - 3) * 0.35) : 0;
            const wave = redo > 0 && redo < 1 ? Math.abs(Math.sin(redo * Math.PI * 2)) : 0;
            const lit = redo > 0 && redo < 1 ? 0.4 + 0.6 * wave : 0;
            const ww = w * (redo > 0 && redo < 1 ? 1 - 0.85 * wave : 1);
            const redone = redo >= 1;
            return (
              <g key={k}>
                <rect x={COL - 120} y={y} width={ww} height={30} rx={15} fill={lit > 0.05 ? mixLit(lit) : '#2a2218'} stroke={lit > 0.05 || redone ? AMBER : QUIET} strokeWidth={redone ? 2 : 1.2} opacity={0.9} />
                {k === 2 && strike > 0.01 && (
                  <line x1={COL - 128} y1={y + 15} x2={lerp(COL - 128, COL - 112 + w, strike)} y2={y + 15} stroke={RUST} strokeWidth={4} strokeLinecap="round" />
                )}
              </g>
            );
          })}
          {/* what reprocessing costs: a meter that climbs while the turns are redone */}
          {s.get(scene.costLbl) > 0.01 && (
            <g opacity={s.get(scene.costLbl)}>
              <rect x={COL + 136} y={190} width={20} height={166} rx={6} fill="none" stroke={QUIET} strokeWidth={1.6} />
              <rect x={COL + 139} y={353 - 160 * s.get(scene.costFill)} width={14} height={160 * s.get(scene.costFill)} rx={4} fill={RUST} />
              <Label x={COL + 146} y={168} text="cost" size={26} weight={700} color={RUST} />
            </g>
          )}
          <Label x={COL} y={450} text="private memory" size={28} opacity={s.get(scene.memLbl)} />
          <Label x={COL} y={484} text="≠ shared board" size={28} opacity={s.get(scene.memLbl)} />
        </g>
      )}
      {mate > 0.01 && memory > 0.01 && (
        <g opacity={memory}>
          {mate > 0.95 && <line x1={mateP.x} y1={mateP.y} x2={staleCard.x + 40} y2={staleCard.y + 30} stroke={RUST} strokeWidth={2} strokeDasharray="4 6" />}
          <Worker x={mateP.x} y={mateP.y} r={12} phase={life} shade={SH} />
        </g>
      )}

      {/* line 7: one fix, every later reader */}
      {readers > 0.01 && (
        <g opacity={readers}>
          {RD.map((r, k) => {
            const u = clamp(copies * 2.2 - k * 0.6);
            const from = { x: staleCard.x, y: staleCard.y };
            const px = lerp(from.x, r.x - 62, ease.move(u));
            const py = lerp(from.y, r.y, ease.move(u));
            return (
              <g key={k}>
                {u > 0.01 && <Note x={px} y={py} w={lerp(CW, 62, u)} h={lerp(CH, 42, u)} opacity={Math.min(1, u * 4)} glow={1 - u} />}
                <Worker x={r.x} y={r.y} r={13} phase={life + k} shade={SH} glow={u >= 1 ? 0.5 : 0} />
              </g>
            );
          })}
          <Label x={COL} y={108} text="one fix, every reader" size={30} weight={700} color={AMBER} opacity={s.get(scene.fixLbl)} />
        </g>
      )}

      {/* lines 8 and 9: what each part buys, on FFmpeg, to scale */}
      {axes > 0.01 && (() => {
        const fl = s.get(scene.fixedLine);
        const rl = s.get(scene.recLine);
        const ul = s.get(scene.fullLine);
        const b1 = s.get(scene.brace1);
        const b2 = s.get(scene.brace2);
        const hi = s.get(scene.higher);
        const fe = { x: CH_X(FIXED.c1), y: CH_Y(FIXED.p1) };
        const re = { x: CH_X(NOBOARD.c1), y: CH_Y(NOBOARD.p1) };
        const ue = { x: CH_X(FULL.c1), y: CH_Y(FULL.p1) };
        return (
          <g>
            <line x1={CH_X(80)} y1={AXIS_Y} x2={lerp(CH_X(80), CH_X(460), axes)} y2={AXIS_Y} stroke={QUIET} strokeWidth={2} />
            <line x1={CH_X(80)} y1={AXIS_Y} x2={CH_X(80)} y2={lerp(AXIS_Y, CH_Y(55), axes)} stroke={QUIET} strokeWidth={2} />
            <Label x={CH_X(80) - 14} y={CH_Y(52)} text="pass rate" size={24} color={QUIET} anchor="end" opacity={axes} />
            {[30, 40, 50].map((p) => (
              <g key={p} opacity={axes}>
                <line x1={CH_X(80) - 7} y1={CH_Y(p)} x2={CH_X(80)} y2={CH_Y(p)} stroke={QUIET} strokeWidth={2} />
                <Label x={CH_X(80) - 14} y={CH_Y(p)} text={`${p}%`} size={22} color={QUIET} anchor="end" />
              </g>
            ))}
            <Label x={CH_X(460) + 12} y={AXIS_Y} text="spending →" size={24} color={QUIET} anchor="start" opacity={axes} />
            <Label x={CH_X(80) + 20} y={CH_Y(55) - 6} text="FFmpeg" size={30} weight={700} color={INK} anchor="start" opacity={s.get(scene.ffName)} />
            {/* dollar ends on the axis, each with its line */}
            <Tick c={FIXED.c0} o={b1} anchor="start" />
            <Tick c={FIXED.c1} o={b1} />
            <Tick c={NOBOARD.c0} o={b2} anchor="end" />
            <Tick c={NOBOARD.c1} o={b2} />
            <Tick c={FULL.c1} o={s.get(scene.fullEnd)} />
            {/* each tripling, a bracket under its own line */}
            <Brace c0={FIXED.c0} c1={FIXED.c1} u={b1} y={AXIS_Y - 40} label="spending ×3" />
            <Brace c0={NOBOARD.c0} c1={NOBOARD.c1} u={b2} y={CH_Y(NOBOARD.p0) + 30} label="×3" color={AMBER} />
            {/* the three runs */}
            {fl > 0.01 && <path d={runPath(FIXED, fl)} fill="none" stroke={QUIET} strokeWidth={14} strokeLinecap="round" opacity={0.12} />}
            {fl > 0.01 && <path d={runPath(FIXED, fl)} fill="none" stroke={QUIET} strokeWidth={5} strokeLinecap="round" />}
            {rl > 0.01 && <path d={runPath(NOBOARD, rl)} fill="none" stroke={AMBER} strokeWidth={16} strokeLinecap="round" opacity={0.15} />}
            {rl > 0.01 && <path d={runPath(NOBOARD, rl)} fill="none" stroke={AMBER} strokeWidth={5} strokeLinecap="round" />}
            {ul > 0.01 && <path d={runPath(FULL, ul)} fill="none" stroke={FULLC} strokeWidth={16} strokeLinecap="round" opacity={0.15} />}
            {ul > 0.01 && <path d={runPath(FULL, ul)} fill="none" stroke={FULLC} strokeWidth={5} strokeLinecap="round" />}
            {fl > 0.98 && <circle cx={fe.x} cy={fe.y} r={7} fill={QUIET} />}
            {rl > 0.98 && <circle cx={re.x} cy={re.y} r={7} fill={AMBER} />}
            {ul > 0.98 && <circle cx={ue.x} cy={ue.y} r={7} fill={FULLC} />}
            {/* names at the ends of the lines */}
            <Label x={fe.x + 20} y={fe.y + 32} text="fixed-size team" size={26} color={QUIET} anchor="start" opacity={span(fl, 0, 0.3)} />
            <Label x={fe.x + 20} y={fe.y - 68} text="+2 points" size={32} weight={800} anchor="start" opacity={s.get(scene.plus2)} />
            <Label x={fe.x + 20} y={fe.y - 36} text="(per hundred tests)" size={22} color={QUIET} anchor="start" opacity={s.get(scene.plus2) * (1 - s.get(scene.fullEnd))} />
            {span(rl, 0.2, 0.6) > 0.01 && (
              <text x={re.x + 20} y={re.y + 44} fontFamily={FONT} fontSize={30} fontWeight={800} textAnchor="start" dominantBaseline="middle" fill={AMBER} opacity={span(rl, 0.2, 0.6)}>
                <tspan>recruiting</tspan>
                <tspan opacity={s.get(scene.plus10)}>: +9.8 points</tspan>
              </text>
            )}
            {/* the pass rate at each line's top-spend end, as its gain is said */}
            <Label x={fe.x + 20} y={fe.y} text="25.0%" size={26} weight={700} color={QUIET} anchor="start" opacity={s.get(scene.plus2)} />
            <Label x={re.x + 20} y={re.y + 2} text="47.4%" size={26} weight={700} color={AMBER} anchor="start" opacity={s.get(scene.plus10)} />
            <Label x={ue.x} y={ue.y - 28} text="51.1%" size={26} weight={700} color={FULLC} opacity={s.get(scene.fullEnd)} />
            <Label x={CH_X(180)} y={CH_Y(FULL.p0 + ((280 - FULL.c0) / (FULL.c1 - FULL.c0)) * (FULL.p1 - FULL.p0)) - 30} text="recruiting + board fixes" size={26} color={FULLC} opacity={span(ul, 0.3, 0.7)} />
            {/* the board fixes' gain: small, between the two tops at comparable cost */}
            {hi > 0.01 && (
              <g opacity={hi}>
                <line x1={ue.x} y1={ue.y} x2={ue.x + 26} y2={ue.y} stroke={FULLC} strokeWidth={1.6} strokeDasharray="4 4" opacity={0.8} />
                <line x1={ue.x + 18} y1={re.y} x2={re.x} y2={re.y} stroke={AMBER} strokeWidth={1.6} strokeDasharray="4 5" opacity={0.8} />
                <path d={`M${ue.x + 10},${ue.y} H${ue.x + 26} M${ue.x + 18},${ue.y} V${lerp(ue.y, re.y, hi)} M${ue.x + 10},${re.y} H${ue.x + 26}`} stroke={FULLC} strokeWidth={3} fill="none" />
                <Label x={ue.x + 36} y={(ue.y + re.y) / 2 - 12} text="+3 to +4 more" size={30} weight={800} color={FULLC} anchor="start" />
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}

function mixLit(u: number) {
  const a = Math.round(42 + (239 - 42) * u * 0.6);
  return `rgb(${a},${Math.round(34 + (227 - 34) * u * 0.6)},${Math.round(24 + (200 - 24) * u * 0.6)})`;
}

/** a bracket under the axis showing how far spending stretched */
function Brace({ c0, c1, u, y, label, color = INK }: { c0: number; c1: number; u: number; y: number; label: string; color?: string }) {
  if (u <= 0.01) return null;
  const x0 = CH_X(c0);
  const x1 = lerp(x0, CH_X(c1), u);
  return (
    <g opacity={Math.min(1, u * 2)}>
      <path d={`M${x0},${y - 10} V${y} H${x1} V${y - 10}`} fill="none" stroke={color} strokeWidth={2.5} />
      <text x={(x0 + x1) / 2} y={y + 22} fill={color} fontFamily={FONT} fontSize={26} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={span(u, 0.6, 1)}>
        {label}
      </text>
    </g>
  );
}

/** a dollar amount on the spending axis, with its tick */
function Tick({ c, o, anchor = 'middle' }: { c: number; o: number; anchor?: 'start' | 'middle' | 'end' }) {
  if (o <= 0.01) return null;
  const x = CH_X(c);
  const tx = anchor === 'start' ? x - 4 : anchor === 'end' ? x + 4 : x;
  return (
    <g opacity={clamp(o * 1.5)}>
      <line x1={x} x2={x} y1={AXIS_Y} y2={AXIS_Y + 9} stroke={INK} strokeWidth={2} />
      <text x={tx} y={AXIS_Y + 28} fill={INK} fontFamily={FONT} fontSize={24} fontWeight={600} textAnchor={anchor} dominantBaseline="middle">
        ${c}
      </text>
    </g>
  );
}

/** a name for something on the cork, on a dark pill so it reads */
function Tag({ x, y, text, o, color = CREAM }: { x: number; y: number; text: string; o: number; color?: string }) {
  if (o <= 0.01) return null;
  const w = text.length * 14 + 30;
  return (
    <g opacity={clamp(o)}>
      <rect x={x - w / 2} y={y - 19} width={w} height={38} rx={19} fill="#120d08" opacity={0.85} />
      <Label x={x} y={y + 1} text={text} size={26} color={color} />
    </g>
  );
}
export const vizScene = () => scene;
