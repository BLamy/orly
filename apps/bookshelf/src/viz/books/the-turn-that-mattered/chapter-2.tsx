// The Turn That Mattered, chapter 2: one turn is read twice, the hint's gaps on its words add up to its evidence, and a
// belief trace climbs and dips over the twelve beads, one dot per turn, with real numbers (an example). How far a turn
// moves the belief is its credit: −0.9 points at the bathroom, +53.4 at the turn that cools the tomato.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { SceneState } from '../../core';
import {
  ACCENT,
  BATH,
  BEAD_NAMES,
  BELIEF_PCT,
  Bead,
  CARRY,
  Bracket,
  COLD,
  COOL,
  CREDIT_PTS,
  DIM,
  Defs,
  EVIDENCE,
  EVID_TXT,
  Example,
  GAMMA,
  GAUGE,
  Gauge,
  INK,
  LAMP,
  Label,
  Lamp,
  MONO,
  Note,
  SLATE,
  Strike,
  TAKE,
  TURNS,
  beadDiam,
  clamp,
  lerp,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-turn-that-mattered-2';

// the percent gauge, at the left
const GX = 150;
const STRIP_X = 60;
const GTOP = 120;
const GBOT = 460;
const gy = (u: number) => GBOT - (GBOT - GTOP) * u;
const Y50 = gy(0.5);
// the ribbon: from line 7 on it slides right and closes up, to make room for the log-odds ruler
const RY = 420;
const RB = 22;
const X0A = 250;
const SPA = 86;
const X0B = 400;
const SPB = 70;
const bxAt = (i: number, sh: number) => lerp(X0A, X0B, sh) + i * lerp(SPA, SPB, sh);
const NAME_Y = 500;
const BATH_Y = 528;
const EVID_Y = 468;
// the reading
const CY = 250;
const CR = 58;
const LX = 260;
const RX = 1020;
const COPY_UP = 196;
// the agent's words on turn 8, and how much the hint moves each (an example)
const PIECES = ['cool', 'tomato', 'with', 'fridge'];
const GAPS = ['+0.9', '+0.3', '−0.1', '+1.3'];
const GAP_UP = [true, true, false, true];
const CHIP_CX = 300;
const CHIP_Y = 418;
const CHIP_H = 40;
const chipW = (p: string) => p.length * 15 + 26;
const CHIP_GAP = 18;
const chipX: number[] = (() => {
  const widths = PIECES.map(chipW);
  const total = widths.reduce((a, b) => a + b, 0) + CHIP_GAP * (PIECES.length - 1);
  let run = CHIP_CX - total / 2;
  return widths.map((w) => {
    const c = run + w / 2;
    run += w + CHIP_GAP;
    return c;
  });
})();
const EQ_X = 300;
const EQ_Y = 422;
// the zoom on turn 4: older total × 0.95, nothing new
const PX0 = 800;
const PX1 = 1248;
const PY0 = 100;
const PY1 = 342;
const ZX = 1030;
const PPU = 230;
const OLD4 = 0.79;
const NEW4 = 0.75;
// the log-odds ruler and the evidence stack (turn 7 → turn 8)
const RULER_X = 180;
const LPX = 41;
const ly = (L: number) => Y50 - L * LPX;
const STACK_X = 194;
const NEWB_X = 244;
const COL_W = 46;
const CONTRIB = EVIDENCE.slice(0, 7).map((e, j) => e * Math.pow(GAMMA, 6 - j));
const TOTAL7 = CONTRIB.reduce((a, b) => a + b, 0);
const TOTAL7B = GAMMA * TOTAL7;
const TOTAL8 = TOTAL7B + EVIDENCE[COOL];
const RULER_TICKS: [number, string][] = [
  [4, '98%'],
  [2, '88%'],
  [0, '50%'],
  [-2, '12%'],
  [-4, '2%'],
];
// the closing key's calibration beads
const CAL = [
  { pts: 53, x: 888 },
  { pts: 14, x: 1050 },
];
const calR = (pts: number) => (6.6 * Math.sqrt(pts)) / 2;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — one turn lifts out and is read twice
  const ribO = tl.channel('ribO', 0);
  const names = tl.channel('names', 0);
  const lift = tl.channel('lift', 0);
  const split = tl.channel('split', 0);
  const twice = tl.channel('twice', 0);
  const asIs = tl.channel('asIs', 0);
  const slip = tl.channel('slip', 0);
  const train = tl.channel('train', 0);
  tl.set(ribO, 1, 0);
  tl.tween(names, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  const lampY = tl.channel('lampY', 92);
  const lampLight = tl.channel('lampLight', 1);
  tl.tween(lampLight, 0, { at: 0.3, dur: 1.6, ease: ease.move });
  tl.tween(lampY, -110, { at: 0.6, dur: 1.8, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(0, 'same') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(0, 'twice') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(twice, 1, { at: voice.on(0, 'twice'), dur: 0.6, ease: ease.enter });
  tl.tween(asIs, 1, { at: voice.on(0, 'once'), dur: 0.5, ease: ease.enter });
  tl.tween(slip, 1, { at: voice.on(0, 'hint') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(train, 1, { at: voice.on(0, 'only') - 0.05, dur: 0.5, ease: ease.enter });

  // line 1 — the note opens; the reader with the hint is the self-teacher
  const open = tl.channel('open', 0);
  const noteText = tl.channel('noteText', 0);
  const cap = tl.channel('cap', 0);
  tl.tween(open, 1, { at: voice.on(1, 'note') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(noteText, 1, { at: voice.on(1, 'cool') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cap, 1, { at: voice.on(1, 'self-teacher') - 0.1, dur: 0.6, ease: ease.pop });

  // line 2 — turn 8's words under the agent's copy; the hint makes some likelier, one less likely
  const copyY = tl.channel('copyY', CY);
  const chips = tl.channel('chips', 0);
  const chipHead = tl.channel('chipHead', 0);
  const numsUp = tl.channel('numsUp', 0);
  const numDown = tl.channel('numDown', 0);
  const gapLbl = tl.channel('gapLbl', 0);
  tl.tween(twice, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(ribO, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(copyY, COPY_UP, { at: voice.at(2) + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(chips, 1, { at: voice.on(2, 'exact') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(chipHead, 1, { at: voice.on(2, 'text') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(gapLbl, 1, { at: voice.on(2, 'shows'), dur: 0.6, ease: ease.enter });
  tl.tween(numsUp, 1, { at: voice.on(2, 'likelier') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(numDown, 1, { at: voice.on(2, 'less') - 0.1, dur: 0.7, ease: ease.move });

  // line 3 — the four numbers slide into one sum that lands on bead 8 as its evidence; what + means
  const eq = tl.channel('eq', 0);
  const evid = tl.channel('evid', 0);
  const fly = tl.channel('fly', 0);
  const plus = tl.channel('plus', 0);
  tl.tween(eq, 1, { at: voice.on(3, 'one number') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(gapLbl, 0, { at: voice.on(3, 'one number') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(fly, 1, { at: voice.on(3, 'evidence') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(evid, 1, { at: voice.on(3, 'evidence') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(plus, 1, { at: voice.on(3, 'positive') - 0.1, dur: 0.7, ease: ease.enter });

  // line 4 — the belief gauge rises; it starts at how often the group won, 4 of 8; the method's name
  const grow = tl.channel('grow', 0);
  const needle = tl.channel('needle', 0);
  const needleIn = tl.channel('needleIn', 0);
  const caveat = tl.channel('caveat', 0);
  const startLbl = tl.channel('startLbl', 0);
  const name = tl.channel('name', 0);
  const expand = tl.channel('expand', 0);
  const reread = tl.channel('reread', 0);
  const at4 = voice.at(4);
  const absorb = tl.channel('absorb', 0);
  tl.tween(absorb, 1, { at: at4, dur: 0.6, ease: ease.move });
  tl.tween(asIs, 0, { at: at4, dur: 0.5, ease: ease.move });
  tl.tween(train, 0, { at: at4, dur: 0.5, ease: ease.move });
  tl.tween(open, 0, { at: at4, dur: 0.6, ease: ease.move });
  tl.tween(noteText, 0, { at: at4, dur: 0.3, ease: ease.move });
  tl.tween(slip, 0, { at: at4 + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(cap, 0, { at: at4, dur: 0.5, ease: ease.move });
  tl.tween(split, 0, { at: at4, dur: 0.9, ease: ease.move });
  tl.tween(copyY, CY, { at: at4, dur: 0.9, ease: ease.move });
  tl.tween(plus, 0, { at: at4 + 0.8, dur: 0.6, ease: ease.move });
  tl.tween(lift, 0, { at: at4 + 0.8, dur: 1.0, ease: ease.move });
  tl.tween(ribO, 1, { at: at4 + 0.3, dur: 0.8, ease: ease.enter });
  tl.tween(grow, 1, { at: voice.on(4, 'belief') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(caveat, 1, { at: voice.on(4, 'belief') + 0.1, dur: 0.6, ease: ease.enter });
  tl.set(needle, 0.5, 0);
  tl.tween(needleIn, 1, { at: voice.on(4, 'how often') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(startLbl, 1, { at: voice.on(4, 'group') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(name, 1, { at: voice.on(4, 'AgentOPSD') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(expand, 1, { at: voice.on(4, 'on-policy') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(reread, 1, { at: voice.on(4, 'learning') - 0.1, dur: 2.6, ease: ease.linear });

  // line 5 — the trace: up for turns 1–3, down for 4–7; each turn's evidence; turn 4 zoomed in; its credit
  const tr = tl.channel('tr', 0);
  const dash = tl.channel('dash', 0);
  const key = tl.channel('key', 0);
  const takeLbl = tl.channel('takeLbl', 0);
  const wasted = tl.channel('wasted', 0);
  const evNums = tl.channel('evNums', 0);
  const unitTag = tl.channel('unitTag', 0);
  const panel = tl.channel('panel', 0);
  const row2 = tl.channel('row2', 0);
  const peel = tl.channel('peel', 0);
  const row3 = tl.channel('row3', 0);
  const ring4 = tl.channel('ring4', 0);
  const credit4 = tl.channel('credit4', 0);
  tl.tween(name, 0, { at: voice.at(5) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(expand, 0, { at: voice.at(5) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(startLbl, 0, { at: voice.on(5, 'moves') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(dash, 1, { at: voice.on(5, 'moves') - 0.1, dur: 0.8, ease: ease.draw });
  const tUp = voice.on(5, 'up') - 0.1;
  tl.tween(tr, 3, { at: tUp, dur: 0.45, ease: ease.linear });
  tl.tween(needle, BELIEF_PCT[3] / 100, { at: tUp, dur: 0.45, ease: ease.linear });
  tl.tween(key, 1, { at: tUp, dur: 0.5, ease: ease.enter });
  tl.tween(takeLbl, 1, { at: tUp + 0.3, dur: 0.4, ease: ease.enter });
  const tDown = voice.on(5, 'or down') - 0.05;
  tl.tween(tr, 7, { at: tDown, dur: 0.9, ease: ease.linear });
  tl.tween(needle, BELIEF_PCT[7] / 100, { at: tDown, dur: 0.9, ease: ease.linear });
  tl.tween(wasted, 1, { at: tDown + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(evNums, 1, { at: voice.on(5, 'new evidence') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(unitTag, 1, { at: voice.on(5, 'new evidence') - 0.1, dur: 0.6, ease: ease.enter });
  const tOld = voice.on(5, 'older') - 0.1;
  tl.tween(panel, 1, { at: tOld, dur: 0.5, ease: ease.enter });
  tl.tween(ring4, 1, { at: tOld, dur: 0.4, ease: ease.enter });
  tl.tween(needle, BELIEF_PCT[3] / 100, { at: tOld, dur: 0.5, ease: ease.move });
  tl.tween(row2, 1, { at: voice.on(5, 'evidence#2') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(peel, 1, { at: voice.on(5, 'fades') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(needle, BELIEF_PCT[4] / 100, { at: voice.on(5, 'fades') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(row3, 1, { at: voice.on(5, 'fades') + 0.7, dur: 0.5, ease: ease.enter });
  tl.tween(panel, 0, { at: voice.on(5, 'credit') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(credit4, 1, { at: voice.on(5, 'credit') - 0.1, dur: 0.5, ease: ease.pop });

  // line 6 — small step at the bathroom, big jump at the cool-tomato turn: the pivotal turn
  const out5 = voice.end(5) + 0.1;
  tl.tween(evNums, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(unitTag, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(wasted, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(takeLbl, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(ring4, 0, { at: out5, dur: 0.4, ease: ease.move });
  const small = tl.channel('small', 0);
  const big = tl.channel('big', 0);
  const swell = tl.channel('swell', 0);
  const pivot = tl.channel('pivot', 0);
  const bridge = tl.channel('bridge', 0);
  const smallPct = tl.channel('smallPct', 0);
  tl.tween(ring4, 1, { at: voice.on(6, 'stroll') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(small, 1, { at: voice.on(6, 'stroll') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(smallPct, 1, { at: voice.on(6, 'stroll') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(needle, BELIEF_PCT[7] / 100, { at: voice.on(6, 'turn') - 0.3, dur: 0.6, ease: ease.move });
  const tCool = voice.on(6, 'cools') - 0.05;
  tl.tween(tr, 8, { at: tCool, dur: 0.9, ease: ease.move });
  tl.tween(needle, BELIEF_PCT[8] / 100, { at: tCool, dur: 0.9, ease: ease.move });
  tl.tween(big, 1, { at: tCool + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(bridge, 1, { at: tCool + 1.0, dur: 0.6, ease: ease.enter });
  tl.tween(smallPct, 0, { at: tCool + 0.9, dur: 0.5, ease: ease.move });
  tl.tween(swell, 1, { at: voice.on(6, 'moves#2') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(pivot, 1, { at: voice.on(6, 'pivotal') - 0.1, dur: 0.6, ease: ease.enter });

  // line 7 — log-odds: the gauge slides to a strip, a ruler rises; turns 1–7 stack to −0.88; ×0.95, then +2.4
  const out6 = voice.at(7) - 0.6;
  tl.tween(small, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(bridge, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(big, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(pivot, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(credit4, 0, { at: out6, dur: 0.5, ease: ease.move });
  // the bead names and the color key rest while the ruler is worked through; they come back in line 8
  tl.tween(names, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(key, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(ring4, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(caveat, 0, { at: out6, dur: 0.5, ease: ease.move });
  const slide = tl.channel('slide', 0);
  const shift = tl.channel('shift', 0);
  const rule = tl.channel('rule', 0);
  const zeroLbl = tl.channel('zeroLbl', 0);
  const blocks = tl.channel('blocks', 0);
  const shrink = tl.channel('shrink', 0);
  const drop8 = tl.channel('drop8', 0);
  const formula = tl.channel('formula', 0);
  const decayLbl = tl.channel('decayLbl', 0);
  const worked = tl.channel('worked', 0);
  const logm = tl.channel('logm', 0);
  const tLog = voice.on(7, 'log-odds') - 0.1;
  tl.tween(slide, 1, { at: tLog, dur: 1.1, ease: ease.move });
  tl.tween(shift, 1, { at: tLog, dur: 1.1, ease: ease.move });
  tl.tween(rule, 1, { at: tLog + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(logm, 1, { at: tLog + 0.2, dur: 1.1, ease: ease.move });
  tl.tween(zeroLbl, 1, { at: tLog + 0.9, dur: 0.6, ease: ease.enter });
  tl.tween(needle, BELIEF_PCT[7] / 100, { at: tLog, dur: 1.0, ease: ease.move });
  tl.tween(blocks, 1, { at: voice.on(7, 'adds') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(formula, 1, { at: voice.on(7, 'setting') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(decayLbl, 1, { at: voice.on(7, 'older') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(shrink, 1, { at: voice.on(7, 'keeps') - 0.05, dur: 0.6, ease: ease.move });
  const tDrop = voice.on(7, 'ninety-five') + 0.2;
  tl.tween(drop8, 1, { at: tDrop, dur: 0.7, ease: ease.move });
  tl.tween(needle, BELIEF_PCT[8] / 100, { at: tDrop + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(worked, 1, { at: voice.on(7, 'ninety-five') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8 — no second network, no extra attempts; just some extra reading
  const out7 = voice.at(8) - 0.35;
  for (const c of [rule, zeroLbl, blocks, formula, decayLbl, worked]) tl.tween(c, 0, { at: out7, dur: 0.5, ease: ease.move });
  tl.tween(logm, 0, { at: out7, dur: 0.9, ease: ease.move });
  const startBack = tl.channel('startBack', 0);
  tl.tween(names, 1, { at: out7 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(key, 1, { at: out7 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(startBack, 1, { at: out7 + 0.4, dur: 0.5, ease: ease.enter });
  const critic = tl.channel('critic', 0);
  const criticX = tl.channel('criticX', 0);
  const extra = tl.channel('extra', 0);
  const extraX = tl.channel('extraX', 0);
  const noCritic = tl.channel('noCritic', 0);
  const noExtra = tl.channel('noExtra', 0);
  const scan = tl.channel('scan', 0);
  const readLbl = tl.channel('readLbl', 0);
  tl.tween(critic, 1, { at: voice.on(8, 'second') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(criticX, 1, { at: voice.on(8, 'trained') - 0.05, dur: 0.4, ease: ease.draw });
  tl.tween(noCritic, 1, { at: voice.on(8, 'trained') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(extra, 1, { at: voice.on(8, 'no extra') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(noExtra, 1, { at: voice.on(8, 'no extra') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(extraX, 1, { at: voice.on(8, 'needed') - 0.05, dur: 0.4, ease: ease.draw });
  tl.tween(scan, 1, { at: voice.on(8, 'extra#2') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(readLbl, 1, { at: voice.on(8, 'extra#2') - 0.1, dur: 0.5, ease: ease.enter });

  // line 9 — every turn has a score: the rest of the trace, beads sized by their credit, the key with two sizes
  const out8 = voice.at(9) - 0.2;
  for (const c of [critic, extra, noCritic, noExtra, readLbl]) tl.tween(c, 0, { at: out8, dur: 0.5, ease: ease.move });
  const sized = tl.channel('sized', 0);
  const scoreLbl = tl.channel('scoreLbl', 0);
  const calib = tl.channel('calib', 0);
  const band = tl.channel('band', 0);
  const nextTag = tl.channel('nextTag', 0);
  const tScore = voice.on(9, 'every') - 0.1;
  tl.tween(tr, 12, { at: tScore, dur: 1.0, ease: ease.linear });
  tl.tween(needle, BELIEF_PCT[12] / 100, { at: tScore, dur: 1.0, ease: ease.linear });
  tl.tween(sized, 1, { at: voice.on(9, 'score') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(swell, 0, { at: voice.on(9, 'score') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(scoreLbl, 1, { at: voice.on(9, 'score') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(calib, 1, { at: voice.on(9, 'score') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(band, 1, { at: voice.on(9, 'gently') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(nextTag, 1, { at: voice.on(9, 'how') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, ribO, names, lampY, lampLight, lift, split, twice, asIs, slip, train, open, noteText, cap, copyY, chips,
    chipHead, numsUp, numDown, gapLbl, eq, evid, fly, plus, grow, needle, needleIn, caveat, startLbl, name, expand,
    reread, absorb, tr, dash, key, takeLbl, wasted, evNums, panel, row2, peel, row3, ring4, credit4, small, big, swell,
    pivot, slide, shift, rule, zeroLbl, blocks, shrink, drop8, formula, decayLbl, worked, critic, criticX, extra,
    extraX, noCritic, noExtra, scan, readLbl, sized, scoreLbl, calib, band, startBack, unitTag, bridge, smallPct, logm,
    nextTag,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const ribO = s.get(scene.ribO);
  const lift = s.get(scene.lift);
  const split = s.get(scene.split);
  const tr = s.get(scene.tr);
  const swell = s.get(scene.swell);
  const sized = s.get(scene.sized);
  const scan = s.get(scene.scan);
  const reread = s.get(scene.reread);
  const plus = s.get(scene.plus);
  const lampLight = s.get(scene.lampLight);
  const lampY = s.get(scene.lampY);
  const names = s.get(scene.names);
  const shift = s.get(scene.shift);
  const slide = s.get(scene.slide);
  const bob = (i: number) => Math.sin(life * Math.PI * 2 * 9 + i * 0.6) * 2;
  const bx = (i: number) => bxAt(i, shift);
  const sweep = (p: number) => (p > 0 && p < 1 ? lerp(bx(0) - 20, bx(TURNS - 1) + 30, p) : -999);

  // ── the ribbon ──
  const beads = [];
  for (let i = 0; i < TURNS; i++) {
    const lit = clamp(tr - i);
    const isC = i === COOL;
    const rSized = beadDiam(i) / 2;
    const r = lerp(RB * (isC ? 1 + 0.3 * swell : 1), rSized, sized);
    const hit = Math.max(clamp(1 - Math.abs(bx(i) - sweep(scan)) / 60), clamp(1 - Math.abs(bx(i) - sweep(reread)) / 60));
    const up = CREDIT_PTS[i] >= 0;
    const strength = 0.6 + 0.4 * Math.sqrt(Math.abs(CREDIT_PTS[i]) / 53.4);
    beads.push(
      <Bead
        key={i}
        id={ID}
        x={bx(i)}
        y={RY + bob(i) + 30 * (1 - ribO)}
        r={r}
        o={isC ? lerp(0.5, 1, Math.max(lit, 1 - lift)) * (1 - lift * 0.8) : lerp(0.5, 1, lit)}
        alpha={ribO * (isC ? 1 - 0.75 * lift : 1)}
        hot={up ? lit * strength : 0}
        cold={up ? 0 : lit * strength}
        warm={Math.max(hit * 0.8, lampLight)}
        num={i + 1}
        numO={i === BATH || i === COOL ? (isC ? 1 - lift : 1) : 0}
        ring={i === BATH ? s.get(scene.ring4) * 0.9 : 0}
        ringColor={INK}
      />,
    );
  }

  // ── the belief trace: a dot per turn at that turn's belief, joined ──
  const tx = (k: number) => (k === 0 ? bx(0) - 60 : bx(k - 1));
  const logm = s.get(scene.logm);
  const ty = (k: number) => lerp(gy(BELIEF_PCT[k] / 100), ly(k === 0 ? 0 : CARRY[k - 1]), logm);
  const traceEls = [];
  if (tr > 0.001) {
    const pts: string[] = [`M${tx(0).toFixed(1)},${ty(0).toFixed(1)}`];
    for (let k = 1; k <= TURNS; k++) {
      const p = clamp(tr - (k - 1));
      if (p <= 0) break;
      pts.push(`L${lerp(tx(k - 1), tx(k), p).toFixed(1)},${lerp(ty(k - 1), ty(k), p).toFixed(1)}`);
    }
    traceEls.push(<path key="line" d={pts.join('')} fill="none" stroke={GAUGE} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />);
    traceEls.push(<circle key="d0" cx={tx(0)} cy={ty(0)} r={5} fill="#0b0d12" stroke={GAUGE} strokeWidth={2} />);
    for (let k = 1; k <= TURNS; k++) {
      const p = clamp(tr - (k - 1));
      if (p < 0.98) break;
      const col = CREDIT_PTS[k - 1] >= 0 ? ACCENT : COLD;
      traceEls.push(<circle key={`d${k}`} cx={tx(k)} cy={ty(k)} r={6} fill={col} stroke="#0b0d12" strokeWidth={1.5} />);
    }
  }

  // ── the turn being read, and its two copies ──
  const cx = bx(COOL);
  const cx0 = lerp(cx, 640, lift);
  const cy0 = lerp(RY, CY, lift);
  const cr0 = lerp(RB, CR, lift);
  const copyY = s.get(scene.copyY);
  const copies = [];
  if (lift > 0.01) {
    for (const side of [-1, 1] as const) {
      const x = lerp(cx0, side < 0 ? LX : RX, split);
      const y = side < 0 ? lerp(cy0, copyY, split) : cy0;
      copies.push(
        <Bead key={side} id={ID} x={x} y={y + bob(side * 3) * lift} r={cr0} o={1} hot={plus * (side > 0 ? 1 : 0.85)} num={COOL + 1} numO={side > 0 ? lift : clamp(split * 4)} />,
      );
    }
  }
  const slip = s.get(scene.slip);
  const open = s.get(scene.open);
  const noteX = lerp(RX + 44, RX, open);
  const noteY = lerp(CY - 46, 118, open);
  const capO = s.get(scene.cap);

  // ── turn 8's words and the hint's numbers on them ──
  const chips = s.get(scene.chips);
  const numsUp = s.get(scene.numsUp);
  const numDown = s.get(scene.numDown);
  const eq = s.get(scene.eq);
  const absorb = s.get(scene.absorb);
  const fly = s.get(scene.fly);
  const evid = s.get(scene.evid);
  const stripO = chips * (1 - clamp(eq * 1.6));
  const chipTop = CHIP_Y - CHIP_H / 2;
  const chipBot = CHIP_Y + CHIP_H / 2;
  // where each number sits in the one-line sum
  const EQ_W = 15.6;
  const eqParts = ['+0.9', '+0.3', '−0.1', '+1.3'];
  const eqStart = EQ_X - (26 * EQ_W) / 2;
  const eqX = eqParts.map((_, i) => eqStart + (i * 5 + 2) * EQ_W);
  const numEls = [];
  if (chips > 0.01 && absorb < 0.99) {
    for (let i = 0; i < PIECES.length; i++) {
      const upNum = GAP_UP[i];
      const g = upNum ? numsUp : numDown;
      if (g <= 0.01) continue;
      const y0 = upNum ? lerp(chipTop + 6, chipTop - 16, g) : lerp(chipBot - 6, chipBot + 28, g);
      const x = lerp(chipX[i], eqX[i], eq);
      const y = lerp(y0, EQ_Y, eq);
      numEls.push(
        <text key={i} x={x} y={y} textAnchor="middle" fontFamily={MONO} fontSize={lerp(24, 26, eq)} fontWeight={700} fill={upNum ? ACCENT : COLD} opacity={Math.min(g, 1 - absorb)}>
          {GAPS[i]}
        </text>,
      );
    }
  }
  const sumX0 = eqStart + 20 * EQ_W;
  const evX = 336;
  const evNumX = evX + 136;
  const evY = copyY + 12;

  // ── the gauge ──
  const grow = s.get(scene.grow);
  const needleIn = s.get(scene.needleIn);
  const belief = s.get(scene.needle);
  const gxNow = lerp(GX, STRIP_X, slide);
  const gw = lerp(26, 12, slide);

  // ── the zoom on turn 4 ──
  const panel = s.get(scene.panel);
  const row2 = s.get(scene.row2);
  const peel = s.get(scene.peel);
  const row3 = s.get(scene.row3);

  // ── the log-odds ruler and the evidence stack ──
  const rule = s.get(scene.rule);
  const rulerTop = lerp(GBOT - 6, ly(4) - 4, rule);
  const blocks = s.get(scene.blocks);
  const shrink = s.get(scene.shrink);
  const drop8 = s.get(scene.drop8);
  const sc = lerp(1, GAMMA, shrink);
  const stackEls: ReactElement[] = [];
  if (blocks > 0.01) {
    let pos = 0;
    let neg = 0;
    CONTRIB.forEach((c, j) => {
      const a = clamp(blocks * 7 - j);
      if (a <= 0 || Math.abs(c) < 1e-6) return;
      const h = c * sc;
      let y0: number;
      let y1: number;
      if (h > 0) {
        y0 = ly(pos);
        pos += h;
        y1 = ly(pos);
      } else {
        y0 = ly(neg);
        neg += h;
        y1 = ly(neg);
      }
      stackEls.push(
        <rect key={j} x={STACK_X} y={Math.min(y0, y1)} width={COL_W} height={Math.max(1.5, Math.abs(y1 - y0))} fill={h > 0 ? ACCENT : COLD} stroke="#0b0d12" strokeWidth={1} opacity={a * blocks} />,
      );
    });
  }
  const totalV = lerp(lerp(TOTAL7, TOTAL7B, shrink), TOTAL8, clamp(drop8 * 1.25 - 0.25));
  const totalTxt = drop8 > 0.6 ? '+1.56' : shrink > 0.5 ? '−0.84' : '−0.88';
  const totalO = clamp(blocks * 1.2 - 0.2);
  const newTop = ly(TOTAL8);
  const newBot = ly(TOTAL7B);
  const dropOff = (1 - drop8) * -70;

  const critic = s.get(scene.critic);
  const extra = s.get(scene.extra);
  const band = s.get(scene.band);
  const bandX0 = bx(0) - 40;
  const bandX1 = bx(TURNS - 1) + 40;
  const bandW = (bandX1 - bandX0) * band;
  const key = s.get(scene.key);
  const calib = s.get(scene.calib);
  const dash = s.get(scene.dash);
  const dashX0 = lerp(gxNow + gw / 2 + 24, RULER_X + 10, s.get(scene.rule));
  const startBack = s.get(scene.startBack);
  const startO = dash * (1 - clamp(slide * 2)) + startBack;
  const startX = startBack > 0 ? 96 : 190;

  // the brackets on the trace
  const b4x = tx(4) + 16;
  const b8x = tx(8) + 22;
  const small = s.get(scene.small);
  const credit4 = s.get(scene.credit4);
  const big = s.get(scene.big);
  const pivot = s.get(scene.pivot);
  const crit = { cx: 1090, cy: 176, r: 58 };

  return (
    <g>
      <Defs id={ID} />
      <Lamp id={ID} x={640} y={lampY} o={clamp((lampY + 110) / 140)} light={lampLight} floor={RY + 40} />

      {/* the method's name */}
      <Label x={640} y={92} size={34} weight={700} o={s.get(scene.name)}>
        AgentOPSD
      </Label>
      <Label x={640} y={130} size={24} color={DIM} weight={500} o={s.get(scene.expand)}>
        OPSD: on-policy self-distillation
      </Label>

      {/* the key to the beads' colors, and (at the end) two bead sizes */}
      <g opacity={key}>
        <Bead id={ID} x={520} y={68} r={11} o={1} hot={1} />
        <Label x={538} y={76} size={24} anchor="start">
          belief up
        </Label>
        <Bead id={ID} x={680} y={68} r={11} o={1} cold={1} />
        <Label x={698} y={76} size={24} anchor="start">
          belief down
        </Label>
      </g>
      <g opacity={calib}>
        {CAL.map((c) => (
          <g key={c.pts}>
            <Bead id={ID} x={c.x} y={68} r={calR(c.pts)} o={1} hot={1} />
            <Label x={c.x + calR(c.pts) + 10} y={76} size={24} anchor="start">
              {c.pts} points
            </Label>
          </g>
        ))}
      </g>

      {/* the band that hints how gently the scores are used */}
      {band > 0.01 && (
        <g opacity={band}>
          <rect x={bandX0} y={RY - 50} width={bandW} height={96} rx={48} fill={LAMP} opacity={0.06} />
          <rect x={bandX0} y={RY - 50} width={bandW} height={96} rx={48} fill="none" stroke={LAMP} strokeOpacity={0.65} strokeWidth={2} />
        </g>
      )}
      <Label x={(bandX0 + bandX1) / 2} y={556} size={24} color={LAMP} weight={600} o={s.get(scene.nextTag)}>
        every push is capped: next
      </Label>

      {/* the 50% start, across the stage */}
      {dash > 0.01 && (
        <line x1={dashX0} y1={Y50} x2={lerp(dashX0, 1236, dash)} y2={Y50} stroke={INK} strokeOpacity={0.45} strokeWidth={2} strokeDasharray="8 7" />
      )}
      <Label x={startX} y={Y50 + 24} size={22} anchor="start" color={INK} weight={600} o={startO}>
        start 50%
      </Label>
      <Example x={startX} y={Y50 + 50} anchor="start" o={startO} />
      <Label x={1236} y={Y50 - 10} size={22} anchor="end" color={INK} weight={600} o={s.get(scene.zeroLbl)}>
        0 = the 50% start
      </Label>

      {beads}
      {traceEls}

      {/* the hint, rereading the attempt */}
      {reread > 0.01 && reread < 0.99 && (
        <Note x={sweep(reread)} y={RY - 64} w={56} h={26} o={clamp(Math.min(reread * 8, (1 - reread) * 8))} rot={8} />
      )}
      {scan > 0.01 && scan < 0.99 && <Note x={sweep(scan)} y={RY + 46} w={56} h={26} o={clamp(Math.min(scan * 8, (1 - scan) * 8))} rot={8} />}

      {/* each turn's evidence, under its bead */}
      {s.get(scene.evNums) > 0.01 &&
        EVID_TXT.map((t, i) => (i === 8 || i === 10 ? null : (
          <Label key={i} x={bx(i)} y={EVID_Y} size={20} weight={600} color={EVIDENCE[i] > 0 ? ACCENT : EVIDENCE[i] < 0 ? COLD : DIM} o={s.get(scene.evNums)}>
            {t}
          </Label>
        )))}
      {/* the units: evidence is added in log-odds, the gauge reads percent */}
      <Label x={200} y={152} size={22} anchor="start" color={INK} weight={500} o={s.get(scene.unitTag)}>
        evidence: log-odds scale · gauge: percent
      </Label>

      {/* the names of the beads that matter */}
      <Label x={bx(TAKE)} y={NAME_Y} size={22} color={INK} o={s.get(scene.takeLbl)}>
        {BEAD_NAMES[TAKE]}
      </Label>
      <Label x={bx(BATH)} y={lerp(NAME_Y, BATH_Y, s.get(scene.takeLbl))} size={22} color={DIM} o={names * ribO}>
        {BEAD_NAMES[BATH]}
      </Label>
      <Label x={bx(COOL)} y={NAME_Y} size={22} color={INK} o={names * ribO}>
        {BEAD_NAMES[COOL]}
      </Label>
      {/* three wasted moves */}
      <g opacity={s.get(scene.wasted)}>
        <path d={`M${bx(4) - 18},${EVID_Y + 10} L${bx(4) - 18},${EVID_Y + 18} L${bx(6) + 18},${EVID_Y + 18} L${bx(6) + 18},${EVID_Y + 10}`} fill="none" stroke={COLD} strokeWidth={2.5} />
        <Label x={bx(5)} y={EVID_Y + 44} size={20} color={COLD} weight={700}>
          three wasted moves
        </Label>
      </g>

      {/* turn 4: its credit, then its small step */}
      {Math.max(credit4, small) > 0.01 && (
        <g>
          <line x1={tx(3)} y1={ty(3)} x2={b4x + 8} y2={ty(3)} stroke={INK} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 4" opacity={Math.max(credit4, small)} />
          <Bracket x={b4x} y0={ty(3) - 1} y1={ty(4) + 1} side={-1} color={COLD} o={Math.max(credit4, small)} />
          <Label x={tx(4)} y={ty(3) - 30} size={24} weight={700} color={COLD} o={credit4 * (1 - small)}>
            credit −0.9 points
          </Label>
          <Label x={tx(4)} y={ty(3) - 52} size={24} weight={700} color={COLD} o={small}>
            small step: −0.9 points
          </Label>
          <Label x={tx(4)} y={ty(3) - 26} size={22} color={INK} weight={500} o={s.get(scene.smallPct)}>
            (68.7% → 67.8%)
          </Label>
        </g>
      )}
      {/* turn 8: the big jump */}
      {big > 0.01 && (
        <g opacity={big}>
          <line x1={tx(7)} y1={ty(7)} x2={b8x + 8} y2={ty(7)} stroke={INK} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 4" />
          <Bracket x={b8x} y0={ty(7)} y1={ty(8)} side={-1} color={ACCENT} />
          <Label x={b8x + 16} y={ty(8) + 70} size={26} anchor="start" weight={700} color={ACCENT}>
            big jump: +53.4 points
          </Label>
          <Label x={b8x + 16} y={ty(8) + 100} size={22} anchor="start" color={INK} weight={500}>
            (29.3% → 82.7%)
          </Label>
        </g>
      )}
      <g opacity={s.get(scene.bridge)}>
        <Label x={b8x + 16} y={ty(8) + 138} size={22} anchor="start" color={DIM} weight={500}>
          first-order:
        </Label>
        <Label x={b8x + 16} y={ty(8) + 166} size={22} anchor="start" color={INK} weight={600}>
          0.21 × 2.44 ≈ +51 points
        </Label>
      </g>
      <Label x={tx(8)} y={ty(8) - 26} size={28} weight={800} color={INK} o={pivot}>
        pivotal turn
      </Label>
      <Label x={700} y={566} size={24} color={INK} weight={500} o={pivot}>
        in a win, belief up counts for a turn, belief down counts against it
      </Label>

      {/* the gauge */}
      <Gauge id={ID} x={gxNow} top={GTOP} bot={GBOT} value={belief * needleIn} grow={grow} o={grow > 0 ? 1 : 0} needle={needleIn} fill={needleIn} width={gw} />
      {grow > 0.5 && (
        <g opacity={clamp(grow * 2 - 1)}>
          <Label x={lerp(GX - 38, 44, slide)} y={72} size={28} anchor="start" color={GAUGE}>
            belief
          </Label>
          {(
            [
              [0, '0%'],
              [0.5, '50%'],
              [1, '100%'],
            ] as [number, string][]
          ).map(([u, t]) => (
            <g key={t} opacity={1 - clamp(slide * 2)}>
              <line x1={GX - 20} y1={gy(u)} x2={GX - 13} y2={gy(u)} stroke={GAUGE} strokeWidth={2} />
              <Label x={GX - 26} y={gy(u) + 8} size={22} anchor="end" color={DIM} weight={500}>
                {t}
              </Label>
            </g>
          ))}
        </g>
      )}
      <Label x={60} y={100} size={20} anchor="start" color={DIM} weight={500} o={s.get(scene.caveat)}>
        a running guess, not a measured chance
      </Label>

      {/* where the belief starts: the group from chapter one */}
      <g opacity={s.get(scene.startLbl)}>
        <line x1={GX + 36} y1={Y50} x2={GX + 60} y2={Y50} stroke={GAUGE} strokeWidth={2} />
        <Label x={GX + 70} y={Y50 + 9} size={28} anchor="start" color={INK}>
          starts at: group won 4 of 8
        </Label>
        <Example x={GX + 70} y={Y50 + 40} anchor="start" />
      </g>

      {/* the zoom on turn 4: the older total keeps 95%, nothing new comes in */}
      {panel > 0.01 && (
        <g opacity={panel}>
          <line x1={tx(4) + 10} y1={ty(4) - 8} x2={PX0} y2={PY0 + 60} stroke={DIM} strokeWidth={1.5} strokeDasharray="3 6" />
          <rect x={PX0} y={PY0} width={PX1 - PX0} height={PY1 - PY0} rx={14} fill="#10141d" stroke={SLATE} strokeOpacity={0.6} strokeWidth={1.5} />
          <Label x={(PX0 + PX1) / 2} y={PY0 + 30} size={22} color={INK} weight={700}>
            turn 4 zoomed:
          </Label>
          <Label x={(PX0 + PX1) / 2} y={PY0 + 56} size={22} color={DIM} weight={500}>
            totals in log-odds, 0 = 50%
          </Label>
          <line x1={ZX} y1={PY0 + 68} x2={ZX} y2={PY1 - 36} stroke={INK} strokeOpacity={0.7} strokeWidth={2} />
          <Label x={ZX} y={PY1 - 12} size={22} color={DIM} weight={600}>
            0
          </Label>
          {/* row 1: the older total */}
          <rect x={ZX} y={176} width={OLD4 * PPU} height={24} rx={3} fill={GAUGE} opacity={0.85} />
          <Label x={ZX - 10} y={195} size={22} anchor="end" color={INK} weight={500}>
            older total 0.79
          </Label>
          {/* row 2: × 0.95, a slice fades */}
          {row2 > 0.01 && (
            <g opacity={row2}>
              <rect x={ZX} y={216} width={lerp(OLD4, NEW4, peel) * PPU} height={24} rx={3} fill={GAUGE} opacity={0.85} />
              {peel > 0.01 && (
                <rect x={ZX + NEW4 * PPU + 2 + 8 * peel} y={216 + 12 * peel} width={(OLD4 - NEW4) * PPU} height={24} rx={2} fill={COLD} opacity={1 - 0.3 * peel} />
              )}
              <Label x={ZX - 10} y={236} size={24} anchor="end" color={LAMP} weight={700}>
                × 0.95
              </Label>
              <Label x={ZX + OLD4 * PPU + 12} y={276} size={22} anchor="end" color={COLD} weight={700} o={peel}>
                fades −0.04
              </Label>
            </g>
          )}
          {/* row 3: nothing new; the result */}
          {row3 > 0.01 && (
            <g opacity={row3}>
              <rect x={ZX + 2} y={288} width={32} height={22} rx={3} fill="none" stroke={INK} strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="4 4" />
              <Label x={ZX - 10} y={306} size={22} anchor="end" color={INK} weight={500}>
                new evidence 0.0
              </Label>
              <Label x={PX1 - 16} y={306} size={26} anchor="end" color={GAUGE} weight={800}>
                result 0.75
              </Label>
            </g>
          )}
        </g>
      )}

      {/* the log-odds ruler */}
      {rule > 0.01 && (
        <g opacity={clamp(rule * 1.5)}>
          <line x1={RULER_X} y1={GBOT - 6} x2={RULER_X} y2={rulerTop} stroke={GAUGE} strokeWidth={2.5} />
          {RULER_TICKS.map(([L, pct]) => {
            const y = ly(L);
            const a = y >= rulerTop - 2 ? 1 : 0;
            return (
              <g key={L} opacity={a}>
                <line x1={RULER_X - 8} y1={y} x2={RULER_X + 8} y2={y} stroke={GAUGE} strokeWidth={2} />
                <Label x={RULER_X - 12} y={y + 7} size={22} anchor="end" color={INK} weight={700}>
                  {L > 0 ? `+${L}` : L < 0 ? `−${-L}` : '0'}
                  <tspan dx={7} fontSize={20} fontWeight={500} fill={DIM}>
                    {pct}
                  </tspan>
                </Label>
              </g>
            );
          })}
          <Label x={RULER_X - 18} y={72} size={28} anchor="start" color={GAUGE} weight={700}>
            log-odds
          </Label>
        </g>
      )}
      {/* turns 1–7 stacked around zero, then × 0.95, then turn 8's +2.4 on top */}
      {stackEls}
      {drop8 > 0.01 && (
        <g opacity={clamp(drop8 * 2) * s.get(scene.blocks)}>
          <rect x={NEWB_X} y={newTop + dropOff} width={54} height={newBot - newTop} rx={3} fill={ACCENT} stroke="#0b0d12" strokeWidth={1} />
          <Label x={NEWB_X + 27} y={(newTop + newBot) / 2 + dropOff + 7} size={20} weight={800} color="#1c1408">
            +2.4
          </Label>
        </g>
      )}
      {totalO > 0.01 && (
        <g opacity={totalO}>
          <line x1={RULER_X} y1={ly(totalV)} x2={NEWB_X + 58} y2={ly(totalV)} stroke={totalV < 0 ? COLD : ACCENT} strokeWidth={3.5} strokeLinecap="round" />
          <Label x={NEWB_X + 66} y={ly(totalV) + 8} size={24} anchor="start" weight={800} color={totalV < 0 ? COLD : ACCENT}>
            total {totalTxt}
          </Label>
          <Example x={NEWB_X + 66} y={ly(TOTAL7) + 46} anchor="start" />
        </g>
      )}
      <Label x={STACK_X + COL_W / 2 + 4} y={ly(-2.6)} size={24} weight={700} color={LAMP} o={shrink * s.get(scene.blocks)}>
        × 0.95
      </Label>
      <g opacity={s.get(scene.formula)}>
        <Label x={700} y={124} size={28} weight={700}>
          total = <tspan fill={LAMP}>0.95</tspan> × old total + new evidence
        </Label>
      </g>
      <Label x={700} y={162} size={28} weight={600} color={INK} mono o={s.get(scene.worked)}>
        0.95 × (−0.88) + 2.4 = +1.56 → 82.7%
      </Label>
      <Label x={640} y={200} size={24} color={DIM} weight={500} o={s.get(scene.decayLbl)}>
        older evidence × 0.95 each turn
      </Label>

      {/* the read-twice stage */}
      {copies}
      <Label x={LX} y={140} size={28} o={s.get(scene.twice)}>
        same model, read twice
      </Label>
      <Label x={LX} y={copyY + CR + 40} size={28} color={DIM} o={s.get(scene.asIs) * split}>
        as is
      </Label>
      {/* the hint: a slip that opens into a note */}
      <Note x={noteX} y={noteY} w={lerp(56, 330, open)} h={lerp(26, 84, open)} o={slip} rot={lerp(12, 0, open)}>
        <text x={noteX} y={noteY - 4} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#3b2f19" opacity={s.get(scene.noteText)}>
          cool it in the fridge
        </text>
        <text x={noteX} y={noteY + 28} textAnchor="middle" fontFamily={MONO} fontSize={20} fill="#8a4b2a" opacity={s.get(scene.noteText) * s.get(scene.train)}>
          training only
        </text>
      </Note>
      <Label x={RX} y={CY + CR + 42} size={26} color={LAMP} o={s.get(scene.train) * (1 - open)}>
        hint: training only
      </Label>
      <Example x={RX - 180} y={124} anchor="end" o={s.get(scene.noteText)} />
      {capO > 0.01 && (
        <g opacity={capO} transform={`translate(${RX} ${CY - CR + 4}) scale(${0.6 + 0.4 * capO})`}>
          <path d="M-46,-6 L0,-24 L46,-6 L0,12 Z" fill="#1d2230" stroke={INK} strokeWidth={2} />
          <path d="M-24,4 L-24,16 Q0,28 24,16 L24,4" fill="#1d2230" stroke={INK} strokeWidth={2} />
          <path d="M0,-6 L36,4 L36,26" fill="none" stroke={LAMP} strokeWidth={2.5} />
          <circle cx={36} cy={28} r={4} fill={LAMP} />
        </g>
      )}
      <Label x={RX} y={CY + CR + 42} size={30} weight={700} o={capO}>
        self-teacher
      </Label>

      {/* turn 8: what the agent wrote, under the agent's copy */}
      <g opacity={s.get(scene.chipHead) * stripO}>
        <Label x={CHIP_CX - 30} y={chipTop - 54} size={24} color={INK} weight={600}>
          turn 8: what the agent wrote
        </Label>
        <Example x={CHIP_CX + 150} y={chipTop - 54} anchor="start" />
      </g>
      {chips > 0.01 &&
        PIECES.map((p, i) => (
          <g key={p} opacity={stripO}>
            <rect x={chipX[i] - chipW(p) / 2} y={chipTop} width={chipW(p)} height={CHIP_H} rx={8} fill="#1a1f2b" stroke={SLATE} strokeOpacity={0.7} />
            <text x={chipX[i]} y={CHIP_Y + 8} textAnchor="middle" fontFamily={MONO} fontSize={24} fill={INK}>
              {p}
            </text>
          </g>
        ))}
      <Label x={chipX[3] + chipW('fridge') / 2 + 16} y={chipTop - 16} size={24} anchor="start" color={DIM} weight={500} o={s.get(scene.gapLbl) * stripO}>
        gap per piece (log-probability)
      </Label>
      <Label x={chipX[2] + 30} y={chipBot + 28} size={22} anchor="start" color={COLD} weight={500} o={numDown * stripO}>
        the hint finds "with" a little less likely
      </Label>
      {numEls}
      {/* the one-line sum */}
      <g opacity={clamp(eq * 2 - 1) * (1 - absorb)}>
        <text x={sumX0} y={EQ_Y} textAnchor="start" fontFamily={MONO} fontSize={26} fontWeight={700} fill={ACCENT}>
          = +2.4
        </text>
      </g>
      {/* the sum lands on bead 8 as its evidence */}
      {fly > 0.01 && fly < 0.99 && (
        <text x={lerp(sumX0 + 2 * EQ_W, evNumX, fly)} y={lerp(EQ_Y, evY, fly)} fontFamily={MONO} fontSize={lerp(26, 30, fly)} fontWeight={800} fill={ACCENT} opacity={1 - absorb}>
          +2.4
        </text>
      )}
      <g opacity={evid * (1 - absorb)}>
        <Label x={evX} y={evY} size={30} anchor="start" weight={700} color={ACCENT}>
          evidence
        </Label>
        <Label x={evNumX} y={evY} size={30} anchor="start" weight={800} color={ACCENT} mono o={fly >= 0.99 ? 1 : 0}>
          +2.4
        </Label>
      </g>
      <Label x={evX} y={evY + 36} size={22} anchor="start" color={INK} weight={500} o={plus * evid * (1 - absorb)}>
        + = the hint raises the support for winning
      </Label>

      {/* no critic, no extra attempts */}
      {critic > 0.01 && (
        <g opacity={critic}>
          <circle cx={crit.cx} cy={crit.cy - 20 * (1 - critic)} r={crit.r} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="9 8" />
          <Label x={crit.cx} y={crit.cy + 9 - 20 * (1 - critic)} size={28} color={DIM}>
            critic
          </Label>
          <Label x={crit.cx} y={crit.cy + crit.r + 30} size={22} color={DIM} weight={500}>
            a second network
          </Label>
          <Strike x0={crit.cx - 41} y0={crit.cy - 41} x1={crit.cx - 22} y1={crit.cy - 22} u={clamp(s.get(scene.criticX) * 2)} />
          <Strike x0={crit.cx + 20} y0={crit.cy + 20} x1={crit.cx + 41} y1={crit.cy + 41} u={clamp(s.get(scene.criticX) * 2 - 1)} />
        </g>
      )}
      {extra > 0.01 && (
        <g opacity={extra}>
          {[0, 1].map((k) => (
            <g key={k}>
              {Array.from({ length: 8 }, (_, i) => (
                <circle key={i} cx={113 + i * 32} cy={220 + k * 38} r={11} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="4 4" />
              ))}
            </g>
          ))}
          <Strike x0={95} y0={239} x1={355} y1={239} u={s.get(scene.extraX)} />
        </g>
      )}
      <Label x={crit.cx} y={Y50 + 40} size={28} o={s.get(scene.noCritic)}>
        no critic
      </Label>
      <Label x={225} y={180} size={28} o={s.get(scene.noExtra)}>
        no extra attempts
      </Label>
      <Label x={700} y={566} size={28} color={LAMP} o={s.get(scene.readLbl)}>
        extra reading
      </Label>

      {/* every turn has a score */}
      <Label x={700} y={134} size={34} weight={700} o={s.get(scene.scoreLbl)}>
        every turn has a score
      </Label>
      <Label x={670} y={168} size={24} color={DIM} weight={500} o={s.get(scene.scoreLbl)}>
        bigger bead = belief moved more
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
