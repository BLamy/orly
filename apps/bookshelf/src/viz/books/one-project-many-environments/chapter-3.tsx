// One Project, Many Environments, chapter 3: the stack tips into three lanes over the defaults slab, each with its own trigger; runs roll out stamped with their world.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BLUE_LIT,
  Cross,
  DIM,
  JOURNEYS,
  JourneyTile,
  Label,
  OK,
  PREV,
  PREV_LIT,
  PROD,
  PROD_LIT,
  RED,
  RunToken,
  SOFT,
  STAGE,
  STAGE_LIT,
  Slab,
  Tick,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  proj,
  stag,
  textWidth,
  ui,
} from './cast';
import type { View } from './cast';

const voice = voiceTrack(recording);
const UID = 'one-project-many-environments-3';

// ── geometry ───────────────────────────────────────────────────────────────
const X0 = 240; // lanes start here; the trigger sockets sit to their left
const SOCK_X = 158;
type Lay = { y0: number; h0: number; y1: number; h1: number; y2: number; h2: number; xe: number };
const NORMAL: Lay = { y0: 180, h0: 96, y1: 300, h1: 96, y2: 420, h2: 96, xe: 1150 };
const PRODF: Lay = { y0: 210, h0: 210, y1: 360, h1: 60, y2: 435, h2: 60, xe: 1150 };
const STAGEF: Lay = { y0: 135, h0: 60, y1: 280, h1: 200, y2: 435, h2: 60, xe: 1150 };
const PREVF: Lay = { y0: 135, h0: 60, y1: 207, h1: 60, y2: 370, h2: 250, xe: 1150 };
const FINAL: Lay = { y0: 232, h0: 84, y1: 332, h1: 84, y2: 432, h2: 84, xe: 1030 };

const COLORS = [PROD, STAGE, PREV];
const LITS = [PROD_LIT, STAGE_LIT, PREV_LIT];
const NAMES = ['production', 'staging', 'preview'];
const END_TAGS = ['production', 'staging', 'PR 421'];

// the stack from chapter 2, where this chapter starts
const S0: View = { cx: 640, cy: 392, k: 0.78, tilt: 0.9 };
const STACK_H = [90, 180, 270];
const SHEET_W = 720;
const SHEET_D = 300;
const START_QUADS = STACK_H.map((h) => [
  proj(S0, -SHEET_W / 2, -SHEET_D / 2, h),
  proj(S0, SHEET_W / 2, -SHEET_D / 2, h),
  proj(S0, SHEET_W / 2, SHEET_D / 2, h),
  proj(S0, -SHEET_W / 2, SHEET_D / 2, h),
]);
// the fields that were solid on the sheets: staging's variables, preview's URL (normalised sheet coordinates)
const START_FIELDS: ([number, number, number, number] | null)[] = [null, [0.79, 0.14, 0.97, 0.77], [0.03, 0.14, 0.21, 0.77]];

// the week strip in the production lane
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DAY_X = [400, 540, 680, 820, 960];
const DAY_W = 124;

// the pipeline in the staging lane
const PIPE = ['merge', 'deploy', 'done'];
const PIPE_X = [420, 580, 740];
const PIPE_W = 128;

// the links in the pull request (made up)
const LINKS = [
  { text: 'ci.example.com', group: 0, row: 0, match: false },
  { text: 'docs.example.com', group: 0, row: 1, match: false },
  { text: 'preview-421.example.com', group: 1, row: 0, match: true },
  { text: 'status.example.com', group: 1, row: 1, match: false },
];
const GROUP_X = [310, 650];
const PATTERN = 'preview-*.example.com';
const OLD_ADDR = 'preview-421.example.com';

// journeys as columns across the lanes
const COL_X = [478, 640, 802, 964];
const TILE_Y = 140;

// ── small geometry helpers ─────────────────────────────────────────────────
type P = [number, number];
const lerpP = (a: P, b: P, u: number): P => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
function roundedQuad(q: P[], r: number): string {
  const n = q.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = q[i];
    const prev = q[(i + n - 1) % n];
    const next = q[(i + 1) % n];
    const toward = (a: P, b: P): P => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const L = Math.hypot(dx, dy) || 1;
      const rr = Math.min(r, L / 2);
      return [a[0] + (dx / L) * rr, a[1] + (dy / L) * rr];
    };
    const a = toward(p, prev);
    const b = toward(p, next);
    d += `${i === 0 ? 'M' : 'L'} ${a[0].toFixed(1)} ${a[1].toFixed(1)} Q ${p[0].toFixed(1)} ${p[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)} `;
  }
  return `${d}Z`;
}
function bilinear(q: P[], u: number, v: number): P {
  const top = lerpP(q[0], q[1], u);
  const bot = lerpP(q[3], q[2], u);
  return lerpP(top, bot, v);
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const show = tl.channel('show', 0);
  tl.tween(show, 1, { at: 0, dur: 0.45, ease: ease.enter });
  // line 0: the stack tips into lanes; empty sockets
  const spread = tl.channel('spread', 0);
  tl.tween(spread, 1, { at: voice.on(0, 'real rows') - 0.1, dur: 1.5, ease: ease.move });
  const sockets = tl.channel('sockets', 0);
  tl.tween(sockets, 1, { at: voice.on(0, 'what triggers') - 0.1, dur: 0.8, ease: ease.linear });
  const perEnv = tl.channel('perEnv', 0);
  tl.tween(perEnv, 1, { at: voice.on(0, 'what triggers') - 0.1, dur: 0.6, ease: ease.enter });
  const lay = tl.channel<Lay>('lay', NORMAL);

  // line 1: production watches the clock; nightly every weekday; one night late
  const at1 = voice.at(1);
  tl.tween(perEnv, 0, { at: at1 - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(lay, PRODF, { at: at1 - 0.1, dur: 1.1, ease: ease.move });
  const clock = tl.channel('clock', 0);
  tl.tween(clock, 1, { at: voice.on(1, 'watches the clock') - 0.1, dur: 0.7, ease: ease.enter });
  const week = tl.channel('week', 0);
  tl.tween(week, 1, { at: voice.on(1, 'nightly') - 0.1, dur: 1.0, ease: ease.linear });
  const nights = tl.channel('nights', 0); // 0..5: how many nights have run
  const fr = voice.on(1, 'fresh results') - 0.1;
  tl.tween(nights, 3, { at: fr, dur: voice.on(1, 'unless') - fr, ease: ease.linear });
  const lateNote = tl.channel('lateNote', 0);
  tl.tween(lateNote, 1, { at: voice.on(1, 'delays') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(nights, 5, { at: voice.on(1, 'delays') + 0.6, dur: voice.end(1) - voice.on(1, 'delays') + 0.4, ease: ease.linear });

  // line 2: no human; Tuesday night breaks sign in; known before Wednesday standup
  const noHuman = tl.channel('noHuman', 0);
  tl.tween(noHuman, 1, { at: voice.on(2, 'No human') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lateNote, 0, { at: voice.on(2, 'No human') - 0.1, dur: 0.5, ease: ease.move });
  const tue = tl.channel('tue', 0);
  tl.tween(tue, 1, { at: voice.on(2, 'Tuesday night') - 0.1, dur: 0.5, ease: ease.enter });
  const breaks = tl.channel('breaks', 0);
  tl.tween(breaks, 1, { at: voice.on(2, 'breaks') - 0.05, dur: 0.6, ease: ease.enter });
  const wed = tl.channel('wed', 0);
  tl.tween(wed, 1, { at: voice.on(2, 'before Wednesday') - 0.1, dur: 0.7, ease: ease.enter });

  // line 3: staging watches the pipeline
  const at3 = voice.at(3);
  const weekOut = tl.channel('weekOut', 0);
  tl.tween(weekOut, 1, { at: voice.end(2) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(lay, STAGEF, { at: at3 - 0.2, dur: 1.1, ease: ease.move });
  const pipe = tl.channel('pipe', 0);
  tl.tween(pipe, 1, { at: voice.on(3, 'watches the pipeline') - 0.1, dur: 0.9, ease: ease.linear });
  const commit = tl.channel('commit', 0);
  tl.tween(commit, 1, { at: voice.on(3, 'merge') - 0.1, dur: voice.after(3, 'main') - voice.on(3, 'merge') + 0.1, ease: ease.move });
  const flow = tl.channel('flow', 0); // 0..3 boxes filled
  tl.tween(flow, 1, { at: voice.on(3, 'merge') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(flow, 2, { at: voice.on(3, 'deploy') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(flow, 3, { at: voice.on(3, 'finishes') - 0.1, dur: 0.6, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(3, 'completion') - 0.1, dur: 0.6, ease: ease.enter });
  const sTok = tl.channel('sTok', 0);
  tl.tween(sTok, 1, { at: voice.on(3, 'trigger') - 0.1, dur: 1.2, ease: ease.move });

  // line 4: not the merge, the deployment; finished successfully; new code serving
  const notMerge = tl.channel('notMerge', 0);
  tl.tween(notMerge, 1, { at: voice.on(4, 'Not the merge') - 0.05, dur: 0.6, ease: ease.enter });
  const deployLit = tl.channel('deployLit', 0);
  tl.tween(deployLit, 1, { at: voice.on(4, 'deployment') - 0.1, dur: 0.6, ease: ease.enter });
  const okDone = tl.channel('okDone', 0);
  tl.tween(okDone, 1, { at: voice.on(4, 'finished successfully') - 0.1, dur: 0.6, ease: ease.pop });
  const serving = tl.channel('serving', 0);
  tl.tween(serving, 1, { at: voice.on(4, 'new code') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5: pull requests watch the review state; draft; ready; armed
  const at5 = voice.at(5);
  const pipeOut = tl.channel('pipeOut', 0);
  tl.tween(pipeOut, 1, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lay, PREVF, { at: at5 - 0.2, dur: 1.1, ease: ease.move });
  const pr = tl.channel('pr', 0);
  tl.tween(pr, 1, { at: voice.on(5, 'review state') - 0.1, dur: 0.7, ease: ease.enter });
  const draft = tl.channel('draft', 0);
  tl.tween(draft, 1, { at: voice.on(5, 'draft') - 0.1, dur: 0.4, ease: ease.pop });
  const ready = tl.channel('ready', 0);
  tl.tween(ready, 1, { at: voice.on(5, 'ready for review') - 0.1, dur: 0.6, ease: ease.move });
  const armed = tl.channel('armed', 0);
  tl.tween(armed, 1, { at: voice.on(5, 'arms') - 0.1, dur: 0.8, ease: ease.move });

  // line 6: armed is not fired; many links; the URL becomes a pattern
  const notFired = tl.channel('notFired', 0);
  tl.tween(notFired, 1, { at: voice.on(6, 'Armed is not fired') - 0.05, dur: 0.6, ease: ease.enter });
  const links = tl.channel('links', 0);
  tl.tween(links, 1, { at: voice.on(6, 'rarely') - 0.1, dur: voice.after(6, 'one link') - voice.on(6, 'rarely') + 0.2, ease: ease.linear });
  const urlField = tl.channel('urlField', 0);
  tl.tween(urlField, 1, { at: voice.on(6, 'preview environment') - 0.1, dur: 0.6, ease: ease.enter });
  const wipe = tl.channel('wipe', 0);
  tl.tween(wipe, 1, { at: voice.on(6, 'address') - 0.05, dur: 1.0, ease: ease.linear });
  const pat = tl.channel('pat', 0);
  tl.tween(pat, PATTERN.length, { at: voice.on(6, 'its target') - 0.05, dur: 1.3, ease: ease.linear });

  // line 7: search the checks, then the comments; first match wins
  tl.tween(notFired, 0, { at: voice.at(7) - 0.2, dur: 0.5, ease: ease.move });
  const lens = tl.channel<{ x: number; y: number; o: number }>('lens', { x: 300, y: 330, o: 0 });
  tl.tween(lens, { x: 975, y: 281, o: 1 }, { at: voice.on(7, 'search') - 0.1, dur: 0.8, ease: ease.move });
  const patGlow = tl.channel('patGlow', 0);
  tl.tween(patGlow, 1, { at: voice.on(7, 'match the pattern') - 0.1, dur: 1.2, ease: ease.linear });
  const groups = tl.channel('groups', 0);
  tl.tween(groups, 1, { at: voice.on(7, 'checks first') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(groups, 2, { at: voice.on(7, 'then the comments') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(lens, { x: 420, y: 374, o: 1 }, { at: voice.on(7, 'checks first') - 0.15, dur: 0.45, ease: ease.move });
  tl.tween(lens, { x: 420, y: 426, o: 1 }, { at: voice.on(7, 'checks first') + 0.32, dur: 0.3, ease: ease.move });
  const noMatch = tl.channel('noMatch', 0);
  tl.tween(noMatch, 1, { at: voice.on(7, 'checks first') + 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(lens, { x: 800, y: 374, o: 1 }, { at: voice.on(7, 'then the comments') - 0.05, dur: 0.5, ease: ease.move });
  const win = tl.channel('win', 0);
  tl.tween(win, 1, { at: voice.on(7, 'first match wins') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: the match becomes the run's override URL; the run rolls out stamped PR 421; the rest fade; history names its world
  const lift = tl.channel('lift', 0);
  tl.tween(lens, { x: 800, y: 374, o: 0 }, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(8, 'becomes') - 0.1, dur: 1.0, ease: ease.move });
  const pRoll = tl.channel('pRoll', 0);
  tl.tween(pRoll, 1, { at: voice.on(8, 'recorded') - 0.1, dur: 1.4, ease: ease.move });
  const restOut = tl.channel('restOut', 0);
  tl.tween(restOut, 1, { at: voice.on(8, 'becomes') - 0.1, dur: 0.6, ease: ease.move });
  const hist = tl.channel('hist', 0);
  tl.tween(hist, 1, { at: voice.on(8, 'history') - 0.1, dur: 1.2, ease: ease.linear });

  // line 9: the journeys, written once; each trigger picks a world
  const at9 = voice.at(9);
  const prevOut = tl.channel('prevOut', 0);
  tl.tween(prevOut, 1, { at: voice.end(8) + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(lay, FINAL, { at: at9 - 0.1, dur: 1.3, ease: ease.move });
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: voice.on(9, 'Sign in') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tiles, 2, { at: voice.on(9, 'search') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tiles, 3, { at: voice.on(9, 'checkout') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tiles, 4, { at: voice.on(9, 'profile') - 0.1, dur: 0.5, ease: ease.enter });
  const once = tl.channel('once', 0);
  tl.tween(once, 1, { at: voice.on(9, 'written once') - 0.1, dur: 0.6, ease: ease.enter });
  const picks = tl.channel('picks', 0);
  tl.tween(picks, 1, { at: voice.on(9, 'each trigger') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(picks, 2, { at: voice.on(9, 'picks') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(picks, 3, { at: voice.on(9, 'world') - 0.05, dur: 0.6, ease: ease.draw });

  // line 10: no migration; the exclusions table starts empty; every journey everywhere
  const noMig = tl.channel('noMig', 0);
  tl.tween(once, 0, { at: voice.at(10) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(picks, 0, { at: voice.at(10) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(noMig, 1, { at: voice.on(10, 'no migration') - 0.1, dur: 0.6, ease: ease.enter });
  const zero = tl.channel('zero', 0);
  tl.tween(zero, 1, { at: voice.on(10, 'starts empty') - 0.2, dur: 0.6, ease: ease.enter });
  const cells = tl.channel('cells', 0);
  tl.tween(cells, 1, { at: voice.on(10, 'every journey runs') - 0.1, dur: 1.6, ease: ease.linear });
  const today = tl.channel('today', 0);
  tl.tween(today, 1, { at: voice.on(10, 'exactly like today') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(noMig, 0, { at: voice.on(10, 'exactly like today') - 0.1, dur: 0.4, ease: ease.move });

  // line 11: checkout would charge real money in production; one exclusion row; the nightly run skips it
  tl.tween(today, 0, { at: voice.end(10) + 1.2, dur: 0.5, ease: ease.move });
  const charges = tl.channel('charges', 0);
  tl.tween(charges, 1, { at: voice.on(11, 'Stripe checkout') - 0.1, dur: 0.6, ease: ease.enter });
  const excl = tl.channel('excl', 0);
  tl.tween(excl, 1, { at: voice.on(11, 'one exclusion row') - 0.1, dur: 0.7, ease: ease.move });
  const nRoll = tl.channel('nRoll', 0);
  tl.tween(nRoll, 1, { at: voice.on(11, 'nightly run') - 0.1, dur: voice.after(11, 'skips') - voice.on(11, 'nightly run') + 0.2, ease: ease.linear });

  // line 12: three worlds, three triggers, one project; every new run names its world
  tl.tween(charges, 0, { at: voice.at(12) - 0.3, dur: 0.5, ease: ease.move });
  const w3 = tl.channel('w3', 0);
  tl.tween(w3, 1, { at: voice.on(12, 'Three worlds') - 0.1, dur: 0.6, ease: ease.enter });
  const t3 = tl.channel('t3', 0);
  tl.tween(t3, 1, { at: voice.on(12, 'three trigger') - 0.1, dur: 0.6, ease: ease.enter });
  const p1 = tl.channel('p1', 0);
  tl.tween(p1, 1, { at: voice.on(12, 'one project') - 0.1, dur: 0.6, ease: ease.enter });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(12, 'every new run') - 0.1, dur: 1.2, ease: ease.linear });

  return { tl, drift, show, spread, sockets, perEnv, lay, clock, week, nights, lateNote, noHuman, tue, breaks, wed, weekOut, pipe, commit, flow, ring, sTok, notMerge, deployLit, okDone, serving, pipeOut, pr, draft, ready, armed, notFired, links, urlField, wipe, pat, lens, patGlow, groups, noMatch, win, lift, pRoll, restOut, hist, prevOut, tiles, once, picks, noMig, zero, cells, today, charges, excl, nRoll, w3, t3, p1, names };
}
const scene = buildScene();

// ── drawing parts ──────────────────────────────────────────────────────────
function Clock({ x, y, r, t, opacity = 1, pulse = 0 }: { x: number; y: number; r: number; t: number; opacity?: number; pulse?: number }) {
  if (opacity <= 0.004) return null;
  const mA = (t * 40) % 360;
  const hA = (t * 40) / 12;
  const hand = (a: number, L: number, w: number) => {
    const rad = ((a - 90) * Math.PI) / 180;
    return <line x1={x} y1={y} x2={x + Math.cos(rad) * L} y2={y + Math.sin(rad) * L} stroke="#f1f5f9" strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <g opacity={opacity}>
      {pulse > 0.01 && <circle cx={x} cy={y} r={r + 10 + pulse * 18} fill="none" stroke={PROD_LIT} strokeOpacity={1 - pulse} strokeWidth={3} />}
      <circle cx={x} cy={y} r={r} fill="#0d2a1c" stroke={PROD_LIT} strokeWidth={3} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r1 = r * (i % 3 === 0 ? 0.74 : 0.82);
        return <line key={i} x1={x + Math.cos(a) * r1} y1={y + Math.sin(a) * r1} x2={x + Math.cos(a) * r * 0.9} y2={y + Math.sin(a) * r * 0.9} stroke={PROD_LIT} strokeOpacity={0.8} strokeWidth={i % 3 === 0 ? 3 : 1.5} />;
      })}
      {hand(hA, r * 0.45, 4)}
      {hand(mA, r * 0.7, 2.5)}
      <circle cx={x} cy={y} r={3.5} fill="#f1f5f9" />
    </g>
  );
}

function Moon({ x, y, r, opacity = 1 }: { x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="#cbd5e1" />
      <circle cx={x + r * 0.45} cy={y - r * 0.3} r={r * 0.85} fill="#0c1a14" />
    </g>
  );
}

function Sun({ x, y, r, opacity = 1 }: { x: number; y: number; r: number; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.9} fill="#fbbf24" fillOpacity={0.12} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={x + Math.cos(a) * r * 1.3} y1={y + Math.sin(a) * r * 1.3} x2={x + Math.cos(a) * r * 1.7} y2={y + Math.sin(a) * r * 1.7} stroke="#fcd34d" strokeWidth={2.5} strokeLinecap="round" />;
      })}
      <circle cx={x} cy={y} r={r} fill="#fcd34d" />
    </g>
  );
}

function PipeIcon({ x, y, s, opacity = 1 }: { x: number; y: number; s: number; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={30 * s} fill="#2a1e08" stroke={STAGE_LIT} strokeWidth={3} />
      <line x1={x - 16 * s} y1={y} x2={x + 16 * s} y2={y} stroke={STAGE_LIT} strokeWidth={2.5} />
      {[-16, 0, 16].map((dx, i) => (
        <rect key={i} x={x + dx * s - 5 * s} y={y - 5 * s} width={10 * s} height={10 * s} rx={2 * s} fill={i === 2 ? OK : STAGE_LIT} />
      ))}
    </g>
  );
}

function PrCard({ x, y, s, draft, ready, opacity = 1, big = 1 }: { x: number; y: number; s: number; draft: number; ready: number; opacity?: number; big?: number }) {
  if (opacity <= 0.004) return null;
  const w = 104 * s;
  const h = 124 * s;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12 * s} fill="#1c1430" stroke={PREV_LIT} strokeWidth={3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={24 * s} rx={12 * s} fill={PREV} fillOpacity={0.7} />
      {/* a branch glyph */}
      <g stroke="#e9ddff" strokeWidth={3 * s} fill="none" strokeOpacity={0.85}>
        <circle cx={x - 22 * s} cy={y - 10 * s} r={7 * s} />
        <circle cx={x - 22 * s} cy={y + 38 * s} r={7 * s} />
        <circle cx={x + 22 * s} cy={y + 38 * s} r={7 * s} />
        <line x1={x - 22 * s} y1={y - 3 * s} x2={x - 22 * s} y2={y + 31 * s} />
        <path d={`M ${x + 22 * s} ${y + 31 * s} L ${x + 22 * s} ${y + 10 * s} Q ${x + 22 * s} ${y - 4 * s} ${x + 8 * s} ${y - 4 * s} L ${x - 14 * s} ${y - 6 * s}`} />
      </g>
      {big > 0.01 && draft > 0.01 && ready < 0.5 && (
        <g transform={`rotate(-10 ${x} ${y + 8})`} opacity={draft * big * (1 - ready * 2)}>
          <rect x={x - 54} y={y - 8} width={108} height={36} rx={6} fill="#0f172a" fillOpacity={0.85} stroke="#cbd5e1" strokeWidth={3} />
          <text x={x} y={y + 18} fill="#e2e8f0" fontSize={24} fontWeight={850} fontFamily={ui} textAnchor="middle" letterSpacing={2}>
            DRAFT
          </text>
        </g>
      )}
      {big > 0.01 && ready > 0.5 && (
        <g transform={`rotate(-10 ${x} ${y + 8})`} opacity={clamp01((ready - 0.5) * 2) * big}>
          <rect x={x - 58} y={y - 8} width={116} height={36} rx={6} fill="#062a1c" fillOpacity={0.9} stroke={OK} strokeWidth={3} />
          <text x={x} y={y + 18} fill={OK} fontSize={24} fontWeight={850} fontFamily={ui} textAnchor="middle" letterSpacing={2}>
            READY
          </text>
        </g>
      )}
    </g>
  );
}

function Lens({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={30} fill="#ffffff" fillOpacity={0.08} stroke="#f1f5f9" strokeWidth={4} />
      <line x1={x + 21} y1={y + 21} x2={x + 42} y2={y + 42} stroke="#f1f5f9" strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.drift) * voice.duration;
  const show = s.get(S.show);
  const spread = s.get(S.spread);
  const sockets = s.get(S.sockets);
  const perEnv = s.get(S.perEnv);
  const L = s.get(S.lay);
  const clock = s.get(S.clock);
  const week = s.get(S.week);
  const nights = s.get(S.nights);
  const lateNote = s.get(S.lateNote);
  const noHuman = s.get(S.noHuman);
  const tue = s.get(S.tue);
  const breaks = s.get(S.breaks);
  const wed = s.get(S.wed);
  const weekOut = s.get(S.weekOut);
  const pipe = s.get(S.pipe);
  const commit = s.get(S.commit);
  const flow = s.get(S.flow);
  const ring = s.get(S.ring);
  const sTok = s.get(S.sTok);
  const notMerge = s.get(S.notMerge);
  const deployLit = s.get(S.deployLit);
  const okDone = s.get(S.okDone);
  const serving = s.get(S.serving);
  const pipeOut = s.get(S.pipeOut);
  const pr = s.get(S.pr);
  const draft = s.get(S.draft);
  const ready = s.get(S.ready);
  const armed = s.get(S.armed);
  const notFired = s.get(S.notFired);
  const links = s.get(S.links);
  const urlField = s.get(S.urlField);
  const wipe = s.get(S.wipe);
  const pat = s.get(S.pat);
  const lens = s.get(S.lens);
  const patGlow = s.get(S.patGlow);
  const groups = s.get(S.groups);
  const noMatch = s.get(S.noMatch);
  const win = s.get(S.win);
  const lift = s.get(S.lift);
  const pRoll = s.get(S.pRoll);
  const restOut = s.get(S.restOut);
  const hist = s.get(S.hist);
  const prevOut = s.get(S.prevOut);
  const tiles = s.get(S.tiles);
  const once = s.get(S.once);
  const picks = s.get(S.picks);
  const noMig = s.get(S.noMig);
  const zero = s.get(S.zero);
  const cells = s.get(S.cells);
  const today = s.get(S.today);
  const charges = s.get(S.charges);
  const excl = s.get(S.excl);
  const nRoll = s.get(S.nRoll);
  const w3 = s.get(S.w3);
  const t3 = s.get(S.t3);
  const p1 = s.get(S.p1);
  const names = s.get(S.names);

  // lanes
  const ys = [L.y0, L.y1, L.y2];
  const hs = [L.h0, L.h1, L.h2];
  const xe = L.xe;
  const fin = clamp01((1150 - xe) / 120);
  const laneQuad = (i: number): P[] => {
    const y = ys[i];
    const h = hs[i];
    return [
      [X0, y - h / 2],
      [xe, y - h / 2],
      [xe, y + h / 2],
      [X0, y + h / 2],
    ];
  };
  const quads = [0, 1, 2].map((i) => START_QUADS[i].map((p, j) => lerpP(p as P, laneQuad(i)[j], spread)));
  const sockR = (i: number) => Math.max(26, Math.min(54, hs[i] / 2 - 8));
  const focus = (i: number) => clamp01((hs[i] - 84) / 120);

  // the slab behind everything: from the chapter-2 stack to a flat plate
  const slabView: View = {
    cx: 640,
    cy: lerp(S0.cy, 300, spread) + Math.sin(t * 0.5) * 2,
    k: lerp(S0.k, 1, spread),
    tilt: lerp(S0.tilt, 0, spread),
  };
  const slabW = lerp(SHEET_W, 1160, spread);
  const slabD = lerp(SHEET_D, 420, spread);

  // flow along the lanes once each has fired
  const flowOn = [clamp01(clock * 2), clamp01(sTok * 2), clamp01(pRoll * 2)];

  // nightly tokens in the week strip
  const weekO = week * (1 - weekOut);
  const nightArrive = (d: number) => clamp01(nights - d);

  // end-of-lane tokens
  const endX = lerp(1100, 1056, fin);
  const sTokX = lerp(PIPE_X[2] + PIPE_W / 2, endX, sTok);
  const prTokStart: P = [430, ys[2] + 40];
  const pTok = lerpP(prTokStart, [endX, ys[2] + lerp(40, 0, fin)], pRoll);
  const nTokX = lerp(X0 + 20, endX, nRoll);
  const hop = COL_X.map((cx) => bump((nTokX - (cx - 70)) / 140));
  const nTokY = ys[0] - hop[2] * 52;

  const prevO = 1 - prevOut;
  const linkPos = (i: number): P => {
    const lk = LINKS[i];
    const x = GROUP_X[lk.group] + textWidth(lk.text, 22, 500, mono) / 2 + 18;
    const y = ys[2] + 4 + lk.row * 52;
    return [x, y];
  };
  const cardPos: P = [SOCK_X, ys[2]];

  return (
    <g opacity={show}>
      {/* the project-defaults slab */}
      <Slab view={slabView} w={slabW} d={slabD} uid={UID} glow={p1}>
        <rect x={-slabW / 2 + 12} y={-slabD / 2 + 12} width={slabW - 24} height={slabD - 24} rx={18} fill="#06101f" fillOpacity={0.62 * spread * (1 - p1 * 0.25)} />
      </Slab>
      <Label x={640} y={slabView.cy + (slabD / 2) * slabView.k - 18} text="project defaults" size={24} color="#cfe6ff" weight={700} opacity={clamp01(spread * 2 - 1) * (1 - clamp01(lay01(L, NORMAL)))} />

      {/* the lanes (morphing out of the sheets) */}
      {[0, 1, 2].map((i) => {
        const q = quads[i];
        const c = COLORS[i];
        const lit = Math.max(bump(w3 * 1.4 - i * 0.2), stag(names, i, 3, 1) * 0.6);
        return (
          <g key={i}>
            <path d={roundedQuad(q, lerp(8, 20, spread))} fill={mix(c, '#08111f', lerp(0.35, 0.68, spread) - 0.12 * lit)} fillOpacity={lerp(0.35, 0.95, spread) * (i === 2 && pr > 0.01 ? 0.6 + 0.4 * ready : 1)} stroke={mix(c, '#ffffff', 0.3 + 0.3 * lit)} strokeWidth={3 + lit * 2} />
            {/* the solid fields the sheets had, shrinking into the lanes */}
            {START_FIELDS[i] &&
              spread < 0.7 &&
              (() => {
                const [u0, v0, u1, v1] = START_FIELDS[i] as [number, number, number, number];
                const fq = [bilinear(q, u0, v0), bilinear(q, u1, v0), bilinear(q, u1, v1), bilinear(q, u0, v1)];
                return <path d={roundedQuad(fq, 8)} fill={c} fillOpacity={0.9 * (1 - spread / 0.7)} />;
              })()}
            {/* the conveyor marks along the lane's lower edge */}
            {spread > 0.98 &&
              flowOn[i] > 0.01 &&
              Array.from({ length: Math.floor((xe - X0 - 40) / 48) }, (_, j) => {
                const off = (t * 34) % 48;
                const x = X0 + 24 + j * 48 + off;
                if (x > xe - 18) return null;
                const y = ys[i] + hs[i] / 2 - 11;
                return <path key={j} d={`M ${x - 4} ${y - 5} L ${x + 2} ${y} L ${x - 4} ${y + 5}`} fill="none" stroke={LITS[i]} strokeOpacity={0.5 * flowOn[i]} strokeWidth={2} strokeLinecap="round" />;
              })}
          </g>
        );
      })}

      {/* lane names */}
      {spread > 0.5 &&
        [0, 1, 2].map((i) => {
          const f = focus(i);
          const y = lerp(ys[i] + 9, ys[i] - hs[i] / 2 + 36, f);
          let text = NAMES[i];
          if (i === 0 && weekO > 0.5) text = 'production: nightly';
          return <Label key={i} x={X0 + 24} y={y} text={text} size={28} color={mix(COLORS[i], '#ffffff', 0.5)} anchor="start" weight={750} opacity={clamp01(spread * 2 - 1)} />;
        })}

      {/* trigger sockets */}
      {[0, 1, 2].map((i) => {
        const u = stag(sockets, i, 3, 1);
        if (u <= 0.01) return null;
        const r = sockR(i);
        const filled = [clock, pipe * (1 - focus(1) * (1 - pipeOut)), pr][i];
        return (
          <circle key={i} cx={SOCK_X} cy={ys[i]} r={r * (0.7 + 0.3 * u)} fill="#0b1220" fillOpacity={0.6} stroke="#cbd5e1" strokeOpacity={0.8 * u * (1 - clamp01(filled * 2))} strokeWidth={2.5} strokeDasharray="6 6" />
        );
      })}
      <Label x={640} y={64} text="a trigger per environment" size={32} color={SOFT} opacity={perEnv} weight={750} />

      {/* production: the clock */}
      <Clock x={SOCK_X} y={ys[0]} r={sockR(0)} t={t} opacity={clock} pulse={Math.max(nRoll > 0 && nRoll < 0.3 ? nRoll / 0.3 : 0, bump(t3 * 1.5) * 0.8, bump(noHuman * 1.3) * 0.8)} />
      {/* no human: an empty seat beside the clock */}
      {noHuman > 0.01 && weekOut < 0.99 && (
        <g opacity={noHuman * (1 - weekOut)}>
          <circle cx={SOCK_X} cy={ys[0] + sockR(0) + 20} r={10} fill="none" stroke="#cbd5e1" strokeWidth={2.5} strokeDasharray="4 4" />
          <path d={`M ${SOCK_X - 18} ${ys[0] + sockR(0) + 52} Q ${SOCK_X} ${ys[0] + sockR(0) + 28} ${SOCK_X + 18} ${ys[0] + sockR(0) + 52}`} fill="none" stroke="#cbd5e1" strokeWidth={2.5} strokeDasharray="4 4" />
          <Cross x={SOCK_X + 26} y={ys[0] + sockR(0) + 30} s={0.55} color={RED} width={4} />
          <Label x={SOCK_X} y={ys[0] - sockR(0) - 14} text="no human" size={22} color={DIM} weight={650} />
        </g>
      )}

      {/* production: the week strip */}
      {weekO > 0.01 &&
        DAYS.map((d, i) => {
          const u = stag(week, i, 5, 1.5);
          if (u <= 0.01) return null;
          const x = DAY_X[i];
          const top = ys[0] - 52;
          const arrive = nightArrive(i);
          const late = i === 3;
          const isTue = i === 1;
          const isWed = i === 2;
          const hl = isTue ? tue : isWed ? wed : 0;
          const border = isTue && breaks > 0.01 ? mix('#3f5c4c', RED, breaks) : mix('#3f5c4c', PROD_LIT, hl);
          return (
            <g key={d} opacity={u * (1 - weekOut)}>
              <rect x={x - DAY_W / 2} y={top} width={DAY_W} height={132} rx={14} fill="#0c1a14" fillOpacity={0.8} stroke={border} strokeWidth={2 + 2 * Math.max(hl, isTue ? breaks : 0)} />
              <Label x={x} y={top + 30} text={d} size={24} color={late && lateNote > 0.5 && arrive < 1 ? STAGE_LIT : '#d1fae5'} weight={700} />
              <Moon x={x} y={top + 70} r={15} opacity={1 - arrive} />
              <Sun x={x} y={top + 70} r={13} opacity={arrive} />
              {arrive > 0.95 && !(isTue && breaks > 0.01) && <Tick x={x} y={top + 108} s={0.7} color={OK} width={4} />}
              {isWed && wed > 0.01 && (
                <g opacity={wed}>
                  {[-16, 0, 16].map((dx, k) => (
                    <circle key={k} cx={x + dx} cy={top + 108} r={7} fill="#cbd5e1" />
                  ))}
                  <circle cx={x + 34} cy={top + 98} r={7} fill={RED} />
                </g>
              )}
            </g>
          );
        })}
      {/* the nightly tokens rolling from the clock to each night */}
      {weekO > 0.01 &&
        DAYS.map((_, i) => {
          const p = clamp01(nights - i);
          if (p <= 0.01 || p >= 0.999) return null;
          const x = lerp(SOCK_X + sockR(0), DAY_X[i], p);
          return <RunToken key={i} x={x} y={ys[0] + hs[0] / 2 - 18} r={11} opacity={Math.min(1, bump(p) * 3) * (1 - weekOut)} />;
        })}
      {/* Tuesday: sign in breaks */}
      {breaks > 0.01 && weekOut < 0.99 && (
        <g opacity={breaks * (1 - weekOut)}>
          <JourneyTile x={DAY_X[1]} y={ys[0] - 52 + 108} name="sign in" edge={RED} color="#fecdd3" />
          <Label x={DAY_X[1]} y={60} text="Tue night: sign in fails" size={26} color={RED} weight={750} />
        </g>
      )}
      <Label x={DAY_X[2] + 60} y={ys[0] + hs[0] / 2 - 9} text="known by Wed standup" size={26} color={PROD_LIT} opacity={wed * (1 - weekOut)} weight={750} />
      <Label x={DAY_X[3] + 40} y={ys[0] - hs[0] / 2 + 36} text="GitHub schedules can run late" size={22} color={DIM} opacity={lateNote * (1 - weekOut)} weight={600} />

      {/* staging: the pipeline */}
      <PipeIcon x={SOCK_X} y={ys[1]} s={sockR(1) / 30} opacity={pipe} />
      {pipe > 0.01 && pipeOut < 0.99 && (
        <g opacity={(1 - pipeOut) * focus(1)}>
          <line x1={X0 + 40} y1={ys[1] + 20} x2={PIPE_X[0] - PIPE_W / 2} y2={ys[1] + 20} stroke={STAGE_LIT} strokeOpacity={0.6} strokeWidth={3} />
          <Label x={X0 + 60} y={ys[1] + 8} text="main" size={22} family={mono} color={STAGE_LIT} anchor="start" weight={600} opacity={clamp01(commit * 3)} />
          {commit > 0.01 && commit < 0.999 && <circle cx={lerp(X0 + 50, PIPE_X[0] - PIPE_W / 2 - 4, commit)} cy={ys[1] + 20} r={9} fill={STAGE_LIT} />}
          {PIPE.map((name, i) => {
            const u = stag(pipe, i, 3, 1.5);
            const f = clamp01(flow - i);
            const x = PIPE_X[i];
            const dim = i === 0 ? notMerge : 0;
            const boost = i === 1 ? deployLit : 0;
            return (
              <g key={name} opacity={u}>
                {i > 0 && <line x1={PIPE_X[i - 1] + PIPE_W / 2} y1={ys[1] + 20} x2={x - PIPE_W / 2} y2={ys[1] + 20} stroke={STAGE_LIT} strokeOpacity={0.3 + 0.6 * f} strokeWidth={3} />}
                <rect x={x - PIPE_W / 2} y={ys[1] - 14} width={PIPE_W} height={68} rx={14} fill="#1f1606" stroke={mix('#5b4a24', STAGE_LIT, Math.max(f, boost) * (1 - dim * 0.7))} strokeWidth={2.5 + boost * 2} />
                <rect x={x - PIPE_W / 2} y={ys[1] - 14} width={PIPE_W * f} height={68} rx={14} fill={i === 2 && okDone > 0.01 ? mix(STAGE, '#178a5a', okDone) : STAGE} fillOpacity={0.55 * (1 - dim * 0.75)} />
                <Label x={x} y={ys[1] + 29} text={name} size={26} color={dim > 0.5 ? DIM : '#fff7e6'} weight={750} />
                {i === 0 && <Cross x={x + PIPE_W / 2 - 4} y={ys[1] - 14} s={0.8} color={RED} opacity={notMerge} width={5} />}
                {i === 2 && <Tick x={x + PIPE_W / 2 - 2} y={ys[1] - 14} s={0.9} color={OK} opacity={okDone} width={6} />}
              </g>
            );
          })}
          {ring > 0.01 && (
            <rect
              x={PIPE_X[2] - PIPE_W / 2 - 10 - bump(((t * 0.8) % 1)) * 4}
              y={ys[1] - 24 - bump(((t * 0.8) % 1)) * 4}
              width={PIPE_W + 20 + bump(((t * 0.8) % 1)) * 8}
              height={88 + bump(((t * 0.8) % 1)) * 8}
              rx={20}
              fill="none"
              stroke={STAGE_LIT}
              strokeOpacity={ring * 0.9}
              strokeWidth={3}
            />
          )}
          <Label x={PIPE_X[2]} y={ys[1] - 40} text="deploy finished OK" size={26} color={OK} opacity={okDone} weight={750} />
          <Label x={970} y={ys[1] + 84} text="new code should be serving" size={24} color={SOFT} opacity={serving} weight={650} />
        </g>
      )}

      {/* preview: the pull request card, armed */}
      {(() => {
        const big = focus(2);
        const sc = lerp(sockR(2) / 62, 1, big);
        const o = pr;
        if (o <= 0.01) return null;
        const arcR = 82 * sc;
        const half = armed * Math.PI;
        const a0 = Math.PI / 2;
        const ax = (a: number) => SOCK_X + Math.cos(a) * arcR;
        const ay = (a: number) => ys[2] + Math.sin(a) * arcR;
        return (
          <g>
            {armed > 0.01 && (
              <g>
                <circle cx={SOCK_X} cy={ys[2]} r={arcR} fill="none" stroke={PREV_LIT} strokeOpacity={0.25} strokeWidth={6} />
                <path d={`M ${ax(a0)} ${ay(a0)} A ${arcR} ${arcR} 0 0 1 ${ax(a0 + half)} ${ay(a0 + half)}`} fill="none" stroke={PREV_LIT} strokeWidth={6} strokeLinecap="round" />
              </g>
            )}
            <PrCard x={SOCK_X} y={ys[2]} s={sc} draft={draft} ready={ready} opacity={o} big={big} />
            <Label x={SOCK_X} y={ys[2] + arcR + 32} text={notFired > 0.5 ? 'armed, not fired' : 'armed'} size={22} color={PREV_LIT} opacity={armed * big * (1 - prevOut)} weight={750} />
          </g>
        );
      })()}

      {/* preview: the URL field, an address becoming a pattern */}
      {urlField > 0.01 && prevO > 0.01 && (
        <g opacity={urlField * prevO}>
          <Label x={798} y={ys[2] - 81} text="URL" size={24} color={PREV_LIT} anchor="end" weight={750} />
          <rect x={812} y={ys[2] - 108} width={326} height={40} rx={10} fill="#140d24" stroke={mix(PREV_LIT, '#ffffff', patGlow > 0 && patGlow < 1 ? bump(patGlow) : 0)} strokeWidth={2.5 + bump(patGlow) * 2} />
          {pat < 0.5 && (
            <g>
              <Label x={826} y={ys[2] - 81} text={OLD_ADDR.slice(0, Math.round(OLD_ADDR.length * (1 - wipe)))} size={20} family={mono} color="#e9ddff" anchor="start" weight={500} />
            </g>
          )}
          {pat >= 0.5 && <Label x={826} y={ys[2] - 81} text={PATTERN.slice(0, Math.round(pat))} size={20} family={mono} color={PREV_LIT} anchor="start" weight={700} />}
          <Label x={736} y={ys[2] - 81} text="a pattern" size={22} color={DIM} anchor="end" opacity={clamp01(pat / 4)} weight={600} />
        </g>
      )}

      {/* preview: the links */}
      {prevO > 0.01 &&
        LINKS.map((lk, i) => {
          const u = stag(links, i, 4, 1.5);
          if (u <= 0.01) return null;
          const target = linkPos(i);
          const isWin = lk.match;
          const p = lerpP(cardPos, target, u);
          const w = textWidth(lk.text, 22, 500, mono) + 28;
          // the winner lifts onto the run token as its flag
          const flagP = lerpP(target, [pTok[0], pTok[1] - 50], isWin ? lift : 0);
          const pos = isWin ? flagP : p;
          const checked = lk.group === 0 ? noMatch : isWin ? win : clamp01(win * 2);
          const fade = isWin ? 0 : restOut;
          const green = isWin ? win : 0;
          if (isWin && lift > 0.5) return null; // drawn with the token below
          const o = u * (1 - fade) * prevO;
          if (o <= 0.01) return null;
          return (
            <g key={lk.text} opacity={o}>
              <rect x={pos[0] - w / 2} y={pos[1] - 20} width={w} height={40} rx={12} fill={mix('#1e1a2e', '#0f3d2b', green)} stroke={mix('#6b5b95', OK, green)} strokeWidth={2.5 + green * 1.5} />
              <Label x={pos[0]} y={pos[1] + 7} text={lk.text} size={22} family={mono} color={mix('#ddd6fe', '#d1fae5', green)} weight={500} opacity={1 - (lk.group === 0 ? noMatch * 0.45 : !isWin ? win * 0.45 : 0)} />
              {lk.group === 0 && checked > 0.01 && <Cross x={pos[0] + w / 2 + 18} y={pos[1]} s={0.55} color={DIM} opacity={stag(noMatch, lk.row, 2, 1)} width={4} />}
            </g>
          );
        })}
      <Label x={GROUP_X[0]} y={ys[2] - 36} text="1 · checks" size={24} color={SOFT} anchor="start" opacity={clamp01(groups) * prevO * (1 - restOut)} weight={750} />
      <Label x={GROUP_X[1]} y={ys[2] - 36} text="2 · comments" size={24} color={SOFT} anchor="start" opacity={clamp01(groups - 1) * prevO * (1 - restOut)} weight={750} />
      <Label x={linkPos(2)[0] + 60} y={ys[2] + 106} text="first match wins" size={26} color={OK} opacity={win * (1 - restOut) * prevO} weight={750} />
      <Label x={GROUP_X[0] + 120} y={ys[2] + 106} text="made-up links" size={22} color={DIM} opacity={clamp01(links * 2) * (1 - restOut) * prevO} weight={600} />
      <Lens x={lens.x} y={lens.y} opacity={lens.o * prevO} />

      {/* journeys: one row of tiles, written once */}
      {JOURNEYS.map((j, i) => {
        const u = clamp01(tiles - i);
        if (u <= 0.01) return null;
        return <JourneyTile key={j} x={COL_X[i]} y={TILE_Y - (1 - u) * 20} name={j} opacity={u} card={j === 'checkout' ? charges : 0} edge={j === 'checkout' && charges > 0.5 ? RED : undefined} />;
      })}
      <Label x={COL_X[1] + 80} y={64} text="written once" size={28} color={SOFT} opacity={once} weight={750} />
      {/* each trigger picks the world: one connector from the row of journeys into each lane */}
      {picks > 0.01 &&
        (() => {
          const bx = 214;
          const top = TILE_Y;
          const u0 = clamp01(picks);
          const last = Math.min(2, Math.floor(Math.max(0, picks - 0.001)));
          const yEnd = lerp(top, ys[last] - 26, last === 0 ? u0 : 1);
          return (
            <g>
              <path d={`M ${COL_X[0] - 80} ${top} L ${bx + 12} ${top} Q ${bx} ${top} ${bx} ${top + 12} L ${bx} ${yEnd}`} fill="none" stroke="#cbd5e1" strokeOpacity={0.8 * Math.min(1, picks * 2)} strokeWidth={3} />
              {[0, 1, 2].map((i) => {
                const u = clamp01(picks - i);
                if (u <= 0.01) return null;
                const y = ys[i] - 26;
                const x1 = lerp(bx, X0 + 36, u);
                return (
                  <g key={i}>
                    <line x1={bx} y1={y} x2={x1} y2={y} stroke={LITS[i]} strokeWidth={3.5} />
                    <path d={`M ${x1 - 10} ${y - 8} L ${x1} ${y} L ${x1 - 10} ${y + 8}`} fill="none" stroke={LITS[i]} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                );
              })}
            </g>
          );
        })()}

      {/* the exclusions table: 0 rows, then 1 */}
      {zero > 0.01 && (
        <g opacity={zero}>
          <text x={1150} y={160} fill={excl > 0.5 ? RED : SOFT} fontSize={80} fontWeight={800} fontFamily={ui} textAnchor="middle">
            {excl > 0.5 ? '1' : '0'}
          </text>
          <Label x={1150} y={190} text={excl > 0.5 ? 'exclusion' : 'exclusions'} size={24} color={excl > 0.5 ? RED : DIM} weight={700} />
        </g>
      )}
      <Label x={640} y={64} text="no migration" size={32} color={SOFT} opacity={noMig} weight={750} />
      <Label x={640} y={64} text="same as today" size={32} color={OK} opacity={today} weight={750} />
      <Label x={COL_X[2]} y={64} text="real charges in production" size={26} color={RED} opacity={charges} weight={750} />

      {/* cells where the journeys cross the lanes */}
      {cells > 0.01 &&
        [0, 1, 2].map((li) =>
          COL_X.map((cx, ci) => {
            const u = stag(cells, ci * 3 + li, 12, 3);
            if (u <= 0.01) return null;
            const isEx = li === 0 && ci === 2;
            const ex = isEx ? excl : 0;
            const y = ys[li];
            return (
              <g key={`${li}-${ci}`} opacity={u}>
                <rect x={cx - 46} y={y - 25} width={92} height={50} rx={12} fill={mix(mix('#111827', COLORS[li], 0.6), '#4c0d1a', ex)} stroke={mix(LITS[li], RED, ex)} strokeWidth={2 + ex} />
                <Tick x={cx + 1} y={y + 1} s={0.8} color="#f8fafc" opacity={1 - ex} width={4} />
                <Cross x={cx} y={y} s={0.9 * (0.6 + 0.4 * ex)} color={RED} opacity={ex} width={5} />
              </g>
            );
          }),
        )}

      {/* the runs that came out of the lanes, each stamped with its world */}
      {sTok > 0.01 && (
        <RunToken x={sTokX} y={ys[1] + lerp(20, 0, fin)} r={17} tag={END_TAGS[1]} color={STAGE} opacity={clamp01(sTok * 4)} tagOpacity={clamp01((sTok - 0.6) * 3)} />
      )}
      {(lift > 0.01 || pRoll > 0.01) && (
        <g>
          <RunToken x={pTok[0]} y={pTok[1]} r={17} tag={pRoll > 0.3 ? END_TAGS[2] : undefined} color={PREV} opacity={clamp01(lift * 3)} tagOpacity={clamp01((pRoll - 0.3) * 3)} />
          {/* the override flag */}
          {lift > 0.5 && prevO > 0.01 && (
            <g opacity={prevO}>
              {(() => {
                const fw = textWidth(OLD_ADDR, 22, 500, mono) + 28;
                const fx = Math.min(pTok[0], 1240 - fw / 2 - 4);
                return (
                  <g>
                    <line x1={pTok[0]} y1={pTok[1] - 17} x2={pTok[0]} y2={pTok[1] - 30} stroke="#d1fae5" strokeWidth={3} />
                    <rect x={fx - fw / 2} y={pTok[1] - 70} width={fw} height={40} rx={12} fill="#0f3d2b" stroke={OK} strokeWidth={3} />
                    <Label x={fx} y={pTok[1] - 43} text={OLD_ADDR} size={22} family={mono} color="#d1fae5" weight={500} />
                    <Label x={pTok[0] - 30} y={pTok[1] + 8} text="override URL" size={22} color={DIM} anchor="end" weight={650} opacity={clamp01((lift - 0.6) * 3) * (1 - clamp01(pRoll * 3))} />
                  </g>
                );
              })()}
            </g>
          )}
          {hist > 0.01 && hist < 0.999 && <circle cx={pTok[0]} cy={pTok[1]} r={20 + hist * 30} fill="none" stroke={PREV_LIT} strokeOpacity={1 - hist} strokeWidth={3} />}
        </g>
      )}
      {nRoll > 0.01 && (
        <RunToken x={nTokX} y={nTokY} r={17} tag={nRoll > 0.95 ? END_TAGS[0] : undefined} color={PROD} tagOpacity={clamp01((nRoll - 0.95) * 20)} />
      )}
      {/* the stamped names glow when the last line says so */}
      {names > 0.01 &&
        [0, 1, 2].map((i) => {
          const u = stag(names, i, 3, 1);
          if (u <= 0.01 || u >= 0.999) return null;
          return <circle key={i} cx={endX} cy={ys[i]} r={20 + u * 34} fill="none" stroke={LITS[i]} strokeOpacity={1 - u} strokeWidth={3} />;
        })}

      {/* the summary along the top */}
      {(() => {
        const parts = [
          { text: 'three worlds', u: w3 },
          { text: 'three triggers', u: t3 },
          { text: 'one project', u: p1 },
        ];
        const size = 32;
        const gap = 40;
        const widths = parts.map((p) => textWidth(p.text, size, 750));
        const total = widths.reduce((a, b) => a + b, 0) + gap * 2;
        let x = 640 - total / 2;
        return parts.map((p, i) => {
          const x0 = x;
          x += widths[i] + gap;
          return (
            <g key={p.text}>
              <Label x={x0} y={64} text={p.text} size={size} color={i === 2 ? BLUE_LIT : SOFT} anchor="start" opacity={p.u} weight={750} />
              {i < 2 && <circle cx={x0 + widths[i] + gap / 2} cy={54} r={4} fill={DIM} opacity={parts[i + 1].u} />}
            </g>
          );
        });
      })()}
    </g>
  );
}

/** how close the current lane layout is to a given one (1 = far, 0 = there) */
function lay01(a: Lay, b: Lay): number {
  return Math.abs(a.y0 - b.y0) / 40 + Math.abs(a.h0 - b.h0) / 60;
}

export const vizScene = () => scene;
