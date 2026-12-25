// Proof of Work, chapter 2: the note with its nonce tag on the left, its id grid on the right; the
// counter climbs through a real mining run (every frame shows the true SHA-256 of the nonce on the
// counter) until nonce 52,665 gives fourteen zero bits; then one hash checks it.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { sha256Hex } from '../../primitives';
import recording from './chapter-2.voice.json';
import {
  CREATED_AT, CONTENT, CastDefs, DIM, GOOD, Gate, ID, ID_LIT, INK, IdGrid, MONO, NOTE, NOTE_LIT, NoteCard,
  RUN, SHEET, Txt, WIN_ID, WIN_NONCE, clamp, fmt, hexBits, lerp, minedSerial, seg, smooth, zeroRun,
} from './cast';

const voice = voiceTrack(recording);
const P = 'nips-proof-of-work-2';

// ---------------------------------------------------------------------------
// The real run. Each record is the first nonce at which a new best zero count appeared.
// ---------------------------------------------------------------------------
const TARGET = 14;
const RECORDS: Array<[number, number]> = [
  [0, 1], [2, 2], [9, 3], [13, 4], [26, 5], [153, 7], [171, 8],
  [1218, 9], [1380, 10], [2020, 11], [11929, 12], [19450, 13], [52665, 14],
];
if (sha256Hex(minedSerial(WIN_NONCE)) !== WIN_ID) throw new Error('nonce 52,665 must reproduce the recorded id');
const WIN_BITS = hexBits(WIN_ID);
if (zeroRun(WIN_BITS) !== TARGET) throw new Error('the mined id must have 14 zero bits');
const idCache = new Map<number, number[]>();
const bitsFor = (n: number): number[] => {
  let b = idCache.get(n);
  if (!b) {
    b = hexBits(sha256Hex(minedSerial(n)));
    if (idCache.size > 400) idCache.clear();
    idCache.set(n, b);
  }
  return b;
};
const LEDGER: Array<[number, number]> = [[2, 2], [26, 5], [2020, 11], [11929, 12], [19450, 13], [52665, 14]];

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const CARD = { x: 60, y: 150, w: 360 };
const TAG_ROW_Y = CARD.y + 22 + 3 * 50; // top of the tags row
const CHIP_Y = TAG_ROW_Y + 9;
const CHIP_H = 32;
const CHIPS = [
  { x: 84, w: 82 },
  { x: 174, w: 92 },
  { x: 274, w: 44 },
];
const BIG = [
  { x: 530, w: 236 },
  { x: 790, w: 190 },
  { x: 1004, w: 120 },
];
const BIG_Y = 290;
// once mining starts the card folds down to its tag, drawn bigger
const TAGBIG = [
  { x: 70, w: 128 },
  { x: 208, w: 140 },
  { x: 358, w: 70 },
];
const TAGBIG_Y = 300;
const TAGBIG_H = 56;
const BIG_H = 92;
const PITCH = 24;
const CELL = PITCH * 0.86;
const GX = 800;
const GX_L = 90;
const GY = 176;
const GW = 15 * PITCH + CELL;
const RING = { x: 612, y: 340, r: 84 };
const LED = { nx: 640, ax: 664, zx: 694, y0: 238, dy: 46 };
const TRACK = { x0: 560, x1: 1180, y: 100, max: 60000 };
const trackX = (n: number) => lerp(TRACK.x0, TRACK.x1, n / TRACK.max);
const STEPS = ['bump', 'serialize', 'hash', 'look'];
const BARS = { base: 500, H: 330, w: 104 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string) => tl.channel(name, 0);
  const c = {
    cardIn: ch('cardIn'), tagRow: ch('tagRow'), big1: ch('big1'), big1l: ch('big1l'), big2: ch('big2'), big2l: ch('big2l'),
    big3: ch('big3'), big3l: ch('big3l'), fill14: ch('fill14'), collapse: ch('collapse'), gridIn: ch('gridIn'),
    ringIn: ch('ringIn'), step: ch('step'), clock: ch('clock'), ringOut: ch('ringOut'), nonce: ch('nonce'),
    ledger: ch('ledger'), trackIn: ch('trackIn'), tick10: ch('tick10'), tick20: ch('tick20'), tick40: ch('tick40'),
    doubling: ch('doubling'), win: ch('win'), winHex: ch('winHex'), again: ch('again'), l4Out: ch('l4Out'),
    slide: ch('slide'), gateIn: ch('gateIn'), pulse: ch('pulse'), sweep: ch('sweep'), compare: ch('compare'),
    open: ch('open'), checkBar: ch('checkBar'), madeBar: ch('madeBar'), logU: ch('logU'), bar36: ch('bar36'),
    bracket: ch('bracket'), checkTick: ch('checkTick'), motto: ch('motto'), trackOut: ch('trackOut'),
    cardFold: ch('cardFold'), realRun: ch('realRun'), lastHint: ch('lastHint'),
  };
  const v = voice;

  // line 0 — the nonce tag, exploded big
  tl.tween(c.cardIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(c.tagRow, 1, { at: v.on(0, 'one extra'), dur: 0.6, ease: ease.enter });
  tl.tween(c.big1, 1, { at: v.on(0, 'first slot'), dur: 0.5, ease: ease.pop });
  tl.tween(c.big1l, 1, { at: v.on(0, 'nonce'), dur: 0.4, ease: ease.enter });
  tl.tween(c.big2, 1, { at: v.on(0, 'second'), dur: 0.5, ease: ease.pop });
  tl.tween(c.big2l, 1, { at: v.on(0, 'counter'), dur: 0.4, ease: ease.enter });
  tl.tween(c.big3, 1, { at: v.on(0, 'third'), dur: 0.5, ease: ease.pop });
  tl.tween(c.big3l, 1, { at: v.on(0, 'difficulty'), dur: 0.4, ease: ease.enter });
  tl.tween(c.fill14, 1, { at: v.on(0, 'fourteen'), dur: 0.5, ease: ease.pop });

  // line 1 — the loop
  tl.tween(c.collapse, 1, { at: v.at(1) - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(c.gridIn, 1, { at: v.at(1), dur: 0.9, ease: ease.enter });
  tl.tween(c.ringIn, 1, { at: v.at(1) + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(c.step, 1, { at: v.on(1, 'bump'), dur: 0.3, ease: ease.move });
  tl.tween(c.step, 2, { at: v.on(1, 're-serialize'), dur: 0.3, ease: ease.move });
  tl.tween(c.step, 3, { at: v.on(1, 're-hash'), dur: 0.3, ease: ease.move });
  tl.tween(c.step, 4, { at: v.on(1, 'look'), dur: 0.3, ease: ease.move });
  tl.tween(c.clock, 1, { at: v.on(1, 'refreshing'), dur: 1.0, ease: ease.move });
  // the counter: one demo bump, then a few laps; then the real run replays from 0
  const laps: Array<[number, number]> = [];
  tl.set(c.nonce, 0, 0);
  tl.set(c.nonce, 1, v.on(1, 'bump'));
  for (let k = 0; k < 4; k++) laps.push([v.after(1, 'zeros') + 0.8 + k * 1.3, 2 + k]);
  for (const [at, n] of laps) tl.set(c.nonce, n, at);
  tl.tween(c.ringOut, 1, { at: v.at(2), dur: 0.5, ease: ease.move });
  tl.tween(c.cardFold, 1, { at: v.at(2), dur: 0.9, ease: ease.move });
  tl.tween(c.realRun, 1, { at: v.on(2, 'real run'), dur: 0.5, ease: ease.enter });
  tl.tween(c.nonce, 0, { at: v.at(2), dur: 0.4, ease: ease.linear });

  // line 2 — the real run, records on the words
  tl.tween(c.nonce, 2, { at: v.on(2, 'two') - 0.5, dur: 0.5, ease: ease.linear });
  tl.tween(c.nonce, 26, { at: v.on(2, 'twenty') - 0.9, dur: 0.9, ease: ease.linear });
  tl.tween(c.nonce, 2020, { at: v.on(2, 'twenty#2') - 1.4, dur: 1.4, ease: ease.linear });
  tl.tween(c.ledger, 1, { at: v.on(2, 'two') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(c.ledger, 2, { at: v.on(2, 'twenty') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(c.ledger, 3, { at: v.on(2, 'twenty#2') - 0.05, dur: 0.3, ease: ease.enter });

  // line 3 — the wall: a steady 3,944 nonces a second from 2,020 to 52,665
  const wallA = v.on(3, 'from');
  const wallB = v.at(4);
  tl.tween(c.trackIn, 1, { at: wallA, dur: 0.6, ease: ease.enter });
  tl.tween(c.nonce, WIN_NONCE, { at: wallA, dur: wallB - wallA, ease: ease.linear });
  const tAt = (n: number) => wallA + ((n - 2020) / (WIN_NONCE - 2020)) * (wallB - wallA);
  tl.tween(c.ledger, 4, { at: tAt(11929), dur: 0.3, ease: ease.enter });
  tl.tween(c.ledger, 5, { at: tAt(19450), dur: 0.3, ease: ease.enter });
  tl.tween(c.lastHint, 1, { at: v.on(3, 'last'), dur: 0.4, ease: ease.enter });
  tl.tween(c.tick10, 1, { at: v.on(3, 'ten'), dur: 0.4, ease: ease.enter });
  tl.tween(c.tick20, 1, { at: v.on(3, 'twenty'), dur: 0.4, ease: ease.enter });
  tl.tween(c.tick40, 1, { at: v.on(3, 'forty'), dur: 0.4, ease: ease.enter });
  tl.tween(c.doubling, 1, { at: v.on(3, 'each extra'), dur: 0.5, ease: ease.enter });

  // line 4 — nonce 52,665: fourteen zeros
  tl.tween(c.ledger, 6, { at: v.at(4), dur: 0.4, ease: ease.pop });
  tl.tween(c.trackOut, 1, { at: v.at(4) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(c.win, 1, { at: v.on(4, 'fourteen') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.winHex, 1, { at: v.on(4, 'digest'), dur: 0.6, ease: ease.enter });
  tl.tween(c.again, 1, { at: v.on(4, 'recomputed'), dur: 0.5, ease: ease.enter });

  // line 5 — the relay checks it in one hash
  tl.tween(c.l4Out, 1, { at: v.at(5), dur: 0.5, ease: ease.move });
  tl.tween(c.slide, 1, { at: v.at(5), dur: 1.1, ease: ease.move });
  tl.tween(c.gateIn, 1, { at: v.on(5, 'relay'), dur: 0.6, ease: ease.enter });
  tl.tween(c.pulse, 1, { at: v.on(5, 'checks'), dur: 0.9, ease: ease.move });
  tl.tween(c.sweep, 1, { at: v.on(5, 'count'), dur: 0.8, ease: ease.linear });
  tl.tween(c.compare, 1, { at: v.on(5, 'compare'), dur: 0.4, ease: ease.pop });
  tl.tween(c.open, 1, { at: v.on(5, 'done'), dur: 0.7, ease: ease.move });
  tl.tween(c.checkBar, 1, { at: v.on(5, 'about'), dur: 0.5, ease: ease.enter });
  tl.tween(c.madeBar, 1, { at: v.on(5, 'making'), dur: 0.9, ease: ease.move });

  // line 6 — a doubling scale: 2^14 against 2^36, and the check
  tl.tween(c.logU, 1, { at: v.at(6) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(c.bar36, 1, { at: v.on(6, 'thirty-six-bit'), dur: 1.0, ease: ease.move });
  tl.tween(c.bracket, 1, { at: v.on(6, 'four million'), dur: 0.6, ease: ease.enter });
  tl.tween(c.checkTick, 1, { at: v.on(6, 'checking'), dur: 0.5, ease: ease.pop });
  tl.tween(c.motto, 1, { at: v.on(6, 'next') - 0.2, dur: 0.6, ease: ease.enter });
  return { tl, cam, c };
}
const scene = buildScene();

function Clock({ x, y, turn, opacity }: { x: number; y: number; turn: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const a = turn * Math.PI * 2 - Math.PI / 2;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={14} fill="none" stroke={NOTE_LIT} strokeWidth={2.5} />
      <path d={`M${x},${y} L${x + 9 * Math.cos(a)},${y + 9 * Math.sin(a)}`} stroke={NOTE_LIT} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (k: keyof typeof c) => s.get(c[k]);
  const t = s.t;
  const nonce = Math.round(g('nonce'));
  const bits = nonce === WIN_NONCE ? WIN_BITS : bitsFor(nonce);
  const zeros = zeroRun(bits);
  const win = g('win');
  const slide = g('slide');
  const gx = lerp(GX, GX_L, slide);
  const collapse = g('collapse');
  const ringOp = g('ringIn') * (1 - g('ringOut'));
  const step = g('step');
  const ledger = g('ledger');
  const l4Out = g('l4Out');
  const logU = g('logU');
  const ledgerOp = 1 - l4Out;
  const cardFold = g('cardFold');
  const chipsOp = g('cardIn') * (1 - slide);
  const cardOp = chipsOp * (1 - cardFold);
  const f = smooth(cardFold);

  // rehash flip: each change of nonce re-flips the grid briefly while slow, instantly while racing
  const settle = () => 1;

  // ---- the nonce tag chips, flying from the big exploded view into the card's tags row ----
  const e = smooth(collapse);
  const chips: ReactNode[] = [];
  const bigOps = [g('big1'), g('big2'), g('big3')];
  const labels = ['name', 'counter', 'aim'];
  const labelOps = [g('big1l'), g('big2l'), g('big3l')];
  const fill14 = g('fill14');
  const values = ['nonce', String(nonce), fill14 > 0.5 ? '14' : '?'];
  const colors = [ID_LIT, NOTE_LIT, fill14 > 0.5 ? GOOD : DIM];
  for (let i = 0; i < 3; i++) {
    const op = bigOps[i] * chipsOp;
    if (op <= 0.01) continue;
    const x = lerp(lerp(BIG[i].x, CHIPS[i].x, e), TAGBIG[i].x, f);
    const y = lerp(lerp(BIG_Y, CHIP_Y, e), TAGBIG_Y, f);
    const w = lerp(lerp(BIG[i].w, CHIPS[i].w, e), TAGBIG[i].w, f);
    const h = lerp(lerp(BIG_H, CHIP_H, e), TAGBIG_H, f);
    const fs = lerp(lerp(52, 20, e), 32, f);
    const pop = i === 2 ? 1 + 0.15 * Math.sin(Math.PI * fill14) : 1;
    chips.push(
      <g key={i} opacity={op} transform={`translate(${x + w / 2} ${y + h / 2}) scale(${pop}) translate(${-x - w / 2} ${-y - h / 2})`}>
        <rect x={x} y={y} width={w} height={h} rx={lerp(16, 6, e)} fill={SHEET} stroke={i === 1 ? NOTE : i === 2 && fill14 > 0.5 ? GOOD : ID} strokeWidth={lerp(3, 1.5, e)} strokeDasharray={i === 2 && fill14 < 0.5 ? '8 6' : undefined} />
        <text x={x + w / 2} y={y + h / 2 + fs * 0.36} textAnchor="middle" fontSize={fs} fontFamily={MONO} fontWeight={700} fill={colors[i]}>
          {values[i]}
        </text>
        <Txt x={x + w / 2} y={BIG_Y + BIG_H + 44} size={30} color={INK} opacity={labelOps[i] * (1 - clamp(e * 3))}>
          {labels[i]}
        </Txt>
      </g>,
    );
  }
  const bracketOp = bigOps[0] * (1 - clamp(e * 2));

  // tags row and card
  const rowGlow = g('tagRow');
  const clock = g('clock');

  // ---- the ledger ----
  const ledgerRows: ReactNode[] = [];
  for (let i = 0; i < LEDGER.length; i++) {
    const u = clamp(ledger - i);
    if (u <= 0.01) continue;
    const [n, z] = LEDGER[i];
    const last = i === 5;
    const y = LED.y0 + i * LED.dy;
    const col = last ? GOOD : i >= 3 ? ID_LIT : INK;
    ledgerRows.push(
      <g key={i} opacity={u * ledgerOp} transform={`translate(${(1 - u) * -20} 0)`}>
        <Txt x={LED.ax} y={y} size={last ? 38 : 32} anchor="middle" mono weight={700} color={DIM}>
          <tspan fill={last ? GOOD : NOTE_LIT}>{fmt(n).padStart(6, '\u2007')}</tspan>
          <tspan>{' → '}</tspan>
          <tspan fill={col}>{String(z).padEnd(2, '\u2007')}</tspan>
        </Txt>
      </g>,
    );
  }

  // ---- the track (the wall) ----
  const trackOp = g('trackIn') * (1 - g('trackOut'));

  // ---- L5/L6 bars ----
  const checkBar = g('checkBar');
  const madeBar = g('madeBar');
  const bar36 = g('bar36');
  const H = BARS.H;
  const hMadeLin = H;
  const LOG_TOP = 11;
  const hMadeLog = (Math.log10(2 ** 14) / LOG_TOP) * H;
  const hMade = lerp(hMadeLin, hMadeLog, smooth(logU)) * madeBar;
  const h36 = (Math.log10(2 ** 36) / LOG_TOP) * H * bar36;
  const xCheck = lerp(1060, 780, smooth(logU));
  const xMade = lerp(840, 920, smooth(logU));
  const x36 = 1060;

  // live label
  const racing = nonce > 30 && nonce < WIN_NONCE && !isHeld(t);
  const liveOp = g('gridIn') * (1 - l4Out) * (1 - win) * (1 - g('trackIn'));

  // gate and check pulse
  const gateOp = g('gateIn');
  const pulse = g('pulse');
  const sweep = g('sweep');
  const open = g('open');

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />

      {/* ---- the note ---- */}
      {cardOp > 0.01 && (
        <g>
          <Txt x={CARD.x + CARD.w / 2} y={CARD.y - 22} size={30} color={NOTE} opacity={cardOp}>
            the event
          </Txt>
          <NoteCard
            p={P}
            x={CARD.x}
            y={CARD.y}
            w={CARD.w}
            labelW={0}
            size={24}
            opacity={cardOp}
            rows={[
              { label: '', value: '8e0d3d3e…' },
              { label: '', value: String(CREATED_AT), glow: clock > 0 && clock < 1 ? Math.sin(Math.PI * clock) : 0 },
              { label: '', value: 'kind 1' },
              { label: '', value: '', glow: rowGlow * (1 - e * 0.6), opacity: rowGlow },
              { label: '', value: CONTENT, color: NOTE_LIT },
            ]}
          />
          <Clock x={CARD.x + CARD.w - 30} y={CARD.y + 22 + 50 + 25} turn={clock} opacity={clock > 0 ? cardOp : 0} />
          <Txt x={CARD.x + CARD.w + 16} y={CARD.y + 50} size={24} anchor="start" color={NOTE_LIT} opacity={clock > 0 ? cardOp * clamp(clock * 2) : 0}>
            spec: refresh the time too
          </Txt>
        </g>
      )}
      {/* exploded brackets of the tag */}
      {bracketOp > 0.01 && (
        <g opacity={bracketOp}>
          <path d={`M${516},${BIG_Y - 6} h-12 v${BIG_H + 12} h12`} fill="none" stroke={DIM} strokeWidth={4} />
          <path d={`M${1140},${BIG_Y - 6} h12 v${BIG_H + 12} h-12`} fill="none" stroke={DIM} strokeWidth={4} />
          <Txt x={840} y={BIG_Y - 46} size={30} color={NOTE} opacity={g('tagRow')}>
            the nonce tag
          </Txt>
          <Txt x={BIG[2].x + BIG[2].w / 2} y={BIG_Y + BIG_H + 84} size={30} color={GOOD} opacity={fill14}>
            14 zero bits
          </Txt>
        </g>
      )}
      {chips}
      <Txt x={250} y={TAGBIG_Y - 26} size={30} color={NOTE} opacity={chipsOp * f}>
        the nonce tag
      </Txt>
      <Txt x={250} y={TAGBIG_Y + TAGBIG_H + 46} size={26} color={DIM} weight={500} opacity={chipsOp * f * g('realRun') * (1 - g('doubling'))}>
        a real run, time kept fixed
      </Txt>

      {/* ---- the loop ring ---- */}
      {ringOp > 0.01 && (
        <g opacity={ringOp}>
          <path d={`M${CARD.x + CARD.w + 4},${TAG_ROW_Y + 25} L${RING.x - RING.r - 6},${RING.y}`} stroke={NOTE} strokeWidth={2.5} strokeDasharray="6 8" strokeDashoffset={-t * 30} />
          <path d={`M${RING.x + RING.r + 6},${RING.y} L${GX - 10},${RING.y}`} stroke={ID} strokeWidth={2.5} strokeDasharray="6 8" strokeDashoffset={-t * 30} />
          <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke={ID} strokeWidth={3} opacity={0.6} />
          {STEPS.map((_, i) => {
            const a = -Math.PI / 2 + (i * Math.PI) / 2;
            const on = step >= i + 1 && step < i + 2 ? 1 : step >= 4 ? 0.5 : 0.25;
            return <circle key={i} cx={RING.x + RING.r * Math.cos(a)} cy={RING.y + RING.r * Math.sin(a)} r={9} fill={on >= 1 ? NOTE_LIT : ID} opacity={on >= 1 ? 1 : 0.7} />;
          })}
          {(() => {
            const a = -Math.PI / 2 + (step >= 4 ? t * 3 : ((Math.max(1, step) - 1) * Math.PI) / 2);
            return <circle cx={RING.x + RING.r * Math.cos(a)} cy={RING.y + RING.r * Math.sin(a)} r={6} fill={RUN} />;
          })()}
          <Txt x={RING.x} y={RING.y + 10} size={28} color={step >= 4 ? DIM : NOTE_LIT}>
            {step < 1 ? 'loop' : STEPS[Math.min(3, Math.floor(step + 1e-6) - 1)]}
          </Txt>
          <Txt x={RING.x} y={RING.y + RING.r + 44} size={24} color={DIM} weight={500} opacity={step >= 4 ? 1 : 0}>
            and again
          </Txt>
        </g>
      )}

      {/* ---- the id grid ---- */}
      <IdGrid
        p={P}
        x={gx}
        y={GY}
        pitch={PITCH}
        bits={bits}
        t={t}
        settle={settle}
        run={zeros}
        tone={win > 0.5 ? 'good' : 'lit'}
        opacity={g('gridIn')}
        shine={t}
      />
      {/* aim marker on row 0 */}
      {g('gridIn') > 0.01 && (
        <g opacity={g('gridIn')}>
          <path d={`M${gx + TARGET * PITCH - 2},${GY - 14} V${GY + PITCH + 4}`} stroke={GOOD} strokeWidth={3} strokeDasharray="5 4" />
          <Txt x={gx + TARGET * PITCH - 2} y={GY - 22} size={24} color={GOOD}>
            aim 14
          </Txt>
          <Txt x={gx} y={GY - 22} size={24} anchor="start" color={ID_LIT} opacity={liveOp}>
            {racing ? 'hashing…' : `this id: ${zeros} zero${zeros === 1 ? '' : 's'}`}
          </Txt>
        </g>
      )}

      {/* ---- ledger of records ---- */}
      {ledger > 0.01 && ledgerOp > 0.01 && (
        <g>
          <Txt x={LED.ax} y={LED.y0 - 44} size={22} color={DIM} weight={500} opacity={ledgerOp}>
            nonce → zeros
          </Txt>
          {ledgerRows}
          {ledger <= 5.001 && g('lastHint') > 0.01 && (
            <Txt x={LED.ax} y={LED.y0 + 5 * LED.dy} size={32} anchor="middle" mono weight={700} color={DIM} opacity={g('lastHint') * ledgerOp}>
              <tspan>{'?'.padStart(6, '\u2007')}</tspan>
              <tspan>{' → '}</tspan>
              <tspan fill={GOOD}>14</tspan>
            </Txt>
          )}
        </g>
      )}

      {/* ---- the wall: nonce track ---- */}
      {trackOp > 0.01 && (
        <g opacity={trackOp}>
          <line x1={TRACK.x0} y1={TRACK.y} x2={TRACK.x1} y2={TRACK.y} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <line x1={TRACK.x0} y1={TRACK.y} x2={trackX(Math.min(g('nonce'), TRACK.max))} y2={TRACK.y} stroke={NOTE} strokeWidth={6} strokeLinecap="round" />
          {(
            [
              [10000, g('tick10')],
              [20000, g('tick20')],
              [40000, g('tick40')],
            ] as Array<[number, number]>
          ).map(([n, u]) => (
            <g key={n} opacity={u}>
              <line x1={trackX(n)} y1={TRACK.y - 10} x2={trackX(n)} y2={TRACK.y + 10} stroke={INK} strokeWidth={2} />
              <Txt x={trackX(n)} y={TRACK.y - 20} size={22} color={INK} weight={500}>
                {fmt(n)}
              </Txt>
            </g>
          ))}
          {[11929, 19450].map((n) =>
            g('nonce') >= n ? <circle key={n} cx={trackX(n)} cy={TRACK.y} r={9} fill={ID_LIT} stroke={RUN} strokeWidth={2} /> : null,
          )}
          <circle cx={trackX(Math.min(g('nonce'), TRACK.max))} cy={TRACK.y} r={8} fill={NOTE_LIT} />
          <Txt x={TRACK.x0 - 14} y={TRACK.y + 8} size={22} anchor="end" color={DIM} weight={500}>
            nonce
          </Txt>
          <Txt x={250} y={470} size={27} color={NOTE_LIT} opacity={g('doubling')}>
            each extra bit = 2× the wait
          </Txt>
        </g>
      )}

      {/* ---- the win ---- */}
      {win > 0.01 && (
        <g opacity={win * (1 - l4Out)}>
          <Txt x={gx} y={GY - 56} size={40} mono weight={700} color={GOOD} opacity={g('winHex')}>
            {['0', '0', '0', '2'].map((d, i) => (
              <tspan key={i} x={gx + i * 4 * PITCH + (3 * PITCH + CELL) / 2} textAnchor="middle">
                {d}
              </tspan>
            ))}
          </Txt>
          <Txt x={gx + GW / 2} y={GY - 110} size={44} weight={800} color={GOOD}>
            14 zero bits
          </Txt>
          <Txt x={gx + GW + 4} y={GY + GW + 34} size={22} anchor="end" color={GOOD} weight={500} opacity={g('again')}>
            hashed again just now
          </Txt>
        </g>
      )}

      {/* ---- L5: the relay gate and the check ---- */}
      {slide > 0.01 && (
        <Txt x={gx + GW / 2} y={GY - 56} size={28} color={NOTE_LIT} opacity={slide}>
          {`nonce ${fmt(WIN_NONCE)}`}
        </Txt>
      )}
      {gateOp > 0.01 && (
        <g>
          <Gate p={P} x={570} y={210} w={140} h={250} price="14" priceSize={72} label="relay" open={open} verdict={open} opacity={gateOp} />
          {pulse > 0.01 && pulse < 1 && (
            <circle cx={lerp(gx + GW + 10, 640, pulse)} cy={GY + 4 * PITCH} r={10} fill={RUN} opacity={Math.sin(Math.PI * pulse)} />
          )}
          {sweep > 0.01 && (
            <rect x={gx - 4 + sweep * TARGET * PITCH - 6} y={GY - 6} width={8} height={CELL + 12} rx={3} fill={RUN} opacity={sweep < 1 ? 1 : 0} />
          )}
          <Txt x={640} y={190 - 50} size={30} color={GOOD} opacity={g('compare') * (1 - logU)}>
            14 ≥ 14
          </Txt>
          <Txt x={640} y={190 - 50} size={26} color={DIM} weight={500} opacity={pulse > 0 && g('compare') < 0.5 ? clamp(pulse * 3) : 0}>
            1 hash
          </Txt>
        </g>
      )}
      {checkBar > 0.01 && (
        <g>
          {/* baseline */}
          <line x1={760} y1={BARS.base} x2={1200} y2={BARS.base} stroke={DIM} strokeWidth={2} />
          {/* check */}
          <rect x={xCheck} y={BARS.base - 4} width={BARS.w} height={4} rx={2} fill={GOOD} opacity={checkBar} />
          <circle cx={xCheck + BARS.w / 2} cy={BARS.base - 4} r={8} fill={GOOD} opacity={checkBar * (0.7 + 0.3 * Math.sin(t * 5))} />
          <Txt x={xCheck + BARS.w / 2} y={BARS.base - 30} size={24} color={GOOD} opacity={checkBar}>
            1 hash ≈ 2 µs
          </Txt>
          <Txt x={xCheck + BARS.w / 2} y={BARS.base + 34} size={24} color={INK} opacity={checkBar}>
            check
          </Txt>
          <Txt x={xCheck + BARS.w / 2} y={BARS.base + 64} size={20} color={DIM} weight={500} opacity={checkBar * (1 - logU)}>
            Hashcash’s estimate
          </Txt>
        </g>
      )}
      {logU > 0.01 && (
        <g opacity={logU}>
          <Txt x={1200} y={BARS.base + 70} size={22} anchor="end" color={DIM} weight={500}>
            hashes, log scale
          </Txt>
          {[3, 6, 9].map((e10) => {
            const y = BARS.base - (e10 / LOG_TOP) * H;
            return (
              <g key={e10}>
                <line x1={764} y1={y} x2={1166} y2={y} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 6" opacity={0.7} />
                <Txt x={1172} y={y + 8} size={22} anchor="start" color={DIM} weight={500}>
                  {`10${['³', '⁶', '⁹'][e10 / 3 - 1]}`}
                </Txt>
              </g>
            );
          })}
        </g>
      )}
      {madeBar > 0.01 && (
        <g>
          <rect x={xMade} y={BARS.base - hMade} width={BARS.w} height={hMade} rx={6} fill={`url(#${P}-lit)`} />
          <Txt x={xMade + BARS.w / 2} y={BARS.base - hMade - 16} size={26} color={ID_LIT} opacity={madeBar}>
            {logU < 0.5 ? `${fmt(WIN_NONCE)} hashes` : '2¹⁴'}
          </Txt>
          <Txt x={xMade + BARS.w / 2} y={BARS.base + 34} size={24} color={INK} opacity={madeBar}>
            {logU < 0.5 ? 'making it' : '14 bits'}
          </Txt>
        </g>
      )}
      {bar36 > 0.01 && (
        <g>
          <rect x={x36} y={BARS.base - h36} width={BARS.w} height={h36} rx={6} fill={`url(#${P}-lit)`} opacity={0.95} />
          <Txt x={x36 + BARS.w / 2} y={BARS.base - h36 - 16} size={26} color={ID_LIT}>
            2³⁶
          </Txt>
          <Txt x={x36 + BARS.w / 2} y={BARS.base + 34} size={24} color={INK}>
            36 bits
          </Txt>
        </g>
      )}
      {g('bracket') > 0.01 && (
        <g opacity={g('bracket')}>
          <path d={`M${xMade + BARS.w},${BARS.base - hMade} H${x36 - 8}`} stroke={RUN} strokeWidth={2} strokeDasharray="6 6" />
          <path d={`M${x36 - 14},${BARS.base - hMade} V${BARS.base - h36}`} stroke={RUN} strokeWidth={3} />
          <path d={`M${x36 - 22},${BARS.base - h36 + 12} L${x36 - 14},${BARS.base - h36} L${x36 - 6},${BARS.base - h36 + 12}`} fill="none" stroke={RUN} strokeWidth={3} />
          <Txt x={x36 - 30} y={BARS.base - (hMade + h36) / 2 + 12} size={34} weight={800} color={RUN} anchor="end">
            ≈ 4 million ×
          </Txt>
        </g>
      )}
      <Txt x={640} y={84} size={34} weight={700} color={INK} opacity={g('motto')}>
        hard to make, easy to check
      </Txt>
      {g('checkTick') > 0.01 && (
        <circle cx={xCheck + BARS.w / 2} cy={BARS.base - 4} r={16 * g('checkTick')} fill="none" stroke={GOOD} strokeWidth={3} opacity={1 - 0.5 * g('checkTick')} />
      )}
    </Camera>
  );
}

// held: the counter sits still on a record
const HOLDS: Array<[number, number]> = (() => {
  const v = voice;
  return [
    [0, v.on(2, 'two') - 0.5],
    [v.on(2, 'two'), v.on(2, 'twenty') - 0.9],
    [v.on(2, 'twenty'), v.on(2, 'twenty#2') - 1.4],
    [v.on(2, 'twenty#2'), v.on(3, 'from')],
    [v.at(4), 1e9],
  ];
})();
function isHeld(t: number): boolean {
  return HOLDS.some(([a, b]) => t >= a && t < b);
}

export const vizScene = () => scene;
