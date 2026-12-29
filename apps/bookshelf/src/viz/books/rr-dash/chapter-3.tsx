// rr-dash: Time Travel on a Stream, chapter 3: a live tape of records, a tailer, a page cursor and a growing fold
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CastDefs,
  Check,
  Cross,
  GREEN,
  Glow,
  HitChip,
  MUTED,
  RED,
  TEALD,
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
import type { LaneKey } from './cast';

const voice = voiceTrack(recording);
const ID = 'rr-dash-3';
const on = voice.on;

const t = {
  minutes: on(0, 'can take minutes'),
  debugger: on(0, 'debugger'),
  l1: voice.at(1),
  appends: on(1, 'appends'),
  newline: on(1, 'newline'),
  liveFile: on(1, 'live file'),
  l2: voice.at(2),
  tailer: on(2, 'tailer'),
  monotonic: on(2, 'monotonic'),
  byteOffset: on(2, 'byte offset'),
  pump: on(2, 'pump'),
  each: on(2, 'each complete'),
  liveStream: on(2, 'live stream'),
  l3: voice.at(3),
  cursor: on(3, 'offset cursor'),
  pumps: on(3, 'pumps'),
  leftOff: on(3, 'from where'),
  readingOn: on(3, 'reading on'),
  caughtUp: on(3, 'caught up'),
  l4: voice.at(4),
  folds: on(4, 'folds'),
  lineFirings: on(4, 'line firings'),
  stackSamples: on(4, 'stack samples'),
  hitSnap: on(4, 'hit snapshots'),
  lastWins: on(4, 'last snapshot'),
  gutter: on(4, 'gutter'),
  l5: voice.at(5),
  index: on(5, 'index entry'),
  phaseFlag: on(5, 'phase flag'),
  keeps: on(5, 'keeps pumping'),
  watchable: on(5, 'watchable'),
  l6: voice.at(6),
  canonical: on(6, 'canonical'),
  clears: on(6, 'phase clears'),
  swaps: on(6, 'swaps'),
  checking: on(6, 'checking'),
  l7: voice.at(7),
  dies: on(7, 'run dies'),
  flips: on(7, 'flips'),
  viewable: on(7, 'stays viewable'),
  frozen: on(7, 'frozen'),
  howFar: on(7, 'how far'),
  l8: voice.at(8),
  oneFile: on(8, 'one file'),
  oneTailer: on(8, 'one tailer'),
  oneCursor: on(8, 'one polling'),
  oneFold: on(8, 'one fold'),
  face: on(8, 'a face'),
  end: voice.duration,
};

// ── the records: when each is written, lifted onto the stream, and read by the page ─────────────
const N = 24;
const KIND = (k: number): LaneKey => (k === 0 ? 'sources' : (['linetrace', 'stacks', 'hits'] as LaneKey[])[(k - 1) % 3]);
const W: number[] = [];
for (let k = 0; k < N; k++) {
  if (k < 4) W.push([on(1, 'sources first'), on(1, 'line firings'), on(1, 'stacks'), on(1, 'hit snapshots')][k]);
  else if (k < 14) W.push(25.6 + 2.3 * (k - 4));
  else W.push([49.0, 50.3, 51.5, 53.3, 56.1, 57.0, 57.8, 58.3, 66.8, 70.4][k - 14]);
}
const LF = W.map((w, k) => Math.max(w + 0.7, t.each + 0.3 * k));
const STEPS: [number, number][] = [
  [t.pumps, 4],
  [t.leftOff, 8],
  [t.readingOn, 11],
  [t.readingOn + 1.1, 13],
  [t.caughtUp - 0.4, 14],
];
const RD = LF.map((lf, k) => {
  if (k >= 14) return lf + 0.4;
  const st = STEPS.find(([, c]) => c > k);
  return st ? st[0] : lf + 0.4;
});
const FAIL_AT = 15; // the run dies with this many records written
const SNAPS = W.map((_, k) => k).filter((k) => KIND(k) === 'hits');
const GUTTER = [
  { line: 34, final: 128 },
  { line: 36, final: 41 },
  { line: 38, final: 87 },
];

// ── geometry ───────────────────────────────────────────────────────────────
const LANE_Y = 118;
const TAPE_Y = 240;
const TAPE_H = 70;
const SLOT_X = (k: number) => 212 + k * 40;
const SLOT_W = 36;
const CHIP_X = (k: number) => 290 + k * 38;
const P = { x0: 300, x1: 960, y0: 322, y1: 496 };
const ROW = (i: number) => P.y0 + 66 + i * 44;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

const smoothCount = (T: number, times: number[], lim = N, dur = 0.4) => {
  let c = 0;
  for (let k = 0; k < Math.min(lim, times.length); k++) c += clamp01((T - times[k]) / dur);
  return c;
};
const countAt = (T: number, times: number[], lim = N) => times.slice(0, lim).filter((x) => T >= x).length;

function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  const fail = span(T, t.l7, t.l8, 0.4, 0.7);
  const failed = T >= t.l7 && T < t.l8;
  const limit = failed ? FAIL_AT : N;

  // ── tape ──
  const tapeIn = win(T, 0, 0.5);
  const written = countAt(T, W, limit);
  const head = Math.min(written, limit);
  const headX = SLOT_X(head);
  const headBlink = 0.5 + 0.5 * Math.sin(T * 6);
  const dividers = win(T, t.newline, 0.8);
  const doneOp = win(T, t.l6, 0.5) * (1 - fail);

  // ── code window: the debugger stepping line by line ──
  const codeOp = span(T, t.debugger - 0.1, t.l2 + 0.2, 0.5, 0.6);
  const step = Math.max(0, Math.floor((T - t.debugger) / 0.45));
  const stepLine = step % 6;
  const stepFlash = T > t.debugger ? 1 - ((T - t.debugger) % 0.45) / 0.45 : 0;

  // ── tailer ──
  const offOp = win(T, t.tailer, 0.5);
  const offSlots = T < t.pump ? 0 : smoothCount(T, W.map((w) => w + 0.25), limit) * (T < t.pump + 0.8 ? win(T, t.pump, 0.8, ease.move) : 1);
  const offX = SLOT_X(0) - 4 + offSlots * 40;

  // ── live stream lane ──
  const laneOp = win(T, t.each, 0.6);
  // ── page cursor ──
  const curOp = win(T, t.cursor, 0.5);
  const readSmooth = smoothCount(T, RD, limit, 0.45);
  const read = countAt(T, RD, limit);
  const curX = CHIP_X(0) - 4 + readSmooth * 38;
  const ringStart = t.pumps;
  const pumping = T > ringStart && !(T > t.clears && T < t.l7) && !(failed && T > t.dies) ? 1 : 0;
  const ring = T < ringStart ? 0 : T < ringStart + 1.5 ? (T - ringStart) / 1.5 : ((T - ringStart) % 1.5) / 1.5;
  const ringOp = win(T, t.pumps, 0.4);

  // ── fold contents ──
  const kindsRead = (lim: number) => {
    let nT = 0;
    let nP = 0;
    let nB = 0;
    for (let k = 0; k < lim; k++) {
      const kd = KIND(k);
      if (kd === 'linetrace') nT++;
      else if (kd === 'stacks') nP++;
      else if (kd === 'hits') nB++;
    }
    return { nT, nP, nB };
  };
  const { nT, nP, nB } = kindsRead(read);
  const foldOp = win(T, t.folds - 0.3, 0.7);
  const lastSnap = nB > 0 ? SNAPS[nB - 1] : -1;
  const snapAge = lastSnap >= 0 ? T - RD[lastSnap] : 99;
  const prevSnap = nB > 1 ? SNAPS[nB - 2] : -1;
  const gutterVal = (final: number) => {
    // climbs from the previous snapshot's value to this one's
    const a = Math.round((final * Math.max(0, nB - 1)) / SNAPS.length);
    const b = Math.round((final * nB) / SNAPS.length);
    return Math.round(lerp(a, b, clamp01(snapAge / 1.2)));
  };

  // ── phases ──
  const idxRow = span(T, t.index, t.l8, 0.5, 0.6);
  const liveP = span(T, t.phaseFlag, t.clears, 0.5, 0.6);
  const failP = span(T, t.flips, t.l8, 0.4, 0.6);
  const clearedP = span(T, t.clears + 0.3, t.l7, 0.5, 0.5);
  const lanesIn = span(T, t.canonical, t.l7, 0.9, 0.6);
  const swap = win(T, t.swaps, 1.1, ease.move) * (1 - win(T, t.l7, 0.6, ease.move));
  const agree = span(T, t.checking, t.l7, 0.5, 0.5);
  const frost = win(T, t.viewable, 0.9) * (1 - win(T, t.l8, 0.6));
  const torn = win(T, t.dies, 0.5);
  const bracket = win(T, t.howFar, 0.8, ease.draw) * (1 - win(T, t.l8, 0.6));

  // ── closing lights ──
  const light = [t.oneFile, t.oneTailer, t.oneCursor, t.oneFold].map((a) => span(T, a, t.end + 5, 0.4, 0.3));
  const lightBump = [t.oneFile, t.oneTailer, t.oneCursor, t.oneFold].map((a) => bump(T, a, 1.0));
  const faceGlow = win(T, t.face, 0.6);

  // ── draw the tape ──
  const tapeEls: ReactNode[] = [];
  for (let k = 0; k < limit; k++) {
    const w = W[k];
    const prev = k > 0 ? W[k - 1] : w - 1.2;
    const startGrey = Math.max(prev, w - 2.0);
    if (T < startGrey) break;
    const x = SLOT_X(k);
    const L = lane(KIND(k));
    if (T < w) {
      const u = clamp01((T - startGrey) / (w - startGrey));
      tapeEls.push(<rect key={k} x={x} y={TAPE_Y - TAPE_H / 2 + 9} width={SLOT_W * u} height={TAPE_H - 18} rx={5} fill="#5b6475" />);
    } else {
      const pop = 1 + 0.25 * bump(T, w, 0.5);
      tapeEls.push(
        <g key={k} transform={`translate(${x + SLOT_W / 2},${TAPE_Y}) scale(${pop})`}>
          <rect x={-SLOT_W / 2} y={-TAPE_H / 2 + 9} width={SLOT_W} height={TAPE_H - 18} rx={5} fill={L.color} />
          <rect x={-SLOT_W / 2 + 3} y={-TAPE_H / 2 + 11} width={SLOT_W - 6} height={10} rx={4} fill="#fff" opacity={0.22} />
        </g>,
      );
    }
  }

  // ── lifted chips on the live stream ──
  const chipEls: ReactNode[] = [];
  for (let k = 0; k < limit; k++) {
    const u = win(T, LF[k] - 0.5, 0.5, ease.move);
    if (u <= 0) continue;
    const L = lane(KIND(k));
    const x = lerp(SLOT_X(k), CHIP_X(k), u);
    const y = lerp(TAPE_Y, LANE_Y, u) - Math.sin(u * Math.PI) * 20;
    const readFlash = bump(T, RD[k], 0.6);
    chipEls.push(
      <g key={k}>
        <rect x={x} y={y - 14} width={32} height={28} rx={6} fill={L.color} opacity={laneOp} />
        {readFlash > 0 && <rect x={x - 3} y={y - 17} width={38} height={34} rx={8} fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={readFlash} />}
      </g>,
    );
  }

  const pageTitleOp = 1 - idxRow;
  const foldShift = swap * -60;
  const foldContentOp = foldOp * (1 - clamp01(swap * 2.2));

  return (
    <g>
      <CastDefs id={ID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />

      {/* the debugger, stepping */}
      {codeOp > 0 && (
        <g opacity={codeOp}>
          <rect x={60} y={44} width={420} height={150} rx={14} fill={`url(#${ID}-panel)`} stroke="#3a475e" strokeWidth={1.5} />
          <Txt x={84} y={68} size={22} weight={700} color={MUTED} anchor="start" halo={false}>
            debugger
          </Txt>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = 94 + i * 17;
            const on1 = i === stepLine;
            return (
              <g key={i}>
                {on1 && <rect x={70} y={y - 8} width={400} height={16} rx={4} fill="#ffd36b" opacity={0.18 + 0.2 * stepFlash} />}
                <circle cx={84} cy={y} r={5} fill={RED} opacity={on1 ? 1 : 0.55} />
                <rect x={100 + (i % 3) * 18} y={y - 4} width={120 + ((i * 53) % 140)} height={8} rx={4} fill={on1 ? '#e8ecf3' : '#4b5a73'} />
              </g>
            );
          })}
        </g>
      )}

      {/* the live stream lane */}
      {laneOp > 0 && (
        <g opacity={laneOp}>
          <rect x={280} y={LANE_Y - 22} width={940} height={44} rx={22} fill={TEALD} opacity={0.1 + 0.2 * lightBump[2]} />
          <rect x={280} y={LANE_Y - 22} width={940} height={44} rx={22} fill="none" stroke={TEALL} strokeOpacity={0.5 + 0.5 * light[2] * 0} strokeWidth={1.5} />
          <Txt x={266} y={LANE_Y + 1} size={28} font={mono} weight={700} color={TEALL} anchor="end" opacity={win(T, t.liveStream - 0.1, 0.4)}>
            live stream
          </Txt>
        </g>
      )}
      {chipEls}

      {/* page cursor on the stream */}
      {curOp > 0 && (
        <g opacity={curOp}>
          <line x1={curX} y1={LANE_Y - 30} x2={curX} y2={LANE_Y + 30} stroke="#ffffff" strokeWidth={4} />
          <path d={`M${curX - 10},${LANE_Y - 44} h20 l-10,12 Z`} fill="#ffffff" />
          <Glow x={curX} y={LANE_Y} r={30 + 20 * lightBump[2]} color="#ffffff" opacity={0.5 + light[2] * 0.5} />
          <Txt x={curX > 980 ? curX - 18 : curX + 18} y={LANE_Y - 50} size={26} weight={700} color={TEXT} anchor={curX > 980 ? 'end' : 'start'} opacity={span(T, t.cursor, t.l4 + 2.5, 0.4, 0.5)}>
            page cursor
          </Txt>
          <Txt x={curX > 980 ? curX - 18 : curX + 18} y={LANE_Y - 50} size={28} weight={800} color={TEXT} anchor={curX > 980 ? 'end' : 'start'} opacity={light[2] * win(T, t.l8 + 0.3, 0.3)}>
            one cursor
          </Txt>
        </g>
      )}
      {/* each hop of the catch-up read */}
      {STEPS.slice(2, 4).map(([at, c]) => {
        const op = span(T, at, at + 1.0, 0.25, 0.4);
        if (op <= 0) return null;
        return (
          <Txt key={at} x={CHIP_X(c) - 40} y={LANE_Y + 44} size={24} weight={700} color={MUTED} opacity={op}>
            more…
          </Txt>
        );
      })}
      {(() => {
        const op = span(T, t.caughtUp, t.lineFirings, 0.4, 0.5);
        if (op <= 0) return null;
        return (
          <g opacity={op}>
            <Check x={CHIP_X(14) + 30} y={LANE_Y} s={1.1} />
            <Txt x={CHIP_X(14) + 56} y={LANE_Y + 1} size={28} weight={800} color={GREEN} anchor="start">
              caught up
            </Txt>
          </g>
        );
      })()}

      {/* the tape: the live file */}
      <g opacity={tapeIn}>
        <rect x={60} y={TAPE_Y - TAPE_H / 2} width={138} height={TAPE_H} rx={12} fill="#152032" stroke="#5f6c82" strokeWidth={1.5} />
        <Txt x={129} y={TAPE_Y + 1} size={22} font={mono} weight={700} color={TEXT} halo={false}>
          {T < t.liveFile ? 'file' : 'live file'}
        </Txt>
        <rect
          x={205}
          y={TAPE_Y - TAPE_H / 2}
          width={failed && torn > 0 ? SLOT_X(FAIL_AT) - 205 + 6 : 1010}
          height={TAPE_H}
          rx={12}
          fill="#0b1522"
          stroke={light[0] > 0 ? '#e9f2ff' : '#5f6c82'}
          strokeWidth={1.5 + lightBump[0] * 3}
        />
        {/* newline dividers: one record per line */}
        {dividers > 0 &&
          Array.from({ length: (failed && torn > 0 ? FAIL_AT : N) - 1 }, (_, k) => (
            <line key={k} x1={SLOT_X(k + 1) - 2} y1={TAPE_Y - TAPE_H / 2 + 6} x2={SLOT_X(k + 1) - 2} y2={TAPE_Y + TAPE_H / 2 - 6} stroke="#8da2be" strokeOpacity={0.35 * dividers} strokeWidth={1} />
          ))}
        {tapeEls}
        {/* the writing head */}
        {!(T > t.l6 && !failed) && !(failed && T > t.dies) && (
          <g>
            <rect x={headX - 3} y={TAPE_Y - TAPE_H / 2 - 6} width={4} height={TAPE_H + 12} rx={2} fill="#ffffff" opacity={0.4 + 0.6 * headBlink} />
            <Glow x={headX} y={TAPE_Y} r={26 + 10 * stepFlash * codeOp} color="#ffffff" opacity={0.5} />
          </g>
        )}
        {/* the end of a finished run */}
        {doneOp > 0 && (
          <g opacity={doneOp}>
            <Check x={1190} y={TAPE_Y} s={0.9} />
          </g>
        )}
        {/* a torn end, if the run dies */}
        {failed && torn > 0 && (
          <g opacity={torn}>
            <path
              d={`M${SLOT_X(FAIL_AT) + 6},${TAPE_Y - TAPE_H / 2} l10,10 l-10,10 l10,10 l-10,10 l10,10 l-10,8`}
              fill="none"
              stroke="#ffd0d6"
              strokeWidth={3}
            />
            <Cross x={SLOT_X(FAIL_AT) + 54} y={TAPE_Y} s={1.1} draw={win(T, t.dies, 0.6, ease.draw)} />
          </g>
        )}
      </g>
      <Txt x={1215} y={TAPE_Y + 52} size={24} weight={600} color={MUTED} anchor="end" opacity={span(T, t.newline, t.tailer, 0.5, 0.5)}>
        one record per line
      </Txt>
      <Txt x={1215} y={TAPE_Y - 56} size={28} weight={800} color={TEXT} anchor="end" opacity={light[0] * win(T, t.l8, 0.3)}>
        one file
      </Txt>
      {/* got this far */}
      {bracket > 0 && (
        <g opacity={bracket}>
          <path
            d={`M212,${TAPE_Y - 42} v-10 H${lerp(212, SLOT_X(FAIL_AT) - 4, bracket)} v10`}
            fill="none"
            stroke={TEXT}
            strokeWidth={2.5}
          />
          <Txt x={(212 + SLOT_X(FAIL_AT)) / 2} y={TAPE_Y - 74} size={28} weight={700} color={TEXT}>
            got this far
          </Txt>
        </g>
      )}

      {/* the tailer's byte offset */}
      {offOp > 0 && (
        <g opacity={offOp}>
          <line x1={offX} y1={TAPE_Y - TAPE_H / 2 - 10} x2={offX} y2={TAPE_Y + TAPE_H / 2 + 10} stroke="#ffffff" strokeWidth={4} />
          <path d={`M${offX - 10},${TAPE_Y + TAPE_H / 2 + 22} h20 l-10,-12 Z`} fill="#ffffff" />
          <Glow x={offX} y={TAPE_Y} r={30 + 20 * lightBump[1]} color="#ffffff" opacity={0.4 + 0.4 * light[1]} />
          <Txt x={offX} y={TAPE_Y + TAPE_H / 2 + 44} size={26} weight={700} color={TEXT} opacity={span(T, t.byteOffset, t.l4 + 2.5, 0.4, 0.5)}>
            byte offset
          </Txt>
          <Txt x={offX} y={TAPE_Y + TAPE_H / 2 + 44} size={28} weight={800} color={TEXT} opacity={light[1] * win(T, t.l8 + 0.3, 0.3)}>
            one tailer
          </Txt>
        </g>
      )}
      <g opacity={span(T, t.tailer, t.monotonic - 0.1, 0.4, 0.3)}>
        <Txt x={60} y={TAPE_Y - 62} size={28} weight={800} color={TEXT} anchor="start">
          tailer
        </Txt>
        <Txt x={160} y={TAPE_Y - 61} size={24} weight={500} color={MUTED} anchor="start">
          reads a growing file
        </Txt>
      </g>
      <g opacity={span(T, t.monotonic, t.each + 0.4, 0.4, 0.4)}>
        <Txt x={60} y={TAPE_Y - 62} size={28} weight={800} color={TEXT} anchor="start">
          monotonic
        </Txt>
        <Txt x={222} y={TAPE_Y - 61} size={24} weight={500} color={MUTED} anchor="start">
          only moves forward →
        </Txt>
      </g>

      {/* the page / fold panel */}
      <g opacity={tapeIn}>
        <rect
          x={P.x0}
          y={P.y0}
          width={P.x1 - P.x0}
          height={P.y1 - P.y0}
          rx={18}
          fill={`url(#${ID}-panel)`}
          stroke={light[3] > 0 ? '#e9f2ff' : '#56637a'}
          strokeWidth={1.5 + lightBump[3] * 3}
        />
        <line x1={P.x0} y1={P.y0 + 44} x2={P.x1} y2={P.y0 + 44} stroke="#56637a" strokeWidth={1} />
        <Txt x={P.x0 + 22} y={P.y0 + 23} size={24} weight={700} color={MUTED} anchor="start" halo={false} opacity={pageTitleOp}>
          page
        </Txt>
        {/* waiting */}
        {T < t.folds + 0.5 && (
          <g opacity={1 - win(T, t.pumps, 0.5)}>
            <path
              d={`M${(P.x0 + P.x1) / 2 - 90 + 18 * Math.cos(T * 4)},${(P.y0 + P.y1) / 2 + 22 + 18 * Math.sin(T * 4)} A18 18 0 0 1 ${(P.x0 + P.x1) / 2 - 90 + 18 * Math.cos(T * 4 + 2)},${(P.y0 + P.y1) / 2 + 22 + 18 * Math.sin(T * 4 + 2)}`}
              fill="none"
              stroke={TEALL}
              strokeWidth={4}
              strokeLinecap="round"
            />
            <Txt x={(P.x0 + P.x1) / 2 + 20} y={(P.y0 + P.y1) / 2 + 22} size={30} weight={600} color={MUTED}>
              waiting…
            </Txt>
          </g>
        )}
        {/* index row and the phase pill */}
        <g opacity={idxRow}>
          <Txt x={P.x0 + 22} y={P.y0 + 23} size={22} font={mono} weight={700} color="#f4f4f8" anchor="start" halo={false}>
            index · sample-cachesim-01
          </Txt>
        </g>
        {[
          { op: liveP, text: 'phase: live', col: TEALL, fill: '#0e3333' },
          { op: failP, text: 'phase: failed', col: RED, fill: '#3a141c' },
          { op: clearedP * (1 - win(T, t.swaps - 0.2, 0.3)), text: 'phase cleared', col: MUTED, fill: '#1a2130' },
          { op: span(T, t.swaps, t.l7, 0.4, 0.4), text: 'fold → real streams', col: TEXT, fill: '#1a2130' },
        ].map((p) =>
          p.op > 0 ? (
            <g key={p.text} opacity={p.op}>
              <rect x={P.x1 - 20 - p.text.length * 13.6 - 34} y={P.y0 + 6} width={p.text.length * 13.6 + 34} height={32} rx={16} fill={p.fill} stroke={p.col} strokeWidth={2} />
              {p.text.startsWith('phase: live') && <circle cx={P.x1 - 20 - p.text.length * 13.6 - 18} cy={P.y0 + 22} r={0} fill={p.col} />}
              <Txt x={P.x1 - 20 - (p.text.length * 13.6 + 34) / 2} y={P.y0 + 23} size={22} font={mono} weight={700} color={p.col} halo={false}>
                {p.text}
              </Txt>
            </g>
          ) : null,
        )}
        {liveP > 0 && <Glow x={P.x1 - 100} y={P.y0 + 22} r={70} color={TEALL} opacity={liveP * (0.5 + 0.5 * Math.sin(T * 4))} />}

        {/* the fold: three counters and a gutter */}
        {foldContentOp > 0 && (
          <g opacity={foldContentOp} transform={`translate(${foldShift},0)`}>
            {(
              [
                ['line trace', lane('linetrace'), failed ? kindsRead(FAIL_AT).nT : nT, 32, t.lineFirings],
                ['stacks', lane('stacks'), failed ? kindsRead(FAIL_AT).nP : nP, 6, t.stackSamples],
              ] as const
            ).map(([name, L, n, per, at], i) => {
              const y = ROW(i);
              const fl = bump(T, at, 1.0);
              return (
                <g key={name}>
                  {fl > 0 && <rect x={P.x0 + 14} y={y - 20} width={300} height={40} rx={10} fill={L.color} opacity={0.22 * fl} />}
                  <rect x={P.x0 + 24} y={y - 12} width={18} height={24} rx={4} fill={L.color} />
                  <Txt x={P.x0 + 54} y={y + 1} size={24} weight={700} color={L.ink} anchor="start" halo={false}>
                    {name}
                  </Txt>
                  <Txt x={P.x0 + 300} y={y + 1} size={28} font={mono} weight={700} color={TEXT} anchor="end" halo={false}>
                    {String(n * per)}
                  </Txt>
                </g>
              );
            })}
            {/* hits: a snapshot that replaces the last one */}
            {(() => {
              const y = ROW(2);
              const L = lane('hits');
              const nb = failed ? kindsRead(FAIL_AT).nB : nB;
              const age = failed ? 99 : snapAge;
              const slide = clamp01(age / 0.8);
              const fl = bump(T, t.hitSnap, 1.0);
              return (
                <g>
                  {fl > 0 && <rect x={P.x0 + 14} y={y - 20} width={300} height={40} rx={10} fill={L.color} opacity={0.22 * fl} />}
                  <rect x={P.x0 + 24} y={y - 12} width={18} height={24} rx={4} fill={L.color} />
                  <Txt x={P.x0 + 54} y={y + 1} size={24} weight={700} color={L.ink} anchor="start" halo={false}>
                    hits
                  </Txt>
                  {nb > 0 && (
                    <g>
                      {prevSnap >= 0 && slide < 1 && !failed && (
                        <rect x={lerp(P.x0 + 200, P.x0 + 290, slide)} y={y - 14} width={72} height={28} rx={6} fill={L.color} opacity={1 - slide} />
                      )}
                      <rect x={lerp(P.x0 + 110, P.x0 + 200, ease.move(slide))} y={y - 14} width={72} height={28} rx={6} fill={L.color} stroke="#cfe0ff" strokeWidth={1.5} />
                      {[0.5, 0.9, 0.35, 0.7, 0.55].map((hh, j) => (
                        <rect key={j} x={lerp(P.x0 + 110, P.x0 + 200, ease.move(slide)) + 10 + j * 11} y={y + 9 - 18 * hh} width={7} height={18 * hh} rx={2} fill="#e6f0ff" />
                      ))}
                    </g>
                  )}
                </g>
              );
            })()}
            {/* gutter */}
            <line x1={P.x0 + 340} y1={P.y0 + 52} x2={P.x0 + 340} y2={P.y1 - 10} stroke="#3a475e" strokeWidth={1.5} />
            {GUTTER.map((g, i) => {
              const y = ROW(i);
              const nb = failed ? kindsRead(FAIL_AT).nB : nB;
              const v = failed ? Math.round((g.final * nb) / SNAPS.length) : gutterVal(g.final);
              return (
                <g key={g.line}>
                  {nb > 0 && <HitChip x={P.x0 + 440} y={y} hits={v} w={66} h={32} size={22} />}
                  <rect x={P.x0 + 490} y={y - 5} width={60 + ((i * 41) % 70)} height={10} rx={5} fill="#43516a" />
                  <rect x={P.x0 + 570 + ((i * 41) % 70)} y={y - 5} width={40} height={10} rx={5} fill="#43516a" />
                </g>
              );
            })}
            {faceGlow > 0 && <rect x={P.x0 + 352} y={P.y0 + 50} width={290} height={P.y1 - P.y0 - 58} rx={12} fill="#3b82f6" opacity={0.12 * faceGlow + 0.08 * faceGlow * Math.sin(T * 3)} />}
            {faceGlow > 0 && <rect x={P.x0 + 352} y={P.y0 + 50} width={290} height={P.y1 - P.y0 - 58} rx={12} fill="none" stroke="#7fb0ff" strokeWidth={2.5} opacity={faceGlow} />}
          </g>
        )}
        {/* frost over a failed run's fold */}
        {frost > 0 && (
          <g opacity={frost}>
            <rect x={P.x0 + 4} y={P.y0 + 48} width={P.x1 - P.x0 - 8} height={P.y1 - P.y0 - 52} rx={14} fill="#bfe3ff" opacity={0.14} />
            <rect x={P.x0 + 4} y={P.y0 + 48} width={P.x1 - P.x0 - 8} height={P.y1 - P.y0 - 52} rx={14} fill="none" stroke="#dff1ff" strokeWidth={2.5} opacity={0.8} />
            <g transform={`translate(160,${ROW(0) - 16})`} stroke="#dff1ff" strokeWidth={3} strokeLinecap="round">
              {[0, 60, 120].map((a) => (
                <line key={a} x1={-16 * Math.cos((a * Math.PI) / 180)} y1={-16 * Math.sin((a * Math.PI) / 180)} x2={16 * Math.cos((a * Math.PI) / 180)} y2={16 * Math.sin((a * Math.PI) / 180)} />
              ))}
            </g>
          </g>
        )}
        {/* the real streams take the fold's place */}
        {lanesIn > 0 && (
          <g opacity={lanesIn}>
            {(['linetrace', 'stacks', 'hits'] as LaneKey[]).map((k, i) => {
              const L = lane(k);
              const y = ROW(i);
              const x0 = lerp(1000, P.x0 + 20, swap);
              const x1 = lerp(1225, P.x1 - 20, swap);
              const enter = win(T, t.canonical + i * 0.15, 0.8, ease.move);
              const dx = (1 - enter) * 300;
              return (
                <g key={k} transform={`translate(${dx},0)`}>
                  <rect x={x0} y={y - 16} width={x1 - x0} height={32} rx={16} fill={L.color} opacity={0.12} />
                  <rect x={x0} y={y - 16} width={x1 - x0} height={32} rx={16} fill="none" stroke={L.color} strokeOpacity={0.6} strokeWidth={1.5} />
                  {Array.from({ length: Math.floor((x1 - x0 - (swap > 0.5 ? 150 : 20)) / 26) }, (_, j) => (
                    <rect key={j} x={x1 - 10 - (j + 1) * 26 + 4} y={y - 10} width={20} height={20} rx={4} fill={L.color} />
                  ))}
                  <Txt x={x0 + 14} y={y + 1} size={24} font={mono} weight={700} color={L.ink} anchor="start" opacity={clamp01(swap * 2 - 1)}>
                    {k}
                  </Txt>
                </g>
              );
            })}
            <Txt x={1112} y={P.y0 + 22} size={24} weight={700} color={TEXT} opacity={1 - swap}>
              canonical ingest
            </Txt>
          </g>
        )}
      </g>
      {/* frozen label */}
      <g opacity={win(T, t.frozen, 0.5) * (1 - win(T, t.l8, 0.5))}>
        <Txt x={160} y={ROW(1) - 18} size={28} weight={700} color="#cfeaff">
          frozen,
        </Txt>
        <Txt x={160} y={ROW(1) + 16} size={24} weight={600} color="#cfeaff">
          still viewable
        </Txt>
      </g>

      {/* the pump ring */}
      {ringOp > 0 && (
        <g opacity={ringOp * (1 - fail * 0)}>
          {(() => {
            const cx = P.x1 + 52;
            const cy = P.y0 + 40;
            const r = 22;
            const u = pumping ? ring : T > t.clears && T < t.l7 ? 1 : ring;
            const a = -Math.PI / 2 + u * 2 * Math.PI;
            const large = u > 0.5 ? 1 : 0;
            return (
              <g opacity={1 - lanesIn * 0.999 * (T > t.clears ? 1 : 0)}>
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#3a475e" strokeWidth={5} />
                {u > 0.01 && (
                  <path d={`M${cx},${cy - r} A${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`} fill="none" stroke={TEALL} strokeWidth={5} strokeLinecap="round" />
                )}
                <Txt x={cx + 34} y={cy + 1} size={26} weight={700} color={TEALL} anchor="start" opacity={1 - win(T, t.l6, 0.5)}>
                  pump
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* the clock of a long extraction */}
      {(() => {
        const op = span(T, t.minutes, t.l1 + 1.6, 0.5, 0.6);
        if (op <= 0) return null;
        const cx = 1110;
        const cy = 420;
        const a = T * 2.4;
        return (
          <g opacity={op}>
            <circle cx={cx} cy={cy} r={50} fill="#141c2b" stroke="#a9b6cb" strokeWidth={3} />
            {Array.from({ length: 12 }, (_, i) => {
              const b = (i * Math.PI) / 6;
              return <line key={i} x1={cx + 40 * Math.cos(b)} y1={cy + 40 * Math.sin(b)} x2={cx + 46 * Math.cos(b)} y2={cy + 46 * Math.sin(b)} stroke="#a9b6cb" strokeWidth={2} />;
            })}
            <line x1={cx} y1={cy} x2={cx + 36 * Math.cos(a)} y2={cy + 36 * Math.sin(a)} stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" />
            <line x1={cx} y1={cy} x2={cx + 24 * Math.cos(a / 12)} y2={cy + 24 * Math.sin(a / 12)} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" />
            <Txt x={cx} y={cy - 92} size={26} weight={700} color={TEXT}>
              extraction can
            </Txt>
            <Txt x={cx} y={cy - 64} size={26} weight={700} color={TEXT}>
              take minutes
            </Txt>
          </g>
        );
      })()}

      {/* the fold's rules, said in line 4 */}
      <Txt x={P.x1 + 26} y={ROW(2) + 1} size={26} weight={700} color={TEXT} anchor="start" opacity={span(T, t.hitSnap + 0.8, t.lastWins - 0.1, 0.4, 0.3)}>
        hits: replaced
      </Txt>
      <Txt x={P.x1 + 26} y={ROW(2) + 1} size={26} weight={700} color={TEXT} anchor="start" opacity={span(T, t.lastWins, t.l5 + 0.4, 0.4, 0.4)}>
        last one wins
      </Txt>
      <Txt x={P.x0 + 8} y={P.y0 - 22} size={22} weight={500} color={MUTED} anchor="start" opacity={span(T, t.folds, t.l6, 0.5, 0.5) + span(T, t.l7 + 0.5, t.l8, 0.5, 0.5)}>
        made-up counts
      </Txt>
      <Txt x={P.x1 + 26} y={ROW(1) + 1} size={28} weight={800} color={TEXT} anchor="start" opacity={light[3] * win(T, t.l8 + 0.3, 0.3)}>
        one fold
      </Txt>
      <Txt x={P.x1 + 26} y={ROW(1) + 1} size={24} weight={600} color={TEALL} anchor="start" opacity={span(T, t.watchable, t.l6, 0.5, 0.5)}>
        still being made
      </Txt>

      {/* counts agree */}
      {agree > 0 && (
        <g opacity={agree}>
          <Txt x={1000} y={ROW(0) - 6} size={22} weight={600} color={MUTED} anchor="start">
            fold
          </Txt>
          <Txt x={1110} y={ROW(0) - 6} size={22} weight={600} color={MUTED} anchor="start">
            stream
          </Txt>
          <Txt x={1000} y={ROW(1) + 2} size={40} font={mono} weight={800} color={TEXT} anchor="start">
            128
          </Txt>
          <Txt x={1092} y={ROW(1) + 2} size={36} weight={800} color={TEXT} anchor="middle">
            =
          </Txt>
          <Txt x={1110} y={ROW(1) + 2} size={40} font={mono} weight={800} color={TEXT} anchor="start">
            128
          </Txt>
          <Check x={1206} y={ROW(1)} s={0.9} />
          <Txt x={1000} y={ROW(2) + 6} size={22} weight={500} color={MUTED} anchor="start">
            an example
          </Txt>
        </g>
      )}
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
