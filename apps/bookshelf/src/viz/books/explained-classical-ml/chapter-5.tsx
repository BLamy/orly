// Classical ML, chapter 5: labels drain away, three centers dropped in a corner walk to three blobs; then a broad
// cloud loses nine points to a tight one, and two soft circles that learn their own sizes give them back.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  BLUE,
  CastDefs,
  DIM,
  Fade,
  GREY,
  INK,
  Label,
  Mark,
  Note,
  RIGHT,
  SCORE,
  SOFT,
  Scoreboard,
  TEALC,
  VIOLET,
  WRONG,
  boundaryPath,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-classical-ml-5';

interface V2 {
  x: number;
  y: number;
}
const COL = [BLUE, AMBER, TEALC];

// ── 120 points in three blobs, and a real k-means run from a bad corner start (the old scene's run) ──
const PTS: V2[] = (() => {
  const rand = mulberry32(77);
  const g = gaussian(rand);
  const centers = [
    { x: -1.1, y: 0.7 },
    { x: 1.0, y: 0.9 },
    { x: 0.1, y: -0.9 },
  ];
  const pts: V2[] = [];
  centers.forEach((c) => {
    for (let j = 0; j < 40; j++) pts.push({ x: c.x + g() * 0.38, y: c.y + g() * 0.38 });
  });
  return pts;
})();
const TRUE3 = PTS.map((_, i) => Math.floor(i / 40));
const BLOB_C = [
  { x: -1.1, y: 0.7 },
  { x: 1.0, y: 0.9 },
  { x: 0.1, y: -0.9 },
];
interface KmSnap {
  cents: V2[];
  asg: number[];
  inertia: number;
}
function nearest(p: V2, cents: V2[]) {
  let bi = 0;
  let bd = Infinity;
  cents.forEach((c, i) => {
    const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  return bi;
}
function kmeans(pts: V2[], start: V2[]): KmSnap[] {
  let cents = start.map((c) => ({ ...c }));
  const snaps: KmSnap[] = [];
  for (let it = 0; it < 30; it++) {
    const asg = pts.map((p) => nearest(p, cents));
    const inertia = pts.reduce((s, p, i) => s + (p.x - cents[asg[i]].x) ** 2 + (p.y - cents[asg[i]].y) ** 2, 0);
    snaps.push({ cents: cents.map((c) => ({ ...c })), asg, inertia });
    const nc = cents.map((c, i) => {
      const m = pts.filter((_, j) => asg[j] === i);
      return m.length ? { x: m.reduce((s, p) => s + p.x, 0) / m.length, y: m.reduce((s, p) => s + p.y, 0) / m.length } : c;
    });
    const moved = Math.max(...cents.map((c, i) => Math.hypot(c.x - nc[i].x, c.y - nc[i].y)));
    cents = nc;
    if (moved < 1e-4) break;
  }
  return snaps;
}
const KM = kmeans(PTS, [
  { x: -1.6, y: -1.2 },
  { x: -1.4, y: -1.35 },
  { x: -1.2, y: -1.5 },
]); // inertia 707, 77, 38, 35, 35
const KM_N = KM.length;
const centAt = (snaps: KmSnap[], f: number, k: number): V2 => {
  const m = Math.max(0, Math.min(snaps.length - 1, f));
  const i = Math.min(snaps.length - 2, Math.floor(m));
  const t = Math.min(1, m - i);
  const A = snaps[i].cents[k];
  const B = snaps[i + 1].cents[k];
  return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
};
const INERTIA = KM.map((s) => Math.round(s.inertia));
// the final clusters' sizes, for the hull circles
const FINAL = KM[KM_N - 1];
const HULL_R = [0, 1, 2].map((k) => {
  const m = PTS.filter((_, j) => FINAL.asg[j] === k);
  return 2 * Math.sqrt(m.reduce((s, p) => s + (p.x - FINAL.cents[k].x) ** 2 + (p.y - FINAL.cents[k].y) ** 2, 0) / m.length / 2) * 1.25;
});

// ── the failure: 70 broad + 30 tight ──
interface FPt extends V2 {
  t: 0 | 1;
}
const FAIL: FPt[] = (() => {
  const r2 = mulberry32(88);
  const g2 = gaussian(r2);
  const el: FPt[] = [];
  for (let i = 0; i < 70; i++) el.push({ x: -0.7 + g2() * 0.62, y: g2() * 0.62, t: 0 });
  for (let i = 0; i < 30; i++) el.push({ x: 1.15 + g2() * 0.16, y: g2() * 0.16, t: 1 });
  return el;
})();
const FK = kmeans(FAIL, [
  { x: -0.7, y: 0 },
  { x: 1.15, y: 0 },
]);
const FK_N = FK.length;
const FK_FINAL = FK[FK_N - 1];
const STOLEN = FAIL.map((_, i) => i).filter((i) => FK_FINAL.asg[i] !== FAIL[i].t); // 9
const N_STOLEN = STOLEN.length;

// gaussian mixture, fitted by expectation maximization (isotropic spreads, own weights)
interface Gm {
  mx: number;
  my: number;
  s: number;
  pi: number;
}
const like = (c: Gm, p: V2) => (c.pi / (c.s * c.s)) * Math.exp(-((p.x - c.mx) ** 2 + (p.y - c.my) ** 2) / (2 * c.s * c.s));
const GMM: Gm[][] = (() => {
  let gm: Gm[] = [
    { mx: -0.7, my: 0, s: 0.5, pi: 0.5 },
    { mx: 1.15, my: 0, s: 0.5, pi: 0.5 },
  ];
  const snaps: Gm[][] = [gm.map((c) => ({ ...c }))];
  for (let it = 0; it < 60; it++) {
    const R = FAIL.map((p) => {
      const l = gm.map((c) => like(c, p));
      return [l[0] / (l[0] + l[1]), l[1] / (l[0] + l[1])];
    });
    gm = gm.map((_, k) => {
      const Nk = R.reduce((s, r) => s + r[k], 0);
      const mx = R.reduce((s, r, i) => s + r[k] * FAIL[i].x, 0) / Nk;
      const my = R.reduce((s, r, i) => s + r[k] * FAIL[i].y, 0) / Nk;
      const s2 = R.reduce((s, r, i) => s + r[k] * ((FAIL[i].x - mx) ** 2 + (FAIL[i].y - my) ** 2), 0) / (2 * Nk);
      return { mx, my, s: Math.sqrt(s2) + 1e-4, pi: Nk / FAIL.length };
    });
    if (it < 8) snaps.push(gm.map((c) => ({ ...c })));
  }
  snaps.push(gm.map((c) => ({ ...c })));
  return snaps;
})(); // spreads 0.64 and 0.16, weights 0.70 and 0.30
const GM_N = GMM.length;
const gmAt = (f: number): Gm[] => {
  const m = Math.max(0, Math.min(GM_N - 1, f));
  const i = Math.min(GM_N - 2, Math.floor(m));
  const t = Math.min(1, m - i);
  return GMM[i].map((c, k) => {
    const B = GMM[i + 1][k];
    return { mx: c.mx + (B.mx - c.mx) * t, my: c.my + (B.my - c.my) * t, s: c.s + (B.s - c.s) * t, pi: c.pi + (B.pi - c.pi) * t };
  });
};
const GM_FINAL = GMM[GM_N - 1];
const resp1 = (gm: Gm[], p: V2) => {
  const a = like(gm[0], p);
  const b = like(gm[1], p);
  return b / (a + b);
};
// with equal spreads and rounded memberships the result is the k-means run from earlier in the chapter
const HARD_RIGHT = FAIL.length - N_STOLEN;
const MIX_RIGHT = FAIL.filter((p) => (resp1(GM_FINAL, p) > 0.5 ? 1 : 0) === p.t).length; // 100
// the broad-cloud point with the most divided membership at the start of EM: it gets the pie
const PIE_I = (() => {
  let bi = 0;
  let bd = 9;
  FAIL.forEach((p, i) => {
    if (p.t !== 0) return;
    const d = Math.abs(resp1(GMM[0], p) - 0.5);
    if (d < bd) {
      bd = d;
      bi = i;
    }
  });
  return bi;
})();

// ── stage ──
const DW = { x0: -2.3, x1: 2.3, y0: -2.0, y1: 2.0 };
const SCL = 125;
const PLOT = { x: 70, y: 50, w: (DW.x1 - DW.x0) * SCL, h: (DW.y1 - DW.y0) * SCL };
const px = (x: number) => PLOT.x + (x - DW.x0) * SCL;
const py = (y: number) => PLOT.y + (DW.y1 - y) * SCL;
const METER = { x: 700, y: 236, w: 520, h: 28 };
const COLX = 700;
// the three-center rule: rays of the perpendicular bisectors from the circumcentre
const VORONOI = (() => {
  const C = FINAL.cents;
  const [a, b, c] = C;
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  const ux = ((a.x ** 2 + a.y ** 2) * (b.y - c.y) + (b.x ** 2 + b.y ** 2) * (c.y - a.y) + (c.x ** 2 + c.y ** 2) * (a.y - b.y)) / d;
  const uy = ((a.x ** 2 + a.y ** 2) * (c.x - b.x) + (b.x ** 2 + b.y ** 2) * (a.x - c.x) + (c.x ** 2 + c.y ** 2) * (b.x - a.x)) / d;
  const rays: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (const [i, j, k] of [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
  ]) {
    const m = { x: (C[i].x + C[j].x) / 2, y: (C[i].y + C[j].y) / 2 };
    let dir = { x: -(C[j].y - C[i].y), y: C[j].x - C[i].x };
    if ((C[k].x - m.x) * dir.x + (C[k].y - m.y) * dir.y > 0) dir = { x: -dir.x, y: -dir.y };
    const L = Math.hypot(dir.x, dir.y);
    rays.push({ x1: px(ux), y1: py(uy), x2: px(ux + (dir.x / L) * 6), y2: py(uy + (dir.y / L) * 6) });
  }
  return rays;
})();
/** the perpendicular bisector of two centres, as a long segment */
function bisector(a: V2, b: V2) {
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const d = { x: -(b.y - a.y), y: b.x - a.x };
  const L = Math.hypot(d.x, d.y);
  return { x1: px(m.x - (d.x / L) * 5), y1: py(m.y - (d.y / L) * 5), x2: px(m.x + (d.x / L) * 5), y2: py(m.y + (d.y / L) * 5) };
}
const FK_LINE = bisector(FK_FINAL.cents[0], FK_FINAL.cents[1]);
// the mixture's boundary (membership 0.5) for the fitted model
const BN_C = 116;
const BN_R = 100;
const MIX_BOUNDARY = (() => {
  const v = new Float32Array(BN_C * BN_R);
  for (let r = 0; r < BN_R; r++)
    for (let c = 0; c < BN_C; c++) {
      const p = { x: DW.x0 + ((c + 0.5) / BN_C) * (DW.x1 - DW.x0), y: DW.y1 - ((r + 0.5) / BN_R) * (DW.y1 - DW.y0) };
      v[r * BN_C + c] = resp1(GM_FINAL, p);
    }
  return boundaryPath(v, BN_C, BN_R, PLOT);
})();
// the five chapter thumbnails
const THUMB = { x0: 70, w: 204, gap: 25, y: 170, h: 190 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const L = voice.on.bind(voice);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const aO = ch('aO');
  const aIn = ch('aIn');
  const grey = ch('grey');
  const lbl120 = ch('lbl120');
  const qO = ch('qO');
  const shimmer = ch('shimmer');
  const kmLbl = ch('kmLbl');
  const centIn = ch('centIn');
  const cent3Lbl = ch('cent3Lbl');
  const badgeO = ch('badgeO');
  const spin = ch('spin');
  const step = ch('step'); // 0 assign, 1 move (badge highlight)
  const cpos = ch('cpos');
  const asgF = ch('asgF');
  const toCluster = ch('toCluster');
  const spokes = ch('spokes');
  const sbIn = ch('sbIn');
  const meter = ch('meter');
  const lbl77 = ch('lbl77');
  const lbl35 = ch('lbl35');
  const stopLbl = ch('stopLbl');
  const ghost = ch('ghost');
  const hulls = ch('hulls');
  const foundLbl = ch('foundLbl');
  const noLbl = ch('noLbl');
  const roundLbl = ch('roundLbl');
  const voronoi = ch('voronoi');
  const ruleLbl = ch('ruleLbl');
  const bO = ch('bO');
  const broadIn = ch('broadIn');
  const tightIn = ch('tightIn');
  const lbl7030 = ch('lbl7030');
  const fcIn = ch('fcIn');
  const fkF = ch('fkF');
  const fkCol = ch('fkCol');
  const fkLine = ch('fkLine');
  const halfLbl = ch('halfLbl');
  const stealFlash = ch('stealFlash');
  const stolenSb = ch('stolenSb');
  const stolenLbl = ch('stolenLbl');
  const circlesO = ch('circlesO');
  const gaussLbl = ch('gaussLbl');
  const spreadPulse = ch('spreadPulse');
  const shareBar = ch('shareBar');
  const pieO = ch('pieO');
  const memLbl = ch('memLbl');
  const emLbl = ch('emLbl');
  const gmF = ch('gmF');
  const gmBlend = ch('gmBlend');
  const s64 = ch('s64');
  const s16 = ch('s16');
  const w7030 = ch('w7030');
  const mixLine = ch('mixLine');
  const backFlash = ch('backFlash');
  const backLbl = ch('backLbl');
  const rightSb = ch('rightSb');
  const toggleO = ch('toggleO');
  const toggle = ch('toggle');
  const thumbs = ch('thumbs');
  const th = [0, 1, 2, 3, 4].map((i) => ch(`th${i}`));
  const D = voice.duration;
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 · labelled points lose their labels
  tl.tween(aO, 1, { at: 0.02, dur: 0.6, ease: ease.enter });
  tl.tween(aIn, 1, { at: 0.2, dur: 1.6, ease: ease.linear });
  tl.tween(grey, 1, { at: L(0, 'away') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lbl120, 1, { at: L(0, 'One hundred twenty') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(qO, 1, { at: L(0, 'no colors') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(qO, 0, { at: L(0, 'structure') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(shimmer, 1, { at: L(0, 'structure') - 0.05, dur: 2.4, ease: ease.linear });

  // 1 · k-means: drop three centers in a terrible corner; assign, move
  tl.tween(lbl120, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(kmLbl, 1, { at: L(1, 'K-means') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(centIn, 1, { at: L(1, 'Drop') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(cent3Lbl, 1, { at: L(1, 'three centers') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(badgeO, 1, { at: L(1, 'repeat') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(spin, 1, { at: L(1, 'assign') - 0.05, dur: 0.7, ease: ease.move });
  tl.set(step, 0, L(1, 'assign') - 0.05);
  tl.tween(spin, 2, { at: L(1, 'move') - 0.05, dur: 0.7, ease: ease.move });
  tl.set(step, 1, L(1, 'move') - 0.05);

  // 2 · the real run, first iteration: 707 → 77
  const t2 = voice.at(2);
  tl.tween(cent3Lbl, 0, { at: t2, dur: 0.4, ease: ease.move });
  tl.tween(kmLbl, 0, { at: t2, dur: 0.4, ease: ease.move });
  tl.tween(sbIn, 1, { at: L(2, 'First') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(meter, 1, { at: L(2, 'First') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(toCluster, 1, { at: L(2, 'everything') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(spin, 3, { at: L(2, 'everything') - 0.05, dur: 0.7, ease: ease.move });
  tl.set(step, 0, L(2, 'everything') - 0.05);
  tl.set(spokes, 0, L(2, 'everything') - 0.05);
  tl.tween(spokes, 1, { at: L(2, 'everything') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(cpos, 1, { at: L(2, 'lurch') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(spin, 4, { at: L(2, 'lurch') - 0.05, dur: 0.7, ease: ease.move });
  tl.set(step, 1, L(2, 'lurch') - 0.05);
  const re1 = L(2, 'crowd') + 0.3;
  tl.tween(asgF, 1, { at: re1, dur: 0.5, ease: ease.move });
  tl.tween(spin, 5, { at: re1, dur: 0.7, ease: ease.move });
  tl.set(step, 0, re1);
  tl.tween(lbl77, 1, { at: L(2, 'seven hundred') - 0.05, dur: 0.5, ease: ease.enter });

  // 3 · assign, average … 35, where this start stops
  const passes: [number, number][] = [
    [L(3, 'average'), L(3, 'assign#2')],
    [L(3, 'average#2'), L(3, 'average#2') + 0.55],
    [L(3, 'fifth') - 0.05, L(3, 'pass') + 0.25],
  ];
  tl.set(spokes, 0, L(3, 'Assign') - 0.05);
  tl.tween(spokes, 1, { at: L(3, 'Assign') - 0.05, dur: 1.0, ease: ease.linear });
  passes.forEach(([mv, as], k) => {
    tl.tween(cpos, k + 2, { at: mv - 0.05, dur: 0.5, ease: ease.move });
    tl.tween(spin, 6 + 2 * k, { at: mv - 0.05, dur: 0.5, ease: ease.move });
    tl.set(step, 1, mv - 0.05);
    tl.tween(asgF, k + 2, { at: as - 0.05, dur: 0.4, ease: ease.move });
    tl.tween(spin, 7 + 2 * k, { at: as - 0.05, dur: 0.5, ease: ease.move });
    tl.set(step, 0, as - 0.05);
  });
  tl.tween(lbl77, 0, { at: L(3, 'fifth') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(lbl35, 1, { at: L(3, 'fifth') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stopLbl, 1, { at: L(3, 'thirty five') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: L(3, 'start stops') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(badgeO, 0, { at: L(3, 'nothing') - 0.05, dur: 0.5, ease: ease.move });

  // 4 · three clean clusters, no labels used
  const t4 = voice.at(4);
  tl.tween(lbl35, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(ghost, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(stopLbl, 0, { at: t4, dur: 0.4, ease: ease.move });
  tl.tween(hulls, 1, { at: L(4, 'Three') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(foundLbl, 1, { at: L(4, 'clusters') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(noLbl, 1, { at: L(4, 'no labels') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(roundLbl, 1, { at: L(4, 'round blobs') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 · nearest center wins; a broad cloud and a tight one; run k-means
  const t5 = voice.at(5);
  for (const c of [sbIn, meter, foundLbl, noLbl, roundLbl]) tl.tween(c, 0, { at: t5, dur: 0.4, ease: ease.move });
  tl.tween(hulls, 0, { at: L(5, 'rule') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(voronoi, 1, { at: L(5, 'rule') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(ruleLbl, 1, { at: L(5, 'rule') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ruleLbl, 0, { at: L(5, 'Here') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(aO, 0, { at: L(5, 'Here') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(bO, 1, { at: L(5, 'Here') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(broadIn, 1, { at: L(5, 'broad') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(tightIn, 1, { at: L(5, 'tight') - 0.05, dur: 0.6, ease: ease.linear });
  tl.tween(lbl7030, 1, { at: L(5, 'tight') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fcIn, 1, { at: L(5, 'Run') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(badgeO, 1, { at: L(5, 'Run') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(fkCol, 1, { at: L(5, 'Run') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(spin, 14, { at: L(5, 'Run') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(fkF, FK_N - 1, { at: L(5, 'convergence') - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(spin, 17, { at: L(5, 'convergence') - 0.3, dur: 1.4, ease: ease.move });

  // 6 · the halfway boundary steals nine
  const t6 = voice.at(6);
  tl.tween(badgeO, 0, { at: t6, dur: 0.4, ease: ease.move });
  tl.tween(lbl7030, 0, { at: t6, dur: 0.4, ease: ease.move });
  tl.tween(fkLine, 1, { at: L(6, 'boundary') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(halfLbl, 1, { at: L(6, 'halfway') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stealFlash, 1, { at: L(6, 'steals') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(stolenSb, 1, { at: L(6, 'nine') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(stolenLbl, 1, { at: L(6, 'nine') - 0.05, dur: 0.5, ease: ease.enter });

  // 7 · each cluster a gaussian; membership a probability; EM
  const t7 = voice.at(7);
  tl.tween(halfLbl, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.tween(stolenLbl, 0, { at: t7, dur: 0.4, ease: ease.move });
  tl.tween(fkLine, 0.35, { at: L(7, 'fix') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(circlesO, 1, { at: L(7, 'gaussian') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(gaussLbl, 1, { at: L(7, 'gaussian') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(spreadPulse, 1, { at: L(7, 'spread') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(shareBar, 1, { at: L(7, 'share') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(pieO, 1, { at: L(7, 'probability') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(memLbl, 1, { at: L(7, 'membership') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(badgeO, 1, { at: L(7, 'expectation') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(emLbl, 1, { at: L(7, 'expectation') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(spin, 19, { at: L(7, 'expectation') - 0.05, dur: 2.0, ease: ease.move });

  // 8 · the circles learn: 0.64, 0.16, 70/30
  const t8 = voice.at(8);
  for (const c of [gaussLbl, memLbl, emLbl, stolenSb]) tl.tween(c, 0, { at: t8, dur: 0.4, ease: ease.move });
  tl.tween(gmF, GM_N - 1, { at: L(8, 'circles') - 0.1, dur: 2.4, ease: ease.move });
  tl.tween(gmBlend, 1, { at: L(8, 'circles') - 0.1, dur: 2.0, ease: ease.move });
  tl.tween(spin, 25, { at: L(8, 'circles') - 0.1, dur: 2.4, ease: ease.move });
  tl.tween(s64, 1, { at: L(8, 'sixty') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(s16, 1, { at: L(8, 'sixteen') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(w7030, 1, { at: L(8, 'seventy') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pieO, 0, { at: L(8, 'weights') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(badgeO, 0, { at: L(8, 'weights') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(mixLine, 1, { at: L(8, 'boundary') - 0.05, dur: 1.2, ease: ease.draw });
  tl.tween(fkLine, 0, { at: L(8, 'slides') - 0.05, dur: 0.8, ease: ease.move });

  // 9 · stolen points back; 100 of 100; k-means is the special case
  tl.tween(backFlash, 1, { at: L(9, 'stole') - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(backLbl, 1, { at: L(9, 'stole') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rightSb, 1, { at: L(9, 'one hundred') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(backLbl, 0, { at: L(9, 'this model') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(toggleO, 1, { at: L(9, 'this model') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(toggle, 1, { at: L(9, 'forced') - 0.05, dur: 1.4, ease: ease.move });

  // 10 · five machines
  const t10 = voice.at(10);
  for (const c of [bO, s64, s16, w7030, toggleO, shareBar]) tl.tween(c, 0, { at: t10, dur: 0.5, ease: ease.move });
  tl.tween(thumbs, 1, { at: t10 + 0.2, dur: 0.6, ease: ease.enter });
  const words = ['memory', 'questions', 'committees', 'margins', 'structure'];
  words.forEach((w, i) => tl.tween(th[i], 1, { at: L(10, w) - 0.1, dur: 0.6, ease: ease.move }));

  return {
    tl, life, aO, aIn, grey, lbl120, qO, shimmer, kmLbl, centIn, cent3Lbl, badgeO, spin, step, cpos, asgF, toCluster,
    spokes, sbIn, meter, lbl77, lbl35, stopLbl, ghost, hulls, foundLbl, noLbl, roundLbl, voronoi, ruleLbl, bO, broadIn,
    tightIn, lbl7030, fcIn, fkF, fkCol, fkLine, halfLbl, stealFlash, stolenSb, stolenLbl, circlesO, gaussLbl,
    spreadPulse, shareBar, pieO, memLbl, emLbl, gmF, gmBlend, s64, s16, w7030, mixLine, backFlash, backLbl, rightSb,
    toggleO, toggle, thumbs, th,
  };
}
const scene = buildScene();

/** a glossy dot of any colour */
function CDot({ x, y, r = 10, color, opacity = 1 }: { x: number; y: number; r?: number; color: string; opacity?: number }) {
  if (opacity <= 0.004 || r <= 0.2) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={color} stroke="#05070d" strokeOpacity={0.55} strokeWidth={1.3} />
      <circle cx={x} cy={y} r={r} fill={`url(#${UID}-gloss)`} />
    </g>
  );
}
/** a cluster center: a ringed disc with a cross */
function Center({ x, y, color, opacity = 1, r = 15 }: { x: number; y: number; color: string; opacity?: number; r?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r + 8} fill={color} fillOpacity={0.18} />
      <circle cx={x} cy={y} r={r} fill={color} stroke="#ffffff" strokeWidth={4} />
      <path d={`M${x - r * 0.5} ${y} H${x + r * 0.5} M${x} ${y - r * 0.5} V${y + r * 0.5}`} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}
/** the loop badge: two arrows chasing each other, with its two steps written beside it */
function Badge({ x, y, spin, step, labels, opacity }: { x: number; y: number; spin: number; step: number; labels: [string, string]; opacity: number }) {
  if (opacity <= 0.004) return null;
  const R = 34;
  const arc = (a0: number) => {
    const a1 = a0 + 2.4;
    const p0 = { x: x + R * Math.cos(a0), y: y + R * Math.sin(a0) };
    const p1 = { x: x + R * Math.cos(a1), y: y + R * Math.sin(a1) };
    const tip = { x: p1.x + 9 * Math.cos(a1 + Math.PI / 2 + 0.5), y: p1.y + 9 * Math.sin(a1 + Math.PI / 2 + 0.5) };
    const tip2 = { x: p1.x + 9 * Math.cos(a1 + Math.PI / 2 - 2.6), y: p1.y + 9 * Math.sin(a1 + Math.PI / 2 - 2.6) };
    return `M${p0.x} ${p0.y} A${R} ${R} 0 0 1 ${p1.x} ${p1.y} M${tip.x} ${tip.y} L${p1.x} ${p1.y} L${tip2.x} ${tip2.y}`;
  };
  const a = spin * Math.PI;
  return (
    <g opacity={opacity}>
      <path d={arc(a)} fill="none" stroke={step < 0.5 ? '#ffffff' : '#7d8aa0'} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={arc(a + Math.PI)} fill="none" stroke={step >= 0.5 ? '#ffffff' : '#7d8aa0'} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      <Label x={x + 56} y={y - 6} text={labels[0]} size={28} color={step < 0.5 ? INK : DIM} anchor="start" weight={step < 0.5 ? 750 : 500} />
      <Label x={x + 56} y={y + 30} text={labels[1]} size={28} color={step >= 0.5 ? INK : DIM} anchor="start" weight={step >= 0.5 ? 750 : 500} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const T = g(scene.life) * voice.duration;
  const aO = g(scene.aO);
  const bO = g(scene.bO);
  const grey = g(scene.grey);
  const toCluster = g(scene.toCluster);
  const cpos = g(scene.cpos);
  const asgF = g(scene.asgF);
  const centIn = g(scene.centIn);
  const lattice = (T * 6) % 32;

  // k-means state: centre positions, and each point's current centre (live inertia from both)
  const cents = [0, 1, 2].map((k) => centAt(KM, cpos, k));
  const asgI = Math.round(Math.max(0, Math.min(KM_N - 1, asgF)));
  const asgLo = Math.floor(Math.max(0, Math.min(KM_N - 1, asgF)));
  const asgHi = Math.min(KM_N - 1, asgLo + 1);
  const asgT = asgF - asgLo;
  const inertia = PTS.reduce((acc, p, j) => {
    const c = cents[KM[asgI].asg[j]];
    return acc + (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
  }, 0);
  const shownInertia = Math.round(inertia);

  // failure set state
  const fkF = g(scene.fkF);
  const fcents = [0, 1].map((k) => centAt(FK, fkF, k));
  const fkI = Math.round(Math.max(0, Math.min(FK_N - 1, fkF)));
  const gm = gmAt(g(scene.gmF));
  const toggle = smooth(g(scene.toggle));
  const gmBlend = g(scene.gmBlend);
  const stealFlash = g(scene.stealFlash);
  const backFlash = g(scene.backFlash);

  const spokes = g(scene.spokes);
  const spokeO = bump(spokes) * 0.45;
  const shimmer = g(scene.shimmer);
  const meter = g(scene.meter);
  const barW = (v: number) => (v / KM[0].inertia) * METER.w;

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-gloss`} cx="0.5" cy="0.5" r="0.5" fx="0.34" fy="0.3">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
        </radialGradient>
        {[BLUE, AMBER].map((c, k) => (
          <radialGradient key={k} id={`${UID}-blob${k}`}>
            <stop offset="0" stopColor={c} stopOpacity="0.38" />
            <stop offset="0.5" stopColor={c} stopOpacity="0.2" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
        <clipPath id={`${UID}-plot`}>
          <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={16} />
        </clipPath>
      </defs>

      {/* the plot frame (shared by both datasets) */}
      {Math.max(aO, bO) > 0.004 && (
        <g opacity={Math.max(aO, bO)}>
          <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={16} fill="#0b1220" fillOpacity={0.6} />
          <g clipPath={`url(#${UID}-plot)`}>
            <g transform={`translate(${lattice - 32} 0)`}>
              <rect x={PLOT.x} y={PLOT.y} width={PLOT.w + 64} height={PLOT.h} fill={`url(#${UID}-lattice)`} />
            </g>
          </g>
          <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={16} fill="none" stroke="#9fb4cf" strokeOpacity={0.25} strokeWidth={1.5} />
        </g>
      )}

      {/* ── part A: 120 points, k-means ─────────────────────────────── */}
      {aO > 0.004 && (
        <g opacity={aO}>
          {/* structure shimmer over the dense patches */}
          {shimmer > 0.004 &&
            BLOB_C.map((c, k) => (
              <circle key={k} cx={px(c.x)} cy={py(c.y)} r={80 + 12 * Math.sin(T * 2 + k)} fill={`url(#${UID}-glow)`} opacity={bump(stag(shimmer, k, 3, 1.5)) * 0.8} />
            ))}
          {/* hulls of the final clusters */}
          {g(scene.hulls) > 0.004 &&
            [0, 1, 2].map((k) => (
              <circle key={k} cx={px(FINAL.cents[k].x)} cy={py(FINAL.cents[k].y)} r={HULL_R[k] * SCL * smooth(g(scene.hulls))} fill={COL[k]} fillOpacity={0.08} stroke={COL[k]} strokeOpacity={0.8} strokeWidth={2.5} strokeDasharray="10 7" strokeDashoffset={-T * 10} />
            ))}
          {/* nearest center wins: the three regions' borders */}
          {g(scene.voronoi) > 0.004 && (
            <g clipPath={`url(#${UID}-plot)`}>
              {VORONOI.map((r, i) => (
                <line key={i} {...r} stroke="#ffffff" strokeWidth={3} strokeOpacity={0.85} pathLength={1} strokeDasharray={`${g(scene.voronoi)} 1`} />
              ))}
            </g>
          )}
          {/* spokes: each point to its centre */}
          {spokeO > 0.01 &&
            PTS.map((p, j) => {
              const c = cents[KM[asgI].asg[j]];
              return <line key={j} x1={px(p.x)} y1={py(p.y)} x2={px(c.x)} y2={py(c.y)} stroke={COL[KM[asgI].asg[j]]} strokeOpacity={spokeO} strokeWidth={1.3} />;
            })}
          {PTS.map((p, j) => {
            const u = stag(g(scene.aIn), j, PTS.length, 12);
            if (u <= 0) return null;
            const kc = mix(COL[KM[asgLo].asg[j]], COL[KM[asgHi].asg[j]], smooth(clamp01(asgT)));
            const truth = mix(COL[TRUE3[j]], GREY, smooth(grey));
            const col = mix(truth, kc, smooth(toCluster));
            return <CDot key={j} x={px(p.x)} y={py(p.y)} r={9.5 * Math.min(1, u * 1.4)} color={col} opacity={clamp01(u * 3)} />;
          })}
          {/* the centres */}
          {cents.map((c, k) => {
            const u = stag(centIn, k, 3, 1);
            if (u <= 0) return null;
            const drop = (1 - smooth(u)) * 120;
            return <Center key={k} x={px(c.x)} y={py(c.y) - drop} color={COL[k]} opacity={clamp01(u * 2)} r={14 + 1.5 * Math.sin(T * 3 + k * 2)} />;
          })}
          <Label x={px(0)} y={py(0) + 40} text="?" size={130} color={INK} weight={800} opacity={g(scene.qO)} />
        </g>
      )}
      <Fade o={aO}>
        <Note x={PLOT.x + 4} y={PLOT.y + PLOT.h + 28} text="our own example data" opacity={clamp01(g(scene.aIn) * 3)} />
      </Fade>
      <Label x={COLX} y={300} text="120 points, no labels" size={34} color={INK} anchor="start" weight={700} opacity={g(scene.lbl120)} />
      <Label x={COLX} y={300} text="k-means: assign, then move" size={34} color={INK} anchor="start" weight={700} opacity={g(scene.kmLbl)} />
      <Label x={COLX} y={350} text="3 centers" size={30} color={SOFT} anchor="start" weight={650} opacity={g(scene.cent3Lbl)} />
      <Badge x={740} y={450} spin={g(scene.spin)} step={g(scene.step)} labels={bO > 0.5 && g(scene.circlesO) > 0.5 ? ['guess memberships', 'refit circles'] : ['assign to nearest', 'move to the middle']} opacity={g(scene.badgeO)} />

      {/* inertia: big number and meter */}
      <Scoreboard label="total squared distance" value={`${shownInertia}`} opacity={g(scene.sbIn)} />
      {meter > 0.004 && (
        <g opacity={meter}>
          <rect x={METER.x} y={METER.y} width={METER.w} height={METER.h} rx={8} fill="none" stroke="#9fb4cf" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="6 6" />
          <rect x={METER.x} y={METER.y} width={Math.max(4, barW(inertia) * smooth(meter))} height={METER.h} rx={8} fill={SCORE} />
          {g(scene.ghost) > 0.004 && (
            <g opacity={g(scene.ghost)}>
              <rect x={METER.x} y={METER.y + 40} width={barW(INERTIA[KM_N - 1]) + 70 * smooth(g(scene.ghost))} height={METER.h} rx={8} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="7 6" />
              <Label x={METER.x + barW(INERTIA[KM_N - 1]) + 90} y={METER.y + 62} text="another start can stop higher" size={24} color={SOFT} anchor="start" />
              <Note x={METER.x + barW(INERTIA[KM_N - 1]) + 90} y={METER.y + 92} text="a sketch, not data" />
            </g>
          )}
        </g>
      )}
      <Label x={COLX} y={330} text={`${INERTIA[0]} → ${INERTIA[1]}`} size={40} color={SCORE} anchor="start" weight={750} opacity={g(scene.lbl77)} />
      <Label x={COLX} y={384} text={`${INERTIA[1]} → ${INERTIA[2]} → ${INERTIA[3]} → ${INERTIA[4]}`} size={36} color={SCORE} anchor="start" weight={750} opacity={g(scene.lbl35)} />
      <Label x={COLX} y={428} text={`${INERTIA[KM_N - 1]} = where this start stops`} size={30} color={INK} anchor="start" weight={700} opacity={g(scene.stopLbl)} />
      <Label x={COLX} y={300} text="3 clusters found" size={36} color={INK} anchor="start" weight={750} opacity={g(scene.foundLbl)} />
      <Label x={COLX} y={350} text="no labels used" size={32} color={SCORE} anchor="start" weight={700} opacity={g(scene.noLbl)} />
      <Mark x={COLX + 16} y={404} ok size={30} opacity={g(scene.roundLbl)} />
      <Label x={COLX + 46} y={414} text="round blobs of similar size" size={30} color={RIGHT} anchor="start" weight={700} opacity={g(scene.roundLbl)} />
      <Label x={COLX} y={300} text="rule: nearest center wins" size={34} color={INK} anchor="start" weight={700} opacity={g(scene.ruleLbl)} />

      {/* ── part B: broad + tight ───────────────────────────────────── */}
      {bO > 0.004 && (
        <g opacity={bO}>
          {/* the gaussian circles */}
          {g(scene.circlesO) > 0.004 &&
            gm.map((c, k) => {
              const sEq = lerp(c.s, (gm[0].s + gm[1].s) / 2, toggle);
              const R = sEq * SCL;
              const pulse = 1 + 0.08 * bump(g(scene.spreadPulse)) + 0.015 * Math.sin(T * 2.4 + k);
              return (
                <g key={k} opacity={g(scene.circlesO)}>
                  <circle cx={px(c.mx)} cy={py(c.my)} r={R * 2.4 * pulse} fill={`url(#${UID}-blob${k})`} />
                  <circle cx={px(c.mx)} cy={py(c.my)} r={R * pulse} fill="none" stroke={COL[k]} strokeWidth={3} />
                  <circle cx={px(c.mx)} cy={py(c.my)} r={R * 2 * pulse} fill="none" stroke={COL[k]} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="8 6" />
                </g>
              );
            })}
          {/* boundaries */}
          {g(scene.fkLine) > 0.004 && (
            <g clipPath={`url(#${UID}-plot)`}>
              <line {...FK_LINE} stroke="#ffffff" strokeWidth={4} strokeOpacity={g(scene.fkLine)} strokeDasharray={g(scene.circlesO) > 0.01 ? '10 8' : undefined} />
            </g>
          )}
          {g(scene.mixLine) > 0.004 && (
            <path d={MIX_BOUNDARY} fill="none" stroke="#f2f2f2" strokeWidth={4} pathLength={1} strokeDasharray={g(scene.mixLine) < 1 ? `${g(scene.mixLine)} 1` : undefined} opacity={1 - toggle} />
          )}
          {toggle > 0.004 && (
            <g clipPath={`url(#${UID}-plot)`} opacity={toggle}>
              <line {...FK_LINE} stroke="#ffffff" strokeWidth={4} />
            </g>
          )}
          {FAIL.map((p, j) => {
            const u = p.t === 0 ? stag(g(scene.broadIn), j, 70, 10) : stag(g(scene.tightIn), j - 70, 30, 6);
            if (u <= 0) return null;
            const kmCol = mix(GREY, COL[FK[fkI].asg[j]], smooth(g(scene.fkCol)));
            const r1 = resp1(gm, p);
            const hard = toggle > 0 ? FK_FINAL.asg[j] : r1;
            const soft = mix(BLUE, AMBER, lerp(r1, hard, toggle));
            const col = mix(kmCol, soft, smooth(gmBlend));
            const isStolen = STOLEN.includes(j);
            return (
              <g key={j}>
                <CDot x={px(p.x)} y={py(p.y)} r={9 * Math.min(1, u * 1.4)} color={col} opacity={clamp01(u * 3)} />
                {isStolen && stealFlash > 0.004 && <circle cx={px(p.x)} cy={py(p.y)} r={16} fill="none" stroke={WRONG} strokeWidth={3} opacity={Math.min(1, stealFlash * 2) * (1 - g(scene.circlesO))} />}
                {isStolen && backFlash > 0.004 && <circle cx={px(p.x)} cy={py(p.y)} r={16 + 4 * bump(backFlash * 2)} fill="none" stroke={RIGHT} strokeWidth={3} opacity={Math.min(1, backFlash * 3) * (1 - toggle)} />}
              </g>
            );
          })}
          {/* membership pie on one divided point */}
          {g(scene.pieO) > 0.004 &&
            (() => {
              const p = FAIL[PIE_I];
              const r1 = resp1(gm, p);
              const cx = px(p.x);
              const cy = py(p.y);
              const big = { x: px(1.6), y: py(-1.3), r: 40 };
              const wedge = (x: number, y: number, r: number) => {
                const a = -Math.PI / 2 + r1 * 2 * Math.PI;
                const large = r1 > 0.5 ? 1 : 0;
                return `M${x} ${y} L${x} ${y - r} A${r} ${r} 0 ${large} 1 ${x + r * Math.cos(a)} ${y + r * Math.sin(a)} Z`;
              };
              return (
                <g opacity={g(scene.pieO)}>
                  <circle cx={cx} cy={cy} r={18} fill="none" stroke="#ffffff" strokeWidth={3} />
                  <line x1={cx + 18} y1={cy} x2={big.x - big.r - 6} y2={big.y} stroke="#ffffff" strokeOpacity={0.4} strokeWidth={2} />
                  <circle cx={big.x} cy={big.y} r={big.r} fill={BLUE} />
                  {r1 > 0.003 && <path d={wedge(big.x, big.y, big.r)} fill={AMBER} />}
                  <circle cx={big.x} cy={big.y} r={big.r} fill="none" stroke="#ffffff" strokeWidth={3} />
                </g>
              );
            })()}
          {/* k-means centres on the failure set */}
          {g(scene.fcIn) > 0.004 && g(scene.circlesO) < 0.99 &&
            fcents.map((c, k) => <Center key={k} x={px(c.x)} y={py(c.y)} color={COL[k]} opacity={g(scene.fcIn) * (1 - g(scene.circlesO))} r={13 + 1.5 * Math.sin(T * 3 + k)} />)}
        </g>
      )}
      {/* part B labels */}
      <Fade o={bO}>
        <Note x={PLOT.x + 4} y={PLOT.y + PLOT.h + 28} text="our own example data" opacity={clamp01(g(scene.broadIn) * 3)} />
        {g(scene.s64) > 0.004 && (
          <Label x={px(gm[0].mx)} y={py(gm[0].my + gm[0].s * 2) - 14} text={`spread ${gm[0].s.toFixed(2)}`} size={30} color="#b4d3f2" weight={750} opacity={g(scene.s64) * (1 - toggle)} />
        )}
        {g(scene.s16) > 0.004 && (
          <Label x={px(gm[1].mx)} y={py(gm[1].my + gm[1].s * 2) - 40} text={`spread ${gm[1].s.toFixed(2)}`} size={30} color="#ffe0a0" weight={750} opacity={g(scene.s16) * (1 - toggle)} />
        )}
      </Fade>
      <Label x={COLX} y={300} text={`${FAIL.filter((p) => p.t === 0).length} broad + ${FAIL.filter((p) => p.t === 1).length} tight`} size={34} color={INK} anchor="start" weight={700} opacity={g(scene.lbl7030)} />
      <Label x={COLX} y={300} text="boundary halfway between centers" size={30} color={INK} anchor="start" weight={700} opacity={g(scene.halfLbl)} />
      <Label x={COLX} y={350} text={`${N_STOLEN} points stolen`} size={32} color={WRONG} anchor="start" weight={750} opacity={g(scene.stolenLbl)} />
      <Scoreboard label="points stolen" value={`${N_STOLEN}`} color={WRONG} opacity={g(scene.stolenSb)} />
      <Label x={COLX} y={290} text="gaussian = a bell-shaped blob" size={30} color={INK} anchor="start" weight={700} opacity={g(scene.gaussLbl)} />
      <Label x={COLX} y={335} text="membership = a probability" size={30} color={SOFT} anchor="start" weight={650} opacity={g(scene.memLbl)} />
      <Label x={COLX} y={380} text="EM = guess, refit, repeat" size={30} color={SCORE} anchor="start" weight={700} opacity={g(scene.emLbl)} />
      {/* weights bar */}
      {g(scene.shareBar) > 0.004 && (
        <g opacity={g(scene.shareBar)}>
          <rect x={COLX} y={236} width={520 * gm[0].pi} height={30} rx={8} fill={BLUE} />
          <rect x={COLX + 520 * gm[0].pi + 4} y={236} width={520 * gm[1].pi - 4} height={30} rx={8} fill={AMBER} />
          <Label x={COLX} y={222} text="share of the data" size={24} color={DIM} anchor="start" opacity={1 - g(scene.w7030)} />
          <Label x={COLX} y={222} text={`weights ${Math.round(gm[0].pi * 100)} / ${Math.round(gm[1].pi * 100)}`} size={28} color={INK} anchor="start" weight={700} opacity={g(scene.w7030) * (1 - toggle)} />
        </g>
      )}
      <Label x={COLX} y={330} text={`${N_STOLEN} stolen → back`} size={32} color={RIGHT} anchor="start" weight={750} opacity={g(scene.backLbl)} />
      <Scoreboard label={toggle > 0.5 ? 'as k-means: points right' : 'mixture: points right'} value={`${toggle > 0.5 ? HARD_RIGHT : MIX_RIGHT} of ${FAIL.length}`} color={RIGHT} opacity={g(scene.rightSb)} size={80} y={160} />
      {g(scene.toggleO) > 0.004 && (
        <g opacity={g(scene.toggleO)}>
          <rect x={COLX} y={318} width={76} height={40} rx={20} fill={toggle > 0.5 ? SCORE : '#2a3446'} />
          <circle cx={COLX + 20 + 36 * toggle} cy={338} r={15} fill="#ffffff" />
          <Label x={COLX + 92} y={348} text="spreads equal, rounded" size={28} color={INK} anchor="start" weight={700} />
          <Label x={COLX + 92} y={392} text="= k-means" size={30} color={SCORE} anchor="start" weight={750} opacity={toggle} />
        </g>
      )}

      {/* ── the five machines ─────────────────────────────────────────── */}
      {g(scene.thumbs) > 0.004 && <Thumbs s={s} T={T} />}
    </g>
  );
}

function Thumbs({ s, T }: { s: SceneState; T: number }) {
  const o = s.get(scene.thumbs);
  const names = ['memory', 'questions', 'committees', 'margins', 'structure'];
  return (
    <g opacity={o}>
      {names.map((n, i) => {
        const u = smooth(s.get(scene.th[i]));
        const x = THUMB.x0 + i * (THUMB.w + THUMB.gap);
        const y = THUMB.y + (1 - u) * 40;
        return (
          <g key={i} opacity={0.25 + 0.75 * u}>
            <rect x={x} y={y} width={THUMB.w} height={THUMB.h} rx={18} fill="#0b1220" stroke={u > 0.5 ? '#ffffff' : '#9fb4cf'} strokeOpacity={0.25 + 0.4 * u} strokeWidth={2} />
            <g transform={`translate(${x} ${y})`}>
              <Thumb i={i} T={T} />
            </g>
            <Label x={x + THUMB.w / 2} y={THUMB.y + THUMB.h + 50} text={n} size={30} color={INK} weight={700} opacity={u} />
          </g>
        );
      })}
      <Note x={THUMB.x0} y={THUMB.y - 24} text="sketches of the five chapters, not data" opacity={o} />
    </g>
  );
}

/** one tiny picture per chapter, drawn in a 204 × 190 box */
function Thumb({ i, T }: { i: number; T: number }) {
  const W = THUMB.w;
  const H = THUMB.h;
  const sway = Math.sin(T * 1.6 + i) * 3;
  if (i === 0) {
    // memory: two colour regions with a wiggly border and the dots that drew it
    const d = `M${W * 0.62} 0 C${W * 0.4} ${H * 0.3}, ${W * 0.75} ${H * 0.55}, ${W * 0.45} ${H}`;
    return (
      <g>
        <path d={`${d} L0 ${H} L0 0 Z`} fill={BLUE} fillOpacity={0.25} />
        <path d={`${d} L${W} ${H} L${W} 0 Z`} fill={AMBER} fillOpacity={0.25} />
        <path d={d} fill="none" stroke="#f2f2f2" strokeWidth={3} />
        {[
          [40, 50, 0], [70, 120, 0], [35, 150, 0], [95, 70, 0], [150, 40, 1], [170, 110, 1], [130, 150, 1], [185, 160, 1],
        ].map(([x, y, c], k) => (
          <circle key={k} cx={x} cy={y + (k % 2 ? sway : -sway) * 0.5} r={8} fill={c ? AMBER : BLUE} stroke="#05070d" strokeOpacity={0.5} />
        ))}
      </g>
    );
  }
  if (i === 1) {
    // questions: axis-aligned rooms, a staircase
    return (
      <g>
        <rect x={0} y={0} width={W * 0.45} height={H} fill={BLUE} fillOpacity={0.25} />
        <rect x={W * 0.45} y={0} width={W * 0.55} height={H * 0.55} fill={AMBER} fillOpacity={0.25} />
        <rect x={W * 0.45} y={H * 0.55} width={W * 0.55} height={H * 0.45} fill={BLUE} fillOpacity={0.18} />
        <path d={`M${W * 0.45} 0 V${H * 0.55} H${W} M${W * 0.45} ${H * 0.55} V${H}`} fill="none" stroke="#f2f2f2" strokeWidth={3} />
        <circle cx={W * 0.45} cy={H * 0.55} r={5 + Math.abs(sway)} fill="#ffffff" opacity={0.7} />
      </g>
    );
  }
  if (i === 2) {
    // committees: three trees and a row of stumps
    const tree = (x: number, y: number, h: number, k: number) => (
      <g key={k} transform={`rotate(${sway * (k % 2 ? 1 : -1)} ${x} ${y})`}>
        <line x1={x} y1={y} x2={x} y2={y - h * 0.3} stroke="#c9d6e6" strokeWidth={3} />
        <path d={`M${x} ${y - h} L${x - h * 0.34} ${y - h * 0.28} L${x + h * 0.34} ${y - h * 0.28} Z`} fill={VIOLET} fillOpacity={0.8} />
      </g>
    );
    return (
      <g>
        {[0, 1, 2].map((k) => tree(46 + k * 56, 92, 64, k))}
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <line x1={36 + k * 44} y1={160} x2={36 + k * 44} y2={136} stroke="#c9d6e6" strokeWidth={3} />
            <line x1={22 + k * 44} y1={136} x2={50 + k * 44} y2={136} stroke={SCORE} strokeWidth={4} strokeLinecap="round" />
          </g>
        ))}
      </g>
    );
  }
  if (i === 3) {
    // margins: the street and its three support points
    return (
      <g>
        <path d={`M0 ${H * 0.2} L${W} ${H * 0.75} L${W} ${H * 1.05} L0 ${H * 0.5} Z`} fill="#dfe8f5" fillOpacity={0.1} />
        <line x1={0} y1={H * 0.2} x2={W} y2={H * 0.75} stroke="#dfe8f5" strokeWidth={2} strokeDasharray="8 6" />
        <line x1={0} y1={H * 0.5} x2={W} y2={H * 1.05} stroke="#dfe8f5" strokeWidth={2} strokeDasharray="8 6" />
        <line x1={0} y1={H * 0.35} x2={W} y2={H * 0.9} stroke="#ffffff" strokeWidth={3} />
        {[
          [60, 37, 1], [150, 85, 1], [110, 128, 0], [40, 150, 0], [160, 30, 1],
        ].map(([x, y, c], k) => (
          <g key={k}>
            <circle cx={x} cy={y} r={8} fill={c ? AMBER : BLUE} />
            {k < 3 && <circle cx={x} cy={y} r={13 + Math.abs(sway) * 0.5} fill="none" stroke="#ffffff" strokeWidth={2.5} />}
          </g>
        ))}
      </g>
    );
  }
  // structure: two soft circles, a wide one and a tight one
  return (
    <g>
      <circle cx={80} cy={100} r={62 + sway} fill={BLUE} fillOpacity={0.16} stroke={BLUE} strokeWidth={2.5} />
      <circle cx={160} cy={96} r={20 - sway * 0.3} fill={AMBER} fillOpacity={0.22} stroke={AMBER} strokeWidth={2.5} />
      {[
        [60, 80], [95, 120], [70, 130], [110, 75], [45, 110], [88, 95],
      ].map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={6} fill={BLUE} />
      ))}
      {[
        [156, 92], [166, 100], [160, 104],
      ].map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={5} fill={AMBER} />
      ))}
    </g>
  );
}

export const vizScene = () => scene;
