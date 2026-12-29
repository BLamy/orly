// Electric Streams, chapter 4: a retried append lands twice; then batches carry three headers, a gate checks each one
// against a small register before a byte lands, and retries, gaps and a zombie twin all fail to put a second copy down.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  Actor,
  BAD,
  CastDefs,
  Cell,
  DIM,
  Example,
  FLAG_LIT,
  Flag,
  GOOD,
  GREY,
  INK,
  Packet,
  READER,
  READER_LIT,
  SOFT,
  TAPE_LIT,
  TAPE_PALE,
  TapeBody,
  TapeText,
  Tick,
  Txt,
  WRITER,
  WRITER_LIT,
  arc,
  blip,
  cellCX,
  cellX,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  win,
} from './cast';
import type { CellLook, TapeGeo } from './cast';

const voice = voiceTrack(recording);
const UID = 'electric-streams-4';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tAsk = voice.on(0, 'ask');
const tTwice = voice.on(0, 'twice');
const tSame = voice.on(0, 'same bytes');
const tWrites = voice.on(0, 'Writes');
const tRetry = voice.on(0, 'Retry');
const tBad = voice.on(0, 'bad connection');
const tLandTwice = voice.on(0, 'land twice');
const tSigns = voice.on(1, 'signs');
const tId = voice.on(1, 'stable');
const tEpoch = voice.on(1, 'epoch');
const tSeq = voice.on(1, 'sequence');
const tRegister = voice.on(2, 'register');
const tHighest = voice.on(2, 'highest');
const tEveryBatch = voice.on(2, 'Every batch');
const tAgainst = voice.on(2, 'against');
const tCheckReg = voice.on(2, 'register#2');
const tBefore = voice.on(2, 'before');
const tZero = voice.on(3, 'zero');
const tOne = voice.on(3, 'one');
const tExactly = voice.on(3, 'exactly');
const tOpens = voice.on(3, 'gate opens');
const tBytesLand = voice.on(3, 'bytes land');
const tAdvances = voice.on(3, 'advances');
const tNetwork = voice.on(4, 'network');
const tBatchTwo = voice.on(4, 'Batch two');
const tLands2 = voice.on(4, 'lands');
const tAckBack = voice.on(4, 'its acknowledgment');
const tDies = voice.on(4, 'dies');
const tCannot = voice.on(4, 'cannot');
const tRetries = voice.on(5, 'retries');
const tRegSays = voice.on(5, 'register');
const tAlready = voice.on(5, 'already');
const tNothing = voice.on(5, 'Nothing');
const tResends = voice.on(5, 're-sends');
const tSameTape = voice.on(5, 'Same tape');
const tFire = voice.on(6, 'fire');
const tExactlyOnce = voice.on(6, 'Exactly once');
const tIfStore = voice.on(6, 'if the store');
const tSaves = voice.on(6, 'saves');
const tGap = voice.on(7, 'If batch');
const tExpects = voice.on(7, 'expects');
const tAnswers = voice.on(7, 'server answers');
const tWants = voice.on(7, 'number it wants');
const tBackfills = voice.on(7, 'producer backfills');
const tCrash = voice.on(8, 'crashed');
const tRestarts = voice.on(8, 'restarts');
const tHigher = voice.on(8, 'higher');
const tTwin = voice.on(8, 'forgotten twin');
const tStill = voice.on(8, 'still writing');
const tRefused = voice.on(8, 'refused');
const tTold = voice.on(8, 'told');
const tOneReg = voice.on(9, 'One register');
const tTrue = voice.on(9, 'true');

// ── geometry ───────────────────────────────────────────────────────────────
const G: TapeGeo = { x0: 100, y: 300, w: 108, h: 96 };
const RAIL = G.y - 16;
const CY = G.y + G.h / 2;
const LABEL_Y = 486;
const PROD = { cx: 170, cy: 140, w: 220, h: 96 };
const TWIN = { cx: 170, cy: 238, w: 220, h: 56 };
const GATE_X = 610;
const GATE_Y = 160;
const REG = { cx: 905, cy: 150, w: 340, h: 124 };
const BAND = { x: 360, w: 54 };
const STOP_X = GATE_X - 74; // where a batch waits at the gate
const PAST_X = GATE_X + 56;
const WORDS = ['seq 0', 'seq 1', 'seq 2', 'seq 3', 'seq 4', 'seq 5', 'seq 6', 'seq 7', '', ''];
// the doubled payment is wiped off the tape before the protocol starts, so batch seq k lands in cell k
const tClear = tRegister - 0.8;

// ── what happens, in order ─────────────────────────────────────────────────
interface Batch {
  text: string;
  depart: number;
  /** reaches the gate (or, for the first two, the tape directly) */
  arrive: number;
  /** gate opens for it; omit if refused / held */
  open?: number;
  /** lands in this cell */
  cell?: number;
  /** the payment that goes straight onto the tape, before the protocol: its cell */
  pay?: number;
  land?: number;
  /** turns back at this time (refused) */
  turn?: number;
  from?: 'prod' | 'twin' | 'card';
  color?: string;
}
const ARR = 0.75;
const DROP = 0.55;
const seq0Arrive = tAgainst;
const batches: Batch[] = [
  // line 0: no gate yet, straight onto the tape
  { text: 'pay $5', depart: tRetry, arrive: tRetry + 0.8, pay: 0, land: tRetry + 0.8 },
  { text: 'pay $5', depart: tBad + 0.4, arrive: tBad + 1.3, pay: 1, land: tBad + 1.3 },
  // line 2-3: seq 0 waits at the gate, then seq 1
  { text: 'seq 0', depart: seq0Arrive - 0.9, arrive: seq0Arrive, open: tZero - 0.1, cell: 0, land: tZero + 0.45, from: 'card' },
  { text: 'seq 1', depart: tOne, arrive: tOne + ARR, open: tOpens, cell: 1, land: tBytesLand },
  // line 4: seq 2 lands, its receipt dies
  { text: 'seq 2', depart: tBatchTwo - 0.75, arrive: tBatchTwo, open: tBatchTwo + 0.05, cell: 2, land: tLands2 },
  // line 5: seq 2 again, held: nothing appended
  { text: 'seq 2 again', depart: tRetries, arrive: tRetries + 0.9, turn: tResends },
  // line 6: fire and forget
  ...[0, 1, 2].map((k) => ({ text: `seq ${3 + k}`, depart: tFire + k * 0.32, arrive: tFire + k * 0.32 + ARR, open: tFire + k * 0.32 + ARR, cell: 3 + k, land: tFire + k * 0.32 + ARR + DROP })),
  // line 7: seq 7 too early, refused; backfill 6 then 7
  { text: 'seq 7', depart: tGap, arrive: tGap + 0.9, turn: tAnswers },
  { text: 'seq 6', depart: tBackfills - 0.3, arrive: tBackfills + 0.45, open: tBackfills + 0.45, cell: 6, land: tBackfills + 1.0 },
  { text: 'seq 7', depart: tBackfills + 0.15, arrive: tBackfills + 0.9, open: tBackfills + 1.05, cell: 7, land: tBackfills + 1.6 },
  // line 8: the restarted producer's new epoch, and the zombie's old one
  { text: 'epoch 1', depart: tHigher - 0.2, arrive: tHigher + 0.6, turn: tHigher + 0.9 },
  { text: 'epoch 0 · seq 8', depart: tStill, arrive: tStill + 1.0, turn: tTold, from: 'twin', color: GREY },
];
const landTimes = batches.filter((b) => b.cell !== undefined).map((b) => ({ cell: b.cell as number, land: b.land as number }));
const payLand = batches.filter((b) => b.pay !== undefined).map((b) => b.land as number);

/** the register: (epoch, last seq) over time */
function register(T: number): { epoch: number; last: string } {
  let last = 'none';
  let epoch = 0;
  for (const b of batches) {
    if (b.cell !== undefined && b.land !== undefined && T >= b.land + 0.1) last = WORDS[b.cell].replace('seq ', '');
  }
  if (T >= tHigher + 0.65) {
    epoch = 1;
    last = 'none';
  }
  return { epoch, last };
}

// receipts flying back to a producer
interface Receipt {
  text: string;
  at: number;
  color: string;
  dies?: number;
  to?: 'prod' | 'twin';
}
const receipts: Receipt[] = [
  { text: '200 OK', at: tZero + 0.5, color: GOOD },
  { text: '200 OK', at: tBytesLand + 0.2, color: GOOD },
  { text: '200 OK', at: tAckBack, color: GOOD, dies: tDies },
  { text: '204 duplicate', at: tResends, color: GOOD },
  { text: '409 Conflict', at: tAnswers, color: BAD },
  { text: '403', at: tTold - 0.15, color: BAD, to: 'twin' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Gate({ open, refuse, check, opacity }: { open: number; refuse: number; check: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const col = mix(mix('#6c7f99', GOOD, open), BAD, refuse);
  const lift = open * 54;
  return (
    <g opacity={opacity}>
      {check > 0.01 && <ellipse cx={GATE_X} cy={GATE_Y} rx={70} ry={90} fill={`url(#${UID}-flagglow)`} opacity={check} />}
      {refuse > 0.01 && <ellipse cx={GATE_X} cy={GATE_Y} rx={70} ry={90} fill={`url(#${UID}-redglow)`} opacity={refuse} />}
      <rect x={GATE_X - 30} y={GATE_Y - 72} width={12} height={146} rx={4} fill="#35455c" stroke={SOFT} strokeWidth={1.5} />
      <rect x={GATE_X + 18} y={GATE_Y - 72} width={12} height={146} rx={4} fill="#35455c" stroke={SOFT} strokeWidth={1.5} />
      <g transform={`translate(0 ${-lift})`}>
        <rect x={GATE_X - 16} y={GATE_Y - 60} width={32} height={120} rx={6} fill={rgba(col, 0.35)} stroke={col} strokeWidth={3} />
        {[0, 1, 2, 3].map((k) => (
          <line key={k} x1={GATE_X - 12} x2={GATE_X + 12} y1={GATE_Y - 42 + k * 28} y2={GATE_Y - 30 + k * 28} stroke={col} strokeWidth={3} />
        ))}
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── opening: chapter 3's closed tape, read twice, then slid away ──
  const away = win(T, tWrites, 1.1, ease.move);
  const oldOp = 1 - away;
  const signsOp = 1 - win(T, 0.1, 0.5);
  const OLD: TapeGeo = { x0: 640 - 14 * 100, y: 290, w: 100, h: 100 };
  const oldShift = -760 * away;
  const OLDS: TapeGeo = { ...OLD, x0: OLD.x0 + oldShift };
  const oldWords = ['done', 'ok', 'ship', 'tag', 'notes'];
  const oldCells: CellLook[] = Array.from({ length: 14 }, (_, i) => {
    const w = i >= 9 ? oldWords[i - 9] : '';
    const x = OLDS.x0 + i * 100;
    return { word: w, num: i, fill: 1, opacity: oldOp * clamp01((x - 20) / 180) };
  });

  // ── this chapter's tape ──
  const unroll = win(T, tWrites + 0.3, 1.0, ease.draw);
  const tapeRight = lerp(G.x0, cellX(G, 10), unroll);
  const dimPay = win(T, voice.at(1), 0.8) * 0.75;
  const cleared = win(T, tClear, 0.7, ease.move);
  const cells: CellLook[] = WORDS.map((w, i) => {
    const isPay = i < 2 && cleared < 1;
    const lt = landTimes.find((l) => l.cell === i);
    const fill = isPay ? win(T, payLand[i], 0.25) * (1 - cleared) : lt ? win(T, lt.land, 0.25) : 0;
    const appear = clamp01((tapeRight - cellX(G, i)) / G.w);
    return {
      word: isPay ? 'pay $5' : w,
      num: i,
      fill,
      opacity: appear,
      dy: -10 * (1 - fill),
      dim: isPay ? dimPay : 0,
      lit: i === 2 ? blip(T, tSameTape, 1.4) : i < 8 ? 0.6 * blip(T, tTrue - 0.2, 1.6) : 0,
      litColor: GOOD,
    };
  });
  const tapeGlow = 0.5 + 0.1 * Math.sin(T * 0.8);

  // producer (chapter 3's writer, renamed)
  const prodMove = win(T, tWrites, 1.1, ease.move);
  const prod = { cx: PROD.cx, cy: lerp(92, PROD.cy, prodMove), w: lerp(200, PROD.w, prodMove), h: lerp(72, PROD.h, prodMove) };
  const crash = blip(T, tCrash, 0.9);
  const shake = crash * Math.sin(T * 60) * 6;
  const epochNow = T >= tRestarts ? 1 : 0;
  const headersIn = win(T, tSigns - 0.2, 0.5);

  // header card (line 1) shrinking into seq 0
  const cardIn = win(T, tSigns, 0.6, ease.move);
  const cardOut = win(T, tRegister - 0.8, 0.6, ease.move);
  const rows = [win(T, tId - 0.1, 0.5), win(T, tEpoch - 0.1, 0.5), win(T, tSeq - 0.1, 0.5)];

  // register & gate
  const regIn = win(T, tRegister - 0.1, 0.6, ease.pop);
  const regFill = win(T, tHighest - 0.1, 0.5);
  const reg = register(T);
  const gateIn = win(T, tEveryBatch - 0.2, 0.6);
  let open = 0;
  let refuse = 0;
  for (const b of batches) {
    if (b.open !== undefined && b.land !== undefined) open = Math.max(open, win(T, b.open, 0.3) * (1 - win(T, b.land + 0.15, 0.35)));
  }
  refuse = Math.max(span(T, tGap + 0.9, tAnswers + 0.8, 0.25, 0.4), span(T, tRefused - 0.1, tTold + 1.0, 0.25, 0.4));
  const held = span(T, tRetries + 0.9, tResends + 0.6, 0.25, 0.4);
  const check = Math.max(blip(T, tCheckReg, 1.0), blip(T, tRegSays, 1.2), blip(T, tExpects, 1.2), blip(T, tExactly, 1.2), held * 0.6);
  const regHi = Math.max(blip(T, tCheckReg, 1.0), blip(T, tAlready, 1.4), blip(T, tExpects, 1.4), blip(T, tHigher + 0.65, 1.0));

  // bad network band
  const bandOp = Math.max(span(T, tBad - 0.2, tBad + 1.6, 0.3, 0.5), span(T, tNetwork, voice.end(5) + 0.4, 0.5, 0.5));

  // twin
  const twinIn = span(T, tTwin - 0.1, tOneReg + 0.2, 0.5, 0.6);

  // labels
  const L = {
    same: span(T, tSame - 0.1, tWrites + 0.4),
    doubled: span(T, tLandTwice - 0.1, voice.at(1) + 1.8),
    retry: span(T, tRetry, voice.at(1) + 1.8),
    regTitle: regIn,
    checked: span(T, tBefore - 0.1, voice.at(3) + 1.4),
    plus: span(T, tExactly - 0.1, tOpens + 0.9),
    badNet: bandOp,
    lost: span(T, tDies, voice.end(4) + 0.6),
    question: span(T, tCannot - 0.2, tResends + 1.0),
    already: span(T, tAlready - 0.1, voice.end(5) + 0.4),
    nothing: span(T, tNothing - 0.1, voice.end(5) + 0.4),
    noDouble: span(T, tSameTape - 0.1, voice.at(6) + 1.6),
    fire: span(T, tFire, voice.end(6) + 0.4),
    exactly: span(T, tExactlyOnce - 0.1, voice.end(6) + 0.6),
    together: span(T, tIfStore, voice.end(6) + 0.6),
    expects: span(T, tExpects - 0.1, tBackfills + 0.8),
    wants: span(T, tWants - 0.1, voice.end(7) + 0.6),
    restart: span(T, tRestarts, voice.end(8) + 0.4),
    epochTold: span(T, tTold, voice.end(8) + 0.6),
    oneReg: win(T, tOneReg - 0.1, 0.5),
    trueL: win(T, tTrue - 0.1, 0.5),
  };

  const packetFrom = (b: Batch): [number, number] => {
    if (b.from === 'twin') return [TWIN.cx + TWIN.w / 2 + 10, TWIN.cy];
    if (b.from === 'card') return [480, 150];
    return [PROD.cx + PROD.w / 2 + 12, PROD.cy];
  };

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── chapter 3's closed tape: read twice, then away ── */}
      {oldOp > 0.01 && (
        <g>
          <TapeBody g={OLDS} from={Math.max(40, OLDS.x0)} to={OLDS.x0 + 1400} uid={UID} opacity={oldOp} />
          {oldCells.map((c, i) => (OLDS.x0 + i * 100 + 100 > 30 ? <Cell key={i} g={OLDS} i={i} uid={UID} c={c} /> : null))}
          <TapeText g={OLDS} cells={oldCells} wordSize={24} />
          <g opacity={oldOp}>
            <rect x={OLDS.x0 + 1400 - 4} y={290 - 30} width={26} height={160} rx={8} fill={INK} />
            <Flag x={OLDS.x0 + 1400} baseY={274} h={68} text="offset 14" uid={UID} side="left" size={24} />
            <Actor cx={1100} cy={340} w={190} h={80} name="reader" glyph="reader" color={READER} uid={UID} size={28} />
            {[tAsk, tTwice].map((t, k) => {
              const u = clamp01((T - t) / 0.5);
              const back = clamp01((T - t - 0.55) / 0.5);
              if (T < t || back >= 1) return null;
              const x = back > 0 ? lerp(OLDS.x0 + 1350, 990, ease.move(back)) : lerp(990, OLDS.x0 + 1350, ease.move(u));
              return <Packet key={k} x={x} y={340 + (k ? 30 : -30)} text={back > 0 ? 'notes' : 'GET'} color={back > 0 ? TAPE_PALE : READER_LIT} size={22} />;
            })}
            {L.same > 0.01 && (
              <g opacity={L.same}>
                <Tick x={706} y={448} r={15} />
                <Txt x={730} y={448} size={28} color={GOOD} anchor="start">
                  same bytes: reads can repeat
                </Txt>
              </g>
            )}
          </g>
          {signsOp > 0.01 && (
            <g opacity={signsOp}>
              <Txt x={226} y={LABEL_Y} size={28} weight={700} anchor="start">
                catch up
              </Txt>
              <Txt x={570} y={LABEL_Y} size={28} weight={700} anchor="start">
                live
              </Txt>
              <Txt x={892} y={LABEL_Y} size={28} weight={700} anchor="start">
                closed
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── this chapter's tape ── */}
      {unroll > 0.001 && (
        <g>
          <TapeBody g={G} from={G.x0} to={Math.max(G.x0 + 1, tapeRight)} uid={UID} glow={tapeGlow} />
          {cells.map((c, i) => (
            <Cell key={i} g={G} i={i} uid={UID} c={c} />
          ))}
          <TapeText g={G} cells={cells} wordSize={24} />
        </g>
      )}
      <Example x={1190} y={556} anchor="end" opacity={win(T, tRetry, 0.5)}>
        a new example stream, made-up messages
      </Example>
      {L.doubled > 0.01 && (
        <g opacity={L.doubled}>
          <rect x={cellX(G, 0) + 2} y={G.y - 2} width={2 * G.w - 4} height={G.h + 4} rx={10} fill="none" stroke={BAD} strokeWidth={3} />
          <Txt x={cellX(G, 1)} y={RAIL - 26} size={30} weight={800} color={BAD}>
            doubled!
          </Txt>
        </g>
      )}
      <Txt x={640} y={LABEL_Y} size={28} color={INK} opacity={L.retry}>
        retry = the same message twice
      </Txt>

      {/* bad network */}
      {bandOp > 0.01 && (
        <g opacity={bandOp}>
          <rect x={BAND.x} y={64} width={BAND.w} height={196} rx={10} fill={rgba(BAD, 0.12)} stroke={rgba(BAD, 0.7)} strokeWidth={2} strokeDasharray="8 6" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <path key={k} d={`M ${BAND.x + 8} ${84 + k * 30} q 10 ${-8 + 16 * Math.sin(T * 3 + k)} 19 0 t 19 0`} fill="none" stroke={rgba(BAD, 0.7)} strokeWidth={2} />
          ))}
          <Txt x={BAND.x + BAND.w / 2} y={44 + 12} size={22} color={BAD}>
            bad network
          </Txt>
        </g>
      )}

      {/* the header card */}
      {cardIn > 0.01 && cardOut < 0.999 && (
        <g opacity={cardIn * (1 - cardOut)} transform={`translate(${lerp(0, -220, cardOut)} ${lerp(0, -15, cardOut)})`}>
          {(() => {
            const cx = 700;
            const cy = 165;
            const w = lerp(660, 120, cardOut);
            const h = lerp(190, 40, cardOut);
            return (
              <g>
                <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={16} fill="#150f2a" stroke={WRITER_LIT} strokeWidth={2.5} />
                <Txt x={cx - w / 2 + 20} y={cy - h / 2 + 2 - 16} size={22} color={WRITER_LIT} anchor="start" opacity={1 - cardOut}>
                  one batch, three headers
                </Txt>
                {[
                  ['Producer-Id: order-service-1', 'who you are'],
                  ['Producer-Epoch: 0', 'restart count'],
                  ['Producer-Seq: 0', 'batch number'],
                ].map(([hd, gloss], k) => (
                  <g key={k} opacity={rows[k] * (1 - cardOut)} transform={`translate(${-20 * (1 - rows[k])} 0)`}>
                    <rect x={cx - w / 2 + 18} y={cy - 70 + k * 52} width={420} height={40} rx={8} fill={rgba(FLAG_LIT, 0.14)} stroke={FLAG_LIT} strokeWidth={2} />
                    <Txt x={cx - w / 2 + 32} y={cy - 49 + k * 52} size={22} weight={700} font={mono} color={FLAG_LIT} anchor="start">
                      {hd}
                    </Txt>
                    <Txt x={cx - w / 2 + 456} y={cy - 49 + k * 52} size={24} color={SOFT} anchor="start">
                      = {gloss}
                    </Txt>
                  </g>
                ))}
              </g>
            );
          })()}
        </g>
      )}

      {/* register */}
      {regIn > 0.01 && (
        <g opacity={regIn}>
          {regHi > 0.01 && <ellipse cx={REG.cx} cy={REG.cy} rx={REG.w * 0.7} ry={REG.h} fill={`url(#${UID}-flagglow)`} opacity={regHi * 0.8} />}
          <rect x={REG.cx - REG.w / 2} y={REG.cy - REG.h / 2} width={REG.w} height={REG.h} rx={16} fill="#101a2a" stroke={mix(TAPE_PALE, FLAG_LIT, regHi)} strokeWidth={2.5} />
          <Txt x={REG.cx - REG.w / 2 + 18} y={REG.cy - REG.h / 2 - 20} size={24} weight={700} color={TAPE_PALE} anchor="start">
            register
          </Txt>
          <g opacity={regFill}>
            <Txt x={REG.cx - REG.w / 2 + 26} y={REG.cy - 24} size={32} weight={800} font={mono} color={INK} anchor="start">
              epoch {reg.epoch}
            </Txt>
            <Txt x={REG.cx - REG.w / 2 + 26} y={REG.cy + 26} size={32} weight={800} font={mono} color={FLAG_LIT} anchor="start">
              last seq: {reg.last}
            </Txt>
          </g>
        </g>
      )}
      <Gate open={open} refuse={refuse} check={check} opacity={gateIn} />
      <Txt x={GATE_X} y={256} size={24} color={FLAG_LIT} opacity={L.checked}>
        checked before any byte lands
      </Txt>
      <Txt x={GATE_X} y={256} size={26} weight={700} font={mono} color={GOOD} opacity={L.plus}>
        1 = 0 + 1 → ok
      </Txt>
      <Txt x={REG.cx} y={REG.cy + REG.h / 2 + 26} size={26} color={FLAG_LIT} opacity={L.already}>
        already have 2
      </Txt>
      <Txt x={REG.cx} y={REG.cy + REG.h / 2 + 26} size={26} color={FLAG_LIT} opacity={L.expects}>
        expects 6
      </Txt>

      {/* batches */}
      {batches.map((b, k) => {
        const [fx, fy] = packetFrom(b);
        if (b.from === 'card' && T < b.depart && cardOut >= 0.999) return <Packet key={k} x={fx} y={fy} text={b.text} color={WRITER_LIT} size={22} />;
        if (T < b.depart) return null;
        const direct = k < 2;
        const color = b.color ?? WRITER_LIT;
        if (direct) {
          const u = clamp01((T - b.depart) / (b.arrive - b.depart));
          if (u >= 1) return null;
          const [x, y] = arc(fx, fy, cellCX(G, b.pay as number), CY, 70, ease.move(u));
          return <Packet key={k} x={x} y={y} text={b.text} color={color} size={22} />;
        }
        // approach the gate
        if (T < b.arrive) {
          const u = ease.move(clamp01((T - b.depart) / (b.arrive - b.depart)));
          return <Packet key={k} x={lerp(fx, STOP_X, u)} y={lerp(fy, GATE_Y, u)} text={b.text} color={color} size={22} />;
        }
        // refused or held: wait, then turn back as the receipt (drawn separately)
        if (b.open === undefined) {
          if (b.turn !== undefined && T >= b.turn) return null;
          const wob = Math.sin(T * 7) * 2;
          return <Packet key={k} x={STOP_X + wob} y={GATE_Y} text={b.text} color={color} size={22} />;
        }
        // waiting for the gate to open
        if (T < b.open + 0.2) return <Packet key={k} x={STOP_X} y={GATE_Y} text={b.text} color={color} size={22} />;
        // through and down onto the tape
        const land = b.land as number;
        if (T >= land) return null;
        const u = ease.move(clamp01((T - b.open - 0.2) / (land - b.open - 0.2)));
        const [x, y] = arc(STOP_X, GATE_Y, cellCX(G, b.cell as number), CY, 10, u);
        return <Packet key={k} x={x} y={y} text={b.text} color={color} size={22} />;
      })}

      {/* receipts */}
      {receipts.map((r, k) => {
        const end = r.dies ?? r.at + 0.9;
        if (T < r.at || T > end + 0.6) return null;
        const toX = r.to === 'twin' ? TWIN.cx + TWIN.w / 2 + 40 : PROD.cx + PROD.w / 2 + 40;
        const toY = r.to === 'twin' ? TWIN.cy : PROD.cy;
        if (r.dies !== undefined && T >= r.dies) {
          const u = clamp01((T - r.dies) / 0.6);
          return (
            <g key={k} opacity={1 - u}>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => {
                const a = (j / 8) * Math.PI * 2;
                return <circle key={j} cx={BAND.x + BAND.w / 2 + Math.cos(a) * 50 * u} cy={GATE_Y + Math.sin(a) * 50 * u} r={4} fill={GOOD} />;
              })}
            </g>
          );
        }
        const dur = r.dies !== undefined ? r.dies - r.at : 0.9;
        const u = ease.move(clamp01((T - r.at) / dur));
        const x = lerp(STOP_X - 10, r.dies !== undefined ? BAND.x + BAND.w / 2 : toX, u);
        const y = lerp(GATE_Y, r.dies !== undefined ? GATE_Y : toY, u);
        const op = r.dies !== undefined ? 1 : 1 - clamp01((T - end) / 0.6);
        return <Packet key={k} x={x} y={y + (r.to === 'twin' ? 0 : 44)} text={r.text} color={r.color} size={21} opacity={op} />;
      })}
      <Txt x={BAND.x + BAND.w / 2} y={GATE_Y + 100} size={24} color={BAD} opacity={L.lost}>
        receipt lost
      </Txt>
      <Txt x={640} y={LABEL_Y} size={28} color={GOOD} opacity={L.noDouble}>
        no double write ✓
      </Txt>
      <Txt x={GATE_X} y={256} size={24} color={SOFT} opacity={L.nothing}>
        nothing appended
      </Txt>

      {/* fire and forget, exactly once */}
      <Txt x={PROD.cx} y={PROD.cy + PROD.h / 2 + 26} size={26} color={WRITER_LIT} opacity={L.fire * (1 - twinIn)}>
        fire and forget
      </Txt>
      <Txt x={640} y={LABEL_Y} size={30} weight={700} color={INK} opacity={L.exactly}>
        exactly once within an epoch
      </Txt>
      <Txt x={640} y={LABEL_Y + 38} size={24} color={SOFT} opacity={L.together}>
        if the store saves batch + register together
      </Txt>
      {L.together > 0.01 && (() => {
        const u = win(T, tSaves, 0.6, ease.draw);
        const cx = cellCX(G, 5);
        return (
          <path
            d={`M ${cx} ${RAIL - 4} C ${cx} ${230} ${REG.cx + 60} ${260} ${REG.cx + 60} ${REG.cy + REG.h / 2 + 4}`}
            fill="none"
            stroke={FLAG_LIT}
            strokeWidth={3}
            strokeDasharray="8 6"
            opacity={L.together * u}
          />
        );
      })()}

      {/* the gap */}
      <Txt x={640} y={LABEL_Y} size={26} weight={700} font={mono} color={BAD} opacity={L.wants}>
        Producer-Expected-Seq: 6
      </Txt>
      <Txt x={640} y={LABEL_Y + 36} size={24} font={mono} color={SOFT} opacity={L.wants}>
        Producer-Received-Seq: 7
      </Txt>

      {/* zombie */}
      {twinIn > 0.01 && (
        <g opacity={twinIn}>
          <rect x={TWIN.cx - TWIN.w / 2} y={TWIN.cy - TWIN.h / 2} width={TWIN.w} height={TWIN.h} rx={14} fill="#1a1c22" stroke={GREY} strokeWidth={2} strokeDasharray="7 5" />
          <Txt x={TWIN.cx} y={TWIN.cy - 10} size={24} weight={700} color={DIM}>
            zombie twin
          </Txt>
          <Txt x={TWIN.cx} y={TWIN.cy + 15} size={20} font={mono} color={DIM}>
            still epoch 0
          </Txt>
        </g>
      )}
      {refuse > 0.01 && T > tRefused - 0.2 && (
        <g opacity={refuse}>
          {[0, 1, 2, 3].map((k) => (
            <line key={k} x1={GATE_X - 48 + k * 32} x2={GATE_X - 48 + k * 32} y1={GATE_Y - 78} y2={GATE_Y + 74} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
          ))}
        </g>
      )}
      <Txt x={GATE_X} y={256} size={26} weight={700} font={mono} color={BAD} opacity={L.epochTold}>
        Producer-Epoch: 1
      </Txt>
      <Txt x={640} y={LABEL_Y} size={26} color={WRITER_LIT} opacity={L.restart}>
        restart → epoch 1
      </Txt>

      {/* the producer */}
      <g transform={`translate(${shake} 0)`}>
        <Actor cx={prod.cx} cy={prod.cy - 12 * headersIn} w={prod.w} h={prod.h} name={T < tWrites + 0.6 ? 'writer' : 'producer'} glyph="producer" color={WRITER} uid={UID} size={28} glow={crash * 0.8} glowId="redglow" dark={crash * 0.6} />
        <Txt x={prod.cx + 16} y={prod.cy + 26} size={22} font={mono} color={epochNow ? FLAG_LIT : SOFT} opacity={headersIn}>
          epoch {epochNow}
        </Txt>
      </g>
      {L.question > 0.01 && (
        <g opacity={L.question}>
          <Txt x={198} y={PROD.cy + PROD.h / 2 + 30} size={24} color={FLAG_LIT}>
            lost write or lost receipt?
          </Txt>
        </g>
      )}

      {/* one register, three headers */}
      <Txt x={640} y={LABEL_Y} size={30} weight={700} color={INK} opacity={L.oneReg}>
        one register, three headers
      </Txt>
      <Txt x={640} y={LABEL_Y + 38} size={24} color={GOOD} opacity={L.trueL}>
        true under retries and zombies
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
