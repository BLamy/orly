// The Event, chapter 1: one big event card grows its seven fields, is squeezed into one line, hashed into a real
// 16 by 16 digest that flies home into its empty id slot, and is signed.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { hexToBits, sha256Hex } from '../../primitives/sha256';
import recording from './chapter-1.voice.json';
import {
  AMBER, CARD_H, CARD_PAD, CARD_ROW, CARD_VAL_X, CARD_W, CONTENT, CREATED_AT, CardDefs, Check, DIM, E_REF,
  EmptySlot, EventCard, GREEN, GridDefs, DigestGrid, FONT, ID, ID_BITS, INK, KeyBlock, Label, MONO, ORANGE, PUBKEY,
  P_REF, PubPoint, SIG, SKY, SKY_HI, Struck, Val, breathe, clamp, lerp, rowMid, rowY, serialize, short,
  smooth, stag,
} from './cast';

const voice = voiceTrack(recording);
const ID_ = 'nips-the-event-1';

// ───────────────────────── data, worked out once ─────────────────────────

/** the edit: one letter changes case, r (0x72) → R (0x52), exactly one bit */
const EDITED = 'GM nostR';
const ID2 = sha256Hex(serialize(EDITED));
const ID2_BITS = hexToBits(ID2);
const DIFF = ID_BITS.map((b, i) => b !== ID2_BITS[i]);
const FLIPPED = DIFF.filter(Boolean).length;

type Pose = { x: number; y: number; k: number };
const P0: Pose = { x: 310, y: 100, k: 1 };
const P2: Pose = { x: 110, y: 100, k: 1 };
const P3: Pose = { x: 90, y: 40, k: 0.78 };
const P6: Pose = { x: 330, y: 92, k: 0.9 };
const P7: Pose = { x: 200, y: 150, k: 0.9 };

// the tags row chips, in card units
const CHIP_Y = rowMid(4);
const CHIPS = [
  { key: 'e', text: `e ${E_REF.slice(0, 4)}…`, x: CARD_VAL_X, w: 140 },
  { key: 'p', text: `p ${P_REF.slice(0, 4)}…`, x: CARD_VAL_X + 156, w: 140 },
];
const GHOST = { x: 900, y: 118, w: 300, h: 120 };
const PERSON = { x: 1050, y: 372 };

// the serialization strip
const STRIP_FS = 22;
const CW = STRIP_FS * 0.6;
const CELLS = ['0', `"${short(PUBKEY)}"`, String(CREATED_AT), '1', `[["e","${E_REF.slice(0, 4)}…"],["p","${P_REF.slice(0, 4)}…"]]`, `"${CONTENT}"`];
const SRC_ROW = [-1, 1, 2, 3, 4, 5]; // which card row each cell comes from
const PAD = 12;
const GAP = 24;
const STRIP_Y = 470;
const openW = CELLS.reduce((a, c) => a + c.length * CW + PAD * 2, 0) + GAP * 5;
const OPEN_X0 = 640 - openW / 2;
const CELL_BOX: { x: number; w: number; tx: number }[] = [];
{
  let x = OPEN_X0;
  for (const c of CELLS) {
    const w = c.length * CW + PAD * 2;
    CELL_BOX.push({ x, w, tx: x + PAD });
    x += w + GAP;
  }
}
const SQUEEZED = `[${CELLS.join(',')}]`;
const SQ_X0 = 640 - (SQUEEZED.length * CW) / 2;
/** index in SQUEEZED where each cell starts, and the brackets and commas */
const CELL_J: number[] = [];
{
  let j = 1;
  for (const c of CELLS) {
    CELL_J.push(j);
    j += c.length + 1;
  }
}
const PUNCT = new Set([0, SQUEEZED.length - 1, ...CELL_J.slice(1).map((j) => j - 1)]);
/** squeezed text start of each cell */
const CELL_SQ: number[] = [];
{
  let at = 1;
  for (const c of CELLS) {
    CELL_SQ.push(SQ_X0 + at * CW);
    at += c.length + 1;
  }
}
// where each squeezed character lands in the grid (any cell, the same every time)
const GRID = { x: 790, y: 50, cell: 24 };
const POUR_TARGET = Array.from(SQUEEZED, (_, j) => {
  const cell = (j * 97 + 31) % 256;
  return { x: GRID.x + (cell % 16) * GRID.cell + GRID.cell / 2, y: GRID.y + Math.floor(cell / 16) * GRID.cell + GRID.cell / 2 };
});
const HEX_LINES = [ID.slice(0, 32), ID.slice(32)];
const HEX_FS = 20;

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const on = voice.on;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const pose = tl.channel<Pose>('pose', P0);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: three kinds of thing fold into one event card
  const crowd = ch('crowd');
  tl.tween(crowd, 1, { at: 0, dur: 0.9, ease: ease.enter });
  tl.tween(crowd, 0, { at: on(0, 'every'), dur: 1.6, ease: ease.move });
  const minis = ch('minis');
  tl.tween(minis, 1, { at: on(0, 'every') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(minis, 2, { at: on(0, 'profile') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(minis, 3, { at: on(0, 'reaction') - 0.05, dur: 0.6, ease: ease.enter });
  const fold = ch('fold');
  tl.tween(fold, 1, { at: on(0, 'event') - 0.15, dur: 1.0, ease: ease.move });
  const rowsP = ch('rowsP');
  tl.tween(rowsP, 1, { at: on(0, 'Seven'), dur: 1.8, ease: ease.linear });
  const numbers = ch('numbers');
  tl.tween(numbers, 1, { at: on(0, 'Seven'), dur: 1.8, ease: ease.linear });
  tl.tween(numbers, 0, { at: voice.end(0) + 0.1, dur: 0.5, ease: ease.move });
  const head1 = ch('head1');
  const head2 = ch('head2');
  tl.tween(head1, 1, { at: on(0, 'event'), dur: 0.5, ease: ease.enter });
  tl.tween(head2, 1, { at: on(0, 'Seven'), dur: 0.5, ease: ease.enter });
  tl.tween(head1, 0, { at: voice.end(0) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(head2, 0, { at: voice.end(0) + 0.1, dur: 0.5, ease: ease.move });
  const example = ch('example');
  tl.tween(example, 1, { at: on(0, 'Seven') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 330, k: 1.06 }, { at: on(0, 'This'), dur: voice.end(0) - on(0, 'This') + 0.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(1) - 0.2, dur: 1.0, ease: ease.move });

  // line 1: a pointer walks the rows
  const focus = ch('focus');
  const focusAmt = ch('focusAmt');
  tl.tween(focusAmt, 1, { at: on(1, 'identifier') - 0.1, dur: 0.3, ease: ease.enter });
  const walk: [string, number][] = [['author', 1], ['timestamp', 2], ['kind', 3], ['tags', 4], ['content', 5], ['signature', 6]];
  for (const [w, row] of walk) tl.tween(focus, row, { at: on(1, w) - 0.1, dur: 0.35, ease: ease.move });
  tl.tween(focus, 0, { at: on(1, 'id') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(focusAmt, 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.move });
  const glossTs = ch('glossTs');
  const glossKind = ch('glossKind');
  const glossId = ch('glossId');
  const idPulse = ch('idPulse');
  tl.tween(glossTs, 1, { at: on(1, 'timestamp'), dur: 0.5, ease: ease.enter });
  tl.tween(glossKind, 1, { at: on(1, 'kind'), dur: 0.5, ease: ease.enter });
  tl.tween(glossId, 1, { at: on(1, 'id'), dur: 0.5, ease: ease.enter });
  tl.tween(idPulse, 1, { at: on(1, 'id'), dur: 0.4, ease: ease.enter });
  for (const g of [glossTs, glossKind, glossId]) tl.tween(g, 0, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(idPulse, 0, { at: voice.end(1) + 0.3, dur: 0.6, ease: ease.move });

  // line 2: the tag values leave the document
  tl.tween(pose, P2, { at: voice.at(2), dur: 1.0, ease: ease.move });
  const eLift = ch('eLift');
  const pLift = ch('pLift');
  const become = ch('become');
  const madeUp = ch('madeUp');
  tl.tween(eLift, 1, { at: on(2, 'e') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(madeUp, 1, { at: on(2, 'e'), dur: 0.5, ease: ease.enter });
  tl.tween(pLift, 1, { at: on(2, 'p') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(become, 1, { at: on(2, 'leave'), dur: 0.9, ease: ease.move });
  const back = voice.end(2) + 0.1;
  tl.tween(eLift, 0, { at: back, dur: 0.9, ease: ease.move });
  tl.tween(pLift, 0, { at: back, dur: 0.9, ease: ease.move });
  tl.tween(become, 0, { at: back, dur: 0.5, ease: ease.move });
  tl.tween(madeUp, 0, { at: back, dur: 0.5, ease: ease.move });

  // line 3: six things in a strict order, then no whitespace
  tl.tween(pose, P3, { at: on(3, 'id') - 0.1, dur: 1.2, ease: ease.move });
  const lineup = ch('lineup');
  tl.tween(lineup, 1, { at: on(3, 'lines'), dur: 1.8, ease: ease.linear });
  const cells = ch('cells');
  const cellWords = ['literal', 'pubkey', 'timestamp', 'kind', 'tags', 'content'];
  cellWords.forEach((w, i) => tl.tween(cells, i + 1, { at: on(3, w) - 0.12, dur: 0.75, ease: ease.move }));
  tl.tween(lineup, 0, { at: on(3, 'serialized'), dur: 0.6, ease: ease.move });
  const squeeze = ch('squeeze');
  tl.tween(squeeze, 1, { at: on(3, 'no whitespace') - 0.05, dur: 1.0, ease: ease.move });
  const noSpace = ch('noSpace');
  tl.tween(noSpace, 1, { at: on(3, 'whitespace'), dur: 0.5, ease: ease.enter });

  // line 4: the string pours through SHA-256 into the digest
  const pour = ch('pour');
  tl.tween(pour, 1, { at: on(4, 'goes'), dur: 2.8, ease: ease.linear });
  tl.tween(noSpace, 0, { at: on(4, 'goes'), dur: 0.5, ease: ease.move });
  const gridIn = ch('gridIn');
  tl.tween(gridIn, 1, { at: on(4, 'S') - 0.1, dur: 0.9, ease: ease.enter });
  const rounds = ch('rounds');
  const roundsOp = ch('roundsOp');
  tl.tween(roundsOp, 1, { at: on(4, 'Sixty') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(rounds, 64, { at: on(4, 'Sixty'), dur: on(4, 'two#2') - on(4, 'Sixty'), ease: ease.linear });
  const settle = ch('settle');
  tl.tween(settle, 1, { at: on(4, 'two#2'), dur: 2.0, ease: ease.linear });
  const bitsOp = ch('bitsOp');
  tl.tween(bitsOp, 1, { at: on(4, 'two#2'), dur: 0.4, ease: ease.enter });
  const sweep = ch('sweep');
  tl.tween(sweep, 1, { at: on(4, 'actual'), dur: 1.5, ease: ease.linear });
  const computed = ch('computed');
  tl.tween(computed, 1, { at: on(4, 'computed'), dur: 0.5, ease: ease.enter });

  // line 5: the digest is the id; one flipped bit flips about half
  tl.tween(computed, 0, { at: voice.end(4) + 0.1, dur: 0.4, ease: ease.move });
  const compact = ch('compact');
  tl.tween(compact, 1, { at: voice.at(5), dur: 0.9, ease: ease.move });
  const hexIn = ch('hexIn');
  tl.tween(hexIn, 1, { at: on(5, 'digest'), dur: 0.7, ease: ease.enter });
  const idEq = ch('idEq');
  tl.tween(idEq, 1, { at: on(5, 'id'), dur: 0.4, ease: ease.enter });
  const fly = ch('fly');
  tl.tween(fly, 1, { at: on(5, 'flies') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(idEq, 0, { at: on(5, 'flies'), dur: 0.4, ease: ease.move });
  const flip = ch('flip');
  tl.tween(flip, 1, { at: on(5, 'Flip') - 0.05, dur: 0.4, ease: ease.enter });
  const flipSettle = ch('flipSettle');
  tl.tween(flipSettle, 1, { at: on(5, 'bit'), dur: 0.8, ease: ease.linear });
  const flipCount = ch('flipCount');
  tl.tween(flipCount, 1, { at: on(5, 'bit'), dur: 0.9, ease: ease.move });
  const halfOp = ch('halfOp');
  tl.tween(halfOp, 1, { at: on(5, 'about'), dur: 0.4, ease: ease.enter });
  tl.tween(flip, 0, { at: on(5, 'fingerprints') - 0.05, dur: 0.6, ease: ease.move });
  const outAt = voice.end(5) + 0.15;
  for (const c of [gridIn, roundsOp, bitsOp, flipCount, halfOp]) tl.tween(c, 0, { at: outAt, dur: 0.6, ease: ease.move });
  tl.tween(example, 0, { at: outAt, dur: 0.6, ease: ease.move });

  // line 6: signed with the secret key, checked with the pubkey
  tl.tween(pose, P6, { at: outAt + 0.4, dur: 1.1, ease: ease.move });
  const keyIn = ch('keyIn');
  tl.tween(keyIn, 1, { at: on(6, 'author') - 0.1, dur: 0.6, ease: ease.enter });
  const stroke = ch('stroke');
  tl.tween(stroke, 1, { at: on(6, 'signs') - 0.05, dur: 1.1, ease: ease.draw });
  const sigFill = ch('sigFill');
  tl.tween(sigFill, 1, { at: on(6, 'signs') + 0.4, dur: 1.0, ease: ease.linear });
  const schnorr = ch('schnorr');
  const curveName = ch('curveName');
  tl.tween(schnorr, 1, { at: on(6, 'Schnorr'), dur: 0.5, ease: ease.enter });
  tl.tween(curveName, 1, { at: on(6, 'secp256k1'), dur: 0.5, ease: ease.enter });
  const sigEx = ch('sigEx');
  tl.tween(sigEx, 1, { at: on(6, 'signs') + 1.2, dur: 0.5, ease: ease.enter });
  const pubIn = ch('pubIn');
  tl.tween(pubIn, 1, { at: on(6, 'Anyone') - 0.05, dur: 0.6, ease: ease.enter });
  const checkLine = ch('checkLine');
  tl.tween(checkLine, 1, { at: on(6, 'pubkey'), dur: 0.7, ease: ease.draw });
  const check = ch('check');
  tl.tween(check, 1, { at: on(6, 'check'), dur: 0.6, ease: ease.pop });
  const strikes = ch('strikes');
  tl.tween(strikes, 1, { at: on(6, 'account') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(strikes, 2, { at: on(6, 'server') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(strikes, 3, { at: on(6, 'password') - 0.1, dur: 0.5, ease: ease.enter });
  const identity = ch('identity');
  tl.tween(identity, 1, { at: on(6, 'keypair'), dur: 0.6, ease: ease.enter });
  const out6 = voice.end(6) + 0.15;
  for (const c of [keyIn, stroke, schnorr, curveName, pubIn, checkLine, check, identity]) tl.tween(c, 0, { at: out6, dur: 0.6, ease: ease.move });
  tl.tween(strikes, 0, { at: out6, dur: 0.6, ease: ease.move });

  // line 7: what was said, who said it, and everything built on top
  tl.tween(pose, P7, { at: voice.at(7) - 0.2, dur: 1.2, ease: ease.move });
  const brId = ch('brId');
  const brSig = ch('brSig');
  tl.tween(brId, 1, { at: on(7, 'id') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(brSig, 1, { at: on(7, 'signature') - 0.1, dur: 0.6, ease: ease.enter });
  const layers = ch('layers');
  tl.tween(layers, 3, { at: on(7, 'Every'), dur: on(7, 'top') - on(7, 'Every') + 0.4, ease: ease.linear });
  tl.tween(cam, { x: 660, y: 330, k: 1.04 }, { at: voice.at(7) + 1, dur: 8, ease: ease.move });

  return {
    tl, cam, pose, clock, crowd, minis, fold, rowsP, numbers, head1, head2, example, focus, focusAmt, glossTs, glossKind,
    glossId, idPulse, eLift, pLift, become, madeUp, lineup, cells, squeeze, noSpace, pour, gridIn, rounds, roundsOp,
    settle, bitsOp, sweep, computed, compact, hexIn, idEq, fly, flip, flipSettle, flipCount, halfOp, keyIn, stroke,
    sigFill, schnorr, curveName, sigEx, pubIn, checkLine, check, strikes, identity, brId, brSig, layers,
  };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

/** every event on nostr: a drifting crowd of small cards, the same every time */
const CROWD = (() => {
  const r = mulberry32(11);
  return Array.from({ length: 34 }, () => ({ x: 70 + r() * 1140, y: 70 + r() * 440, s: 0.6 + r() * 0.7, v: (r() - 0.5) * 14, ph: r() * 6 }));
})();

const MINIS = [
  { kind: 'kind 1', name: 'note', x: 150, y: 210 },
  { kind: 'kind 0', name: 'profile', x: 540, y: 170 },
  { kind: 'kind 7', name: 'reaction', x: 930, y: 210 },
];

function Mini({ x, y, u, kind, name, k }: { x: number; y: number; u: number; kind: string; name: string; k: number }) {
  if (u <= 0.01 || k <= 0.02) return null;
  const words = clamp((k - 0.75) * 4);
  return (
    <g transform={`translate(${x + 100},${y + 65}) scale(${k}) translate(-100,-65)`} opacity={clamp(u * 1.6)}>
      <rect x={4} y={8} width={200} height={130} rx={16} fill="#050a14" opacity={0.6} />
      <rect width={200} height={130} rx={16} fill="#122136" stroke={SKY} strokeWidth={2.4} />
      <text x={100} y={58} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill={INK} opacity={words}>
        {name}
      </text>
      <text x={100} y={98} textAnchor="middle" fontFamily={MONO} fontSize={24} fill={SKY} opacity={words}>
        {kind}
      </text>
    </g>
  );
}

function Chip({ x, y, text, opacity = 1, dashed = false, color = SKY }: { x: number; y: number; text: string; opacity?: number; dashed?: boolean; color?: string }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y - 19} width={140} height={38} rx={10} fill={dashed ? 'none' : '#14304a'} stroke={color} strokeWidth={2} strokeDasharray={dashed ? '6 6' : undefined} />
      {!dashed && (
        <text x={x + 12} y={y + 9} fontFamily={MONO} fontSize={24} fill={INK}>
          <tspan fill={color} fontWeight={700}>
            {text[0]}
          </tspan>
          {text.slice(1)}
        </text>
      )}
    </g>
  );
}

const arc = (a: { x: number; y: number }, b: { x: number; y: number }, u: number, lift = 80) => {
  const mx = (a.x + b.x) / 2;
  const my = Math.min(a.y, b.y) - lift;
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * mx + u * u * b.x, y: v * v * a.y + 2 * v * u * my + u * u * b.y };
};

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.clock);
  const pose = s.get(S.pose);
  const at = (ux: number, uy: number) => ({ x: pose.x + ux * pose.k, y: pose.y + uy * pose.k });

  const minis = s.get(S.minis);
  const fold = s.get(S.fold);
  const rowsP = s.get(S.rowsP);
  const focus = s.get(S.focus);
  const focusAmt = s.get(S.focusAmt);
  const idPulse = s.get(S.idPulse);
  const eLift = s.get(S.eLift);
  const pLift = s.get(S.pLift);
  const become = s.get(S.become);
  const lineup = s.get(S.lineup);
  const cells = s.get(S.cells);
  const squeeze = s.get(S.squeeze);
  const pour = s.get(S.pour);
  const gridIn = s.get(S.gridIn);
  const settle = s.get(S.settle);
  const sweep = s.get(S.sweep);
  const compact = s.get(S.compact);
  const hexIn = s.get(S.hexIn);
  const fly = s.get(S.fly);
  const flip = s.get(S.flip);
  const flipSettle = s.get(S.flipSettle);
  const flipCount = s.get(S.flipCount);
  const stroke = s.get(S.stroke);
  const sigFill = s.get(S.sigFill);
  const pubIn = s.get(S.pubIn);
  const checkLine = s.get(S.checkLine);
  const strikes = s.get(S.strikes);
  const layers = s.get(S.layers);

  // ── the card's rows ──
  const body = smooth(fold);
  const rows = Array.from({ length: 7 }, (_, i) => stag(rowsP, i, 7, 0.35));
  const pulse = idPulse * (0.55 + 0.45 * breathe(t, 1.6));
  const idLanded = fly >= 0.98;
  const values: Partial<Record<string, ReactNode>> = {};
  values.id = idLanded ? (
    <Val i={0} text={`${ID.slice(0, 16)}…`} color={SKY_HI} />
  ) : (
    <EmptySlot x={CARD_VAL_X} y={rowMid(0)} w={380} pulse={pulse} />
  );
  values.pubkey = <Val i={1} text={short(PUBKEY)} />;
  values.created_at = <Val i={2} text={String(CREATED_AT)} />;
  values.kind = <Val i={3} text="1" />;
  values.tags = (
    <g>
      {CHIPS.map((c, i) => {
        const lift = i === 0 ? eLift : pLift;
        return (
          <g key={c.key}>
            <Chip x={c.x} y={CHIP_Y} text={c.text} dashed opacity={clamp(lift * 3)} />
            <Chip x={c.x} y={CHIP_Y} text={c.text} opacity={lift > 0.02 ? 0 : 1} />
          </g>
        );
      })}
    </g>
  );
  const flipU = smooth(flip);
  values.content = (
    <text x={CARD_VAL_X} y={rowY(5)} fontFamily={MONO} fontSize={26} fill={INK}>
      {'"GM nost'}
      <tspan fill={flipU > 0.5 ? ORANGE : INK} fontWeight={flipU > 0.5 ? 700 : 400}>
        {flipU > 0.5 ? 'R' : 'r'}
      </tspan>
      {'"'}
    </text>
  );
  const sigChars = Math.round(16 * sigFill);
  values.sig =
    sigChars > 0 ? (
      <Val i={6} text={`${SIG.slice(0, sigChars)}${sigChars >= 16 ? '…' : ''}`} color={DIM} />
    ) : (
      <EmptySlot x={CARD_VAL_X} y={rowMid(6)} w={380} label="" pulse={0} color={DIM} />
    );

  // rows lit for the line-up (pubkey..content), id and sig dimmed
  const lineupRows = [1, 2, 3, 4, 5];
  const rowLight = lineupRows.map((r, i) => clamp(lineup * 6 - i));
  const cellsDone = (i: number) => clamp(cells - i);

  // ── the strip ──
  const stripVisible = cells > 0.01 && pour < 1;
  const sq = smooth(squeeze);

  // ── the digest grid ──
  const flipBits = flip > 0.01;
  const gridBits = flipBits ? ID2_BITS : ID_BITS;
  const gridSettle = flipBits ? flipSettle : settle;
  const flipN = Math.round(FLIPPED * flipCount);

  // ── hex flight ──
  const idSlot = at(CARD_VAL_X, rowMid(0));
  const flyU = smooth(fly);

  const cardOp = 1;
  const exampleOp = s.get(S.example);
  const cardBottom = pose.y + CARD_H * pose.k;

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <CardDefs id={ID_} />
        <GridDefs id={ID_} />
        <linearGradient id={`${ID_}-stroke`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={AMBER} stopOpacity={0} />
          <stop offset="0.7" stopColor={AMBER} stopOpacity={0.5} />
          <stop offset="1" stopColor="#fff7d6" stopOpacity={1} />
        </linearGradient>
      </defs>

      {/* later proposals, stacked on top of the card */}
      {layers > 0.01 &&
        [0, 1, 2].map((i) => {
          const u = smooth(clamp(layers - i));
          if (u <= 0.01) return null;
          const k = pose.k * (1 - 0.05 * (i + 1));
          const w = CARD_W * k;
          const x = pose.x + (CARD_W * pose.k - w) / 2;
          const y = pose.y - (i + 1) * 22 * u;
          return (
            <rect key={i} x={x} y={y} width={w} height={CARD_H * k} rx={18} fill="#0d1828" stroke={SKY} strokeOpacity={0.55 - i * 0.12} strokeWidth={2} opacity={u} />
          );
        })}

      {/* line 0: everything on nostr, then three of them */}
      {(() => {
        const c = s.get(S.crowd);
        if (c <= 0.01) return null;
        return CROWD.map((m, i) => {
          const x = m.x + m.v * t;
          const y = m.y + Math.sin(t * 0.7 + m.ph) * 6;
          return (
            <g key={i} opacity={c * (0.25 + 0.35 * m.s)} transform={`translate(${x},${y}) scale(${m.s})`}>
              <rect x={-30} y={-20} width={60} height={40} rx={7} fill="#122136" stroke={SKY} strokeWidth={1.6} />
              <rect x={-20} y={-9} width={34} height={4} rx={2} fill={SKY} opacity={0.7} />
              <rect x={-20} y={2} width={24} height={4} rx={2} fill={INK} opacity={0.5} />
            </g>
          );
        });
      })()}
      {/* three small things */}
      {MINIS.map((m, i) => {
        const u = clamp(minis - i);
        const fu = smooth(fold);
        const cx = lerp(m.x, 540, fu);
        const cy = lerp(m.y + (1 - smooth(u)) * 40 + Math.sin(t * 1.3 + i) * 4, 230, fu);
        return <Mini key={m.name} x={cx} y={cy} u={u} kind={m.kind} name={m.name} k={1 - fu} />;
      })}

      <EventCard
        id={ID_}
        x={pose.x + (1 - body) * CARD_W * pose.k * 0.5}
        y={pose.y + (1 - body) * CARD_H * pose.k * 0.5}
        k={pose.k * Math.max(0.02, body)}
        rows={rows.map((r, i) => (lineup > 0.01 && (i === 0 || i === 6) ? r * (1 - 0.55 * smooth(lineup)) : r))}
        focus={Math.round(focus)}
        focusAmt={focusAmt}
        values={values}
        numbers={s.get(S.numbers)}
        opacity={cardOp}
        lit={0.3 * breathe(t, 5)}
      />
      {/* the pointer, sliding between rows */}
      {focusAmt > 0.01 && (
        <path
          d={`M${at(-40, 0).x},${at(0, rowMid(focus) - 14).y} l24,14 l-24,14 Z`}
          fill={SKY}
          opacity={focusAmt}
        />
      )}
      {/* line-up highlight on the card */}
      {rowLight.map((u, i) =>
        u > 0.01 && cellsDone(i + 1) < 1 ? (
          <rect
            key={i}
            x={at(10, 0).x}
            y={at(0, CARD_PAD + CARD_ROW * lineupRows[i] + 4).y}
            width={(CARD_W - 20) * pose.k}
            height={(CARD_ROW - 8) * pose.k}
            rx={8}
            fill={SKY}
            opacity={0.16 * u * (1 - cellsDone(i + 1))}
          />
        ) : null,
      )}

      <Label x={640} y={78} text="one event" size={30} opacity={s.get(S.head1)} anchor="end">
        <tspan opacity={s.get(S.head2)}>, seven fields</tspan>
      </Label>
      <Label x={pose.x + CARD_W * pose.k} y={cardBottom + 30} text="an example" size={22} color={DIM} weight={500} anchor="end" opacity={exampleOp * body} />

      {/* line 1 glosses */}
      <Label x={at(CARD_W, 0).x + 22} y={at(0, rowY(0)).y} text="id: empty for now" size={26} color={SKY_HI} anchor="start" opacity={s.get(S.glossId)} />
      <Label x={at(CARD_W, 0).x + 22} y={at(0, rowY(2)).y} text="seconds since 1970" size={26} color={INK} anchor="start" opacity={s.get(S.glossTs)} weight={500} />
      <Label x={at(CARD_W, 0).x + 22} y={at(0, rowY(3)).y} text="1 = a text note" size={26} color={INK} anchor="start" opacity={s.get(S.glossKind)} weight={500} />

      {/* line 2: e and p values leave the card */}
      {[0, 1].map((i) => {
        const lift = i === 0 ? eLift : pLift;
        if (lift <= 0.01) return null;
        const c = CHIPS[i];
        const from = at(c.x, CHIP_Y);
        const to = i === 0 ? { x: GHOST.x + 20, y: GHOST.y + 86 } : { x: PERSON.x - 70, y: PERSON.y + 92 };
        const u = smooth(lift);
        const p = arc(from, to, u, 70);
        const tgtOp = clamp(lift * 2);
        const solid = become;
        const pathD = `M${from.x + 70},${from.y} Q${(from.x + to.x) / 2 + 40},${Math.min(from.y, to.y) - 70} ${to.x},${to.y}`;
        return (
          <g key={i}>
            <path d={pathD} fill="none" stroke={SKY} strokeWidth={2} strokeOpacity={0.55} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - u} />
            {i === 0 ? (
              <g opacity={tgtOp}>
                <rect x={GHOST.x} y={GHOST.y} width={GHOST.w} height={GHOST.h} rx={16} fill="#0f1b2d" fillOpacity={0.4 + 0.6 * solid} stroke={SKY} strokeWidth={2.4} strokeDasharray={solid > 0.5 ? undefined : '9 7'} />
                <text x={GHOST.x + 20} y={GHOST.y + 44} fontFamily={FONT} fontWeight={700} fontSize={30} fill={INK}>
                  another note
                </text>
              </g>
            ) : (
              <g opacity={tgtOp}>
                <circle cx={PERSON.x} cy={PERSON.y - 28} r={28} fill="#14304a" stroke={SKY} strokeWidth={2.4} />
                <path d={`M${PERSON.x - 48},${PERSON.y + 50} Q${PERSON.x - 46},${PERSON.y + 4} ${PERSON.x},${PERSON.y + 4} Q${PERSON.x + 46},${PERSON.y + 4} ${PERSON.x + 48},${PERSON.y + 50} Z`} fill="#14304a" stroke={SKY} strokeWidth={2.4} />
                <Label x={PERSON.x + 70} y={PERSON.y - 20} text="a person" size={30} anchor="start" />
                <circle cx={PERSON.x} cy={PERSON.y} r={70} fill={SKY} opacity={0.08 * solid} />
              </g>
            )}
            <Chip x={p.x} y={p.y} text={c.text} />
          </g>
        );
      })}
      <Label x={1200} y={GHOST.y - 18} text="made-up ids" size={22} color={DIM} weight={500} anchor="end" opacity={s.get(S.madeUp)} />

      {/* line 3: the serialization strip */}
      {stripVisible &&
        CELLS.map((c, i) => {
          const u = cellsDone(i);
          if (u <= 0.01) return null;
          const box = CELL_BOX[i];
          const restX = lerp(box.tx, CELL_SQ[i], sq);
          const src = SRC_ROW[i];
          const from = src < 0 ? { x: restX, y: STRIP_Y - 90 } : at(CARD_VAL_X, rowY(src));
          const uu = smooth(u);
          const p = src < 0 ? { x: restX, y: lerp(from.y, STRIP_Y, uu) } : arc(from, { x: restX, y: STRIP_Y }, uu, 30);
          const landed = u >= 0.98;
          // characters that have already poured out of the strip
          const startJ = CELL_J[i];
          const gone = (j: number) => stag(pour, j, SQUEEZED.length, 0.18) > 0.01;
          return (
            <g key={i}>
              {landed && (
                <g opacity={1 - sq}>
                  <rect x={box.x} y={STRIP_Y - 30} width={box.w} height={44} rx={10} fill="#0f1b2d" stroke={SKY} strokeWidth={2} />
                  <circle cx={box.x + box.w / 2} cy={STRIP_Y - 62} r={16} fill="#0b1a2c" stroke={SKY} strokeWidth={2} />
                  <text x={box.x + box.w / 2} y={STRIP_Y - 55} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill={SKY_HI}>
                    {i + 1}
                  </text>
                </g>
              )}
              {pour > 0.01 ? (
                <text y={STRIP_Y} fontFamily={MONO} fontSize={STRIP_FS} fill={i === 0 ? SKY_HI : INK}>
                  {Array.from(c).map((ch, k) => (gone(startJ + k) ? null : (
                    <tspan key={k} x={restX + k * CW}>
                      {ch}
                    </tspan>
                  )))}
                </text>
              ) : (
                <text y={p.y} fontFamily={MONO} fontSize={STRIP_FS} fill={i === 0 ? SKY_HI : INK} opacity={clamp(u * 3)}>
                  {Array.from(c).map((chr, k) => (
                    <tspan key={k} x={p.x + k * CW}>
                      {chr}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
      {/* brackets and commas of the squeezed string */}
      {stripVisible &&
        sq > 0.01 &&
        [...PUNCT].map((j) =>
          stag(pour, j, SQUEEZED.length, 0.18) > 0.01 ? null : (
            <text key={j} x={SQ_X0 + j * CW} y={STRIP_Y} fontFamily={MONO} fontSize={STRIP_FS} fill={SKY} opacity={sq}>
              {SQUEEZED[j]}
            </text>
          ),
        )}
      <Label x={640} y={STRIP_Y + 52} text="no spaces at all" size={28} color={SKY_HI} opacity={s.get(S.noSpace)} />

      {/* line 4: pouring into the grid */}
      {pour > 0.01 &&
        pour < 1 &&
        Array.from(SQUEEZED).map((ch, j) => {
          const u = stag(pour, j, SQUEEZED.length, 0.18);
          if (u <= 0.01 || u >= 0.99) return null;
          const from = { x: SQ_X0 + j * CW + CW / 2, y: STRIP_Y - 8 };
          const to = POUR_TARGET[j];
          const p = arc(from, to, smooth(u), 60);
          return (
            <text key={j} x={p.x} y={p.y} textAnchor="middle" fontFamily={MONO} fontSize={lerp(STRIP_FS, 18, u)} fill={SKY_HI} opacity={1 - u * 0.6}>
              {ch}
            </text>
          );
        })}

      <DigestGrid
        id={ID_}
        x={GRID.x}
        y={GRID.y}
        cell={GRID.cell}
        bits={gridBits}
        settle={gridSettle}
        flick={t}
        diff={DIFF}
        diffAmt={flipBits ? flipU * clamp(flipSettle * 1.5) : 0}
        appear={gridIn}
      />
      {gridIn > 0.01 && sweep > 0.01 && sweep < 1 && (
        <rect x={GRID.x - 4} y={GRID.y + sweep * GRID.cell * 16 - 6} width={GRID.cell * 16 + 8} height={12} rx={6} fill="#ffffff" opacity={0.35 * gridIn} />
      )}
      <Label x={GRID.x - 24} y={GRID.y + 30} text="SHA-256" size={32} color={SKY} anchor="end" opacity={gridIn} weight={700} />
      <Label x={GRID.x + GRID.cell * 8} y={GRID.y + GRID.cell * 16 + 44} text="computed, not decorated" size={26} color={INK} weight={500} opacity={s.get(S.computed)} />

      {/* rounds and bits */}
      {(() => {
        const ro = s.get(S.roundsOp) * gridIn;
        const bo = s.get(S.bitsOp) * gridIn;
        const c = smooth(compact);
        const n = Math.round(s.get(S.rounds));
        const big = lerp(88, 30, c);
        const y = lerp(470, 398, c);
        const x1 = 90;
        const x2 = lerp(350, 90 + 30 * 0.6 * 11, c);
        return (
          <g>
            <Label x={x1} y={y} text={n} size={big} color={SKY} weight={800} anchor="start" opacity={ro} />
            <Label x={x1 + (n >= 10 ? 2 : 1) * big * 0.62 + 12} y={y} text="rounds" size={lerp(30, 26, c)} weight={500} anchor="start" opacity={ro} />
            <Label x={x2} y={y} text="256" size={big} color={SKY_HI} weight={800} anchor="start" opacity={bo} />
            <Label x={x2 + 3 * big * 0.62 + 12} y={y} text="bits" size={lerp(30, 26, c)} weight={500} anchor="start" opacity={bo} />
          </g>
        );
      })()}

      {/* line 5: the hex of the digest, then it flies home */}
      {hexIn > 0.01 && fly < 0.99 &&
        HEX_LINES.map((line, i) => {
          const from = { x: GRID.x, y: GRID.y + GRID.cell * 16 + 36 + i * 26 };
          const to = { x: idSlot.x, y: idSlot.y + 7 };
          const p = arc(from, to, flyU, 50);
          const size = lerp(HEX_FS, 26 * pose.k, flyU);
          const text = flyU > 0.4 ? (i === 0 ? `${ID.slice(0, 16)}…` : '') : line;
          return (
            <text key={i} x={p.x} y={p.y + (i === 1 ? flyU * -26 : 0)} fontFamily={MONO} fontSize={size} fill={SKY_HI} opacity={hexIn * (i === 1 ? 1 - flyU * 2 : 1)}>
              {text}
            </text>
          );
        })}
      <Label x={GRID.x - 14} y={GRID.y + GRID.cell * 16 + 50} text="id =" size={28} color={SKY_HI} anchor="end" opacity={s.get(S.idEq)} />

      {/* the flip counter */}
      {(() => {
        const op = flipCount > 0.001 ? clamp(flipCount * 4) : 0;
        const fade = Math.min(op, gridIn);
        if (fade <= 0.01) return null;
        const half = s.get(S.halfOp);
        const mx = 260;
        const mw = 320;
        return (
          <g opacity={fade}>
            <Label x={90} y={484} text={flipN} size={88} color={ORANGE} weight={800} anchor="start" />
            <Label x={mx} y={446} text="bits flipped" size={28} anchor="start" weight={600}>
              <tspan opacity={half} fill={INK}>
                {' · about half'}
              </tspan>
            </Label>
            <rect x={mx} y={462} width={mw} height={16} rx={8} fill="#1b2a3f" />
            <rect x={mx} y={462} width={(mw * flipN) / 256} height={16} rx={8} fill={ORANGE} />
            <line x1={mx + mw / 2} x2={mx + mw / 2} y1={455} y2={485} stroke={INK} strokeWidth={3} opacity={half} />
            <Label x={mx + mw + 10} y={478} text="256" size={22} color={DIM} anchor="start" weight={500} />
            <Label x={GRID.x + GRID.cell * 8} y={GRID.y + GRID.cell * 16 + 44} size={26} mono weight={500} color={SKY_HI} opacity={flip > 0.01 ? 1 : 0}>
              {ID.slice(0, 8)}
              <tspan fill={DIM}>{' → '}</tspan>
              <tspan fill={ORANGE}>{ID2.slice(0, 8)}</tspan>
            </Label>
          </g>
        );
      })()}

      {/* line 6: the author's key signs the id */}
      {(() => {
        const ko = s.get(S.keyIn);
        if (ko <= 0.01) return null;
        const kx = 48;
        const ky = at(0, rowMid(6)).y - 45;
        const su = stroke;
        const sweepU = smooth(clamp(su * 2));
        const linkU = smooth(clamp(su * 2 - 1));
        const idL = at(12, CARD_PAD + 5);
        const idW = (CARD_W - 24) * pose.k;
        const idH = (CARD_ROW - 10) * pose.k;
        const sigY = at(0, rowMid(6)).y;
        return (
          <g opacity={ko}>
            {/* the id being signed: an amber sweep across its row */}
            {su > 0.01 && (
              <rect x={idL.x} y={idL.y} width={idW * sweepU} height={idH} rx={8} fill={AMBER} opacity={0.22 * (su < 1 ? 1 : 0.6)} />
            )}
            {su > 0.01 && <rect x={idL.x + idW * sweepU - 3} y={idL.y} width={4} height={idH} fill="#fff7d6" opacity={su < 1 ? 0.9 : 0} />}
            <KeyBlock x={kx} y={ky} w={250} h={90} lit={su > 0 && su < 1 ? 1 : 0.2}>
              <text x={kx + 108} y={ky + 56} fontFamily={MONO} fontSize={26} fill={AMBER} fontWeight={700}>
                secret
              </text>
            </KeyBlock>
            <Label x={kx + 125} y={ky - 22} text="author" size={30} color={AMBER} />
            {/* the key reaches the sig row */}
            {linkU > 0.01 && (
              <line x1={kx + 252} y1={sigY} x2={kx + 252 + (pose.x - 6 - kx - 252) * linkU} y2={sigY} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
            )}
          </g>
        );
      })()}
      <Label x={at(CARD_W / 2, 0).x - 8} y={pose.y - 26} size={30} color={AMBER} anchor="end" text="Schnorr" opacity={s.get(S.schnorr)} />
      <Label x={at(CARD_W / 2, 0).x + 8} y={pose.y - 26} size={30} color={DIM} anchor="start" text="· secp256k1" opacity={s.get(S.curveName)} weight={500} />
      <Label x={at(CARD_W / 2, 0).x} y={cardBottom + 34} text="signature: an example" size={22} color={DIM} weight={500} opacity={s.get(S.sigEx) * (1 - smooth(s.get(S.brSig)))} />
      {(() => {
        if (pubIn <= 0.01) return null;
        const px = 1060;
        const py = at(0, rowMid(1)).y;
        const pk = at(CARD_VAL_X + 180, rowMid(1));
        const ck = at(CARD_W - 50, rowMid(6));
        return (
          <g>
            <line x1={pk.x} y1={pk.y} x2={lerp(pk.x, px - 30, smooth(pubIn))} y2={py} stroke={GREEN} strokeWidth={2.5} opacity={0.6 * pubIn} />
            <PubPoint x={px} y={py} opacity={pubIn} pulse={breathe(t, 2)} />
            <Label x={px} y={py + 56} text="public key" size={28} color={GREEN} opacity={pubIn} />
            {checkLine > 0.01 && (
              <path d={`M${px},${py + 70} Q${px - 20},${ck.y - 40} ${ck.x + 30},${ck.y}`} fill="none" stroke={GREEN} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - checkLine} opacity={pubIn} />
            )}
            <Check x={ck.x} y={ck.y} r={20} u={s.get(S.check) * pubIn} />
          </g>
        );
      })()}
      {['account', 'server', 'password'].map((w, i) => (
        <Struck key={w} x={1060} y={318 + i * 40} text={w} size={28} strike={smooth(clamp((strikes - i) * 1.6 - 0.4))} opacity={clamp(strikes - i) * 1} />
      ))}
      <Label x={1060} y={470} text="keypair = identity" size={28} color={GREEN} opacity={s.get(S.identity)} />

      {/* line 7: the two promises */}
      {(() => {
        const bi = s.get(S.brId);
        const bs = s.get(S.brSig);
        const right = pose.x + CARD_W * pose.k + 18;
        const b = (row: number, u: number, word: string, color: string, sub?: string) => {
          if (u <= 0.01) return null;
          const y0 = at(0, CARD_PAD + CARD_ROW * row + 4).y;
          const y1 = at(0, CARD_PAD + CARD_ROW * (row + 1) - 4).y;
          const ym = (y0 + y1) / 2;
          return (
            <g opacity={u}>
              <path d={`M${right},${y0} q14,0 14,12 v${(y1 - y0) / 2 - 18} q0,6 10,6 q-10,0 -10,6 v${(y1 - y0) / 2 - 18} q0,12 -14,12`} fill="none" stroke={color} strokeWidth={3} />
              <Label x={right + 40} y={ym + 11} text={word} size={32} color={color} anchor="start" weight={700} />
              {sub && <Label x={right + 40} y={ym + 44} text={sub} size={22} color={DIM} anchor="start" weight={500} />}
            </g>
          );
        };
        return (
          <g>
            {b(0, bi, 'what was said', SKY_HI)}
            {b(6, bs, 'who said it', AMBER, 'signature: an example')}
          </g>
        );
      })()}
    </Camera>
  );
}
export const vizScene = () => scene;
