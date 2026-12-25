// Grading the Unknown, chapter 4: the gauge as a score scale over the whole benchmark. Thirty of forty-one open
// problems rise past the reference, the best agent fills the gauge to about 51, two bars show how unevenly agents beat
// the reference, forty-five results are rebuilt (thirty-eight confirmed, seven not rebuilt), one new result lifts out
// and unfolds into five charges with eighteen balance points, which leave before a four-charge result that was not new
// stands alone, and the chapter ends with the chapter 1 gauge closed at 24
// and a green-stamped certificate pinned beside it.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  AMBER,
  BRASS,
  Claim,
  ClockRing,
  DIM,
  ErrorColumn,
  FILE,
  FONT,
  FileBook,
  GAP,
  GLASS,
  Gauge,
  Haze,
  INK,
  Label,
  Loupe,
  Mark,
  PASS,
  Padlock,
  RecordLine,
  Seal,
  Stamp,
  clamp,
  gy,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import type { GaugeGeom, Pt } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'grading-the-unknown-4';

const G: GaugeGeom = { x: 360, top: 96, bot: 470, w: 128 };
const RIGHT = G.x + G.w / 2;
const LEFT = G.x - G.w / 2;
const SY = (v: number) => gy(G, v, 0, 105);
const SY20 = SY(20);
const BY = (v: number) => gy(G, v, 0, 20); // balance points
const DY16 = gy(G, 16, 0, 28); // the chapter 1 distance face
const DY24 = gy(G, 24, 0, 28);
const CHARGE = '#c4b5fd';
const BEST = '#eaf2ff';
const PALE = '#9fb0c4';

// ── twenty agents, each a model paired with its tools (pins); one is the top agent ──
const N_AGENTS = 20;
const BEST_I = 13;
const PINS = Array.from({ length: N_AGENTS }, (_, i) => ({ x: 730 + i * 26 }));
const PIN_BASE = 470;
const PIN_H = 90;
const AG_C: Pt = [977, 330];

// ── 41 open problems ──
const NOT_BEATEN = [3, 7, 12, 16, 20, 25, 29, 31, 35, 38, 40];
const DOTS = Array.from({ length: 41 }, (_, i) => ({ below: [740 + (i % 14) * 32, 416 + Math.floor(i / 14) * 20] as Pt, from: i % N_AGENTS }));
const BEAT_ORDER = new Map<number, number>();
const STAY_ORDER = new Map<number, number>();
for (let i = 0, k = 0, j = 0; i < 41; i++) {
  if (NOT_BEATEN.includes(i)) STAY_ORDER.set(i, j++);
  else BEAT_ORDER.set(i, k++);
}
const abovePt = (k: number): Pt => [740 + (k % 15) * 31, 290 + Math.floor(k / 15) * 32];
const stayPt = (j: number): Pt => [740 + j * 30, 436];

// ── two bars, the two kinds of task the narration names: share of attempts that beat the reference ──
const BARS = [
  { name: 'calculation', v: 58.0, text: '58%', spoken: true },
  { name: 'new arrangement', v: 36.9, text: '37%', spoken: true },
];
const BAR = { labelX: 760, x0: 780, len: 380, y0: 225, dy: 100, h: 40 };

// ── 45 documented results, sorted: 35 new, 3 not new, 7 not rebuilt ──
const SHEET = { x0: 620, y0: 162, dx: 60, dy: 62, cols: 9 };
const sheetPt = (i: number): Pt => [SHEET.x0 + (i % SHEET.cols) * SHEET.dx, SHEET.y0 + Math.floor(i / SHEET.cols) * SHEET.dy];
const OLD = [33, 34, 35]; // confirmed, but not new
const UNCHECKED_FROM = 38; // 38..44: not rebuilt by a separate agent, scored by the task verifier only
const LIFT_I = 13; // the lit sheet that lifts out and unfolds into the five charges

// ── five equal charges in a triangular bipyramid, and eighteen balance points (a sketch, not data) ──
type V3 = [number, number, number];
const R = 132;
const H = 128;
const FIVE: V3[] = [
  [R, 0, 0],
  [R * Math.cos((2 * Math.PI) / 3), 0, R * Math.sin((2 * Math.PI) / 3)],
  [R * Math.cos((4 * Math.PI) / 3), 0, R * Math.sin((4 * Math.PI) / 3)],
  [0, -H, 0],
  [0, H, 0],
];
const EQ: V3[] = (() => {
  const out: V3[] = [];
  const at = (r: number, deg: number, y: number): V3 => [r * Math.cos((deg * Math.PI) / 180), y, r * Math.sin((deg * Math.PI) / 180)];
  for (let k = 0; k < 3; k++) out.push(at(0.42 * R, 60 + 120 * k, 0));
  for (let k = 0; k < 3; k++) out.push(at(0.6 * R, 120 * k, 0));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) out.push(at(0.34 * R, 120 * k, s * 0.46 * H));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) out.push(at(0.5 * R, 60 + 120 * k, s * 0.4 * H));
  return out;
})();
// the five-charge cluster is seen from one fixed angle and only wobbles in the plane of the stage, so the balance
// points can be placed once, each clear of every charge by more than a dot's width
const TH5 = 0.65;
const FIVE_2D = FIVE.map((v) => {
  const p = proj(v, TH5, 0, 0, 0.9);
  return { x: p.x, y: p.y, z: p.z, r: 22 * 0.9 * (900 / (900 + p.z)) };
});
const EQ_2D = (() => {
  const pts = EQ.map((v) => {
    const p = proj(v, TH5, 0, 0, 0.9);
    return { x: p.x, y: p.y };
  });
  for (let it = 0; it < 80; it++) {
    for (const d of pts)
      for (const c of FIVE_2D) {
        const dx = d.x - c.x;
        const dy = d.y - c.y;
        const dist = Math.hypot(dx, dy) || 1;
        const need = c.r + 6 + 16;
        if (dist < need) {
          d.x = c.x + (dx / dist) * need;
          d.y = c.y + (dy / dist) * need;
        }
      }
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i];
        const b = pts[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 22) {
          const k = (22 - dist) / 2 / dist;
          a.x -= dx * k;
          a.y -= dy * k;
          b.x += dx * k;
          b.y += dy * k;
        }
      }
  }
  return pts;
})();
const FOUR: V3[] = [
  [0, -1, 0],
  [0.94, 0.33, 0],
  [-0.47, 0.33, 0.82],
  [-0.47, 0.33, -0.82],
].map(([x, y, z]) => [x * 130, y * 130, z * 130] as V3);
const FOUR_C: Pt = [640, 340];
const FOUR_SC = 1.2;
const FIVE_HOME = { x: 880, y: 316, sc: 0.9 };
function proj(v: V3, theta: number, cx: number, cy: number, sc: number) {
  const x1 = v[0] * Math.cos(theta) + v[2] * Math.sin(theta);
  const z1 = -v[0] * Math.sin(theta) + v[2] * Math.cos(theta);
  const t = -0.5;
  const y2 = v[1] * Math.cos(t) - z1 * Math.sin(t);
  const z2 = v[1] * Math.sin(t) + z1 * Math.cos(t);
  const p = 800 / (800 + z2);
  return { x: cx + x1 * p * sc, y: cy + y2 * p * sc, z: z2 };
}

// ── the closing parts ──
const RAIL_Y = 46;
const ST_X = 900; // right of the range's label, so the two never touch
const DIE_Y = 300;
const PLATE: Pt = [ST_X, DIE_Y - 86 * 1.45 + 29 * 1.45];
const CERT: Pt = [G.x + 156, 214];
const CAP_X = 650;
const CAP_Y = 396;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 300, k: 1 }, cameraInterp);
  const life = tl.channel('life', 0);
  const refLab = tl.channel('refLab', 0);
  const recordLab = tl.channel('recordLab', 0);
  const pins = tl.channel('pins', 0);
  const pinsName = tl.channel('pinsName', 0);
  const clockOn = tl.channel('clockOn', 0);
  const clock = tl.channel('clock', 0);
  const glint = tl.channel('glint', 0);
  const dots = tl.channel('dots', 0);
  const rise = tl.channel('rise', 0);
  const n30 = tl.channel('n30', 0);
  const melt = tl.channel('melt', 0);
  const fill = tl.channel('fill', 0);
  const n51 = tl.channel('n51', 0);
  const pulse = tl.channel('pulse', 0);
  const bars = tl.channel('bars', 0);
  const bar1 = tl.channel('bar1', 0);
  const bar2 = tl.channel('bar2', 0);
  const name1 = tl.channel('name1', 0);
  const name2 = tl.channel('name2', 0);
  const sheets = tl.channel('sheets', 0);
  const resName = tl.channel('resName', 0);
  const lensOn = tl.channel('lensOn', 0);
  const lens = tl.channel('lens', 0);
  const solid = tl.channel('solid', 0);
  const n38 = tl.channel('n38', 0);
  const dashed = tl.channel('dashed', 0);
  const glow35 = tl.channel('glow35', 0);
  const notNewTag = tl.channel('notNewTag', 0);
  const litCmp = tl.channel('litCmp', 0);
  const gridOut = tl.channel('gridOut', 0);
  const lift = tl.channel('lift', 0);
  const face = tl.channel('face', 0);
  const five = tl.channel('five', 0);
  const fiveName = tl.channel('fiveName', 0);
  const count = tl.channel('count', 0);
  const n18 = tl.channel('n18', 0);
  const maxwell = tl.channel('maxwell', 0);
  const n16 = tl.channel('n16', 0);
  const fiveOut = tl.channel('fiveOut', 0);
  const four = tl.channel('four', 0);
  const withdrawn = tl.channel('withdrawn', 0);
  const fourName = tl.channel('fourName', 0);
  const fourOld = tl.channel('fourOld', 0);
  const chargesOut = tl.channel('chargesOut', 0);
  const frame = tl.channel('frame', 0);
  const ghostH = tl.channel('ghostH', 0);
  const ghostC = tl.channel('ghostC', 0);
  const freeze = tl.channel('freeze', 0);
  const stampIn = tl.channel('stampIn', 0);
  const loupe = tl.channel('loupe', 0);
  const capCheck = tl.channel('capCheck', 0);
  const capTest = tl.channel('capTest', 0);
  const tidy = tl.channel('tidy', 0);
  const dface = tl.channel('dface', 0);
  const collapse = tl.channel('collapse', 0);
  const claim = tl.channel('claim', 0);
  const cert = tl.channel('cert', 0);
  const certSeal = tl.channel('certSeal', 0);
  const certWord = tl.channel('certWord', 0);
  const footer = tl.channel('footer', 0);
  const scope = tl.channel('scope', 0);
  const rangeName = tl.channel('rangeName', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 296, k: 1.03 }, { at: 0, dur: voice.at(10), ease: ease.linear });

  // 0 — twenty agents from several companies, six hours, a verifier grading every answer
  tl.tween(refLab, 1, { at: 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(pins, 1, { at: voice.on(0, 'Agents') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(pinsName, 1, { at: voice.on(0, 'Agents') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(clockOn, 1, { at: voice.on(0, 'six') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(clock, 1, { at: voice.on(0, 'six'), dur: 1.8, ease: ease.linear });
  tl.tween(glint, 1, { at: voice.on(0, 'verifier'), dur: 1.5, ease: ease.linear });
  tl.tween(clockOn, 0, { at: voice.end(0) - 0.4, dur: 0.6, ease: ease.move });

  // 1 — thirty of the forty-one open problems beat the record
  tl.tween(dots, 1, { at: voice.end(0) - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(rise, 1, { at: voice.on(1, 'thirty') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(n30, 1, { at: voice.on(1, 'thirty'), dur: 0.5, ease: ease.enter });
  // the amber line's one label becomes "the record = the reference, 20 points" when the record is named, and keeps it
  tl.tween(recordLab, 1, { at: voice.on(1, 'record') - 0.05, dur: 0.6, ease: ease.move });

  // 2 — the best agent: about fifty-one; twenty means matching the record (the dots have gone before the fill starts)
  tl.tween(melt, 1, { at: voice.at(2) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(fill, 50.9, { at: voice.on(2, 'fifty-one') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(n51, 1, { at: voice.on(2, 'fifty-one'), dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(2, 'Twenty'), dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(2, 'Twenty') + 0.4, dur: 1.0, ease: ease.move });

  // 3 — uneven: 58% of checked calculations, 37% of new arrangements. The 51 and everything before it leave first; the
  // two bars then stand alone, through the quiet after the line.
  tl.tween(fill, 0, { at: voice.at(3) - 0.35, dur: 0.5, ease: ease.move });
  tl.tween(n51, 0, { at: voice.at(3) - 0.35, dur: 0.4, ease: ease.move });
  tl.tween(refLab, 0, { at: voice.at(3) - 0.35, dur: 0.5, ease: ease.move });
  tl.tween(recordLab, 0, { at: voice.at(3) - 0.35, dur: 0.5, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(3, 'uneven') + 0.05, dur: 0.9, ease: ease.move });
  tl.tween(bar1, 58.0, { at: voice.on(3, 'fifty-eight') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(name1, 1, { at: voice.on(3, 'checked calculations') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(bar2, 36.9, { at: voice.on(3, 'thirty-seven') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(name2, 1, { at: voice.on(3, 'new arrangement') - 0.05, dur: 0.4, ease: ease.enter });

  // 4 — separate AI agents rebuilt the results: thirty-eight of forty-five confirmed; the rest were not rebuilt. Both
  // bars hold at full strength until at least half a second after "thirty-seven percent", and are gone before the
  // first sheet drops.
  tl.tween(bars, 0, { at: Math.max(voice.after(3, 'thirty-seven percent') + 0.5, voice.at(4) - 0.5), dur: 0.45, ease: ease.move });
  tl.tween(sheets, 1, { at: voice.on(4, 'Separate') + 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(resName, 1, { at: voice.on(4, 'results') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lensOn, 1, { at: voice.on(4, 'rebuilt') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(4, 'rebuilt'), dur: 2.4, ease: ease.linear });
  tl.tween(lensOn, 0, { at: voice.on(4, 'confirmed') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(solid, 1, { at: voice.on(4, 'confirmed') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(n38, 1, { at: voice.on(4, 'thirty-eight') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(dashed, 1, { at: voice.on(4, 'not rebuilt') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 — of the thirty-eight, a literature comparison found thirty-five new: how they were judged new comes up on
  // "literature comparison", the 35 on "thirty-five", the three that were not new on "new"; all hold through the quiet
  tl.tween(litCmp, 1, { at: voice.on(5, 'literature comparison') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(glow35, 1, { at: voice.on(5, 'thirty-five') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(notNewTag, 1, { at: voice.on(5, 'new') - 0.05, dur: 0.4, ease: ease.enter });

  // 6 — one lit sheet lifts out of the grid and unfolds into five equal charges; the rest of the grid goes. Eighteen
  // balance points; Maxwell guessed sixteen.
  tl.tween(gridOut, 1, { at: voice.on(6, 'One of those'), dur: 0.7, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(6, 'One of those'), dur: voice.on(6, 'five') - voice.on(6, 'One of those') + 0.3, ease: ease.move });
  tl.tween(face, 1, { at: voice.on(6, 'five') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(five, 1, { at: voice.on(6, 'five') - 0.1, dur: 1.0, ease: ease.pop });
  tl.tween(fiveName, 1, { at: voice.on(6, 'charges') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(count, 18, { at: voice.on(6, 'placed') - 0.05, dur: 1.75, ease: ease.linear });
  tl.tween(n18, 1, { at: voice.on(6, 'eighteen') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(maxwell, 1, { at: voice.on(6, 'Maxwell') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(n16, 1, { at: voice.on(6, 'sixteen') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 — first the five-charge cluster, its new tag and the 18 gauge leave completely, in the quiet after line 6; then a
  // four-charge cluster arrives alone, a little larger, grey "not new" from its first frame; claim withdrawn. The gauge
  // comes back in line 8 as the score scale.
  tl.tween(fiveOut, 1, { at: voice.end(6) + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(four, 1, { at: voice.on(7, 'similar') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(fourName, 1, { at: voice.on(7, 'four-charge') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fourOld, 1, { at: voice.on(7, 'not new') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(withdrawn, 1, { at: voice.on(7, 'withdrawn') - 0.05, dur: 0.45, ease: ease.pop });

  // 8 — the limits: hand-picked, and no human or classical baseline
  tl.tween(chargesOut, 1, { at: voice.at(8) - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(face, 0, { at: voice.at(8) - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(frame, 1, { at: voice.on(8, 'curated') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(ghostH, 1, { at: voice.on(8, 'human') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(ghostC, 1, { at: voice.on(8, 'classical') - 0.05, dur: 0.7, ease: ease.enter });

  // 9 — graded if a program can check the work: freeze a reference, evidence, experts test the checker; that evidence closed the range
  tl.tween(frame, 0, { at: voice.at(9), dur: 0.7, ease: ease.move });
  tl.tween(ghostH, 0, { at: voice.at(9), dur: 0.7, ease: ease.move });
  tl.tween(ghostC, 0, { at: voice.at(9), dur: 0.7, ease: ease.move });
  // the scope of the claim, under the gauge from the first word
  tl.tween(scope, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  // the chapter 1 gauge comes back, and its range is named, 16 to 24, before anything closes it
  tl.tween(dface, 1, { at: voice.at(9) + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(freeze, 1, { at: voice.on(9, 'Freeze') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stampIn, 1, { at: voice.on(9, 'program') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(loupe, 1, { at: voice.on(9, 'experts') - 0.1, dur: 0.9, ease: ease.move });
  // the three parts share one caption under the stamp, its words lit one by one as they are said
  tl.tween(capCheck, 1, { at: voice.on(9, 'ask for evidence') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(capTest, 1, { at: voice.on(9, 'experts test the checker') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(tidy, 1, { at: voice.on(9, 'That evidence') - 0.2, dur: 0.6, ease: ease.move });

  tl.tween(rangeName, 1, { at: voice.at(9) + 0.7, dur: 0.5, ease: ease.enter });
  tl.tween(collapse, 1, { at: voice.on(9, 'closed') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(scope, 0, { at: voice.at(10) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(rangeName, 0, { at: voice.at(10) - 0.4, dur: 0.4, ease: ease.move });

  // 10 — no points for saying it found something; points for what it can show
  tl.tween(cam, { x: 470, y: 300, k: 1.22 }, { at: voice.at(10) - 0.3, dur: 2.0, ease: ease.move });
  tl.tween(cert, 1, { at: voice.at(10) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(certSeal, 1, { at: voice.at(10) + 0.4, dur: 0.45, ease: ease.enter });
  tl.tween(claim, 1, { at: voice.at(10), dur: 0.4, ease: ease.enter });
  tl.tween(claim, 2, { at: voice.on(10, 'saying') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(certSeal, 2, { at: voice.on(10, 'what it can show') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(certWord, 1, { at: voice.on(10, 'what it can show') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(footer, 1, { at: voice.on(10, 'what it can show') - 0.05, dur: 0.5, ease: ease.enter });

  return { tl, cam, life, refLab, recordLab, pins, pinsName, clockOn, clock, glint, dots, rise, n30, melt, fill, n51, pulse, bars, bar1, bar2, name1, name2, sheets, resName, lensOn, lens, solid, n38, dashed, glow35, notNewTag, litCmp, gridOut, lift, face, five, fiveName, count, n18, maxwell, n16, four, withdrawn, fourName, fourOld, chargesOut, frame, ghostH, ghostC, freeze, stampIn, loupe, capCheck, capTest, tidy, dface, collapse, claim, cert, certSeal, certWord, footer, scope, rangeName, fiveOut };
}
const scene = buildScene();
const LAST_WORD = voice.end(10);

function Pin({ x, h, best, opacity, glint }: { x: number; h: number; best: boolean; opacity: number; glint: number }) {
  if (opacity <= 0.001 || h <= 0.5) return null;
  const top = PIN_BASE - h;
  const c = best ? BEST : AGENT;
  return (
    <g opacity={opacity}>
      <line x1={x} x2={x} y1={PIN_BASE} y2={top} stroke={c} strokeOpacity={best ? 0.8 : 0.5} strokeWidth={best ? 3.5 : 2.5} />
      <circle cx={x} cy={top} r={best ? 16 : 12} fill={c} opacity={best ? 0.22 : 0.12} />
      <circle cx={x} cy={top} r={best ? 9.5 : 7.5} fill={c} />
      {glint > 0.01 && <circle cx={x} cy={top} r={12} fill="none" stroke={BRASS} strokeWidth={3} opacity={glint} />}
    </g>
  );
}

function Charge({ x, y, r, opacity }: { x: number; y: number; r: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r * 1.7} fill={CHARGE} opacity={0.14} />
      <circle cx={x} cy={y} r={r} fill={CHARGE} />
      <path d={`M${x - r * 0.45},${y} L${x + r * 0.45},${y} M${x},${y - r * 0.45} L${x},${y + r * 0.45}`} stroke="#2e1d5c" strokeWidth={Math.max(2, r * 0.16)} strokeLinecap="round" />
    </g>
  );
}

function Pill({ x, y, text, color, opacity }: { x: number; y: number; text: string; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  const w = text.length * 13 + 30;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={18} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={2.5} />
      <Label x={x} y={y + 1} text={text} size={24} color={color} weight={700} />
    </g>
  );
}

/** One documented result. `solid` 0..1 fills it green; `glow` brightens a new one; `old` darkens one that was not
 *  new; `dash` turns it into a pale dashed outline (not rebuilt). */
function Sheet({ x, y, solidU, glow, old, dash, pulse = 0, opacity }: { x: number; y: number; solidU: number; glow: number; old: number; dash: number; pulse?: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const fillC = old > 0.5 ? '#2f8a6c' : FILE;
  const lines = solidU > 0.5 ? '#0d2a22' : PALE;
  const sc = 1 + Math.sin(clamp(pulse) * Math.PI) * 0.9;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${sc})`}>
      {pulse > 0.01 && pulse < 0.99 && <circle r={40} fill={INK} opacity={0.25 * Math.sin(pulse * Math.PI)} />}
      {glow > 0.01 && <rect x={-26} y={-31} width={52} height={62} rx={8} fill={FILE} opacity={0.3 * glow} />}
      <rect
        x={-17}
        y={-22}
        width={34}
        height={44}
        rx={4}
        fill={fillC}
        fillOpacity={solidU * (0.72 + 0.28 * glow) * (1 - dash)}
        stroke={solidU > 0.5 ? fillC : PALE}
        strokeOpacity={solidU > 0.5 ? 1 : 0.75}
        strokeWidth={2}
        strokeDasharray={dash > 0.5 ? '5 4' : undefined}
      />
      {dash < 0.5 && (
        <>
          <line x1={-9} x2={9} y1={-8} y2={-8} stroke={lines} strokeOpacity={0.6} strokeWidth={2.5} />
          <line x1={-9} x2={4} y1={1} y2={1} stroke={lines} strokeOpacity={0.6} strokeWidth={2.5} />
        </>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  // after the last word the picture holds still
  const life = Math.min(s.get(S.life), LAST_WORD);
  const refLab = s.get(S.refLab);
  const recordLab = s.get(S.recordLab);
  const pins = s.get(S.pins);
  const pinsName = s.get(S.pinsName);
  const clockOn = s.get(S.clockOn);
  const clock = s.get(S.clock);
  const glint = s.get(S.glint);
  const dots = s.get(S.dots);
  const rise = s.get(S.rise);
  const n30 = s.get(S.n30);
  const melt = s.get(S.melt);
  const fill = s.get(S.fill);
  const n51 = s.get(S.n51);
  const pulse = s.get(S.pulse);
  const bars = s.get(S.bars);
  const bar1 = s.get(S.bar1);
  const bar2 = s.get(S.bar2);
  const name1 = s.get(S.name1);
  const name2 = s.get(S.name2);
  const sheets = s.get(S.sheets);
  const resName = s.get(S.resName);
  const lensOn = s.get(S.lensOn);
  const lens = s.get(S.lens);
  const solid = s.get(S.solid);
  const n38 = s.get(S.n38);
  const dashed = s.get(S.dashed);
  const glow35 = s.get(S.glow35);
  const notNewTag = s.get(S.notNewTag);
  const litCmp = s.get(S.litCmp);
  const gridOut = s.get(S.gridOut);
  const lift = s.get(S.lift);
  const face = s.get(S.face);
  const five = s.get(S.five);
  const fiveName = s.get(S.fiveName);
  const count = s.get(S.count);
  const n18 = s.get(S.n18);
  const maxwell = s.get(S.maxwell);
  const n16 = s.get(S.n16);
  const fiveOut = s.get(S.fiveOut);
  const four = s.get(S.four);
  const withdrawn = s.get(S.withdrawn);
  const fourName = s.get(S.fourName);
  const fourOld = s.get(S.fourOld);
  const chargesOut = s.get(S.chargesOut);
  const frame = s.get(S.frame);
  const ghostH = s.get(S.ghostH);
  const ghostC = s.get(S.ghostC);
  const freeze = s.get(S.freeze);
  const stampIn = s.get(S.stampIn);
  const loupe = s.get(S.loupe);
  const capCheck = s.get(S.capCheck);
  const capTest = s.get(S.capTest);
  const tidy = s.get(S.tidy);
  const dface = s.get(S.dface);
  const collapse = s.get(S.collapse);
  const claim = s.get(S.claim);
  const cert = s.get(S.cert);
  const certSeal = s.get(S.certSeal);
  const certWord = s.get(S.certWord);
  const footer = s.get(S.footer);
  const scope = s.get(S.scope);
  const rangeName = s.get(S.rangeName);

  const df = smooth(dface);
  const scoreFace = (1 - smooth(face)) * (1 - df);
  const tidyOut = 1 - smooth(tidy);

  // ── pins, dots ──
  const pinOp = 1 - smooth(dots);
  const pinEls: ReactNode[] = [];
  if (pins > 0.001 && pinOp > 0.001) {
    PINS.forEach((p, i) => {
      const u = stag(pins, i, PINS.length, 0.3);
      const g = glint > 0 && glint < 1 ? clamp(1 - Math.abs(glint * (N_AGENTS + 1) - 0.5 - i) / 1.2) : 0;
      pinEls.push(<Pin key={i} x={p.x} h={PIN_H * smooth(u)} best={i === BEST_I} opacity={pinOp * clamp(u * 2)} glint={g} />);
    });
  }
  const dotEls: ReactNode[] = [];
  if (dots > 0.001 && melt < 0.999) {
    DOTS.forEach((d, i) => {
      const src: Pt = [PINS[d.from].x, PIN_BASE - PIN_H];
      const u = smooth(stag(dots, i, DOTS.length, 0.4));
      let x = lerp(src[0], d.below[0], u);
      let y = lerp(src[1], d.below[1], u);
      let col = '#9aa5b1';
      const k = BEAT_ORDER.get(i);
      if (k !== undefined) {
        const r = smooth(stag(rise, k, 30, 0.25));
        const a = abovePt(k);
        x = lerp(x, a[0], r);
        y = lerp(y, a[1], r);
        if (r > 0.5) col = PASS;
      } else {
        const j = STAY_ORDER.get(i) ?? 0;
        const r = smooth(clamp(rise * 1.5));
        const a = stayPt(j);
        x = lerp(x, a[0], r);
        y = lerp(y, a[1], r);
      }
      const m = smooth(melt);
      x = lerp(x, G.x, m);
      y = lerp(y, G.bot - 10, m);
      dotEls.push(<circle key={i} cx={x} cy={y} r={8} fill={col} opacity={clamp(u * 2) * (1 - m)} />);
    });
  }
  const lineReach = 760 * (dots > 0 ? smooth(dots) * (1 - smooth(melt)) : 0);

  // ── sheets: on "One of those" one lit sheet lifts out (it becomes the five charges) and the rest fade away ──
  const gOut = smooth(gridOut);
  const sheetEls: ReactNode[] = [];
  let lensPt: Pt = [SHEET.x0, SHEET.y0];
  if (sheets > 0.001 && gOut < 0.999) {
    const rows = 5;
    const ru = clamp(lens) * rows;
    const row = Math.min(rows - 1, Math.floor(ru));
    const f = ru - row;
    const xA = SHEET.x0 - 20;
    const xB = SHEET.x0 + (SHEET.cols - 1) * SHEET.dx + 20;
    lensPt = [row % 2 === 0 ? lerp(xA, xB, f) : lerp(xB, xA, f), SHEET.y0 + row * SHEET.dy];
    for (let i = 0; i < 45; i++) {
      const [tx, ty] = sheetPt(i);
      const u = smooth(stag(sheets, i, 45, 0.3));
      if (u <= 0) continue;
      const x = lerp(G.x, tx, u);
      const y = lerp(G.top - 10, ty, u) - Math.sin(u * Math.PI) * 60;
      const unchecked = i >= UNCHECKED_FROM;
      const so = unchecked ? 0 : stag(solid, i, UNCHECKED_FROM, 0.3);
      const old = OLD.includes(i) ? notNewTag : 0;
      const gl = !unchecked && !OLD.includes(i) ? glow35 : 0;
      if (i === LIFT_I && lift > 0.001) continue;
      sheetEls.push(<Sheet key={i} x={x} y={y} solidU={so} glow={gl} old={old} dash={unchecked ? dashed : 0} opacity={clamp(u * 2) * (1 - gOut)} />);
    }
  }
  const gridLabels = 1 - gOut;
  // the lifted sheet: it rises out of the grid, grows, and opens into the five charges
  const lf = smooth(lift);
  const liftFrom = sheetPt(LIFT_I);
  const liftEl =
    lift > 0.001 && lift < 0.999 ? (
      <g opacity={1 - smooth(span(lift, 0.7, 1))}>
        <Sheet x={lerp(liftFrom[0], FIVE_HOME.x, lf)} y={lerp(liftFrom[1], FIVE_HOME.y, lf) - Math.sin(lf * Math.PI) * 50} solidU={1} glow={1} old={0} dash={0} opacity={1} pulse={0} />
        {lf > 0.5 && <circle cx={FIVE_HOME.x} cy={FIVE_HOME.y} r={40 + 120 * span(lift, 0.5, 1)} fill={FILE} opacity={0.18 * (1 - span(lift, 0.5, 1))} />}
      </g>
    ) : null;

  // ── charges ──
  const fiveC = FIVE_HOME;
  // before the four-charge result comes, the five-charge cluster, its tag and the 18 gauge leave completely; the glass
  // itself steps away with them and returns in line 8
  const fo = smooth(fiveOut);
  const dimFive = 1 - fo;
  const gaugeOp = 1 - fo * (1 - smooth(chargesOut));
  const theta = life * 0.22;
  const chOp = 1 - smooth(chargesOut);
  const chargeEls: ReactNode[] = [];
  if (five > 0.001 && chOp > 0.001) {
    // the whole cluster wobbles gently in the plane, so no dot ever drifts onto a charge
    const wob = Math.sin(life * 0.45) * 0.07;
    const cw = Math.cos(wob);
    const swb = Math.sin(wob);
    const place = (x: number, y: number, k: number): Pt => [fiveC.x + (x * cw - y * swb) * k, fiveC.y + (x * swb + y * cw) * k];
    const grow = Math.min(1, five);
    [...FIVE_2D]
      .sort((a, b) => b.z - a.z)
      .forEach((c, i) => {
        const [x, y] = place(c.x, c.y, grow);
        chargeEls.push(<Charge key={`c${i}`} x={x} y={y} r={c.r} opacity={clamp(five * 2) * chOp * dimFive} />);
      });
    EQ_2D.forEach((d, i) => {
      const on = clamp(count - i);
      if (on <= 0) return;
      const [x, y] = place(d.x, d.y, 1);
      chargeEls.push(
        <g key={`e${i}`} opacity={on * chOp * dimFive}>
          <circle cx={x} cy={y} r={10} fill={PASS} opacity={0.2} />
          <circle cx={x} cy={y} r={6} fill={PASS} />
        </g>,
      );
    });
  }
  const fourEls: ReactNode[] = [];
  if (four > 0.001 && chOp > 0.001) {
    FOUR.forEach((v, i) => {
      const p = proj(v, theta * 0.8 + 1, FOUR_C[0], FOUR_C[1], FOUR_SC);
      fourEls.push(<Charge key={`f${i}`} x={p.x} y={p.y} r={28} opacity={four * chOp} />);
    });
  }

  // ── gauge contents ──
  const gaugeKids: ReactNode[] = [];
  if (fill > 0.05) {
    const y = SY(fill);
    gaugeKids.push(
      <g key="fill">
        <rect x={LEFT} y={y} width={G.w} height={G.bot - y + 12} fill={BEST} opacity={0.26} />
        <rect x={LEFT} y={y} width={G.w} height={4} fill={BEST} />
      </g>,
    );
  }
  if (count > 0.01 && chOp > 0.001) {
    const y = BY(Math.min(18, count));
    gaugeKids.push(
      <g key="count" opacity={chOp * dimFive}>
        <rect x={LEFT} y={y} width={G.w} height={G.bot - y + 12} fill={PASS} opacity={0.3} />
        <rect x={LEFT} y={y} width={G.w} height={4} fill={PASS} />
        {n16 > 0.01 && <rect x={LEFT} y={BY(18)} width={G.w} height={BY(16) - BY(18)} fill={PASS} opacity={0.35 * n16 * (0.75 + 0.25 * Math.sin(life * 3))} />}
      </g>,
    );
  }
  // the chapter 1 distance face, back for the close: the haze collapses to one line at 24
  const cl = smooth(collapse);
  const low = lerp(DY16, DY24, cl);
  if (df > 0.001) {
    gaugeKids.push(
      <g key="dist" opacity={df}>
        <Haze g={G} y1={DY24} y2={low} life={life} opacity={1 - smooth(span(collapse, 0.7, 1))} />
        <ErrorColumn g={G} lo={0} hi={28} known={lerp(16, 24, cl)} life={life} />
      </g>,
    );
  }

  // ── the closing ──
  const stampDrop = lerp(-340, 0, smooth(stampIn));
  const claimOp = claim <= 1 ? claim : 1 - smooth(claim - 1);
  const certY = lerp(-160, CERT[1], smooth(cert));
  const sealU = Math.min(1, certSeal);
  const sealBright = certSeal > 1 ? smooth(certSeal - 1) : 0;

  return (
    <Camera {...s.get(S.cam)}>
      {/* the clock, above the agents and clear of their name */}
      <ClockRing x={AG_C[0] + 50} y={190} r={78} u={clock} opacity={clockOn} />
      <Label x={AG_C[0] + 50} y={190} text="six hours" size={28} color={GLASS} opacity={clockOn * clamp(clock * 4)} weight={600} />
      {pinEls}
      <Label x={AG_C[0] + 50} y={PIN_BASE - PIN_H - 84} text="20 agents, each a model" size={30} color={AGENT} opacity={pinsName * pinOp} weight={600} />
      <Label x={AG_C[0] + 50} y={PIN_BASE - PIN_H - 46} text="paired with its tools" size={30} color={AGENT} opacity={pinsName * pinOp} weight={600} />

      {/* the frame of a hand-picked set */}
      {frame > 0.001 && (
        <g opacity={frame}>
          <rect x={G.x - 150} y={30} width={300} height={490} rx={18} fill="none" stroke={DIM} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="10 9" />
          <Label x={G.x} y={2} text="curated" size={28} color={GLASS} weight={600} />
        </g>
      )}

      {/* the gauge */}
      <g opacity={gaugeOp}>
        <Gauge id={ID} g={G} glow={0.5 + 0.08 * Math.sin(life * 0.9) + pulse * 0.2 + freeze * 0.1}>
          {gaugeKids}
        </Gauge>
      </g>
      <g opacity={scoreFace}>
        <Label x={G.x} y={G.top - 40} text="points" size={34} color={GLASS} weight={600} />
        <RecordLine g={G} y={SY20} lock={1} pulse={pulse + (freeze > 0 && freeze < 1 ? Math.sin(freeze * Math.PI) : 0)} reach={lineReach} />
        <Label x={LEFT - 34} y={SY20 + 2} text="20" size={72} weight={700} color={AMBER} anchor="end" />
        <Label x={RIGHT + 70} y={SY20 - 46} text="20 points = reference" size={28} color={AMBER} anchor="start" weight={600} opacity={refLab * (1 - recordLab)} />
        <Label x={RIGHT + 70} y={SY20 - 46} text="the record = the reference, 20 points" size={28} color={AMBER} anchor="start" weight={600} opacity={refLab * recordLab} />
        {n51 > 0.001 && (
          <g opacity={n51}>
            <Label x={LEFT - 190} y={SY(50.9) + 14} text="about" size={30} color={BEST} anchor="end" weight={500} />
            <Label x={LEFT - 34} y={SY(50.9) + 2} text="51" size={96} color={INK} anchor="end" weight={700} />
            <Label x={RIGHT + 30} y={SY(50.9)} text="top agent" size={30} color={BEST} anchor="start" weight={600} opacity={1 - smooth(bars)} />
          </g>
        )}
      </g>
      {/* balance points face */}
      {face > 0.001 && (
        <g opacity={smooth(face) * chOp * dimFive}>
          <Label x={G.x} y={G.top - 40} text="balance points" size={34} color={GLASS} weight={600} opacity={clamp(count)} />
          <Mark g={G} y={BY(18)} opacity={n18} />
          <Label x={LEFT - 34} y={BY(18) + 2} text="18" size={72} weight={600} color={INK} anchor="end" opacity={n18} />
          <Label x={LEFT - 144} y={BY(18) + 14} text="at least" size={28} weight={500} color={INK} anchor="end" opacity={n18} />
          <g>
            <Mark g={G} y={BY(16)} side="right" color={AMBER} label="16" size={60} opacity={n16} grow={n16} />
            <Label x={RIGHT + 122} y={BY(16) + 2} text="=" size={40} color={AMBER} anchor="start" opacity={n16} weight={600} />
            <Label x={RIGHT + 34} y={BY(16) + 44} text="Maxwell's guess" size={26} color={AMBER} anchor="start" opacity={maxwell} weight={600} />
            <Label x={RIGHT + 34} y={BY(16) + 76} text="for 5 charges" size={26} color={AMBER} anchor="start" opacity={maxwell} weight={600} />
          </g>
        </g>
      )}
      {/* the chapter 1 distance face */}
      {df > 0.001 && (
        <g opacity={df}>
          <Label x={G.x} y={G.top - 40} text="distance" size={34} color={GLASS} weight={600} />
          <Mark g={G} y={low} size={88} opacity={1 - smooth(span(collapse, 0.8, 1))} />
          <Label x={LEFT - 20} y={low + 2} text="16" size={88} weight={600} color={INK} anchor="end" opacity={1 - smooth(span(collapse, 0, 0.35))} />
          <Mark g={G} y={DY24} label="24" size={lerp(88, 116, cl)} />
        </g>
      )}
      {/* the range, named before it closes: the reference from chapter 2, locked on "Freeze"; on "closed" it reads
          range closed at 24 */}
      {rangeName > 0.001 && (
        <g opacity={rangeName}>
          <Padlock x={RIGHT + 34} y={lerp((DY16 + DY24) / 2, DY24, cl)} closed={freeze} opacity={clamp(freeze * 3)} s={1.1} />
          <Label x={RIGHT + 58} y={(DY16 + DY24) / 2 - 38} text="the range from chapter 1:" size={26} color={AMBER} anchor="start" weight={600} opacity={1 - smooth(span(collapse, 0.1, 0.4))} />
          <text x={RIGHT + 58} y={(DY16 + DY24) / 2 + 4} fill={AMBER} fontFamily={FONT} fontStyle="italic" fontSize={40} fontWeight={600} dominantBaseline="middle" opacity={1 - smooth(span(collapse, 0.1, 0.4))}>
            16 to 24
          </text>
          <Label x={RIGHT + 58} y={DY24 + 2} text="closed at 24" size={32} color={AMBER} anchor="start" weight={700} opacity={smooth(span(collapse, 0.35, 0.65))} />
          <Label x={RIGHT + 58} y={DY24 + 38} text="by four agent runs" size={26} color={AMBER} anchor="start" weight={600} opacity={smooth(span(collapse, 0.35, 0.65))} />
        </g>
      )}
      <Label x={G.x} y={G.bot + 52} text="for problems a program can check" size={26} color={INK} weight={600} opacity={scope} />

      {/* thirty of forty-one */}
      {dotEls}
      {n30 > 0.001 && (
        <g opacity={n30 * (1 - smooth(melt))}>
          <Label x={830} y={190} text="30" size={110} weight={700} color={PASS} anchor="end" />
          <Label x={850} y={204} text="of 41" size={44} weight={600} color={INK} anchor="start" />
          <Label x={stayPt(10)[0] + 28} y={stayPt(0)[1] + 1} text="11 not beaten" size={24} color="#b6c0cc" anchor="start" weight={600} />
        </g>
      )}

      {/* two bars: beat the reference */}
      {bars > 0.001 && (
        <g opacity={bars}>
          <Label x={BAR.x0 + BAR.len / 2 - 60} y={BAR.y0 - 62} text="beat the reference" size={30} color={AMBER} weight={600} />
          {BARS.map((b, i) => {
            const y = BAR.y0 + i * BAR.dy;
            const v = b.spoken ? (i === 0 ? bar1 : bar2) : b.v;
            const w = (v / 100) * BAR.len;
            const nameOp = b.spoken ? (i === 0 ? name1 : name2) : 1;
            return (
              <g key={b.name}>
                <rect x={BAR.x0} y={y - BAR.h / 2} width={BAR.len} height={BAR.h} rx={8} fill="#141c27" stroke={GLASS} strokeOpacity={0.35} strokeWidth={1.4} />
                {w > 1 && <rect x={BAR.x0 + 3} y={y - BAR.h / 2 + 3} width={Math.max(0, w - 6)} height={BAR.h - 6} rx={6} fill={FILE} opacity={b.spoken ? 0.9 : 0.32} />}
                <Label x={BAR.labelX} y={y} text={b.name} size={26} color={b.spoken ? GLASS : DIM} anchor="end" weight={b.spoken ? 600 : 500} opacity={nameOp} />
                <Label x={BAR.x0 + w + 14} y={y + 2} text={b.text} size={b.spoken ? 44 : 30} color={b.spoken ? INK : DIM} anchor="start" weight={b.spoken ? 700 : 500} opacity={b.spoken ? clamp(v / 10) : 1} />
              </g>
            );
          })}
        </g>
      )}

      {/* forty-five results under a lens */}
      <g>{sheetEls}</g>
      {liftEl}
      {lensOn > 0.001 && <Loupe id={`${ID}-ai`} x={lensPt[0]} y={lensPt[1]} r={40} opacity={lensOn} angle={45} />}
      <Label x={860} y={72} text="results" size={40} color={INK} weight={700} opacity={resName * (1 - n38) * gridLabels} />
      <Label x={760} y={72} text="38 of 45" size={44} color={INK} weight={700} opacity={n38 * gridLabels} />
      <Label x={1010} y={72} text="35 new," size={44} color={FILE} weight={700} opacity={glow35 * gridLabels} />
      <Label x={1010} y={112} text="by literature comparison" size={24} color={FILE} weight={600} opacity={litCmp * gridLabels} />
      <Label x={SHEET.x0 + 5 * SHEET.dx} y={SHEET.y0 + 4 * SHEET.dy + 48} text="7 not rebuilt: task verifier only" size={24} color={PALE} weight={600} opacity={dashed * gridLabels} />
      <Label x={SHEET.x0 + 8 * SHEET.dx + 32} y={SHEET.y0 + 3 * SHEET.dy} text="not new" size={24} color="#7fc9ae" anchor="start" weight={600} opacity={notNewTag * gridLabels} />

      {/* five charges, four charges */}
      {chargeEls}
      {fourEls}
      <Label x={FIVE_HOME.x - 50} y={90} text="5 equal positive charges" size={32} color={CHARGE} weight={600} opacity={fiveName * chOp * dimFive} />
      <Pill x={FIVE_HOME.x + 240} y={90} text="new" color={PASS} opacity={fiveName * chOp * dimFive} />
      <Label x={FIVE_HOME.x} y={134} text="one dot = one balance point" size={22} color={PASS} opacity={clamp(count) * chOp * dimFive} />
      {four > 0.001 && (
        <g opacity={four * chOp}>
          <Label x={FOUR_C[0]} y={66} text="4 charges: at least 11 balance points" size={32} color={CHARGE} weight={600} opacity={fourName} />
          <Pill x={FOUR_C[0]} y={108} text="not new" color="#9ca3af" opacity={fourOld} />
          {withdrawn > 0.001 && (
            <g transform={`translate(${FOUR_C[0]},500) rotate(-6) scale(${0.6 + 0.4 * Math.min(1, withdrawn) + Math.sin(Math.min(1, withdrawn) * Math.PI) * 0.15})`} opacity={clamp(withdrawn * 2)}>
              <rect x={-128} y={-28} width={256} height={56} rx={8} fill="#0a0e1a" fillOpacity={0.7} stroke={GAP} strokeWidth={4} />
              <Label x={0} y={2} text="claim withdrawn" size={28} color={GAP} weight={800} />
            </g>
          )}
        </g>
      )}

      {/* no human, no classical baseline: two ghost pins, each label above its own box */}
      {[
        { x: 720, top: 220, u: ghostH, text: 'no human baseline' },
        { x: 1110, top: 140, u: ghostC, text: 'no classical baseline' },
      ].map((g) =>
        g.u > 0.001 ? (
          <g key={g.text} opacity={g.u}>
            <rect x={g.x - 52} y={g.top} width={104} height={470 - g.top} rx={14} fill="none" stroke={GLASS} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="8 8" />
            <Label x={g.x} y={g.top - 30} text={g.text} size={24} color={GLASS} weight={600} />
          </g>
        ) : null,
      )}

      {/* the stamp and the loupe */}
      <line x1={740} x2={1080} y1={RAIL_Y} y2={RAIL_Y} stroke={BRASS} strokeOpacity={0.35 * stampIn * tidyOut} strokeWidth={3} />
      <g transform={`translate(0,${stampDrop})`} opacity={stampIn * tidyOut}>
        <Stamp id={ID} x={ST_X} y={DIE_Y} rodTop={RAIL_Y} s={1.45} glow={0.45} />
      </g>
      <Loupe id={ID} x={lerp(1190, PLATE[0], smooth(loupe))} y={lerp(110, PLATE[1], smooth(loupe))} r={52} opacity={clamp(loupe * 2) * tidyOut} angle={50} />
      {/* one caption for the three parts, lit one by one */}
      <Label x={CAP_X} y={CAP_Y} text="freeze," size={32} color={AMBER} anchor="start" weight={700} opacity={freeze * tidyOut} />
      <Label x={CAP_X + 119} y={CAP_Y} text="check," size={32} color={BRASS} anchor="start" weight={700} opacity={capCheck * tidyOut} />
      <Label x={CAP_X + 232} y={CAP_Y} text="test the checker" size={32} color="#f3e6c4" anchor="start" weight={700} opacity={capTest * tidyOut} />

      {/* the last image: a claim fades; a certificate is pinned beside the gauge and its stamp brightens */}
      {claimOp > 0.001 && <Claim x={720 + (claim > 1 ? (claim - 1) * 30 : 0)} y={196 - (claim > 1 ? (claim - 1) * 30 : 0)} w={150} opacity={claimOp} q={1} />}
      {cert > 0.001 && (
        <g>
          <line x1={RIGHT - 6} y1={G.top + 4} x2={CERT[0] - 20} y2={certY - 70} stroke={BRASS} strokeWidth={3} opacity={clamp(cert * 2 - 1)} />
          <FileBook id={ID} x={CERT[0]} y={certY} scale={0.8} opacity={clamp(cert * 3)} />
          {cert > 0.95 && <circle cx={CERT[0] - 20} cy={certY - 70} r={6} fill={BRASS} />}
          {sealBright > 0.01 && <circle cx={CERT[0] + 6} cy={certY + 14} r={52} fill={PASS} opacity={0.22 * sealBright} />}
          <Seal x={CERT[0] + 6} y={certY + 14} r={28} u={sealU} opacity={0.55 + 0.45 * sealBright} />
        </g>
      )}
      <Label x={CERT[0] + 6} y={CERT[1] + 128} text="certificate" size={30} color={FILE} weight={700} opacity={certWord} />
      {/* where to find the code and the paper */}
      {footer > 0.001 && (
        <g opacity={footer}>
          <Label x={950} y={438} text="code: OpenRSI-Foundation/openphysics-bench" size={20} color={GLASS} anchor="end" weight={500} />
          <Label x={950} y={466} text="arXiv 2612.18501" size={20} color={GLASS} anchor="end" weight={500} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
