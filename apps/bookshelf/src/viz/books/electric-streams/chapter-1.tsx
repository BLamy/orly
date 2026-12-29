// Electric Streams, chapter 1: a live wire from the model to a browser tab snaps on a refresh and its tokens fall away;
// then the wire's middle becomes a tape that keeps every token, and a bookmark flag lets the tab come back for free.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  ANSWER,
  Actor,
  BAD,
  CastDefs,
  Cell,
  TapeText,
  Cross,
  DIM,
  Example,
  FLAG_LIT,
  Flag,
  GOOD,
  GREY,
  INK,
  LinkIcon,
  Meter,
  NAVY,
  Packet,
  Padlock,
  READER,
  READER_LIT,
  Rewind,
  SOFT,
  TAPE_LIT,
  TAPE_PALE,
  TapeBody,
  Tick,
  Txt,
  UrlTag,
  WRITER,
  WRITER_LIT,
  arc,
  blip,
  cellCX,
  cellX,
  clamp01,
  countBy,
  lerp,
  mix,
  ui,
  rgba,
  span,
  win,
} from './cast';
import type { TapeGeo } from './cast';

const voice = voiceTrack(recording);
const UID = 'electric-streams-1';
const D = voice.duration;
const N = ANSWER.length; // 14

// ── the words ──────────────────────────────────────────────────────────────
const tModel = voice.on(0, 'model');
const tStream = voice.on(0, 'streaming');
const tLive = voice.on(0, 'single live');
const tRefresh = voice.on(1, 'refreshes');
const tSnap = voice.on(1, 'connection');
const tEvery = voice.on(1, 'every token');
const tFall = voice.on(1, 'dies#2');
const tNewTab = voice.at(2);
const tAsk = voice.on(2, 'ask');
const tMissing = voice.on(2, 'missing');
const tRun = voice.on(2, 'run');
const tWhole = voice.on(2, 'whole');
const tSecond = voice.on(2, 'a second time');
const tFineModel = voice.on(3, 'model');
const tFineBrowser = voice.on(3, 'browser');
const tWire = voice.on(3, 'wire');
const tNothing = voice.on(3, 'remembered nothing');
const tByte = voice.on(3, 'the moment');
const tGone = voice.on(3, 'that byte was gone');
const tMemory = voice.on(4, 'memory');
const tWriter = voice.on(4, 'writer');
const tReader = voice.on(4, 'reader');
const tDurable = voice.on(4, 'durable');
const tAppendOnly = voice.on(4, 'append-only');
const tUrl = voice.on(4, 'URL') - 0.1;
const tAppends = voice.on(5, 'appends');
const tAck = voice.on(5, 'acknowledged') - 0.1;
const tNumbered = voice.on(5, 'numbered') - 0.1;
const tKept = voice.on(5, 'kept') - 0.1;
const tReads = voice.on(6, 'reads');
const tBookmark = voice.on(6, 'bookmark');
const tNext = voice.on(6, 'next offset');
const tRefresh2 = voice.on(7, 'Refresh');
const tVanish = voice.on(7, 'vanishes');
const tRecording = voice.on(7, 'tape keeps');
const tNotices = voice.on(7, 'never even notices');
const tBack = voice.on(8, 'comes back');
const tHands = voice.on(8, 'hands over');
const tReplays = voice.on(8, 'replays');
const tNoRun = voice.on(8, 'No second run');
const tMeterStill = voice.on(8, 'meter');
const tTrick = voice.on(9, 'whole trick');
const tW1 = voice.on(9, 'durable');
const tW2 = voice.on(9, 'addressable');
const tW3 = voice.on(9, 'replayable');
const tTop = voice.on(9, 'builds everything');

// ── phase A geometry: the live wire ────────────────────────────────────────
const MODEL_A = { cx: 150, cy: 340, w: 200, h: 84 };
const WIN_A = { x: 880, y: 190, w: 340, h: 300 };
const WIRE_Y = 340;
const WIRE_X0 = MODEL_A.cx + MODEL_A.w / 2;
const WIRE_X1 = WIN_A.x;
const WIRE_MID = (WIRE_X0 + WIRE_X1) / 2;
const TRAVEL1 = 3.2;
const dep1 = ANSWER.map((_, k) => tStream + 0.03 + 0.5 * k);
const arr1 = dep1.map((t) => t + TRAVEL1);
const TRAVEL2 = 2.6;
const dep2 = ANSWER.map((_, k) => tWhole + 0.6 + 0.42 * k);
const arr2 = dep2.map((t) => t + TRAVEL2);

// the sentence as the browser shows it, four lines inside the window (token indexes per line)
const SENT_SIZE = 28;
const SENT_LINES = [
  [0, 1, 2],
  [3, 4, 5, 6],
  [7, 8, 9],
  [10, 11, 12, 13],
];

// ── phase B geometry: the tape ─────────────────────────────────────────────
const G: TapeGeo = { x0: 80, y: 296, w: 80, h: 92 };
const TAPE_END = cellX(G, N);
const MODEL_B = { cx: 155, cy: 110, w: 190, h: 74 };
const READER_B = { cx: 1078, cy: 110, w: 236, h: 74 };
const RAIL_TOP = G.y - 16;
const FLAG_H = 84;
const LABEL_Y = 480;

// writes: cells 0..7 in line 5, cells 8..13 in line 7
const land = [
  ...Array.from({ length: 8 }, (_, k) => tAppends + 0.2 + 0.62 * k),
  ...Array.from({ length: 6 }, (_, k) => tRecording + 0.35 + 0.55 * k),
];
const FLY = 0.7;
// reads: cells 0..7 in line 6, cells 8..13 replayed in line 8
const readAt = [
  ...Array.from({ length: 8 }, (_, k) => tReads + 0.3 * k),
  ...Array.from({ length: 6 }, (_, k) => tReplays + 0.34 * k),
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
function ReloadIcon({ x, y, r, turn, color, opacity }: { x: number; y: number; r: number; turn: number; color: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  const a0 = -0.3;
  const a1 = Math.PI * 1.55;
  const p = (a: number) => [x + r * Math.cos(a), y + r * Math.sin(a)];
  const [sx, sy] = p(a0);
  const [ex, ey] = p(a1);
  return (
    <g opacity={opacity} transform={`rotate(${turn * 360} ${x} ${y})`}>
      <path d={`M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey}`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />
      <path d={`M ${sx - 12} ${sy - 6} L ${sx + 4} ${sy - 14} L ${sx + 6} ${sy + 4} Z`} fill={color} transform={`rotate(20 ${sx} ${sy})`} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // phase A → B morph
  const mB = win(T, tMemory, 1.4, ease.move);
  const sentFade = 1 - win(T, tMemory, 0.4);

  // model box
  const model = {
    cx: lerp(MODEL_A.cx, MODEL_B.cx, mB),
    cy: lerp(MODEL_A.cy, MODEL_B.cy, mB),
    w: lerp(MODEL_A.w, MODEL_B.w, mB),
    h: lerp(MODEL_A.h, MODEL_B.h, mB),
  };
  const modelIn = win(T, 0, 0.5);
  const fineModel = span(T, tFineModel, tMemory, 0.4, 0.4);
  const fineBrowser = span(T, tFineBrowser, tMemory, 0.4, 0.4);

  // browser window
  const wx = lerp(WIN_A.x, READER_B.cx - READER_B.w / 2, mB);
  const wy = lerp(WIN_A.y, READER_B.cy - READER_B.h / 2, mB);
  const ww = lerp(WIN_A.w, READER_B.w, mB);
  const wh = lerp(WIN_A.h, READER_B.h, mB);
  const deadA = win(T, tRefresh, 0.35) * (1 - win(T, tNewTab, 0.5));
  const reloadSpin = clamp01((T - tRefresh) / 1.6);
  const reloadOp = span(T, tRefresh, tNewTab, 0.3, 0.4);

  // wire
  const snapU = win(T, tSnap, 0.7, ease.pop);
  const oldWireOp = 1 - win(T, tRun, 0.4);
  const newWireDraw = win(T, tRun, 0.9, ease.draw);
  const wireRed = win(T, tWire, 0.6) * (1 - win(T, tMemory, 0.8));
  const wireOp = 1 - win(T, tDurable, 0.8);
  const wx0 = lerp(WIRE_X0, G.x0, mB);
  const wx1 = lerp(WIRE_X1, TAPE_END, mB);
  const wy0 = lerp(WIRE_Y, G.y + G.h / 2, mB);
  const wireColor = mix(TAPE_LIT, BAD, wireRed);
  const flowPhase = (T * 60) % 40;

  // tokens (phase A)
  const frozen = T >= tRefresh;
  const tokNow = frozen ? tRefresh : T;
  const greyU = win(T, tEvery, 0.6);
  const fallT = Math.max(0, T - tFall);
  const arrived1 = T < tRefresh ? countBy(T, arr1) : 0;
  const arrived2 = countBy(T, arr2);
  const sentOp1 = 1 - win(T, tRefresh, 0.3);
  const shown = T < tRefresh ? arrived1 : arrived2;
  const sentOp = (T < tRefresh ? sentOp1 : 1) * sentFade;

  // meter
  // the durable half is a fresh answer: the meter starts again at one run
  const runs = T >= tSecond && T < tMemory + 0.45 ? 2 : 1;
  const meterIn = win(T, tModel, 0.5) * (1 - span(T, tMemory, tMemory + 0.5, 0.4, 0.5)) * (1 - win(T, tTrick, 0.8, ease.move));
  const meterPulse = blip(T, tSecond, 1.0) + 0.6 * blip(T, tMeterStill, 1.1);

  // phase B: tape
  const bodyOp = win(T, tDurable, 0.8);
  const cellsIn = (i: number) => win(T, tAppendOnly + i * 0.06, 0.4);
  const writeCount = countBy(T, land);
  const readCount = countBy(T, readAt);
  const tail = writeCount; // next empty cell
  const sheen = ((T * 0.18) % 1.4) - 0.2;

  // reader box in phase B
  const readerGone = win(T, tVanish, 0.45, ease.move) * (1 - win(T, tBack, 0.5, ease.pop));
  const readerFlash = blip(T, tRefresh2, 0.7);
  const readerPulse = blip(T, tReader, 0.9);
  const writerPulse = blip(T, tWriter, 0.9);

  // bookmark flag: planted at "bookmark", hops with each replayed cell
  const flagIn = win(T, tBookmark, 0.6, ease.pop);
  const flagOffset = T < tReplays ? 8 : Math.min(14, 8 + countBy(T, readAt.slice(8).map((t) => t + 0.25)));
  const lastHop = flagOffset > 8 ? readAt[flagOffset - 1] + 0.25 : -1;
  const hopU = lastHop > 0 ? clamp01((T - lastHop) / 0.3) : 1;
  const flagX = lerp(cellX(G, flagOffset - 1), cellX(G, flagOffset), lastHop > 0 ? ease.move(hopU) : 1);
  const flagLift = lastHop > 0 ? Math.sin(Math.PI * hopU) * 16 : 0;

  // labels (phase B)
  const durableLbl = span(T, tDurable, voice.end(5) + 0.3);
  const appendLbl = span(T, tAppendOnly, tKept - 0.4);
  const urlOp = span(T, tUrl, voice.end(5) + 0.3);
  const ackLbl = span(T, tAck, voice.end(5) + 0.4);
  const numLbl = span(T, tNumbered, voice.end(5) + 0.4);
  const keptLbl = span(T, tKept, voice.end(5) + 0.4);
  const bookmarkLbl = span(T, tBookmark + 0.2, voice.end(7) + 0.2);
  const nextLbl = span(T, tNext, voice.end(6) + 0.5);
  const goneLbl = span(T, tVanish + 0.2, tBack, 0.4, 0.3);
  const recLbl = span(T, tRecording, voice.end(7) + 0.3);
  const noticeLbl = span(T, tNotices, voice.end(7) + 0.4);
  const fromPkt = T > tHands && T < tHands + 1.3 ? 1 : 0;
  const replayLbl = span(T, tReplays, voice.end(8) + 0.3);
  const noRunLbl = span(T, tNoRun, voice.end(8) + 0.4);
  const words3 = [win(T, tW1 - 0.05, 0.5), win(T, tW2 - 0.05, 0.5), win(T, tW3 - 0.05, 0.5)];
  const topLbl = win(T, tTop, 0.8, ease.move);

  // phase A labels
  const liveLbl = span(T, tLive - 0.1, tRefresh, 0.5, 0.4);
  const exampleA = win(T, tStream, 0.5) * sentFade;
  const goneA = span(T, tFall, voice.at(2) + 2.2);
  const wholeLbl = span(T, tWhole, voice.end(2) + 0.3);
  const rememberLbl = span(T, tNothing, tMemory, 0.5, 0.4);
  const askU = clamp01((T - tAsk) / 0.9);
  const askOp = span(T, tAsk, tRun, 0.25, 0.4);
  const crossU = win(T, tMissing, 0.5);

  const showA = mB < 1;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── the wire (phase A, morphing into the tape's spine) ── */}
      {wireOp > 0.01 && (
        <g opacity={wireOp}>
          {/* first wire, snapped into two drooping halves */}
          {oldWireOp > 0.01 && T < tRun + 0.5 && (
            <g opacity={oldWireOp}>
              {snapU <= 0.001 ? (
                <>
                  <line x1={wx0} x2={wx1} y1={wy0} y2={wy0} stroke={rgba(TAPE_LIT, 0.25)} strokeWidth={18} strokeLinecap="round" />
                  <line x1={wx0} x2={wx1} y1={wy0} y2={wy0} stroke={mix(TAPE_LIT, GREY, deadA * 0.6)} strokeWidth={6} strokeLinecap="round" strokeDasharray="22 18" strokeDashoffset={-flowPhase * (frozen ? 0 : 1)} />
                </>
              ) : (
                <>
                  <path d={`M ${WIRE_X0} ${WIRE_Y} Q ${WIRE_MID - 120} ${WIRE_Y} ${WIRE_MID - 14 - 30 * snapU} ${WIRE_Y + 70 * snapU}`} fill="none" stroke={GREY} strokeWidth={6} strokeLinecap="round" />
                  <path d={`M ${WIRE_X1} ${WIRE_Y} Q ${WIRE_MID + 120} ${WIRE_Y} ${WIRE_MID + 14 + 30 * snapU} ${WIRE_Y + 70 * snapU}`} fill="none" stroke={GREY} strokeWidth={6} strokeLinecap="round" />
                  {/* sparks at the break */}
                  {blip(T, tSnap, 0.6) > 0.01 &&
                    [0, 1, 2, 3, 4, 5].map((k) => {
                      const a = (k / 6) * Math.PI * 2 + 0.4;
                      const r = 10 + 46 * clamp01((T - tSnap) / 0.6);
                      return <circle key={k} cx={WIRE_MID + Math.cos(a) * r} cy={WIRE_Y + Math.sin(a) * r} r={4} fill={FLAG_LIT} opacity={blip(T, tSnap, 0.6)} />;
                    })}
                </>
              )}
            </g>
          )}
          {/* the rerun's wire, drawn again from the model */}
          {newWireDraw > 0.001 && (
            <g>
              <line x1={wx0} x2={lerp(wx0, wx1, newWireDraw)} y1={wy0} y2={wy0} stroke={rgba(wireColor, 0.25)} strokeWidth={18} strokeLinecap="round" />
              <line x1={wx0} x2={lerp(wx0, wx1, newWireDraw)} y1={wy0} y2={wy0} stroke={wireColor} strokeWidth={6} strokeLinecap="round" strokeDasharray="22 18" strokeDashoffset={-flowPhase} />
            </g>
          )}
          {/* the byte that leaves no trace */}
          {T > tByte && T < tGone + 0.6 && (() => {
            const u = clamp01((T - tByte) / 2.0);
            const bx = lerp(WIRE_X0 + 20, WIRE_X1 - 6, ease.move(u));
            const op = 1 - clamp01((T - tByte - 2.0) / 0.3);
            return (
              <g opacity={op}>
                <rect x={bx - 13} y={WIRE_Y - 13} width={26} height={26} rx={5} fill={INK} />
                <rect x={bx - 22} y={WIRE_Y - 22} width={44} height={44} rx={9} fill="none" stroke={rgba(INK, 0.4)} strokeWidth={2} />
              </g>
            );
          })()}
        </g>
      )}

      {/* tokens riding the first wire, frozen at the refresh, then falling */}
      {showA && T > dep1[0] && T < tFall + 2.2 &&
        ANSWER.map((w, k) => {
          const u = clamp01((tokNow - dep1[k]) / TRAVEL1);
          if (u <= 0 || u >= 1) return null;
          const x = lerp(WIRE_X0 + 30, WIRE_X1 - 30, u);
          const y = WIRE_Y + 0.5 * 900 * fallT * fallT * (0.8 + 0.08 * (k % 3));
          const rot = fallT * (k % 2 ? 40 : -40);
          const op = 1 - clamp01(fallT / 1.4);
          const col = mix(TAPE_PALE, GREY, frozen ? greyU : 0);
          return (
            <g key={k} transform={`rotate(${rot} ${x} ${y})`} opacity={op}>
              <Packet x={x} y={y} text={w} color={col} size={20} />
            </g>
          );
        })}
      {/* tokens of the rerun */}
      {showA && T > dep2[0] &&
        ANSWER.map((w, k) => {
          const u = clamp01((T - dep2[k]) / TRAVEL2);
          if (u <= 0 || u >= 1) return null;
          return <Packet key={k} x={lerp(WIRE_X0 + 30, WIRE_X1 - 30, u)} y={WIRE_Y} text={w} color={TAPE_PALE} size={20} />;
        })}

      {/* phase A labels */}
      <Txt x={WIRE_MID} y={WIRE_Y + 56} size={26} color={SOFT} opacity={liveLbl}>
        one live connection
      </Txt>
      <Txt x={WIRE_MID} y={WIRE_Y + 150} size={28} color={BAD} opacity={goneA}>
        tokens in flight: gone
      </Txt>
      <Txt x={WIRE_MID} y={WIRE_Y + 56} size={26} color={SOFT} opacity={wholeLbl}>
        the whole request again
      </Txt>
      <Txt x={WIRE_MID} y={WIRE_Y + 58} size={30} weight={700} color={BAD} opacity={rememberLbl}>
        the wire remembers nothing
      </Txt>
      {askOp > 0.01 && (
        <g opacity={askOp}>
          <Packet x={lerp(WIRE_X1 - 60, WIRE_MID + 110, ease.move(askU))} y={WIRE_Y - 64} text="just the missing part?" color={FLAG_LIT} size={21} />
          <Cross x={lerp(WIRE_X1 - 60, WIRE_MID + 110, ease.move(askU))} y={WIRE_Y - 64} r={34} draw={crossU} />
        </g>
      )}

      {/* ── the tape ── */}
      <TapeBody g={G} from={G.x0} to={TAPE_END} uid={UID} opacity={bodyOp} glow={0.6 + 0.15 * Math.sin(T * 0.8)} />
      {bodyOp > 0.01 && sheen > -0.1 && sheen < 1.1 && (
        <rect x={lerp(G.x0, TAPE_END, sheen) - 40} y={RAIL_TOP} width={80} height={G.h + 32} fill="rgba(160,205,255,0.07)" opacity={bodyOp} />
      )}
      {bodyOp > 0.01 && (() => {
        const cells = ANSWER.map((w, i) => {
          const fill = win(T, land[i], 0.25);
          const lit = T >= readAt[i] ? 0.55 + 0.45 * blip(T, readAt[i], 0.5) - 0.25 * win(T, tTrick, 1.2) : 0;
          return { word: w, num: i, fill, lit: Math.max(0, lit), litColor: READER_LIT, opacity: cellsIn(i), dy: -8 * (1 - fill) };
        });
        return (
          <g>
            {cells.map((c, i) => (
              <Cell key={i} g={G} i={i} uid={UID} c={c} />
            ))}
            <TapeText g={G} cells={cells} />
          </g>
        );
      })()}
      {/* acknowledgement ticks over each landing cell */}
      {bodyOp > 0.01 &&
        land.map((lt, i) => {
          const b = blip(T, lt, 0.9);
          if (b <= 0.01) return null;
          return <Tick key={i} x={cellCX(G, i)} y={RAIL_TOP - 24} r={14} opacity={b} draw={clamp01((T - lt) / 0.3)} />;
        })}
      {/* tokens flying from the writer into the tail */}
      {land.map((lt, i) => {
        const u = clamp01((T - (lt - FLY)) / FLY);
        if (u <= 0 || u >= 1) return null;
        const [x, y] = arc(MODEL_B.cx + 40, MODEL_B.cy + 52, cellCX(G, i), G.y + G.h / 2, 120, ease.move(u));
        return <Packet key={i} x={x} y={y} text={ANSWER[i]} color={TAPE_PALE} size={20} />;
      })}
      {/* the writer's pipe to the tail while it writes */}
      {(() => {
        const op = Math.max(span(T, tAppends - 0.4, land[7] + 0.4, 0.3, 0.4), span(T, tRecording, land[13] + 0.4, 0.3, 0.4));
        if (op <= 0.01) return null;
        const i = Math.min(N - 1, tail);
        const ax = MODEL_B.cx + 40;
        const ay = MODEL_B.cy + 40;
        const bx = cellCX(G, i);
        const by = G.y - 18;
        return <path d={`M ${ax} ${ay} Q ${(ax + bx) / 2} ${Math.min(ay, by) - 120} ${bx} ${by}`} fill="none" stroke={rgba(WRITER_LIT, 0.55)} strokeWidth={2.5} strokeDasharray="6 7" opacity={op} />;
      })()}

      {/* replayed cells flying up into the returning tab */}
      {readAt.slice(8).map((rt, j) => {
        const i = 8 + j;
        const u = clamp01((T - rt) / 0.8);
        if (u <= 0 || u >= 1) return null;
        const [x, y] = arc(cellCX(G, i), G.y, READER_B.cx, READER_B.cy + 20, 50, ease.move(u));
        return <Packet key={i} x={x} y={y} text={ANSWER[i]} color={READER_LIT} size={20} opacity={1 - clamp01((u - 0.8) / 0.2)} />;
      })}

      {/* phase B labels */}
      <Txt x={856} y={196} size={34} weight={700} color={TAPE_PALE} opacity={durableLbl}>
        durable stream
      </Txt>
      <UrlTag x={640} y={248} text="example.com/stream/chat-1" size={24} opacity={urlOp} />
      <Example x={1072} y={248} opacity={urlOp} anchor="start">
        an example
      </Example>
      <Txt x={TAPE_END} y={LABEL_Y} size={26} color={TAPE_PALE} anchor="end" opacity={appendLbl}>
        append-only: added at the end →
      </Txt>
      {ackLbl > 0.01 && (
        <g opacity={ackLbl}>
          <Tick x={128} y={LABEL_Y} r={13} />
          <Txt x={150} y={LABEL_Y} size={26} color={GOOD} anchor="start">
            acknowledged
          </Txt>
        </g>
      )}
      <Txt x={350} y={LABEL_Y} size={26} color={TAPE_PALE} anchor="start" opacity={numLbl}>
        numbered
      </Txt>
      {keptLbl > 0.01 && (
        <g opacity={keptLbl}>
          <Padlock x={500} y={LABEL_Y - 4} s={1.1} color={SOFT} />
          <Txt x={520} y={LABEL_Y} size={26} color={SOFT} anchor="start">
            kept until deleted or expired
          </Txt>
        </g>
      )}
      <Txt x={cellX(G, 8) + 10} y={LABEL_Y} size={26} color={FLAG_LIT} anchor="start" opacity={nextLbl}>
        ↑ next one to read
      </Txt>
      <Txt x={TAPE_END} y={LABEL_Y} size={26} color={TAPE_PALE} anchor="end" opacity={recLbl}>
        tape keeps recording
      </Txt>
      <Txt x={MODEL_B.cx + MODEL_B.w / 2 + 18} y={MODEL_B.cy} size={26} color={WRITER_LIT} anchor="start" opacity={noticeLbl}>
        never notices
      </Txt>
      <Txt x={640} y={176} size={26} color={SOFT} opacity={noRunLbl}>
        no second run
      </Txt>

      {/* returning request: "from offset 8" */}
      {fromPkt > 0.01 && (() => {
        const u = clamp01((T - tHands) / 0.9);
        const [x, y] = arc(READER_B.cx - 40, READER_B.cy + 44, cellX(G, 8) - 80, RAIL_TOP - FLAG_H + 20, 10, ease.move(u));
        return <Packet x={x} y={y} text="from offset 8" color={FLAG_LIT} size={22} opacity={1 - clamp01((T - tHands - 0.9) / 0.35)} />;
      })()}
      <Txt x={cellX(G, 11)} y={LABEL_Y} size={26} color={READER_LIT} opacity={replayLbl}>
        from offset 8: only what it missed
      </Txt>

      {/* the bookmark flag and the reader's thread to it */}
      {flagIn > 0.01 && (
        <g>
          {readerGone < 0.99 && (
            <path
              d={`M ${READER_B.cx - 30} ${READER_B.cy + 37} Q ${(READER_B.cx + flagX) / 2} ${RAIL_TOP - FLAG_H - 30} ${flagX} ${RAIL_TOP - FLAG_H - flagLift}`}
              fill="none"
              stroke={rgba(READER_LIT, 0.6)}
              strokeWidth={2.5}
              strokeDasharray="5 6"
              opacity={flagIn * (1 - readerGone)}
            />
          )}
          <Flag x={flagX} baseY={RAIL_TOP} h={FLAG_H * flagIn} lift={flagLift} text={`offset ${flagOffset}`} uid={UID} side="left" size={24} glow={0.4 + 0.3 * Math.sin(T * 1.3)} />
          <Txt x={flagX - 84} y={RAIL_TOP - FLAG_H - 28} size={28} weight={700} color={FLAG_LIT} opacity={bookmarkLbl}>
            bookmark
          </Txt>
        </g>
      )}

      {/* durable · addressable · replayable */}
      {words3[0] > 0.01 && (
        <g opacity={words3[0]}>
          <Padlock x={232} y={LABEL_Y + 4} s={1.4} color={TAPE_PALE} />
          <Txt x={258} y={LABEL_Y + 6} size={34} weight={700} color={INK} anchor="start">
            durable
          </Txt>
        </g>
      )}
      {words3[1] > 0.01 && (
        <g opacity={words3[1]}>
          <LinkIcon x={548} y={LABEL_Y + 6} s={1.3} />
          <Txt x={576} y={LABEL_Y + 6} size={34} weight={700} color={INK} anchor="start">
            addressable
          </Txt>
        </g>
      )}
      {words3[2] > 0.01 && (
        <g opacity={words3[2]}>
          <Rewind x={888} y={LABEL_Y + 6} s={1.1} />
          <Txt x={914} y={LABEL_Y + 6} size={34} weight={700} color={INK} anchor="start">
            replayable
          </Txt>
        </g>
      )}
      {topLbl > 0.01 && (
        <g opacity={topLbl} transform={`translate(0 ${12 * (1 - topLbl)})`}>
          {[0, 1, 2].map((k) => {
            const y = 238 - k * 40 - 10 * (1 - topLbl) * k;
            const w = 640 - k * 60;
            return (
              <g key={k}>
                <rect x={640 - w / 2} y={y} width={w} height={32} rx={9} fill={rgba(TAPE_LIT, 0.16 + 0.08 * k)} stroke={rgba(TAPE_PALE, 0.75)} strokeWidth={1.8} />
                <line x1={640 - w / 2 + 12} x2={640 + w / 2 - 12} y1={y + 2} y2={y + 2} stroke="rgba(220,238,255,0.35)" strokeWidth={1.5} />
              </g>
            );
          })}
          <Txt x={640} y={174} size={26} weight={700} color={INK}>
            everything else is built on this
          </Txt>
        </g>
      )}

      {/* ── the browser window (phase A) shrinking into the reader box ── */}
      {mB < 0.999 ? (
        <g opacity={win(T, 0, 0.5)}>
          <rect x={wx} y={wy} width={ww} height={wh} rx={lerp(14, 16, mB)} fill={mix(mix(READER, NAVY, 0.8), '#0b0f16', deadA)} stroke={mix(mix(READER, '#ffffff', 0.35), '#4a5568', deadA)} strokeWidth={2.5} />
          <line x1={wx} x2={wx + ww} y1={wy + lerp(46, 0, mB)} y2={wy + lerp(46, 0, mB)} stroke={rgba(READER_LIT, 0.5 * (1 - mB))} strokeWidth={1.5} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={wx + 20 + k * 16} cy={wy + 23} r={5} fill={mix(READER_LIT, '#4a5568', deadA)} opacity={1 - mB} />
          ))}
          <Txt x={wx + ww / 2 + lerp(18, 14, mB)} y={wy + lerp(24, wh / 2 + 1, mB)} size={lerp(24, 28, mB)} weight={700} color={mix(INK, '#6b7686', deadA)}>
            browser tab
          </Txt>
          {/* the sentence, one text per line, each word showing once it has arrived */}
          {sentOp > 0.01 &&
            SENT_LINES.map((all, li) => {
              const ks = all.filter((k) => k < shown);
              if (ks.length === 0) return null;
              return (
              <text key={li} x={WIN_A.x + 22} y={WIN_A.y + 92 + li * 42 + SENT_SIZE * 0.36} fontSize={SENT_SIZE} fontWeight={600} fontFamily={ui} fill={INK} opacity={sentOp}>
                {ks.map((k) => (
                  <tspan key={k} fillOpacity={win(T, (T < tRefresh ? arr1 : arr2)[k], 0.25)}>
                    {(k === ks[0] || ANSWER[k - 1] === 'mid' ? '' : ' ') + ANSWER[k]}
                  </tspan>
                ))}
              </text>
              );
            })}
          <Example x={WIN_A.x + WIN_A.w / 2} y={WIN_A.y + WIN_A.h - 26} opacity={exampleA}>
            made-up example words
          </Example>
          <ReloadIcon x={WIN_A.x + WIN_A.w / 2} y={WIN_A.y + 140} r={40} turn={ease.move(reloadSpin)} color={SOFT} opacity={reloadOp * (1 - mB)} />
          <Txt x={WIN_A.x + WIN_A.w / 2} y={WIN_A.y + 222} size={32} weight={700} color={SOFT} opacity={reloadOp * (1 - mB)}>
            refresh
          </Txt>
        </g>
      ) : (
        <g>
          <Actor
            cx={READER_B.cx}
            cy={READER_B.cy}
            w={READER_B.w}
            h={READER_B.h}
            name="browser tab"
            glyph="browser"
            color={READER}
            uid={UID}
            glowId="greenglow"
            glow={readerPulse + readerFlash}
            dark={readerFlash * 0.8}
            scale={1 - readerGone}
            size={26}
          />
          {goneLbl > 0.01 && (
            <g opacity={goneLbl}>
              <rect x={READER_B.cx - READER_B.w / 2} y={READER_B.cy - READER_B.h / 2} width={READER_B.w} height={READER_B.h} rx={16} fill="none" stroke={GREY} strokeWidth={2} strokeDasharray="8 7" />
              <Txt x={READER_B.cx} y={READER_B.cy + 1} size={26} color={DIM}>
                reader gone
              </Txt>
            </g>
          )}
        </g>
      )}
      {/* "fine" over the browser */}
      {fineBrowser > 0.01 && (
        <g opacity={fineBrowser}>
          <Tick x={WIN_A.x + WIN_A.w / 2 - 44} y={WIN_A.y - 30} r={16} draw={clamp01((T - tFineBrowser) / 0.4)} />
          <Txt x={WIN_A.x + WIN_A.w / 2 - 18} y={WIN_A.y - 30} size={28} color={GOOD} anchor="start">
            fine
          </Txt>
        </g>
      )}

      {/* ── the model / writer ── */}
      <Actor cx={model.cx} cy={model.cy} w={model.w} h={model.h} name="model" glyph="model" color={WRITER} uid={UID} glowId="violetglow" opacity={modelIn} glow={writerPulse + 0.8 * fineModel} size={lerp(30, 28, mB)} />
      {fineModel > 0.01 && (
        <g opacity={fineModel}>
          <Tick x={MODEL_A.cx - 26} y={MODEL_A.cy - 78} r={16} draw={clamp01((T - tFineModel) / 0.4)} />
          <Txt x={MODEL_A.cx} y={MODEL_A.cy - 78} size={28} color={GOOD} anchor="start">
            fine
          </Txt>
        </g>
      )}

      {/* ── the meter ── */}
      <Meter cx={640} cy={100} runs={runs} opacity={meterIn} pulse={meterPulse} uid={UID} />
    </g>
  );
}
export const vizScene = () => scene;
