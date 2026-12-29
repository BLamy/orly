// Electric Streams, chapter 3: the tape's tail becomes the stage. Polling piles up empty answers, a long poll parks one
// request until an append springs it, SSE holds one pipe open, a CDN folds many waits into one, and an end-cap says "over".
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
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
  MESSAGES,
  Packet,
  Padlock,
  READER,
  READER_LIT,
  Rewind,
  SOFT,
  Strike,
  TAPE_LIT,
  TAPE_PALE,
  TapeBody,
  TapeText,
  Tick,
  Txt,
  UrlTag,
  WRITER,
  arc,
  blip,
  clamp01,
  countBy,
  lerp,
  mix,
  mono,
  rgba,
  span,
  win,
} from './cast';
import type { CellLook, TapeGeo } from './cast';

const voice = voiceTrack(recording);
const UID = 'electric-streams-3';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tHolds = voice.on(0, 'holds');
const tUpToDate = voice.on(0, 'up to date');
const tNothingMore = voice.on(0, 'nothing more');
const tPoll = voice.on(1, 'Poll');
const tAllNight = voice.on(1, 'all night');
const tNothingHappened = voice.on(1, 'nothing happened');
const tLong = voice.at(2);
const tAsksOnce = voice.on(2, 'asks once');
const tNoAnswer = voice.on(2, 'does not answer');
const tParks = voice.on(2, 'parks');
const tAppend = voice.on(3, 'append');
const tSprings = voice.on(3, 'springs');
const tLeaves = voice.on(3, 'leaves');
const tPush = voice.on(3, 'latency');
const tShape = voice.on(3, 'shape');
const tTimeout = voice.on(4, 'timeout');
const tEmpty = voice.on(4, 'returns');
const tNoContent = voice.on(4, 'no content');
const tAgain = voice.on(4, 'asks again');
const tBusy = voice.on(4, 'no busy');
const tHoldsOpen = voice.on(5, 'holds');
const tSse = voice.on(5, 'Server-sent');
const tOneConn = voice.on(5, 'one connection');
const tFlows = voice.on(5, 'data flows');
const tDataEv = voice.on(6, 'data event');
const tChased = voice.on(6, 'chased');
const tNextOff = voice.on(6, 'next offset');
const tKnows = voice.on(6, 'knows');
const tKill = voice.on(6, 'kill');
const tResumes = voice.on(6, 'resumes');
const tCdn = voice.at(7);
const tHoldToo = voice.on(7, 'hold');
const tMany = voice.on(7, 'Many readers');
const tCollapse = voice.on(7, 'collapse');
const tOrigin = voice.on(7, 'origin');
const tCursor = voice.on(8, 'cursor');
const tBuckets = voice.on(8, 'buckets');
const tSameCursor = voice.on(8, 'hands every');
const tKeys = voice.on(8, 'identical waits');
const tDone = voice.on(9, 'writer is done');
const tCloses = voice.on(9, 'closes');
const tClosedSig = voice.on(9, 'closed signal');
const tQuiet = voice.on(9, 'quiet');
const tOver = voice.on(9, 'over');
const tEvery = voice.at(10);
const tCatch = voice.on(10, 'Catch up');
const tTail = voice.on(10, 'tail the future');
const tHonest = voice.on(10, 'honest end');

// ── geometry ───────────────────────────────────────────────────────────────
const W = 100;
const G0: TapeGeo = { x0: 90, y: 290, w: W, h: 100 }; // chapter 2's tape as it was left
const TAIL = 640; // the tail edge's place on the stage
const RAIL = G0.y - 16;
const CY = G0.y + G0.h / 2;
const LABEL_Y = 488;
const LANE_Y = 236;
const FLAG_H = 68;
const RD = { cx: 1100, cy: CY, w: 190, h: 80 };
const LANE_R = RD.cx - RD.w / 2 - 8;
const WRITER_C = { cx: 170, cy: 92, w: 200, h: 72 };
const CELLS = [...MESSAGES, 'ship', 'tag', 'notes'];
const BASE_N = 11;

// appends this chapter: ship (long poll), tag (SSE), notes (SSE with control)
const landAt = [tAppend + 0.35, tFlows - 0.45, tDataEv - 0.5];
const SHIFT = 0.6;

// the polls: one a second, starting on "Poll"
const polls = Array.from({ length: 7 }, (_, k) => tPoll + k);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Capsule({ x, y, text, sub, color = READER_LIT, opacity = 1, glow = 0, w }: { x: number; y: number; text: string; sub?: string; color?: string; opacity?: number; glow?: number; w?: number }) {
  if (opacity <= 0.01) return null;
  const ww = w ?? Math.max(text.length, (sub ?? '').length) * 13 + 40;
  const hh = sub ? 64 : 42;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <ellipse cx={x} cy={y} rx={ww * 0.8} ry={hh * 1.3} fill={`url(#${UID}-greenglow)`} opacity={glow} />}
      <rect x={x - ww / 2} y={y - hh / 2} width={ww} height={hh} rx={hh / 2} fill={mix(color, '#07121f', 0.8)} stroke={color} strokeWidth={2.5} />
      <Txt x={x} y={sub ? y - 12 : y + 1} size={22} weight={700} font={mono} color={mix(color, '#ffffff', 0.55)}>
        {text}
      </Txt>
      {sub && (
        <Txt x={x} y={y + 15} size={20} weight={600} font={mono} color={color}>
          {sub}
        </Txt>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── tape position: slide so the tail sits at TAIL, then keep it there as cells land ──
  const slide = win(T, 0.15, 1.5, ease.move);
  const landed = countBy(T, landAt);
  let shifted = 0;
  landAt.forEach((t) => (shifted += win(T, t + 0.15, SHIFT, ease.move)));
  const x0 = lerp(G0.x0, TAIL - BASE_N * W, slide) - shifted * W;
  const nCells = BASE_N + landed;
  const G: TapeGeo = { ...G0, x0 };
  const bxAt = (b: number) => x0 + b * W;
  const tailX = bxAt(nCells);
  const fadeL = (x: number) => clamp01((x - 20) / 180);

  // closing cap and the end
  const capU = win(T, tCloses, 0.6, ease.pop);

  // ── chapter 2 leftovers fading ──
  const leftover = 1 - win(T, 0.1, 0.6);

  // reader box: from chapter 2's top-right spot to facing the tail
  const rMove = win(T, 0.15, 1.5, ease.move);
  const rd = {
    cx: lerp(1090, RD.cx, rMove),
    cy: lerp(100, RD.cy, rMove),
    w: lerp(230, RD.w, rMove),
  };
  const cdnPhase = span(T, tCdn, tDone, 0.6, 0.6); // the CDN scene replaces the single reader
  const readerOp = 1 - cdnPhase;
  const killDark = win(T, tKill, 0.3) * (1 - win(T, tResumes - 0.3, 0.4));
  const killGone = span(T, tKill + 0.35, tResumes - 0.2, 0.3, 0.3);
  const doneU = win(T, tClosedSig + 0.6, 0.5);

  // the reader's flag: holds the tail; hops when its response arrives
  const recvAt = [tLeaves + 0.75, tFlows + 0.9, tNextOff - 0.05];
  const flagB = 11 + countBy(T, recvAt);
  const lastRecv = recvAt[flagB - 12] ?? -10;
  const hopU = clamp01((T - lastRecv) / 0.4);
  const flagX = flagB > 11 ? lerp(bxAt(flagB - 1), bxAt(flagB), ease.move(hopU)) : bxAt(11);
  const flagLift = flagB > 11 ? Math.sin(Math.PI * hopU) * 14 : 0;
  const flagOp = 1 - cdnPhase;

  // cells
  const cells: CellLook[] = CELLS.slice(0, nCells).map((w, i) => {
    const li = i - BASE_N;
    const fill = li < 0 ? 1 : win(T, landAt[li], 0.25);
    const x = bxAt(i);
    return { word: w, num: i, fill, opacity: fadeL(x), dy: -10 * (1 - fill) };
  });

  // labels (line 0)
  const upLbl = span(T, tUpToDate, voice.at(1) + 1.0);
  const yetLbl = span(T, tNothingMore, voice.at(1) + 1.0);

  // polling
  const pollOp = span(T, tPoll - 0.2, tLong + 0.6, 0.3, 0.5);
  const asked = countBy(T, polls);
  const stackClear = win(T, tLong, 0.6, ease.move);

  // long poll
  const lp1Out = clamp01((T - tAsksOnce) / 0.7);
  const parked1 = T >= tAsksOnce + 0.7 && T < tSprings;
  const parkGlow = win(T, tParks, 0.5);
  const spring = clamp01((T - tLeaves) / 0.75);
  const lp2Out = clamp01((T - (voice.at(4) + 0.05)) / 0.6);
  const ring = clamp01((T - (voice.at(4) + 0.65)) / (tEmpty - voice.at(4) - 0.65));
  const back204 = clamp01((T - tEmpty) / 0.8);
  const lp3Out = clamp01((T - tAgain) / 0.6);
  const lpOp = 1 - win(T, tHoldsOpen, 0.6);

  // SSE
  const pipe = win(T, tHoldsOpen, 0.8, ease.draw) * (1 - win(T, tCdn, 0.6));
  const pipeFlow = (T * 70) % 36;
  const dataPk = [tFlows, tDataEv];
  const ctrlPk = tChased;
  const reconnect = win(T, tResumes, 0.7, ease.draw);

  // CDN
  const READERS_Y = [130, 190, 250, 310, 370, 430];
  const CDN = { neck: 820, wide: 960, cy: CY, half: 150 };
  const capsIn = (k: number) => clamp01((T - (tHoldToo + k * 0.12)) / 0.7);
  const merge = win(T, tCollapse, 0.8, ease.move);
  const toOrigin = clamp01((T - (tCollapse + 0.8)) / 0.8);
  const cursorPhase = span(T, tCursor, tDone, 0.5, 0.6);
  const sameCursor = win(T, tSameCursor, 0.6);
  const keysMerge = win(T, tKeys, 0.9, ease.move);

  // labels
  const L = {
    poll: span(T, tPoll, tLong + 0.4),
    sum: span(T, tAllNight, tLong + 1.2),
    nothing: span(T, tNothingHappened - 0.6, tLong + 0.6),
    once: span(T, tLong, tHoldsOpen),
    parks: span(T, tParks, voice.at(3) + 1.0),
    ok200: span(T, tLeaves, voice.at(4) + 0.6),
    push: span(T, tPush, voice.at(4) + 1.2),
    plain: span(T, tShape, voice.at(4) + 1.2),
    n204: span(T, tNoContent - 0.1, tHoldsOpen),
    again: span(T, tAgain, tHoldsOpen),
    busy: span(T, tBusy, tHoldsOpen + 0.6),
    sse: span(T, tSse, voice.end(6) + 0.4),
    oneConn: span(T, tOneConn, voice.at(6) + 1.0),
    ctrl: span(T, tChased, voice.end(6) + 0.4),
    resume: span(T, tResumes, voice.end(6) + 0.6),
    cdn: span(T, tCdn, tDone),
    many: span(T, tMany, tDone),
    one: span(T, tCollapse + 0.8, tCursor),
    slot: span(T, tBuckets, tDone),
    sameKey: span(T, tKeys, tDone),
    closed: span(T, tClosedSig, tEvery),
    quiet: span(T, tQuiet - 0.1, tEvery + 0.2),
    over: span(T, tOver - 0.1, tEvery + 0.2),
  };
  const signs = [win(T, tCatch - 0.1, 0.5), win(T, tTail - 0.1, 0.5), win(T, tHonest - 0.1, 0.5)];

  const sheen = ((T * 0.16) % 1.4) - 0.2;
  const edgeGlow = 0.7 + 0.3 * Math.sin(T * 2.1);
  const laneMid = (tailX + LANE_R) / 2;

  // ruler (cursor intervals): now marker moves 1 s per s
  const RULER = { x0: 300, x1: 960, y: 70 };
  const slotW = (RULER.x1 - RULER.x0) / 3;
  const rulerNow = 24 + Math.max(0, T - tBuckets); // seconds on the ruler: starts inside 20–40 s
  const nowX = RULER.x0 + (rulerNow / 60) * (RULER.x1 - RULER.x0);
  const rulerIn = win(T, tBuckets - 0.1, 0.6);

  return (
    <g>
      <CastDefs uid={UID} />

      {/* chapter 2's leftovers */}
      {leftover > 0.01 && (
        <g opacity={leftover}>
          <UrlTag x={90} y={166} text="https://example.com/stream/chat-1" size={26} />
          <Txt x={640} y={242} size={28} weight={700}>
            bytes at an offset never change
          </Txt>
          <Txt x={340} y={LABEL_Y} size={26} color={TAPE_PALE} anchor="start">
            ↑ cell 3 = 01JQXK5V03, unchanged
          </Txt>
          {Array.from({ length: 11 }, (_, i) => (
            <Padlock key={i} x={bxAt(i) + W - 20} y={G.y + 18} s={0.75} color={SOFT} />
          ))}
        </g>
      )}
      <Example x={1190} y={56} anchor="end">
        made-up messages
      </Example>

      {/* ── the tape, its tail glowing ── */}
      <TapeBody g={G} from={Math.max(40, x0)} to={tailX} uid={UID} glow={0.5} />
      {sheen > -0.1 && sheen < 1.1 && (
        <rect x={Math.max(60, lerp(60, tailX, sheen) - 40)} y={RAIL} width={Math.max(0, Math.min(tailX, lerp(60, tailX, sheen) + 40) - Math.max(60, lerp(60, tailX, sheen) - 40))} height={G.h + 32} fill="rgba(160,205,255,0.07)" />
      )}
      {cells.map((c, i) => (bxAt(i) + W > 30 ? <Cell key={i} g={G} i={i} uid={UID} c={c} /> : null))}
      <TapeText g={G} cells={cells} wordSize={24} />
      {/* the dashed "next" slot beyond the tail */}
      {capU < 0.5 && (
        <rect x={tailX + 4} y={G.y + 4} width={W - 8} height={G.h - 8} rx={7} fill="none" stroke={rgba(TAPE_PALE, 0.5)} strokeWidth={2} strokeDasharray="7 6" opacity={(1 - cdnPhase * 0.6) * (1 - capU * 2)} />
      )}
      {/* the glowing edge */}
      <g opacity={1 - capU}>
        <ellipse cx={tailX} cy={CY} rx={34} ry={90} fill={`url(#${UID}-glow)`} opacity={edgeGlow} />
        <line x1={tailX} x2={tailX} y1={RAIL - 4} y2={G.y + G.h + 20} stroke={TAPE_PALE} strokeWidth={3} opacity={0.7 + 0.3 * edgeGlow} />
      </g>

      {/* line 0 */}
      {upLbl > 0.01 && (
        <g opacity={upLbl}>
          <Tick x={tailX + 26} y={LANE_Y - 20} r={15} draw={clamp01((T - tUpToDate) / 0.4)} />
          <Txt x={tailX + 50} y={LANE_Y - 20} size={32} weight={700} color={GOOD} anchor="start">
            up to date
          </Txt>
        </g>
      )}
      <Txt x={tailX + 10} y={LABEL_Y} size={26} color={SOFT} anchor="start" opacity={yetLbl}>
        ↑ nothing more, yet
      </Txt>

      {/* ── polling ── */}
      {pollOp > 0.01 && (
        <g opacity={pollOp}>
          {polls.map((pt, k) => {
            const out = clamp01((T - pt) / 0.4);
            const back = clamp01((T - pt - 0.4) / 0.4);
            if (T < pt) return null;
            if (back < 1) {
              const x = back <= 0 ? lerp(LANE_R - 30, tailX + 40, ease.move(out)) : lerp(tailX + 40, LANE_R - 30, ease.move(back));
              return <Packet key={k} x={x} y={CY} text={back <= 0 ? 'GET' : '∅'} color={back <= 0 ? READER_LIT : GREY} size={22} />;
            }
            return null;
          })}
          {/* the stack of empty answers */}
          {polls.map((pt, k) => {
            if (T < pt + 0.8) return null;
            const y = RD.cy - RD.h / 2 - 24 - k * 26 + stackClear * 300;
            return <rect key={k} x={RD.cx - 62} y={y - 10} width={124} height={20} rx={5} fill="#2a3342" stroke={GREY} strokeWidth={1.5} opacity={1 - stackClear} />;
          })}
          <Txt x={RD.cx - 80} y={RD.cy - RD.h / 2 - 24 - Math.max(0, asked - 1) * 26} size={24} color={DIM} anchor="end" opacity={L.nothing}>
            answer: nothing
          </Txt>
          <Txt x={RD.cx} y={RD.cy + RD.h / 2 + 34} size={26} font={mono} color={SOFT} opacity={T > polls[0] ? 1 : 0}>
            asked: {asked}
          </Txt>
        </g>
      )}
      <Txt x={laneMid} y={LANE_Y} size={28} color={INK} opacity={L.poll}>
        poll every second
      </Txt>
      <Txt x={640} y={LABEL_Y + 6} size={34} weight={700} color={INK} opacity={L.sum}>
        1/s × 3,600 s = 3,600 an hour
      </Txt>

      {/* ── long poll ── */}
      {lpOp > 0.01 && T > tAsksOnce && (
        <g opacity={lpOp}>
          {/* the bracket that holds a parked request */}
          {(() => {
            const b = win(T, tAsksOnce + 0.5, 0.5);
            if (b <= 0.01) return null;
            const x = tailX + 10;
            return (
              <path d={`M ${x} ${CY - 54} Q ${x + 150} ${CY - 74} ${x + 310} ${CY - 46} M ${x} ${CY + 54} Q ${x + 150} ${CY + 74} ${x + 310} ${CY + 46}`} fill="none" stroke={TAPE_PALE} strokeWidth={3} strokeLinecap="round" opacity={b} />
            );
          })()}
          {/* first ask: out, parked, springs with "ship" */}
          {T < tLeaves + 0.75 && (() => {
            const x = spring > 0 ? lerp(tailX + 205, LANE_R - 110, ease.move(spring)) : lerp(LANE_R - 110, tailX + 205, ease.move(lp1Out));
            const opened = win(T, tSprings, 0.3);
            return (
              <g>
                <Capsule x={x} y={CY} text={opened > 0.5 ? 'ship' : 'GET'} sub={opened > 0.5 ? '200 OK' : 'live=long-poll'} glow={parked1 ? parkGlow * (0.6 + 0.3 * Math.sin(T * 4)) : 0} color={opened > 0.5 ? TAPE_PALE : READER_LIT} w={190} />
              </g>
            );
          })()}
          {/* second: parked, the ring fills, returns empty with 204, then asks again */}
          {T > voice.at(4) && (() => {
            const out = back204 > 0 ? lerp(tailX + 205, LANE_R - 110, ease.move(back204)) : lerp(LANE_R - 110, tailX + 205, ease.move(lp2Out));
            const opened = T >= tEmpty;
            const ringOp = T < tEmpty + 0.2 ? 1 : 0;
            return (
              <g>
                {T < tAgain && <Capsule x={out} y={CY} text={opened ? '204' : 'GET'} sub={opened ? 'No Content' : 'live=long-poll'} color={opened ? GREY : READER_LIT} w={190} glow={!opened && lp2Out >= 1 ? 0.5 : 0} />}
                {ringOp > 0 && lp2Out >= 1 && (
                  <circle cx={tailX + 205} cy={CY} r={58} fill="none" stroke={FLAG_LIT} strokeWidth={4} strokeDasharray={`${ring * 364} 400`} transform={`rotate(-90 ${tailX + 205} ${CY})`} />
                )}
              </g>
            );
          })()}
          {T > tAgain && <Capsule x={lerp(LANE_R - 110, tailX + 205, ease.move(lp3Out))} y={CY} text="GET" sub="live=long-poll" w={190} glow={lp3Out >= 1 ? 0.5 + 0.2 * Math.sin(T * 4) : 0} />}
        </g>
      )}
      <Txt x={laneMid} y={LANE_Y} size={28} color={INK} opacity={L.once}>
        long poll: ask once
      </Txt>
      <Txt x={laneMid} y={LABEL_Y} size={26} color={READER_LIT} opacity={L.parks}>
        the server parks the request
      </Txt>
      <Txt x={laneMid} y={LABEL_Y} size={26} color={INK} opacity={L.push}>
        feels like a push,
      </Txt>
      <Txt x={laneMid} y={LABEL_Y + 34} size={26} color={INK} opacity={L.plain}>
        is a plain request
      </Txt>
      <Txt x={laneMid} y={LABEL_Y} size={26} color={SOFT} opacity={L.n204}>
        timeout, no data: 204 No Content
      </Txt>
      {L.busy > 0.01 && (
        <g opacity={L.busy}>
          <Txt x={laneMid} y={LABEL_Y + 40} size={26} color={SOFT}>
            busy waiting
          </Txt>
          <Strike x={laneMid} y={LABEL_Y + 40} w={160} draw={win(T, tBusy + 0.2, 0.4)} />
        </g>
      )}
      <Txt x={laneMid} y={LANE_Y - 44} size={24} color={READER_LIT} opacity={L.again}>
        asks again ↺
      </Txt>

      {/* ── SSE: one held-open pipe ── */}
      {pipe > 0.01 && (
        <g>
          {(() => {
            const x1 = killGone > 0.5 ? lerp(flagX, LANE_R, reconnect) : lerp(tailX, LANE_R, pipe);
            const xa = killGone > 0.5 ? flagX : tailX;
            return (
              <g>
                <line x1={xa} x2={x1} y1={CY} y2={CY} stroke={rgba(READER_LIT, 0.22)} strokeWidth={30} strokeLinecap="round" />
                <line x1={xa} x2={x1} y1={CY} y2={CY} stroke={READER_LIT} strokeWidth={4} strokeDasharray="18 18" strokeDashoffset={-pipeFlow} opacity={killDark > 0.5 && killGone < 0.5 ? 0.3 : 1} />
              </g>
            );
          })()}
          {dataPk.map((t, k) => {
            const u = clamp01((T - t) / 0.85);
            if (T < t || u >= 1) return null;
            return <Packet key={k} x={lerp(tailX - 10, LANE_R - 40, ease.move(u))} y={CY} text={k === 0 ? 'data: tag' : 'data: notes'} color={TAPE_PALE} size={22} />;
          })}
          {T > ctrlPk && T < ctrlPk + 1.8 && (
            <Packet x={lerp(tailX - 10, LANE_R - 40, ease.move(clamp01((T - ctrlPk) / 1.7)))} y={CY} text="control: next offset" color={FLAG_LIT} size={20} />
          )}
        </g>
      )}
      <Txt x={laneMid} y={LANE_Y - 10} size={28} weight={700} color={INK} opacity={L.sse}>
        server-sent events (SSE)
      </Txt>
      <Txt x={laneMid} y={LABEL_Y} size={26} color={READER_LIT} opacity={L.oneConn}>
        one connection, held open · live=sse
      </Txt>
      <Txt x={laneMid} y={LABEL_Y} size={26} color={FLAG_LIT} opacity={L.ctrl * (1 - L.resume)}>
        data event, then control: next offset
      </Txt>
      <Txt x={laneMid} y={LABEL_Y} size={26} color={INK} opacity={L.resume}>
        kill the tab, resume at the byte
      </Txt>

      {/* ── CDN: many readers, one request ── */}
      {cdnPhase > 0.01 && (
        <g opacity={cdnPhase}>
          {/* the funnel */}
          <path d={`M ${CDN.wide} ${CDN.cy - CDN.half} L ${CDN.neck} ${CY - 34} L ${CDN.neck} ${CY + 34} L ${CDN.wide} ${CDN.cy + CDN.half} Z`} fill={rgba(TAPE_LIT, 0.14)} stroke={TAPE_PALE} strokeWidth={2.5} strokeLinejoin="round" />
          <Txt x={CDN.wide - 40} y={CDN.cy + CDN.half + 28} size={32} weight={800} color={TAPE_PALE}>
            CDN
          </Txt>
          {READERS_Y.map((y, k) => (
            <g key={k} opacity={win(T, tCdn + k * 0.08, 0.4)}>
              <rect x={1060} y={y - 21} width={120} height={42} rx={12} fill={mix(READER, '#07121f', 0.72)} stroke={READER_LIT} strokeWidth={2} />
              <rect x={1104} y={y - 10} width={32} height={22} rx={3} fill="none" stroke={READER_LIT} strokeWidth={2} />
              <line x1={1104} x2={1136} y1={y - 4} y2={y - 4} stroke={READER_LIT} strokeWidth={2} />
            </g>
          ))}
          {/* each reader's parked wait, then merged */}
          {READERS_Y.map((y, k) => {
            const u = capsIn(k);
            if (u <= 0 || merge >= 1) return null;
            const px = lerp(1040, CDN.wide - 50, ease.move(u));
            const py = lerp(y, lerp(y, CDN.cy, 0.25), ease.move(u));
            const x = lerp(px, CDN.neck + 30, merge);
            const yy = lerp(py, CY, merge);
            const dot = sameCursor > 0.01 ? <circle cx={x + 30} cy={yy - 12} r={7} fill={FLAG_LIT} opacity={sameCursor} /> : null;
            return (
              <g key={k}>
                <rect x={x - 28} y={yy - 12} width={56} height={24} rx={12} fill={mix(READER_LIT, '#07121f', 0.75)} stroke={READER_LIT} strokeWidth={2} />
                {dot}
              </g>
            );
          })}
          {merge >= 1 && (() => {
            const x = lerp(CDN.neck + 30, tailX + 205, ease.move(toOrigin));
            return <Capsule x={x} y={CY} text="1 request" color={READER_LIT} w={150} glow={toOrigin >= 1 ? 0.5 : 0} />;
          })()}
          <Txt x={tailX - 10} y={LANE_Y - 20} size={28} weight={700} color={TAPE_PALE} anchor="end" opacity={win(T, tOrigin - 0.1, 0.5)}>
            origin
          </Txt>
        </g>
      )}
      <Txt x={1120} y={88} size={26} color={READER_LIT} opacity={L.many * (1 - cursorPhase)}>
        many readers
      </Txt>
      <Example x={1120} y={480} opacity={L.many}>
        six, as an example
      </Example>
      <Txt x={360} y={LABEL_Y} size={26} color={SOFT} opacity={L.cdn * (1 - cursorPhase)}>
        CDN = a cache in front of the server
      </Txt>
      <Txt x={360} y={LABEL_Y + 36} size={22} color={DIM} opacity={L.one}>
        depends on the CDN and its setup
      </Txt>

      {/* the 20-second ruler */}
      {cursorPhase > 0.01 && rulerIn > 0.01 && (
        <g opacity={cursorPhase * rulerIn}>
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <rect x={RULER.x0 + k * slotW + 2} y={RULER.y - 20} width={slotW - 4} height={40} rx={8} fill={k === 1 ? rgba(FLAG_LIT, 0.22 + 0.2 * sameCursor) : rgba(TAPE_LIT, 0.16)} stroke={k === 1 ? FLAG_LIT : rgba(TAPE_PALE, 0.6)} strokeWidth={2} />
              <Txt x={RULER.x0 + (k + 0.5) * slotW} y={RULER.y + 1} size={22} weight={700} font={mono} color={k === 1 ? FLAG_LIT : SOFT}>
                {['0–20 s', '20–40 s', '40–60 s'][k]}
              </Txt>
            </g>
          ))}
          <line x1={nowX} x2={nowX} y1={RULER.y - 28} y2={RULER.y + 28} stroke={INK} strokeWidth={3} />
          <Txt x={640} y={RULER.y + 52} size={24} color={FLAG_LIT} opacity={L.slot}>
            cursor = which 20-second slot
          </Txt>
        </g>
      )}
      <Txt x={360} y={LABEL_Y + 34} size={26} color={FLAG_LIT} opacity={L.sameKey * cdnPhase}>
        same slot, same cache key
      </Txt>
      {/* the same cursor handed to every reader, then their identical waits folding into one key */}
      {cdnPhase > 0.01 && T > tSameCursor && (
        <g opacity={cdnPhase}>
          {READERS_Y.map((y, k) => {
            const u = clamp01((T - (tSameCursor + k * 0.09)) / 0.7);
            const [x, yy] = arc(RULER.x0 + 1.5 * slotW, RULER.y + 20, 1068, y - 12, 30, ease.move(u));
            const w2 = clamp01((T - (tKeys + k * 0.07)) / 0.8);
            if (w2 > 0) {
              const cx = lerp(1040, CDN.wide - 60, ease.move(w2));
              const cy = lerp(y, CY, ease.move(w2));
              return (
                <g key={k} opacity={1 - clamp01((w2 - 0.85) / 0.15)}>
                  <rect x={cx - 28} y={cy - 12} width={56} height={24} rx={12} fill={mix(READER_LIT, '#07121f', 0.75)} stroke={READER_LIT} strokeWidth={2} />
                  <circle cx={cx + 26} cy={cy - 12} r={7} fill={FLAG_LIT} />
                </g>
              );
            }
            return <circle key={k} cx={x} cy={yy} r={8} fill={FLAG_LIT} opacity={u > 0 ? 1 : 0} />;
          })}
          {keysMerge > 0.01 && (
            <g opacity={keysMerge}>
              <rect x={CDN.wide - 100} y={CY - 26} width={80} height={52} rx={14} fill={rgba(FLAG_LIT, 0.2)} stroke={FLAG_LIT} strokeWidth={2.5} />
              <circle cx={CDN.wide - 60} cy={CY} r={9} fill={FLAG_LIT} />
            </g>
          )}
        </g>
      )}
      <Txt x={360} y={LABEL_Y} size={26} color={SOFT} opacity={span(T, tSameCursor, tDone) * cdnPhase}>
        every reader: the same cursor
      </Txt>

      {/* ── closed ── */}
      {T > tDone - 0.2 && (
        <g>
          {/* a parked wait at the tail again, flipping to the closed signal */}
          {(() => {
            const out = clamp01((T - (tDone + 0.2)) / 0.6);
            const flip = T >= tClosedSig;
            const back = clamp01((T - tClosedSig - 0.3) / 0.8);
            const x = back > 0 ? lerp(tailX + 205, LANE_R - 120, ease.move(back)) : lerp(LANE_R - 120, tailX + 205, ease.move(out));
            const op = 1 - win(T, tEvery, 0.5);
            return <Capsule x={x} y={CY} text={flip ? 'Stream-Closed:' : 'GET'} sub={flip ? 'true' : 'live=long-poll'} color={flip ? INK : READER_LIT} w={210} opacity={op} glow={!flip && out >= 1 ? 0.5 : 0} />;
          })()}
          {capU > 0.01 && (
            <g transform={`translate(0 ${-120 * (1 - capU)})`} opacity={Math.min(1, capU * 2)}>
              <rect x={tailX - 4} y={RAIL - 14} width={26} height={G.h + 60} rx={8} fill={INK} />
              <rect x={tailX - 4} y={RAIL - 14} width={26} height={G.h + 60} rx={8} fill="none" stroke={TAPE_PALE} strokeWidth={2} />
            </g>
          )}
          <Txt x={tailX + 36} y={LANE_Y - 20} size={32} weight={800} color={INK} anchor="start" opacity={span(T, tCloses, tEvery, 0.4, 0.5)}>
            closed
          </Txt>
        </g>
      )}
      {L.quiet > 0.01 && (
        <g opacity={L.quiet}>
          <Txt x={300} y={LABEL_Y} size={28} color={SOFT}>
            quiet = open
          </Txt>
          <rect x={210} y={LABEL_Y + 26} width={180} height={30} rx={6} fill="none" stroke={rgba(TAPE_PALE, 0.6)} strokeWidth={2} strokeDasharray="6 5" />
        </g>
      )}
      {L.over > 0.01 && (
        <g opacity={L.over}>
          <Txt x={980} y={LABEL_Y} size={28} weight={700} color={INK}>
            over = closed
          </Txt>
          <rect x={890} y={LABEL_Y + 26} width={160} height={30} rx={6} fill={rgba(TAPE_LIT, 0.3)} stroke={TAPE_PALE} strokeWidth={2} />
          <rect x={1046} y={LABEL_Y + 20} width={12} height={42} rx={4} fill={INK} />
        </g>
      )}

      {/* the three ways to read */}
      {signs[0] > 0.01 && (
        <g opacity={signs[0]}>
          <Rewind x={200} y={LABEL_Y} s={1.1} />
          <Txt x={226} y={LABEL_Y} size={28} weight={700} anchor="start">
            catch up
          </Txt>
          <Txt x={226} y={LABEL_Y + 34} size={22} color={SOFT} anchor="start">
            from any offset
          </Txt>
        </g>
      )}
      {signs[1] > 0.01 && (
        <g opacity={signs[1]}>
          <circle cx={548} cy={LABEL_Y} r={10} fill={READER_LIT} opacity={0.6 + 0.4 * Math.sin(T * 5)} />
          <Txt x={570} y={LABEL_Y} size={28} weight={700} anchor="start">
            live
          </Txt>
          <Txt x={570} y={LABEL_Y + 34} size={22} color={SOFT} anchor="start">
            tail the future
          </Txt>
        </g>
      )}
      {signs[2] > 0.01 && (
        <g opacity={signs[2]}>
          <rect x={866} y={LABEL_Y - 16} width={12} height={32} rx={4} fill={INK} />
          <Txt x={892} y={LABEL_Y} size={28} weight={700} anchor="start">
            closed
          </Txt>
          <Txt x={892} y={LABEL_Y + 34} size={22} color={SOFT} anchor="start">
            an honest end
          </Txt>
        </g>
      )}

      {/* ── the reader and its flag ── */}
      {flagOp > 0.01 && (
        <Flag x={flagX} baseY={RAIL} h={FLAG_H} lift={flagLift} text={T < tHolds ? 'now' : `offset ${flagB}`} uid={UID} side="left" size={24} opacity={flagOp} glow={0.35 + 0.25 * blip(T, tKnows, 1.2)} />
      )}
      <Actor
        cx={rd.cx}
        cy={rd.cy}
        w={rd.w}
        h={RD.h}
        name={T < 0.9 ? 'new reader' : 'reader'}
        glyph="reader"
        color={READER}
        uid={UID}
        glowId="greenglow"
        size={28}
        opacity={readerOp * (1 - killGone)}
        dark={killDark}
        glow={0.6 * doneU}
      />
      {doneU > 0.01 && (
        <g opacity={doneU * (1 - win(T, tEvery, 0.5))}>
          <Tick x={RD.cx - 30} y={RD.cy + 70} r={15} />
          <Txt x={RD.cx - 8} y={RD.cy + 70} size={28} color={GOOD} anchor="start">
            done
          </Txt>
        </g>
      )}
      {killGone > 0.01 && (
        <g opacity={killGone}>
          <rect x={RD.cx - RD.w / 2} y={RD.cy - RD.h / 2} width={RD.w} height={RD.h} rx={16} fill="none" stroke={BAD} strokeWidth={2} strokeDasharray="8 7" />
          <Txt x={RD.cx} y={RD.cy + 1} size={26} color={BAD}>
            tab killed
          </Txt>
        </g>
      )}

      {/* the writer */}
      <Actor cx={WRITER_C.cx} cy={WRITER_C.cy} w={WRITER_C.w} h={WRITER_C.h} name="writer" glyph="producer" color={WRITER} uid={UID} size={28} opacity={1 - cursorPhase} />
      {landAt.map((lt, k) => {
        const u = clamp01((T - (lt - 0.7)) / 0.7);
        if (u <= 0 || u >= 1) return null;
        const [x, y] = arc(WRITER_C.cx + 30, WRITER_C.cy + 44, tailX + W / 2, CY, 60, ease.move(u));
        return <Packet key={k} x={x} y={y} text={CELLS[BASE_N + k]} color={WRITER} size={22} />;
      })}
    </g>
  );
}
export const vizScene = () => scene;
