// Agent Patterns, chapter 2: a document page shatters into eight numbered chunks, a worker drops under each while the
// spawn counter climbs, results land out of order into slots by chunk index and merge into one strip; a second run of
// four keeps the counter climbing to 12; a failed chunk leaves its section of the strip blank.
import { Camera, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_INK,
  AMBER_TEXT,
  Card,
  CastDefs,
  Chip,
  DIM,
  Example,
  GOLD,
  INK,
  PAPER_INK,
  ParentRing,
  RED,
  RED_TEXT,
  SOFT,
  Spot,
  TEAL_LIT,
  Tape,
  Txt,
  WakePulse,
  Worker,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  qbez,
  rgba,
  span,
  stepAt,
  win,
} from './cast';
import type { P, TapeRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'agent-patterns-2';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tNamed = voice.on(0, 'had three');
const tThisOne = voice.on(0, 'this one');
const tDocument = voice.on(0, 'document');
const tQuestion = voice.on(0, 'question');
const tRightNumber = voice.on(0, 'right number');
const tInput = voice.on(0, 'input');
const tNotCode = voice.on(0, 'not in the code');
const tSplit = voice.on(1, 'split');
const tShatters = voice.on(1, 'shatters');
const tEight = voice.on(1, 'eight chunks');
const tAlone = voice.on(1, 'handled alone');
const tSpawns = voice.on(2, 'spawns');
const tWatch = voice.on(2, 'watch the counter');
const tChildId = voice.on(2, 'every child id');
const tCountsUp = voice.on(2, 'only counts up');
const tNoTwo = voice.on(2, 'no two spawns');
const tRows = voice.on(3, 'eight rows');
const tDark = voice.on(3, 'goes dark');
const tMapping = voice.on(3, 'status says');
const tChildRows = voice.on(3, 'record which chunk');
const tTogether = voice.on(3, 'together');
const tWhatever = voice.on(4, 'whatever order');
const tSlots = voice.on(4, 'slots into place');
const tIndex = voice.on(4, 'chunk index');
const tNever = voice.on(4, 'never matters');
const tLast = voice.on(5, 'last wake');
const tFlips = voice.on(5, 'flips');
const tCollect = voice.on(5, 'collect');
const tParallel = voice.on(5, 'in parallel');
const tMerge = voice.on(5, 'merge');
const tOneResult = voice.on(5, 'one result');
const tAgain = voice.on(6, 'run it again');
const tFour = voice.on(6, 'four chunk');
const tFourWays = voice.on(6, 'four ways');
const tClimbing = voice.on(6, 'counter keeps');
const tRound = voice.on(6, 'round two');
const tFails = voice.on(7, 'fails');
const tNoOutput = voice.on(7, 'no output');
const tBlank = voice.on(7, 'blank');
const tDataSets = voice.on(7, 'data sets');
const tOneReduce = voice.on(7, 'one reduce');

// ── layout ─────────────────────────────────────────────────────────────────
const RING: P = [145, 190];
const RR = 70;
const colX = (i: number) => 340 + 120 * i;
const CARD = { y: 105, w: 100, h: 66 };
const WK = { y: 216, w: 100, h: 76 };
const SLOT = { y: 336, w: 100, h: 62 };
const LANE = 410;
const TAPE = { x: 280, y: 446, w: 950, h: 144 };
const PAGE = { x: 640, y: 262, w: 280, h: 336 };
const PAGE2 = { x: 760, y: 236, w: 220, h: 176 };
const col2X = (i: number) => 580 + 120 * i;

// the arrival order is the book's own example
const ORDER = [5, 2, 7, 0, 3, 6, 1, 4];
const ARRIVE = [tWhatever + 0.25, tWhatever + 1.05, tWhatever + 1.85, tSlots, tSlots + 0.75, tIndex + 0.2, tIndex + 0.95, tNever - 0.55];
const arriveAt = (chunk: number) => ARRIVE[ORDER.indexOf(chunk)];
const SPAWN_TICK = (i: number) => tSpawns + 0.15 + i * 0.14;
const SPAWN2_TICK = (i: number) => tFourWays + 0.15 + i * 0.16;

// text marks on the page: words as bars, seeded so they never change
const rand = mulberry32(2024);
const MARKS: { band: number; row: number; x: number; w: number }[] = [];
for (let band = 0; band < 8; band++) {
  for (let row = 0; row < 2; row++) {
    let x = 0;
    while (x < 0.88) {
      const w = 0.06 + rand() * 0.16;
      if (x + w > 0.92) break;
      MARKS.push({ band, row, x, w });
      x += w + 0.03;
    }
  }
}

const ROWS: TapeRow[] = [
  ...Array.from({ length: 8 }, (_, i) => ({ at: tRows + 0.1 + i * 0.14, cells: ['child', `chunk ${i}`, `chunk-${i}-…-${i + 1}`], inks: [AMBER_INK] })),
  ...ORDER.map((c) => ({ at: arriveAt(c) + 0.6, cells: ['done', `chunk ${c}`, 'output saved'], inks: [AMBER_INK] })),
  { at: tFlips, cells: ['status', 'reducing'], inks: [AMBER_INK] },
  { at: tOneResult, cells: ['merge', '8 outputs', 'one result'], inks: [AMBER_INK] },
  ...Array.from({ length: 4 }, (_, i) => ({ at: SPAWN2_TICK(i) + 0.05, cells: ['child', `chunk ${i}`, `chunk-${i}-…-${i + 9}`], inks: [AMBER_INK] })),
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
/** a band of the page: its text marks, drawn into a w×h box centred on 0,0 */
function BandMarks({ band, w, h, op = 1, color = '#9aa6b8' }: { band: number; w: number; h: number; op?: number; color?: string }) {
  if (op <= 0.01) return null;
  const lineH = h / 2;
  return (
    <g opacity={op}>
      {MARKS.filter((m) => m.band === band).map((m, k) => (
        <rect key={k} x={-w / 2 + 8 + m.x * (w - 16)} y={-h / 2 + lineH * m.row + lineH * 0.32} width={m.w * (w - 16)} height={Math.max(3, lineH * 0.32)} rx={2} fill={color} />
      ))}
    </g>
  );
}

/** one chunk card: white, its marks, its number */
function ChunkCard({ x, y, w, h, band, numOp, frame = 0, rot = 0, op = 1 }: { x: number; y: number; w: number; h: number; band: number; numOp: number; frame?: number; rot?: number; op?: number }) {
  if (op <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={op}>
      <rect x={-w / 2 + 2} y={-h / 2 + 5} width={w} height={h} rx={6} fill="rgba(0,0,0,0.35)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill={`url(#${UID}-card)`} stroke={mix('#ffffff', AMBER, frame)} strokeWidth={frame > 0.01 ? 3 + frame : 0} />
      <BandMarks band={band} w={w} h={h} op={1 - numOp * 0.75} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const pan = win(T, tAgain - 0.1, 1.2, ease.move) - win(T, voice.at(7) - 0.45, 1.1, ease.move);
  const shift = 1280 * pan;

  // ── the parent ──
  const ringIn = win(T, tSplit - 0.3, 0.6, ease.pop);
  const wakeBlips = ORDER.reduce((m, c) => Math.max(m, blip(T, arriveAt(c) + 0.45, 0.7)), 0);
  const lit = clamp01(
    win(T, tSplit + 0.4, 0.5) -
      win(T, tDark, 0.9, ease.move) +
      wakeBlips +
      win(T, tFlips, 0.4) -
      win(T, voice.end(5) + 0.2, 0.8, ease.move) +
      win(T, tFourWays - 0.4, 0.4) -
      win(T, voice.end(6) - 1.2, 0.8, ease.move),
  );

  // ── the counter ──
  const counterOp = win(T, tSpawns, 0.4);
  const ticks1 = Array.from({ length: 8 }, (_, i) => [SPAWN_TICK(i), i + 1] as [number, number]);
  const ticks2 = Array.from({ length: 4 }, (_, i) => [SPAWN2_TICK(i), i + 9] as [number, number]);
  const count = stepAt(T, [...ticks1, ...ticks2], 0);
  const tickFlash = [...ticks1, ...ticks2].reduce((m, [t]) => Math.max(m, blip(T, t, 0.3)), 0) + 0.8 * blip(T, tWatch, 0.9);

  // ── status ──
  const statusOp = span(T, tMapping, tAgain, 0.4, 0.5);
  const statusText = T < tFlips ? 'mapping' : 'reducing';
  const statusFlip = blip(T, tFlips, 0.6);

  // ── line 0: last chapter's fan, the page, the question ──
  const miniShrink = win(T, tNamed, tThisOne - tNamed, ease.move);
  const miniOut = win(T, tSplit - 0.6, 0.5, ease.move);
  const miniOp = win(T, 0, 0.4) * (1 - miniOut);
  const mini = { x: lerp(640, 175, miniShrink), y: lerp(250, 108, miniShrink), k: lerp(0.95, 0.36, miniShrink) };
  const pageIn = win(T, tThisOne, 1.1, ease.move);
  const shatter = clamp01((T - tShatters) / 0.9);
  const qIn = win(T, tQuestion - 0.1, 0.5, ease.pop);
  const qToRing = win(T, tSplit, 0.8, ease.move);
  const box = span(T, tRightNumber, tSpawns - 0.6, 0.5, 0.5);
  const boxEight = win(T, tEight, 0.3);
  const inputLbl = span(T, tInput, tSpawns - 0.6, 0.4, 0.5);
  const notCode = span(T, tNotCode, tSpawns - 0.6, 0.4, 0.5);

  // ── run 1 ──
  const numOp = win(T, Math.max(tEight, tShatters + 0.95), 0.4);
  const frame = blip(T, tAlone, 1.0) * 0.9 + win(T, tAlone, 0.4) * 0.25;
  const eightLbl = span(T, tEight, tRows - 0.6, 0.4, 0.5);
  const chipA = span(T, tChildId, tRows + 0.6, 0.4, 0.5);
  const chipB = span(T, tCountsUp, tRows + 0.6, 0.4, 0.5);
  const noTwo = span(T, tNoTwo, tRows + 0.6, 0.4, 0.5);
  const together = span(T, tTogether, voice.at(4) + 1.2, 0.5, 0.5);
  const rowsGlow = span(T, tChildRows + 0.4, voice.at(4) + 1.2, 0.4, 0.5);
  const slotsIn = win(T, ARRIVE[0] + 0.2, 0.4);
  const slotLbl = span(T, tIndex, tLast - 0.3, 0.4, 0.5);
  const exOrder = span(T, ARRIVE[0] + 0.6, tLast - 0.3, 0.4, 0.5);
  const lastFlash = blip(T, tLast, 0.9);
  const lift = blip(T, tParallel - 0.2, 1.2);
  const merge = win(T, tMerge, 1.0, ease.move);
  const promise = span(T, tParallel, tAgain - 0.2, 0.4, 0.5);
  const oneRes = span(T, tOneResult, tAgain - 0.2, 0.4, 0.5);
  const fail = win(T, tFails, 0.5);
  const drain = win(T, tNoOutput, 1.2, ease.move);
  const blankRing = win(T, tBlank, 0.4);
  const failLbl = win(T, tFails + 0.3, 0.4);
  const emptyLbl = span(T, tNoOutput + 0.3, tDataSets - 0.4, 0.4, 0.4);
  const blankLbl = span(T, tBlank, tDataSets - 0.4, 0.4, 0.4);
  const dataLbl = win(T, tDataSets, 0.5);
  const reduceLbl = win(T, tOneReduce, 0.5);
  const sheen = ((T * 0.18) % 1.6) - 0.3;

  // ── run 2 ──
  const p2In = win(T, tFour - 0.1, 0.6, ease.move);
  const shatter2 = clamp01((T - (voice.after(6, 'input') - 0.1)) / 0.8);
  const run2Lbl = win(T, tFour, 0.5);
  const sum = win(T, tClimbing, 0.5);
  const chip2 = win(T, tRound, 0.4);

  const tapeReveal = win(T, tRows - 0.3, 0.6, ease.move);

  const rows = ROWS.map((r, i) => (i < 8 ? { ...r, glow: rowsGlow } : r));

  const strip = { x0: 760 - 4 * 116, w: 116 };
  const resultPos = (c: number): P => {
    const slot: P = [colX(c), SLOT.y];
    const merged: P = [strip.x0 + strip.w * (c + 0.5), SLOT.y];
    return [lerp(slot[0], merged[0], merge), slot[1] - 14 * lift];
  };

  return (
    <Camera x={640} y={360} k={1}>
      <CastDefs uid={UID} />
      <defs>
        <clipPath id={`${UID}-main`}>
          <rect x={272} y={0} width={1008} height={720} />
        </clipPath>
        <linearGradient id={`${UID}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="rgba(255,255,255,0)" />
          <stop offset="0.5" stopColor="rgba(255,236,170,0.5)" />
          <stop offset="1" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
      <Spot uid={UID} x={700} y={250} rx={640} ry={280} />

      {/* ── last chapter's machine, shrinking into the corner ── */}
      {miniOp > 0.01 && (
        <g opacity={miniOp} transform={`translate(${mini.x} ${mini.y}) scale(${mini.k})`}>
          {[-1, 0, 1].map((k) => (
            <line key={k} x1={0} y1={60} x2={k * 170} y2={-40 + Math.abs(k) * 30} stroke={TEAL_LIT} strokeOpacity={0.55} strokeWidth={4} />
          ))}
          {[-1, 0, 1].map((k, i) => (
            <Worker key={k} uid={UID} x={k * 170} y={-62 + Math.abs(k) * 30} w={150} h={70} label={miniShrink < 0.12 ? ['optimist', 'pessimist', 'pragmatist'][i] : undefined} size={24} />
          ))}
          <ParentRing uid={`${UID}-mini`} x={0} y={70} r={56} lit={1} label={miniShrink < 0.12 ? 'PARENT' : ''} />
        </g>
      )}
      <Txt x={175} y={186} size={26} color={TEAL_LIT} weight={700} opacity={miniOp * win(T, tNamed + 0.8, 0.5)}>
        3 named workers
      </Txt>

      {/* ── the parent, the counter, the status ── */}
      <ParentRing uid={UID} x={RING[0]} y={RING[1]} r={RR * ringIn} lit={lit} opacity={ringIn} breathe={T / 4} flash={wakeBlips} />
      {counterOp > 0.01 && (
        <g opacity={counterOp}>
          <Txt x={RING[0]} y={292} size={24} color={SOFT} weight={600}>
            counter
          </Txt>
          <Txt x={RING[0]} y={346} size={68 + 8 * tickFlash} color={mix(AMBER_TEXT, '#fff3c4', tickFlash)} weight={800} font={mono}>
            {count}
          </Txt>
        </g>
      )}
      <Txt x={RING[0]} y={402} size={30} color={AMBER_TEXT} weight={800} font={mono} opacity={sum * (1 - win(T, voice.at(7), 0.5))}>
        8 + 4 = 12
      </Txt>
      {statusOp > 0.01 && (
        <g opacity={statusOp}>
          <Txt x={RING[0]} y={404} size={22} color={SOFT} weight={600}>
            status
          </Txt>
          <Chip x={RING[0]} y={442} text={statusText} size={26} w={180} fill={rgba(AMBER, 0.18 + 0.4 * statusFlip)} />
        </g>
      )}

      {/* ── everything that belongs to a run lives in a panning layer ── */}
      <g clipPath={`url(#${UID}-main)`}>
        <g transform={`translate(${-shift} 0)`}>
          {/* the page, whole */}
          {pageIn > 0.01 && shatter < 1 && (
            <g opacity={pageIn} transform={`translate(${lerp(PAGE.x + 500, PAGE.x, pageIn)} ${PAGE.y + 3 * Math.sin(T * 1.2)})`}>
              {shatter <= 0 && (
                <>
                  <rect x={-PAGE.w / 2 + 4} y={-PAGE.h / 2 + 8} width={PAGE.w} height={PAGE.h} rx={8} fill="rgba(0,0,0,0.4)" />
                  <rect x={-PAGE.w / 2} y={-PAGE.h / 2} width={PAGE.w} height={PAGE.h} rx={8} fill={`url(#${UID}-card)`} />
                  {Array.from({ length: 8 }, (_, b) => (
                    <g key={b} transform={`translate(0 ${-PAGE.h / 2 + (PAGE.h / 8) * (b + 0.5)})`}>
                      <BandMarks band={b} w={PAGE.w} h={PAGE.h / 8} />
                    </g>
                  ))}
                </>
              )}
            </g>
          )}
          {/* the page flying apart into the eight chunk cards */}
          {shatter > 0 &&
            Array.from({ length: 8 }, (_, b) => {
              const u = ease.move(clamp01(shatter * 1.25 - b * 0.03));
              const from: P = [PAGE.x, PAGE.y - PAGE.h / 2 + (PAGE.h / 8) * (b + 0.5)];
              const to: P = [colX(b), CARD.y];
              const p = qbez(from, [lerp(from[0], to[0], 0.5), Math.min(from[1], to[1]) - 40], to, u);
              const w = lerp(PAGE.w, CARD.w, u);
              const h = lerp(PAGE.h / 8, CARD.h, u);
              return <ChunkCard key={b} x={p[0]} y={p[1]} w={w} h={h} band={b} numOp={numOp} frame={frame} rot={Math.sin(u * Math.PI) * (b - 3.5) * 3} />;
            })}
          {numOp > 0.01 && <NumRow y={CARD.y} xs={Array.from({ length: 8 }, (_, i) => colX(i))} labels={Array.from({ length: 8 }, (_, i) => String(i))} op={numOp} />}

          {/* the question card on the page, then into the parent */}
          {qIn > 0.01 && qToRing < 1 && (
            <Card uid={UID} x={lerp(PAGE.x, RING[0] + shift, qToRing)} y={lerp(PAGE.y - PAGE.h / 2 + 30, RING[1], qToRing)} w={340} h={60} size={26} scale={qIn * (1 - 0.8 * qToRing)} opacity={1 - qToRing * qToRing}>
              What are the risks?
            </Card>
          )}
          <Example x={PAGE.x} y={PAGE.y + PAGE.h / 2 + 26} opacity={pageIn * (1 - win(T, tShatters, 0.3))}>
            an example document and question
          </Example>

          {/* how many workers? */}
          {box > 0.01 && (
            <g opacity={box}>
              <line x1={PAGE.x + PAGE.w / 2 + 6} y1={PAGE.y} x2={930} y2={PAGE.y} stroke={AMBER_TEXT} strokeWidth={3} strokeDasharray="6 6" strokeDashoffset={-T * 20} />
              <rect x={930} y={PAGE.y - 40} width={240} height={80} rx={14} fill={rgba(AMBER, 0.14)} stroke={AMBER} strokeWidth={3} />
              <Txt x={1050} y={PAGE.y + 2} size={34} color={AMBER_TEXT} weight={800} font={mono}>
                {boxEight > 0.5 ? 'workers: 8' : 'workers: ?'}
              </Txt>
              <Txt x={1050} y={PAGE.y + 74} size={26} color={INK} weight={700} opacity={inputLbl}>
                the input decides
              </Txt>
              <Txt x={1050} y={PAGE.y + 110} size={26} color={DIM} weight={700} opacity={notCode}>
                not the code
              </Txt>
            </g>
          )}

          {/* eight workers, one under each chunk */}
          {Array.from({ length: 8 }, (_, i) => {
            const drop = win(T, tSpawns + i * 0.03, 0.55, ease.pop);
            if (drop <= 0.01) return null;
            const done = win(T, arriveAt(i), 0.4);
            const isFail = i === 5 ? fail : 0;
            return (
              <g key={i}>
                <line x1={colX(i)} y1={CARD.y + CARD.h / 2} x2={colX(i)} y2={WK.y - WK.h / 2} stroke={TEAL_LIT} strokeOpacity={0.5 * drop} strokeWidth={3} />
                <Worker uid={UID} x={colX(i)} y={lerp(WK.y - 50, WK.y, drop)} w={WK.w} h={WK.h} opacity={clamp01(drop * 2)} work={1 - done} phase={T / 1.2 + i * 0.13} done={i === 5 ? done * (1 - fail) : done} fail={isFail} />
              </g>
            );
          })}
          {win(T, SPAWN_TICK(0), 0.25) > 0.01 && (
            <NumRow
              y={WK.y + 3}
              xs={Array.from({ length: 8 }, (_, i) => colX(i))}
              labels={Array.from({ length: 8 }, (_, i) => `-${i + 1}`)}
              ops={Array.from({ length: 8 }, (_, i) => win(T, SPAWN_TICK(i), 0.25))}
              fills={Array.from({ length: 8 }, (_, i) => mix('#ffffff', GOLD, Math.max(i === 0 ? chipA : 0, i === 7 ? chipB : 0, blip(T, tWatch + 0.1 * i, 0.6))))}
              size={32}
              mono
            />
          )}
          {/* the zoomed ids */}
          {chipA > 0.01 && (
            <g opacity={chipA}>
              <line x1={colX(0)} y1={WK.y + WK.h / 2 + 2} x2={colX(0)} y2={318} stroke={GOLD} strokeWidth={2.5} />
              <IdChip x={colX(0) - 20} y={336} idx={0} n={1} />
            </g>
          )}
          {chipB > 0.01 && (
            <g opacity={chipB}>
              <line x1={colX(7)} y1={WK.y + WK.h / 2 + 2} x2={colX(7)} y2={318} stroke={GOLD} strokeWidth={2.5} />
              <IdChip x={colX(7) - 150} y={336} idx={7} n={8} />
            </g>
          )}
          <Txt x={760} y={336} size={26} color={INK} weight={700} opacity={noTwo}>
            no two spawns share a name
          </Txt>

          {/* the result slots and the results */}
          {slotsIn > 0.01 && merge < 1 &&
            Array.from({ length: 8 }, (_, i) => (
              <g key={i} opacity={slotsIn * (1 - merge)}>
                <rect x={colX(i) - SLOT.w / 2} y={SLOT.y - SLOT.h / 2} width={SLOT.w} height={SLOT.h} rx={8} fill="rgba(255,255,255,0.04)" stroke={mix('#8090a8', GOLD, i === 4 ? lastFlash : 0)} strokeWidth={2.5} strokeDasharray="7 6" />
              </g>
            ))}
          {Array.from({ length: 8 }, (_, c) => {
            const at = arriveAt(c);
            const fly = clamp01((T - (at + 0.15)) / 0.7);
            if (fly <= 0) return null;
            const e = ease.move(fly);
            const end = resultPos(c);
            const start: P = [colX(c), WK.y + 10];
            const p: P = [lerp(start[0], end[0], e), lerp(start[1], end[1], e)];
            const w = lerp(SLOT.w, strip.w, merge);
            const blank = c === 5 ? drain : 0;
            return (
              <g key={c} transform={`translate(${p[0]} ${p[1]})`}>
                <rect x={-w / 2} y={-SLOT.h / 2} width={w} height={SLOT.h} rx={lerp(8, 0, merge)} fill={`url(#${UID}-card)`} stroke={c === 5 && blankRing > 0 ? RED : 'none'} strokeWidth={5 * blankRing} />
                <BandMarks band={c} w={w} h={SLOT.h} op={(1 - blank) * 0.75} color="#9aa5b6" />
              </g>
            );
          })}
          {slotsIn > 0.01 && (
            <NumRow
              y={SLOT.y - 14 * lift}
              xs={Array.from({ length: 8 }, (_, c) => (T >= arriveAt(c) + 0.85 ? resultPos(c)[0] : colX(c)))}
              labels={Array.from({ length: 8 }, (_, c) => (c === 5 && drain > 0.5 ? '""' : String(c)))}
              ops={Array.from({ length: 8 }, (_, c) => (c === 5 ? Math.abs(1 - 2 * drain) : 1))}
              fills={Array.from({ length: 8 }, (_, c) => (c === 5 && drain > 0.5 ? RED : T >= arriveAt(c) + 0.85 ? PAPER_INK : '#7f8ca3'))}
              size={30}
            />
          )}
          {/* arrival ranks for the first three */}
          {['1st', '2nd', '3rd'].map((r, k) => (
            <Txt key={r} x={colX(ORDER[k]) + 34} y={SLOT.y - 42} size={22} color={GOLD} weight={800} opacity={span(T, ARRIVE[k] + 0.6, tLast - 0.3, 0.3, 0.5)}>
              {r}
            </Txt>
          ))}
          {/* the merged strip's frame and its sheen */}
          {merge > 0.01 && (
            <g opacity={merge}>
              <rect x={strip.x0 - 4} y={SLOT.y - SLOT.h / 2 - 4} width={strip.w * 8 + 8} height={SLOT.h + 8} rx={8} fill="none" stroke={GOLD} strokeWidth={3} />
              <defs>
                <clipPath id={`${UID}-strip`}>
                  <rect x={strip.x0} y={SLOT.y - SLOT.h / 2} width={strip.w * 8} height={SLOT.h} />
                </clipPath>
              </defs>
              <rect clipPath={`url(#${UID}-strip)`} x={strip.x0 + sheen * strip.w * 8 - 60} y={SLOT.y - SLOT.h / 2} width={120} height={SLOT.h} fill={`url(#${UID}-sheen)`} />
              {Array.from({ length: 7 }, (_, k) => (
                <line key={k} x1={strip.x0 + strip.w * (k + 1)} y1={SLOT.y - SLOT.h / 2} x2={strip.x0 + strip.w * (k + 1)} y2={SLOT.y + SLOT.h / 2} stroke="#c3cad6" strokeWidth={1.5} />
              ))}
            </g>
          )}
          {/* the failure */}
          <Txt x={colX(5)} y={WK.y + WK.h / 2 + 22} size={24} color={RED_TEXT} weight={800} opacity={failLbl}>
            chunk 5 failed
          </Txt>
          {/* wakes from the workers to the parent */}
          {Array.from({ length: 8 }, (_, c) => {
            const go = arriveAt(c);
            const u = (T - go) / 0.55;
            const a: P = [colX(c) - 20, WK.y + WK.h / 2];
            const b: P = [RING[0] + RR * 0.7 + shift, RING[1] + RR * 0.7];
            return <WakePulse key={c} uid={UID} u={u} r={10} at={(v) => qbez(a, [(a[0] + b[0]) / 2, 300], b, v)} />;
          })}

          {/* ── run 2, on the page to the right ── */}
          <g transform="translate(1280 0)">
            {p2In > 0.01 && shatter2 < 1 && (
              <g opacity={p2In} transform={`translate(${PAGE2.x} ${PAGE2.y})`}>
                <rect x={-PAGE2.w / 2 + 4} y={-PAGE2.h / 2 + 8} width={PAGE2.w} height={PAGE2.h} rx={8} fill="rgba(0,0,0,0.4)" />
                <rect x={-PAGE2.w / 2} y={-PAGE2.h / 2} width={PAGE2.w} height={PAGE2.h} rx={8} fill={`url(#${UID}-card)`} />
                {Array.from({ length: 4 }, (_, b) => (
                  <g key={b} transform={`translate(0 ${-PAGE2.h / 2 + (PAGE2.h / 4) * (b + 0.5)})`}>
                    <BandMarks band={b + 3} w={PAGE2.w} h={PAGE2.h / 4} />
                  </g>
                ))}
              </g>
            )}
            {shatter2 > 0 &&
              Array.from({ length: 4 }, (_, b) => {
                const u = ease.move(clamp01(shatter2 * 1.15 - b * 0.04));
                const from: P = [PAGE2.x, PAGE2.y - PAGE2.h / 2 + (PAGE2.h / 4) * (b + 0.5)];
                const to: P = [col2X(b), CARD.y];
                const p = qbez(from, [lerp(from[0], to[0], 0.5), Math.min(from[1], to[1]) - 30], to, u);
                return <ChunkCard key={b} x={p[0]} y={p[1]} w={lerp(PAGE2.w, CARD.w, u)} h={lerp(PAGE2.h / 4, CARD.h, u)} band={b + 3} numOp={u} />;
              })}
            {shatter2 >= 0.95 && <NumRow y={CARD.y} xs={[0, 1, 2, 3].map(col2X)} labels={['0', '1', '2', '3']} op={win(T, voice.after(6, 'input') + 0.7, 0.3)} />}
            {Array.from({ length: 4 }, (_, i) => {
              const drop = win(T, tFourWays + i * 0.03, 0.55, ease.pop);
              if (drop <= 0.01) return null;
              return (
                <g key={i}>
                  <line x1={col2X(i)} y1={CARD.y + CARD.h / 2} x2={col2X(i)} y2={WK.y - WK.h / 2} stroke={TEAL_LIT} strokeOpacity={0.5 * drop} strokeWidth={3} />
                  <Worker uid={UID} x={col2X(i)} y={lerp(WK.y - 50, WK.y, drop)} w={WK.w} h={WK.h} opacity={clamp01(drop * 2)} work={1} phase={T / 1.2 + i * 0.13} />
                </g>
              );
            })}
            {win(T, SPAWN2_TICK(0), 0.25) > 0.01 && (
              <NumRow
                y={WK.y + 3}
                xs={[0, 1, 2, 3].map(col2X)}
                labels={['-9', '-10', '-11', '-12']}
                ops={[0, 1, 2, 3].map((i) => win(T, SPAWN2_TICK(i), 0.25))}
                fills={[0, 1, 2, 3].map((i) => mix('#ffffff', GOLD, Math.max(i === 0 || i === 3 ? chip2 : 0, blip(T, SPAWN2_TICK(i), 0.4))))}
                size={32}
                mono
              />
            )}
            {chip2 > 0.01 && (
              <g opacity={chip2}>
                <line x1={col2X(0)} y1={WK.y + WK.h / 2 + 2} x2={col2X(0)} y2={318} stroke={GOLD} strokeWidth={2.5} />
                <IdChip x={col2X(0) - 60} y={336} idx={0} n={9} />
                <line x1={col2X(3)} y1={WK.y + WK.h / 2 + 2} x2={col2X(3)} y2={318} stroke={GOLD} strokeWidth={2.5} />
                <IdChip x={col2X(3) - 110} y={336} idx={3} n={12} />
              </g>
            )}
            <Txt x={760} y={LANE} size={28} color={INK} weight={700} opacity={run2Lbl}>
              a second run: 4 chunks
            </Txt>
          </g>

          {/* ── the label lane above the tape (run 1) ── */}
          <Txt x={700} y={LANE} size={32} color={INK} weight={800} opacity={eightLbl}>
            8 chunks
          </Txt>
          <Example x={790} y={LANE + 2} anchor="start" opacity={eightLbl}>
            an example
          </Example>
          <Txt x={700} y={LANE} size={28} color={INK} weight={700} opacity={slotLbl}>
            slot = chunk index
          </Txt>
          <Example x={1220} y={LANE + 2} anchor="end" opacity={exOrder}>
            an example order
          </Example>
          <Txt x={700} y={LANE} size={26} color={INK} weight={700} opacity={promise * (1 - win(T, tOneResult - 0.2, 0.3))}>
            Promise.all = collect all at once
          </Txt>
          <Txt x={760} y={LANE} size={30} color={GOLD} weight={800} opacity={oneRes * win(T, tOneResult - 0.2, 0.3)}>
            one result
          </Txt>
          <Txt x={760} y={44} size={24} color={SOFT} weight={600} opacity={win(T, voice.at(7), 0.5)}>
            the 8-chunk run again
          </Txt>
          <Txt x={560} y={LANE} size={28} color={RED_TEXT} weight={800} font={mono} opacity={emptyLbl}>
            no output = ""
          </Txt>
          <Txt x={960} y={LANE} size={28} color={RED_TEXT} weight={800} opacity={blankLbl}>
            blank section
          </Txt>
          <Txt x={600} y={LANE} size={28} color={INK} weight={800} opacity={dataLbl}>
            the data sets the count
          </Txt>
          <Txt x={1010} y={LANE} size={28} color={GOLD} weight={800} opacity={reduceLbl}>
            · one reduce
          </Txt>
        </g>
      </g>

      {/* ── the tape ── */}
      <Tape uid={UID} T={T} x={TAPE.x} y={TAPE.y} w={TAPE.w} h={TAPE.h} rows={rows} cols={[56, 210, 420]} rowH={44} size={24} reveal={tapeReveal} />
      {/* status and child rows: together the plan */}
      {together > 0.01 && (
        <g opacity={together}>
          <rect x={30} y={384} width={1214} height={212} rx={18} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray={`${2900 * win(T, tTogether, 0.9, ease.draw)} 3000`} />
          <rect x={560} y={LANE - 22} width={320} height={44} rx={10} fill="#0c1424" />
          <Txt x={720} y={LANE} size={30} color={GOLD} weight={800}>
            together = the plan
          </Txt>
        </g>
      )}
    </Camera>
  );
}

/** a row of numbers drawn as one label: the indexes of a row of cards */
function NumRow({ y, xs, labels, op = 1, ops, fills, size = 34, mono: isMono = false }: { y: number; xs: number[]; labels: string[]; op?: number; ops?: number[]; fills?: string[]; size?: number; mono?: boolean }) {
  if (op <= 0.01) return null;
  return (
    <text y={y + 2} fontSize={size} fontWeight={800} fontFamily={isMono ? mono : undefined} textAnchor="middle" dominantBaseline="middle" opacity={op}>
      {labels.map((l, i) => (
        <tspan key={i} x={xs[i]} fill={fills?.[i] ?? PAPER_INK} fillOpacity={ops?.[i] ?? 1}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

function IdChip({ x, y, idx, n }: { x: number; y: number; idx: number; n: number }) {
  const head = `chunk-${idx}-…-`;
  const size = 26;
  const cw = size * 0.6;
  const w = (head.length + String(n).length) * cw + 28;
  return (
    <g>
      <rect x={x} y={y - 22} width={w} height={44} rx={10} fill="#101a2c" stroke={GOLD} strokeWidth={2.5} />
      <text x={x + 14} y={y + 1} fontSize={size} fontFamily={mono} fontWeight={700} dominantBaseline="middle" fill={INK}>
        {head}
        <tspan fill={GOLD} fontWeight={800}>
          {n}
        </tspan>
      </text>
    </g>
  );
}

export const vizScene = () => scene;
