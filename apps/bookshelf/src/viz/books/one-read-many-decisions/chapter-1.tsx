// One Read, Many Decisions, chapter 1: a support note is read once into kept state, then the answer tape is written
// one piece per step; the same tape is recoloured into decisions and structure, replayed, masked, and cut to two slots.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Backdrop, Bracket, CREAM_INK, CastDefs, Chip, Cross, DECISION_IDX, DIM, GREY, GREY_TEXT, INK, Label, Lock, NOTE_OFFSETS,
  NOTE_PIECES, NOTE_TEXT, NoteCard, SOFT, Stack, TAPE_PIECES, TEAL, TEAL_LIT, TOPIC, URGENCY, VIOLET, VIOLET_LIT, bump,
  clamp01, hash, lerp, mono, rowLayout, stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-read-many-decisions-1';
const on = voice.on;

// ── time helpers ──────────────────────────────────────────────────────────
type E = (u: number) => number;
const pr = (t: number, at: number, dur: number, e: E = ease.move) => e(clamp01((t - at) / dur));
/** in at `a`, out at `b` */
const life = (t: number, a: number, b: number, fin = 0.45, fout = 0.45) =>
  Math.min(pr(t, a, fin, ease.enter), 1 - pr(t, b, fout, ease.move));

// ── key moments, from the recording ──────────────────────────────────────
const T = {
  topic: on(0, 'topic'),
  urgency: on(0, 'urgency'),
  fixed: on(0, 'fixed'),
  cardsOut: on(1, 'conventional'),
  shatter: on(1, 'first'),
  read: on(1, 'processes'),
  head: on(1, 'generates'),
  tokens: on(1, 'Tokens'),
  notWhole: on(1, 'not'),
  fold: on(2, 'Each'),
  stepShow: on(2, 'generated'),
  context: on(2, 'context'),
  steps: on(2, 'steps'),
  decisions: on(3, 'actual'),
  others: on(3, 'Others'),
  tally: on(3, 'punctuation'),
  line4: voice.at(4),
  caches: on(4, 'caches'),
  computation: on(4, 'computation'),
  reread: on(4, 'rereading'),
  prompt: on(4, 'prompt'),
  empty: on(5, 'Even'),
  depends: on(5, 'depends'),
  advance: on(5, 'sequence'),
  grammar: on(6, 'grammar'),
  restrict: on(6, 'restrict'),
  notItself: on(6, 'does'),
  question: on(7, 'question'),
  specific: on(7, 'specific'),
  fields: on(7, 'fields'),
  permitted: on(7, 'permitted'),
  decide: on(7, 'decisions'),
};

// ── geometry ─────────────────────────────────────────────────────────────
// the note card, its text in monospace so each piece can fly out of its own place
const CARD = { x: 640, y: 176, w: 1100, h: 132, fs: 30 };
const CARD_X0 = CARD.x - (NOTE_TEXT.length * CARD.fs * 0.6) / 2;
const sentenceX = (i: number) => CARD_X0 + (NOTE_OFFSETS[i] + NOTE_PIECES[i].length / 2) * CARD.fs * 0.6;
// the note as a row of pieces
const NFS = 26;
const NROW0 = rowLayout(NOTE_PIECES, NFS, 10, 0, 18);
const NROW = rowLayout(NOTE_PIECES, NFS, 10, 640 - NROW0.width / 2, 18);
const NROW_Y = 150;
const NOTE_H = 68;
// the note folded into a block of kept state, left of the tape
const TAPE_Y = 312;
const TAPE_H = 76;
const BLOCK_X0 = 76;
const blockX = (i: number) => BLOCK_X0 + i * 15;
const BLOCK_MID = (blockX(0) + blockX(12)) / 2;
// the answer tape
const AFS = 28;
const TAPE = rowLayout(TAPE_PIECES, AFS, 12, 300, 20);
const tapeX = (k: number) => TAPE.xs[k] + TAPE.ws[k] / 2;
const STACK_TOP = TAPE_Y + TAPE_H / 2 + 16;
const STACK_BOTTOM = STACK_TOP + 4 * 12 + 7;

// when each answer piece lands: first two while line 1 says "a token at a time", the rest through line 2
const WRITE = [on(1, 'token'), on(1, 'time'), on(2, 'token')];
for (let k = 3; k < 10; k++) WRITE.push(on(2, 'becomes') + 0.45 + (k - 3) * 0.78);
// the replay in line 5: emptied, then rewritten in order
const REFILL = TAPE_PIECES.map((_, k) => on(5, 'cache') + 0.5 + k * 0.75);
const JUMP_TO = 8;
// the grammar scan in line 6
const SCAN = TAPE_PIECES.map((_, k) => T.restrict + k * 0.8);
const SCAN_END = SCAN[9] + 0.8;

// the vocabulary strip: 30 bars, each a possible next piece
const NBARS = 30;
const BAR_X0 = 338;
const BAR_PITCH = 19.5;
const BAR_BASE = 214;
const BAR_H = Array.from({ length: NBARS }, (_, j) => 26 + 58 * hash(j, 3));
const DECISION_BARS: Record<number, number[]> = { 3: [4, 13, 22], 8: [7, 17, 26] };
const allowedBars = (k: number) => DECISION_BARS[k] ?? [(k * 11 + 2) % NBARS];

// final slots
const FINAL = [
  { x: 400, field: TOPIC },
  { x: 880, field: URGENCY },
];
const FINAL_Y = 300;

// ── timeline: one clock; the picture is worked out from it ───────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces of the picture ────────────────────────────────────────────────
function FieldCard({ x, y, name, choices, op, lock }: { x: number; y: number; name: string; choices: string[]; op: number; lock: number }) {
  if (op <= 0.01) return null;
  const w = 470;
  const h = 150;
  const row = rowLayout(choices, 24, 14, 0, 22);
  const x0 = x - row.width / 2;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={20} fill="#141b2c" stroke="#3b4a66" strokeWidth={2} />
      <text x={x - w / 2 + 24} y={y - h / 2 + 44} fontSize={32} fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} fill={INK}>
        {name}
      </text>
      <Lock x={x + w / 2 - 34} y={y - h / 2 + 30} s={1.1} color={DIM} op={lock} />
      {choices.map((c, i) => (
        <Chip key={c} id={ID} x={x0 + row.xs[i] + row.ws[i] / 2} y={y + 30} w={row.ws[i]} h={52} text={c} fs={24} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const out: ReactNode[] = [];

  // ── phase A: the note card and the two fields ──
  const cardIn = pr(t, 0, 0.5, ease.enter);
  const shat = pr(t, T.shatter, 1.0, ease.move);
  const cardOp = cardIn * (1 - clamp01(shat * 1.8));
  const fold = pr(t, T.fold, 1.0, ease.move);
  const readP = pr(t, T.read, 0.9, ease.linear);

  // ── answer tape presence ──
  const pieceOp = (k: number) => {
    if (t < T.empty) return pr(t, WRITE[k], 0.3, ease.enter);
    if (t < REFILL[k]) return 1 - pr(t, T.empty + (9 - k) * 0.06, 0.35, ease.move);
    return pr(t, REFILL[k], 0.3, ease.enter);
  };
  const landedAt = (k: number) => (t >= REFILL[k] ? REFILL[k] : WRITE[k]);
  const landed = TAPE_PIECES.map((_, k) => pieceOp(k) > 0.5);
  const nLanded = landed.filter(Boolean).length;
  let lastLanded = -1;
  landed.forEach((l, k) => {
    if (l) lastLanded = k;
  });

  // role colours, from line 3 on
  const vOf = (k: number) => (DECISION_IDX.includes(k) ? pr(t, T.decisions, 0.7) : 0);
  const gOf = (k: number) => (DECISION_IDX.includes(k) ? 0 : pr(t, T.others, 0.7));

  // line 7: everything but the two decisions leaves
  const clear = pr(t, T.specific, 0.9);
  const grow = pr(t, T.fields, 1.3);

  // cache glow in line 4 (a sweep from left to right)
  const cacheSweep = pr(t, T.caches, 0.9, ease.linear);
  const cacheOff = pr(t, T.empty, 0.6);
  const cacheGlow = (xNorm: number) => clamp01((cacheSweep * 1.3 - xNorm) * 4) * (1 - cacheOff);

  out.push(<Backdrop key="bd" id={ID} cy={300} />);

  // ── field cards ──
  const cardsOut = pr(t, T.cardsOut, 0.6);
  const fOp = (at: number) => pr(t, at, 0.5, ease.enter) * (1 - cardsOut);
  out.push(
    <g key="fields" transform={`translate(0 ${cardsOut * 40})`}>
      <FieldCard x={392} y={410} name={TOPIC.name} choices={TOPIC.choices} op={fOp(T.topic)} lock={pr(t, T.fixed, 0.5, ease.enter)} />
      <FieldCard x={888} y={410} name={URGENCY.name} choices={URGENCY.choices} op={fOp(T.urgency)} lock={pr(t, T.fixed + 0.15, 0.5, ease.enter)} />
    </g>,
  );

  out.push(
    <g key="allowed" transform={`translate(0 ${cardsOut * 40})`} opacity={pr(t, T.fixed, 0.5, ease.enter) * (1 - cardsOut)}>
      <Lock x={548} y={302} s={1.2} color={DIM} />
      <Label x={572} y={312} anchor="start" size={26} fill={DIM}>
        allowed answers
      </Label>
    </g>,
  );

  // ── the note card ──
  if (cardOp > 0.01) {
    out.push(<NoteCard key="card" id={ID} x={CARD.x} y={CARD.y + (1 - cardIn) * 24} w={CARD.w} h={CARD.h} op={cardOp} />);
  }

  // ── the note's pieces: card text → chips in a row → narrow columns of the folded block ──
  const noteStackOp = 1 - clear;
  NOTE_PIECES.forEach((p, i) => {
    const u = stag(shat, i, 13, 9);
    const rowCx = NROW.xs[i] + NROW.ws[i] / 2;
    let x = lerp(sentenceX(i), rowCx, u);
    let y = lerp(CARD.y + (1 - cardIn) * 24, NROW_Y, u);
    let w = NROW.ws[i];
    // tom + orrow lift a little when they are named
    if (i === 10 || i === 11) y -= 8 * life(t, T.notWhole, T.fold, 0.4, 0.4);
    x = lerp(x, blockX(i), fold);
    y = lerp(y, TAPE_Y, fold);
    w = lerp(w, 12, fold);
    const fs = lerp(CARD.fs, NFS, u);
    const textOp = 1 - clamp01(fold * 5);
    const bodyOp = u * (1 - clear);
    if (bodyOp > 0.01) out.push(<Chip key={`n${i}`} id={ID} x={x} y={y} w={w} h={NOTE_H} text="" c={1} op={bodyOp} />);
    if (textOp > 0.01 && cardIn > 0.01 && t >= T.shatter) {
      out.push(
        <text key={`nt${i}`} x={x} y={y + fs * 0.35} fontSize={fs} fontFamily={mono} style={{ fontFamily: mono }} textLength={p.length * fs * 0.6} lengthAdjust="spacingAndGlyphs" fontWeight={600} fill={CREAM_INK} textAnchor="middle" opacity={textOp * cardIn}>
          {p}
        </text>,
      );
    }
    // its kept state, made in one sweep as the note is read
    const g = stag(readP, i, 13, 3);
    if (g > 0.01) {
      const sx = lerp(rowCx, blockX(i), fold);
      const sw = lerp(NROW.ws[i] * 0.72, 12, fold);
      const top = lerp(NROW_Y + NOTE_H / 2 + 14, STACK_TOP, fold);
      const justMade = 1 - pr(t, T.read + 0.9, 2.2, ease.linear);
      out.push(
        <Stack key={`ns${i}`} x={sx} top={top} w={sw} grow={g} lit={Math.max(justMade, cacheGlow(i / 23))} op={noteStackOp} />,
      );
    }
  });
  if (t < T.shatter && cardIn > 0.01) {
    out.push(
      <text key="cardtext" x={CARD.x} y={CARD.y + (1 - cardIn) * 24 + CARD.fs * 0.35} fontSize={CARD.fs} fontFamily={mono} style={{ fontFamily: mono }} textLength={NOTE_TEXT.length * CARD.fs * 0.6} lengthAdjust="spacingAndGlyphs" fontWeight={600} fill={CREAM_INK} textAnchor="middle" opacity={cardIn}>
        {NOTE_TEXT}
      </text>,
    );
  }
  // the read sweep: a line of light across the row
  if (readP > 0 && readP < 1) {
    const sx = lerp(NROW.xs[0] - 20, NROW.right + 20, readP);
    out.push(
      <g key="sweep" opacity={bump(readP)}>
        <rect x={sx - 30} y={NROW_Y - 50} width={60} height={170} fill={`url(#${ID}-tglow)`} />
        <line x1={sx} y1={NROW_Y - 46} x2={sx} y2={NROW_Y + 116} stroke={TEAL_LIT} strokeWidth={3} />
      </g>,
    );
  }
  // "note" names the folded block
  out.push(
    <Label key="noteL" x={BLOCK_MID} y={TAPE_Y - TAPE_H / 2 - 18} size={26} fill="#e9dfc8" op={clamp01(fold * 2 - 1) * (1 - clear)}>
      note
    </Label>,
  );

  // ── the context bracket under the stacks (line 2), renamed the cache in line 4 ──
  const ctxOp = pr(t, T.context, 0.5, ease.enter) * (1 - pr(t, T.grammar, 0.5));
  if (ctxOp > 0.01 && lastLanded >= 0) {
    const right = TAPE.xs[lastLanded] + TAPE.ws[lastLanded];
    out.push(<Bracket key="ctx" x1={BLOCK_X0 - 8} x2={right} y={STACK_BOTTOM + 30} up={false} color={TEAL} op={ctxOp} width={3} />);
    const ctxLabel = 1 - pr(t, T.line4, 0.4);
    const cacheLabel = pr(t, T.caches, 0.5, ease.enter);
    out.push(
      <Label key="ctxL" x={(BLOCK_X0 + right) / 2} y={STACK_BOTTOM + 68} size={28} fill={TEAL_LIT} op={ctxOp * ctxLabel}>
        context so far
      </Label>,
      <Label key="cacheL" x={(BLOCK_X0 + right) / 2} y={STACK_BOTTOM + 68} size={28} fill={TEAL_LIT} op={ctxOp * cacheLabel}>
        cache = kept from earlier
      </Label>,
    );
  }

  // ── line 5: chain links over the tape ──
  const chainOp = 1 - pr(t, T.grammar, 0.5);
  if (t > REFILL[0] && chainOp > 0.01) {
    for (let k = 1; k < 10; k++) {
      const lit = pr(t, REFILL[k] - 0.35, 0.3, ease.enter);
      if (lit <= 0.01) continue;
      const x1 = tapeX(k - 1);
      const x2 = tapeX(k);
      const y0 = TAPE_Y - TAPE_H / 2 - 4;
      const flash = 1 - pr(t, REFILL[k], 0.6, ease.linear);
      out.push(
        <path
          key={`ch${k}`}
          d={`M ${x1} ${y0} Q ${(x1 + x2) / 2} ${y0 - 46} ${x2} ${y0}`}
          fill="none"
          stroke={flash > 0.05 ? INK : SOFT}
          strokeWidth={3 + 3 * flash}
          opacity={chainOp * lit * (0.55 + 0.45 * flash)}
          strokeLinecap="round"
        />,
      );
    }
  }

  // ── the answer tape ──
  const decisionsMoving: ReactNode[] = [];
  TAPE_PIECES.forEach((p, k) => {
    const op = pieceOp(k);
    if (op <= 0.01) return;
    const isDec = DECISION_IDX.includes(k);
    const la = landedAt(k);
    const drop = 1 - pr(t, la, 0.35, ease.enter);
    const v = vOf(k);
    const g = gOf(k);
    // the scan in line 6 rings the current slot
    let ring = 0;
    if (t >= SCAN[0] && t < SCAN_END + 0.6) {
      const cur = Math.min(9, Math.floor((t - SCAN[0]) / 0.8));
      ring = cur === k ? 1 - pr(t, SCAN_END, 0.6) : 0;
    }
    if (isDec) {
      // the two decisions grow into the last frame
      const f = FINAL[k === 3 ? 0 : 1];
      const x = lerp(tapeX(k), f.x, grow);
      const y = lerp(TAPE_Y - drop * 40, FINAL_Y, grow) + grow * 5 * Math.sin(t * 1.3 + k);
      const w = lerp(TAPE.ws[k], 290, grow);
      const h = lerp(TAPE_H, 186, grow);
      const q = clamp01(grow * 2.5 - 1.5);
      const breathe = v * (0.15 + 0.15 * Math.sin(t * 1.7 + k));
      const pulse = Math.max(breathe, bump(pr(t, T.decide, 0.9, ease.linear)));
      decisionsMoving.push(
        <g key={`a${k}`}>
          {ring > 0.01 && <rect x={x - w / 2 - 10} y={y - h / 2 - 10} width={w + 20} height={h + 20} rx={22} fill="none" stroke={INK} strokeWidth={3} opacity={ring} />}
          <Chip id={ID} x={x} y={y} w={w} h={h} text={p} fs={AFS * (1 + grow * 0.3)} v={v} op={op} textOp={1 - clamp01(grow * 3)} glow={pulse} />
          <Label x={x} y={y + 50} size={146} fill={VIOLET_LIT} op={q} font={mono} weight={700}>
            ?
          </Label>
        </g>,
      );
    } else {
      const fade = 1 - clear;
      out.push(
        <g key={`a${k}`}>
          {ring > 0.01 && (
            <rect x={tapeX(k) - TAPE.ws[k] / 2 - 9} y={TAPE_Y - TAPE_H / 2 - 9} width={TAPE.ws[k] + 18} height={TAPE_H + 18} rx={20} fill="none" stroke={INK} strokeWidth={3} opacity={ring} />
          )}
          <Chip id={ID} x={tapeX(k)} y={TAPE_Y - drop * 40} w={TAPE.ws[k]} h={TAPE_H} text={p} fs={AFS} g={g} op={op * fade} />
        </g>,
      );
    }
    // its kept state
    const sg = clamp01(op * 1.4 - 0.3);
    const lit = Math.max(1 - pr(t, la + 0.4, 1.8, ease.linear), cacheGlow((13 + k) / 23));
    const newest = k === 9 ? bump(pr(t, T.computation, 3.2, ease.linear)) : 0;
    out.push(
      <Stack key={`as${k}`} x={tapeX(k)} top={STACK_TOP} w={Math.min(TAPE.ws[k] * 0.62, 70)} grow={sg} lit={Math.max(lit, newest)} op={1 - clear} />,
    );
  });

  // the write head: a blinking caret after the last piece, while the tape is being written
  const writing = (t >= T.head && t < WRITE[9] + 0.3) || (t >= REFILL[0] - 0.6 && t < REFILL[9] + 0.3);
  if (writing) {
    const nextK = Math.min(9, nLanded);
    const cx = nLanded === 0 ? TAPE.xs[0] + 4 : nLanded >= 10 ? TAPE.right + 8 : TAPE.xs[nextK] + 4;
    const blink = 0.55 + 0.45 * Math.cos(t * 7);
    out.push(<rect key="caret" x={cx} y={TAPE_Y - 30} width={5} height={60} rx={2} fill={INK} opacity={blink * pr(t, T.head, 0.4, ease.enter)} />);
  }

  // line 4: the newest piece reads every kept stack
  const readFan = life(t, T.computation, T.reread + 0.6, 0.6, 0.6);
  if (readFan > 0.01) {
    const fx = tapeX(9);
    const ay = STACK_BOTTOM + 12;
    const reach = pr(t, T.computation, 0.8, ease.draw);
    const x0 = BLOCK_X0;
    const x1 = lerp(x0, fx - 26, reach);
    out.push(
      <g key="fan" opacity={readFan}>
        <path d={`M ${x0} ${ay} L ${x1} ${ay}`} stroke={TEAL} strokeWidth={10} strokeLinecap="round" opacity={0.55} />
        <path d={`M ${x0} ${ay} L ${x1} ${ay}`} stroke={TEAL_LIT} strokeWidth={3} strokeDasharray="10 14" strokeDashoffset={-t * 40} />
        {reach > 0.95 && <path d={`M ${fx - 34} ${ay + 12} L ${fx - 6} ${ay - 4} L ${fx - 34} ${ay - 18}`} fill="none" stroke={TEAL_LIT} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />}
      </g>,
    );
    out.push(
      <Label key="new1" x={TAPE.right} y={TAPE_Y - TAPE_H / 2 - 24} anchor="end" size={26} fill={TEAL_LIT} op={life(t, T.computation, T.empty, 0.5, 0.5)}>
        new each step: 1 stack
      </Label>,
    );
  }

  // line 4: no full reread — a ghost of the note, crossed out
  const ghost = life(t, T.reread, T.empty, 0.6, 0.5);
  if (ghost > 0.01) {
    out.push(
      <g key="ghost" opacity={ghost}>
        <rect x={190} y={92} width={900} height={78} rx={16} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="10 8" />
        <text x={640} y={140} fontSize={24} fontFamily={mono} style={{ fontFamily: mono }} fill={DIM} textAnchor="middle">
          {NOTE_TEXT}
        </text>
        <Cross x={640} y={131} r={46} color={INK} width={6} draw={pr(t, T.prompt, 0.6, ease.draw)} />
        <Label x={640} y={214} size={30} fill={INK} op={pr(t, T.prompt + 0.3, 0.5, ease.enter)}>
          no full reread
        </Label>
      </g>,
    );
  }

  // ── phase B labels ──
  out.push(
    <Label key="tokL" x={470} y={76} size={30} fill={INK} op={life(t, T.tokens, T.fold, 0.5, 0.5)}>
      token = a piece of text
    </Label>,
  );
  const tomOp = life(t, T.notWhole, T.fold, 0.4, 0.5);
  if (tomOp > 0.01) {
    const x1 = NROW.xs[10] - 4;
    const x2 = NROW.xs[11] + NROW.ws[11] + 4;
    out.push(
      <g key="tom">
        <Bracket x1={x1} x2={x2} y={NROW_Y - NOTE_H / 2 - 20} color="#e9dfc8" op={tomOp} width={3} />
        <Label x={(x1 + x2) / 2} y={NROW_Y - NOTE_H / 2 - 40} size={28} fill="#e9dfc8" op={tomOp}>
          one word, two pieces
        </Label>
      </g>,
    );
  }

  // ── the step counter (line 2) ──
  const ctrOp = pr(t, T.stepShow, 0.5, ease.enter) * (1 - pr(t, voice.at(3), 0.5));
  if (ctrOp > 0.01) {
    const n = Math.min(10, Math.max(3, nLanded + (nLanded < 10 ? 1 : 0)));
    out.push(
      <g key="ctr" opacity={ctrOp}>
        <Label x={760} y={196} anchor="end" size={40} fill={DIM}>
          step
        </Label>
        <Label x={776} y={196} anchor="start" size={104} fill={INK} weight={700}>
          {n}
        </Label>
        <Label x={1000} y={170} anchor="start" size={28} fill={SOFT} op={pr(t, T.steps, 0.5, ease.enter)}>
          10 pieces
        </Label>
        <Label x={1000} y={204} anchor="start" size={28} fill={SOFT} op={pr(t, T.steps, 0.5, ease.enter)}>
          = 10 steps
        </Label>
      </g>,
    );
  }

  // ── line 3: decision vs structure ──
  const roleLabels = 1 - pr(t, T.line4, 0.5);
  const decL = pr(t, T.decisions + 0.2, 0.5, ease.enter) * roleLabels;
  const strL = pr(t, T.others + 0.3, 0.5, ease.enter) * roleLabels;
  DECISION_IDX.forEach((k) =>
    out.push(
      <Label key={`dl${k}`} x={tapeX(k)} y={TAPE_Y - TAPE_H / 2 - 22} size={26} fill={VIOLET} op={decL}>
        decision
      </Label>,
    ),
  );
  const runs: [number, number][] = [[0, 2], [4, 7], [9, 9]];
  runs.forEach(([a, b]) =>
    out.push(<Bracket key={`run${a}`} x1={TAPE.xs[a] + 4} x2={TAPE.xs[b] + TAPE.ws[b] - 4} y={TAPE_Y - TAPE_H / 2 - 14} color={GREY_TEXT} op={strL} width={3} />),
  );
  const tallyOp = pr(t, T.tally, 0.5, ease.enter) * roleLabels;
  if (tallyOp > 0.01) {
    out.push(
      <g key="tally" opacity={tallyOp}>
        <Label x={600} y={196} size={100} fill={VIOLET} weight={700}>
          2<tspan fontSize={34} dx={14}>decisions</tspan>
        </Label>
        <Label x={930} y={196} size={100} fill={GREY_TEXT} weight={700}>
          8<tspan fontSize={34} dx={14}>structure</tspan>
        </Label>
      </g>,
    );
  }

  // ── line 5: each piece needs the one before; a jump ahead bounces off ──
  out.push(
    <Label key="needs" x={640} y={150} size={32} fill={INK} op={life(t, T.depends, T.grammar, 0.5, 0.5)}>
      each piece needs the one before
    </Label>,
  );
  const jump = pr(t, T.advance - 0.1, 0.35, ease.enter);
  const back = pr(t, T.advance + 0.25, 0.5, ease.pop);
  const lockOp = life(t, T.advance - 0.3, REFILL[JUMP_TO] - 0.1, 0.3, 0.25);
  if (lockOp > 0.01) {
    const lx = tapeX(JUMP_TO);
    const shake = Math.sin((t - T.advance) * 40) * 4 * (1 - pr(t, T.advance + 0.2, 0.5, ease.linear)) * (t > T.advance + 0.2 ? 1 : 0);
    out.push(
      <g key="locked" opacity={lockOp} transform={`translate(${shake} 0)`}>
        <rect x={lx - TAPE.ws[JUMP_TO] / 2} y={TAPE_Y - TAPE_H / 2} width={TAPE.ws[JUMP_TO]} height={TAPE_H} rx={16} fill="#151b28" stroke={GREY} strokeWidth={2.5} strokeDasharray="8 7" />
        <Lock x={lx} y={TAPE_Y - 4} s={1.5} color={GREY_TEXT} />
      </g>,
    );
  }
  const cursorOp = life(t, T.advance - 0.4, T.advance + 2.2, 0.3, 0.5);
  if (cursorOp > 0.01) {
    const tx = tapeX(JUMP_TO) + 10;
    const ty = TAPE_Y + 10;
    const cx = lerp(lerp(1150, tx, jump), 1170, back);
    const cy = lerp(lerp(500, ty, jump), 470, back);
    out.push(
      <g key="cursor" opacity={cursorOp} transform={`translate(${cx} ${cy})`}>
        <path d="M 0 0 L 0 34 L 9 26 L 16 42 L 22 39 L 15 24 L 27 24 Z" fill={INK} stroke={'#0a0e1a'} strokeWidth={2} />
      </g>,
    );
  }
  out.push(
    <Label key="skip" x={TAPE.right} y={204} anchor="end" size={30} fill={INK} op={life(t, T.advance + 0.1, T.grammar, 0.4, 0.5)}>
      can't skip ahead
    </Label>,
  );

  // ── line 6: the grammar mask over a strip of possible next pieces ──
  const stripOp = pr(t, T.grammar, 0.5, ease.enter) * (1 - pr(t, T.question, 0.6));
  if (stripOp > 0.01) {
    const cur = t < SCAN[0] ? -1 : Math.min(9, Math.floor((t - SCAN[0]) / 0.8));
    const curStart = cur < 0 ? 0 : SCAN[cur];
    const fresh = pr(t, curStart, 0.25, ease.enter);
    const allowed = cur < 0 ? [] : allowedBars(cur);
    const isDec = cur >= 0 && DECISION_IDX.includes(cur);
    const bars: ReactNode[] = [];
    for (let j = 0; j < NBARS; j++) {
      const on1 = cur < 0 || allowed.includes(j);
      const x = BAR_X0 + j * BAR_PITCH;
      const h = BAR_H[j];
      const col = on1 && isDec ? VIOLET : on1 ? SOFT : '#2a3346';
      const op = cur < 0 ? 0.85 : on1 ? 0.6 + 0.4 * fresh : 0.5;
      bars.push(<rect key={j} x={x} y={BAR_BASE - h} width={12} height={h} rx={3} fill={col} opacity={op} />);
    }
    // links from the allowed bars down to the slot being written
    const links: ReactNode[] = [];
    if (cur >= 0 && t < SCAN_END) {
      allowed.forEach((j) => {
        const x = BAR_X0 + j * BAR_PITCH + 6;
        links.push(
          <path key={j} d={`M ${x} ${BAR_BASE + 4} C ${x} ${BAR_BASE + 30}, ${tapeX(cur)} ${BAR_BASE + 20}, ${tapeX(cur)} ${TAPE_Y - TAPE_H / 2 - 12}`} fill="none" stroke={isDec ? VIOLET : SOFT} strokeWidth={2.5} opacity={0.8 * fresh} />,
        );
      });
    }
    const nAllowed = allowed.length;
    out.push(
      <g key="strip" opacity={stripOp}>
        <line x1={BAR_X0 - 8} y1={BAR_BASE + 2} x2={BAR_X0 + NBARS * BAR_PITCH} y2={BAR_BASE + 2} stroke="#3b4a66" strokeWidth={2} />
        {bars}
        {links}
        <Label x={BAR_X0 - 26} y={178} anchor="end" size={28} fill={INK}>
          grammar
        </Label>
        <Label x={BAR_X0 - 26} y={208} anchor="end" size={24} fill={DIM}>
          mask
        </Label>
        {cur >= 0 && (
          <>
            <Label x={1010} y={150} anchor="start" size={30} fill={DIM}>
              step
            </Label>
            <Label x={1086} y={156} anchor="start" size={60} fill={INK} weight={700}>
              {cur + 1}
            </Label>
            <Label x={1010} y={202} anchor="start" size={28} fill={isDec ? VIOLET : SOFT}>
              {`${nAllowed} allowed`}
            </Label>
          </>
        )}
      </g>,
    );
  }
  out.push(
    <Label key="still" x={640} y={86} size={30} fill={INK} op={life(t, T.notItself, T.question, 0.5, 0.6)}>
      still one step per piece
    </Label>,
  );

  // ── line 7: the two decisions with their allowed answers ──
  out.push(...decisionsMoving);
  FINAL.forEach((f, i) => {
    const nameOp = pr(t, T.fields + 0.9 + i * 0.15, 0.5, ease.enter);
    const fl = grow * 5 * Math.sin(t * 1.3 + DECISION_IDX[i]);
    const ansOp = pr(t, T.permitted + i * 0.2, 0.5, ease.enter);
    if (nameOp > 0.01)
      out.push(
        <Label key={`fn${i}`} x={f.x} y={FINAL_Y - 122 + fl} size={40} fill={INK} op={nameOp} font={mono} weight={700}>
          {f.field.name}
        </Label>,
      );
    if (ansOp > 0.01) {
      const row = rowLayout(f.field.choices, 24, 12, 0, 20);
      const x0 = f.x - row.width / 2;
      f.field.choices.forEach((c, j) =>
        out.push(
          <Chip key={`fa${i}${j}`} id={ID} x={x0 + row.xs[j] + row.ws[j] / 2} y={FINAL_Y + 140 + fl - (1 - ansOp) * 16} w={row.ws[j]} h={52} text={c} fs={24} op={ansOp} />,
        ),
      );
    }
  });

  // the made-up label, always beside the example
  out.push(
    <Label key="ex" x={70} y={72} anchor="start" size={24} fill={DIM} weight={500} op={pr(t, 0.1, 0.5, ease.enter)}>
      made-up example
    </Label>,
  );

  return (
    <g>
      <CastDefs id={ID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;
