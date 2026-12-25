// The Sealed Exam, chapter 1: a power line straightens into a score chart with a real score axis; the agent's practice
// line climbs nine versions while the unseen line slips, and the gap grows from 0.008 to 0.068.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  AXIS_TICKS,
  AXIS_X,
  Agent,
  BIG,
  BLUE,
  Brace,
  Card,
  DIM,
  Dot,
  Grid,
  INK,
  Label,
  ROSE,
  ScoreLine,
  chartX,
  chartY,
  clamp,
  cut,
  fracAtX,
  geminiTraces,
  lerp,
  pathD,
  stag,
  typed,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'sealed-exam-1';

// ── the town: poles, a sagging wire, houses with record tags and meters ──
const POLES = [100, 325, 550, 775, 1000];
const POLE_TOP = 250;
const BASE = 432;
const SAG = 36;
const wireY = (x: number) => {
  for (let i = 0; i < POLES.length - 1; i++) {
    if (x <= POLES[i + 1] + 0.01) {
      const f = (x - POLES[i]) / (POLES[i + 1] - POLES[i]);
      return POLE_TOP + SAG * 4 * f * (1 - f);
    }
  }
  return POLE_TOP;
};
const HOUSES = [160, 271, 383, 494, 606, 717, 829, 940];
const WRONG = new Set([1, 4, 6]);
const N_WIRE = 140;
const WIRE: Pt[] = Array.from({ length: N_WIRE + 1 }, (_, i) => {
  const x = lerp(POLES[0], POLES[POLES.length - 1], i / N_WIRE);
  return [x, wireY(x)];
});
const AXIS: Pt[] = Array.from({ length: N_WIRE + 1 }, (_, i) => [lerp(BIG.x0, BIG.x1, i / N_WIRE), BIG.yb]);

// ── the chart ──
const G = geminiTraces(BIG);
const X22 = chartX(BIG, 2.2);
const yOf = (v: number) => chartY(BIG, v);
const vOf = (y: number) => BIG.sMin + ((BIG.yb - y) / (BIG.yb - BIG.yt)) * (BIG.sMax - BIG.sMin);
/** where along the stair each of the nine steps happens */
const STEP_AT = G.stepDots.map((p) => fracAtX(G.amberLate, p[0] - 0.5));
/** the stair up to (just after) its ninth riser, before the last flat run to the end */
const NINTH = STEP_AT[8] + 0.012;
const GAP: Pt[] = [...G.amberLate.pts, ...G.blueLate.pts.slice().reverse()];

// ── the score ruler: a 0-to-1 ruler beside the town that zooms into the chart's right-hand axis ──
const RULER = { x: 1130, y0: 440, y1: 170 };
const rulerY = (v: number, z: number) => lerp(RULER.y0 - v * (RULER.y0 - RULER.y1), yOf(v), z);

// ── the panel of tuning dials: one or two more at each version, not counted ──
const ADD = [1, 2, 1, 2, 1, 1, 2, 1, 2];
const DIAL_STEP: number[] = ADD.flatMap((n, i) => Array.from({ length: n }, () => i));
const PANEL = { x0: 604, x1: 958, y: 82 };
const dialX = (i: number) => PANEL.x0 + 22 + i * ((PANEL.x1 - PANEL.x0 - 44) / (DIAL_STEP.length - 1));

/** the agent's home while it is introduced */
const HOME = { x: 600, y: 362, s: 2.3 };
const LOOP = { x: 626, y: 272, r: 134 };
const POSE_END = { x: 936, y: 214 };
const CARDS = { x: 930, y: 300 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = ch('life');
  const tap = ch('tap');
  // town
  const town = ch('town');
  const wrong = ch('wrong');
  const meters = ch('meters');
  const volt = ch('volt');
  const ruler = ch('ruler');
  const b0 = ch('b0');
  const b1 = ch('b1');
  const fold = ch('fold');
  const zoom = ch('zoom');
  // agent
  const agent = ch('agent');
  const erc = ch('erc');
  const ercOut = ch('ercOut', 1);
  const spin = ch('spin');
  const hours = ch('hours');
  const hoursOut = ch('hoursOut', 1);
  const cards = ch('cards');
  const cardTicks = ch('cardTicks');
  const cardsGo = ch('cardsGo');
  const shrink = ch('shrink');
  // lines
  const aEarly = ch('aEarly');
  const pracLbl = ch('pracLbl');
  const mark22 = ch('mark22');
  const gemLbl = ch('gemLbl');
  const bEarly = ch('bEarly');
  const fair = ch('fair');
  const n865 = ch('n865');
  const n857 = ch('n857');
  const fill = ch('fill');
  const tiny = ch('tiny');
  const more = ch('more');
  const vers = ch('vers');
  const panel = ch('panel');
  const onlyLbl = ch('onlyLbl');
  const blueDim = ch('blueDim');
  const example = ch('example');
  const aLate = ch('aLate');
  const n916 = ch('n916');
  const bLate = ch('bLate');
  const n848 = ch('n848');
  const gap = ch('gap');
  const big = ch('big');
  const old = ch('old');
  const arrow = ch('arrow');
  const pose = ch('pose');
  const sight = ch('sight');
  const slip = ch('slip');
  const clear = ch('clear');
  const ask = ch('ask');

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — a power line and its records; some are wrong
  tl.tween(town, 1, { at: 0, dur: 2.6, ease: ease.linear });
  tl.tween(wrong, 1, { at: voice.on(0, 'wrong') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 — meters, voltage readings up into the wire, a score ruler from 0 to 1
  tl.tween(meters, 1, { at: voice.on(1, 'smart-meter'), dur: 0.9, ease: ease.enter });
  tl.tween(volt, 1, { at: voice.on(1, 'voltage'), dur: 1.0, ease: ease.draw });
  tl.tween(ruler, 1, { at: voice.on(1, 'score'), dur: 0.7, ease: ease.draw });
  tl.tween(b0, 1, { at: voice.on(1, '0'), dur: 0.35, ease: ease.enter });
  tl.tween(b1, 1, { at: voice.on(1, '1'), dur: 0.35, ease: ease.enter });

  // 2 — the line straightens into a chart's floor, the ruler zooms into its score axis; the agent loops
  tl.tween(fold, 1, { at: voice.at(2), dur: 1.3, ease: ease.move });
  tl.tween(zoom, 1, { at: voice.at(2) + 0.2, dur: 1.6, ease: ease.move });
  tl.tween(agent, 1, { at: voice.on(2, 'agent'), dur: 0.6, ease: ease.pop });
  tl.tween(erc, 1, { at: voice.on(2, 'edit'), dur: 0.4, ease: ease.enter });
  tl.tween(erc, 2, { at: voice.on(2, 'run'), dur: 0.4, ease: ease.enter });
  tl.tween(erc, 3, { at: voice.on(2, 'check'), dur: 0.4, ease: ease.enter });
  tl.tween(hours, 1, { at: voice.on(2, 'hours'), dur: 0.5, ease: ease.enter });
  {
    const a = voice.on(2, 'agent');
    const b = voice.on(2, 'over');
    const c = voice.at(3) + 0.6;
    tl.tween(spin, 1.7 * (b - a), { at: a, dur: b - a, ease: ease.linear });
    tl.tween(spin, 1.7 * (b - a) + 4.5 * (c - b), { at: b, dur: c - b, ease: ease.linear });
  }

  // 3 — practice cases fan out; the agent scores itself; the practice line begins
  tl.tween(ercOut, 0, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(cards, 1, { at: voice.on(3, 'practice') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cardTicks, 1, { at: voice.on(3, 'score'), dur: 1.0, ease: ease.linear });
  const ps = voice.on(3, 'practice#2');
  tl.tween(cardsGo, 1, { at: ps - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(shrink, 1, { at: ps - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pracLbl, 1, { at: ps, dur: 0.5, ease: ease.enter });
  tl.tween(aEarly, 1, { at: ps + 0.5, dur: 2.6, ease: ease.move });

  // 4 — 2.2 hours, Gemini 4 Argon; the unseen line runs with it; so far, so good (a plain grey marker)
  tl.tween(mark22, 1, { at: voice.on(4, '2.2'), dur: 0.7, ease: ease.draw });
  tl.tween(gemLbl, 1, { at: voice.on(4, 'Gemini'), dur: 0.5, ease: ease.enter });
  tl.tween(bEarly, 1, { at: voice.on(4, 'cases#2') - 0.1, dur: 1.1, ease: ease.draw });
  tl.tween(fair, 1, { at: voice.on(4, 'so far'), dur: 0.5, ease: ease.enter });

  // 5 — 0.865 and 0.857; the score axis fills to the practice score
  tl.tween(gemLbl, 0, { at: voice.at(5) - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(n865, 1, { at: voice.on(5, '0.865'), dur: 0.5, ease: ease.pop });
  tl.tween(fill, 1, { at: voice.on(5, '0.865'), dur: 0.9, ease: ease.move });
  tl.tween(fair, 0, { at: voice.on(5, 'unseen') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(n857, 1, { at: voice.on(5, '0.857'), dur: 0.5, ease: ease.pop });

  // 6 — the two numbers fold into a tiny bracket; 5.2 more hours; nine versions, tuned on practice cases alone
  const six = voice.at(6);
  tl.tween(n865, 0, { at: six, dur: 0.6, ease: ease.enter });
  tl.tween(n857, 0, { at: six, dur: 0.6, ease: ease.enter });
  tl.tween(tiny, 1, { at: six + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(hoursOut, 0, { at: voice.on(6, '5.2') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(more, 1, { at: voice.on(6, '5.2') - 0.1, dur: 1.1, ease: ease.draw });
  const nine = voice.on(6, 'nine');
  const stepsEnd = voice.on(6, 'hurt');
  tl.tween(vers, 1, { at: nine - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(panel, 1, { at: nine - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(aLate, NINTH, { at: nine, dur: stepsEnd - nine, ease: ease.linear });
  tl.tween(onlyLbl, 1, { at: voice.on(6, 'practice'), dur: 0.5, ease: ease.enter });
  tl.tween(blueDim, 1, { at: voice.on(6, 'practice') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(example, 1, { at: voice.on(6, 'suits'), dur: 0.5, ease: ease.enter });

  // 7 — it climbs to 0.916; the unseen line wakes, sags and ends at 0.848; the gap is bracketed
  tl.tween(aLate, 1, { at: voice.on(7, 'climbs'), dur: 0.6, ease: ease.move });
  tl.tween(n916, 1, { at: voice.on(7, '0.916'), dur: 0.5, ease: ease.enter });
  tl.tween(panel, 0, { at: voice.on(7, '0.916') + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(onlyLbl, 0, { at: voice.on(7, '0.916') + 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(pose, 1, { at: voice.on(7, '0.916') + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(blueDim, 0, { at: voice.on(7, 'unseen') - 0.15, dur: 0.5, ease: ease.enter });
  tl.tween(bLate, 1, { at: voice.on(7, 'unseen') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(n848, 1, { at: voice.on(7, '0.848'), dur: 0.5, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(7, '0.848'), dur: 0.8, ease: ease.enter });
  tl.tween(vers, 0, { at: voice.on(7, '0.848') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(big, 1, { at: voice.on(7, '0.848') + 0.7, dur: 0.8, ease: ease.move });

  // 8 — lower than it was: 0.857 then, 0.848 now
  tl.tween(old, 1, { at: voice.on(8, 'unseen'), dur: 0.8, ease: ease.draw });
  tl.tween(arrow, 1, { at: voice.on(8, 'lower') - 0.1, dur: 0.5, ease: ease.pop });

  // 9 — improved where it could see, slipped where it couldn't
  tl.tween(sight, 1, { at: voice.on(9, 'could'), dur: 0.6, ease: ease.enter });
  tl.tween(slip, 1, { at: voice.on(9, 'slipped'), dur: 0.6, ease: ease.enter });

  // 10 — the gap, both brackets and the question
  tl.tween(clear, 1, { at: voice.at(10), dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 640, y: 398, k: 0.93 }, { at: voice.at(10), dur: 1.8, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(10, 'how'), dur: 1.0, ease: ease.linear });

  // tapping: steady, faster while it tunes, then still once it has stopped
  const r1 = 1.4 * Math.PI * 2;
  const r2 = 3.4 * Math.PI * 2;
  let ph = 0;
  const seg = (to: number, rate: number, from: number) => {
    ph += rate * (to - from);
    tl.tween(tap, ph, { at: from, dur: to - from, ease: ease.linear });
  };
  const t0 = voice.on(2, 'agent') + 0.6;
  const t1 = voice.at(6);
  const t2 = voice.on(7, '0.916') + 0.6;
  seg(t1, r1, t0);
  seg(t2, r2, t1);
  ph = Math.ceil(ph / (Math.PI * 2)) * Math.PI * 2;
  tl.tween(tap, ph, { at: t2, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, tap, spin, town, wrong, meters, volt, ruler, b0, b1, fold, zoom, agent, erc, ercOut, hours, hoursOut,
    cards, cardTicks, cardsGo, shrink, aEarly, pracLbl, mark22, gemLbl, bEarly, fair, n865, n857, fill, tiny, more, vers,
    panel, onlyLbl, blueDim, example, aLate, n916, bLate, n848, gap, big, old, arrow, pose, sight, slip, clear, ask, D,
  };
}
const scene = buildScene();

function House({ x, y, s, wrongness, flick, metersU, voltU, pulse }: { x: number; y: number; s: number; wrongness: number; flick: number; metersU: number; voltU: number; pulse: number }) {
  if (s <= 0.01) return null;
  const wy = wireY(x);
  const tagY = wy + 40;
  const mx = x + 46;
  const mwy = wireY(mx);
  const shake = wrongness > 0 ? Math.sin(flick * 3) * 5 * wrongness * (0.4 + 0.6 * Math.abs(Math.sin(flick))) : 0;
  const red = wrongness * (0.7 + 0.3 * Math.sin(flick * 2.3));
  const mark = red > 0.3 ? ROSE : INK;
  return (
    <g transform={`translate(${x},${y}) scale(${s}) translate(${-x},${-y})`}>
      <line x1={x} x2={x} y1={wy} y2={tagY - 18} stroke={DIM} strokeWidth={1.5} opacity={0.6} />
      <g transform={`rotate(${shake},${x},${wy})`}>
        <rect x={x - 28} y={tagY - 18} width={56} height={38} rx={6} fill="#141b2c" stroke={DIM} strokeWidth={2} />
        <rect x={x - 28} y={tagY - 18} width={56} height={38} rx={6} fill={ROSE} fillOpacity={0.22 * red} stroke={ROSE} strokeWidth={3} strokeOpacity={red} />
        <line x1={x - 17} x2={x + 17} y1={tagY - 5} y2={tagY - 5} stroke={mark} strokeWidth={3.5} strokeLinecap="round" opacity={0.75} />
        <line x1={x - 17} x2={x + 6} y1={tagY + 7} y2={tagY + 7} stroke={mark} strokeWidth={3.5} strokeLinecap="round" opacity={0.75} />
      </g>
      <g transform={`translate(${x},${BASE}) scale(1.3)`}>
        <circle cx={-6} cy={-16} r={22} fill="#fff1cf" opacity={0.05} />
        <path d="M-28,-30 L0,-55 L28,-30 Z" fill="#2a3550" stroke="#5a6c94" strokeWidth={1.4} strokeLinejoin="round" />
        <rect x={-22} y={-30} width={44} height={30} fill="#1a2235" stroke="#41517a" strokeWidth={1.4} />
        <rect x={-14} y={-23} width={11} height={11} fill="#fff1cf" opacity={0.9} />
        <rect x={3} y={-23} width={11} height={11} fill="#fff1cf" opacity={0.55} />
      </g>
      {metersU > 0.01 && (
        <g opacity={metersU}>
          {voltU > 0.01 && (
            <>
              <line x1={mx} x2={mx} y1={BASE - 32} y2={lerp(BASE - 32, mwy, voltU)} stroke={INK} strokeWidth={1.8} opacity={0.45} />
              {voltU > 0.99 && <circle cx={mx} cy={lerp(BASE - 32, mwy, pulse)} r={4} fill={INK} opacity={0.9 * Math.sin(Math.PI * pulse)} />}
            </>
          )}
          <circle cx={mx} cy={BASE - 17} r={14} fill="#10182a" stroke={INK} strokeWidth={2.2} />
          <line x1={mx} y1={BASE - 17} x2={mx + 7} y2={BASE - 25} stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function Dial({ x, y, turn, lit, u }: { x: number; y: number; turn: number; lit: number; u: number }) {
  if (u <= 0.01) return null;
  const a = (-130 + turn * 170) * (Math.PI / 180);
  return (
    <g opacity={u} transform={`translate(${x},${y}) scale(${0.6 + 0.4 * u})`}>
      <circle r={17} fill={AMBER} opacity={0.06 + 0.22 * lit} />
      <circle r={11} fill="#1d2436" stroke={AMBER} strokeWidth={2.2} />
      <line x1={0} y1={0} x2={Math.cos(a) * 8} y2={Math.sin(a) * 8} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** The score ruler: 0 to 1 beside the town, then zoomed so 0.80 to 0.95 spans the chart. Fills to `fillV`. */
function ScoreRuler({ u, z, b0, b1, fillU, fillV, op }: { u: number; z: number; b0: number; b1: number; fillU: number; fillV: number; op: number }) {
  if (u <= 0.01 || op <= 0.01) return null;
  const x = lerp(RULER.x, AXIS_X, z);
  const yTop = rulerY(1, z);
  const yBot = rulerY(0, z);
  const drawn = lerp(yBot, yTop, u);
  const clipTop = lerp(150, BIG.yt - 4, z);
  const clipBot = lerp(462, BIG.yb + 2, z);
  const tickOp = clamp((z - 0.55) * 2.4);
  const endsOp = 1 - clamp(z * 2.2);
  const fillTop = rulerY(lerp(BIG.sMin, fillV, fillU), z);
  return (
    <g opacity={op}>
      <defs>
        <clipPath id={`${ID}-ruler`}>
          <rect x={0} y={clipTop} width={1280} height={Math.max(0, clipBot - clipTop)} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ID}-ruler)`}>
        <line x1={x} x2={x} y1={yBot} y2={drawn} stroke={DIM} strokeWidth={2.5} strokeLinecap="round" />
        {fillU > 0.01 && <line x1={x} x2={x} y1={Math.min(yBot, BIG.yb + 2)} y2={fillTop} stroke={AMBER} strokeWidth={7} strokeLinecap="round" opacity={0.85} />}
        {AXIS_TICKS.map((v) => (
          <g key={v} opacity={tickOp}>
            <line x1={x - 7} x2={x + 7} y1={rulerY(v, z)} y2={rulerY(v, z)} stroke={DIM} strokeWidth={2} />
            <Label x={x + 13} y={rulerY(v, z) + 8} size={22} color={DIM} weight={600}>
              {v.toFixed(2)}
            </Label>
          </g>
        ))}
        <line x1={x - 10} x2={x + 10} y1={yBot} y2={yBot} stroke={DIM} strokeWidth={2.5} opacity={b0 * endsOp} />
        <line x1={x - 10} x2={x + 10} y1={yTop} y2={yTop} stroke={DIM} strokeWidth={2.5} opacity={b1 * endsOp} />
      </g>
      <Label x={x + 20} y={yBot + 10} size={28} opacity={b0 * endsOp}>
        0
      </Label>
      <Label x={x + 20} y={yTop + 10} size={28} opacity={b1 * endsOp}>
        1
      </Label>
      <Label x={x} y={lerp(RULER.y1 - 30, BIG.yt - 22, z)} size={lerp(32, 24, z)} anchor="middle" color={z > 0.5 ? DIM : INK} opacity={clamp(u * 2)}>
        score
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const lifeT = life * S.D;
  const town = s.get(S.town);
  const fold = s.get(S.fold);
  const wrong = s.get(S.wrong);
  const metersU = s.get(S.meters);
  const volt = s.get(S.volt);
  const agentU = s.get(S.agent);
  const erc = s.get(S.erc);
  const ercOut = s.get(S.ercOut);
  const cards = s.get(S.cards);
  const cardTicks = s.get(S.cardTicks);
  const cardsGo = s.get(S.cardsGo);
  const shrink = s.get(S.shrink);
  const aEarly = s.get(S.aEarly);
  const aLate = s.get(S.aLate);
  const bEarly = s.get(S.bEarly);
  const bLate = s.get(S.bLate);
  const pose = s.get(S.pose);
  const clear = s.get(S.clear);
  const keep = 1 - clear;
  const tapPh = s.get(S.tap);
  const lift = 7 * (0.5 - 0.5 * Math.cos(tapPh));
  const blueOp = 1 - 0.62 * s.get(S.blueDim);

  // ── town, folding into the chart's floor ──
  const townOut: ReactNode[] = [];
  if (fold < 0.999) {
    const wirePts: Pt[] = WIRE.map((p, i) => [lerp(p[0], AXIS[i][0], fold), lerp(p[1], AXIS[i][1], fold)]);
    const wireU = clamp(town / 0.6);
    const wireCut = wirePts.slice(0, Math.max(2, Math.round(wireU * wirePts.length)));
    POLES.forEach((px, i) => {
      const u = clamp((town - 0.05 * i) / 0.4) * (1 - fold);
      if (u <= 0.01) return;
      const top = lerp(BASE, POLE_TOP - 16, u);
      townOut.push(
        <g key={`p${i}`} opacity={u}>
          <line x1={px} x2={px} y1={BASE + 2} y2={top} stroke="#5a6a8c" strokeWidth={5} strokeLinecap="round" />
          <line x1={px - 16} x2={px + 16} y1={top + 14} y2={top + 14} stroke="#5a6a8c" strokeWidth={4} strokeLinecap="round" />
        </g>,
      );
    });
    townOut.push(
      <g key="wire">
        <path d={pathD(wireCut)} fill="none" stroke={INK} strokeWidth={8} opacity={0.06} />
        <path d={pathD(wireCut)} fill="none" stroke={INK} strokeWidth={2.4} opacity={0.85} strokeLinecap="round" />
      </g>,
    );
    HOUSES.forEach((hx, i) => {
      const appear = clamp((town - 0.25 - i * 0.07) / 0.3);
      const sc = appear * (1 - fold);
      const pulse = (((lifeT * 0.9 + i * 0.37) % 1) + 1) % 1;
      townOut.push(
        <House
          key={`h${i}`}
          x={hx}
          y={lerp(BASE, BIG.yb, fold)}
          s={sc}
          wrongness={WRONG.has(i) ? wrong : 0}
          flick={lifeT * 9 + i}
          metersU={stag(metersU, i, HOUSES.length, 0.5)}
          voltU={volt}
          pulse={pulse}
        />,
      );
    });
  }
  const recLbl = clamp(town * 2) * (1 - fold);

  // ── agent placement ──
  const ea = cut(G.amberEarly, aEarly).head;
  const la = cut(G.amberLate, aLate).head;
  const head: Pt = aLate > 0.001 ? la : ea;
  const writing = shrink;
  let ax = lerp(HOME.x, head[0], writing);
  let ay = lerp(HOME.y, head[1], writing);
  let asz = lerp(HOME.s, 0.9, writing);
  let arot = lerp(16, 20, writing);
  if (writing < 0.01) arot = lerp(16, 34, cards);
  ax = lerp(ax, POSE_END.x, pose);
  ay = lerp(ay, POSE_END.y, pose);
  asz = lerp(asz, 0.95, pose);
  arot = lerp(arot, 8, pose);
  const gaze = lerp(lerp(-30, 30, cards * (1 - writing)), -12, pose);
  const agentOp = agentU * keep;
  const headV = vOf(head[1]);

  // ── edit / run / check loop around the agent at home ──
  const loopOp = Math.min(agentU, ercOut);
  const spin = s.get(S.spin);
  const loopWords = [
    { t: 'edit', a: -50 },
    { t: 'run', a: 70 },
    { t: 'check', a: 190 },
  ];

  // ── practice cards fanning beside the agent ──
  const cardEls: ReactNode[] = [];
  if (cards > 0.01 && cardsGo < 0.999) {
    for (let i = 0; i < 5; i++) {
      const f = (i - 2) / 2;
      const cx0 = CARDS.x + f * 70 * cards;
      const cy0 = CARDS.y + Math.abs(f) * 16 * cards + Math.sin(lifeT * 1.3 + i) * 3;
      const target = G.amberEarly.pts[0];
      const x = lerp(cx0, target[0], cardsGo);
      const y = lerp(cy0, target[1], cardsGo);
      const tick = clamp(cardTicks * 5 - i);
      cardEls.push(
        <g key={i}>
          <Card x={x} y={y} rot={f * 14 * cards * (1 - cardsGo)} s={1 - 0.85 * cardsGo} opacity={cards * (1 - cardsGo)} color={INK} marks={4} />
          {tick > 0.01 && (
            <g opacity={tick * (1 - cardsGo)} transform={`translate(${x + 20},${y - 34}) scale(${0.6 + 0.4 * tick})`}>
              <circle r={14} fill={AMBER} />
              <path d="M-6,0 L-2,5 L7,-5" fill="none" stroke="#2a1d08" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </g>,
      );
    }
  }

  // ── values ──
  const n865 = s.get(S.n865);
  const n857 = s.get(S.n857);
  const n916 = s.get(S.n916);
  const n848 = s.get(S.n848);
  const tiny = s.get(S.tiny);
  const more = s.get(S.more);
  const vers = s.get(S.vers);
  const panelU = s.get(S.panel);
  const gap = s.get(S.gap);
  const big = s.get(S.big);
  const old = s.get(S.old);
  const arrow = s.get(S.arrow);
  const sight = s.get(S.sight);
  const slip = s.get(S.slip);
  const mark22 = s.get(S.mark22);
  const fair = s.get(S.fair);
  const hoursU = s.get(S.hours);
  const gridU = clamp((fold - 0.3) / 0.7);
  const ask = s.get(S.ask);
  const endBreath = 1 + 0.08 * Math.sin(lifeT * 2.2);
  const a22 = G.a22;
  const b22 = G.b22;
  const aEnd = G.aEnd;
  const bEnd = G.bEnd;
  const moreX = lerp(X22, BIG.x1, more);

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <linearGradient id={`${ID}-gap`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={ROSE} stopOpacity={0} />
          <stop offset="1" stopColor={ROSE} stopOpacity={0.24} />
        </linearGradient>
      </defs>

      {/* chart frame */}
      <Grid x0={BIG.x0} x1={BIG.x1} y0={BIG.yt} y1={BIG.yb} step={50} opacity={gridU * keep} />
      {fold > 0.999 && <line x1={BIG.x0} x2={BIG.x1} y1={BIG.yb} y2={BIG.yb} stroke={INK} strokeWidth={2.4} opacity={0.85} />}
      <ScoreRuler u={s.get(S.ruler)} z={s.get(S.zoom)} b0={s.get(S.b0)} b1={s.get(S.b1)} fillU={s.get(S.fill)} fillV={headV} op={1} />
      <Label x={BIG.x1} y={BIG.yb - 14} size={26} color={DIM} anchor="end" opacity={hoursU * s.get(S.hoursOut)}>
        hours
      </Label>

      {townOut}
      <Label x={550} y={170} size={34} anchor="middle" opacity={recLbl}>
        power-line records
      </Label>
      <Label x={550} y={496} size={28} color={DIM} anchor="middle" opacity={metersU * (1 - fold)}>
        smart meters
      </Label>

      {/* edit, run, check */}
      {loopOp > 0.01 && (
        <g opacity={loopOp}>
          <circle cx={LOOP.x} cy={LOOP.y} r={LOOP.r} fill="none" stroke={AMBER} strokeWidth={2} opacity={0.22} />
          <circle cx={LOOP.x} cy={LOOP.y} r={LOOP.r} fill="none" stroke={AMBER} strokeWidth={14} opacity={0.04} />
          {Array.from({ length: 14 }, (_, k) => {
            const a = spin - k * 0.07;
            return <circle key={k} cx={LOOP.x + Math.cos(a) * LOOP.r} cy={LOOP.y + Math.sin(a) * LOOP.r} r={7 - k * 0.42} fill={AMBER} opacity={1 - k / 14} />;
          })}
          {loopWords.map((w, i) => {
            const u = clamp(erc - i);
            const a = (w.a * Math.PI) / 180;
            const d = Math.atan2(Math.sin(spin - a), Math.cos(spin - a));
            const pass = Math.exp(-(d * d) / 0.05) * (erc >= 3 ? 1 : 0);
            const nx = LOOP.x + Math.cos(a) * LOOP.r;
            const ny = LOOP.y + Math.sin(a) * LOOP.r;
            const lx = LOOP.x + Math.cos(a) * (LOOP.r + 72);
            const ly = LOOP.y + Math.sin(a) * (LOOP.r + 40) + 11;
            return (
              <g key={w.t} opacity={u}>
                <circle cx={nx} cy={ny} r={18 + 8 * pass} fill={AMBER} opacity={0.12 + 0.2 * pass} />
                <circle cx={nx} cy={ny} r={9} fill="#1b2232" stroke={AMBER} strokeWidth={3} />
                <Label x={lx} y={ly} size={32} anchor="middle" color={INK}>
                  {w.t}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      {cardEls}

      {/* the 2.2-hour mark, and the 5.2 hours after it */}
      {mark22 > 0.01 && (
        <g opacity={mark22 * keep}>
          <line x1={X22} x2={X22} y1={BIG.yb} y2={lerp(BIG.yb, a22[1] + 14, mark22)} stroke={INK} strokeWidth={1.5} strokeDasharray="4 6" opacity={0.5} />
          <Label x={X22 - 12} y={BIG.yb - 14} size={26} color={INK} anchor="end">
            2.2 hours
          </Label>
        </g>
      )}
      {more > 0.01 && (
        <g opacity={keep}>
          <line x1={X22} x2={moreX} y1={BIG.yb - 6} y2={BIG.yb - 6} stroke={AMBER} strokeWidth={3} strokeLinecap="round" opacity={0.8} />
          <path d={`M${moreX - 10},${BIG.yb - 13} L${moreX},${BIG.yb - 6} L${moreX - 10},${BIG.yb + 1}`} fill="none" stroke={AMBER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
          <Label x={BIG.x1} y={BIG.yb - 20} size={28} color={INK} anchor="end" opacity={clamp(more * 2 - 1)}>
            +5.2 hours
          </Label>
        </g>
      )}

      {/* the gap that opens after 2.2 hours */}
      {gap > 0.01 && <path d={pathD(GAP, true)} fill={`url(#${ID}-gap)`} opacity={gap} />}

      {/* old unseen level */}
      {old > 0.01 && (
        <line x1={X22} x2={lerp(X22, BIG.x1 - 34, old)} y1={b22[1]} y2={b22[1]} stroke={BLUE} strokeWidth={2} strokeDasharray="3 7" opacity={0.75 * keep} />
      )}

      {/* the lines */}
      <ScoreLine tr={G.blueEarly} u={bEarly} kind="unseen" width={4} opacity={blueOp} />
      <ScoreLine tr={G.amberEarly} u={aEarly} kind="practice" width={4} />
      <ScoreLine tr={G.blueLate} u={bLate} kind="unseen" width={4} />
      <ScoreLine tr={G.amberLate} u={aLate} kind="practice" width={4} />
      {G.earlyDots.map((p, i) => (
        <Dot key={`e${i}`} x={p[0]} y={p[1]} r={4.5} kind="practice" halo={0.3} opacity={clamp((aEarly - (0.2 + i * 0.25)) * 8)} />
      ))}
      {G.stepDots.map((p, i) => (
        <Dot key={`s${i}`} x={p[0]} y={p[1]} r={5} kind="practice" halo={0.3} opacity={clamp((aLate - STEP_AT[i]) * 20)} />
      ))}
      <Dot x={b22[0]} y={b22[1]} r={lerp(5, 9, n857)} kind="unseen" opacity={(bEarly >= 0.99 ? 1 : 0) * blueOp} />
      <Dot x={a22[0]} y={a22[1]} r={lerp(5, 10, n865)} kind="practice" opacity={aEarly >= 0.99 ? 1 : 0} />
      <Dot x={aEnd[0]} y={aEnd[1]} r={11 * (aLate >= 0.999 ? endBreath : 0.0001)} kind="practice" halo={1} opacity={aLate >= 0.999 ? 1 : 0} />
      <Dot x={bEnd[0]} y={bEnd[1]} r={bLate >= 0.999 ? 11 : 0.0001} kind="unseen" halo={0.6 + 0.4 * Math.sin(lifeT * 1.7)} opacity={bLate >= 0.999 ? 1 : 0} />
      {slip > 0.01 && <circle cx={bEnd[0]} cy={bEnd[1]} r={20 + 6 * slip} fill="none" stroke={ROSE} strokeWidth={3} opacity={slip * 0.9} />}

      {/* names */}
      <Label x={BIG.x0 - 16} y={G.amberEarly.pts[0][1] - 4} size={28} color={AMBER} anchor="end" opacity={s.get(S.pracLbl)}>
        practice score
      </Label>
      <Label x={BIG.x0 - 16} y={G.amberEarly.pts[0][1] + 32} size={28} color={BLUE} anchor="end" opacity={clamp(bEarly * 2)}>
        unseen
      </Label>
      <Label x={a22[0] + 46} y={a22[1] - 70} size={28} color={INK} opacity={s.get(S.gemLbl)}>
        Gemini 4 Argon
      </Label>

      {/* so far, so good: a plain grey marker between the two lines, not a verdict */}
      {fair > 0.01 && (
        <g opacity={fair}>
          <line x1={X22 + 18} x2={X22 + 40} y1={a22[1]} y2={a22[1]} stroke={DIM} strokeWidth={2.5} strokeLinecap="round" />
          <line x1={X22 + 18} x2={X22 + 40} y1={b22[1]} y2={b22[1]} stroke={DIM} strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={X22 + 52} cy={(a22[1] + b22[1]) / 2} r={6} fill={DIM} />
        </g>
      )}

      {/* the 2.2-hour numbers, then the tiny bracket they fold into */}
      <Label x={a22[0] - 22} y={a22[1] - 26} size={68} color={AMBER} anchor="end" weight={700} opacity={n865}>
        0.865
      </Label>
      <Label x={b22[0] + 24} y={b22[1] + 66} size={68} color={BLUE} weight={700} opacity={n857}>
        0.857
      </Label>
      <Brace x={X22 + 12} y0={a22[1]} y1={b22[1]} d={10} u={tiny} color={INK} width={2.5} />
      {tiny > 0.01 && (
        <g opacity={tiny}>
          <line x1={X22 + 24} y1={(a22[1] + b22[1]) / 2 + 4} x2={X22 + 28} y2={BIG.yb - 76} stroke={INK} strokeWidth={1.5} opacity={0.5} />
          <Label x={X22 + 14} y={BIG.yb - 50} size={26} color={INK}>
            0.865 − 0.857 = 0.008
          </Label>
        </g>
      )}

      {/* nine versions, tuned on practice cases only */}
      <Label x={560} y={192} size={30} color={AMBER} anchor="middle" opacity={vers * keep}>
        9 versions
      </Label>
      <Label x={560} y={222} size={21} color={DIM} anchor="middle" opacity={s.get(S.example) * keep * vers}>
        line shapes: an example
      </Label>
      <Label x={BIG.x0 + 10} y={BIG.yt + 10} size={21} color={DIM} opacity={s.get(S.example) * keep * (1 - vers)}>
        line shapes: an example
      </Label>
      {panelU > 0.01 && (
        <g opacity={panelU}>
          <rect x={PANEL.x0} y={PANEL.y - 28} width={PANEL.x1 - PANEL.x0} height={56} rx={14} fill="#121a2b" stroke={AMBER} strokeOpacity={0.35} strokeWidth={1.5} />
          {DIAL_STEP.map((st, i) => {
            const at = st < 8 ? STEP_AT[st] : STEP_AT[8];
            const born = clamp((aLate - at + 0.02) * 40);
            const turn = clamp((aLate - at + 0.02) * 22);
            const lit = turn > 0 && turn < 1 ? 1 : 0;
            return <Dial key={i} x={dialX(i)} y={PANEL.y} turn={turn} lit={lit} u={born} />;
          })}
        </g>
      )}
      <Label x={PANEL.x0 - 18} y={PANEL.y + 9} size={26} color={INK} anchor="end" opacity={s.get(S.onlyLbl)}>
        set on practice cases only
      </Label>

      {/* the end numbers */}
      <Label x={AXIS_X + 70} y={aEnd[1] + 12} size={56} color={AMBER} weight={700} opacity={n916}>
        0.916
      </Label>
      <Label x={AXIS_X + 70} y={bEnd[1] + 52} size={56} color={BLUE} weight={700} opacity={n848}>
        0.848
      </Label>

      {/* the big bracket: the gap at the end */}
      <Brace x={BIG.x1 - 16} y0={aEnd[1] + 12} y1={bEnd[1] - 12} d={-18} u={big} color={INK} width={3} />
      <Label x={BIG.x1 - 44} y={284} size={26} color={INK} anchor="end" opacity={clamp(big * 2 - 0.6)}>
        0.916 − 0.848
      </Label>
      <Label x={BIG.x1 - 44} y={318} size={32} color={INK} anchor="end" weight={700} opacity={clamp(big * 2 - 0.6)}>
        = 0.068
      </Label>

      {/* lower than before: 0.857, then 0.848 */}
      {arrow > 0.01 && (
        <g opacity={clamp(arrow) * keep}>
          <path d={`M${BIG.x1 - 30},${b22[1] + 1} L${BIG.x1 - 30},${lerp(b22[1] + 1, bEnd[1] - 2, clamp(arrow))}`} stroke={ROSE} strokeWidth={3.5} strokeLinecap="round" />
          <path d={`M${BIG.x1 - 37},${bEnd[1] - 9} L${BIG.x1 - 30},${bEnd[1] - 1} L${BIG.x1 - 23},${bEnd[1] - 9}`} fill="none" stroke={ROSE} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={BIG.x1 + 2} y={bEnd[1] + 40} size={27} color={ROSE} anchor="end">
            lower than before: 0.857 → 0.848
          </Label>
        </g>
      )}

      {/* the agent's line of sight to the amber dot */}
      {sight > 0.01 && (
        <path d={`M${POSE_END.x + 4},${POSE_END.y - 46} L${aEnd[0] - 6},${aEnd[1] - 12} L${aEnd[0] - 6},${aEnd[1] + 10} Z`} fill={AMBER} opacity={0.16 * sight * keep} />
      )}
      <Agent id={`${ID}-agent`} x={ax} y={ay} s={asz * (0.4 + 0.6 * agentU)} rot={arot} lift={pose > 0.5 ? 3 * (0.5 - 0.5 * Math.cos(lifeT * 2.4)) : lift} gaze={gaze + (pose > 0.5 ? 6 * Math.sin(lifeT * 0.9) : 0)} opacity={agentOp} />

      {/* the question */}
      <Label x={620} y={548} size={42} color={INK} anchor="middle" weight={600} opacity={ask > 0 ? 1 : 0}>
        {typed('How do you know it really did?', ask)}
      </Label>
    </Camera>
  );
}
export const vizScene = () => scene;
