// Two Models, One Log, chapter 2: one request in front of a tall glass ruler — two guesses, the tool-call one moved up
// a level, the higher kept as one pin; a cutoff sends it up or down; and a turn that lands at home faces the other
// model's turns, their request-and-answer caps lit and the work under them out of reach.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BLUE,
  BLUE_HI,
  CREAM,
  CastDefs,
  Chips,
  Cube,
  Example,
  Gate,
  Glow,
  INK,
  Label,
  FONT,
  ROSE,
  Tower,
  clamp,
  lerp,
  mix,
  pos,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'two-models-one-log-2';

// ── layout ──
const RX = 650;
const RW = 66;
const RY1 = 452;
const U = 78;
const levelY = (l: number) => RY1 - l * U;
const TOWER = { x: 1110, top: 92, h: 250 };
const CUBE = { x: 160, y: 466, s: 64 };
const CW = 340;
const CH = 100;
type Place = { x: number; y: number; k: number; op: number };
const HOME: Place = { x: 330, y: 220, k: 1, op: 1 };
const AT_TOWER: Place = { x: 1110, y: 384, k: 0.3, op: 1 };
const ON_CUBE: Place = { x: CUBE.x, y: CUBE.y - 70, k: 0.3, op: 1 };
const TOWER_UP: Place = { x: 1110, y: 384, k: 0.3, op: 1 };
/** while the bars stand, the card rises out of the way of the thinking bar's level marks */
const CARD_UP: Place = { x: 272, y: 116, k: 0.8, op: 1 };

// the two guesses, made-up heights: thinking 1 block, tool calls 3 blocks (4 after the shift); they grow on either
// side of the ruler, standing on its baseline
const THINK_X1 = RX - 104;
const TOOL_X1 = RX + 104;
const BAR_W = 66;
const TOOL_COLOR = '#d7dde8';
// the paper's steps: thinking (reasoning) levels 1 to 4; tool use levels 1 to 3 as call counts
const LEVELS = ['level 1', 'level 2', 'level 3', 'level 4'];
const CALLS = ['1 to 3 calls', '4 to 10 calls', '11 or more calls'];

// the scatter of earlier requests (made up): placed once, never moved — only the cutoff line moves
const rand = mulberry32(7);
const SCATTER = Array.from({ length: 22 }, (_, i) => ({
  l: 0.35 + rand() * 3.4,
  side: i % 2 ? 1 : -1,
  off: 56 + rand() * 60,
}));

// the slab (one workspace) and its two files
const SLAB = { x0: 300, x1: 1010, y: 478, d: 50 };
const FILE_A = { x: 440, y: SLAB.y + 18 };
const FILE_B = { x: 860, y: SLAB.y + 18 };
/** a file is a page standing on the slab; (f.x, f.y) is its bottom centre */
const PAGE = { w: 112, h: 128 };
const pageTop = (f: { y: number }) => f.y - 10 - PAGE.h;
const rowY = (f: { y: number }, k: number) => pageTop(f) + 26 + k * 19;
const BIN = { x: 552, y: 440, w: 104, h: 44 };
const VIOLET = '#a78bfa';
const TEAL_FLAG = '#2dd4bf';
/** when the sweep moves (for the flash on each dot it passes) */
const sweeps = (): [number, number][] => [
  [voice.on(5, 'Lower'), voice.on(5, 'Lower') + 1.1],
  [voice.on(5, 'Raise'), voice.on(5, 'Raise') + 1.3],
];
const SWEEPS = sweeps();

// the strip of earlier turns, at the end: all made by the other model (blue)
const STRIP_X0 = 300;
const STRIP_W = 106;
const STRIP_G = 22;
const STRIP_H = [210, 80, 176, 226, 66, 190];
const STRIP_WHO = ['B', 'B', 'B', 'B', 'B', 'B'];
const STRIP_BASE = 440;
const STRIP_CAP = 16;
const stripX = (i: number) => STRIP_X0 + i * (STRIP_W + STRIP_G);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const intro = tl.channel('intro', 0);
  const gate = tl.channel('gate', 0);
  const routerLbl = tl.channel('routerLbl', 0);
  const card = tl.channel<Place>('card', { ...HOME, op: 0 });
  const ghosts = tl.channel('ghosts', 0);
  const alone = tl.channel('alone', 0);
  const words = tl.channel('words', 0);
  const example = tl.channel('example', 0);
  const thinkB = tl.channel('thinkB', 0);
  const toolB = tl.channel('toolB', 0);
  const barLbl = tl.channel('barLbl', 0);
  const shift = tl.channel('shift', 0);
  const shiftLbl = tl.channel('shiftLbl', 0);
  const toolLbl = tl.channel('toolLbl', 0);
  const scale = tl.channel('scale', 0);
  const diffLbl = tl.channel('diffLbl', 0);
  const toolGlow = tl.channel('toolGlow', 0);
  const thinkOut = tl.channel('thinkOut', 0);
  const collapse = tl.channel('collapse', 0);
  const pin = tl.channel('pin', 0);
  const pinOp = tl.channel('pinOp', 0);
  const scoreLbl = tl.channel('scoreLbl', 0);
  const cut = tl.channel('cut', 0);
  const cutL = tl.channel('cutL', 2.5);
  const cutLbl = tl.channel('cutLbl', 0);
  const ghostPin = tl.channel('ghostPin', 0);
  const ghostCard = tl.channel('ghostCard', 0);
  const knob = tl.channel('knob', 0);
  const scatter = tl.channel('scatter', 0);
  const dialLbl = tl.channel('dialLbl', 0);
  const seam = tl.channel('seam', 0);
  const swap = tl.channel('swap', 0);
  const newCut = tl.channel('newCut', 0);
  const slab = tl.channel('slab', 0);
  const lights = tl.channel('lights', 0);
  const editA = tl.channel('editA', 0);
  const editB = tl.channel('editB', 0);
  const slabLbl = tl.channel('slabLbl', 0);
  const fail = tl.channel('fail', 0);
  const tryEdit = tl.channel('tryEdit', 0);
  const other = tl.channel('other', 0);
  const undo = tl.channel('undo', 0);
  const restored = tl.channel('restored', 0);
  const skip = tl.channel('skip', 0);
  const retryLbl = tl.channel('retryLbl', 0);
  const recede = tl.channel('recede', 0);
  const strip = tl.channel('strip', 0);
  const caps = tl.channel('caps', 0);
  const ghostWork = tl.channel('ghostWork', 0);
  const stripLbl = tl.channel('stripLbl', 0);
  const levels = tl.channel('levels', 0);
  const calls = tl.channel('calls', 0);
  const rulerOut = tl.channel('rulerOut', 0);
  const ck = tl.channel('ck', 0);
  const hold = tl.channel('hold', 0);
  const topLit = tl.channel('topLit', 0);
  const plate = tl.channel('plate', 0);
  const adaptLbl = tl.channel('adaptLbl', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the router: one request, a ruler, two models
  tl.tween(intro, 1, { at: 0, dur: 1.4, ease: ease.enter });
  tl.tween(card, HOME, { at: 0.3, dur: 1.0, ease: ease.enter });
  tl.tween(gate, 1, { at: voice.on(0, 'router'), dur: 0.6, ease: ease.pop });
  tl.tween(routerLbl, 1, { at: voice.on(0, 'router'), dur: 0.5, ease: ease.enter });
  tl.tween(routerLbl, 0, { at: voice.end(0) + 0.3, dur: 0.5, ease: ease.enter });

  // 1 — it reads the newest request and up to two exchanges before it; alone, the request says little
  tl.tween(ghosts, 1, { at: voice.on(1, 'up to two'), dur: 1.1, ease: ease.move });
  tl.tween(words, 1, { at: voice.on(1, 'now do'), dur: 0.8, ease: ease.linear });
  tl.tween(example, 1, { at: voice.on(1, 'now do'), dur: 0.5, ease: ease.enter });
  tl.tween(alone, 1, { at: voice.on(1, 'on its own'), dur: 0.8, ease: ease.move });

  // 2 — two guesses grow as bars of blocks (made-up heights)
  tl.tween(ghosts, 0, { at: voice.at(2) - 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(card, CARD_UP, { at: voice.at(2) - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(levels, 1, { at: voice.on(2, 'how hard'), dur: 0.6, ease: ease.enter });
  tl.tween(calls, 1, { at: voice.on(2, 'how many'), dur: 1.0, ease: ease.move });
  tl.tween(barLbl, 1, { at: voice.on(2, 'how hard'), dur: 0.5, ease: ease.enter });
  tl.tween(thinkB, 1, { at: voice.on(2, 'how hard'), dur: 0.8, ease: ease.move });
  tl.tween(toolB, 3, { at: voice.on(2, 'how many'), dur: 1.0, ease: ease.move });
  // the long chain: the tool calls bar's top block, 11 or more calls, lights as it lands and stays lit into line 3
  tl.tween(topLit, 1, { at: voice.on(2, 'how many') + 0.7, dur: 0.5, ease: ease.enter });

  // 3 — the tool-call guess moves up one level, both stand on one scale, the higher is kept
  tl.tween(shift, 1, { at: voice.on(3, 'up one level'), dur: 0.7, ease: ease.move });
  tl.tween(toolLbl, 1, { at: voice.on(3, 'tool-call'), dur: 0.5, ease: ease.enter });
  tl.tween(shiftLbl, 1, { at: voice.on(3, 'up one level'), dur: 0.5, ease: ease.enter });
  tl.tween(scale, 1, { at: voice.on(3, 'one scale'), dur: 0.8, ease: ease.draw });
  tl.tween(diffLbl, 1, { at: voice.on(3, 'keeps') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(toolGlow, 1, { at: voice.on(3, 'keeps'), dur: 0.4, ease: ease.enter });
  tl.tween(thinkOut, 1, { at: voice.on(3, 'keeps'), dur: 0.6, ease: ease.enter });
  tl.tween(shiftLbl, 0, { at: voice.on(3, 'keeps'), dur: 0.5, ease: ease.enter });
  tl.tween(toolLbl, 0, { at: voice.on(3, 'keeps'), dur: 0.5, ease: ease.enter });
  tl.tween(barLbl, 0, { at: voice.on(3, 'higher'), dur: 0.5, ease: ease.enter });
  tl.tween(collapse, 1, { at: voice.on(3, 'higher'), dur: 0.8, ease: ease.move });
  tl.tween(scale, 0, { at: voice.on(3, 'higher') + 0.6, dur: 0.6, ease: ease.enter });
  // the card's own "an example" goes as it rises; the bars' one, under them, covers the whole picture from here
  tl.tween(example, 0, { at: voice.at(2) - 0.3, dur: 0.5, ease: ease.enter });
  tl.set(pinOp, 1, voice.on(3, 'higher') + 0.7);
  tl.tween(scoreLbl, 1, { at: voice.on(3, 'higher') + 0.7, dur: 0.5, ease: ease.enter });
  tl.tween(pin, 4, { at: voice.on(3, 'So a job'), dur: voice.on(3, 'scores') - voice.on(3, 'So a job') + 0.2, ease: ease.move });
  tl.tween(levels, 0, { at: voice.on(4, 'At or') - 0.3, dur: 0.4, ease: ease.enter });

  // 4 — the cutoff: at or below stays, above goes up
  tl.tween(cut, 1, { at: voice.on(4, 'At or'), dur: 0.9, ease: ease.draw });
  tl.tween(cutLbl, 1, { at: voice.on(4, 'cutoff'), dur: 0.5, ease: ease.enter });
  tl.tween(ghostPin, 1, { at: voice.on(4, 'the laptop'), dur: 0.9, ease: ease.move });
  tl.tween(ghostCard, 1, { at: voice.on(4, 'the laptop'), dur: 1.2, ease: ease.move });
  tl.tween(ghostPin, 2, { at: voice.on(4, 'Above'), dur: 0.5, ease: ease.enter });
  tl.tween(ghostCard, 2, { at: voice.on(4, 'Above'), dur: 0.5, ease: ease.enter });
  tl.tween(card, AT_TOWER, { at: voice.on(4, 'Above'), dur: 1.3, ease: ease.move });
  tl.tween(scoreLbl, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter });

  // 5 — the cutoff is a dial; the earlier requests stay put, only the line moves through them
  tl.tween(cutLbl, 0, { at: voice.at(5) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(dialLbl, 1, { at: voice.on(5, 'dial'), dur: 0.5, ease: ease.enter });
  tl.tween(knob, 1, { at: voice.on(5, 'cutoff'), dur: 0.6, ease: ease.pop });
  tl.tween(scatter, 1, { at: voice.on(5, 'cutoff'), dur: 0.6, ease: ease.enter });
  tl.tween(cutL, 1.55, { at: voice.on(5, 'Lower'), dur: 1.1, ease: ease.move });
  tl.tween(cutL, 3.3, { at: voice.on(5, 'Raise'), dur: 1.3, ease: ease.move });
  tl.tween(dialLbl, 0, { at: voice.on(6, 'Scoring'), dur: 0.5, ease: ease.enter });
  tl.tween(scatter, 0, { at: voice.on(6, 'Scoring'), dur: 0.6, ease: ease.enter });

  // 6 — scoring kept apart from choosing; the cutoff settles somewhere new as models change
  tl.tween(diffLbl, 0, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(seam, 1, { at: voice.on(6, 'kept apart'), dur: 0.9, ease: ease.move });
  // as models change: the tower's top plate is swapped for a new one, the old cutoff lifts off and a new one settles
  tl.tween(plate, 1, { at: voice.on(6, 'adapt'), dur: 1.4, ease: ease.move });
  tl.tween(swap, 1, { at: voice.on(6, 'adapt'), dur: 0.8, ease: ease.move });
  tl.tween(newCut, 1, { at: voice.on(6, 'adapt') + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(adaptLbl, 1, { at: voice.on(6, 'adapt') + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(card, { ...AT_TOWER, op: 0 }, { at: voice.end(6), dur: 0.6, ease: ease.enter });
  tl.tween(seam, 0, { at: voice.end(6) + 0.3, dur: 0.8, ease: ease.move });

  // 7 — one workspace under both
  tl.tween(slab, 1, { at: voice.on(7, 'Both'), dur: 1.0, ease: ease.move });
  tl.tween(rulerOut, 1, { at: voice.on(7, 'Both'), dur: 0.8, ease: ease.enter });
  tl.tween(lights, 1, { at: voice.on(7, 'same folder'), dur: 0.8, ease: ease.enter });
  tl.tween(slabLbl, 1, { at: voice.on(7, 'same folder'), dur: 0.5, ease: ease.enter });
  tl.tween(editA, 1, { at: voice.on(7, 'tool code'), dur: 0.8, ease: ease.move });
  tl.tween(editB, 1, { at: voice.on(7, 'switching'), dur: 0.8, ease: ease.move });
  tl.tween(slabLbl, 0, { at: voice.end(7) + 0.2, dur: 0.5, ease: ease.enter });

  // 8 — the laptop fails; the cloud retries; file A is rolled back, file B (edited since) is left alone
  tl.tween(card, { ...ON_CUBE, op: 0 }, { at: voice.at(8) - 0.5, dur: 0.01 });
  tl.tween(card, ON_CUBE, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(tryEdit, 1, { at: voice.on(8, 'laptop'), dur: 0.6, ease: ease.move });
  tl.tween(fail, 1, { at: voice.on(8, 'fails'), dur: 0.7, ease: ease.linear });
  tl.tween(ck, 1, { at: voice.at(8), dur: 0.6, ease: ease.enter });
  tl.tween(card, TOWER_UP, { at: voice.on(8, 'cloud retries'), dur: 1.3, ease: ease.move });
  tl.tween(retryLbl, 1, { at: voice.on(8, 'cloud retries'), dur: 0.5, ease: ease.enter });
  tl.tween(other, 1, { at: voice.on(8, 'conflicting'), dur: 0.6, ease: ease.move });
  tl.tween(retryLbl, 0, { at: voice.on(8, 'tries to undo') - 0.1, dur: 0.4, ease: ease.enter });
  // file A: the red stripe lifts out, drops into the bin, the lines close up; "restored" lands as it settles
  const undoEnd = tl.tween(undo, 1, { at: voice.on(8, 'tries to undo'), dur: 1.5, ease: ease.linear });
  tl.tween(restored, 1, { at: undoEnd - 0.25, dur: 0.45, ease: ease.pop });
  // file B: edited again since the checkpoint, so it is held, red stripe and all
  tl.tween(hold, 1, { at: voice.on(8, 'conflicting'), dur: 0.5, ease: ease.pop });
  tl.tween(skip, 1, { at: voice.on(8, 'conflicting'), dur: 0.5, ease: ease.enter });
  tl.tween(restored, 0, { at: voice.on(9, 'routing'), dur: 0.6, ease: ease.enter });
  tl.tween(skip, 0, { at: voice.on(9, 'routing'), dur: 0.6, ease: ease.enter });
  tl.tween(hold, 0, { at: voice.on(9, 'routing'), dur: 0.6, ease: ease.enter });
  tl.tween(ck, 0, { at: voice.on(9, 'routing'), dur: 0.6, ease: ease.enter });

  // 9 — the turn lands at home, facing the other model's turns: caps lit, the work under them out of reach
  tl.tween(recede, 1, { at: voice.on(9, 'routing'), dur: 1.2, ease: ease.move });
  tl.tween(fail, 0, { at: voice.on(9, 'routing'), dur: 0.8, ease: ease.enter });
  tl.tween(card, { ...TOWER_UP, op: 0 }, { at: voice.on(9, 'routing'), dur: 0.5, ease: ease.enter });
  tl.tween(card, { ...ON_CUBE, op: 0 }, { at: voice.on(9, 'routing') + 0.6, dur: 0.01 });
  tl.tween(card, { ...ON_CUBE, y: ON_CUBE.y + 4 }, { at: voice.on(9, 'hard'), dur: 0.9, ease: ease.enter });
  tl.tween(strip, 1, { at: voice.on(9, 'hard'), dur: 1.4, ease: ease.move });
  tl.tween(stripLbl, 1, { at: voice.on(9, 'the other'), dur: 0.5, ease: ease.enter });
  tl.tween(caps, 1, { at: voice.on(9, 'the other'), dur: 0.6, ease: ease.enter });
  tl.tween(ghostWork, 1, { at: voice.on(9, 'not the work'), dur: 1.0, ease: ease.move });

  return {
    tl, life, intro, gate, routerLbl, card, ghosts, alone, words, example, thinkB, toolB, barLbl, shift,
    shiftLbl, toolLbl, scale, diffLbl, toolGlow, thinkOut, collapse, pin, pinOp, scoreLbl, cut, cutL, cutLbl, ghostPin,
    ghostCard, knob, scatter, dialLbl, seam, swap, newCut, slab, lights, editA, editB, slabLbl, fail, tryEdit, other,
    undo, restored, skip, retryLbl, recede, strip, caps, ghostWork, stripLbl, levels, calls, rulerOut, ck, hold,
    topLit, plate, adaptLbl,
  };
}
const scene = buildScene();

function Bar({ x, y1, levels, w, color, op, label, labelOp = 1, lift = 0, squash = 0, glow = 0, topLit = 0 }: { x: number; y1: number; levels: number; w: number; color: string; op: number; label?: string; labelOp?: number; lift?: number; squash?: number; glow?: number; topLit?: number }) {
  if (op <= 0.01 || levels <= 0.01 || squash >= 1) return null;
  const segs: ReactNode[] = [];
  const full = Math.ceil(levels);
  const seg = (k: number, u: number, fillOp: number, key: string, hot = 0) => {
    const h = pos((U - 8) * u);
    const y = y1 - k * U - 4 - h;
    return (
      <g key={key}>
        {hot > 0.01 && <rect x={x - w / 2 - 6} y={y - 6} width={w + 12} height={h + 12} rx={11} fill={INK} opacity={0.12 * hot} />}
        <rect x={x - w / 2} y={y} width={w} height={h} rx={7} fill={color} opacity={fillOp + 0.3 * glow + 0.45 * hot} />
        <rect x={x - w / 2} y={y} width={w} height={h} rx={7} fill="none" stroke={hot > 0.01 ? mix(color, '#ffffff', hot) : color} strokeWidth={1.8 + 1.5 * glow + 1.4 * hot} />
        <rect x={x - w / 2 + 5} y={y + 4} width={4} height={pos(h - 8)} rx={2} fill="#fff" opacity={0.25} />
      </g>
    );
  };
  // the top block (for the tool calls bar, 11 or more calls) is the lit one; the block the shift adds below is not
  for (let k = 0; k < full; k++) segs.push(seg(k + lift, clamp(levels - k), 0.3, `s${k}`, k === full - 1 ? topLit : 0));
  if (lift > 0.01) segs.push(seg(0, lift, 0.3, 'lift'));
  const top = y1 - (levels + lift) * U;
  return (
    <g opacity={op}>
      {glow > 0.01 && <Glow x={x} y={(top + y1) / 2} r={(y1 - top) * 0.42} color={color} op={glow * 0.5} />}
      <g transform={`translate(0 ${y1}) scale(1 ${1 - squash}) translate(0 ${-y1})`}>{segs}</g>
      {label && <Label x={x} y={y1 + 32} text={label} size={28} color={color} op={labelOp} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const tsec = v(scene.life) * voice.duration;
  const intro = v(scene.intro);
  const recede = v(scene.recede);
  const keep = 1 - recede;
  const stay = keep * (1 - v(scene.rulerOut));
  const seam = v(scene.seam);
  const half = seam * 26;

  // ── the ruler: four glass tiers ──
  const ticks: ReactNode[] = [];
  for (let k = 0; k <= 16; k++) {
    const y = levelY(k / 4);
    const major = k % 4 === 0;
    ticks.push(<line key={k} x1={RX - RW / 2 - half - (major ? 26 : 12)} x2={RX - RW / 2 - half - 4} y1={y} y2={y} stroke={CREAM} strokeWidth={major ? 2.4 : 1.2} opacity={major ? 0.85 : 0.45} />);
  }
  const tiers: ReactNode[] = [];
  for (let k = 0; k < 4; k++) {
    const y = levelY(k + 1) + 3;
    tiers.push(
      <g key={k}>
        <rect x={RX - RW / 2 - half} y={y} width={RW / 2} height={U - 6} rx={6} fill={CREAM} fillOpacity={0.05 + k * 0.025} />
        <rect x={RX + half} y={y} width={RW / 2} height={U - 6} rx={6} fill={CREAM} fillOpacity={0.05 + k * 0.025} />
        {seam < 0.05 && <rect x={RX - RW / 2} y={y} width={RW} height={U - 6} rx={8} fill={`url(#${ID}-glass)`} stroke={CREAM} strokeOpacity={0.5} strokeWidth={1.2} />}
        {seam >= 0.05 && (
          <>
            <rect x={RX - RW / 2 - half} y={y} width={RW / 2} height={U - 6} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.5} />
            <rect x={RX + half} y={y} width={RW / 2} height={U - 6} rx={6} fill="none" stroke={CREAM} strokeOpacity={0.5} />
          </>
        )}
      </g>,
    );
  }
  const ruler = (
    <g opacity={intro * stay}>
      <Glow x={RX} y={levelY(2)} r={240} color={CREAM} op={0.22} />
      {tiers}
      <rect x={RX - RW / 2 - 6 - half} y={levelY(0) + 2} width={RW + 12 + 2 * half} height={8} rx={4} fill={CREAM} opacity={0.5} />
      {ticks}
    </g>
  );

  // ── the request card ──
  const card = s.get(scene.card);
  const words = v(scene.words);
  const ghosts = v(scene.ghosts);
  const alone = v(scene.alone);
  const text = 'now do the same for May';
  const shown = text.slice(0, Math.round(words * text.length));
  const cardEl = (pl: Place, key: string, opMul = 1) => {
    const op = pl.op * opMul;
    if (op <= 0.01) return null;
    const bare = key === 'card' ? alone : 0;
    return (
      <g key={key} transform={`translate(${pl.x},${pl.y}) scale(${pl.k})`} opacity={op}>
        <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx={12} fill={CREAM} fillOpacity={0.1 - 0.05 * bare} stroke={CREAM} strokeOpacity={0.85} strokeWidth={1.6 / Math.max(0.4, pl.k)} strokeDasharray={bare > 0.5 ? '10 7' : undefined} />
        <rect x={-CW / 2 + 6} y={-CH / 2 + 6} width={CW - 12} height={12} rx={4} fill={CREAM} opacity={0.5} />
        {key === 'card' && shown && pl.k > 0.7 ? (
          <text x={-CW / 2 + 18} y={12} fontSize={26} fontFamily={FONT} fontWeight={500} fill={INK} dominantBaseline="middle">
            {shown}
          </text>
        ) : (
          [0, 1].map((k) => <rect key={k} x={-CW / 2 + 20} y={-2 + k * 16} width={[200, 140][k]} height={6} rx={3} fill={CREAM} opacity={0.55} />)
        )}
      </g>
    );
  };
  // the two exchanges before it: each a request and a reply; alone, they dim away
  const ghostEls: ReactNode[] = [];
  if (ghosts > 0.01) {
    [2, 1].forEach((k) => {
      const u = stag(ghosts, 2 - k, 2, 0.6);
      if (u <= 0) return;
      const pl: Place = { x: card.x - 34 * k * u - (1 - u) * 60, y: card.y - 30 * k * u, k: card.k * (1 - 0.05 * k), op: 0.6 * u * card.op * (1 - 0.8 * alone) };
      ghostEls.push(
        <g key={k} transform={`translate(${pl.x},${pl.y}) scale(${pl.k})`} opacity={pl.op}>
          <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx={12} fill="#000" fillOpacity={0.6} stroke={CREAM} strokeOpacity={0.6} strokeWidth={1.4} />
          <rect x={-CW / 2 + 16} y={-CH / 2 + 18} width={120} height={8} rx={4} fill={CREAM} opacity={0.6} />
          <rect x={CW / 2 - 156} y={-CH / 2 + 50} width={140} height={8} rx={4} fill={CREAM} opacity={0.4} />
        </g>,
      );
    });
  }

  // ── the bars, then the pin ──
  const shift = v(scene.shift);
  const collapse = v(scene.collapse);
  const thinkX = THINK_X1;
  const toolX = TOOL_X1;
  const barLbl = v(scene.barLbl);
  const toolLevels = v(scene.toolB);
  const shiftLbl = v(scene.shiftLbl);
  const scaleU = v(scene.scale);
  const pinOp = v(scene.pinOp) * stay;
  const pinL = v(scene.pin);
  const pinY = levelY(pinL);
  const pinX = lerp(TOOL_X1, RX, clamp(pinL / 1.2));
  const pinGlow = 0.6 + 0.4 * Math.sin(tsec * 3);

  // the ghost of the tool bar's old top, and the step mark
  const oldTop = levelY(3);
  const stepEl = shift > 0.01 && collapse < 1 && (
    <g opacity={Math.min(1, shift * 1.5) * (1 - collapse)}>
      <line x1={toolX - BAR_W / 2 - 6} x2={toolX + BAR_W / 2 + 6} y1={oldTop} y2={oldTop} stroke={CREAM} strokeWidth={2} strokeDasharray="6 5" opacity={0.6} />
      <line x1={toolX + BAR_W / 2 + 22} x2={toolX + BAR_W / 2 + 22} y1={oldTop - 4} y2={lerp(oldTop - 4, levelY(4) + 8, shift)} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M${toolX + BAR_W / 2 + 14},${lerp(oldTop, levelY(4) + 16, shift)} l8,-10 l8,10`} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  // one scale: the ruler's levels reach across both bars
  const scaleEls: ReactNode[] = [];
  if (scaleU > 0.01) {
    for (let l = 1; l <= 4; l++) {
      const y = levelY(l);
      const x0 = RX - RW / 2;
      const left = lerp(x0, THINK_X1 - BAR_W / 2 - 14, scaleU);
      const right = lerp(RX + RW / 2, TOOL_X1 + BAR_W / 2 + 14, scaleU);
      scaleEls.push(<line key={l} x1={left} x2={right} y1={y} y2={y} stroke={CREAM} strokeWidth={1.4} strokeDasharray="3 6" opacity={0.55 * scaleU} />);
    }
  }

  // the thinking bar's four steps (empty slots above its one block), named level 1 to level 4; once the thinking bar
  // goes, the same names move onto the shared ruler
  const levelsU = v(scene.levels);
  const thinkOut = v(scene.thinkOut);
  const levelsEl = levelsU > 0.01 && (
    <g>
      {[1, 2, 3].map((k) => (
        <rect key={k} x={THINK_X1 - BAR_W / 2} y={levelY(k + 1) + 4} width={BAR_W} height={U - 8} rx={7} fill="none" stroke={CREAM} strokeOpacity={0.4} strokeDasharray="5 5" strokeWidth={1.4} opacity={levelsU * (1 - thinkOut)} />
      ))}
      {LEVELS.map((t, k) => (
        <Label key={t} x={lerp(THINK_X1 - BAR_W / 2 - 14, RX - 112, thinkOut)} y={levelY(k + 0.5)} text={t} size={24} anchor="end" color={CREAM} op={levelsU * stay} />
      ))}
    </g>
  );
  // the tool-call bar's blocks: the paper's call counts, riding up with the blocks on "up one level"
  const callsU = v(scene.calls);
  const topLit = v(scene.topLit);
  const callsEl = callsU > 0.01 && collapse < 1 && (
    <g opacity={1 - collapse}>
      {CALLS.map((t, k) => (
        <Label key={t} x={TOOL_X1 + BAR_W / 2 + 40} y={levelY(k + 0.5 + shift)} text={t} size={24} anchor="start" color={k === 2 ? mix(TOOL_COLOR, '#ffffff', topLit) : TOOL_COLOR} weight={k === 2 ? 600 + Math.round(topLit) * 100 : 600} op={clamp(toolLevels - k)} />
      ))}
      {/* the block the shift adds at the bottom is the paper's lowest tool level: no calls at all */}
      <Label x={TOOL_X1 + BAR_W / 2 + 40} y={levelY(0.5)} text="0 calls" size={24} anchor="start" color={TOOL_COLOR} op={clamp((shift - 0.4) / 0.6)} />
    </g>
  );

  // ── the cutoff ──
  const cutU = v(scene.cut);
  const swap = v(scene.swap);
  const newCut = v(scene.newCut);
  const cutY = levelY(v(scene.cutL)) - swap * 34;
  const cutOp = cutU * (1 - clamp(swap / 0.6)) * stay;
  const newY = lerp(levelY(4.6), levelY(2.1), newCut);
  const cutLine = (y: number, op: number, grow: number, key: string) =>
    op > 0.01 && (
      <g key={key} opacity={op}>
        <line x1={RX - 150 + half} x2={RX - 150 + half + 300 * grow} y1={y} y2={y} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        {v(scene.knob) > 0 && (
          <g opacity={v(scene.knob)}>
            <circle cx={RX + 170 + half} cy={y} r={15} fill="#000" stroke={INK} strokeWidth={2.5} />
            <line x1={RX + 170 + half} y1={y} x2={RX + 170 + half + 10 * Math.cos(tsec * 0.8)} y2={y + 10 * Math.sin(tsec * 0.8)} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          </g>
        )}
      </g>
    );

  // the earlier requests: fixed dots, coloured by the side of the cutoff they fall on
  const scatterU = v(scene.scatter);
  const cutLevel = (RY1 - cutY) / U;
  const dots: ReactNode[] = [];
  let nCloud = 0;
  let nLaptop = 0;
  const moving = SWEEPS.some(([a, b]) => tsec >= a && tsec <= b + 0.25);
  if (scatterU > 0.01) {
    SCATTER.forEach((d, i) => {
      const above = d.l > cutLevel;
      if (above) nCloud++;
      else nLaptop++;
      const x = RX + d.side * d.off;
      const y = levelY(d.l);
      // the moment the line passes a dot, it flashes in its new colour
      const flash = moving ? clamp(1 - Math.abs(cutY - y) / 14) : 0;
      dots.push(
        <g key={i} opacity={scatterU}>
          {flash > 0.01 && <circle cx={x} cy={y} r={9 + 8 * flash} fill="none" stroke={above ? BLUE_HI : AMBER_HI} strokeWidth={2} opacity={flash} />}
          <circle cx={x} cy={y} r={6.5 + 2 * flash} fill={above ? BLUE : AMBER} stroke="#05070c" strokeWidth={1.5} />
        </g>,
      );
    });
  }
  const tally = scatterU > 0.01 && (
    <g opacity={scatterU}>
      <circle cx={876} cy={404} r={8} fill={BLUE} />
      <Label x={894} y={404} text="cloud" size={28} anchor="start" color={BLUE_HI} />
      <Label x={1030} y={404} text={String(nCloud)} size={34} anchor="end" weight={700} color={BLUE_HI} />
      <circle cx={876} cy={444} r={8} fill={AMBER} />
      <Label x={894} y={444} text="laptop" size={28} anchor="start" color={AMBER_HI} />
      <Label x={1030} y={444} text={String(nLaptop)} size={34} anchor="end" weight={700} color={AMBER_HI} />
      <Example x={866} y={480} anchor="start" />
    </g>
  );

  // ghost pin and ghost card (what happens at or below)
  const gp = v(scene.ghostPin);
  const gc = v(scene.ghostCard);
  const gpOp = gp <= 1 ? clamp(gp * 3) * 0.6 : 0.6 * (2 - gp);
  const gpY = lerp(pinY, levelY(1.4), clamp(gp));
  const gcU = clamp(gc);
  const gcOp = (gc <= 1 ? clamp(gc * 3) * 0.5 : 0.5 * (2 - gc)) * card.op;
  const gcPlace: Place = { x: lerp(card.x, ON_CUBE.x, gcU), y: lerp(card.y, ON_CUBE.y, gcU), k: lerp(card.k, 0.3, gcU), op: gcOp };

  // ── the slab and its two files ──
  const slabU = v(scene.slab) * keep;
  const lights = v(scene.lights) * keep;
  const editA = v(scene.editA);
  const editB = v(scene.editB);
  const fail = v(scene.fail);
  const tryEdit = v(scene.tryEdit);
  const other = v(scene.other);
  const undo = v(scene.undo);
  const skip = v(scene.skip);
  const restored = v(scene.restored);
  const failFlicker = fail > 0 && fail < 1 ? (Math.sin(fail * 40) > 0 ? 1 : 0.2) : 1;
  const cubeDark = fail >= 1 ? 1 : fail > 0 ? 1 - failFlicker : 0;
  const sx = lerp(-700, 0, v(scene.slab));
  const slabEl = slabU > 0.01 && (
    <g opacity={slabU} transform={`translate(${sx},0)`}>
      <path d={`M${SLAB.x0},${SLAB.y} L${SLAB.x1},${SLAB.y} L${SLAB.x1 - 40},${SLAB.y + SLAB.d} L${SLAB.x0 - 40},${SLAB.y + SLAB.d} Z`} fill={CREAM} fillOpacity={0.1} stroke={CREAM} strokeOpacity={0.75} strokeWidth={1.6} />
      <path d={`M${SLAB.x0 - 40},${SLAB.y + SLAB.d} L${SLAB.x1 - 40},${SLAB.y + SLAB.d} L${SLAB.x1 - 40},${SLAB.y + SLAB.d + 8} L${SLAB.x0 - 40},${SLAB.y + SLAB.d + 8} Z`} fill={CREAM} fillOpacity={0.14} />
    </g>
  );
  const ckU = v(scene.ck);
  const holdU = v(scene.hold);
  const fileEl = (f: { x: number; y: number }, key: string, extra: ReactNode) => {
    const top = pageTop(f);
    const x0 = f.x - PAGE.w / 2;
    return (
      <g key={key} opacity={slabU}>
        <path d={`M${x0},${top} h${PAGE.w - 20} l20,20 v${PAGE.h - 20} h${-PAGE.w} Z`} fill="#0b0f18" stroke={CREAM} strokeWidth={1.8} strokeLinejoin="round" />
        <path d={`M${x0},${top} h${PAGE.w - 20} l20,20 v${PAGE.h - 20} h${-PAGE.w} Z`} fill={CREAM} fillOpacity={0.08} />
        <path d={`M${x0 + PAGE.w - 20},${top} v20 h20`} fill="none" stroke={CREAM} strokeWidth={1.4} opacity={0.7} />
        {extra}
        {/* the checkpoint: a flag planted at the page's top-left corner, from before the failed try */}
        {ckU > 0.01 && (
          <g opacity={ckU}>
            <line x1={x0 + 6} y1={top + 2} x2={x0 + 6} y2={top - 40 + (1 - ckU) * 20} stroke={CREAM} strokeWidth={2.2} strokeLinecap="round" />
            <path d={`M${x0 + 6},${top - 40 + (1 - ckU) * 20} l-26,8 l26,8 Z`} fill={TEAL_FLAG} />
            <Label x={x0 - 26} y={top - 30} text="checkpoint" size={22} anchor="end" color={TEAL_FLAG} />
          </g>
        )}
      </g>
    );
  };
  // edits as short coloured lines inside the file
  const editLine = (f: { x: number; y: number }, y: number, w: number, color: string, u: number, k: string) =>
    u > 0.01 && <rect key={k} x={f.x - PAGE.w / 2 + 14} y={y - 3.5} width={w * u} height={7} rx={3.5} fill={color} />;
  const stripe = (x: number, y: number, w: number, color: string, op: number, k: string) =>
    op > 0.01 && <rect key={k} x={x} y={y - 5.5} width={w} height={11} rx={3} fill={color} opacity={op} stroke="#05070c" strokeWidth={1} />;
  const beam = (from: [number, number], to: { x: number; y: number }, color: string, u: number, k: string) =>
    u > 0.01 && u < 1 && (
      <g key={k} opacity={Math.sin(Math.PI * u)}>
        <line x1={from[0]} y1={from[1]} x2={to.x} y2={to.y - 70} stroke={color} strokeWidth={5} strokeLinecap="round" />
        <circle cx={to.x} cy={to.y - 70} r={30} fill={color} opacity={0.3} />
      </g>
    );
  const failCol = mix(AMBER, ROSE, fail);
  // file A's failed-try stripe: it sits between rows 1 and 2 and pushes the rows below it down; on undo it rises out
  // of the page, travels to the bin and drops in, and the rows close back up to the checkpoint version
  const lift = clamp(undo / 0.3);
  const travel = clamp((undo - 0.3) / 0.4);
  const drop = clamp((undo - 0.7) / 0.3);
  const gapA = 16 * tryEdit * (1 - clamp(undo / 0.35));
  const slotA = rowY(FILE_A, 1) + 13;
  const stripeW = 84;
  const sxA = lerp(FILE_A.x - PAGE.w / 2 + 14, BIN.x - stripeW / 2, travel);
  const syA = lerp(lerp(slotA, pageTop(FILE_A) - 26, lift), BIN.y + 9, drop);
  const binOp = ckU * slabU;
  const tagEl = (x: number, y: number, text: string, op: number, color: string, key: string) =>
    op > 0.01 && (
      <g key={key} opacity={op}>
        <rect x={x - text.length * 7.4 - 14} y={y - 17} width={text.length * 14.8 + 28} height={34} rx={17} fill="#05070c" fillOpacity={0.85} stroke={color} strokeWidth={1.6} />
        <Label x={x} y={y + 1} text={text} size={24} color={color} />
      </g>
    );
  const bx0 = FILE_B.x - PAGE.w / 2 + 14;
  const filesEl = slabU > 0.01 && (
    <g>
      {/* the bin for failed tries, beside file A */}
      {binOp > 0.01 && (
        <g opacity={binOp}>
          <path d={`M${BIN.x - BIN.w / 2},${BIN.y} l6,${BIN.h} h${BIN.w - 12} l6,${-BIN.h}`} fill="#0b0f18" stroke={CREAM} strokeWidth={1.8} strokeLinejoin="round" />
          {drop > 0 && stripe(sxA, syA, stripeW, ROSE, 1, 'inbin')}
          <Label x={BIN.x} y={BIN.y + BIN.h - 12} text="failed try" size={20} color={CREAM} weight={600} />
        </g>
      )}
      {fileEl(FILE_A, 'a', [
        editLine(FILE_A, rowY(FILE_A, 0), 70, CREAM, 0.6, 'a0'),
        editLine(FILE_A, rowY(FILE_A, 1), 80, AMBER, Math.max(0.6 * (1 - editA), editA), 'ea'),
        editLine(FILE_A, rowY(FILE_A, 2) + gapA, 62, BLUE, Math.max(0.6 * (1 - editB), editB), 'eb'),
        editLine(FILE_A, rowY(FILE_A, 3) + gapA, 76, CREAM, 0.6, 'a3'),
        drop <= 0 && stripe(sxA, syA, stripeW * tryEdit, failCol, tryEdit, 'et'),
      ])}
      {fileEl(FILE_B, 'b', [
        editLine(FILE_B, rowY(FILE_B, 0), 74, CREAM, 0.6, 'b0'),
        editLine(FILE_B, rowY(FILE_B, 1), 60, CREAM, 0.6, 'b1'),
        stripe(bx0, rowY(FILE_B, 1) + 13, stripeW * tryEdit, undo > 0 ? ROSE : failCol, tryEdit, 'bt'),
        editLine(FILE_B, rowY(FILE_B, 2) + 16 * tryEdit, 68, CREAM, 0.6, 'b2'),
        stripe(bx0, rowY(FILE_B, 3) + 16 * tryEdit, stripeW * other, VIOLET, other, 'bo'),
        // the hold mark: a pause stamp landing on the page
        holdU > 0.01 && (
          <g key="hold" opacity={clamp(holdU * 1.5)} transform={`translate(${FILE_B.x + PAGE.w / 2 - 6},${pageTop(FILE_B) + 30}) scale(${lerp(1.7, 1, clamp(holdU))})`}>
            <circle r={21} fill="#05070c" stroke={INK} strokeWidth={2.6} />
            <rect x={-8} y={-10} width={5.5} height={20} rx={2} fill={INK} />
            <rect x={2.5} y={-10} width={5.5} height={20} rx={2} fill={INK} />
          </g>
        ),
      ])}
      {tagEl(FILE_A.x, pageTop(FILE_A) - 72, 'restored', restored * slabU, CREAM, 'ra')}
      {tagEl(FILE_B.x, pageTop(FILE_B) - 72, 'left alone', skip * slabU, CREAM, 'lb')}
      <Label x={FILE_B.x - 40} y={pageTop(FILE_B) - 136} text="edited again since the checkpoint" size={24} color={VIOLET} op={other * ckU * slabU} />
      <Example x={FILE_B.x - 40} y={pageTop(FILE_B) - 108} op={other * ckU * slabU} />
      {beam([CUBE.x + 30, CUBE.y - 20], FILE_A, AMBER_HI, editA, 'ba')}
      {beam([TOWER.x - 40, TOWER.top + TOWER.h], FILE_A, BLUE_HI, editB, 'bb')}
      {beam([CUBE.x + 30, CUBE.y - 20], FILE_A, AMBER_HI, tryEdit, 'bt1')}
      {beam([CUBE.x + 30, CUBE.y - 20], FILE_B, AMBER_HI, tryEdit, 'bt2')}
    </g>
  );
  const lightEl = lights > 0.01 && (
    <g opacity={lights * (1 - fail * 0.5)}>
      <path d={`M${CUBE.x + 20},${CUBE.y - 20} L${SLAB.x0 + 20},${SLAB.y} L${(SLAB.x0 + SLAB.x1) / 2},${SLAB.y + SLAB.d} Z`} fill={AMBER} opacity={0.2 * (1 - cubeDark)} />
      <path d={`M${TOWER.x - 30},${TOWER.top + TOWER.h} L${(SLAB.x0 + SLAB.x1) / 2},${SLAB.y + SLAB.d} L${SLAB.x1},${SLAB.y} Z`} fill={BLUE} opacity={0.18} />
    </g>
  );

  // ── the strip of earlier turns: the other model's (blue) show only their lit caps; the work under them is ghosted ──
  const stripU = v(scene.strip);
  const caps = v(scene.caps);
  const ghostWork = v(scene.ghostWork);
  const stripEls: ReactNode[] = [];
  const reach: ReactNode[] = [];
  if (stripU > 0.01) {
    STRIP_H.forEach((h, i) => {
      const u = stag(stripU, i, STRIP_H.length, 0.45);
      if (u <= 0) return;
      const x = stripX(i) + (1 - u) * 80;
      const y = STRIP_BASE - h;
      const theirs = STRIP_WHO[i] === 'B';
      const tint = theirs ? BLUE : AMBER;
      const g = theirs ? ghostWork : 0;
      const bodyY = y + STRIP_CAP + 4;
      const bodyH = pos(h - STRIP_CAP - 4);
      const nBeads = Math.max(1, Math.floor((bodyH - 20) / 18));
      const capLit = theirs ? caps : 0.4;
      stripEls.push(
        <g key={i} opacity={u}>
          <g opacity={1 - 0.62 * g}>
            <rect x={x} y={bodyY} width={STRIP_W} height={bodyH} rx={8} fill="#05070c" opacity={0.6 * (1 - g)} />
            <rect x={x} y={bodyY} width={STRIP_W} height={bodyH} rx={8} fill={tint} opacity={0.22 * (1 - 0.5 * g)} />
            <rect x={x + 0.5} y={bodyY} width={STRIP_W - 1} height={bodyH} rx={8} fill="none" stroke={CREAM} strokeOpacity={0.65} strokeDasharray={g > 0.3 ? '6 5' : undefined} />
            {Array.from({ length: nBeads }, (_, k) => (
              <circle key={k} cx={x + STRIP_W / 2} cy={STRIP_BASE - 16 - k * 18} r={6} fill={CREAM} opacity={0.5} stroke={CREAM} strokeWidth={1} />
            ))}
          </g>
          {capLit > 0.01 && <rect x={x - 4} y={y - 4} width={STRIP_W + 8} height={STRIP_CAP + 8} rx={8} fill={INK} opacity={0.14 * capLit} />}
          <rect x={x} y={y} width={STRIP_W} height={STRIP_CAP} rx={5} fill={tint} opacity={0.6 + 0.4 * capLit} />
          <rect x={x} y={y} width={STRIP_W} height={STRIP_CAP} rx={5} fill="none" stroke={INK} strokeOpacity={0.5 + 0.5 * capLit} strokeWidth={1.4} />
        </g>,
      );
      // what the laptop model can reach: the caps of the other model's turns, and the whole of its own
      if (u >= 1 && caps > 0.01) {
        const tx = x + STRIP_W / 2;
        const ty = theirs ? y + STRIP_CAP / 2 : y + 8;
        reach.push(<line key={`r${i}`} x1={CUBE.x + 26} y1={CUBE.y - 30} x2={tx} y2={ty} stroke={AMBER_HI} strokeWidth={1.2} strokeDasharray="2 6" opacity={0.5 * caps} />);
      }
    });
  }

  const chipsOp = intro;
  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <Tower id={ID} x={TOWER.x} top={TOWER.top} h={TOWER.h} rise={intro} busy={tsec * 0.35} swap={v(scene.plate)} />
      <Cube x={CUBE.x} y={CUBE.y} s={CUBE.s} wake={intro} dark={cubeDark} pulse={Math.sin(tsec * 2)} />
      {lightEl}
      {slabEl}
      {ruler}
      {filesEl}
      <Gate x={RX} y={levelY(4) - 52} s={1.1} op={v(scene.gate) * stay} spin={tsec * 1.2} />
      <Label x={RX + 46} y={levelY(4) - 62} text="router" size={34} anchor="start" op={v(scene.routerLbl)} />

      {/* the two guesses, then one scale */}
      {scaleEls}
      {levelsEl}
      {callsEl}
      <Bar x={thinkX} y1={RY1} levels={v(scene.thinkB)} w={BAR_W} color={CREAM} op={1 - v(scene.thinkOut)} label="thinking" labelOp={barLbl} />
      <Bar x={toolX} y1={RY1} levels={toolLevels} w={BAR_W} color={TOOL_COLOR} op={1} label="tool calls" labelOp={barLbl} lift={shift} squash={collapse} glow={v(scene.toolGlow) * (1 - collapse)} topLit={v(scene.topLit)} />
      {stepEl}

      {/* the cutoff and the earlier requests */}
      {dots}
      {tally}
      {cutLine(cutY, cutOp, cutU, 'cut')}
      {newCut > 0 && cutLine(newY, newCut * stay, 1, 'new')}

      {/* the pin: the score */}
      {pinOp > 0.01 && (
        <g opacity={pinOp}>
          <Glow x={pinX} y={pinY} r={54} color={INK} op={pinGlow} />
          <line x1={pinX - 74} x2={pinX + 74} y1={pinY} y2={pinY} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <path d={`M${pinX - 96},${pinY} l14,-12 l14,12 l-14,12 Z`} fill={INK} />
        </g>
      )}
      {gpOp > 0.01 && (
        <g opacity={gpOp}>
          <line x1={RX - 74} x2={RX + 74} y1={gpY} y2={gpY} stroke={AMBER_HI} strokeWidth={5} strokeLinecap="round" strokeDasharray="8 7" />
          <path d={`M${RX - 96},${gpY} l14,-12 l14,12 l-14,12 Z`} fill={AMBER_HI} />
        </g>
      )}

      {ghostEls}
      {cardEl(gcPlace, 'ghost')}
      {cardEl(card, 'card')}

      {reach}
      {stripEls}

      {/* labels */}
      <Example x={card.x - (CW / 2) * card.k + 4} y={card.y + (CH / 2) * card.k + 24} anchor="start" op={v(scene.example) * card.op} />
      <Example x={RX} y={RY1 + 64} op={barLbl} />
      <Label x={TOOL_X1 - BAR_W / 2 - 2} y={levelY(4) - 58} text="tool calls:" size={26} anchor="start" color={TOOL_COLOR} op={v(scene.toolLbl)} />
      <Label x={TOOL_X1 - BAR_W / 2 - 2} y={levelY(4) - 28} text="up one level" size={26} anchor="start" color={TOOL_COLOR} op={shiftLbl} />
      <Label x={RX - RW / 2 - 34} y={levelY(4) - 32} text="difficulty" size={28} anchor="end" op={v(scene.diffLbl) * stay} />
      <Label x={pinX + 90} y={pinY} text="score" size={28} anchor="start" op={v(scene.scoreLbl) * pinOp} />
      <Label x={RX + 200 + half} y={cutY} text="cutoff" size={32} anchor="start" op={v(scene.cutLbl) * cutOp} />
      <Label x={RX + 200 + half} y={cutY} text="cutoff: a dial" size={32} anchor="start" op={v(scene.dialLbl) * cutOp} />
      <Label x={RX + RW / 2 + half + 22} y={newY + 32} text="new models," size={27} anchor="start" op={v(scene.adaptLbl) * newCut * stay} />
      <Label x={RX + RW / 2 + half + 22} y={newY + 64} text="adapted routing" size={27} anchor="start" op={v(scene.adaptLbl) * newCut * stay} />
      <Label x={RX - 136} y={levelY(0.3)} text="earlier requests" size={26} anchor="end" op={scatterU} />
      <Label x={RX - 60 - half} y={levelY(4) - 40} text="scoring" size={32} anchor="end" op={seam * keep} />
      <Label x={RX + 60 + half} y={levelY(4) - 40} text="choosing" size={32} anchor="start" op={seam * keep} />
      <Label x={(SLAB.x0 + SLAB.x1) / 2 - 20} y={SLAB.y + SLAB.d + 34} text="one workspace" size={30} op={v(scene.slabLbl)} />
      <Label x={TOWER.x} y={AT_TOWER.y + 40} text="retry in the cloud" size={26} color={BLUE_HI} op={v(scene.retryLbl)} />
      <Label x={stripX(0)} y={STRIP_BASE - 226 - 44} text="request + answer only" size={28} anchor="start" color={BLUE_HI} op={caps} />
      <Label x={(stripX(0) + stripX(5) + STRIP_W) / 2} y={STRIP_BASE + 36} text="the other model's turns" size={30} op={v(scene.stripLbl)} />
      <Chips x={48} y={44} op={chipsOp} />
    </g>
  );
}
export const vizScene = () => scene;
