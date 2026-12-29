// Generative Models, chapter 1: 300 grey dots rain onto a dark plane; a probability glow condenses onto every
// point; three teal / orange / violet rings start stacked, the points vote, and a real EM run slides the rings onto
// their clumps while the log-likelihood climbs and flattens; then the rings are run backward and bright green new
// points pour out of them.
import type { ReactElement } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BellMini,
  DIM,
  EM,
  EM_DATA,
  EM_FINAL,
  EM_ITERS,
  EM_SAMPLES,
  GREEN,
  GREY,
  GlowDefs,
  HumpsMini,
  INK,
  NewDot,
  RED,
  RING_COLORS,
  RING_GLOW,
  SOFT,
  SpiralMini,
  TEAL,
  Tile,
  Txt,
  blip,
  clamp01,
  emAt,
  glow,
  keyed,
  lerp,
  llAt,
  mix,
  mono,
  pdf2,
  rgba,
  span,
  stag,
  ticked,
  vote,
  win,
} from './cast';
import type { Comp, P } from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-generative-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tThree = voice.on(0, 'Three');
const tDropped = voice.on(0, 'dropped');
const tProcess = voice.on(0, 'process');
const tHidden = voice.on(0, 'hidden');

const tDistribution = voice.on(1, 'distribution');
const tProbability = voice.on(1, 'probability');
const tEvery = voice.on(1, 'every possible point');
const tLikely = voice.on(1, 'likely');

const t2 = voice.at(2);
const tBumps = voice.on(2, 'three round');
const tGaussian = voice.on(2, 'Gaussian');
const tCenter = voice.on(2, 'center');
const tWidth = voice.on(2, 'width');
const tShare = voice.on(2, 'share');
const tEleven = voice.on(2, 'Eleven');
const tTerrible = voice.on(2, 'deliberately');

const t3 = voice.at(3);
const tTwoMoves = voice.on(3, 'two moves');
const tVotes = voice.on(3, 'votes');
const tMoves = voice.on(3, 'moves#2');
const tSpread = voice.on(3, 'matches');
const end3 = voice.end(3);

const t4 = voice.at(4);
const tEM = voice.on(4, 'expectation');
const tWatch = voice.on(4, 'Watch');

const t5 = voice.at(5);
const tScore = voice.on(5, 'One honest');
const tLL = voice.on(5, 'log-likelihood');
const tEachIter = voice.on(5, 'Each iteration');
const tNever = voice.on(5, 'never');
const tStopped = voice.on(6, 'stopped');
const end6 = voice.end(6);

const t7 = voice.at(7);
const tGenerative = voice.on(7, 'generative');
const tBackward = voice.on(7, 'Run it backward');
const tPick = voice.on(7, 'pick');
const tDraw = voice.on(7, 'draw');
const tNoStored = voice.on(7, 'No stored');

const t8 = voice.at(8);
const tBright = voice.on(8, 'bright');
const tFitted = voice.on(8, 'drawn from');
const tElevenL = voice.on(8, 'eleven');
const end8 = voice.end(8);

const t9 = voice.at(9);
const tChoose = voice.on(9, 'choose');
const tTune = voice.on(9, 'tune');
const tSample = voice.on(9, 'sample');
const end9 = voice.end(9);

const t10 = voice.at(10);
const tVAE = voice.on(10, 'VAE');
const tDiffusion = voice.on(10, 'diffusion');
const tSameGame = voice.on(10, 'same game');
const tAdversarial = voice.on(10, 'adversarial');
const tNoLikelihood = voice.on(10, 'no likelihood');
const tNext = voice.on(10, 'Next');

// ── geometry ───────────────────────────────────────────────────────────────
const PX = 455;
const PY = 282;
const K = 108; // pixels per data unit
const toS = (p: P): P => [PX + p[0] * K, PY - p[1] * K];

// each dot lands once, in a shuffled order, so the three clumps grow together
const DROP_ORDER: number[] = (() => {
  const r = mulberry32(31);
  const idx = EM_DATA.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const rank = new Array<number>(idx.length);
  idx.forEach((v, i) => (rank[v] = i));
  return rank;
})();
const DROP_DUR = 6.6;

// a probability for every point: a smooth estimate of the data's density, on the plan's 18 × 11 lattice
const kde = (x: P) => EM_DATA.reduce((a, d) => a + pdf2(x, d, 0.42), 0) / EM_DATA.length;
const LATTICE: { p: P; d: number }[] = (() => {
  const out: { p: P; d: number }[] = [];
  for (let i = 0; i < 18; i++) for (let j = 0; j < 11; j++) out.push({ p: [-3 + (i * 6) / 17, -2.5 + j * 0.5], d: 0 });
  out.forEach((o) => (o.d = kde(o.p)));
  const max = Math.max(...out.map((o) => o.d));
  out.forEach((o) => (o.d /= max));
  return out;
})();
const DATA_DENS: number[] = (() => {
  const v = EM_DATA.map(kde);
  const max = Math.max(...v);
  return v.map((x) => x / max);
})();

// the first three samples are picked one at a time; the rest pour out together
const PICKS = [tPick, tNoStored - 0.9, tNoStored + 0.35];
const DRAWS = [tDraw, PICKS[1] + 1.05, PICKS[2] + 1.05];

// log-likelihood chart
const TW = 250;
const TH = 180;
const LL0 = EM[0].ll;
const LLN = EM[EM_ITERS].ll;
const CH = { x0: 880, x1: 1200, y0: 470, y1: 300 };
const llX = (f: number) => lerp(CH.x0, CH.x1, f / EM_ITERS);
const llY = (v: number) => lerp(CH.y0, CH.y1, (v - (LL0 - 15)) / (LLN + 10 - (LL0 - 15)));

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** which iteration the rings show (fractional: whole steps are real, frames between are blends) */
function ringState(T: number): Comp[] {
  if (T < tWatch + 0.5) {
    const cp = win(T, tMoves, 1.2, ease.move);
    const wp = win(T, tSpread, 1.0, ease.move);
    return emAt(cp, wp);
  }
  return emAt(iterAt(T));
}
function iterAt(T: number): number {
  if (T < tWatch + 0.5) return T >= tSpread + 1 ? 1 : 0;
  const rewinding = T > tScore && T < tScore + 1.6;
  const f = keyed(T, [
    [tWatch + 0.5, 1],
    [tWatch + 5.5, 5],
    [tWatch + 8.5, EM_ITERS],
    [tScore, EM_ITERS],
    [tScore + 1.6, 0],
    [tEachIter, 0],
    [tEachIter + 5.6, 5],
    [tEachIter + 8.6, EM_ITERS],
  ]);
  return rewinding ? f : ticked(f);
}

function Rings({ comps, T, opacity }: { comps: Comp[]; T: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {comps.map((c, k) => {
        const grow = win(T, tBumps + k * 0.18, 0.8, ease.pop);
        if (grow <= 0.01) return null;
        const [x, y] = toS(c.m);
        const r = c.s * K * grow;
        const picked = PICKS.reduce((a, t, j) => a + (EM_SAMPLES[j].k === k ? blip(T, t + 0.9, 0.9) : 0), 0);
        const swell = 1 + 0.35 * win(T, tGenerative, 1.0) * (1 - win(T, t10 + 0.2, 1));
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={r * 2.3 * (1 + 0.15 * picked)} fill={glow(UID, RING_GLOW[k])} opacity={(0.65 + 0.35 * picked) * Math.min(1.4, swell)} />
            <circle cx={x} cy={y} r={r * 2} fill="none" stroke={RING_COLORS[k]} strokeWidth={1.4} strokeDasharray="5 6" opacity={0.6} />
            <circle cx={x} cy={y} r={r} fill="none" stroke={RING_COLORS[k]} strokeWidth={3 + 2.5 * picked} />
            <circle cx={x} cy={y} r={4.5 * grow} fill={RING_COLORS[k]} />
          </g>
        );
      })}
    </g>
  );
}

function sharesBar(comps: Comp[], x0: number, y: number, w: number, h: number, opacity: number, T: number, pointer: boolean) {
  if (opacity <= 0.01) return null;
  let acc = 0;
  const segs = comps.map((c, k) => {
    const x = x0 + acc * w;
    acc += c.pi;
    return (
      <g key={k}>
        <rect x={x + 1} y={y} width={Math.max(0, c.pi * w - 2)} height={h} rx={6} fill={rgba(RING_COLORS[k], 0.8)} />
        <Txt x={x + (c.pi * w) / 2} y={y + h / 2 + 1} size={22} color="#0b1220" halo={false} weight={700}>
          {`${Math.round(c.pi * 100)}%`}
        </Txt>
      </g>
    );
  });
  // the pick: a marker rolls along the bar and stops at the sample's uniform draw u
  let mx = x0;
  if (pointer) {
    let from = 0;
    PICKS.forEach((t, j) => {
      const u = win(T, t, 0.9, ease.move);
      if (T >= t) {
        mx = x0 + lerp(from, EM_SAMPLES[j].u, u) * w;
      }
      from = EM_SAMPLES[j].u;
    });
  }
  const showPointer = pointer && T >= PICKS[0];
  return (
    <g opacity={opacity}>
      {segs}
      {showPointer && (
        <g>
          <path d={`M${mx} ${y - 4} l-10 -16 h20 z`} fill={INK} />
          <line x1={mx} y1={y - 2} x2={mx} y2={y + h + 4} stroke={INK} strokeWidth={2.5} />
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const comps = ringState(T);
  const iter = iterAt(T);
  const out: ReactElement[] = [];

  // ── the plane (it shrinks to a tile at the end) ──
  const shrink = win(T, t10 + 0.3, 1.2, ease.move) * (1 - win(T, tNext, 1.3, ease.move));
  const push = 1 + 0.06 * (T / D);
  const k = lerp(push, 0.34, shrink);
  const cx = lerp(PX, 175, shrink);
  const cy = lerp(PY - 10, 290, shrink);
  const plane: ReactElement[] = [];

  plane.push(<ellipse key="floor" cx={PX} cy={PY - 20} rx={420} ry={330} fill={`url(#${UID}-floor)`} />);

  // probability lattice: a haze that condenses onto every point of the lattice
  const haze = win(T, tDistribution, 1.4) * (1 - win(T, t2, 0.8, ease.move));
  if (haze > 0.01) {
    const cond = win(T, tProbability, 1.0, ease.move);
    const cores = win(T, tEvery - 0.2, 0.9, ease.linear);
    LATTICE.forEach((o, i) => {
      const [x, y] = toS(o.p);
      const r = lerp(42, 5 + 17 * Math.sqrt(o.d), cond);
      const a = lerp(0.5 * o.d, 0.35 + 0.65 * o.d, cond) * haze;
      if (o.d > 0.02) plane.push(<circle key={`h${i}`} cx={x} cy={y} r={r} fill={glow(UID, 'teal')} opacity={a} />);
      const ci = stag(cores, Math.floor(i / 11), 18, 3);
      if (ci > 0) plane.push(<circle key={`c${i}`} cx={x} cy={y} r={2.2} fill={SOFT} opacity={0.55 * ci * haze} />);
    });
  }

  // threads: each point to the ring it voted for
  const voteU = win(T, tVotes, 1.8, ease.linear);
  const threadsOn = voteU * (1 - win(T, tWatch, 0.8, ease.move));
  const colorOn = voteU * (1 - win(T, t7 + 0.4, 1.0, ease.move));
  const dim = lerp(1, 0.42, win(T, t7 + 0.4, 1.0, ease.move));
  const votes = colorOn > 0.01 || threadsOn > 0.01 ? EM_DATA.map((x) => vote(x, comps)) : null;
  if (threadsOn > 0.01 && votes) {
    const paths = ['', '', ''];
    EM_DATA.forEach((x, i) => {
      const u = stag(voteU, i, EM_DATA.length, 40);
      if (u <= 0) return;
      const [ax, ay] = toS(x);
      const [bx, by] = toS(comps[votes[i]].m);
      paths[votes[i]] += `M${ax.toFixed(1)} ${ay.toFixed(1)}L${lerp(ax, bx, u).toFixed(1)} ${lerp(ay, by, u).toFixed(1)}`;
    });
    paths.forEach((d, j) =>
      plane.push(<path key={`t${j}`} d={d} stroke={RING_COLORS[j]} strokeWidth={1} opacity={0.3 * threadsOn} fill="none" />),
    );
  }

  // the rings
  plane.push(<Rings key="rings" comps={comps} T={T} opacity={1} />);

  // the data
  const likely = win(T, tLikely - 0.1, 0.6) * (1 - win(T, t2 + 0.5, 0.8, ease.move));
  EM_DATA.forEach((x, i) => {
    const td = tDropped + (DROP_DUR * DROP_ORDER[i]) / EM_DATA.length;
    const u = win(T, td, 0.45, ease.enter);
    if (u <= 0) return;
    const [px, py] = toS(x);
    const dn = DATA_DENS[i];
    let fill = GREY;
    if (votes && colorOn > 0.01) {
      const vu = stag(voteU, i, EM_DATA.length, 40) * colorOn;
      fill = mix(GREY, RING_COLORS[votes[i]], vu);
    }
    if (likely > 0) fill = mix(fill, '#ffffff', likely * dn * 0.7);
    plane.push(
      <circle
        key={`d${i}`}
        cx={px}
        cy={py - 34 * (1 - u) * (1 - u)}
        r={4 + likely * 1.8 * dn}
        fill={fill}
        opacity={u * dim * (0.85 + 0.15 * likely)}
      />,
    );
  });

  // new points: drawn from the fitted rings
  EM_SAMPLES.forEach((smp, j) => {
    const at = j < 3 ? DRAWS[j] : tBright + (3.6 * (j - 3)) / (EM_SAMPLES.length - 3);
    const u = win(T, at, 0.65, ease.move);
    if (u <= 0) return;
    const c = EM_FINAL[smp.k].m;
    const [ax, ay] = toS(c);
    const [bx, by] = toS(smp.p);
    plane.push(<NewDot key={`n${j}`} x={lerp(ax, bx, u)} y={lerp(ay, by, u)} r={(j < 3 ? 6 : 4.2) + (j < 3 ? 3 * blip(T, at + 0.5, 0.8) : 0)} opacity={Math.min(1, u * 2)} />);
  });

  // tags on the teal ring: centre and width
  const tagsOn = (tt: number) => win(T, tt, 0.5) * (1 - win(T, t3 - 0.2, 0.6, ease.move));
  const c0 = toS(comps[0].m);
  const r0 = comps[0].s * K * win(T, tBumps, 0.8);
  const cTag = tagsOn(tCenter);
  if (cTag > 0.01) {
    plane.push(
      <g key="ctag" opacity={cTag}>
        <circle cx={c0[0]} cy={c0[1]} r={9 + 4 * blip(T, tCenter, 0.8)} fill="none" stroke={INK} strokeWidth={2.5} />
        <line x1={c0[0] - 8} y1={c0[1] - 8} x2={c0[0] - 62} y2={c0[1] - 62} stroke={INK} strokeWidth={2} />
        <Txt x={c0[0] - 70} y={c0[1] - 78} size={30} anchor="end">
          center
        </Txt>
      </g>,
    );
  }
  const wTag = tagsOn(tWidth);
  if (wTag > 0.01) {
    const wl = r0 * win(T, tWidth, 0.6, ease.move);
    plane.push(
      <g key="wtag" opacity={wTag}>
        <line x1={c0[0]} y1={c0[1]} x2={c0[0] - wl * 0.707} y2={c0[1] + wl * 0.707} stroke={INK} strokeWidth={3} />
        <circle cx={c0[0] - wl * 0.707} cy={c0[1] + wl * 0.707} r={4} fill={INK} />
        <Txt x={c0[0] - r0 * 0.707 - 14} y={c0[1] + r0 * 0.707 + 22} size={30} anchor="end">
          width
        </Txt>
      </g>,
    );
  }

  out.push(
    <g key="plane" transform={`translate(${cx} ${cy}) scale(${k}) translate(${-PX} ${-(PY - 10)})`}>
      {plane}
    </g>,
  );

  // ── the right-hand column ──
  const col = 1045;

  // the hidden machine
  const mach = win(T, tProcess, 0.6) * (1 - win(T, t2, 0.7, ease.move));
  if (mach > 0.01) {
    const spin = T * 40;
    out.push(
      <g key="machine" opacity={mach}>
        <rect x={col - 95} y={58} width={190} height={124} rx={16} fill="rgba(20,28,40,0.9)" stroke={SOFT} strokeWidth={2} />
        <circle cx={col} cy={120} r={44} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="8 10" transform={`rotate(${spin} ${col} 120)`} />
        <Txt x={col} y={124} size={68} weight={700} color={INK} opacity={0.8 + 0.2 * Math.sin(T * 2.4)}>
          ?
        </Txt>
        <Txt x={col} y={212} size={28} color={SOFT} opacity={1}>
          {T >= tHidden - 0.1 ? 'the machine: hidden' : 'hidden'}
        </Txt>
      </g>,
    );
  }

  // 300 points
  const n300 = win(T, tThree, 0.5) * (1 - win(T, t2, 0.7, ease.move));
  if (n300 > 0.01) {
    out.push(
      <g key="n300" opacity={n300}>
        <Txt x={col} y={318} size={110} weight={700} color={INK}>
          300
        </Txt>
        <Txt x={col} y={388} size={32} color={GREY}>
          points
        </Txt>
      </g>,
    );
  }

  // a probability for every point
  const probL = win(T, tProbability, 0.5) * (1 - win(T, t2, 0.7, ease.move));
  if (probL > 0.01) {
    out.push(
      <g key="prob" opacity={probL}>
        <circle cx={col - 150} cy={462} r={18} fill={glow(UID, 'teal')} />
        <circle cx={col - 150} cy={462} r={2.4} fill={SOFT} />
        <Txt x={col - 122} y={448} size={28} anchor="start">
          a probability
        </Txt>
        <Txt x={col - 122} y={482} size={28} anchor="start">
          for every point
        </Txt>
      </g>,
    );
  }

  // three Gaussian bumps
  const gaus = win(T, tGaussian, 0.5) * (1 - win(T, t3 - 0.2, 0.6, ease.move));
  if (gaus > 0.01) {
    out.push(
      <g key="gaus" opacity={gaus}>
        <Txt x={col} y={100} size={34}>
          3 Gaussian bumps
        </Txt>
        <Txt x={col} y={142} size={24} color={DIM}>
          bell-shaped bumps
        </Txt>
      </g>,
    );
  }
  const terr = win(T, tTerrible, 0.5) * (1 - win(T, t3 - 0.2, 0.6, ease.move));
  if (terr > 0.01) {
    out.push(
      <Txt key="terr" x={700} y={96} size={30} color={RED} opacity={terr}>
        a terrible guess
      </Txt>,
    );
  }

  // the shares: L2–L4 under the title, back in L7 for the pick
  const shareY = keyed(T, [
    [t4, 240],
    [t4 + 1, 430],
  ], ease.move);
  const shareA = win(T, tShare, 0.5) * (1 - win(T, t5, 0.7, ease.move));
  if (shareA > 0.01) {
    out.push(
      <g key="share" opacity={shareA}>
        <Txt x={870} y={shareY - 26} size={26} anchor="start" color={SOFT}>
          share
        </Txt>
        {sharesBar(comps, 870, shareY, 340, 38, 1, T, false)}
      </g>,
    );
  }
  const pickA = win(T, tBackward, 0.6) * (1 - win(T, t8 + 0.6, 0.7, ease.move));
  if (pickA > 0.01) {
    out.push(
      <g key="pickbar" opacity={pickA}>
        <Txt x={870} y={292} size={26} anchor="start" color={SOFT}>
          share
        </Txt>
        {sharesBar(EM_FINAL, 870, 330, 340, 40, 1, T, true)}
      </g>,
    );
  }
  const pick1 = win(T, tPick, 0.5) * (1 - win(T, t8 + 0.6, 0.7, ease.move));
  const pick2 = win(T, tDraw, 0.5) * (1 - win(T, t8 + 0.6, 0.7, ease.move));
  if (pick1 > 0.01) {
    out.push(
      <Txt key="p1" x={870} y={130} size={32} anchor="start" opacity={pick1}>
        1 · pick a bump
      </Txt>,
    );
  }
  if (pick2 > 0.01) {
    out.push(
      <g key="p2" opacity={pick2}>
        <Txt x={870} y={190} size={32} anchor="start">
          2 · draw a point
        </Txt>
        <NewDot x={1170} y={190} r={7} />
      </g>,
    );
  }

  // eleven numbers
  const eleven = win(T, tEleven, 0.45, ease.pop) * (1 - win(T, end3 + 0.3, 0.6, ease.move));
  if (eleven > 0.01) {
    const y0 = keyed(T, [
      [t3, 365],
      [t3 + 1, 345],
    ], ease.move);
    out.push(
      <g key="eleven" opacity={Math.min(1, eleven)}>
        <Txt x={col} y={y0} size={96} weight={700}>
          11
        </Txt>
        <Txt x={col} y={y0 + 62} size={28} color={SOFT}>
          numbers to learn
        </Txt>
        <Txt x={col} y={y0 + 104} size={23} color={DIM} font={mono} opacity={win(T, tEleven + 0.5, 0.6)}>
          3 × (2 + 1) + 3 − 1 = 11
        </Txt>
      </g>,
    );
  }

  // vote, move
  const vm = win(T, tTwoMoves, 0.5) * (1 - win(T, tEM, 0.6, ease.move));
  if (vm > 0.01) {
    const v1 = lerp(0.4, 1, win(T, tVotes, 0.4));
    const v2 = lerp(0.4, 1, win(T, tMoves, 0.4));
    out.push(
      <g key="vm" opacity={vm}>
        <Txt x={col} y={96} size={36} opacity={v1}>
          1 · vote
        </Txt>
        <Txt x={col} y={150} size={36} opacity={v2}>
          2 · move
        </Txt>
      </g>,
    );
  }

  // expectation maximization
  const em = win(T, tEM, 0.6) * (1 - win(T, t5, 0.7, ease.move));
  if (em > 0.01) {
    out.push(
      <g key="em" opacity={em}>
        <Txt x={col} y={92} size={34}>
          expectation
        </Txt>
        <Txt x={col} y={132} size={34}>
          maximization
        </Txt>
        <Txt x={col} y={176} size={26} color={SOFT}>
          = vote, then move
        </Txt>
      </g>,
    );
  }

  // the iteration counter: big in L4, compact at the top in L5–L6
  const cnt = win(T, tWatch, 0.5) * (1 - win(T, t7, 0.7, ease.move));
  if (cnt > 0.01) {
    const m = win(T, t5, 1.0, ease.move);
    const shown = Math.round(Math.min(EM_ITERS, Math.max(0, iter)));
    out.push(
      <g key="iter" opacity={cnt}>
        <Txt x={col} y={lerp(250, 86, m)} size={lerp(26, 26, m)} color={DIM} opacity={1 - m}>
          iteration
        </Txt>
        <Txt x={col} y={lerp(310, 88, m)} size={lerp(66, 30, m)} weight={700} font={mono}>
          {m > 0.5 ? `iteration ${shown} / ${EM_ITERS}` : `${shown} / ${EM_ITERS}`}
        </Txt>
        <Txt x={col} y={lerp(362, 122, m)} size={22} color={DIM}>
          an example run
        </Txt>
        {T > tScore && T < tScore + 1.8 && (
          <Txt x={col} y={158} size={24} color={SOFT} opacity={span(T, tScore, tScore + 1.5, 0.2, 0.3)}>
            ◀◀ rewind
          </Txt>
        )}
      </g>,
    );
  }

  // the log-likelihood
  const ll = win(T, tLL, 0.6) * (1 - win(T, t7, 0.7, ease.move));
  if (ll > 0.01) {
    const f = T < tEachIter ? 0 : Math.max(0, iter);
    let d = `M${llX(0).toFixed(1)} ${llY(EM[0].ll).toFixed(1)}`;
    const whole = Math.floor(f);
    for (let i = 1; i <= whole; i++) d += `L${llX(i).toFixed(1)} ${llY(EM[i].ll).toFixed(1)}`;
    if (f > whole) d += `L${llX(f).toFixed(1)} ${llY(llAt(f)).toFixed(1)}`;
    const cur = llAt(f);
    const plateau = win(T, tStopped, 0.6) * (1 - win(T, t7, 0.7, ease.move));
    const sweep = clamp01((T - tStopped - 0.6) / 3);
    out.push(
      <g key="ll" opacity={ll}>
        <Txt x={col} y={172} size={28}>
          log-likelihood
        </Txt>
        <Txt x={col} y={204} size={22} color={DIM}>
          how probable the data is
        </Txt>
        <Txt x={col} y={256} size={60} weight={700} color={GREEN} font={mono}>
          {`−${Math.abs(cur).toFixed(0)}`}
        </Txt>
        <line x1={CH.x0} y1={CH.y0 + 12} x2={CH.x1} y2={CH.y0 + 12} stroke={DIM} strokeWidth={1.5} />
        <path d={d} fill="none" stroke={GREEN} strokeWidth={3.5} strokeLinejoin="round" />
        <circle cx={llX(f)} cy={llY(cur)} r={7} fill={GREEN} stroke="#fff" strokeWidth={1.5} />
        <Txt x={CH.x0 - 8} y={llY(LL0)} size={22} color={DIM} anchor="end" font={mono}>
          {`−${Math.abs(LL0).toFixed(0)}`}
        </Txt>
        <Txt x={CH.x1} y={CH.y0 + 36} size={22} color={DIM} anchor="end">
          iteration →
        </Txt>
        {plateau > 0.01 && (
          <g opacity={plateau}>
            <Txt x={1090} y={llY(LLN) + 40} size={26} color={SOFT}>
              stopped improving
            </Txt>
            {sweep > 0 && sweep < 1 && (
              <circle cx={lerp(llX(6), CH.x1, sweep)} cy={llY(LLN)} r={14} fill={glow(UID, 'green')} opacity={Math.sin(Math.PI * sweep)} />
            )}
          </g>
        )}
        {T > tNever && (
          <Txt x={1090} y={420} size={24} color={SOFT} opacity={span(T, tNever, end6 + 0.2)}>
            never goes down
          </Txt>
        )}
      </g>,
    );
  }

  // new points, and the eleven numbers they came from
  const newL = win(T, tFitted, 0.6) * (1 - win(T, t9, 0.7, ease.move));
  if (newL > 0.01) {
    out.push(
      <g key="newl" opacity={newL}>
        <NewDot x={880} y={150} r={8} />
        <Txt x={900} y={150} size={32} anchor="start">
          new points
        </Txt>
        <Txt x={900} y={190} size={26} anchor="start" color={SOFT}>
          from the fitted model
        </Txt>
      </g>,
    );
  }
  const el2 = win(T, tElevenL, 0.45, ease.pop) * (1 - win(T, end9 + 0.3, 0.6, ease.move));
  if (el2 > 0.01) {
    const y0 = keyed(T, [
      [t9, 320],
      [t9 + 1, 96],
    ], ease.move);
    out.push(
      <g key="el2" opacity={Math.min(1, el2)}>
        <Txt x={940} y={y0} size={84} weight={700} anchor="middle">
          11
        </Txt>
        <Txt x={1000} y={y0 - 14} size={28} anchor="start" color={SOFT}>
          learned
        </Txt>
        <Txt x={1000} y={y0 + 20} size={28} anchor="start" color={SOFT}>
          numbers
        </Txt>
      </g>,
    );
  }

  // the whole game, in three words
  const word = (tt: number) => win(T, tt, 0.45, ease.pop) * (1 - win(T, t10 + 0.1, 0.6, ease.move));
  const w1 = word(tChoose);
  const w2 = word(tTune);
  const w3 = word(tSample);
  if (w1 > 0.01) {
    out.push(
      <g key="w1" opacity={Math.min(1, w1)}>
        {RING_COLORS.map((c, i) => (
          <circle key={i} cx={884 + i * 9} cy={232} r={11} fill="none" stroke={c} strokeWidth={2.5} />
        ))}
        <Txt x={920} y={232} size={34} anchor="start">
          choose a family
        </Txt>
      </g>,
    );
  }
  if (w2 > 0.01) {
    out.push(
      <g key="w2" opacity={Math.min(1, w2)}>
        <path d="M876 352 C886 320 892 314 906 312 L916 312" fill="none" stroke={GREEN} strokeWidth={3} />
        <Txt x={920} y={318} size={34} anchor="start">
          tune until
        </Txt>
        <Txt x={920} y={358} size={34} anchor="start">
          the data is likely
        </Txt>
      </g>,
    );
  }
  if (w3 > 0.01) {
    out.push(
      <g key="w3" opacity={Math.min(1, w3)}>
        <NewDot x={886} y={442} r={6} />
        <NewDot x={900} y={432} r={6} />
        <NewDot x={898} y={452} r={6} />
        <Txt x={920} y={442} size={34} anchor="start">
          sample it
        </Txt>
      </g>,
    );
  }

  // the family: the plane becomes one tile among five
  const tileA = (tt: number) => win(T, tt, 0.6) * (1 - win(T, tNext, 0.7, ease.move));
  const ch1 = tileA(t10 + 0.6);
  if (ch1 > 0.01) {
    out.push(<Tile key="tc1" cx={175} cy={290} w={TW} h={TH} label="chapter 1" opacity={ch1} color={TEAL} />);
    const vae = tileA(tVAE);
    const dif = tileA(tDiffusion);
    const same = tileA(tSameGame);
    const adv = tileA(tAdversarial);
    const nol = tileA(tNoLikelihood);
    const link = (x0: number, x1: number, u: number) =>
      u > 0.01 && <line x1={x0} y1={290} x2={lerp(x0, x1, u)} y2={290} stroke={TEAL} strokeWidth={4} strokeLinecap="round" />;
    out.push(
      <g key="fam">
        {link(300, 340, win(T, tVAE, 0.5) * (1 - win(T, tNext, 0.7, ease.move)))}
        {link(590, 630, win(T, tDiffusion, 0.5) * (1 - win(T, tNext, 0.7, ease.move)))}
        <Tile cx={465} cy={290} w={TW} h={TH} label="VAE" opacity={vae} color={TEAL}>
          <BellMini cx={465} cy={290} w={TW} h={TH} />
        </Tile>
        <Tile cx={755} cy={290} w={TW} h={TH} label="diffusion" opacity={dif} color={TEAL}>
          <SpiralMini cx={755} cy={290} w={TW} h={TH} />
        </Tile>
        <Txt x={465} y={160} size={34} color={TEAL} opacity={same}>
          same game
        </Txt>
        <Tile cx={1085} cy={290} w={TW} h={TH} label="adversarial" opacity={adv} dashed>
          <HumpsMini cx={1085} cy={290} w={TW} h={TH} />
        </Tile>
        {adv > 0.01 && (
          <g opacity={adv}>
            <line x1={884} y1={290} x2={906} y2={290} stroke={DIM} strokeWidth={3} strokeDasharray="6 6" />
            <line x1={936} y1={290} x2={958} y2={290} stroke={DIM} strokeWidth={3} strokeDasharray="6 6" />
            <path d="M914 278 l14 24 M928 278 l-14 24" stroke={RED} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        )}
        <Txt x={1085} y={160} size={32} color={RED} opacity={nol}>
          no likelihood
        </Txt>
      </g>,
    );
  }

  return (
    <g>
      <GlowDefs uid={UID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;
