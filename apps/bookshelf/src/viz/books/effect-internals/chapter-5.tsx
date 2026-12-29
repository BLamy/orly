// Effect Internals, chapter 5: the promise to clean up. A release ticket becomes an OnExit frame in the stack;
// exits climb past it. acquireUseRelease masks the sandwich; a scope files releases and closes them in reverse.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { SceneState } from '../../core';
import {
  CastDefs,
  Card,
  Column,
  Cross,
  Cues,
  DIM,
  ExitToken,
  FrameTab,
  INK,
  MachinePanel,
  Shield,
  Slot,
  Switch,
  T,
  Tick,
  Wheel,
  base,
  bright,
  clamp,
  deep,
  lerp,
  mix,
  qbez,
  smooth,
  wave,
} from './cast';
import type { ExitKind, Tone } from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'effect-internals-5';

type R = { x: number; y: number; w: number; h: number };
const lr = (a: R, b: R, u: number): R => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
/** 0 → 1 → 0 while u runs from a to b */
const bump = (u: number, a: number, b: number) => (u <= a || u >= b ? 0 : Math.sin(((u - a) / (b - a)) * Math.PI));

// ── line 0: the resource and its ticket
const CONN0: [number, number] = [245, 300];
const CONN1: [number, number] = [320, 290];
const TICKET: R = { x: 740, y: 150, w: 400, h: 290 };
const RISE_X = 630;

// ── lines 1–2: the stack column, slot at the bottom so exits rise
const COL1: R = { x: 110, y: 110, w: 420, h: 330 };
const SLOT1: R = { x: 110, y: 458, w: 420, h: 96 };
const TAB1: [number, number] = [320, 396];
const TAB_W = 384;
const FIN: R = { x: 624, y: 356, w: 420, h: 84 };
const SW2: [number, number] = [834, 166];
const SCIS: [number, number] = [1132, 398];

// ── lines 3–5: the strip and the sandwich
const STRIP_A: R = { x: 160, y: 180, w: 370, h: 90 };
const STRIP_B: R = { x: 630, y: 180, w: 490, h: 90 };
const GAP_X = 580;
const LAY: R[][] = [
  // line 3
  [
    { x: 340, y: 150, w: 600, h: 80 },
    { x: 340, y: 250, w: 600, h: 80 },
    { x: 340, y: 350, w: 600, h: 80 },
  ],
  // line 4: filling the stage
  [
    { x: 340, y: 128, w: 660, h: 92 },
    { x: 340, y: 240, w: 660, h: 160 },
    { x: 340, y: 420, w: 660, h: 92 },
  ],
  // line 5: shrunk to the left
  [
    { x: 70, y: 150, w: 340, h: 64 },
    { x: 70, y: 232, w: 340, h: 96 },
    { x: 70, y: 346, w: 340, h: 64 },
  ],
];

// ── lines 5–9: the scope panel and the column
const SCOPE: R = { x: 650, y: 110, w: 560, h: 390 };
const rowY = (i: number) => 236 + i * 78;
const ROW_H = 62;
const NAMES = ['conn', 'file', 'lock'] as const;
const COL6: R = { x: 60, y: 96, w: 400, h: 300 };
const SLOT6: R = { x: 60, y: 414, w: 400, h: 110 };
const C6X = COL6.x + COL6.w / 2;
const SCOPED_Y = 262;
const USE_Y = 345;
const TOK_STOP: [number, number] = [C6X, 342];
const F2: [number, number] = [555, 140];
const TOK9: [number, number] = [300, 250];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const at = (l: number) => voice.at(l);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);

  // ── line 0: acquire, sign, and three exits pass
  c.set('conn', 1, 0);
  c.in('connIn', on(0, 'acquire'), 1.0, ease.move);
  c.in('tag', on(0, 'resource'), 0.6);
  c.in('sign', on(0, 'sign'), 1.2, ease.draw);
  c.in('title0', on(0, 'promise:'), 0.6);
  c.in('tk0', on(0, 'success,'), 1.5, ease.linear);
  c.in('row0', on(0, 'success,') + 0.35, 0.4);
  c.in('tk1', on(0, 'failure'), 1.5, ease.linear);
  c.in('row1', on(0, 'failure') + 0.35, 0.4);
  c.in('rowDash', on(0, 'last'), 0.5);
  c.in('tk2', on(0, 'interruption.'), 1.5, ease.linear);
  c.in('row2', on(0, 'interruption.') + 0.35, 0.4);

  // ── line 1: the promise is a stack frame
  const l1 = at(1);
  c.out('conn', l1, 0.5);
  c.out('title0', l1, 0.5);
  c.in('morph', on(1, 'promise'), 1.0, ease.move);
  c.in('promLbl', on(1, 'stack'), 0.6);
  c.in('col1', on(1, 'An'), 0.6);
  c.in('dock', on(1, 'exit'), 1.0, ease.move);
  c.in('g1', on(1, 'catches'), 1.6, ease.linear);
  c.in('r1', on(1, 'climbs'), 1.6, ease.linear);
  c.in('both', on(1, 'both'), 0.5);
  c.in('bothLbl', on(1, 'both'), 0.6);

  // ── line 2: the finalizer runs under the shield
  const l2 = at(2);
  c.out('bothLbl', l2, 0.4);
  c.out('both', l2, 0.4);
  c.in('fin', on(2, 'Before'), 0.8, ease.move);
  c.in('sw2', on(2, 'runs'), 0.5);
  c.in('shield2', on(2, 'raises'), 0.8, ease.move);
  c.in('swOff', on(2, 'raises'), 0.4);
  c.in('sciss', on(2, 'cleanup'), 0.5);
  c.in('scissX', on(2, 'cut'), 0.6, ease.draw);
  c.in('uninLbl', on(2, 'would'), 0.6);

  // ── line 3: the leak, then the sandwich
  const l3 = at(3);
  c.set('g12', 1, 0);
  c.out('g12', l3, 0.5);
  c.in('strip', on(3, 'One'), 0.6);
  c.in('bolt', on(3, 'leak'), 0.5, ease.pop);
  c.in('gapLbl', on(3, 'remains:'), 0.6);
  c.in('drop', on(3, 'after'), 1.2, ease.move);
  c.set('pillO', 1, 0);
  c.out('pillO', on(3, 'So'), 0.4);
  c.out('bolt', on(3, 'So'), 0.4);
  c.out('gapLbl', on(3, 'So'), 0.4);
  c.in('stack', on(3, 'So'), 1.0, ease.move);
  c.in('useL', on(3, 'use'), 0.6);
  c.in('aurName', on(3, 'So'), 0.6);
  c.in('mask', on(3, 'masks'), 0.8, ease.move);
  c.in('split', on(3, 'restores'), 0.9, ease.move);

  // ── line 4: the asymmetry
  c.move('lg', 1, on(4, 'Your'), 1.0);
  c.in('useOpen', on(4, 'stays'), 0.6);
  c.in('notLbl', on(4, 'bookkeeping'), 0.6);
  c.in('asym', on(4, 'asymmetry'), 0.6, ease.pop);
  c.in('asymArr', on(4, 'entire'), 0.8, ease.draw);

  // ── line 5: the scope files each release
  c.move('lg', 2, on(5, 'Scale'), 1.0);
  for (const k of ['notLbl', 'asym', 'asymArr', 'aurName']) c.out(k, on(5, 'Scale'), 0.4);
  c.in('scope', on(5, 'it'), 0.8, ease.move);
  c.in('acq0', on(5, 'Each'), 0.8, ease.move);
  c.in('acq1', on(5, 'files'), 0.8, ease.move);
  c.in('acq2', on(5, 'into'), 0.8, ease.move);
  c.in('scopeTitle', on(5, 'scope'), 0.6);
  c.in('exLbl', on(5, 'map'), 0.6);
  ['order', 'you', 'acquired'].forEach((w, i) => {
    c.in(`ord${i}`, on(5, w), 0.25);
    c.out(`ord${i}`, on(5, w) + 0.45, 0.4);
  });

  // ── line 6: the scoped boundary is one OnExit frame
  const l6 = at(6);
  c.set('g34', 1, 0);
  c.out('g34', l6, 0.6);
  c.in('col6', l6, 0.6);
  c.in('scoped', on(6, 'scoped'), 0.6, ease.move);
  c.in('cord', on(6, 'boundary'), 0.8, ease.draw);
  c.in('scopedLbl', on(6, 'one'), 0.6);
  c.in('scopedGlow', on(6, 'one'), 0.4);
  c.out('scopedGlow', on(6, 'frame.'), 0.6);
  const crossings = [on(6, 'Whenever'), on(6, 'crosses'), on(6, 'any#2')];
  crossings.forEach((t0, i) => {
    c.in(`x${i}`, t0, 1.4, ease.linear);
    c.in('lid', t0 + 0.32, 0.18, ease.move);
    c.out('lid', t0 + 0.75, 0.25);
  });
  c.in('ce0', on(6, 'any'), 0.5);
  c.in('ce1', on(6, 'scope'), 0.5);
  c.in('lid', on(6, 'scope'), 0.25, ease.move);
  c.out('lid', at(7) - 0.4, 0.35);

  // ── line 7: the interrupt strikes mid work
  const l7 = at(7);
  for (const k of ['scopedLbl', 'ce0', 'ce1']) c.out(k, l7, 0.4);
  c.in('useF', on(7, 'Mid'), 0.5, ease.move);
  c.in('work', on(7, 'Mid'), 0.5);
  c.in('runLbl', on(7, 'work,'), 0.5);
  c.out('runLbl', on(7, 'Watch'), 0.4);
  c.in('short', on(7, 'Mid'), 0.5);
  c.in('f2', on(7, 'interrupt'), 0.4);
  c.in('strike', on(7, 'interrupt'), 1.0, ease.move);
  c.in('tokUp', on(7, 'Watch'), 1.4, ease.move);
  c.in('useOff', on(7, 'exit'), 0.7, ease.move);

  // ── line 8: the scope closes in reverse, then hands the exit on
  c.in('scopedLit', on(8, 'scope'), 0.4);
  const rel: [number, number, number][] = [
    // row, plate on, done
    [2, on(8, 'last'), on(8, 'last') + 0.8],
    [1, on(8, 'first'), on(8, 'first') + 0.8],
    [0, on(8, 'each'), on(8, 'completion')],
  ];
  for (const [i, t0, t1] of rel) {
    c.in(`plate${i}`, t0, 0.3);
    c.in(`done${i}`, t1, 0.4);
    c.out(`plate${i}`, t1 + 0.2, 0.4);
  }
  c.out('scopedLit', on(8, 'Then'), 0.5);
  c.in('hand', on(8, 'Then'), 1.4, ease.move);
  c.in('sameLbl', on(8, 'same'), 0.6);

  // ── line 9: finalizers observe; a failing one adds its failure
  const l9 = at(9);
  for (const k of ['col6', 'f2', 'sameLbl', 'runLbl']) c.out(k, l9, 0.6);
  c.in('tok9', l9, 1.0, ease.move);
  c.in('reset9', l9, 0.4);
  c.in('eyes', on(9, 'observe'), 0.5);
  c.in('ghost', on(9, 'observe'), 1.4, ease.linear);
  ['succeed,', 'succeed,', 'succeed,'].forEach((w, k) => c.in(`ok9_${2 - k}`, on(9, w) + k * 0.25, 0.35));
  c.in('okLbl', on(9, 'leave'), 0.6);
  c.out('okLbl', on(9, 'A'), 0.4);
  c.in('replay', on(9, 'A'), 0.3);
  c.in('lockG2', on(9, 'A') + 0.2, 0.35);
  c.in('fileR', on(9, 'failing'), 0.4);
  c.in('ftag', on(9, 'adds'), 0.9, ease.move);
  c.in('connG2', on(9, 'other'), 0.4);
  c.in('othersLbl', on(9, 'other'), 0.6);

  // ── line 10: the whole book on one picture
  c.set('g9', 1, 0);
  c.out('g9', on(10, 'runtime.'), 1.9);
  c.in('nest', on(10, 'program'), 0.9);
  c.in('progLbl', on(10, 'program'), 0.6);
  c.in('fiber', on(10, 'fiber'), 0.7);
  c.in('loop', on(10, 'loop'), 0.8, ease.draw);
  c.in('loopLbl', on(10, 'loop'), 0.6);
  c.in('stk', on(10, 'stack.'), 0.6);
  c.in('bud', on(10, 'budget'), 1.2, ease.move);
  c.in('budLbl', on(10, 'budget'), 0.6);
  c.in('fail', on(10, 'Interruption'), 0.6);
  c.in('failLbl', on(10, 'Interruption'), 0.6);
  c.in('shield10', on(10, 'failure.'), 0.7, ease.move);
  c.in('scope10', on(10, 'Finalizers'), 0.6);
  c.in('finLbl', on(10, 'Finalizers'), 0.6);
  c.in('ticks10', on(10, 'run'), 0.6);
  c.in('lid10', on(10, 'scope'), 0.6, ease.move);

  return { tl, c };
}
const scene = buildScene();

// ───────────────────────── small pieces ─────────────────────────
function Plate({ r, o, pad = 8 }: { r: R; o: number; pad?: number }) {
  if (o <= 0.002) return null;
  const w = r.w + 2 * pad;
  return (
    <g opacity={o}>
      <rect x={r.x - pad} y={r.y - pad} width={w} height={r.h + 2 * pad} rx={20} fill="#0f9d9a" fillOpacity={0.2} stroke="#4fe6e0" strokeWidth={3} />
      <rect x={r.x - pad + 14} y={r.y - pad + 6} width={w * 0.35} height={7} rx={3.5} fill="#ffffff" opacity={0.22} />
    </g>
  );
}

function Scissors({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={o} stroke="#c4cedc" strokeWidth={5} fill="none" strokeLinecap="round">
      <circle cx={-18} cy={26} r={12} />
      <circle cx={18} cy={26} r={12} />
      <line x1={-10} y1={16} x2={14} y2={-34} />
      <line x1={10} y1={16} x2={-14} y2={-34} />
    </g>
  );
}

function Bolt({ x, y, o, s = 1 }: { x: number; y: number; o: number; s?: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <circle r={56} fill="#d6202b" opacity={0.18} />
      <path d="M10,-58 L-18,4 L2,4 L-12,58 L22,-12 L2,-12 L18,-58 Z" fill="#ff4d57" stroke="#ffd0d3" strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
}

function Eye({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      <path d="M-20,0 Q0,-17 20,0 Q0,17 -20,0 Z" fill="#0b1019" stroke="#c4cedc" strokeWidth={2.5} />
      <circle r={6} fill="#c4cedc" />
    </g>
  );
}

/** A plain labelled box (strip pieces, layers). */
function Box({ r, tone, label, size = 30, o = 1, lit = 0, dim = 0, children }: { r: R; tone: Tone; label?: string; size?: number; o?: number; lit?: number; dim?: number; children?: ReactNode }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <rect x={r.x} y={r.y + 6} width={r.w} height={r.h} rx={18} fill={deep(tone)} opacity={0.9} />
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        rx={18}
        fill={mix(base(tone), '#0b0f17', 0.35 + 0.35 * dim - 0.2 * lit)}
        stroke={mix(bright(tone), '#ffffff', lit * 0.5)}
        strokeWidth={2.5 + 2 * lit}
      />
      {label && (
        <T x={r.x + r.w / 2} y={r.y + r.h / 2 + size * 0.35} size={size} weight={750}>
          {label}
        </T>
      )}
      {children}
    </g>
  );
}

function Chip({ x, y, name, o = 1, w = 150 }: { x: number; y: number; name: string; o?: number; w?: number }) {
  if (o <= 0.002) return null;
  return (
    <g opacity={o}>
      <rect x={x - w / 2} y={y - 28} width={w} height={56} rx={16} fill="#141b28" stroke="#8da2be" strokeWidth={2.5} />
      <T x={x} y={y + 10} size={28} weight={750}>
        {name}
      </T>
    </g>
  );
}

/** a token's path up the column: rises from y0 to y1, fading in and out */
function climb(u: number, y0: number, y1: number) {
  return { y: lerp(y0, y1, u), o: clamp(u * 8) * (1 - clamp((u - 0.82) / 0.18)) };
}

// ───────────────────────── the picture ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');

  // ── line 0 values
  const connIn = smooth(v('connIn'));
  const connXY: [number, number] = [lerp(CONN0[0], CONN1[0], connIn), lerp(CONN0[1], CONN1[1], connIn)];
  const toks0: [string, ExitKind, string][] = [
    ['tk0', 'success', 'Success'],
    ['tk1', 'failure', 'Failure'],
    ['tk2', 'interrupt', 'Interrupt'],
  ];
  const tokFlash = Math.max(...toks0.map(([k]) => bump(v(k), 0.18, 0.62)));
  const morph = v('morph');
  const dock = v('dock');

  // ticket → tab rect
  const tabCx = lerp(TICKET.x + TICKET.w / 2, TAB1[0], smooth(dock));
  const tabCy = lerp(TICKET.y + TICKET.h / 2, TAB1[1], smooth(dock));
  const tk = morph > 0 ? lr(TICKET, { x: tabCx - TAB_W / 2, y: tabCy - 32, w: TAB_W, h: 64 }, smooth(morph)) : TICKET;

  // ── lines 1–2
  const g12 = v('g12');
  const g1 = v('g1');
  const r1 = v('r1');
  const okLit = Math.max(bump(g1, 0.18, 0.6), v('both'));
  const errLit = Math.max(bump(r1, 0.18, 0.6), v('both'));
  const rrO = Math.max(bump(g1, 0.2, 0.75), bump(r1, 0.2, 0.75));
  const swOn = 1 - v('swOff');

  // ── lines 3–5: layer geometry
  const lg = v('lg');
  const li = Math.min(1, Math.floor(lg));
  const lu = smooth(lg - li);
  const layer = (k: number): R => (lg >= 2 ? LAY[2][k] : lr(LAY[li][k], LAY[li + 1][k], lu));
  const stackU = smooth(v('stack'));
  const g34 = v('g34');
  const small = clamp(lg - 1);

  // ── lines 5–9
  const g9 = v('g9');
  const scopeO = v('scope') * g9;
  const r9 = v('reset9');
  const rp = v('replay');
  const lid = v('lid');

  // the exit token of lines 7–9
  const tokUp = v('tokUp');
  const hand = v('hand');
  const tok9 = v('tok9');
  let tokXY: [number, number] = [C6X, lerp(SLOT6.y + SLOT6.h / 2, TOK_STOP[1], tokUp)];
  let tokR = 44;
  if (hand > 0) tokXY = qbez(TOK_STOP, [F2[0] - 60, 120], [F2[0], F2[1] + 96], smooth(hand));
  if (tok9 > 0) {
    const u = smooth(tok9);
    tokXY = [lerp(F2[0], TOK9[0], u), lerp(F2[1] + 96, TOK9[1], u)];
    tokR = lerp(44, 70, u);
  }
  const tokO = clamp(tokUp * 6) * g9;
  const failed = v('ftag') > 0.95;

  // ── line 10
  const nest = v('nest');

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>

      {/* ══════════ line 0: the resource and its ticket ══════════ */}
      {v('conn') > 0 && (
        <g opacity={v('conn')}>
          {(() => {
            const [x, y] = connXY;
            const glow = 0.5 + 0.5 * wave(t, 2.2);
            return (
              <g>
                <rect x={x - 212} y={y - 82} width={424} height={164} rx={38} fill="#e0a030" opacity={0.14 * glow} />
                <rect x={x - 190} y={y - 60} width={380} height={120} rx={28} fill="#3a2a14" stroke="#f8cd72" strokeWidth={4} />
                <T x={x} y={y + 15} size={42} weight={800} color="#f8cd72">
                  conn: open
                </T>
                <T x={x} y={y + 102} size={22} color={DIM}>
                  an example resource
                </T>
              </g>
            );
          })()}
          {/* the string tying the tag to the card */}
          <path
            d={`M${connXY[0] + 190},${connXY[1]} Q${(connXY[0] + 190 + TICKET.x) / 2},${connXY[1] + 60} ${TICKET.x + 22},${TICKET.y + 50}`}
            fill="none"
            stroke="#d9cfb2"
            strokeWidth={2.5}
            opacity={v('tag') * (1 - morph)}
          />
        </g>
      )}
      {v('title0') > 0 && (
        <T x={640} y={86} size={32} weight={750} o={v('title0')}>
          acquire conn → promise: release will run
        </T>
      )}
      {/* the ticket (line 0), shrinking into the OnExit tab (line 1) */}
      {v('tag') > 0 && g12 > 0 && dock < 1 && (
        <g opacity={v('tag') * g12 * (morph > 0.85 ? 1 - (morph - 0.85) / 0.15 : 1)}>
          <rect x={tk.x} y={tk.y + 6} width={tk.w} height={tk.h} rx={20} fill="#0a3b3a" opacity={0.6 * v('sign')} />
          <rect
            x={tk.x}
            y={tk.y}
            width={tk.w}
            height={tk.h}
            rx={20}
            fill={mix('#2a2619', '#10302f', v('sign'))}
            stroke={mix('#d9cfb2', '#4fe6e0', v('sign'))}
            strokeWidth={2.5 + 1.5 * v('sign') + 3 * tokFlash}
          />
          {tokFlash > 0 && <rect x={tk.x - 10} y={tk.y - 10} width={tk.w + 20} height={tk.h + 20} rx={28} fill="#2f9e6e" opacity={0.18 * tokFlash} />}
          <circle cx={tk.x + 22} cy={tk.y + 50} r={8} fill="#0b0f17" stroke="#d9cfb2" strokeWidth={2} opacity={1 - morph} />
          <g opacity={1 - clamp(morph * 2.5)}>
            <T x={tk.x + tk.w / 2 + 10} y={tk.y + 60} size={28} mono weight={600} color={mix('#e8dfc4', '#4fe6e0', v('sign'))}>
              release: close conn
            </T>
            {/* the signature */}
            <path
              d={`M${tk.x + 60},${tk.y + 100} c 20,-26 30,18 46,-4 s 22,-20 34,2 s 26,10 40,-12 s 30,16 52,-2`}
              fill="none"
              stroke="#4fe6e0"
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={260}
              strokeDashoffset={260 * (1 - v('sign'))}
            />
            <line x1={tk.x + 50} y1={tk.y + 112} x2={tk.x + tk.w - 50} y2={tk.y + 112} stroke="#6b7890" strokeWidth={1.5} opacity={v('tag')} />
            {(
              [
                ['success', 'row0', '#74e8b4'],
                ['failure', 'row1', '#ff8086'],
                ['interruption', 'row2', '#ff8086'],
              ] as const
            ).map(([lbl, k, col], i) => {
              const y = tk.y + 156 + i * 46;
              const o = k === 'row2' ? Math.max(v('rowDash') * 0.45, v(k)) : v(k);
              return (
                <g key={k} opacity={o}>
                  <T x={tk.x + 60} y={y + 9} size={28} weight={700} anchor="start" color={col}>
                    {lbl}
                  </T>
                  <Tick x={tk.x + tk.w - 64} y={y} r={14} p={v(k)} />
                </g>
              );
            })}
          </g>
        </g>
      )}
      {/* three exits pass the card */}
      {toks0.map(([k, kind, lbl]) => {
        const u = v(k);
        if (u <= 0 || u >= 1) return null;
        const y = lerp(560, 40, u);
        const o = clamp(u * 8) * (1 - clamp((u - 0.8) / 0.2));
        return <ExitToken key={k} id={ID} x={RISE_X} y={y} r={52} kind={kind} label={lbl} o={o} />;
      })}

      {/* ══════════ lines 1–2: the OnExit frame in the stack ══════════ */}
      <g opacity={g12}>
        <Column id={ID} x={COL1.x} y={COL1.y} w={COL1.w} h={COL1.h} o={v('col1')} />
        <Slot x={SLOT1.x} y={SLOT1.y} w={SLOT1.w} h={SLOT1.h} o={v('col1')} solid={0} />
        <T x={SLOT1.x + 22} y={SLOT1.y + SLOT1.h - 18} size={22} anchor="start" color={DIM} o={v('col1')}>
          current
        </T>
        {morph > 0.6 && (
          <FrameTab
            x={tabCx}
            y={tabCy}
            w={TAB_W}
            h={64}
            tone="gray"
            name="OnExit · release conn"
            size={25}
            okDot
            errDot
            o={clamp((morph - 0.6) / 0.3)}
            lit={Math.max(bump(morph, 0.6, 1.4), okLit * 0.6, errLit * 0.6)}
            okLit={okLit}
            errLit={errLit}
          />
        )}
        <T x={COL1.x} y={76} size={30} weight={750} anchor="start" o={v('promLbl')}>
          the promise = an OnExit frame
        </T>
        {(
          [
            ['g1', 'success', 'Success'],
            ['r1', 'failure', 'Failure'],
          ] as const
        ).map(([k, kind, lbl]) => {
          const u = v(k);
          if (u <= 0 || u >= 1) return null;
          const p = climb(u, SLOT1.y + SLOT1.h / 2, 40);
          return <ExitToken key={k} id={ID} x={TAB1[0]} y={p.y} r={50} kind={kind} label={lbl} o={p.o} />;
        })}
        <T x={TAB1[0] + TAB_W / 2 + 26} y={TAB1[1] + 10} size={28} weight={750} anchor="start" color="#74e8b4" o={rrO * (1 - v('fin'))}>
          release runs
        </T>
        <T x={600} y={262} size={28} weight={700} anchor="start" o={v('bothLbl')}>
          both dots: success + failure
        </T>

        {/* line 2: the finalizer under the shield */}
        {v('fin') > 0 && (
          <g opacity={clamp(v('fin') * 2)}>
            <line x1={TAB1[0] + TAB_W / 2} y1={TAB1[1]} x2={FIN.x} y2={TAB1[1]} stroke="#8da2be" strokeWidth={3} strokeDasharray="6 6" />
            <Box r={{ x: FIN.x, y: FIN.y + (FIN.h * (1 - smooth(v('fin')))) / 2, w: FIN.w * lerp(0.3, 1, smooth(v('fin'))), h: FIN.h * smooth(v('fin')) }} tone="gray" />
            <T x={FIN.x + FIN.w / 2} y={FIN.y + FIN.h / 2 + 10} size={28} mono weight={600} o={clamp(v('fin') * 2 - 1)}>
              finalizer: close conn
            </T>
          </g>
        )}
        <Shield id={ID} x={FIN.x - 20} y={FIN.y + FIN.h + 22} w={FIN.w + 40} h={200} drop={v('shield2')} />
        {v('sw2') > 0 && (
          <g opacity={v('sw2')}>
            <T x={SW2[0]} y={SW2[1] - 38} size={26} mono color={swOn > 0.5 ? INK : bright('teal')}>
              {swOn > 0.5 ? 'interruptible: true' : 'interruptible: false'}
            </T>
            <Switch x={SW2[0]} y={SW2[1]} on={swOn} glow={bump(v('swOff'), 0, 1)} />
          </g>
        )}
        <Scissors x={SCIS[0]} y={SCIS[1]} o={v('sciss')} />
        <Cross x={SCIS[0]} y={SCIS[1]} r={40} p={v('scissX')} o={v('sciss')} />
        <T x={SW2[0]} y={240} size={30} weight={750} color={bright('teal')} o={v('uninLbl')}>
          cleanup is uninterruptible
        </T>
      </g>

      {/* ══════════ lines 3–5: the leak and the sandwich ══════════ */}
      {v('strip') > 0 && g34 > 0 && (
        <g opacity={v('strip') * g34}>
          {/* strip pieces morph into acquire / release layers */}
          <Box r={lr(STRIP_A, layer(0), stackU)} tone="amber" label={stackU > 0.5 ? 'acquire' : 'acquire conn'} size={lerp(30, small > 0.5 ? 26 : 30, small)} />
          <Box r={lr(STRIP_B, layer(2), stackU)} tone="green" label={stackU > 0.5 ? 'release' : 'register release'} size={small > 0.5 ? 26 : 30} />
          {v('useL') > 0 &&
            (() => {
              const r = layer(1);
              const g = smooth(v('useL'));
              const rr = { x: r.x, y: r.y + (r.h * (1 - g)) / 2, w: r.w, h: r.h * g };
              const open = v('useOpen');
              return (
                <Box r={rr} tone="blue" lit={open * (0.6 + 0.4 * wave(t, 1.8))} o={clamp(g * 2)}>
                  <T x={r.x + r.w / 2} y={r.y + r.h / 2 + 11} size={small > 0.5 ? 26 : 30} weight={750} o={(1 - open) * clamp(g * 2 - 1)}>
                    use
                  </T>
                  <T x={r.x + r.w / 2 - (small > 0.5 ? 0 : 40)} y={r.y + r.h / 2 + 12} size={small > 0.5 ? 26 : 34} weight={800} color="#bfe0ff" o={open}>
                    use: interruptible
                  </T>
                  {small < 0.5 && <Switch x={r.x + r.w - 70} y={r.y + r.h / 2} on={1} o={open * (1 - small * 2)} />}
                </Box>
              );
            })()}
          {/* the gap and the bolt */}
          {stackU < 1 && (
            <g opacity={1 - stackU}>
              <line x1={GAP_X - 30} y1={225} x2={GAP_X + 30} y2={225} stroke="#8da2be" strokeWidth={3} strokeDasharray="5 6" />
              <path d={`M${GAP_X + 22},217 l12,8 l-12,8`} fill="none" stroke="#8da2be" strokeWidth={3} />
            </g>
          )}
          <Bolt x={GAP_X} y={lerp(90, 222, smooth(clamp(v('bolt') * 1.4)))} o={v('bolt')} />
          <T x={GAP_X} y={352} size={30} weight={750} color={bright('red')} o={v('gapLbl')}>
            gap: interrupt here = leak
          </T>
          {/* the conn pill drops out */}
          {(() => {
            const d = smooth(v('drop'));
            const x = lerp(STRIP_A.x + STRIP_A.w - 70, 470, d);
            const y = lerp(STRIP_A.y + STRIP_A.h + 30, 470, d);
            const o = v('pillO') * (1 - stackU);
            if (o <= 0.002) return null;
            return (
              <g transform={`translate(${x},${y}) rotate(${22 * d})`} opacity={o}>
                <rect x={-62} y={-24} width={124} height={48} rx={24} fill={mix('#3a2a14', '#141b28', d)} stroke={mix('#f8cd72', '#6b7890', d)} strokeWidth={2.5} strokeDasharray={d > 0.5 ? '7 6' : undefined} />
                <T x={0} y={9} size={26} weight={750} color={mix('#f8cd72', DIM, d)}>
                  conn
                </T>
              </g>
            );
          })()}
          <T x={640} y={lerp(100, 86, clamp(lg))} size={34} mono weight={700} o={v('aurName')}>
            Effect.acquireUseRelease
          </T>
          {/* the shield: one plate over the whole sandwich, then the middle lifts off */}
          {v('mask') > 0 &&
            (() => {
              const m = smooth(v('mask'));
              const sp = v('split');
              const a = layer(0);
              const b = layer(1);
              const cR = layer(2);
              const whole: R = { x: a.x, y: a.y, w: a.w, h: cR.y + cR.h - a.y };
              const drop = (1 - m) * -60;
              const lift = smooth(sp);
              return (
                <g transform={`translate(0,${drop})`}>
                  <Plate r={whole} o={m * (1 - clamp(sp * 4))} pad={10} />
                  <Plate r={a} o={m * clamp(sp * 4)} />
                  <Plate r={cR} o={m * clamp(sp * 4)} />
                  <g transform={`translate(${lift * 40},${-lift * 70})`}>
                    <Plate r={b} o={m * clamp(sp * 4) * (1 - lift)} />
                  </g>
                </g>
              );
            })()}
          {/* line 4 labels */}
          {v('notLbl') > 0 && (
            <g opacity={v('notLbl')}>
              <T x={60} y={300} size={28} weight={750} anchor="start" color={bright('teal')}>
                acquire, release:
              </T>
              <T x={60} y={336} size={28} weight={750} anchor="start" color={bright('teal')}>
                not interruptible
              </T>
            </g>
          )}
          {v('asym') > 0 &&
            (() => {
              const a = layer(0);
              const cR = layer(2);
              const ax = 1120;
              const d = v('asymArr');
              return (
                <g opacity={v('asym')}>
                  <T x={ax} y={332} size={32} weight={800}>
                    asymmetry
                  </T>
                  <path d={`M${ax},296 Q${ax},${a.y + a.h / 2} ${a.x + a.w + 16},${a.y + a.h / 2}`} fill="none" stroke={INK} strokeWidth={3} strokeDasharray={300} strokeDashoffset={300 * (1 - d)} />
                  <path d={`M${ax},352 Q${ax},${cR.y + cR.h / 2} ${cR.x + cR.w + 16},${cR.y + cR.h / 2}`} fill="none" stroke={INK} strokeWidth={3} strokeDasharray={300} strokeDashoffset={300 * (1 - d)} />
                  {d > 0.95 && (
                    <g fill={INK}>
                      <path d={`M${a.x + a.w + 10},${a.y + a.h / 2} l16,-9 l0,18 Z`} />
                      <path d={`M${cR.x + cR.w + 10},${cR.y + cR.h / 2} l16,-9 l0,18 Z`} />
                    </g>
                  )}
                </g>
              );
            })()}
          {/* line 5: each acquisition flies into the scope */}
          {NAMES.map((n, i) => {
            const u = v(`acq${i}`);
            if (u <= 0 || u >= 1) return null;
            const a = layer(0);
            const from: [number, number] = [a.x + a.w / 2, a.y + a.h / 2];
            const to: [number, number] = [SCOPE.x + 200, rowY(i) + ROW_H / 2];
            const [x, y] = qbez(from, [(from[0] + to[0]) / 2, from[1] - 90], to, smooth(u));
            return (
              <g key={n} opacity={clamp(u * 5) * (1 - clamp((u - 0.85) / 0.15))}>
                <rect x={x - 62} y={y - 24} width={124} height={48} rx={24} fill="#3a2a14" stroke="#f8cd72" strokeWidth={2.5} />
                <T x={x} y={y + 9} size={26} weight={750} color="#f8cd72">
                  {n}
                </T>
              </g>
            );
          })}
        </g>
      )}

      {/* ══════════ lines 5–9: the scope panel ══════════ */}
      {scopeO > 0 && (
        <g opacity={scopeO}>
          {(() => {
            const u = smooth(v('scope'));
            const h = SCOPE.h * lerp(0.2, 1, u);
            return (
              <g>
                <MachinePanel id={ID} x={SCOPE.x} y={SCOPE.y} w={SCOPE.w} h={h} glow={0} />
                <T x={SCOPE.x + SCOPE.w / 2} y={SCOPE.y + 56} size={32} weight={800} o={v('scopeTitle') * (1 - v('short'))}>
                  scope = list of cleanups
                </T>
                <T x={SCOPE.x + SCOPE.w / 2} y={SCOPE.y + 56} size={32} weight={800} o={v('short')}>
                  scope
                </T>
              </g>
            );
          })()}
          {NAMES.map((n, i) => {
            const landed = clamp((v(`acq${i}`) - 0.85) / 0.15);
            if (landed <= 0) return null;
            const y = rowY(i);
            const x = SCOPE.x + 26;
            const w = SCOPE.w - 52;
            const ord = v(`ord${i}`);
            let text = `release ${n}`;
            let g = 0;
            let r = 0;
            let plate = 0;
            if (r9 < 0.5) {
              g = v(`done${i}`);
              plate = v(`plate${i}`);
              if (g > 0.5) text = [`conn: 3rd`, `file: 2nd`, `lock: released 1st`][i];
            } else if (rp < 0.5) {
              g = v(`ok9_${i}`);
            } else {
              g = i === 2 ? v('lockG2') : i === 0 ? v('connG2') : 0;
              r = i === 1 ? v('fileR') : 0;
              if (r > 0.5) text = 'file: release failed';
            }
            const fill = mix(mix('#141b28', '#14402f', g), '#4a1418', r);
            const stroke = r > 0.5 ? '#ff8086' : mix('#5b6b85', '#74e8b4', g);
            return (
              <g key={n} opacity={landed * (1 - clamp((lid - 0.5) * 4))}>
                <rect x={x} y={y} width={w} height={ROW_H} rx={16} fill={fill} stroke={stroke} strokeWidth={2.5} />
                {ord > 0 && <circle cx={x + 36} cy={y + ROW_H / 2} r={30} fill="#f8cd72" opacity={0.3 * ord} />}
                <circle cx={x + 36} cy={y + ROW_H / 2} r={20} fill="#0b0f17" stroke={mix('#8da2be', '#f8cd72', ord)} strokeWidth={2.5} />
                <T x={x + 36} y={y + ROW_H / 2 + 9} size={24} weight={800} color={mix(INK, '#f8cd72', ord)}>
                  {String(i + 1)}
                </T>
                <T x={x + 72} y={y + ROW_H / 2 + 9} size={26} mono weight={600} anchor="start">
                  {text}
                </T>
                <Tick x={x + w - 34} y={y + ROW_H / 2} r={13} p={g} />
                <Cross x={x + w - 34} y={y + ROW_H / 2} r={12} p={r} w={6} />
                <Eye x={x + w - 86} y={y + ROW_H / 2} o={v('eyes') * (1 - v('replay') * 0.6)} />
                <Plate r={{ x, y, w, h: ROW_H }} o={plate} pad={6} />
              </g>
            );
          })}
          <T x={SCOPE.x + SCOPE.w / 2} y={SCOPE.y + SCOPE.h - 22} size={24} color={DIM} o={v('exLbl')}>
            {v('fileR') > 0.5 && rp > 0.5 ? 'made-up names · an example failure' : 'made-up names, an example'}
          </T>
          {/* the lid: the scope closing */}
          {lid > 0 && (
            <g>
              <rect x={SCOPE.x + 6} y={SCOPE.y + 86} width={SCOPE.w - 12} height={(SCOPE.h - 92) * lid} rx={18} fill="#1d2534" stroke="#c4cedc" strokeWidth={3} />
              <line x1={SCOPE.x + 30} x2={SCOPE.x + SCOPE.w - 30} y1={SCOPE.y + 86 + (SCOPE.h - 92) * lid - 16} y2={SCOPE.y + 86 + (SCOPE.h - 92) * lid - 16} stroke="#8da2be" strokeWidth={3} opacity={lid} />
              <T x={SCOPE.x + SCOPE.w / 2} y={SCOPE.y + 86 + ((SCOPE.h - 92) * lid) / 2 + 14} size={40} weight={800} o={clamp((lid - 0.6) / 0.4)}>
                closed
              </T>
            </g>
          )}
        </g>
      )}

      {/* ══════════ lines 6–8: the column with the scoped frame ══════════ */}
      {v('col6') > 0 && (
        <g opacity={v('col6')}>
          <Column id={ID} x={COL6.x} y={COL6.y} w={COL6.w} h={COL6.h} />
          <Slot x={SLOT6.x} y={SLOT6.y} w={SLOT6.w} h={SLOT6.h} solid={v('work')} color={v('strike') > 0.9 ? '#ff8086' : '#8da2be'} />
          <T x={SLOT6.x + 20} y={SLOT6.y + SLOT6.h - 18} size={22} anchor="start" color={DIM} o={1 - v('work')}>
            current
          </T>
          {/* the scoped frame and its cord to the scope */}
          {v('cord') > 0 && (
            <path
              d={`M${C6X + 190},${SCOPED_Y} C 560,${SCOPED_Y} 560,${SCOPE.y + 200} ${SCOPE.x},${SCOPE.y + 200}`}
              fill="none"
              stroke="#c4cedc"
              strokeWidth={2.5}
              strokeDasharray={`${360 * v('cord')} 400`}
            />
          )}
          <FrameTab
            x={C6X}
            y={lerp(SCOPED_Y - 40, SCOPED_Y, smooth(v('scoped')))}
            w={380}
            h={62}
            tone="gray"
            name="Effect.scoped: OnExit"
            size={25}
            okDot
            errDot
            o={v('scoped')}
            lit={Math.max(v('scopedGlow'), v('scopedLit'), lid * 0.6)}
            okLit={Math.max(v('scopedLit'), bump(v('x0'), 0.15, 0.45))}
            errLit={Math.max(v('scopedLit'), bump(v('x1'), 0.15, 0.45), bump(v('x2'), 0.15, 0.45), clamp(tokUp * 3 - 2))}
          />
          {/* line 7: the use frame */}
          {v('useF') > 0 &&
            (() => {
              const off = smooth(v('useOff'));
              return (
                <g>
                  <FrameTab x={C6X + off * 300} y={USE_Y - off * 40} w={380} h={62} tone="blue" name="use" okDot errDot={false} o={v('useF') * (1 - off)} />
                  <Cross x={C6X + 150 + off * 300} y={USE_Y - off * 40} r={20} p={clamp(off * 3)} o={1 - off} />
                </g>
              );
            })()}
          {/* the slot's card: work, then the interrupt */}
          {(() => {
            const st = v('strike');
            const away = clamp(tokUp * 2);
            return (
              <g opacity={1 - away}>
                <Card evalRow={false} id={ID} x={C6X} y={SLOT6.y + SLOT6.h / 2} w={360} h={84} tone="amber" op="use: the work" o={v('work') * (1 - clamp((st - 0.85) / 0.15))} glow={0.25 * wave(t, 1.2) * v('work')} />
                {st > 0 && (() => {
                  const [x, y] = qbez([F2[0], F2[1] + 40], [F2[0] - 40, SLOT6.y - 60], [C6X, SLOT6.y + SLOT6.h / 2], smooth(st));
                  return <Card evalRow={false} id={ID} x={x} y={y} w={360} h={84} s={lerp(0.75, 1, smooth(st))} tone="red" op="Interrupt" arg="by: fiber 2" opSize={28} argSize={24} glow={0.3} />;
                })()}
              </g>
            );
          })()}
          {/* line 6: three exits cross the scoped frame */}
          {(['success', 'failure', 'interrupt'] as const).map((kind, i) => {
            const u = v(`x${i}`);
            if (u <= 0 || u >= 1) return null;
            const p = climb(u, SLOT6.y + SLOT6.h / 2, 30);
            return <ExitToken key={kind} id={ID} x={C6X} y={p.y} r={50} kind={kind} label={['Success', 'Failure', 'Interrupt'][i]} o={p.o} />;
          })}
          <T x={COL6.x} y={70} size={30} weight={750} anchor="start" o={v('scopedLbl')}>
            scoped = one OnExit frame
          </T>
          <T x={SCOPE.x + SCOPE.w / 2} y={70} size={30} weight={750}>
            <tspan opacity={v('ce0')}>any exit → </tspan>
            <tspan opacity={v('ce1')}>scope closes</tspan>
          </T>
          <T x={COL6.x} y={70} size={26} anchor="start" color={DIM} o={v('runLbl')}>
            an example run
          </T>
        </g>
      )}
      <Chip x={F2[0]} y={F2[1]} name="fiber 2" o={v('f2') * g9} />

      {/* the exit token, lines 7–9 */}
      {tokO > 0 && (
        <g opacity={tokO}>
          <ExitToken id={ID} x={tokXY[0]} y={tokXY[1]} r={tokR} kind="interrupt" label="Exit" />
          {failed && <circle cx={tokXY[0] + tokR * 0.75} cy={tokXY[1] - tokR * 0.75} r={16} fill="#d6202b" stroke="#ff8086" strokeWidth={2.5} />}
          {tok9 <= 0 ? (
            <T x={tokXY[0] + tokR + 14} y={tokXY[1] + 9} size={24} weight={700} anchor="start" o={(1 - v('sameLbl')) * clamp(tokUp * 2 - 1) * (1 - hand)}>
              Interrupt · by fiber 2
            </T>
          ) : (
            <T x={tokXY[0]} y={tokXY[1] + tokR + 44} size={28} weight={750} color={failed ? '#ff8086' : INK} o={tok9}>
              {failed ? 'Interrupt + failure: file' : 'Interrupt · by fiber 2'}
            </T>
          )}
        </g>
      )}
      <T x={F2[0] + 30} y={70} size={28} weight={750} o={v('sameLbl') * g9}>
        same exit: Interrupt · by fiber 2
      </T>

      {/* ══════════ line 9 ══════════ */}
      {g9 > 0 && (
        <g opacity={g9}>
          {/* copies of the exit float to each finalizer; the original stays */}
          {NAMES.map((n, i) => {
            const u = clamp((v('ghost') - i * 0.15) / 0.7);
            if (u <= 0 || u >= 1) return null;
            const to: [number, number] = [SCOPE.x + SCOPE.w - 112, rowY(i) + ROW_H / 2];
            const [x, y] = qbez(TOK9, [(TOK9[0] + to[0]) / 2, TOK9[1] - 120], to, smooth(u));
            return <ExitToken key={n} id={ID} x={x} y={y} r={28} kind="interrupt" o={0.55 * Math.sin(u * Math.PI)} />;
          })}
          <T x={TOK9[0]} y={TOK9[1] + 70 + 92} size={26} color="#74e8b4" weight={700} o={v('okLbl')}>
            succeeds: exit unchanged
          </T>
          {v('ftag') > 0 && v('ftag') < 1 && (() => {
            const from: [number, number] = [SCOPE.x + 200, rowY(1) + ROW_H / 2];
            const to: [number, number] = [TOK9[0] + 52, TOK9[1] - 52];
            const [x, y] = qbez(from, [(from[0] + to[0]) / 2, 120], to, smooth(v('ftag')));
            return (
              <g opacity={1 - clamp((v('ftag') - 0.85) / 0.15)}>
                <rect x={x - 86} y={y - 22} width={172} height={44} rx={22} fill="#4a1418" stroke="#ff8086" strokeWidth={2.5} />
                <T x={x} y={y + 8} size={22} weight={750} color="#ff8086">
                  failure: file
                </T>
              </g>
            );
          })()}
          <T x={TOK9[0]} y={TOK9[1] + 70 + 92} size={26} weight={700} o={v('othersLbl')}>
            the others still run
          </T>
        </g>
      )}

      {/* ══════════ line 10: the whole book ══════════ */}
      {nest > 0 && (
        <g>
          {/* the lane */}
          {v('loopLbl') > 0 && (
            <g opacity={v('loopLbl')}>
              <rect x={80} y={428} width={1120} height={60} rx={30} fill="#141a24" stroke="#4b5563" strokeWidth={2.5} />
              <g opacity={v('budLbl')}>
              <rect x={560} y={446} width={340} height={24} rx={12} fill="#0b0f17" stroke="#6b7890" strokeWidth={1.5} />
              <rect x={560} y={446} width={340 * v('bud')} height={24} rx={12} fill="#e0a030" />
              <T x={916} y={472} size={36} mono weight={800} anchor="start" color="#f8cd72">
                2048
              </T>
              </g>
              <T x={110} y={467} size={26} weight={700} anchor="start">
                <tspan opacity={v('loopLbl')}>a loop and a stack, </tspan>
                <tspan opacity={v('budLbl')}>a budget</tspan>
              </T>
            </g>
          )}
          {/* the fiber around the program */}
          <MachinePanel id={ID} x={400} y={92} w={490} h={316} o={v('fiber')} />
          <Wheel x={420} y={116} w={318} h={272} r={30} phase={t * 0.25} draw={v('loop')} o={v('fiber')} />
          {v('stk') > 0 && (
            <g opacity={v('stk')}>
              <rect x={776} y={130} width={88} height={250} rx={14} fill="#080b12" stroke="#5b6b85" strokeWidth={2} />
              {(['blue', 'blue', 'violet'] as const).map((tn, i) => (
                <rect key={i} x={786} y={340 - i * 40} width={68} height={28} rx={8} fill={mix(base(tn), '#0b0f17', 0.4)} stroke={bright(tn)} strokeWidth={2} />
              ))}
            </g>
          )}
          {(
            [
              { x: 434, y: 132, w: 290, h: 238, tone: 'violet' },
              { x: 452, y: 168, w: 254, h: 184, tone: 'blue' },
              { x: 470, y: 204, w: 218, h: 130, tone: 'blue' },
              { x: 488, y: 240, w: 182, h: 76, tone: 'green' },
            ] as const
          ).map((r, k) => {
            const o = clamp(nest * 4 - (3 - k));
            if (o <= 0) return null;
            return (
              <g key={k} opacity={o}>
                <rect x={r.x} y={r.y + 5} width={r.w} height={r.h} rx={16} fill={deep(r.tone)} />
                <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={16} fill={`url(#${ID}-wrap-${r.tone})`} stroke={bright(r.tone)} strokeWidth={2.5} />
              </g>
            );
          })}
          <T x={640} y={64} size={30} weight={750} o={v('progLbl')}>
            a program is data
          </T>
          {/* interruption is a failure */}
          {v('fail') > 0 && (
            <g opacity={v('fail')}>
              <Card evalRow={false} id={ID} x={215} y={300} w={240} h={96} tone="red" op="Failure" opSize={32} glow={0.3} />
            </g>
          )}
          <Shield id={ID} x={83} y={372} w={264} h={196} drop={v('shield10')} />
          <T x={215} y={104} size={28} weight={750} color="#ff8086" o={v('failLbl')}>
            interruption
          </T>
          <T x={215} y={138} size={28} weight={750} color="#ff8086" o={v('failLbl')}>
            is a failure
          </T>
          {/* the scope closes */}
          {v('scope10') > 0 && (
            <g opacity={v('scope10')}>
              <MachinePanel id={ID} x={935} y={170} w={260} h={220} />
              {[0, 1, 2].map((i) => (
                <g key={i}>
                  <rect x={955} y={192 + i * 62} width={220} height={46} rx={12} fill={mix('#141b28', '#14402f', v('ticks10'))} stroke={mix('#5b6b85', '#74e8b4', v('ticks10'))} strokeWidth={2} />
                  <Tick x={1065} y={215 + i * 62} r={12} p={clamp(v('ticks10') * 3 - (2 - i))} />
                </g>
              ))}
              {v('lid10') > 0 && <rect x={941} y={176} width={248} height={208 * v('lid10')} rx={16} fill="#1d2534" stroke="#c4cedc" strokeWidth={3} />}
              <T x={1065} y={292} size={32} weight={800} o={clamp((v('lid10') - 0.6) / 0.4)}>
                closed
              </T>
            </g>
          )}
          <T x={1065} y={104} size={28} weight={750} color="#74e8b4" o={v('finLbl')}>
            finalizers run when
          </T>
          <T x={1065} y={138} size={28} weight={750} color="#74e8b4" o={v('finLbl')}>
            their scope closes
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
