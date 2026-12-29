// rr-dash: Time Travel on a Stream, chapter 2: the seven lanes as a ledger, a fold, a bar chart and an amber pin
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBERL,
  BLUE,
  CastDefs,
  FilmStrip,
  Glow,
  GREEN,
  HitChip,
  LANES,
  Lane,
  MUTED,
  Pin,
  RED,
  TEALL,
  TEXT,
  Txt,
  bump,
  clamp01,
  lane,
  lerp,
  mono,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'rr-dash-2';
const on = voice.on;

const t = {
  seven: on(0, 'seven'),
  shape: on(0, 'shape'),
  l1: voice.at(1),
  index: on(1, 'index'),
  appendOnly: on(1, 'append'),
  appends: on(1, 'appends'),
  metadata: on(1, 'metadata'),
  nobody: on(1, 'nobody'),
  edits: on(1, 'edits'),
  l2: voice.at(2),
  forEach: on(2, 'for each'),
  latest: on(2, 'latest'),
  twice: on(2, 'twice'),
  fresh: on(2, 'fresh'),
  shadows: on(2, 'shadows'),
  l3: voice.at(3),
  tombstone: on(3, 'tombstone'),
  flag: on(3, 'deleted flag'),
  hides: on(3, 'fold hides'),
  never: on(3, 'never edited'),
  l4: voice.at(4),
  data: on(4, 'recording data'),
  deleted: on(4, 'deleted'),
  recreated: on(4, 'recreated'),
  freshIdx: on(4, 'fresh index'),
  l5: voice.at(5),
  payload: on(5, 'payload'),
  question: on(5, 'one question'),
  thisLine: on(5, 'this source line'),
  l6: voice.at(6),
  example: on(6, 'an example'),
  mainLoop: on(6, 'main loop'),
  n128: on(6, 'hundred'),
  branch: on(6, 'one branch'),
  n41: on(6, 'forty one'),
  other: on(6, 'the other'),
  n87: on(6, 'eighty seven'),
  l7: voice.at(7),
  points: on(7, 'points'),
  first: on(7, 'first execution'),
  eventNo: on(7, 'global event'),
  tick: on(7, 'tick count'),
  address: on(7, 'address in time'),
  ch4: on(7, 'chapter four'),
  l8: voice.at(8),
  lineTrace: on(8, 'line trace'),
  stacks: on(8, 'sampled stacks'),
  tooLong: on(8, 'too long'),
  ship: on(8, 'ship as chunks'),
  flatten: on(8, 'flattening'),
  l9: voice.at(9),
  logs: on(9, 'append only logs'),
  lww: on(9, 'last-writer-wins'),
  handful: on(9, 'handful'),
  engine: on(9, 'storage engine'),
  live: on(9, 'stream a trace'),
  end: voice.duration,
};

// ── geometry ───────────────────────────────────────────────────────────────
const HX0 = 230;
const HX1 = 1060;
const HOME_Y = (i: number) => 130 + 58 * i; // 0 = index
const BIG_Y = (i: number) => 205 + 54 * i; // data lanes during the re-upload (i = 0..5)
const DATA = LANES.slice(1);

// the ledger
const LX0 = 140;
const LX1 = 770;
const LY0 = 92;
const LY1 = 478;
const ROW_X0 = 192;
const ROW_X1 = 752;
const ROW_Y = (k: number) => 182 + 68 * k;
const ROWS = [
  { id: 'sample-cachesim-01', at: () => t.appends + 0.1 },
  { id: 'trace-demo-0712', at: () => t.metadata },
  { id: 'sample-cachesim-01', at: () => t.forEach },
  { id: 'trace-demo-0712', at: () => t.tombstone },
];
const CARD = { x0: 822, x1: 1212, y0: 150, y1: 352 };

// main.rs, lines 34..39 (example counts from the fixture)
const MAIN_ROWS = [
  { line: 34, hits: 128, marks: [70, 40, 90], tag: 'main loop' },
  { line: 35, hits: 128, marks: [-30, 60, 110], tag: '' },
  { line: 36, hits: 41, marks: [-60, 80, 50], tag: 'one branch' },
  { line: 37, hits: 0, marks: [-30, 20], tag: '' },
  { line: 38, hits: 87, marks: [-30, 50, 80], tag: 'the other' },
  { line: 39, hits: 87, marks: [-60, 100], tag: '' },
];
const MR_Y = (i: number) => 208 + 52 * i;
const BAR_X0 = 400;
const PX_PER_HIT = 5; // 128 → 640px
const NUM_X = BAR_X0 + 128 * PX_PER_HIT + 24;

// lru.rs line 41
const L41_Y = 408;
const STRIP2_Y = 212;
const FIRST_X = 640;
const PIN_X = 880;

const rand = mulberry32(11);
const MARKS = Array.from({ length: 120 }, () => 0.25 + rand() * 0.75);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Padlock({ x, y, s = 1, opacity = 1, color = MUTED }: { x: number; y: number; s?: number; opacity?: number; color?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-7,-2 V-8 A7 7 0 0 1 7,-8 V-2" fill="none" stroke={color} strokeWidth={3} />
      <rect x={-10} y={-3} width={20} height={15} rx={3} fill={color} />
    </g>
  );
}

function Grave({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y})`}>
      <path d="M-13,14 V-4 A13 13 0 0 1 13,-4 V14 Z" fill="#3a2630" stroke={RED} strokeWidth={2.5} />
      <line x1={0} y1={-8} x2={0} y2={7} stroke={RED} strokeWidth={2.5} />
      <line x1={-6} y1={-2} x2={6} y2={-2} stroke={RED} strokeWidth={2.5} />
    </g>
  );
}

/** chunks of a long strip: cut, then slide together */
function Chunked({
  T,
  y,
  h,
  n,
  color,
  name,
  appear,
}: {
  T: number;
  y: number;
  h: number;
  n: number;
  color: string;
  name: string;
  appear: number;
}) {
  if (appear <= 0) return null;
  const runLong = win(T, t.tooLong, 0.9, ease.move);
  const cut = win(T, t.ship, 0.5, ease.move);
  const merge = win(T, t.flatten, 1.0, ease.move);
  const x0 = 90;
  const els: ReactNode[] = [];
  const bw = 190;
  const gap = 26 * cut * (1 - merge);
  if (cut <= 0.001) {
    const x1 = lerp(1190, 1420, runLong);
    els.push(<rect key="s" x={x0} y={y - h / 2} width={(x1 - x0) * appear} height={h} rx={12} fill="#0c1f26" stroke={color} strokeWidth={2} />);
    const cnt = Math.floor(((x1 - x0) * appear) / 11);
    for (let i = 0; i < cnt; i++) {
      const mx = x0 + 10 + i * 11 - ((T * 26) % 11);
      if (mx < x0 + 6 || mx > x0 + (x1 - x0) * appear - 8) continue;
      const hh = MARKS[i % MARKS.length] * h * 0.6;
      els.push(<rect key={i} x={mx} y={y - hh / 2} width={3} height={hh} rx={1.5} fill={color} opacity={0.85} />);
    }
  } else {
    const total = n * bw + (n - 1) * gap;
    for (let b = 0; b < n; b++) {
      const arrive = merge > 0 ? 1 : win(T, t.ship + 0.15 + b * 0.16, 0.5, ease.move);
      const bx = x0 + b * (bw + gap) - (1 - arrive) * 160;
      els.push(
        <g key={b} opacity={arrive}>
          <rect x={bx} y={y - h / 2} width={bw} height={h} rx={lerp(12, 2, merge)} fill="#0f2a33" stroke={color} strokeWidth={2} strokeOpacity={1 - merge * 0.8} />
          {Array.from({ length: 15 }, (_, j) => {
            const hh = MARKS[(b * 15 + j) % MARKS.length] * h * 0.6;
            return <rect key={j} x={bx + 10 + j * 11.6} y={y - hh / 2} width={3} height={hh} rx={1.5} fill={color} opacity={0.85} />;
          })}
        </g>,
      );
    }
    if (merge > 0.5) els.push(<rect key="one" x={x0 - 2} y={y - h / 2 - 2} width={total + 4} height={h + 4} rx={13} fill="none" stroke="#ffffff" strokeOpacity={0.75 * (merge - 0.5) * 2} strokeWidth={3} />);
  }
  return (
    <g opacity={appear}>
      <Txt x={x0} y={y - h / 2 - 26} size={30} font={mono} weight={700} color={color} anchor="start">
        {name}
      </Txt>
      {els}
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── stage modes ──
  const homeIn = win(T, 0, 0.6);
  const toLedger = span(T, t.index, t.data - 0.3, 0.9, 0.8); // the index becomes the ledger
  const dataAway = span(T, t.index + 0.1, t.data + 0.5, 0.6, 0.7); // data lanes step aside for the ledger
  const bigLanes = win(T, t.data, 1.0, ease.move); // data lanes enlarge for the re-upload
  const toHits = span(T, t.payload, t.l7 + 0.2, 1.0, 0.8); // hits lane rises
  const othersAway = span(T, t.payload, t.l9 - 0.1, 0.6, 0.6); // everything except the focused thing
  const pointsIn = span(T, t.points, t.l8, 0.8, 0.6);
  const chunksIn = span(T, t.l8 - 0.1, t.l9, 0.6, 0.6);
  const backHome = win(T, t.l9 - 0.1, 1.1, ease.move);
  const pinHome = win(T, t.l9 + 0.6, 1.0, ease.move);
  const narrow = pinHome; // lanes make room for the pin's flag at the end

  // ── L0: the seven ──
  const sevenOp = span(T, t.seven, t.l1 + 0.4, 0.5, 0.6) + win(T, t.l9 + 0.2, 0.6) * 1;
  const lightIdx = (i: number) => bump(T, t.seven + 0.1 + i * 0.16, 0.7);
  const frameDraw = win(T, t.shape, 1.1, ease.draw);
  const frameOp = span(T, t.shape, t.l1 + 0.2, 0.3, 0.6);

  // ── L9 glows ──
  const glowIdx = bump(T, t.logs, 1.4);
  const glowData = bump(T, t.handful, 1.6);
  const foldBarY = lerp(HOME_Y(0) - 30, HOME_Y(6) + 30, clamp01((T - t.lww) / 1.2));
  const foldBarOn = T > t.lww && T < t.lww + 1.2;
  const sheen = ((T * 0.18) % 1.3) - 0.15;

  // ── drain and refill on re-upload ──
  const drainOf = (i: number) => win(T, t.deleted + i * 0.08, 0.5, ease.move) * (T < t.recreated ? 1 : 0);
  const fillOf = (i: number) => (T < t.recreated ? 22 : Math.max(0, (T - t.recreated - i * 0.12) * 14));

  // ── index lane chips: one per ledger row, then the fresh entry ──
  const idxChips = T < t.data ? 1 : 4 + win(T, t.freshIdx, 0.6);

  const x1Home = lerp(HX1, 1000, narrow);
  const laneEls: ReactNode[] = [];
  DATA.forEach((L, i) => {
    const homeY = HOME_Y(i + 1);
    const y = lerp(lerp(homeY, BIG_Y(i), bigLanes * (1 - backHome)), homeY, 0) + dataAway * 40;
    const isHits = L.key === 'hits';
    const isPoints = L.key === 'points';
    let op = homeIn * (1 - dataAway);
    if (isHits) op *= 1;
    else op *= 1 - othersAway;
    if (isHits) op *= 1 - span(T, t.points, t.l9 - 0.1, 0.6, 0.6);
    if (!isHits && !isPoints) op *= 1;
    if (isPoints) op = Math.max(op, 0);
    if (op <= 0.003) return;
    const big = bigLanes * (1 - backHome);
    const x0 = lerp(HX0, 120, big);
    const x1 = lerp(x1Home, 1220, big);
    const hy = isHits ? lerp(y, 108, toHits) : y;
    const hh = isHits ? lerp(lerp(40, 44, big), 56, toHits) : lerp(40, 44, big);
    laneEls.push(
      <Lane
        key={L.key}
        k={L.key}
        x0={isHits ? lerp(x0, 90, toHits) : x0}
        x1={isHits ? lerp(x1, 1220, toHits) : x1}
        y={hy}
        h={hh}
        fill={fillOf(i)}
        drain={drainOf(i)}
        opacity={op}
        flash={Math.max(lightIdx(i + 1), glowData * 0.8)}
        chipW={isHits ? lerp(24, 34, toHits) : 24}
        sheen={sheen - i * 0.03}
      />,
    );
  });

  // ── ledger rows ──
  const rowDrop = (k: number) => win(T, ROWS[k].at(), 0.55, ease.move);
  const sweep1 = clamp01((T - t.latest) / 1.6);
  const sweep2 = clamp01((T - t.hides) / 1.6);
  const sweepY = (u: number) => lerp(ROW_Y(3) + 40, ROW_Y(0) - 40, u);
  const stale = win(T, t.shadows, 0.5);
  const fresh = win(T, t.fresh, 0.5);
  const tombGrey = win(T, t.hides + 0.8, 0.6);
  const cardOp = span(T, t.latest, t.data, 0.5, 0.6);
  const cardTrace = 1 - win(T, t.hides + 1.0, 0.6, ease.move);
  const ledgerScale = toLedger;

  // cursor that tries to edit an old row
  const cur = clamp01((T - t.edits + 0.6) / 1.6);
  const curOn = cur > 0 && cur < 1;
  const reach = cur < 0.5 ? ease.move(cur / 0.5) : 1 - 0.35 * ease.pop(clamp01((cur - 0.5) / 0.5));
  const curX = lerp(720, 520, reach);
  const curY = lerp(470, ROW_Y(0) + 8, reach);
  const bounce = bump(T, t.edits + 0.25, 0.6);

  // ── main.rs bars ──
  const mainOp = span(T, t.payload + 1.2, t.l7 + 0.2, 0.6, 0.7);
  const barP = (i: number) => {
    const r = MAIN_ROWS[i];
    const at = r.hits === 128 ? t.mainLoop : r.hits === 41 ? t.branch : r.hits === 87 ? t.other : 999;
    return win(T, at, 1.1, ease.move);
  };
  const card36 = span(T, t.question, t.l7 + 0.2, 0.7, 0.6);
  const cardToBar = win(T, t.n41, 0.9, ease.move);

  // ── lru.rs line 41 and the pin ──
  const l41Op = span(T, t.points + 0.4, t.l8, 0.7, 0.6);
  const firstOp = win(T, t.first, 0.5);
  const pinDrop = win(T, t.eventNo, 0.8, ease.pop);
  const pinPulse = clamp01((T - t.address) / 1.2);
  const pinPulseV = pinPulse > 0 && pinPulse < 1 ? pinPulse : 0;
  // the pin: line 41 → gone during the chunks → on the points lane at the end
  const pinOnLine = { x: PIN_X, y: L41_Y - 14 };
  const pinFrom = { x: FIRST_X, y: STRIP2_Y - 18 };
  const ptsY = HOME_Y(3);
  const pinEnd = { x: 990, y: ptsY - 16 };
  const pinOp = T < t.l8 ? win(T, t.eventNo, 0.3) * (1 - win(T, t.l8 - 0.1, 0.5)) : pinHome;
  const pinPos =
    T < t.l8
      ? { x: lerp(pinFrom.x, pinOnLine.x, pinDrop), y: lerp(pinFrom.y, pinOnLine.y, pinDrop) }
      : { x: pinEnd.x, y: lerp(pinEnd.y - 80, pinEnd.y, pinHome) };

  // ── labels at the top in line 9 ──
  const tops: [string, number, number][] = [
    ['append-only logs', t.logs, t.lww - 0.1],
    ['last-writer-wins fold', t.lww, t.handful - 0.1],
    ['six streams per recording', t.handful, t.live - 0.1],
    ['next: live', t.live, t.end + 5],
  ];

  const indexY = lerp(HOME_Y(0), HOME_Y(0), 0);

  return (
    <g>
      <CastDefs id={ID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />

      {/* the 7 */}
      <g opacity={Math.min(1, sevenOp) * (1 - toLedger)}>
        <Txt x={120} y={268} size={130} weight={800} color={TEXT} font={mono}>
          7
        </Txt>
        <Txt x={120} y={352} size={30} weight={600} color={MUTED}>
          streams
        </Txt>
      </g>

      {/* the frame that outlines the stack's shape */}
      {frameOp > 0 && (
        <rect
          x={HX0 - 20}
          y={HOME_Y(0) - 36}
          width={HX1 - HX0 + 40}
          height={HOME_Y(6) - HOME_Y(0) + 72}
          rx={24}
          fill="none"
          stroke="#cfd9ea"
          strokeWidth={2.5}
          opacity={frameOp}
          pathLength={1}
          strokeDasharray={`${frameDraw} 1`}
        />
      )}

      {/* index lane (it becomes the ledger) */}
      {toLedger < 0.999 && T < t.l5 + 1 && (
        <g opacity={(1 - toLedger) * homeIn * (1 - othersAway)}>
          <Lane
            k="index"
            x0={lerp(HX0, 120, bigLanes * (1 - backHome))}
            x1={lerp(x1Home, 1220, bigLanes * (1 - backHome))}
            y={lerp(indexY, 130, bigLanes)}
            h={40}
            fill={idxChips}
            chipW={40}
            flash={Math.max(lightIdx(0), bump(T, t.freshIdx + 0.4, 0.9))}
            sheen={sheen}
          />
        </g>
      )}
      {backHome > 0 && (
        <g opacity={backHome}>
          <Lane k="index" x0={HX0} x1={x1Home} y={HOME_Y(0)} h={40} fill={5} chipW={40} flash={glowIdx} sheen={sheen} />
        </g>
      )}

      {/* the ledger */}
      {ledgerScale > 0.001 && (
        <g opacity={ledgerScale}>
          {(() => {
            const y0 = lerp(HOME_Y(0) - 20, LY0, ledgerScale);
            const y1 = lerp(HOME_Y(0) + 20, LY1, ledgerScale);
            const x0 = lerp(HX0 + 168, LX0, ledgerScale);
            const x1 = lerp(HX1, LX1, ledgerScale);
            return (
              <g>
                <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={20} fill={`url(#${ID}-panel)`} stroke="#e8e8ee" strokeOpacity={0.55} strokeWidth={2} />
                <Txt x={LX0 + 28} y={LY0 + 40} size={32} font={mono} weight={700} color="#f4f4f8" anchor="start" opacity={win(T, t.index + 0.5, 0.4)}>
                  index
                </Txt>
                <Padlock x={LX0 + 150} y={LY0 + 38} s={1.1} color="#f4f4f8" opacity={win(T, t.never, 0.4)} />
                <Txt x={LX1 - 24} y={LY0 + 40} size={22} weight={500} color={MUTED} anchor="end" opacity={win(T, t.metadata + 0.3, 0.4)}>
                  trace-demo: a made-up id
                </Txt>
              </g>
            );
          })()}
          {[sweep1, sweep2].map((u, k) =>
            u > 0 && u < 1 ? (
              <rect key={k} x={ROW_X0 - 12} y={sweepY(u) - 32} width={ROW_X1 - ROW_X0 + 24} height={64} rx={16} fill="#ffffff" opacity={0.16} />
            ) : null,
          )}
          {ROWS.map((r, k) => {
            const p = rowDrop(k);
            if (p <= 0) return null;
            const y = ROW_Y(k) - (1 - p) * 60;
            const isStale = k === 0 ? stale : 0;
            const isGreyTrace = r.id.startsWith('trace') ? tombGrey : 0;
            const passing1 = sweep1 > 0 && sweep1 < 1 ? Math.max(0, 1 - Math.abs(sweepY(sweep1) - ROW_Y(k)) / 34) : 0;
            const passing2 = sweep2 > 0 && sweep2 < 1 ? Math.max(0, 1 - Math.abs(sweepY(sweep2) - ROW_Y(k)) / 34) : 0;
            const textCol = isStale > 0.5 || isGreyTrace > 0.5 ? '#7d8799' : k === 3 ? '#ffd4da' : '#f4f4f8';
            const bounceX = k === 0 ? bounce * 6 * Math.sin((T - t.edits) * 40) : 0;
            return (
              <g key={k} opacity={clamp01(p * 2)} transform={`translate(${bounceX},0)`}>
                <rect
                  x={ROW_X0}
                  y={y - 26}
                  width={ROW_X1 - ROW_X0}
                  height={52}
                  rx={12}
                  fill={k === 2 ? lerp(0, 1, fresh) > 0.5 ? '#163328' : '#1b2333' : '#1b2333'}
                  stroke={k === 3 ? RED : k === 2 && fresh > 0.5 ? GREEN : '#56637a'}
                  strokeWidth={1.5 + (passing1 + passing2) * 2.5}
                />
                <Txt x={ROW_X0 + 24} y={y + 1} size={30} font={mono} weight={700} color={textCol} anchor="start" halo={false}>
                  {r.id}
                </Txt>
                {(isStale > 0 || isGreyTrace > 0) && (
                  <line x1={ROW_X0 + 18} y1={y + 1} x2={ROW_X0 + 24 + r.id.length * 18.6 * Math.max(isStale, isGreyTrace)} y2={y + 1} stroke="#9aa3b5" strokeWidth={2.5} />
                )}
                {k === 0 && (
                  <Txt x={ROW_X1 - 22} y={y + 1} size={24} weight={700} color={RED} anchor="end" opacity={stale}>
                    stale
                  </Txt>
                )}
                {k === 2 && (
                  <Txt x={ROW_X1 - 22} y={y + 1} size={24} weight={700} color={GREEN} anchor="end" opacity={fresh}>
                    fresh
                  </Txt>
                )}
                {k === 3 && (
                  <g>
                    <rect x={ROW_X1 - 196} y={y - 17} width={180} height={34} rx={17} fill="#3a1a22" stroke={RED} strokeWidth={2} opacity={win(T, t.flag, 0.4)} />
                    <Txt x={ROW_X1 - 106} y={y + 1} size={22} font={mono} weight={700} color="#ffb3bd" opacity={win(T, t.flag, 0.4)} halo={false}>
                      deleted: true
                    </Txt>
                  </g>
                )}
                <Padlock x={ROW_X0 - 26} y={y} opacity={k < 2 ? win(T, t.nobody + k * 0.15, 0.4) : win(T, t.never, 0.4)} />
              </g>
            );
          })}
          {/* the tombstone's name */}
          <g opacity={rowDrop(3)}>
            <Grave x={LX1 + 40} y={ROW_Y(3)} />
            <Txt x={LX1 + 66} y={ROW_Y(3) + 2} size={30} weight={700} color={RED} anchor="start">
              tombstone
            </Txt>
          </g>
          {/* fold sweeps */}
          {[sweep1, sweep2].map((u, k) =>
            u > 0 && u < 1 ? (
              <g key={k}>
                <rect x={ROW_X1 + 6} y={sweepY(u) - 4} width={22} height={8} rx={4} fill="#ffffff" />
                <path d={`M${ROW_X1 + 36},${sweepY(u)} l12,-9 v18 Z`} fill="#ffffff" transform={`rotate(-90 ${ROW_X1 + 42} ${sweepY(u)})`} />
              </g>
            ) : null,
          )}
          {/* append only / never edited, at the foot of the ledger */}
          <Txt x={(LX0 + LX1) / 2} y={LY1 - 28} size={28} weight={700} color={TEXT} opacity={win(T, t.appendOnly, 0.4) * (1 - win(T, t.never - 0.2, 0.3))}>
            append only ↓
          </Txt>
          <Txt x={(LX0 + LX1) / 2} y={LY1 - 28} size={28} weight={700} color={TEXT} opacity={win(T, t.never, 0.4)}>
            index never edited
          </Txt>
        </g>
      )}

      {/* the fold's result */}
      {cardOp > 0 && (
        <g opacity={cardOp}>
          <rect x={CARD.x0} y={CARD.y0} width={CARD.x1 - CARD.x0} height={CARD.y1 - CARD.y0} rx={18} fill="#101a2a" stroke={TEALL} strokeWidth={2} />
          <Txt x={CARD.x0 + 26} y={CARD.y0 + 38} size={32} weight={800} color={TEALL} anchor="start" halo={false}>
            fold
          </Txt>
          <Txt x={CARD.x0 + 108} y={CARD.y0 + 40} size={23} weight={600} color={TEXT} anchor="start" halo={false}>
            latest per id wins
          </Txt>
          {/* rows arrive as the sweep passes their source */}
          {(() => {
            const a = win(T, t.latest + 0.15, 0.4);
            const b = win(T, t.latest + 0.6, 0.4) * cardTrace;
            const bh = (1 - win(T, t.hides + 1.0, 0.6, ease.move)) * 1;
            return (
              <g>
                <g opacity={a}>
                  <rect x={CARD.x0 + 20} y={CARD.y0 + 74} width={CARD.x1 - CARD.x0 - 40} height={48} rx={10} fill="#16263a" stroke={GREEN} strokeWidth={1.5} />
                  <Txt x={CARD.x0 + 40} y={CARD.y0 + 99} size={26} font={mono} weight={700} color="#f4f4f8" anchor="start" halo={false}>
                    sample-cachesim-01
                  </Txt>
                </g>
                {b > 0.003 && (
                  <g opacity={b} transform={`translate(${(1 - bh) * 60},0)`}>
                    <rect x={CARD.x0 + 20} y={CARD.y0 + 134} width={CARD.x1 - CARD.x0 - 40} height={48} rx={10} fill="#16263a" stroke="#56637a" strokeWidth={1.5} />
                    <Txt x={CARD.x0 + 40} y={CARD.y0 + 159} size={26} font={mono} weight={700} color="#f4f4f8" anchor="start" halo={false}>
                      trace-demo-0712
                    </Txt>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* the cursor that tries an old row */}
      {curOn && (
        <g transform={`translate(${curX},${curY})`} opacity={Math.sin(Math.PI * cur) * 1.4 > 1 ? 1 : Math.sin(Math.PI * cur) * 1.4}>
          <path d="M0,0 L0,30 L8,23 L14,36 L20,33 L14,21 L24,21 Z" fill="#f4f4f8" stroke="#0b0f18" strokeWidth={2} />
          {bounce > 0 && <circle cx={0} cy={0} r={16 + bounce * 12} fill="none" stroke={RED} strokeWidth={3} opacity={bounce} />}
        </g>
      )}

      {/* the lanes */}
      {laneEls}

      {/* phase words for the re-upload */}
      {(() => {
        const a = span(T, t.deleted, t.recreated - 0.05, 0.3, 0.25);
        const b = span(T, t.recreated, t.freshIdx - 0.05, 0.3, 0.25);
        const c = span(T, t.freshIdx, t.payload + 0.2, 0.3, 0.4);
        return (
          <g>
            <Txt x={1220} y={78} size={34} weight={800} color={RED} anchor="end" opacity={a}>
              deleted
            </Txt>
            <Txt x={1220} y={78} size={34} weight={800} color={GREEN} anchor="end" opacity={b}>
              recreated
            </Txt>
            <Txt x={1220} y={78} size={30} weight={700} color={TEXT} anchor="end" opacity={c}>
              then: fresh index entry
            </Txt>
          </g>
        );
      })()}

      {/* a hits message, opened */}
      {card36 > 0 && (
        <g opacity={card36 * (1 - cardToBar)}>
          {(() => {
            const g = win(T, t.question, 0.8, ease.move);
            const tx = lerp(640, 900, g);
            const ty = lerp(108, MR_Y(2), g);
            return (
              <g>
                <line x1={640} y1={136} x2={tx} y2={ty - 30} stroke="#7fb0ff" strokeWidth={2} strokeDasharray="5 5" opacity={g * (1 - cardToBar)} />
                <g transform={`translate(${tx},${ty}) scale(${lerp(0.1, 1, g)})`}>
                  <rect x={-220} y={-30} width={440} height={60} rx={14} fill="#0f1d3a" stroke={BLUE} strokeWidth={2.5} />
                  <text x={0} y={2} fontFamily={mono} fontSize={30} fontWeight={700} fill="#dbe8ff" textAnchor="middle" dominantBaseline="middle">
                    {'{ line: 36, hits: 41 }'}
                  </text>
                </g>
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={900} y={MR_Y(2) + 56} size={26} weight={600} color={TEXT} opacity={span(T, t.thisLine, t.mainLoop - 0.2, 0.5, 0.5)}>
        this line ran this many times
      </Txt>

      {/* src/main.rs with its counts as bars */}
      {mainOp > 0 && (
        <g opacity={mainOp}>
          <Txt x={100} y={160} size={30} font={mono} weight={700} color={TEXT} anchor="start">
            src/main.rs
          </Txt>
          <g opacity={win(T, t.example, 0.4)} transform="translate(372,160) rotate(-4)">
            <rect x={-8} y={-19} width={166} height={38} rx={6} fill="none" stroke={MUTED} strokeWidth={2} />
            <Txt x={75} y={1} size={24} weight={700} color={MUTED} halo={false}>
              an example
            </Txt>
          </g>
          {MAIN_ROWS.map((r, i) => {
            const y = MR_Y(i);
            const p = barP(i);
            const w = r.hits * PX_PER_HIT * p;
            return (
              <g key={r.line}>
                <Txt x={130} y={y} size={26} font={mono} weight={600} color={MUTED} anchor="end">
                  {String(r.line)}
                </Txt>
                {r.marks.map((m, j) => {
                  const off = r.marks.slice(0, j).reduce((a, b) => a + Math.abs(b) + 8, 0);
                  return m > 0 ? <rect key={j} x={156 + off} y={y - 6} width={m * 0.9} height={12} rx={6} fill="#43516a" /> : null;
                })}
                {w > 0.5 && (
                  <g>
                    <rect x={BAR_X0} y={y - 18} width={w} height={36} rx={8} fill={r.hits === 128 ? '#6aa5ff' : r.hits === 87 ? '#4f8ff5' : '#3b78e0'} />
                    <rect x={BAR_X0 + 2} y={y - 16} width={Math.max(0, w - 4)} height={12} rx={6} fill="#ffffff" opacity={0.18} />
                    {r.tag && w > 120 && (
                      <Txt x={BAR_X0 + 14} y={y + 1} size={22} weight={700} color="#061633" anchor="start" halo={false}>
                        {r.tag}
                      </Txt>
                    )}
                  </g>
                )}
              </g>
            );
          })}
          {/* the numbers, at the ends of their bars */}
          <Txt x={NUM_X} y={(MR_Y(0) + MR_Y(1)) / 2} size={72} weight={800} color={TEXT} anchor="start" opacity={win(T, t.n128, 0.5)}>
            128
          </Txt>
          <Txt x={BAR_X0 + 41 * PX_PER_HIT + 20} y={MR_Y(2) + 2} size={52} weight={800} color={TEXT} anchor="start" opacity={win(T, t.n41, 0.5)}>
            41
          </Txt>
          <Txt x={BAR_X0 + 87 * PX_PER_HIT + 20} y={(MR_Y(4) + MR_Y(5)) / 2} size={60} weight={800} color={TEXT} anchor="start" opacity={win(T, t.n87, 0.5)}>
            87
          </Txt>
          <Txt x={1210} y={160} size={28} weight={700} color={MUTED} anchor="end" opacity={win(T, t.n87 + 0.6, 0.5)}>
            41 + 87 = 128
          </Txt>
        </g>
      )}

      {/* the points lane and line 41 of src/lru.rs */}
      {pointsIn > 0 && (
        <g opacity={pointsIn}>
          <Lane k="points" x0={90} x1={1220} y={108} h={56} fill={30} chipW={34} sheen={sheen} />
        </g>
      )}
      {l41Op > 0 && (
        <g opacity={l41Op}>
          <FilmStrip x0={90} x1={1190} y={STRIP2_Y} h={30} reveal={win(T, t.points + 0.4, 1.0, ease.draw)} scroll={-T * 1.2} color={AMBERL} />
          <g opacity={firstOp}>
            <line x1={FIRST_X} y1={STRIP2_Y - 22} x2={FIRST_X} y2={STRIP2_Y + 22} stroke="#fff3d1" strokeWidth={4} />
            <Glow x={FIRST_X} y={STRIP2_Y} r={40} color={AMBER} />
            <Txt x={FIRST_X - 22} y={STRIP2_Y + 46} size={28} weight={700} color={AMBERL} anchor="end">
              first execution
            </Txt>
          </g>
          <Txt x={100} y={L41_Y - 76} size={28} font={mono} weight={700} color={TEXT} anchor="start">
            src/lru.rs
          </Txt>
          <rect x={90} y={L41_Y - 34} width={780} height={68} rx={14} fill="#121a28" stroke="#3a475e" strokeWidth={1.5} />
          <HitChip x={150} y={L41_Y} hits={83} w={70} h={38} size={24} />
          <Txt x={150} y={L41_Y + 56} size={22} weight={600} color="#7fb0ff">
            hits
          </Txt>
          <Txt x={208} y={L41_Y + 1} size={30} font={mono} weight={600} color={MUTED} anchor="start" halo={false}>
            41
          </Txt>
          <Txt x={260} y={L41_Y + 1} size={30} font={mono} weight={600} color={TEXT} anchor="start" halo={false}>
            fn evict_oldest(&amp;mut self) {'{'}
          </Txt>
          {/* the tick count: a field without digits */}
          <g opacity={win(T, t.tick, 0.5)}>
            <Txt x={PIN_X + 36} y={L41_Y + 64} size={28} font={mono} weight={700} color={AMBERL} anchor="start">
              ticks
            </Txt>
            <rect x={PIN_X + 136} y={L41_Y + 52} width={170} height={24} rx={12} fill="none" stroke={AMBER} strokeWidth={2} />
            <rect x={PIN_X + 140} y={L41_Y + 56} width={162 * win(T, t.tick, 1.0, ease.move) * 0.7} height={16} rx={8} fill={AMBER} />
          </g>
          <g opacity={win(T, t.ch4, 0.5)}>
            <Txt x={1210} y={L41_Y - 148} size={28} weight={700} color={TEXT} anchor="end">
              chapter 4 →
            </Txt>
          </g>
        </g>
      )}
      <Pin
        id={ID}
        x={pinPos.x}
        y={pinPos.y}
        s={T < t.l8 ? 1.4 : 1}
        opacity={pinOp}
        label="event 5120"
        labelSize={T < t.l8 ? 36 : 26}
        pulse={T < t.l8 ? pinPulseV : 0}
      />

      {/* line trace and stacks, as chunks */}
      {chunksIn > 0 && (
        <g opacity={chunksIn}>
          <Chunked T={T} y={222} h={92} n={5} color={lane('linetrace').ink} name="linetrace" appear={win(T, t.lineTrace, 0.8, ease.move)} />
          <Chunked T={T} y={392} h={70} n={5} color={lane('stacks').ink} name="stacks" appear={win(T, t.stacks, 0.8, ease.move)} />
          <Txt x={1190} y={156} size={34} weight={700} color={TEXT} anchor="end" opacity={win(T, t.ship, 0.4) * (1 - win(T, t.flatten + 0.3, 0.3))}>
            chunks
          </Txt>
          <Txt x={1190} y={156} size={34} weight={700} color={TEXT} anchor="end" opacity={win(T, t.flatten + 0.6, 0.4)}>
            one sequence
          </Txt>
          <Txt x={1190} y={316} size={34} weight={700} color={TEXT} anchor="end" opacity={win(T, t.flatten + 0.6, 0.4)}>
            one sequence
          </Txt>
        </g>
      )}

      {/* line 9: the words at the top, and the fold bar */}
      {tops.map(([w, a, b]) => (
        <Txt key={w} x={(HX0 + 1000) / 2} y={66} size={34} weight={700} color={w.startsWith('next') ? TEALL : TEXT} opacity={span(T, a, b, 0.4, 0.3)}>
          {w}
        </Txt>
      ))}
      {foldBarOn && (
        <g>
          <rect x={HX0 + 150} y={foldBarY - 3} width={x1Home - HX0 - 150} height={6} rx={3} fill="#ffffff" opacity={0.95} />
          <rect x={HX0 + 150} y={foldBarY - 14} width={x1Home - HX0 - 150} height={28} rx={14} fill="#ffffff" opacity={0.1} />
        </g>
      )}
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
