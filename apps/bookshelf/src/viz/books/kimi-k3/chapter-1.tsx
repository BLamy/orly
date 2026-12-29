// A Million Tokens Deep, chapter 1: the everyone-with-everyone square folds into one amber state S riding a tape of
// tokens; one chunk opens into a decay tile whose rescaling overflows, the gate gets a floor at −5, sixteen tokens
// add up to −80 inside BF16, the orange diagonal turns amber and is stamped across every causal tile, and it all
// becomes a stack of three amber delta layers under one violet global layer.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_LIT,
  AMBER_TEXT,
  CastDefs,
  DIM,
  Example,
  GREEN,
  INK,
  ORANGE,
  RED,
  RED_TEXT,
  SOFT,
  Slab,
  StateDisc,
  Strike,
  TOKEN,
  Token,
  Txt,
  VIOLET,
  VIOLET_LIT,
  blip,
  clamp01,
  lerp,
  mix,
  qbez,
  qpartial,
  rgba,
  slabAt,
  span,
  stag,
  ui,
  win,
} from './cast';
import type { P } from './cast';

const voice = voiceTrack(recording);
const UID = 'kimi-k3-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tMillion = voice.on(0, 'million-token');
const tEvery = voice.on(0, 'every position');
const tCompare = voice.on(0, 'compare');
const tEveryOther = voice.on(0, 'every other');
const tSweepEnd = voice.after(0, 'other position') - 0.3;

const tKimi = voice.at(1);
const tCarries = voice.on(1, 'carries');
const tRecurrent = voice.on(1, 'recurrent state');
const tForgets = voice.on(1, 'forgets');
const tWrites = voice.on(1, 'writes');
const tReads = voice.on(1, 'reads');

const tAcross = voice.on(2, 'across chunks');
const tChunks = voice.on(2, 'chunks');
const tHop1 = voice.on(2, 'state');
const tHop2 = voice.on(2, 'recurrent');
const tInside = voice.on(2, 'every token');

const t3 = voice.at(3);
const tMult = [voice.on(3, 'multiplying'), voice.on(3, 'many'), voice.on(3, 'retention'), voice.on(3, 'factors')];
const tRetention = voice.on(3, 'retention');
const tRecip = voice.on(3, 'reciprocal');
const tMore = voice.after(3, 'rescaling') + 0.1;
const tExplode = voice.on(3, 'explode');
const tFinite = voice.on(3, 'finite');

const t4 = voice.at(4);
const tChanges = voice.on(4, 'changes the gate');
const tGate = voice.on(4, 'gate');
const tLogDecay = voice.on(4, 'log-decay');
const tNegFive = voice.on(4, 'negative five');
const tFalling = voice.on(4, 'falling');

const t5 = voice.at(5);
const tSixteen = voice.on(5, 'sixteen-token');
const tBound5 = voice.on(5, 'bound');
const tRescale5 = voice.on(5, 'rescaling');
const tBF16 = voice.on(5, 'BF16');
const tDynamic = voice.on(5, 'dynamic range');

const t6 = voice.at(6);
const tOrange = voice.on(6, 'orange');
const tSpecial = voice.on(6, 'diagonal');
const tDisappears = voice.on(6, 'disappears');
const tEveryTile = voice.on(6, 'every causal tile');
const tCausal = voice.on(6, 'causal');
const tDense = voice.on(6, 'dense');
const tTensor = voice.on(6, 'tensor core');

const t7 = voice.at(7);
const tK = [voice.on(7, 'three'), voice.on(7, 'delta-attention'), voice.on(7, 'layers')];
const tOneGlobal = voice.on(7, 'one global');
const tGlobal = voice.on(7, 'global');
const tReconnects = voice.on(7, 'reconnects');
const tDistant7 = voice.on(7, 'distant');

const t8 = voice.at(8);
const tFavors = voice.on(8, 'favors recent');
const tFourth = voice.on(8, 'fourth');
const tCompares8 = voice.on(8, 'compares');
const tReach = voice.on(8, 'distant content');

// ── L0: the square ─────────────────────────────────────────────────────────
const N = 18;
const C = 22;
const SQX = 192;
const SQY = 120;
const cellC = (i: number): number => SQY + i * C + C / 2; // row centre (y)
const cellX = (j: number): number => SQX + j * C + C / 2; // column centre (x)

// ── L1/L2: the tape ────────────────────────────────────────────────────────
const TAPE_Y = 172;
const TOK = 38;
const tapeX = (j: number, gap: number) => 640 + (j - 8.5) * 52 + (Math.floor(j / 6) - 1) * 44 * gap;
const DISC_Y = 338;
const DISC_R = 72;
const discStartX = tapeX(2, 0);
const CURRENT = 8; // the token whose forget / write / read we watch
const chunkC = [640 - 6 * 52 - 44, 640, 640 + 6 * 52 + 44];

// ── L3: the decay tile ─────────────────────────────────────────────────────
const TL = { x: 120, y: 152, c: 58, n: 6 };
const tileCells: { r: number; c: number }[] = [];
for (let r = 0; r < TL.n; r++) for (let c = 0; c <= r; c++) tileCells.push({ r, c });
const BOX = { x: 600, y: 452, w: 480, h: 46 }; // the range a finite number can hold, on a log scale
const LOG_PX = BOX.w / 88.7; // BF16's largest value is about e^88.7

// ── L4: the gate plot ──────────────────────────────────────────────────────
const sx = (z: number) => 200 + (z + 6) * 50;
const sy = (g: number) => 150 - g * 43.75;
const softplus = (z: number) => Math.log1p(Math.exp(z));
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const ZS = Array.from({ length: 161 }, (_, i) => -6 + (16 * i) / 160);
const OLD_G = ZS.map((z) => -softplus(z));
const NEW_G = ZS.map((z) => -5 * sigmoid(z));
const curvePath = (gs: number[], upto = 1) => {
  const n = Math.max(2, Math.round(gs.length * upto));
  return gs
    .slice(0, n)
    .map((g, i) => `${i ? 'L' : 'M'} ${sx(ZS[i]).toFixed(1)} ${sy(g).toFixed(1)}`)
    .join(' ');
};
const OLD_PATH = curvePath(OLD_G);
const FLOOR_Y = sy(-5);

// ── L5: sixteen tokens, −5 each ────────────────────────────────────────────
const U = 11; // px per unit of log-decay
const ZERO_X = 1120;
const STRIP_Y = 150;
const stripX = (k: number) => ZERO_X - 80 * U + k * 5 * U + 2.5 * U;
const NUM_Y = 222;
const BF = { x: ZERO_X - 88.7 * U, y: 366, w: 88.7 * U, h: 50 };

// ── L6: the tile and the causal tiles ──────────────────────────────────────
const BT = { x: 180, y: 108, c: 22 }; // 16 × 16 tile
const bigCells: { r: number; c: number }[] = [];
for (let r = 0; r < 16; r++) for (let c = 0; c <= r; c++) bigCells.push({ r, c });
const TS = 92; // a small tile
const TG = 100; // its pitch
const smallTiles: { r: number; c: number }[] = [];
for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) if (r || c) smallTiles.push({ r, c });
const stairs = (() => {
  const s = TS / 16;
  const pts: string[] = ['0,0'];
  for (let k = 1; k <= 16; k++) pts.push(`${k * s},${(k - 1) * s}`, `${k * s},${k * s}`);
  pts.push(`0,${TS}`);
  return pts.join(' ');
})();

// ── L7/L8: the stack ───────────────────────────────────────────────────────
const SX = 150;
const SW = 520;
const SD = 64;
const SK = 90;
const K_Y = [410, 320, 230];
const G_Y = 110;
const FACE_TOK = 13;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const out: ReactElement[] = [];

  // ═══ L0 the square, and its fold into S ═══════════════════════════════════
  const fold = (d: number) => win(T, tKimi + 0.1 + d, 0.9, ease.move);
  if (T < tKimi + 1.8) {
    const tokIn = win(T, 0, 1.1, ease.linear);
    const sweep = win(T, tEvery, tSweepEnd - tEvery, ease.linear);
    const wave = sweep * (2 * N + 3);
    const cells: ReactElement[] = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const dist = Math.hypot(cellX(j) - discStartX, cellC(i) - DISC_Y) / 900;
        const f = fold(dist * 0.6);
        if (f >= 1) continue;
        const lit = clamp01((wave - i - j) / 3);
        const front = lit > 0 && lit < 1 ? 1 - Math.abs(lit - 0.5) * 2 : 0;
        const shimmer = 0.86 + 0.14 * Math.sin(T * 1.7 + (i * 7 + j * 3) * 0.41);
        const size = lerp(4, C - 4, lit) * (1 - f);
        const x = lerp(cellX(j), discStartX, f);
        const y = lerp(cellC(i), DISC_Y, f);
        const col = mix('#4a4232', mix(AMBER, AMBER_LIT, shimmer - 0.6), lit);
        cells.push(
          <rect
            key={`c${i}-${j}`}
            x={x - size / 2}
            y={y - size / 2}
            width={size}
            height={size}
            rx={size * 0.2}
            fill={front > 0.2 ? mix(col, '#fff6d8', front * 0.7) : col}
            opacity={tokIn * (1 - f * 0.5)}
          />,
        );
      }
    }
    out.push(<g key="sq">{cells}</g>);
    // left column of tokens folds in with the square
    for (let i = 0; i < N; i++) {
      const f = fold(0.05 + i * 0.01);
      const o = stag(tokIn, i, N, 4) * (1 - f);
      out.push(
        <Token key={`lt${i}`} uid={UID} x={lerp(SQX - 22, discStartX, f)} y={lerp(cellC(i), DISC_Y, f)} size={14 * (1 - f * 0.7)} opacity={o} />,
      );
    }
    // right: the numbers
    const o0 = 1 - win(T, tKimi, 0.5, ease.move);
    out.push(
      <g key="l0txt" opacity={o0}>

        <Txt x={900} y={292} size={34} color={SOFT} opacity={win(T, tCompare, 0.5)}>
          1,000,000 × 1,000,000
        </Txt>
        <Txt x={900} y={388} size={96} color={AMBER_TEXT} weight={800} opacity={win(T, tEveryOther, 0.5)}>
          = 10¹² pairs
        </Txt>
        <Example x={900} y={468} opacity={win(T, tEvery, 0.6)}>
          a sketch: a few cells stand in for a million
        </Example>
      </g>,
    );
  }

  {
    const mv = win(T, tKimi, 1.0, ease.move);
    const o = win(T, tMillion, 0.5) * (1 - win(T, tAcross - 0.3, 0.4, ease.move));
    if (o > 0.01)
      out.push(
        <Txt key="mil" x={lerp(900, 640, mv)} y={lerp(200, 96, mv)} size={lerp(40, 28, mv)} color={TOKEN} weight={700} opacity={o}>
          1,000,000 tokens
        </Txt>,
      );
  }

  // ═══ L1–L2 the tape and the state S ═══════════════════════════════════════
  const gap = win(T, tAcross, 0.9, ease.move);
  const tapeOut = win(T, t3, 0.6, ease.move);
  // hops of S along the tape
  const hp = clamp01((T - tCarries) / (0.37 * 6)) * 6;
  const hopI = Math.min(6, Math.floor(hp));
  const hopF = hp >= 6 ? 0 : ease.move(hp - hopI);
  const curTok = 2 + hopI + hopF;
  if (T >= tKimi && T < t3 + 1.4) {
    const tokMove = win(T, tKimi, 1.2, ease.move);
    const resetTint = win(T, tAcross, 0.5);
    for (let j = 0; j < N; j++) {
      const inMiddle = j >= 6 && j < 12;
      // L3: the middle chunk flies to the top of the decay tile
      const toTile = inMiddle ? win(T, t3, 1.0, ease.move) : 0;
      const k = j - 6;
      const x0 = lerp(cellX(j), tapeX(j, 0), tokMove);
      const xa = lerp(x0, tapeX(j, 1), gap);
      const x = lerp(xa, TL.x + k * TL.c + TL.c / 2, toTile);
      const y = lerp(lerp(SQY - 22, TAPE_Y, tokMove), TL.y - 26, toTile);
      const size = lerp(lerp(14, TOK, tokMove), 30, toTile);
      const processed = (j < curTok ? 1 : 0) * (1 - resetTint);
      const flash = inMiddle ? span(T, tInside, t3, 0.25, 0.5) : 0;
      const current = j === CURRENT ? span(T, tForgets - 0.1, tAcross, 0.3, 0.4) : 0;
      const col = mix(TOKEN, AMBER_LIT, Math.max(processed * 0.45, flash * 0.85));
      out.push(
        <Token
          key={`tp${j}`}
          uid={UID}
          x={x}
          y={y}
          size={size}
          color={processed > 0 || flash > 0 ? col : undefined}
          lit={Math.max(current, flash)}
          opacity={inMiddle ? 1 - win(T, t4, 0.5, ease.move) : 1 - tapeOut}
        />,
      );
    }
  }
  // chunk boxes, baton arrows, chunk labels
  if (T >= tAcross && T < t3 + 1) {
    const o = 1 - tapeOut;
    const draw = win(T, tAcross, 0.8, ease.draw);
    chunkC.forEach((cx, c) => {
      const per = 2 * (330 + 66);
      out.push(
        <rect
          key={`ck${c}`}
          x={cx - 165}
          y={TAPE_Y - 33}
          width={330}
          height={66}
          rx={12}
          fill={c === 1 ? rgba(AMBER_LIT, 0.08 * span(T, tInside, t3, 0.3, 0.5)) : 'none'}
          stroke={SOFT}
          strokeWidth={2.5}
          strokeDasharray={per}
          strokeDashoffset={per * (1 - draw)}
          opacity={o}
        />,
      );
    });
    // the baton's path
    const arcs: [number, number, number][] = [
      [chunkC[0], chunkC[1], tHop1],
      [chunkC[1], chunkC[2], tHop2],
    ];
    arcs.forEach(([a, b, t], i) => {
      const u = win(T, t, 0.7, ease.move);
      if (u <= 0) return;
      const A: P = [a + 52, 312];
      const B: P = [b - 52, 312];
      const Cc: P = [(a + b) / 2, 372];
      const tip = qbez(A, Cc, B, u);
      out.push(
        <g key={`ba${i}`} opacity={o}>
          <path d={qpartial(A, Cc, B, u)} fill="none" stroke={AMBER_LIT} strokeWidth={4} strokeDasharray="10 8" strokeLinecap="round" />
          {u > 0.95 && <polygon points={`${tip[0]},${tip[1]} ${tip[0] - 16},${tip[1] - 2} ${tip[0] - 8},${tip[1] + 12}`} fill={AMBER_LIT} />}
        </g>,
      );
    });
    out.push(
      <g key="l2txt" opacity={o}>
        <Txt x={640} y={96} size={26} color={SOFT} weight={500} opacity={win(T, tChunks, 0.5)}>
          chunk = a block of tokens done together
        </Txt>
        <Txt x={640} y={420} size={28} color={AMBER_TEXT} opacity={win(T, tHop1, 0.5)}>
          chunk → chunk: in order
        </Txt>
        <Txt x={640} y={246} size={28} color={INK} weight={700} opacity={win(T, tInside, 0.4)}>
          inside a chunk: all at once
        </Txt>
      </g>,
    );
  }
  // the disc S
  if (T >= tKimi + 0.7 && T < t3 + 1) {
    const form = win(T, tKimi + 0.8, 0.7, ease.pop);
    let x = discStartX + 52 * (hopI + hopF);
    let y = DISC_Y - 16 * Math.sin(Math.PI * hopF);
    let r = DISC_R * form;
    // L2: shrink and carry it chunk to chunk
    const toC0 = win(T, tAcross, 0.8, ease.move);
    const h1 = win(T, tHop1, 0.7, ease.move);
    const h2 = win(T, tHop2, 0.7, ease.move);
    if (toC0 > 0) {
      const cx = lerp(lerp(chunkC[0], chunkC[1], h1), chunkC[2], h2);
      const hopLift = 22 * (Math.sin(Math.PI * h1) + Math.sin(Math.PI * h2));
      x = lerp(x, cx, toC0);
      y = lerp(y, 312, toC0) - hopLift;
      r = lerp(r, 40, toC0);
    }
    const keep = 1 - 0.5 * win(T, tForgets, 0.7, ease.move) + 0.5 * win(T, tWrites + 0.45, 0.8, ease.move);
    const breathe = 0.85 + 0.15 * Math.sin(T * 2.1);
    out.push(
      <StateDisc key="S" uid={UID} x={x} y={y} r={r} keep={keep} glow={breathe} opacity={(1 - tapeOut) * win(T, tKimi + 0.7, 0.4)} />,
    );
    // what was written: a cream ring inside
    const wrote = span(T, tWrites + 0.4, tAcross, 0.6, 0.4);
    if (wrote > 0.01) out.push(<circle key="wr" cx={x} cy={y} r={r * 0.58} fill="none" stroke={TOKEN} strokeWidth={5} opacity={wrote * 0.9} />);
    // the label
    out.push(
      <Txt key="Sl" x={x} y={DISC_Y + DISC_R + 36} size={28} color={AMBER_TEXT} opacity={span(T, tRecurrent, tAcross, 0.5, 0.4)}>
        state S = a fixed-size memory
      </Txt>,
    );
  }
  // L1 forget / write / read
  if (T >= tForgets - 0.2 && T < tAcross + 0.6) {
    const o = 1 - win(T, tAcross, 0.5, ease.move);
    const dx = tapeX(CURRENT, 0);
    const steps: [string, number][] = [
      ['1  forget: keep a fraction', tForgets],
      ['2  write', tWrites],
      ['3  read', tReads],
    ];
    const active = T >= tReads ? 2 : T >= tWrites ? 1 : 0;
    steps.forEach(([label, t], i) => {
      out.push(
        <Txt key={`st${i}`} x={520} y={290 + i * 52} size={30} anchor="end" color={i === active ? AMBER_TEXT : SOFT} weight={i === active ? 700 : 600} opacity={o * win(T, t, 0.4)}>
          {label}
        </Txt>,
      );
    });
    // write: a cream streak from the token down into S
    const wDraw = win(T, tWrites, 0.5, ease.draw);
    const wOut = win(T, tReads + 0.3, 0.6, ease.move);
    if (wDraw > 0 && wOut < 1) {
      const y0 = TAPE_Y + TOK / 2 + 4;
      const y1 = DISC_Y - DISC_R - 4;
      const dots: ReactElement[] = [];
      for (let k = 0; k < 5; k++) {
        const ph = (T * 1.6 + k / 5) % 1;
        dots.push(<circle key={k} cx={dx} cy={lerp(y0, y1, ph)} r={6} fill="#fffaf0" opacity={Math.sin(Math.PI * ph)} />);
      }
      out.push(
        <g key="wst" opacity={o * (1 - wOut)}>
          <line x1={dx} y1={y0} x2={dx} y2={lerp(y0, y1, wDraw)} stroke={TOKEN} strokeWidth={12} strokeLinecap="round" opacity={0.35} />
          <line x1={dx} y1={y0} x2={dx} y2={lerp(y0, y1, wDraw)} stroke={TOKEN} strokeWidth={4} strokeLinecap="round" />
          {dots}
        </g>,
      );
    }
    // read: an output leaves S
    const rDraw = win(T, tReads, 0.55, ease.draw);
    if (rDraw > 0) {
      const x0 = dx + DISC_R + 8;
      const x1 = x0 + 110 * rDraw;
      out.push(
        <g key="rd" opacity={o}>
          <line x1={x0} y1={DISC_Y} x2={x1} y2={DISC_Y} stroke={AMBER_LIT} strokeWidth={5} strokeLinecap="round" />
          <polygon points={`${x1 + 10},${DISC_Y} ${x1 - 6},${DISC_Y - 10} ${x1 - 6},${DISC_Y + 10}`} fill={AMBER_LIT} />
          <Token uid={UID} x={x0 + 150} y={DISC_Y} size={34} opacity={win(T, tReads + 0.4, 0.4)} lit={0.6} />
          <Txt x={x0 + 150} y={DISC_Y + 46} size={24} color={SOFT} opacity={win(T, tReads + 0.4, 0.4)}>
            output
          </Txt>
        </g>,
      );
    }
  }

  // ═══ L3 the decay tile and the overflow ═══════════════════════════════════
  if (T >= t3 && T < t4 + 0.8) {
    const o = 1 - win(T, t4, 0.35, ease.move);
    const grow = win(T, t3 + 0.3, 0.9, ease.linear);
    const rec = win(T, tRecip, 0.8, ease.move);
    const boom = win(T, tExplode, 0.6, ease.enter);
    const bandT = [0, tMult[0], tMult[1], tMult[2], tMult[3], tMult[3]];
    const cells = tileCells.map(({ r, c }) => {
      const d = r - c;
      const g = stag(grow, r, TL.n, 2);
      if (g <= 0) return null;
      const m = d === 0 ? 0 : win(T, bandT[d], 0.45, ease.move);
      const b = lerp(1, Math.pow(0.5, d), m);
      let fill = mix('#2a1f05', AMBER_LIT, b);
      const redness = rec * Math.min(1, d / 4);
      fill = mix(fill, RED, redness);
      const x = TL.x + c * TL.c;
      const y = TL.y + r * TL.c;
      const pulse = d >= 4 ? blip(T, tExplode + (d - 4) * 0.15, 0.7) : 0;
      const sz = (TL.c - 6) * g * (1 + 0.12 * pulse);
      return (
        <rect
          key={`tc${r}-${c}`}
          x={x + TL.c / 2 - sz / 2}
          y={y + TL.c / 2 - sz / 2}
          width={sz}
          height={sz}
          rx={8}
          fill={fill}
          stroke={d >= 4 && boom > 0 ? RED : 'none'}
          strokeWidth={3}
        />
      );
    });
    out.push(
      <g key="tile" opacity={o}>
        {boom > 0 && <circle cx={TL.x + 40} cy={TL.y + TL.c * 5.5} r={150} fill={`url(#${UID}-rhalo)`} opacity={boom * (0.7 + 0.3 * Math.sin(T * 5))} />}
        {cells}
      </g>,
    );
    // the numbers
    const parts: [string, number][] = [
      ['Γ = 0.1', tMult[0]],
      [' × 0.1', tMult[1]],
      [' × 0.1', tMult[2]],
      [' = 0.001', tMult[3]],
    ];
    const overflowLen = BOX.w * 1.3;
    const barLen = lerp(6.9 * LOG_PX, overflowLen, win(T, tExplode + 0.1, 1.0, ease.enter));
    const over = barLen > BOX.w;
    out.push(
      <g key="l3txt" opacity={o}>
        <Txt x={600} y={142} size={26} anchor="start" color={SOFT} weight={500} opacity={win(T, tRetention, 0.5)}>
          retention = old state kept per step
        </Txt>
        <text x={600} y={206} fontSize={42} fontWeight={700} fontFamily={ui} fill={INK} dominantBaseline="middle">
          {parts.map(([p, t], i) => (
            <tspan key={i} fillOpacity={win(T, t, 0.35)} fill={i === 3 ? AMBER_TEXT : INK}>
              {p}
            </tspan>
          ))}
        </text>
        <Example x={600} y={248} anchor="start" opacity={win(T, tMult[0], 0.5)} />
        <Txt x={600} y={308} size={48} anchor="start" weight={800} opacity={win(T, tRecip, 0.5)}>
          1 ÷ Γ = 1,000
        </Txt>
        <Txt x={600} y={356} size={26} anchor="start" color={SOFT} weight={500} opacity={win(T, tMore, 0.5) * (1 - boom)}>
          … and more steps, more
        </Txt>
        <Txt x={600} y={358} size={30} anchor="start" color={RED_TEXT} weight={700} opacity={boom}>
          39 steps of × 0.1: 10³⁹
        </Txt>
      </g>,
    );
    if (T >= tExplode) {
      const bo = win(T, tExplode, 0.3);
      const stamp = win(T, tExplode + 0.75, 0.35, ease.pop);
      out.push(
        <g key="box" opacity={o * bo}>
          <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx={8} fill="rgba(255,255,255,0.04)" stroke={SOFT} strokeWidth={2.5} />
          <rect
            x={BOX.x + 4}
            y={BOX.y + 8}
            width={Math.min(barLen, 1222 - BOX.x - 4)}
            height={BOX.h - 16}
            rx={5}
            fill={over ? RED : AMBER_LIT}
            stroke={over ? '#ffb3b5' : 'none'}
            strokeWidth={2}
          />
          <Txt x={BOX.x} y={BOX.y - 26} size={24} anchor="start" color={SOFT} weight={500} opacity={win(T, tFinite, 0.4)}>
            finite precision: BF16 stops near 3.4 × 10³⁸
          </Txt>
          {stamp > 0 && (
            <g transform={`translate(${BOX.x + BOX.w / 2 + 40}, ${BOX.y + BOX.h / 2 + 30}) rotate(-7) scale(${0.6 + 0.4 * stamp})`} opacity={stamp}>
              <rect x={-150} y={-34} width={300} height={68} rx={8} fill="rgba(20,6,8,0.85)" stroke={RED} strokeWidth={4} />
              <text x={0} y={3} fontSize={44} fontWeight={900} fill={RED_TEXT} textAnchor="middle" dominantBaseline="middle" fontFamily={ui} letterSpacing={3}>
                OVERFLOW
              </text>
            </g>
          )}
        </g>,
      );
    }
  }

  // ═══ L4 the gate plot ═════════════════════════════════════════════════════
  if (T >= t4 && T < t5 + 1) {
    const o = 1 - win(T, t5, 0.5, ease.move);
    const ax = win(T, t4 + 0.3, 0.5);
    const oldDraw = win(T, t4 + 0.35, 0.9, ease.draw);
    const morph = win(T, tChanges, 1.4, ease.move);
    const floor = win(T, tChanges + 1.0, 0.8, ease.draw);
    const newPath = curvePath(ZS.map((_, i) => lerp(OLD_G[i], NEW_G[i], morph)) as number[]);
    // markers that keep it alive: one rolls onto the floor, one falls off the old curve
    const ph = ((T - tChanges) / 4.5) % 1;
    const zm = -5 + 15 * ph;
    const gm = -5 * sigmoid(zm);
    const zo = -5 + 13.5 * (((T - t4) / 4.5) % 1);
    const go = -softplus(zo);
    out.push(
      <g key="plot" opacity={o}>
        <defs>
          <clipPath id={`${UID}-plot`}>
            <rect x={190} y={135} width={820} height={372} />
          </clipPath>
        </defs>
        <line x1={200} y1={140} x2={200} y2={505} stroke={DIM} strokeWidth={2} opacity={ax} />
        <line x1={200} y1={150} x2={1010} y2={150} stroke={DIM} strokeWidth={2} opacity={ax} />
        <Txt x={186} y={150} size={24} anchor="end" color={SOFT} opacity={ax}>
          0
        </Txt>
        <Txt x={1005} y={126} size={22} anchor="end" color={DIM} weight={500} opacity={ax}>
          gate input →
        </Txt>
        <Txt x={212} y={118} size={28} anchor="start" color={INK} opacity={win(T, tLogDecay, 0.4)}>
          log-decay g
        </Txt>
        <g clipPath={`url(#${UID}-plot)`}>
          <path d={OLD_PATH} fill="none" stroke={RED} strokeWidth={4} strokeDasharray={1400} strokeDashoffset={1400 * (1 - oldDraw)} opacity={0.9} />
          {oldDraw >= 1 && <circle cx={sx(zo)} cy={sy(go)} r={7} fill={RED_TEXT} />}
          {floor > 0 && (
            <line x1={200} y1={FLOOR_Y} x2={200 + 800 * floor} y2={FLOOR_Y} stroke={AMBER_LIT} strokeWidth={3} strokeDasharray="12 9" opacity={0.85} />
          )}
          {morph > 0 && (
            <>
              <path d={newPath} fill="none" stroke={rgba(AMBER_LIT, 0.25)} strokeWidth={16} strokeLinecap="round" />
              <path d={newPath} fill="none" stroke={AMBER_LIT} strokeWidth={6} strokeLinecap="round" />
            </>
          )}
          {morph >= 1 && <circle cx={sx(zm)} cy={sy(gm)} r={9} fill="#fff3c4" />}
        </g>
        {/* the old curve leaves the frame */}
        {oldDraw >= 1 && (
          <polygon
            points={`${sx(8.05)},${528} ${sx(8.05) - 11},${510} ${sx(8.05) + 11},${510}`}
            fill={RED}
            opacity={0.6 + 0.4 * win(T, tFalling, 0.3)}
          />
        )}
        <text x={850} y={478} fontSize={28} fontWeight={700} fontFamily={ui} textAnchor="end" dominantBaseline="middle" fill={RED_TEXT} opacity={win(T, t4 + 0.9, 0.4)}>
          old
          <tspan fillOpacity={win(T, tFalling, 0.4)}>: falls without bound</tspan>
        </text>
        <Txt x={600} y={92} size={26} color={SOFT} weight={500} opacity={win(T, tGate, 0.5)}>
          gate = how much old state is kept
        </Txt>
        <Txt x={1110} y={300} size={26} color={AMBER_TEXT} opacity={win(T, tNegFive, 0.4)}>
          new: floor at
        </Txt>
        <Txt x={1110} y={372} size={104} color={AMBER_TEXT} weight={800} opacity={win(T, tNegFive, 0.4, ease.pop)}>
          −5
        </Txt>
      </g>,
    );
  }

  // ═══ L5 sixteen tokens add up to −80, inside BF16 ═════════════════════════
  if (T >= t5 && T < t6 + 1.6) {
    const fromFloor = win(T, t5, 0.9, ease.move);
    const litP = win(T, tSixteen, 1.6, ease.linear);
    const toDiag = win(T, t6, 1.1, ease.move);
    const orange = win(T, tOrange, 0.4);
    const amberBack = (k: number) => win(T, tDisappears + k * 0.05, 0.4);
    const cells: ReactElement[] = [];
    for (let k = 0; k < 16; k++) {
      const lit = stag(litP, 15 - k, 16, 1.2);
      const x = lerp(lerp(200 + (k + 0.5) * 50, stripX(k), fromFloor), BT.x + k * BT.c + BT.c / 2, toDiag);
      const y = lerp(lerp(FLOOR_Y, STRIP_Y, fromFloor), BT.y + k * BT.c + BT.c / 2, toDiag);
      const sz = lerp(lerp(8, 48, fromFloor), BT.c - 3, toDiag);
      const base = mix('#3a2a06', AMBER_LIT, Math.max(lit, toDiag));
      const col = mix(mix(base, ORANGE, orange), AMBER_LIT, amberBack(k));
      const pulse = blip(T, tDense, 0.8) * 0; // the diagonal pulses with its tile later
      cells.push(
        <rect key={`s${k}`} x={x - sz / 2} y={y - sz / 2} width={sz} height={sz} rx={sz * 0.18 + pulse} fill={col} stroke={lit > 0 || toDiag > 0 ? 'none' : AMBER} strokeWidth={2} />,
      );
      const lo = lit * (1 - win(T, tBound5, 0.5)) * (1 - toDiag);
      if (lo > 0.01)
        cells.push(
          <Txt key={`sv${k}`} x={x} y={y + 1} size={22} color="#2a1a00" weight={800} opacity={lo}>
            −5
          </Txt>,
        );
    }
    // the diagonal stays with the big tile after it lands; drawn here until the big tile takes it over
    if (T < tEveryTile) out.push(<g key="strip">{cells}</g>);

    const o = 1 - win(T, t6, 0.5, ease.move);
    const sum = litP * 16;
    const barW = Math.min(16, sum) * 5 * U;
    const numO = 1 - win(T, tBF16 - 0.3, 0.5, ease.move);
    const drop = win(T, tRescale5, 0.8, ease.move);
    const barY = lerp(NUM_Y - 9, BF.y + 10, drop);
    const barH = lerp(18, BF.h - 20, drop);
    const boxO = win(T, tBF16, 0.5);
    const done = litP >= 1;
    out.push(
      <g key="l5" opacity={o}>
        <g opacity={numO * win(T, tSixteen, 0.3)}>
          <line x1={ZERO_X - 80 * U} y1={NUM_Y} x2={ZERO_X} y2={NUM_Y} stroke={DIM} strokeWidth={2} />
          {Array.from({ length: 17 }, (_, i) => (
            <line key={i} x1={ZERO_X - i * 5 * U} y1={NUM_Y - 6} x2={ZERO_X - i * 5 * U} y2={NUM_Y + 6} stroke={DIM} strokeWidth={i % 16 === 0 ? 3 : 1.5} />
          ))}
          <Txt x={ZERO_X} y={NUM_Y + 32} size={26} color={SOFT}>
            0
          </Txt>
          <Txt x={ZERO_X - 80 * U} y={NUM_Y + 32} size={26} color={AMBER_TEXT} opacity={done ? 1 : 0}>
            −80
          </Txt>
        </g>
        {boxO > 0 && (
          <g opacity={boxO}>
            <rect x={BF.x} y={BF.y} width={BF.w} height={BF.h} rx={10} fill="rgba(52,211,153,0.06)" stroke={GREEN} strokeWidth={3} />
            <Txt x={BF.x} y={BF.y - 24} size={26} anchor="start" color={INK}>
              BF16 = a 16-bit number format
            </Txt>
          </g>
        )}
        {sum > 0 && <rect x={ZERO_X - barW} y={barY} width={barW} height={barH} rx={4} fill={AMBER_LIT} />}
        <Txt x={ZERO_X - 40 * U} y={BF.y + BF.h / 2 + 1} size={30} weight={800} color="#2a1a00" opacity={win(T, tRescale5 + 0.5, 0.4)}>
          1 ÷ Γ  &lt;  e⁸⁰
        </Txt>
        <Txt x={680} y={300} size={46} weight={800} color={AMBER_TEXT} opacity={done ? win(T, tSixteen + 1.6, 0.4) : 0}>
          16 × (−5) = −80
        </Txt>
        {T >= tDynamic && (
          <g opacity={win(T, tDynamic, 0.5)}>
            <line x1={BF.x + 8} y1={BF.y + BF.h + 22} x2={BF.x + BF.w - 8} y2={BF.y + BF.h + 22} stroke={GREEN} strokeWidth={2.5} />
            <polygon points={`${BF.x},${BF.y + BF.h + 22} ${BF.x + 14},${BF.y + BF.h + 15} ${BF.x + 14},${BF.y + BF.h + 29}`} fill={GREEN} />
            <polygon points={`${BF.x + BF.w},${BF.y + BF.h + 22} ${BF.x + BF.w - 14},${BF.y + BF.h + 15} ${BF.x + BF.w - 14},${BF.y + BF.h + 29}`} fill={GREEN} />
            <Txt x={(BF.x + BF.x + BF.w) / 2} y={BF.y + BF.h + 52} size={26} color={SOFT} weight={500}>
              dynamic range = its biggest to smallest
            </Txt>
          </g>
        )}
      </g>,
    );
  }

  // ═══ L6 the orange diagonal goes, every tile the same ═════════════════════
  if (T >= t6 && T < t7 + 1) {
    const grow = win(T, t6 + 0.4, 1.0, ease.linear);
    const shrink = win(T, tEveryTile, 1.0, ease.move);
    const k = lerp(1, TS / (16 * BT.c), shrink);
    const collapse = win(T, t7, 0.7, ease.move);
    const amberBack = (i: number) => win(T, tDisappears + i * 0.05, 0.4);
    const pulseAt = (r: number, c: number) => blip(T, tDense + (r + c) * 0.1, 0.7);
    const cells = bigCells.map(({ r, c }) => {
      if (r === c) {
        if (T < tEveryTile) return null; // the strip is still drawing these
        return <rect key={`b${r}-${c}`} x={BT.x + c * BT.c + 1.5} y={BT.y + r * BT.c + 1.5} width={BT.c - 3} height={BT.c - 3} rx={3} fill={mix(ORANGE, AMBER_LIT, amberBack(r))} />;
      }
      const g = stag(grow, r, 16, 3);
      if (g <= 0) return null;
      const sz = (BT.c - 3) * g;
      return (
        <rect
          key={`b${r}-${c}`}
          x={BT.x + c * BT.c + BT.c / 2 - sz / 2}
          y={BT.y + r * BT.c + BT.c / 2 - sz / 2}
          width={sz}
          height={sz}
          rx={3}
          fill={mix(AMBER, AMBER_LIT, 0.35 + 0.15 * Math.sin(T * 1.4 + (r - c) * 0.5))}
        />
      );
    });
    const p0 = pulseAt(0, 0);
    // L7: the whole block matrix squashes down into the first delta slab
    const sqz = `translate(${lerp(0, SX + SK / 2 - BT.x, collapse)}, ${lerp(0, K_Y[0] + SD / 2 - BT.y - 196 * 0.12, collapse)}) translate(${BT.x}, ${BT.y}) scale(${lerp(1, 1.3, collapse)}, ${lerp(1, 0.12, collapse)}) translate(${-BT.x}, ${-BT.y})`;
    out.push(
      <g key="sqz" transform={sqz}>
        <g key="bigtile" opacity={1 - collapse} transform={`translate(${BT.x}, ${BT.y}) scale(${k * (1 + 0.06 * p0)}) translate(${-BT.x}, ${-BT.y})`}>
          {cells}
        </g>
      </g>,
    );
    // stamped tiles
    const tStamp = Math.max(tCausal, tEveryTile + 0.85);
    if (T >= tStamp) {
      smallTiles.forEach(({ r, c }, i) => {
        const st = win(T, tStamp + i * 0.09, 0.45, ease.pop);
        if (st <= 0) return;
        const x = BT.x + c * TG;
        const y = BT.y + r * TG;
        const sc = (1.3 - 0.3 * st) * (1 + 0.07 * pulseAt(r, c));
        const glow = pulseAt(r, c);
        out.push(
          <g key={`st${i}`} opacity={st * (1 - collapse)} transform={`${sqz} translate(${x + TS / 2}, ${y + TS / 2}) scale(${sc}) translate(${-TS / 2}, ${-TS / 2})`}>
            {r === c ? (
              <polygon points={stairs} fill={`url(#${UID}-cells)`} />
            ) : (
              <rect x={0} y={0} width={TS} height={TS} fill={`url(#${UID}-cells)`} />
            )}
            {glow > 0.01 && <rect x={-4} y={-4} width={TS + 8} height={TS + 8} rx={6} fill="none" stroke="#fff3c4" strokeWidth={3} opacity={glow} />}
          </g>,
        );
      });
    }
    const tagO = win(T, tSpecial, 0.4) * (1 - win(T, tEveryTile, 0.5, ease.move));
    out.push(
      <g key="l6txt" opacity={1 - collapse}>
        <Txt x={590} y={200} size={30} anchor="start" color={ORANGE} weight={700} opacity={tagO}>
          orange diagonal = slow special path
        </Txt>
        {tagO > 0 && <Strike x1={584} y1={202} x2={1110} y2={202} u={win(T, tDisappears, 0.5, ease.draw)} />}
        <Txt x={BT.x} y={BT.y - 26} size={24} anchor="start" color={SOFT} weight={600} opacity={win(T, t6 + 0.6, 0.4) * (1 - win(T, tEveryTile, 0.4, ease.move))}>
          one 16-token tile
        </Txt>
        <Txt x={640} y={250} size={32} anchor="start" color={AMBER_TEXT} weight={700} opacity={win(T, tCausal, 0.4)}>
          after: every tile the same
        </Txt>
        <Txt x={640} y={318} size={28} anchor="start" color={SOFT} opacity={win(T, tTensor, 0.4)}>
          Tensor Core = multiplies whole blocks
        </Txt>
      </g>,
    );
  }

  // ═══ L7–L8 the stack ══════════════════════════════════════════════════════
  if (T >= t7) {
    const favors = win(T, tFavors, 1.0, ease.move);
    const three = span(T, t8, D + 1, 0.6);
    const kDrop = tK.map((t) => win(T, t, 0.6, ease.enter));
    const gDrop = win(T, tOneGlobal, 0.7, ease.pop);
    const slabs: ReactElement[] = [];
    // bottom to top, so the upper slabs sit in front of the lower slabs' back edges
    for (let k = 0; k < 3; k++) {
      const u = kDrop[k];
      if (u <= 0) continue;
      const y = K_Y[k] - 46 * (1 - u);
      const toks: ReactElement[] = [];
      for (let i = 0; i < FACE_TOK; i++) {
        const uu = 0.05 + (0.9 * i) / (FACE_TOK - 1);
        const [px, py] = slabAt(SX, y, SW, SD, SK, uu, 0.5);
        const ph = (T * 0.32 + k * 0.29) % 1; // the state travelling forward
        const near = Math.max(0, 1 - Math.abs(uu - ph) * 6);
        const flat = 0.6 + 0.35 * near;
        const recent = 0.12 + 0.88 * Math.pow(i / (FACE_TOK - 1), 1.6) + 0.2 * near;
        const b = clamp01(lerp(flat, recent, favors));
        toks.push(<rect key={i} x={px - 11} y={py - 11} width={22} height={22} rx={5} fill={mix('#4a3a12', '#fff0b8', b)} />);
      }
      slabs.push(
        <g key={`k${k}`} opacity={u}>
          {three > 0 && <ellipse cx={SX + SK / 2 + SW / 2} cy={y + SD / 2} rx={SW * 0.62} ry={70} fill={`url(#${UID}-halo)`} opacity={three * 0.55} />}
          <Slab x={SX} y={y} w={SW} d={SD} h={14} skew={SK} top="#2e2408" edge="#6b4e00" stroke={mix(AMBER, AMBER_LIT, three)}>
            {toks}
          </Slab>
        </g>,
      );
    }
    // the global slab with its full square
    if (gDrop > 0) {
      const y = G_Y - 80 * (1 - gDrop);
      const fillAll = win(T, tCompares8, 1.6, ease.linear);
      const lightG = win(T, tFourth, 0.6);
      const grid: ReactElement[] = [];
      const n = 8;
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const p = (uu: number, vv: number) => slabAt(SX, y, SW, SD, SK, 0.03 + 0.94 * uu, 0.06 + 0.88 * vv);
          const q = [p(b / n + 0.006, a / n + 0.02), p((b + 1) / n - 0.006, a / n + 0.02), p((b + 1) / n - 0.006, (a + 1) / n - 0.02), p(b / n + 0.006, (a + 1) / n - 0.02)];
          const wave = clamp01((fillAll * (2 * n + 2) - a - b) / 2);
          const front = wave > 0 && wave < 1 ? 1 : 0;
          grid.push(
            <polygon
              key={`g${a}-${b}`}
              points={q.map((pt) => pt.join(',')).join(' ')}
              fill={mix('#3a3184', front ? '#ffffff' : VIOLET_LIT, Math.max(0.35, wave))}
              opacity={0.85}
            />,
          );
        }
      }
      slabs.push(
        <g key="G" opacity={gDrop}>
          <ellipse cx={SX + SK / 2 + SW / 2} cy={y + SD / 2} rx={SW * 0.65} ry={90} fill={`url(#${UID}-vhalo)`} opacity={0.5 + 0.5 * lightG} />
          <Slab x={SX} y={y} w={SW} d={SD} h={26} skew={SK} top="#1d1840" edge="#3b3290" stroke={VIOLET_LIT}>
            {grid}
          </Slab>
        </g>,
      );
    }
    // the block matrix collapses into the first slab
    out.push(<g key="stack">{slabs}</g>);

    // the reconnecting arc: newest → oldest
    const arc = (t: number, until: number) => {
      const u = win(T, t, 1.1, ease.draw);
      const gone = win(T, until, 0.5, ease.move);
      if (u <= 0 || gone >= 1) return null;
      const A = slabAt(SX, G_Y, SW, SD, SK, 0.95, 0.3);
      const B = slabAt(SX, G_Y, SW, SD, SK, 0.05, 0.3);
      const Cc: P = [(A[0] + B[0]) / 2, -18];
      const tip = qbez(A, Cc, B, u);
      return (
        <g key={`arc${t}`} opacity={1 - gone}>
          <path d={qpartial(A, Cc, B, u)} fill="none" stroke={rgba(VIOLET_LIT, 0.3)} strokeWidth={14} strokeLinecap="round" />
          <path d={qpartial(A, Cc, B, u)} fill="none" stroke={VIOLET_LIT} strokeWidth={5} strokeLinecap="round" />
          <circle cx={tip[0]} cy={tip[1]} r={9} fill="#ffffff" />
          <circle cx={A[0]} cy={A[1]} r={7} fill={VIOLET_LIT} />
        </g>
      );
    };
    out.push(arc(tReconnects, t8) ?? <g key="a1" />);
    out.push(arc(tReach, D + 5) ?? <g key="a2" />);

    // labels
    const kLabel = win(T, tK[2], 0.4);
    const braceO = kLabel;
    const tally = span(T, tDistant7, t8 + 0.3, 0.5, 0.5);
    const swap = win(T, t8, 0.5, ease.move);
    const bx = SX + SW + SK + 26;
    out.push(
      <g key="l7txt">
        {braceO > 0 && (
          <path
            d={`M ${bx} ${K_Y[2]} q 14 0 14 16 L ${bx + 14} ${(K_Y[2] + K_Y[0] + SD + 14) / 2 - 14} q 0 14 14 14 q -14 0 -14 14 L ${bx + 14} ${K_Y[0] + SD + 14 - 16} q 0 16 -14 16`}
            fill="none"
            stroke={AMBER_LIT}
            strokeWidth={3}
            opacity={braceO}
          />
        )}
        <Txt x={bx + 42} y={(K_Y[2] + K_Y[0] + SD + 14) / 2} size={34} anchor="start" color={AMBER_TEXT} weight={700} opacity={kLabel * (1 - swap)}>
          3 delta
        </Txt>
        <Txt x={bx + 42} y={(K_Y[2] + K_Y[0] + SD + 14) / 2 - 20} size={30} anchor="start" color={AMBER_TEXT} weight={700} opacity={swap}>
          3 of 4: a state each,
        </Txt>
        <Txt x={bx + 42} y={(K_Y[2] + K_Y[0] + SD + 14) / 2 + 20} size={30} anchor="start" color={AMBER_TEXT} weight={700} opacity={win(T, tFavors, 0.4)}>
          favors recent
        </Txt>
        <Txt x={bx + 4} y={G_Y + 26} size={34} anchor="start" color={VIOLET_LIT} weight={700} opacity={win(T, tGlobal, 0.4) * (1 - win(T, tCompares8, 0.4, ease.move))}>
          1 global
        </Txt>
        <Txt x={bx + 4} y={G_Y + 64} size={26} anchor="start" color={SOFT} opacity={win(T, tGlobal + 0.3, 0.4) * (1 - win(T, tCompares8, 0.4, ease.move))}>
          = Gated MLA
        </Txt>
        <Txt x={bx + 4} y={G_Y + 40} size={30} anchor="start" color={VIOLET_LIT} weight={700} opacity={win(T, tCompares8, 0.4)}>
          1 of 4: compares everything
        </Txt>
        <Txt x={bx - 10} y={62} size={26} anchor="start" color={INK} opacity={win(T, tReach, 0.5)}>
          far-back content: still reachable
        </Txt>
        <g opacity={tally}>
          <Txt x={1060} y={252} size={26} color={SOFT}>
            69 delta + 24 global
          </Txt>
          <Txt x={1060} y={306} size={56} weight={800} color={INK}>
            = 93 layers
          </Txt>
        </g>
        <Txt x={SX - 8} y={K_Y[0] + SD + 40} size={22} anchor="start" color={DIM} weight={500} opacity={favors}>
          oldest
        </Txt>
        <Txt x={SX + SW - 4} y={K_Y[0] + SD + 40} size={22} anchor="end" color={AMBER_TEXT} weight={600} opacity={favors}>
          newest
        </Txt>
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-cells`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={0.0625} height={0.0625}>
          <rect x={0.007} y={0.007} width={0.0485} height={0.0485} rx={0.008} fill={AMBER_LIT} opacity={0.85} />
        </pattern>
      </defs>
      {out}
    </g>
  );
}

export const vizScene = () => scene;
