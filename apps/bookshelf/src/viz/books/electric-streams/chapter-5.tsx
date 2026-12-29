// Electric Streams, chapter 5: one shared tape. Readers stand on it at their own offsets, a latecomer replays it into
// the same state, a fork swings down beneath it sharing the past, and three layers stack on top of it.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BAD,
  CastDefs,
  Cell,
  DIM,
  Example,
  FLAG_LIT,
  Flag,
  GOOD,
  INK,
  Packet,
  READER_LIT,
  Rewind,
  SOFT,
  Strike,
  TAPE,
  TAPE_LIT,
  TAPE_PALE,
  TapeBody,
  TapeText,
  Tick,
  Txt,
  WRITER_LIT,
  arc,
  blip,
  cellCX,
  cellX,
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
const UID = 'electric-streams-5';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tLast = voice.at(0);
const tPrivate = voice.on(0, 'private pipe');
const tShared = voice.on(0, 'shared');
const tAttach = voice.at(1);
const tCarries = voice.on(1, 'carries');
const tPace = voice.on(1, 'reads at its own pace');
const tMillions = voice.on(1, 'tested millions');
const tNone = voice.on(1, 'no slowdown');
const tLatecomer = voice.on(2, 'latecomer');
const tMinus = voice.on(2, 'minus');
const tWalks = voice.on(2, 'walks');
const tSameState = voice.on(2, 'same state');
const tCatchUp = voice.on(2, 'Catch-up');
const tEveryone = voice.on(3, 'everyone reads');
const tAppendOnly = voice.on(3, 'append-only');
const tAgrees = voice.on(3, 'agrees');
const tCoord = voice.on(3, 'The stream is');
const tNoSecond = voice.on(3, 'no second');
const tForking = voice.on(4, 'forking');
const tPut = voice.on(4, 'put');
const tTwoHeaders = voice.on(4, 'two extra');
const tBranches = voice.on(4, 'branches');
const tWithout = voice.on(4, 'without copying');
const tStitch = voice.on(5, 'stitch');
const tInherited = voice.on(5, 'inherited');
const tOwn = voice.on(5, "fork's own");
const tSeam = voice.on(5, 'cannot tell');
const tSeamWord = voice.on(5, 'seam');
const tPlanB = voice.on(6, 'plan B');
const tUntouched = voice.on(6, 'original');
const tTwoFutures = voice.on(6, 'Two futures');
const tUpward = voice.on(7, 'build upward');
const tDefine = voice.on(7, 'define messages');
const tInherits = voice.on(7, 'every layer');
const tTyped = voice.on(8, 'typed changes');
const tInsert = voice.on(8, 'inserts');
const tUpdate = voice.on(8, 'updates');
const tDelete = voice.on(8, 'deletes');
const tLive = voice.on(8, 'live state');
const tReactive = voice.on(8, 'reactive database');
const tQueries = voice.on(8, 'queries');
const tStack = voice.at(9);
const tPrimitive = voice.on(9, 'one durable primitive');
const tBooks = voice.on(9, 'next four books');
const tSync = voice.on(9, 'sync');
const tState = voice.on(9, 'state');
const tDb = voice.on(9, 'database');
const tAgents = voice.on(9, 'agents');
const tR1 = voice.on(10, 'survives');
const tR2 = voice.on(10, 'address');
const tR3 = voice.on(10, 'live tail');
const tR4 = voice.on(10, 'Writes');
const tR4b = voice.on(10, 'if the store');
const tR5 = voice.on(10, 'And replay');

// ── geometry ───────────────────────────────────────────────────────────────
const SESSION = ['ask', 'plan', 'tool', 'logs', 'fix', 'test', 'pass', 'ship'];
const FORK_OWN = ['alt fix', 'test', 'pass'];
const OLD_WORDS = ['pay $5', 'pay $5', 'seq 0', 'seq 1', 'seq 2', 'seq 3', 'seq 4', 'seq 5', 'seq 6', 'seq 7'];
const G4: TapeGeo = { x0: 100, y: 300, w: 108, h: 96 }; // chapter 4's tape
const G: TapeGeo = { x0: 120, y: 200, w: 130, h: 100 };
const RAIL = G.y - 16;
const BR_Y = 420;
const GB: TapeGeo = { x0: 120, y: BR_Y, w: 130, h: 80 };
const FORK_AT = 4;
const bx = (b: number) => cellX(G, b);
const RECAP = [
  { w: 'survives a refresh', x: 170, y: 420, size: 30 },
  { w: 'an address per byte', x: 600, y: 420, size: 30 },
  { w: 'a live tail', x: 1010, y: 420, size: 30 },
  { w: 'lands once per epoch', x: 400, y: 490, size: 30 },
  { w: 'replay', x: 900, y: 494, size: 40 },
];
const MIRROR = { y: 400, cw: 30, h: 34 };
const MIRROR_X = [110, 390, 670, 950];
const MIRROR_NAMES = ['agent', 'human', 'dashboard', 'latecomer'];
const MIRROR_N = [8, 7, 4, 8]; // how far each reader has read (in order, from 0)

// readers at their own pace (line 1)
interface Hop {
  at: number;
  to: number;
}
const paces: { name: string; start: number; hops: Hop[] }[] = [
  { name: 'agent', start: 7, hops: [{ at: tPace + 0.1, to: 8 }] },
  { name: 'human', start: 5, hops: [{ at: tPace + 0.7, to: 6 }] },
  { name: 'dashboard', start: 3, hops: [{ at: tPace + 1.3, to: 4 }] },
];
function hopAt(T: number, start: number, hops: Hop[]): { b: number; lift: number } {
  let b = start;
  let lift = 0;
  for (const h of hops) {
    if (T < h.at) break;
    const u = clamp01((T - h.at) / 0.45);
    b = lerp(b, h.to, ease.move(u));
    lift = u < 1 ? Math.sin(Math.PI * u) * 14 : 0;
    if (u >= 1) b = h.to;
  }
  return { b, lift };
}
// the latecomer's walk, one cell at a time
const walkAt = (i: number) => tWalks + 0.05 + i * 0.32;
// the fork reader's walk
const forkWalk = (i: number) => (i < 4 ? tInherited + i * 0.4 : i === 4 ? tOwn + 0.6 : i === 5 ? tPlanB + 0.9 : tPlanB + 1.6);
const forkLand = [tOwn, tPlanB + 0.3, tPlanB + 1.0];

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

  // camera lifts for the layers
  const zoom = win(T, tUpward - 0.4, 1.6, ease.move);
  const cam = { x: 640, y: lerp(360, 300, zoom), k: lerp(1, 0.8, zoom) };

  // ── the tape: chapter 4's, relabelled ──
  const morph = win(T, tLast + 0.3, 1.6, ease.move);
  const wordsOp = 1 - win(T, tR1 - 0.6, 0.4); // the recap keeps only the bare tape
  const swapWords = T >= tLast + 1.1;
  const oldFurn = 1 - win(T, tLast + 0.1, 0.6);
  const cellsMain: CellLook[] = [];
  const mainLit = (i: number) => {
    let lit = 0;
    if (T >= walkAt(i) && T < voice.at(3) + 0.5) lit = Math.max(lit, 0.5 * (1 - win(T, voice.at(3), 0.5)) + 0.5 * blip(T, walkAt(i), 0.5));
    if (i >= FORK_AT) lit = Math.max(lit, span(T, tUntouched, voice.end(6) + 0.4) * 0.8);
    lit = Math.max(lit, blip(T, tAppendOnly, 1.4) * 0.6);
    return lit;
  };
  for (let i = 0; i < 10; i++) {
    const gx = lerp(G4.x0 + i * G4.w, G.x0 + i * G.w, morph);
    const op = i < 8 ? 1 : 1 - morph;
    cellsMain.push({
      word: swapWords ? (i < 8 && wordsOp > 0.5 ? SESSION[i] : '') : OLD_WORDS[i],
      num: i,
      fill: 1,
      opacity: op * (gx > 1180 ? 0 : 1),
      dim: !swapWords && i < 2 ? 0.75 : 0,
      lit: i < 8 ? mainLit(i) : 0,
      litColor: i >= FORK_AT && T > tUntouched - 0.2 ? INK : READER_LIT,
    });
  }
  const gw = lerp(G4.w, G.w, morph);
  const GM: TapeGeo = { x0: lerp(G4.x0, G.x0, morph), y: lerp(G4.y, G.y, morph), w: gw, h: lerp(G4.h, G.h, morph) };
  const numsOp = 1 - win(T, tPrimitive - 0.6, 0.5);
  const cellsShown = cellsMain.slice(0, morph >= 1 ? 8 : 10).map((c) => ({ ...c, num: numsOp > 0.5 ? c.num : undefined }));
  const tapeGlow = 0.5 + 0.1 * Math.sin(T * 0.8) + 0.5 * span(T, tPrimitive, tR1, 0.5, 0.6);

  // line 0
  const pipeOp = span(T, tPrivate - 0.2, tShared + 0.2, 0.4, 0.5);
  const pipeStrike = win(T, tPrivate + 1.0, 0.4);
  const sharedLbl = span(T, tShared - 0.1, voice.at(1) + 1.2);
  const markers = span(T, tShared, tCarries, 0.6, 0.4);

  // line 1: named readers
  const namedIn = win(T, tCarries - 0.1, 0.5, ease.pop) * (1 - win(T, tLatecomer - 0.3, 0.5));
  const noneLbl = span(T, tMillions, voice.at(2) + 0.6);
  const claimLbl = span(T, tNone, voice.at(2) + 0.6);

  // line 2: latecomer
  const lateIn = win(T, tLatecomer, 0.5, ease.pop) * (1 - win(T, voice.at(3) + 0.4, 0.5));
  const lateRead = countBy(T, Array.from({ length: 8 }, (_, i) => walkAt(i) + 0.25));
  const lateB = T < tWalks ? 0 : lerp(0, 8, clamp01((T - tWalks - 0.05) / (walkAt(8) - tWalks - 0.05)));
  const rewinding = T > tMinus && T < tWalks;
  const lateLbls = { same: span(T, tSameState - 0.1, voice.end(2) + 0.6), join: span(T, tCatchUp, voice.end(2) + 0.6) };

  // line 3: four mirrors
  const mirrorsIn = (k: number) => (k === 3 ? win(T, tLatecomer + 0.3, 0.5) : win(T, tEveryone + k * 0.15, 0.5));
  const mirrorsOut = 1 - win(T, voice.at(4), 0.6);
  const feed = win(T, tAppendOnly - 0.1, 0.8, ease.draw);
  const ticks = win(T, tAgrees, 0.4);
  const L3 = {
    one: span(T, tAppendOnly - 0.1, voice.end(3) + 0.4),
    order: span(T, tAgrees - 0.1, voice.end(3) + 0.4),
    second: span(T, tNoSecond - 0.1, voice.end(3) + 0.6),
    coord: span(T, tCoord - 0.1, voice.end(3) + 0.4),
  };

  // line 4: fork
  const putU = clamp01((T - tPut) / 0.9);
  const hdrs = [span(T, tTwoHeaders, voice.end(4) + 0.6), span(T, tTwoHeaders + 0.35, voice.end(4) + 0.6)];
  const swing = win(T, tBranches, 1.2, ease.move);
  const branchY = lerp(G.y, BR_Y, swing);
  const branchOp = win(T, tBranches, 0.4) * (1 - win(T, tStack, 0.6));
  const sharedNote = span(T, tWithout - 0.1, voice.at(5) + 1.0);
  const forkLanded = countBy(T, forkLand);
  const forkReaderIn = win(T, tStitch - 0.2, 0.5, ease.pop) * (1 - win(T, tUpward, 0.6));
  const forkB = (() => {
    let b = 0;
    for (let i = 0; i < 7; i++) if (T >= forkWalk(i)) b = i + 1;
    const last = b > 0 ? forkWalk(b - 1) : -1;
    const u = last > 0 ? clamp01((T - last) / 0.35) : 1;
    return { b: b > 0 ? lerp(b - 1, b, ease.move(u)) : 0, lift: last > 0 && u < 1 ? Math.sin(Math.PI * u) * 12 : 0, n: b };
  })();
  const seamOp = span(T, tInherited, tSeamWord + 0.25, 0.4, 0.5) * 0.9;
  const L5 = {
    inh: span(T, tStitch, voice.end(5) + 0.5),
    noTrans: span(T, tOwn, voice.end(5) + 0.5),
    seam: span(T, tSeam - 0.1, voice.at(6) + 1.4),
    planB: span(T, tPlanB - 0.1, voice.end(6) + 0.6),
    untouched: span(T, tUntouched - 0.1, voice.end(6) + 0.6),
    two: span(T, tTwoFutures - 0.1, voice.end(6) + 0.6),
  };

  // layers
  const SLAB = { x0: 120, x1: 900, h: 58 };
  const slabY = [116, 44, -28];
  const slabIn = [win(T, tDefine - 0.1, 0.9, ease.move), win(T, tTyped - 0.1, 0.9, ease.move), win(T, tReactive - 0.1, 0.9, ease.move)];
  const chips = [win(T, tInsert - 0.05, 0.4, ease.pop), win(T, tUpdate - 0.05, 0.4, ease.pop), win(T, tDelete - 0.05, 0.4, ease.pop)];
  const sideOut = 1 - win(T, tStack, 0.6);
  const inheritsLbl = span(T, tInherits - 0.1, tLive - 0.5, 0.5, 0.5);
  const subsOp = 1 - win(T, tR1 - 0.6, 0.5);
  const liveTable = win(T, tLive - 0.3, 0.6) * sideOut;
  const queryBox = win(T, tQueries - 0.2, 0.5) * sideOut;
  const primLbl = span(T, tPrimitive - 0.1, tR1 - 0.3, 0.5, 0.5);
  const books = [win(T, tSync - 0.1, 0.4, ease.pop), win(T, tState - 0.1, 0.4, ease.pop), win(T, tDb - 0.1, 0.4, ease.pop), win(T, tAgents - 0.1, 0.4, ease.pop)];
  const booksOut = 1 - win(T, voice.at(10), 0.6);
  const booksTitle = span(T, tBooks - 0.1, voice.at(10), 0.5, 0.6);
  const recapT = [tR1, tR2, tR3, tR4, tR5];
  const recap = recapT.map((t) => win(T, t - 0.1, 0.5));
  const recapNow = countBy(T, recapT.map((t) => t - 0.1)) - 1;
  const footnote = win(T, tR4b - 0.1, 0.5);

  const sheen = ((T * 0.15) % 1.4) - 0.2;

  return (
    <g>
      <CastDefs uid={UID} />
      <Camera {...cam}>
        {/* chapter 4's furniture, leaving */}
        {oldFurn > 0.01 && (
          <g opacity={oldFurn}>
            <rect x={60} y={92} width={220} height={96} rx={16} fill="#1b1430" stroke={WRITER_LIT} strokeWidth={2.5} />
            <Txt x={170} y={130} size={28} weight={700}>
              producer
            </Txt>
            <rect x={735} y={88} width={340} height={124} rx={16} fill="#101a2a" stroke={TAPE_PALE} strokeWidth={2.5} />
            <Txt x={905} y={126} size={32} weight={800} font={mono}>
              epoch 1
            </Txt>
            <Txt x={905} y={176} size={32} weight={800} font={mono} color={FLAG_LIT}>
              last seq: none
            </Txt>
            <rect x={580} y={88} width={12} height={146} rx={4} fill="#35455c" />
            <rect x={628} y={88} width={12} height={146} rx={4} fill="#35455c" />
            <Txt x={640} y={486} size={30} weight={700}>
              one register, three headers
            </Txt>
          </g>
        )}

        {/* ── the main tape ── */}
        <TapeBody g={GM} from={GM.x0} to={GM.x0 + GM.w * lerp(10, 8, morph)} uid={UID} glow={tapeGlow} />
        {sheen > -0.1 && sheen < 1.1 && morph >= 1 && (
          <rect x={Math.max(G.x0, lerp(G.x0, bx(8), sheen) - 40)} y={RAIL} width={Math.max(0, Math.min(bx(8), lerp(G.x0, bx(8), sheen) + 40) - Math.max(G.x0, lerp(G.x0, bx(8), sheen) - 40))} height={G.h + 32} fill="rgba(160,205,255,0.07)" />
        )}
        {cellsShown.map((c, i) => (
          <Cell key={i} g={GM} i={i} uid={UID} c={c} />
        ))}
        <TapeText g={GM} cells={cellsShown} wordSize={26} numSize={lerp(21, 25, zoom)} />

        {/* line 0: not a private pipe */}
        {pipeOp > 0.01 && (
          <g opacity={pipeOp}>
            <circle cx={G.x0 - 2} cy={110} r={12} fill={WRITER_LIT} />
            <circle cx={bx(8) + 2} cy={110} r={12} fill={READER_LIT} />
            <line x1={G.x0 + 14} x2={bx(8) - 14} y1={110} y2={110} stroke={SOFT} strokeWidth={3} strokeDasharray="10 8" />
            <Backplate x={640} y={110} w={300} />
            <Txt x={640} y={110} size={30} color={SOFT}>
              a private pipe
            </Txt>
            <Strike x={640} y={110} w={220} draw={pipeStrike} />
          </g>
        )}
        <Txt x={640} y={96} size={38} weight={800} color={INK} opacity={sharedLbl}>
          a shared, replayable record
        </Txt>
        {markers > 0.01 &&
          [0.6, 2.2, 3.5, 5.1, 6.4, 7.6].map((b, k) => (
            <g key={k} opacity={markers * win(T, tShared + k * 0.08, 0.3)}>
              <line x1={bx(b)} x2={bx(b)} y1={RAIL} y2={RAIL - 34} stroke={READER_LIT} strokeWidth={3} />
              <circle cx={bx(b)} cy={RAIL - 40} r={8} fill={READER_LIT} />
            </g>
          ))}

        {/* line 1: three readers at their own offsets */}
        {namedIn > 0.01 &&
          paces.map((p, k) => {
            const { b, lift } = hopAt(T, p.start, p.hops);
            return (
              <Flag key={k} x={bx(b)} baseY={RAIL} h={68} lift={lift} text={`${p.name} · ${Math.round(b)}`} uid={UID} side="left" size={22} opacity={namedIn * win(T, tCarries + k * 0.15, 0.4)} glow={0.3} color={READER_LIT} textColor="#04150d" />
            );
          })}
        <Txt x={640} y={400} size={28} color={READER_LIT} opacity={noneLbl}>
          millions of clients on one stream
        </Txt>
        <Txt x={640} y={442} size={24} color={SOFT} opacity={claimLbl}>
          no slowdown, in the authors' own test
        </Txt>
        {T > tAttach && T < tCarries + 0.4 && (
          <Txt x={640} y={400} size={28} color={READER_LIT} opacity={span(T, tAttach, tCarries, 0.4, 0.4)}>
            any number of readers
          </Txt>
        )}

        {/* line 2: the latecomer */}
        {lateIn > 0.01 && (
          <g>
            <Flag x={bx(lateB)} baseY={RAIL} h={68} text={T < tWalks + 0.1 ? 'latecomer · -1' : `latecomer · ${Math.round(lateB)}`} uid={UID} side={lateB > 4 ? 'left' : 'right'} size={22} opacity={lateIn} glow={0.4} color={READER_LIT} textColor="#04150d" />
            {rewinding && <Rewind x={bx(0) + 40} y={RAIL - 100} s={1.2} opacity={lateIn} />}
            {Array.from({ length: 8 }, (_, i) => {
              const u = clamp01((T - walkAt(i)) / 0.6);
              if (u <= 0 || u >= 1) return null;
              const [x, y] = arc(cellCX(G, i), G.y + G.h, MIRROR_X[3] + (i + 0.5) * MIRROR.cw, MIRROR.y + MIRROR.h / 2, -20, ease.move(u));
              return <rect key={i} x={x - 12} y={y - 12} width={24} height={24} rx={4} fill={TAPE_LIT} />;
            })}
          </g>
        )}
        <Txt x={640} y={110} size={28} color={READER_LIT} opacity={lateLbls.same}>
          same tape, same state
        </Txt>
        <Txt x={640} y={150} size={26} color={FLAG_LIT} opacity={lateLbls.join}>
          catch-up is the join protocol
        </Txt>

        {/* line 3: everyone's copy, in the same order */}
        {mirrorsOut > 0.01 &&
          MIRROR_X.map((mx, k) => {
            const op = mirrorsIn(k) * mirrorsOut;
            if (op <= 0.01) return null;
            const n = k === 3 ? lateRead : MIRROR_N[k];
            return (
              <g key={k} opacity={op}>
                {k < 3 && feed > 0.01 && (
                  <line x1={640} y1={G.y + G.h + 50} x2={mx + 120} y2={MIRROR.y - 6} stroke={rgba(TAPE_PALE, 0.6)} strokeWidth={2.5} strokeDasharray={`${feed * 400} 400`} />
                )}
                {k === 3 && feed > 0.01 && (
                  <line x1={640} y1={G.y + G.h + 50} x2={mx + 120} y2={MIRROR.y - 6} stroke={rgba(TAPE_PALE, 0.6)} strokeWidth={2.5} strokeDasharray={`${feed * 400} 400`} />
                )}
                {Array.from({ length: 8 }, (_, i) => (
                  <rect key={i} x={mx + i * MIRROR.cw + 2} y={MIRROR.y} width={MIRROR.cw - 4} height={MIRROR.h} rx={4} fill={i < n ? TAPE : 'none'} stroke={rgba(TAPE_LIT, 0.7)} strokeWidth={1.5} />
                ))}
                <Txt x={mx + 120} y={MIRROR.y + MIRROR.h + 24} size={22} color={READER_LIT}>
                  {MIRROR_NAMES[k]}
                </Txt>
                {k < 3 && ticks > 0.01 && <Tick x={mx + 252} y={MIRROR.y + MIRROR.h / 2} r={12} opacity={ticks * mirrorsIn(k)} />}
                {k === 3 && ticks > 0.01 && <Tick x={mx + 252} y={MIRROR.y + MIRROR.h / 2} r={12} opacity={ticks} />}
              </g>
            );
          })}
        <Txt x={640} y={70} size={28} color={INK} opacity={L3.one}>
          one append-only record
        </Txt>
        <Txt x={640} y={112} size={30} weight={700} color={GOOD} opacity={L3.order}>
          same order for everyone
        </Txt>
        <Txt x={640} y={150} size={24} color={TAPE_PALE} opacity={L3.coord * (1 - L3.second)}>
          the stream is the coordination layer
        </Txt>
        {L3.second > 0.01 && (
          <g opacity={L3.second}>
            <Txt x={640} y={150} size={26} color={SOFT}>
              a second source of truth
            </Txt>
            <Strike x={640} y={150} w={300} draw={win(T, tNoSecond + 0.3, 0.4)} />
          </g>
        )}

        {/* line 4: the fork */}
        {T > tPut && putU < 1 && (() => {
          const [x, y] = arc(140, 70, bx(FORK_AT), RAIL - 10, 40, ease.move(putU));
          return <Packet x={x} y={y} text="PUT" color={WRITER_LIT} size={24} />;
        })()}
        <Txt x={640} y={70} size={24} weight={700} font={mono} color={FLAG_LIT} opacity={hdrs[0]}>
          Stream-Forked-From: /stream/chat-1
        </Txt>
        <Txt x={640} y={110} size={24} weight={700} font={mono} color={FLAG_LIT} opacity={hdrs[1]}>
          Stream-Fork-Offset: 4
        </Txt>
        {branchOp > 0.01 && (
          <g opacity={branchOp}>
            {/* the hinge from the fork point */}
            <path d={`M ${bx(FORK_AT)} ${G.y + G.h + 16} C ${bx(FORK_AT)} ${G.y + G.h + 60} ${bx(FORK_AT)} ${branchY - 50} ${bx(FORK_AT)} ${branchY - 16}`} fill="none" stroke={TAPE_PALE} strokeWidth={3} opacity={swing} />
            <TapeBody g={{ ...GB, y: branchY }} from={bx(FORK_AT)} to={cellX(GB, 8)} uid={UID} glow={0.3} />
            {(() => {
              const gb: TapeGeo = { ...GB, y: branchY };
              const cells: CellLook[] = Array.from({ length: 8 }, (_, i) => {
                if (i < FORK_AT) {
                  const lit = T >= forkWalk(i) ? 0.7 * (1 - win(T, tUpward, 0.6)) : 0;
                  return { word: SESSION[i], fill: 1, dashed: true, lit, litColor: READER_LIT, num: numsOp > 0.5 && zoom < 0.5 ? i : undefined };
                }
                const j = i - FORK_AT;
                const fill = j < 3 ? win(T, forkLand[j], 0.3) : 0;
                const lit = forkB.n > i && T < tUpward ? 0.7 : 0;
                return { word: j < 3 ? FORK_OWN[j] : '', fill, tint: '#3d8fd6', lit, litColor: READER_LIT, dy: -10 * (1 - fill), num: numsOp > 0.5 && zoom < 0.5 ? i : undefined, opacity: j < 3 ? 1 : 0.8 };
              });
              return (
                <g>
                  {cells.map((c, i) => (
                    <Cell key={i} g={gb} i={i} uid={UID} c={c} />
                  ))}
                  <TapeText g={gb} cells={cells} wordSize={26} numGap={30} />
                  {seamOp > 0.01 && <line x1={bx(FORK_AT)} x2={bx(FORK_AT)} y1={branchY - 10} y2={branchY + GB.h + 10} stroke={FLAG_LIT} strokeWidth={2} strokeDasharray="4 5" opacity={seamOp} />}
                </g>
              );
            })()}
            <Txt x={bx(8)} y={branchY - 36} size={26} weight={700} color={TAPE_PALE} anchor="end" opacity={swing}>
              fork
            </Txt>
          </g>
        )}
        <Txt x={bx(2)} y={372} size={24} color={TAPE_PALE} opacity={sharedNote}>
          reference server: shared, not copied
        </Txt>
        {forkLand.map((t, j) => {
          const u = clamp01((T - (t - 0.6)) / 0.6);
          if (u <= 0 || u >= 1) return null;
          const [x, y] = arc(1220, 360, cellCX(GB, FORK_AT + j), BR_Y + GB.h / 2, 40, ease.move(u));
          return <Packet key={j} x={x} y={y} text={FORK_OWN[j]} color={WRITER_LIT} size={20} />;
        })}

        {/* line 5-6: a reader on the fork */}
        {forkReaderIn > 0.01 && (
          <Flag x={cellX(GB, forkB.b)} baseY={BR_Y - 16} h={46} lift={forkB.lift} text={`reader · ${Math.round(forkB.b)}`} uid={UID} side={forkB.b > 3 ? 'left' : 'right'} size={20} opacity={forkReaderIn} color={READER_LIT} textColor="#04150d" />
        )}
        <Txt x={640} y={70} size={28} color={INK} opacity={L5.inh * (1 - L5.planB)}>
          inherited, then its own
        </Txt>
        <Txt x={640} y={112} size={24} color={TAPE_PALE} opacity={L5.noTrans * (1 - L5.planB)}>
          same offsets, no translation
        </Txt>
        <Txt x={640} y={150} size={26} color={FLAG_LIT} opacity={L5.seam * (1 - L5.untouched)}>
          the reader can't see the seam
        </Txt>
        <Txt x={640} y={70} size={30} weight={700} color={READER_LIT} opacity={L5.planB}>
          plan B on the branch
        </Txt>
        <Txt x={640} y={112} size={26} color={INK} opacity={L5.untouched}>
          the original: untouched
        </Txt>
        <Txt x={640} y={150} size={26} color={TAPE_PALE} opacity={L5.two}>
          two futures, one shared history
        </Txt>

        {/* ── the layers ── */}
        <Txt x={G.x0 - 14} y={G.y + G.h / 2} size={26} weight={700} color={TAPE_PALE} anchor="end" opacity={zoom * slabIn[0]}>
          layer 1
        </Txt>
        {slabIn.map((u, k) => {
          if (u <= 0.01) return null;
          const y = slabY[k] - 120 * (1 - u);
          const fills = [rgba(TAPE_LIT, 0.22), rgba(GOOD, 0.16), rgba('#a78bfa', 0.2)];
          const strokes = [TAPE_PALE, GOOD, '#c4b5fd'];
          const titles = ['layer 2: JSON mode', 'layer 3: Durable State', 'layer 4: StreamDB'];
          const subs = ['messages on top of bytes', '', 'a reactive database'];
          return (
            <g key={k} opacity={u}>
              <rect x={SLAB.x0} y={y} width={SLAB.x1 - SLAB.x0} height={SLAB.h} rx={12} fill={fills[k]} stroke={strokes[k]} strokeWidth={2.5} />
              <line x1={SLAB.x0 + 14} x2={SLAB.x1 - 14} y1={y + 2.5} y2={y + 2.5} stroke="rgba(255,255,255,0.3)" strokeWidth={2} />
              <Txt x={SLAB.x0 + 24} y={y + SLAB.h / 2 + 1} size={30} weight={800} color={INK} anchor="start">
                {titles[k]}
              </Txt>
              <Txt x={SLAB.x1 - 24} y={y + SLAB.h / 2 + 1} size={28} color={mix(strokes[k], '#ffffff', 0.3)} anchor="end" opacity={subsOp}>
                {subs[k]}
              </Txt>
            </g>
          );
        })}
        {/* insert · update · delete chips on layer 3 */}
        {slabIn[1] > 0.01 &&
          ['insert', 'update', 'delete'].map((w, k) => {
            const c = chips[k] * subsOp;
            if (c <= 0.01) return null;
            const col = [GOOD, FLAG_LIT, BAD][k];
            return <Packet key={k} x={588 + k * 124} y={slabY[1] + SLAB.h / 2} text={w} color={col} size={26} scale={chips[k]} opacity={subsOp} />;
          })}
        {/* each change flies into the live table as a row */}
        {[0, 1, 2].map((k) => {
          const u = clamp01((T - (tLive - 0.2 + k * 0.25)) / 0.6);
          if (u <= 0 || u >= 1) return null;
          const [x, y] = arc(588 + k * 124, slabY[1] + SLAB.h / 2, 1070, 96 + k * 26, 50, ease.move(u));
          return <rect key={k} x={x - 14} y={y - 8} width={28} height={16} rx={4} fill={[GOOD, FLAG_LIT, BAD][k]} />;
        })}
        {liveTable > 0.01 && (
          <g opacity={liveTable}>
            <rect x={950} y={34} width={240} height={140} rx={12} fill="#0d1a16" stroke={GOOD} strokeWidth={2} />
            <Txt x={1070} y={60} size={26} weight={700} color={GOOD}>
              live state
            </Txt>
            {[0, 1, 2].map((k) => {
              const row = win(T, tLive + 0.4 + k * 0.25, 0.3);
              return <rect key={k} x={975} y={88 + k * 26} width={190 * row} height={16} rx={4} fill={rgba([GOOD, FLAG_LIT, BAD][k], 0.55 + 0.3 * blip(T, tQueries + 0.6, 1.2))} />;
            })}
          </g>
        )}
        {queryBox > 0.01 && (
          <g opacity={queryBox}>
            <rect x={950} y={-50} width={240} height={58} rx={12} fill={rgba('#a78bfa', 0.15 + 0.25 * blip(T, tQueries + 0.6, 1.2))} stroke="#c4b5fd" strokeWidth={2} />
            <Txt x={1070} y={-21} size={26} weight={700} font={mono} color="#ddd6fe">
              live query
            </Txt>
            <line x1={1070} x2={1070} y1={10} y2={32} stroke="#c4b5fd" strokeWidth={2.5} strokeDasharray="4 4" />
          </g>
        )}
        {inheritsLbl > 0.01 && (
          <g opacity={inheritsLbl}>
            {[260, 510, 760].map((x) => (
              <path key={x} d={`M ${x} ${RAIL - 2} V ${slabY[0] + SLAB.h + 4} M ${x - 7} ${slabY[0] + SLAB.h + 12} L ${x} ${slabY[0] + SLAB.h + 4} L ${x + 7} ${slabY[0] + SLAB.h + 12}`} fill="none" stroke={FLAG_LIT} strokeWidth={2.5} opacity={win(T, tInherits, 0.5)} />
            ))}
            <Txt x={940} y={slabY[0] + 14} size={28} weight={700} color={FLAG_LIT} anchor="start">
              every layer inherits
            </Txt>
            <Txt x={940} y={slabY[0] + 50} size={28} weight={700} color={FLAG_LIT} anchor="start">
              the guarantees below
            </Txt>
          </g>
        )}
        <Txt x={640} y={366} size={30} weight={700} color={TAPE_PALE} opacity={primLbl}>
          one durable primitive at the bottom
        </Txt>
        {/* the next four books */}
        {booksOut > 0.01 && books.some((b) => b > 0.01) && (
          <g opacity={booksOut}>
            {['sync', 'state', 'database', 'agents'].map((w, k) => {
              const b = books[k];
              if (b <= 0.01) return null;
              const x = 960 + k * 58;
              const h = 210;
              const y = 176 - h;
              const col = [TAPE_PALE, GOOD, '#c4b5fd', FLAG_LIT][k];
              return (
                <g key={k} opacity={b} transform={`translate(0 ${16 * (1 - b)})`}>
                  <rect x={x} y={y} width={48} height={h} rx={6} fill={mix(col, '#07121f', 0.75)} stroke={col} strokeWidth={2} />
                  <Txt x={x + 24} y={y + h / 2} size={28} weight={700} color={mix(col, '#ffffff', 0.4)} rotate={-90}>
                    {w}
                  </Txt>
                </g>
              );
            })}
          </g>
        )}
        <Txt x={1076} y={-66} size={28} weight={700} color={INK} opacity={booksTitle}>
          the next four books
        </Txt>

        {/* the recap, where the fork used to hang */}
        {RECAP.map((r, k) => {
          const u = recap[k];
          if (u <= 0.01) return null;
          const on = recapNow === k;
          const half = (r.w.length * r.size * 0.55) / 2;
          return (
            <g key={k} opacity={u} transform={`translate(0 ${10 * (1 - u)})`}>
              <Tick x={r.x - half - 26} y={r.y} r={r.size * 0.5} color={on ? FLAG_LIT : GOOD} />
              <Txt x={r.x} y={r.y} size={r.size} weight={700} color={on || k === 4 ? FLAG_LIT : INK}>
                {r.w}
              </Txt>
            </g>
          );
        })}
        <Txt x={RECAP[3].x} y={RECAP[3].y + 42} size={26} color={SOFT} opacity={footnote}>
          if batch + register are saved together
        </Txt>
      </Camera>
      <Example x={60} y={598} anchor="start" opacity={win(T, tLast + 1.1, 0.5) * wordsOp}>
        an example agent session, made-up
      </Example>
    </g>
  );
}

function Backplate({ x, y, w }: { x: number; y: number; w: number }) {
  return <rect x={x - w / 2} y={y - 24} width={w} height={48} rx={24} fill="#0a1220" />;
}

export const vizScene = () => scene;
