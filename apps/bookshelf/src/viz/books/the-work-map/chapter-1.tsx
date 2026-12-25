// The Work Map, chapter 1: one agent spins the job into a single silk thread of knots; a misread log rides along it
// unseen into the repair and the failed test, and nobody can point at the knot where it began.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  ANCHOR,
  BAD,
  Defs,
  FONT,
  GREY,
  Example,
  JOBS,
  KNOT_R,
  Knot,
  LINE_Y,
  Label,
  MUTE,
  NAME,
  ON_LINE,
  PAPER,
  Room,
  SILK,
  Silk,
  Spark,
  TXT,
  at,
  bump,
  clamp,
  curve,
  lerp,
  lerpP,
  looseAt,
  mix,
  span,
} from './cast';
import type { Curve, P } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-work-map-1';

/** the three jobs that could stand side by side */
const LIFTED: P[] = [
  [480, 170],
  [480, 300],
  [480, 430],
];

/**
 * The shared pile of text: a few log lines, notes and guesses, drawn as marks rather than words. Each flies out of a
 * knot into the pile, waits in its own group while its kind is named, then all of them mix.
 */
type Kind = 'log' | 'note' | 'guess';
type Frag = { kind: Kind; from: number; home: P; mixed: P; rot: number };
const FRAGS: Frag[] = [
  { kind: 'log', from: 0, home: [138, 178], mixed: [590, 190], rot: -6 },
  { kind: 'log', from: 0, home: [150, 238], mixed: [760, 410], rot: 4 },
  { kind: 'note', from: 1, home: [575, 188], mixed: [150, 222], rot: -8 },
  { kind: 'note', from: 1, home: [672, 210], mixed: [395, 450], rot: 5 },
  { kind: 'note', from: 1, home: [768, 182], mixed: [215, 425], rot: -3 },
  { kind: 'guess', from: 2, home: [300, 448], mixed: [700, 225], rot: 0 },
  { kind: 'guess', from: 2, home: [410, 462], mixed: [425, 185], rot: 0 },
  { kind: 'guess', from: 2, home: [520, 446], mixed: [585, 455], rot: 0 },
];
const LOG_C = '#93c5e8';
const GUESS_C = '#e6cf9a';
const KIND_C: Record<Kind, string> = { log: LOG_C, note: PAPER, guess: GUESS_C };
const KIND_LBL: Record<Kind, { at: P; anchor: 'start' | 'middle' | 'end' }> = {
  log: { at: [150, 140], anchor: 'middle' },
  note: { at: [672, 150], anchor: 'middle' },
  guess: { at: [570, 470], anchor: 'start' },
};
const KIND_IDX: Record<Kind, number> = { log: 0, note: 1, guess: 2 };
/** the log line that gets misread, just above the first knot */
const MISREAD: P = [280, 205];

/** one fragment of the pile */
function Fragment({ f, x, y, op, hi }: { f: Frag; x: number; y: number; op: number; hi: number }) {
  if (op <= 0.003) return null;
  const c = KIND_C[f.kind];
  const glow = hi > 0.01 ? <circle r={40} fill={c} opacity={0.1 * hi} /> : null;
  if (f.kind === 'log') {
    // a terminal line: a dark slip with monospace-like dashes
    return (
      <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${f.rot})`}>
        {glow}
        <rect x={-38} y={-15} width={76} height={30} rx={5} fill="#0d1a22" stroke={c} strokeWidth={1.6} opacity={0.95} />
        <g fill={c}>
          <rect x={-30} y={-8} width={10} height={5} rx={1.5} />
          <rect x={-16} y={-8} width={30} height={5} rx={1.5} />
          <rect x={18} y={-8} width={12} height={5} rx={1.5} />
          <rect x={-30} y={3} width={22} height={5} rx={1.5} opacity={0.7} />
          <rect x={-4} y={3} width={18} height={5} rx={1.5} opacity={0.7} />
        </g>
      </g>
    );
  }
  if (f.kind === 'note') {
    // a paper slip with a folded corner and scribbled lines
    return (
      <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${f.rot})`}>
        {glow}
        <path d="M-26,-30 L16,-30 L26,-20 L26,30 L-26,30 Z" fill={c} opacity={0.9} />
        <path d="M16,-30 L16,-20 L26,-20" fill="none" stroke="#9c978a" strokeWidth={1.4} />
        <g fill="none" stroke="#5b574c" strokeWidth={2} strokeLinecap="round">
          <path d="M-18,-14 q5,-4 10,0 t10,0 t10,0" />
          <path d="M-18,0 q5,-4 10,0 t10,0 t14,0" />
          <path d="M-18,14 q5,-4 10,0 t8,0" />
        </g>
      </g>
    );
  }
  // a guess: a soft question mark
  return (
    <g opacity={op} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      {glow}
      <circle r={22} fill={c} opacity={0.1} />
      <text y={13} fontFamily={FONT} fontSize={38} fontWeight={600} fontStyle="italic" fill={c} textAnchor="middle">
        ?
      </text>
    </g>
  );
}

/** the knots the "which step?" ring hops between (indices into JOBS): test, code, logs, then it stays on reproduce */
const HOPS = [4, 2, 0, 1];

/** the thread runs through these points; the head of the light sets how far it has been spun */
const xs = [ANCHOR[0], ...JOBS.map((j) => ON_LINE[j][0])];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 300, y: 300, k: 1.7 });
  const lblOut = tl.channel('lblOut', 0);
  const life = tl.channel('life', 0);
  const alarm = tl.channel('alarm', 0);
  const agent = tl.channel('agent', 0);
  const agentLbl = tl.channel('agentLbl', 0);
  const head = tl.channel('head', ANCHOR[0]);
  const kn = tl.channel('kn', 0);
  const sweep = tl.channel('sweep', 0);
  const shake = tl.channel('shake', 0);
  const lift = tl.channel('lift', 0);
  const together = tl.channel('together', 0);
  const cloud = tl.channel('cloud', 0);
  const ctxLbl = tl.channel('ctxLbl', 0);
  const kinds = tl.channel('kinds', 0);
  const stir = tl.channel('stir', 0);
  const illus = tl.channel('illus', 0);
  const misread = tl.channel('misread', 0);
  const tmo = tl.channel('tmo', 0);
  const unmark = tl.channel('unmark', 0);
  const absorb = tl.channel('absorb', 0);
  const taint = tl.channel('taint', 0);
  const tintVis = tl.channel('tintVis', 1);
  const flash = tl.channel('flash', 0);
  const testBad = tl.channel('testBad', 0);
  const trail = tl.channel('trail', 0);
  const which = tl.channel('which', 0);
  const hop = tl.channel('hop', 0);
  const grey = tl.channel('grey', 0);
  const redLine = tl.channel('redLine', 0);
  const guessLbl = tl.channel('guessLbl', 0);
  const redDim = tl.channel('redDim', 1);
  const ask = tl.channel('ask', 0);
  const askOut = tl.channel('askOut', 0);
  const mapTxt = tl.channel('mapTxt', 0);
  const loose = tl.channel('loose', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — 3 a.m.; a point of light, the agent, starts to spin a thread
  tl.tween(alarm, 1, { at: voice.on(0, 'crashes'), dur: 0.6, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(0, 'agent'), dur: 0.5, ease: ease.enter });
  tl.tween(agentLbl, 1, { at: voice.on(0, 'agent'), dur: 0.5, ease: ease.enter });
  tl.tween(head, 205, { at: voice.on(0, 'gets'), dur: 1.4, ease: ease.move });

  // 1 — a knot on each job, one after another
  tl.tween(alarm, 0, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  tl.tween(agentLbl, 0, { at: voice.on(1, 'logs'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 520, y: 310, k: 1.15 }, { at: voice.on(1, 'reads'), dur: 4.2, ease: ease.move });
  const step = (word: string, line: number, x: number, n: number) => {
    const w = voice.on(line, word);
    tl.tween(head, x, { at: w - 0.1, dur: 0.45, ease: ease.move });
    tl.tween(kn, n, { at: w, dur: 0.55, ease: ease.pop });
  };
  step('logs', 1, ON_LINE.logs[0], 1);
  step('reproduce', 1, ON_LINE.repro[0], 2);
  step('code', 1, ON_LINE.code[0], 3);
  tl.tween(sweep, 1, { at: voice.on(1, 'One step'), dur: 1.9, ease: ease.linear });

  // 2 — the three jobs could stand side by side; one agent squeezes them back into a line
  tl.tween(shake, 1, { at: voice.on(2, "don't"), dur: 0.7, ease: ease.linear });
  tl.tween(lift, 1, { at: voice.on(2, 'need'), dur: 1.0, ease: ease.move });
  tl.tween(together, 1, { at: voice.on(2, 'side by side'), dur: 0.5, ease: ease.enter });
  tl.tween(together, 0, { at: voice.on(2, 'squeeze'), dur: 0.4, ease: ease.enter });
  tl.tween(lift, 0, { at: voice.on(2, 'squeeze'), dur: 0.45, ease: ease.enter });

  // 3 — one shared pile of text gathers round the thread: its context
  tl.tween(cloud, 1, { at: voice.on(3, 'goes'), dur: 1.6, ease: ease.move });
  tl.tween(ctxLbl, 1, { at: voice.on(3, 'context'), dur: 0.5, ease: ease.enter });
  tl.tween(illus, 1, { at: voice.on(3, 'context') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(kinds, 1, { at: voice.on(3, 'Logs'), dur: 0.35, ease: ease.enter });
  tl.tween(kinds, 2, { at: voice.on(3, 'notes'), dur: 0.35, ease: ease.enter });
  tl.tween(kinds, 3, { at: voice.on(3, 'guesses'), dur: 0.35, ease: ease.enter });
  tl.tween(kinds, 4, { at: voice.on(3, 'all'), dur: 0.4, ease: ease.enter });
  tl.tween(stir, 1, { at: voice.on(3, 'all'), dur: 1.4, ease: ease.move });

  // 4 — a log is misread as a timeout; the question mark falls away
  tl.tween(misread, 1, { at: voice.on(4, 'misreads'), dur: 0.6, ease: ease.enter });
  tl.tween(tmo, 1, { at: voice.on(4, 'timeout'), dur: 0.5, ease: ease.enter });
  tl.tween(unmark, 1, { at: voice.on(4, 'marks'), dur: 0.9, ease: ease.move });

  // 5 — the guess sinks into the first knot and rides along into repair and test, then hides
  tl.tween(cloud, 0, { at: voice.at(5), dur: 0.9, ease: ease.enter });
  tl.tween(ctxLbl, 0, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(illus, 0, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(absorb, 1, { at: voice.at(5), dur: 0.7, ease: ease.move });
  tl.tween(taint, 1, { at: voice.at(5) + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(guessLbl, 1, { at: voice.on(5, 'guess'), dur: 0.4, ease: ease.enter });
  tl.tween(guessLbl, 0, { at: voice.on(5, 'and'), dur: 0.5, ease: ease.enter });
  tl.tween(taint, 3, { at: voice.on(5, 'ride'), dur: 0.8, ease: ease.move });
  tl.tween(cam, { x: 585, y: 310, k: 1.08 }, { at: voice.on(5, 'ride'), dur: 1.6, ease: ease.move });
  step('repair', 5, ON_LINE.repair[0], 4);
  tl.tween(taint, 4, { at: voice.on(5, 'repair') + 0.3, dur: 0.6, ease: ease.move });
  step('test', 5, ON_LINE.test[0], 5);
  tl.tween(taint, 5, { at: voice.on(5, 'test') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(tintVis, 0.18, { at: voice.on(5, 'hidden'), dur: 1.1, ease: ease.move });
  tl.tween(flash, 1, { at: voice.on(5, 'fails'), dur: 0.7, ease: ease.linear });

  // 6 — the test fails; a long trail; which step? a pointer hunts without settling
  tl.tween(testBad, 1, { at: voice.on(6, 'test') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(trail, 1, { at: voice.on(6, 'long'), dur: 1.4, ease: ease.linear });
  // the ring appears on the failed test and hops knot to knot, landing on reproduce well before the line ends
  tl.tween(which, 1, { at: voice.on(6, 'which') - 0.05, dur: 0.25, ease: ease.enter });
  for (let k = 0; k < HOPS.length - 1; k++) {
    tl.tween(hop, k + 1, { at: voice.on(6, 'which') + 0.2 + k * 0.3, dur: 0.24, ease: ease.move });
  }

  // 7 — the order of the work is only implied; the wrong tint still runs through
  tl.tween(which, 0, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(grey, 1, { at: voice.on(7, 'only implied'), dur: 1.1, ease: ease.move });
  tl.tween(redLine, 1, { at: voice.on(7, 'pass'), dur: 1.3, ease: ease.draw });

  // 8 — the thread rises; the question
  tl.tween(cam, { x: 585, y: 345, k: 1.08 }, { at: voice.at(8), dur: 3.5, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(8, 'question'), dur: 1.5, ease: ease.linear });

  // 9 — a way forward: the knots relight, the line loosens toward a map
  tl.tween(grey, 0, { at: voice.on(9, 'proposes'), dur: 1.4, ease: ease.move });
  tl.tween(redDim, 0.4, { at: voice.on(9, 'proposes'), dur: 1.4, ease: ease.move });
  tl.tween(askOut, 1, { at: voice.on(9, 'way forward'), dur: 0.6, ease: ease.enter });
  tl.tween(sweep, 2, { at: voice.on(9, 'way forward'), dur: 1.6, ease: ease.linear });
  // the thread loosens on "a way forward", so it is already loose when "Draw it as a map" lands
  tl.tween(loose, 1, { at: voice.on(9, 'way forward'), dur: 1.0, ease: ease.move });
  tl.tween(lblOut, 1, { at: voice.on(9, 'way forward'), dur: 0.6, ease: ease.enter });
  tl.tween(mapTxt, 1, { at: voice.on(9, 'Draw') - 0.1, dur: 0.4, ease: ease.enter });

  return {
    tl, cam, life, alarm, agent, agentLbl, head, kn, sweep, shake, lift, together, cloud, ctxLbl, kinds, stir, illus,
    misread, tmo, unmark, lblOut, absorb, taint, tintVis, flash, testBad, trail, which, hop, grey, redLine, redDim, ask, askOut, mapTxt, loose,
    guessLbl,
  };
}
const scene = buildScene();

const QUESTION = 'Which step broke it?';

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const head = s.get(scene.head);
  const kn = s.get(scene.kn);
  const lift = s.get(scene.lift);
  const shake = s.get(scene.shake);
  const loose = s.get(scene.loose);
  const taint = s.get(scene.taint);
  const tintVis = s.get(scene.tintVis);
  const grey = s.get(scene.grey);
  const testBad = s.get(scene.testBad);
  const flash = bump(s.get(scene.flash));
  const sweepV = s.get(scene.sweep);
  const redLine = s.get(scene.redLine);
  const cloud = s.get(scene.cloud);
  const absorb = s.get(scene.absorb);

  // ── where each knot is ──
  const jitter = bump(shake) * 3.2;
  const knotPos = JOBS.map((j, i): P => {
    const base = looseAt(j, loose);
    if (i < 3) {
      const up = lerpP(base, LIFTED[i], lift);
      return [up[0] + jitter * Math.sin(life * 47 + i * 2), up[1] + jitter * Math.cos(life * 53 + i)];
    }
    return base;
  });
  const knotOn = JOBS.map((_, i) => clamp(kn - i));

  // ── the thread: anchor → each knot, spun as far as the head has gone ──
  const pts: P[] = [ANCHOR, ...JOBS.map((j) => looseAt(j, loose))];
  const sag = 16 * loose;
  const segs: { cv: Curve; to: number }[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const to = clamp((head - xs[k]) / (xs[k + 1] - xs[k]));
    if (to <= 0) break;
    segs.push({ cv: curve(pts[k], pts[k + 1], sag), to });
  }
  /** a point on the spun thread at stage x (chapter-1 line coordinates) */
  const onThread = (x: number): P => {
    for (let k = 0; k < xs.length - 1; k++) {
      if (x <= xs[k + 1] || k === xs.length - 2) {
        const cv = curve(pts[k], pts[k + 1], sag);
        return at(cv, clamp((x - xs[k]) / (xs[k + 1] - xs[k])));
      }
    }
    return ANCHOR;
  };
  const threadOp = lerp(1, 0.15, lift) * lerp(1, 0.75, loose);
  const threadW = lerp(2.2, 1.3, loose);
  const threadColor = mix(SILK, GREY, grey * 0.8);

  // flowing light along the thread, left to right
  const flow: P[] = [];
  const L = head - ANCHOR[0];
  if (L > 40) {
    for (let k = 0; k < 6; k++) {
      const x = ANCHOR[0] + ((life * 95 + k * 210) % 1260);
      if (x < head - 8) flow.push(onThread(x));
    }
  }

  // knot colours
  const knotColor = (i: number) => {
    const c = i === 4 ? mix(SILK, BAD, testBad) : SILK;
    return mix(c, GREY, grey * (i === 4 ? 0.45 : 0.85));
  };
  const ember = (i: number) => clamp(taint - i) * tintVis * (i === 4 ? 1 - testBad : 1);

  // the sweep of light (line 1: anchor → code; line 9: the whole thread)
  const sweepX =
    sweepV > 0 && sweepV < 1
      ? lerp(ANCHOR[0], ON_LINE.code[0], sweepV)
      : sweepV > 1 && sweepV < 2
        ? lerp(ANCHOR[0], ON_LINE.test[0], sweepV - 1)
        : null;
  const trail = s.get(scene.trail);
  const trailX = trail > 0 && trail < 1 ? lerp(ON_LINE.test[0], ANCHOR[0], trail) : null;

  // the agent's light sits at the head
  const agent = s.get(scene.agent) * (1 - grey) * (1 - lift);
  const agentP = onThread(head);

  // the hunting ring: it is only ever centred on a knot. A hop shrinks it away on one knot and grows it on the next,
  // so it is never seen between two; the words above glide along with it.
  const which = s.get(scene.which);
  const hopV = s.get(scene.hop);
  const hk = Math.min(HOPS.length - 2, Math.floor(hopV));
  const hu = clamp(hopV - hk);
  const hopA = knotPos[HOPS[hk]];
  const hopB = knotPos[HOPS[hk + 1]];
  const hopFlat = lerpP(hopA, hopB, hu);
  const ptrP: P = hu < 0.5 ? hopA : hopB;
  const ptrK = Math.abs(1 - 2 * hu);

  // the context cloud
  const kinds = s.get(scene.kinds);
  const stir = s.get(scene.stir);
  const misread = s.get(scene.misread);
  const tmo = s.get(scene.tmo);
  const unmark = s.get(scene.unmark);

  // the question, typed
  const ask = s.get(scene.ask);
  const askOut = s.get(scene.askOut);
  const typed = QUESTION.slice(0, Math.round(ask * QUESTION.length));
  const mapTxt = s.get(scene.mapTxt);

  const alarm = s.get(scene.alarm);

  const lblOut = s.get(scene.lblOut);

  return (
    <g>
    <Camera {...s.get(scene.cam)}>
      <Defs id={ID} />
      <Room id={ID} y={LINE_Y} />

      {/* the shared pile of text */}
      {cloud > 0.003 && (
        <g opacity={cloud}>
          <ellipse cx={480} cy={LINE_Y + 20} rx={440} ry={200} fill={PAPER} opacity={0.03} />
          <ellipse cx={480} cy={LINE_Y + 20} rx={330} ry={150} fill={PAPER} opacity={0.03} />
          {FRAGS.map((f, i) => {
            // each fragment flies out of a knot, waits in its group, then the groups mix
            const u = clamp(cloud * 1.25 - (i % 3) * 0.1);
            const src = ON_LINE[JOBS[f.from]];
            const swirl = Math.sin(Math.PI * stir) * 60;
            const grouped = lerpP(src, f.home, u);
            const p = lerpP(grouped, f.mixed, stir);
            const dx = 6 * Math.sin(life * 0.6 + i * 1.7) + swirl * Math.cos(i * 1.3);
            const dy = 4 * Math.cos(life * 0.5 + i * 2.3) + swirl * 0.5 * Math.sin(i * 1.9);
            const k = KIND_IDX[f.kind];
            const hi = clamp(kinds - k) * clamp(1 - (kinds - k - 1) * 1.5) * (1 - stir);
            return <Fragment key={i} f={f} x={p[0] + dx} y={p[1] + dy} op={clamp(u * 1.5) * (0.7 + 0.3 * hi + 0.3 * stir)} hi={hi} />;
          })}
          {(['log', 'note', 'guess'] as Kind[]).map((k) => {
            const L = KIND_LBL[k];
            const op = clamp((kinds - KIND_IDX[k]) * 2.5) * (1 - stir);
            return <Label key={k} x={L.at[0]} y={L.at[1]} text={k} size={28} color={KIND_C[k]} anchor={L.anchor} op={op} weight={600} />;
          })}
          <Label x={470} y={112} text="context" size={42} weight={400} op={s.get(scene.ctxLbl)} spacing={1} />
        </g>
      )}
      <Example x={470} y={144} anchor="middle" op={s.get(scene.illus)} />

      {/* the misread log, which becomes "timeout?" and loses its question mark, then sinks into the first knot */}
      {(cloud > 0.003 || absorb < 1) && misread + cloud > 0.003 && (
        <g
          opacity={(1 - absorb) * Math.max(cloud, misread)}
          transform={`translate(${lerp(MISREAD[0], ON_LINE.logs[0], absorb)},${lerp(MISREAD[1], LINE_Y + 8, absorb)}) scale(${1 - 0.8 * absorb})`}
        >
          {/* a bare log line, drawn like the other log slips; it turns red when it is misread */}
          {(() => {
            const c = mix(LOG_C, BAD, misread);
            return (
              <g transform="translate(0,6) rotate(-3)">
                {misread > 0.01 && <circle r={44} fill={BAD} opacity={0.12 * misread} />}
                <rect x={-38} y={-15} width={76} height={30} rx={5} fill={mix('#0d1a22', '#2a0f0d', misread)} stroke={c} strokeWidth={1.6 + misread} />
                <g fill={c}>
                  <rect x={-30} y={-8} width={10} height={5} rx={1.5} />
                  <rect x={-16} y={-8} width={30} height={5} rx={1.5} />
                  <rect x={18} y={-8} width={12} height={5} rx={1.5} />
                  <rect x={-30} y={3} width={22} height={5} rx={1.5} opacity={0.7} />
                  <rect x={-4} y={3} width={18} height={5} rx={1.5} opacity={0.7} />
                </g>
              </g>
            );
          })()}
          {tmo > 0.003 && (
            <text x={0} y={-30} fontFamily={FONT} fontSize={32} fontWeight={600} textAnchor="middle" opacity={tmo} stroke="#05090a" strokeWidth={4} strokeOpacity={0.6} style={{ paintOrder: 'stroke' }}>
              <tspan fill={mix(mix(PAPER, BAD, 0.85), '#cfd8d5', unmark)} fillOpacity={1 - 0.4 * unmark}>timeout</tspan>
              <tspan fill={BAD} dy={unmark * 40} opacity={1 - unmark}>
                ?
              </tspan>
            </text>
          )}
        </g>
      )}

      {/* the thread */}
      {segs.map((sg, k) => (
        <Silk key={k} cv={sg.cv} to={sg.to} color={threadColor} op={threadOp} w={threadW} life={life} />
      ))}
      {/* faint strands to the lifted knots */}
      {lift > 0.01 &&
        LIFTED.map((_, i) => {
          if (knotOn[i] <= 0) return null;
          const cv = curve(ANCHOR, knotPos[i], 0);
          return <Silk key={`l${i}`} cv={cv} color={SILK} op={0.7 * lift} w={1.5} life={life} dew={false} />;
        })}
      {flow.map((p, k) => (
        <Spark key={`f${k}`} x={p[0]} y={p[1]} r={2.6} op={0.55 * threadOp * (1 - grey * 0.8) * (1 - lift)} />
      ))}

      {/* the wrong idea, passing along */}
      {redLine > 0.003 && (
        <g opacity={0.9}>
          {JOBS.slice(0, 4).map((j, i) => {
            const cv = curve(looseAt(j, loose), looseAt(JOBS[i + 1], loose), sag);
            const from = clamp(redLine * 4 - i);
            if (from <= 0) return null;
            return (
              <path
                key={j}
                d={`M${cv.a[0]},${cv.a[1]}Q${cv.c[0]},${cv.c[1]} ${cv.b[0]},${cv.b[1]}`}
                fill="none"
                stroke={BAD}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray="16 14"
                strokeDashoffset={-life * 34}
                opacity={from * s.get(scene.redDim) * 0.95}
              />
            );
          })}
        </g>
      )}

      {/* the anchor where the agent began */}
      {s.get(scene.agent) > 0.003 && <Knot id={ID} tag="anchor" x={pts[0][0]} y={pts[0][1]} r={8} glow={0.6} op={s.get(scene.agent)} color={mix(SILK, GREY, grey * 0.8)} />}

      {/* the knots */}
      {JOBS.map((j, i) => {
        const on = knotOn[i];
        if (on <= 0.003) return null;
        const [x, y] = knotPos[i];
        const c = knotColor(i);
        const passing =
          (sweepX !== null ? clamp(1 - Math.abs(sweepX - ON_LINE[j][0]) / 70) : 0) +
          (trailX !== null ? clamp(1 - Math.abs(trailX - ON_LINE[j][0]) / 70) : 0);
        const fl = i === 4 ? flash : 0;
        return (
          <g key={j}>
            <Knot id={ID} tag={j} x={x} y={y} r={KNOT_R * Math.min(1.12, on)} color={c} glow={lerp(1, 0.35, grey) + passing + 1.5 * fl} ember={ember(i)} />
            <Label x={x} y={y + 80} text={NAME[j]} size={30} color={mix(TXT, MUTE, grey * 0.6)} op={clamp(on * 1.4) * (i < 3 ? 1 - lift : 1) * (1 - lblOut)} />
            {i < 3 && lift > 0.003 && <Label x={x + 54} y={y + 10} text={NAME[j]} size={30} anchor="start" op={lift} />}
          </g>
        );
      })}

      {/* the red core gets its name the first time it rides along, then travels unnamed */}
      {(() => {
        const g = s.get(scene.guessLbl);
        if (g <= 0.003) return null;
        const t = clamp(taint - 1, 0, 4);
        const k = Math.min(3, Math.floor(t));
        const x = lerp(ON_LINE[JOBS[k]][0], ON_LINE[JOBS[k + 1]][0], t - k);
        return <Label x={x} y={LINE_Y - 58} text="the guess" size={28} weight={600} color={BAD} op={g} />;
      })()}

      {/* "could run together" */}
      <Label x={720} y={312} text="could run together" size={34} weight={400} anchor="start" color={SILK} op={s.get(scene.together)} />

      {/* the agent's light */}
      <Spark x={agentP[0]} y={agentP[1]} r={7} color={AGENT} op={agent} />
      <Label x={agentP[0]} y={agentP[1] - 30} text="agent" size={22} color={AGENT} op={s.get(scene.agentLbl)} />
      {sweepX !== null && (() => {
        const p = onThread(sweepX);
        return <Spark x={p[0]} y={p[1]} r={6} op={0.95} />;
      })()}
      {trailX !== null && (() => {
        const p = onThread(trailX);
        return <Spark x={p[0]} y={p[1]} r={5} color={PAPER} op={0.8} />;
      })()}

      {/* which step? */}
      {which > 0.003 && (
        <g opacity={which}>
          <g transform={`translate(${ptrP[0].toFixed(1)},${ptrP[1].toFixed(1)}) scale(${ptrK.toFixed(3)})`} opacity={ptrK}>
            <circle r={KNOT_R + 16} fill="none" stroke={TXT} strokeWidth={2} strokeDasharray="5 7" transform={`rotate(${(life * 60) % 360})`} />
            <path d="M-11,-76 L0,-62 L11,-76" fill="none" stroke={TXT} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <Label x={hopFlat[0]} y={hopFlat[1] - 96} text="which step?" size={44} weight={400} />
        </g>
      )}

      {/* the question, then the way forward */}
      <Label x={575} y={470} text={typed} size={48} weight={400} op={(1 - askOut) * (ask > 0 ? 1 : 0)} />
      <Label x={575} y={470} text="Draw it as a map" size={48} weight={400} color={SILK} op={mapTxt} />
    </Camera>

      {/* 3 a.m., with a pager light blinking (on the screen, not in the scene) */}
      {alarm > 0.003 && (
        <g opacity={alarm}>
          <circle cx={560} cy={150} r={10} fill={BAD} opacity={0.45 + 0.55 * Math.max(0, Math.sin(life * 5))} />
          <circle cx={560} cy={150} r={22} fill={BAD} opacity={0.12} />
          {[0, 1, 2].map((k) => {
            const u = (life * 0.55 + k / 3) % 1;
            return <circle key={k} cx={560} cy={150} r={12 + 260 * u} fill="none" stroke={BAD} strokeWidth={2} opacity={0.45 * (1 - u)} />;
          })}
          <Label x={588} y={166} text="3 a.m." size={50} weight={300} color={TXT} anchor="start" />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
