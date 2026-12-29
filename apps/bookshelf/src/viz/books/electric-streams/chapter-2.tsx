// Electric Streams, chapter 2: the tape strips down to its URL; a PUT unrolls an empty tape, POSTs append at the end, the
// next-offset chip rides the tail, a reader's flag climbs it chunk by chunk, rewinds with -1, a newcomer vaults to "now".
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  ANSWER,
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
  LinkIcon,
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
  Txt,
  UrlTag,
  WRITER,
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
const UID = 'electric-streams-2';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tStrip = voice.on(0, 'Strip');
const tUrlSaid = voice.on(0, 'URL');
const tBroker = voice.on(0, 'broker');
const tInstall = voice.on(0, 'install');
const tSocket = voice.on(0, 'special');
const tProtocol = voice.on(0, 'protocol');
const tWeb = voice.on(0, 'web request');
const tPut = voice.on(1, 'put');
const tCreated = voice.on(1, 'answers');
const tEmpty = voice.on(1, 'empty');
const tPost = voice.on(2, 'post');
const tAppended = voice.on(2, 'appended');
const tAtEnd = voice.on(2, 'at the end');
const tInserted = voice.on(2, 'inserted');
const tOverwritten = voice.on(2, 'overwritten');
const tZero = voice.on(2, 'position zero');
const tHeader = voice.on(3, 'header');
const tNextOff = voice.on(3, 'next offset');
const tExact = voice.on(3, 'exact address');
const tEvery = voice.on(3, 'Every append');
const tForward = voice.on(3, 'only ever');
const tOpaque = voice.on(4, 'opaque');
const tParse = voice.on(4, 'parse');
const tMath = voice.on(4, 'math');
const tSave = voice.on(4, 'save');
const tGet = voice.on(5, 'get');
const tReturns = voice.on(5, 'returns');
const tChunk = voice.on(5, 'chunk');
const tNextAsk = voice.on(5, 'next offset');
const tLoop = voice.on(6, 'little loop');
const tAsk1 = voice.on(6, 'Ask');
const tRecv1 = voice.on(6, 'receive');
const tSave1 = voice.on(6, 'save');
const tAsk2 = voice.on(6, 'ask again');
const tClimb = voice.on(6, 'climbing');
const tCache = voice.on(6, 'cacheable');
const tStop = voice.on(7, 'Stop');
const tKept = voice.on(7, 'While');
const tMinus = voice.on(7, 'minus');
const tReplays = voice.on(7, 'replays');
const tDrop = voice.on(7, 'Servers');
const tIdle = voice.on(7, 'idle');
const tSkip = voice.on(8, 'skip');
const tNow = voice.on(8, 'now');
const tVault = voice.on(8, 'vaults');
const tFuture = voice.on(8, 'only future');
const tNever = voice.on(9, 'never changes');
const tImmutable = voice.on(9, 'immutable');
const tCite = voice.on(9, 'cite');

// ── geometry ───────────────────────────────────────────────────────────────
const G: TapeGeo = { x0: 90, y: 290, w: 100, h: 100 };
const G1: TapeGeo = { x0: 80, y: 296, w: 80, h: 92 }; // chapter 1's tape, as it was left
const RAIL = G.y - 16;
const LABEL_Y = 488;
const ABOVE_Y = 248;
const FLAG_H = 68;
const WRITER_C = { cx: 170, cy: 92, w: 200, h: 72 };
const READER_C = { cx: 1090, cy: 100, w: 200, h: 72 };
const URL_TEXT = 'https://example.com/stream/chat-1';
const URL_BIG = { cx: 640, cy: 250, size: 44 };
const URL_HOME = { x: 90, cy: 166, size: 26 };
const bx = (b: number) => cellX(G, b); // x of the boundary before cell b
/** the example offset token of position n, in the docs' style */
const token = (n: number) => `01JQXK5V0${'0123456789ABCDEFGHJKMNPQRSTVWXYZ'[n]}`;

// writes: hello, plan?, then cells 2..9 quickly, then "ok" in line 8
const land: number[] = [
  tAppended + 0.1,
  tOverwritten + 0.75,
  ...Array.from({ length: 8 }, (_, k) => tEvery + 0.05 + 0.42 * k),
  tFuture + 0.65,
];
const FLY = 0.6;

// reads by the first reader: cells 0..4, 5..7, 8..9; then the replay from -1
const recv1 = tChunk;
const recv2 = tRecv1;
const recv3 = tAsk2 + 0.5;
const firstRead = (i: number) => (i < 5 ? recv1 : i < 8 ? recv2 : recv3);
const rewindAt = tMinus + 0.4;
const replayAt = (i: number) => tReplays + 0.25 + 0.17 * i;

interface Key {
  at: number;
  to: number;
  dur: number;
}
/** a value that moves through keyed positions */
function track(T: number, start: number, keys: Key[]): { v: number; hop: number } {
  let v = start;
  let hop = 0;
  for (const k of keys) {
    if (T < k.at) break;
    const u = clamp01((T - k.at) / k.dur);
    v = lerp(v, k.to, ease.move(u));
    if (u < 1) hop = Math.sin(Math.PI * u);
    if (u >= 1) v = k.to;
  }
  return { v, hop };
}
const flag1Keys: Key[] = [
  { at: tSave1, to: 8, dur: 0.4 },
  { at: tAsk2 + 1.1, to: 10, dur: 0.4 },
  { at: rewindAt, to: 0, dur: 0.8 },
  ...Array.from({ length: 10 }, (_, i) => ({ at: replayAt(i), to: i + 1, dur: 0.15 })),
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Clock({ x, y, r, turn, opacity }: { x: number; y: number; r: number; turn: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const a = turn * Math.PI * 2 - Math.PI / 2;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={SOFT} strokeWidth={3} />
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.75} y2={y + Math.sin(a) * r * 0.75} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x} y2={y - r * 0.5} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── the opening: chapter 1's last frame, stripped ──
  const stripU = win(T, tStrip, 0.7, ease.move);
  const morph = win(T, tStrip + 0.4, 1.2, ease.move);
  const oldOp = 1 - stripU;
  const urlType = clamp01((T - (tStrip + 1.3)) / 1.6);
  const toHome = win(T, voice.end(0) + 0.15, 1.0, ease.move);
  const urlSize = lerp(URL_BIG.size, URL_HOME.size, toHome);
  const urlW = URL_TEXT.length * urlSize * 0.6 + 58;
  const urlCx = lerp(URL_BIG.cx, URL_HOME.x + urlW / 2, toHome);
  const urlCy = lerp(URL_BIG.cy, URL_HOME.cy, toHome);
  // the tape body shrinking into the tag
  const bigW = URL_TEXT.length * URL_BIG.size * 0.6 + 58;
  const bodyL = lerp(G1.x0, URL_BIG.cx - bigW / 2, morph);
  const bodyR = lerp(cellX(G1, 14), URL_BIG.cx + bigW / 2, morph);
  const bodyT = lerp(G1.y - 16, URL_BIG.cy - (URL_BIG.size + 24) / 2, morph);
  const bodyB = lerp(G1.y + G1.h + 16, URL_BIG.cy + (URL_BIG.size + 24) / 2, morph);
  const shellOp = T < tStrip + 1.7 ? 1 : 1 - win(T, tStrip + 1.6, 0.3);
  const urlOp = win(T, tStrip + 1.5, 0.3);

  // line 0 furniture
  const brokerOp = span(T, tBroker, voice.end(0) + 0.1, 0.4, 0.5);
  const socketOp = span(T, tSocket, voice.end(0) + 0.1, 0.4, 0.5);
  const webOp = span(T, tWeb - 0.1, voice.end(0) + 0.2, 0.5, 0.5);
  const webPkt = clamp01((T - tWeb) / 1.0);

  // writer, reader
  const writerOp = win(T, voice.end(0) + 0.6, 0.6);
  const readerOp = span(T, voice.at(5), tSkip, 0.6, 0.5);
  const readerDark = win(T, tStop, 0.4) * (1 - win(T, tMinus - 0.1, 0.4));
  const newReaderOp = win(T, tNow - 0.3, 0.6, ease.pop);

  // tape
  const unroll = win(T, tEmpty, 1.1, ease.draw);
  const n = T >= land[10] - 0.6 ? 11 : 10;
  const tapeRight = lerp(G.x0, cellX(G, 10), unroll) + (n === 11 ? win(T, land[10] - 0.6, 0.5) * G.w : 0);
  const written = countBy(T, land);
  const dimOld = win(T, tSkip, 0.6) * (1 - win(T, voice.at(9), 0.6));
  const locks = (i: number) => win(T, tImmutable - 0.3 + i * 0.07, 0.35, ease.pop);

  const lit1 = (i: number) => {
    if (T >= firstRead(i) && T < rewindAt) return 1;
    if (T >= replayAt(i) && T < tSkip) return 1;
    return 0;
  };
  const cells: CellLook[] = MESSAGES.map((w, i) => {
    const fill = win(T, land[i], 0.25);
    const appear = i < 10 ? clamp01((tapeRight - cellX(G, i)) / G.w) : win(T, land[10] - 0.6, 0.5);
    let lit = lit1(i) * (1 - win(T, tSkip, 0.5));
    if (i === 10) lit = win(T, land[10], 0.3);
    return { word: w, num: i, fill, lit, litColor: READER_LIT, opacity: appear, dy: -10 * (1 - fill), dim: i < 10 ? dimOld : 0 };
  });

  // next-offset chip (the writer's)
  const chipOp = span(T, tNextOff - 0.1, tSave + 0.9, 0.4, 0.4);
  const chipGrow = win(T, tOpaque, 0.8, ease.move) * (1 - win(T, tSave, 0.9, ease.move));
  const tailB = Math.min(10, written);
  const cursorX = (() => {
    // slide with each landing
    const lastLand = land[Math.max(0, written - 1)];
    const prev = Math.max(0, tailB - 1);
    const u = written > 0 ? win(T, lastLand, 0.3, ease.move) : 1;
    return lerp(bx(prev), bx(tailB), u);
  })();
  const chipText = `Stream-Next-Offset: ${token(tailB)}`;
  const chipW = chipText.length * 22 * 0.6 + 26;
  const chipX = Math.max(60 + chipW / 2, Math.min(1220 - chipW / 2, cursorX));
  const endsLbl = span(T, tExact - 0.1, voice.end(3) + 0.5);
  const fwdLbl = span(T, tForward, voice.at(4) + 0.5);
  const saveLbl = span(T, tSave, voice.at(5) + 1.2);

  // reader flag
  const flag1In = win(T, tNextAsk, 0.5, ease.pop) * (1 - win(T, tSkip, 0.5));
  const f1 = track(T, 5, flag1Keys);
  const flag1X = bx(f1.v);
  const rewinding = T >= rewindAt && T < rewindAt + 0.8;
  const flag1Text = rewinding || (T >= tMinus && T < rewindAt) ? 'offset -1' : `offset ${Math.round(f1.v)}`;
  // newcomer's flag: vaults to the tail, then follows the new cell
  const vaultU = clamp01((T - tVault) / 1.0);
  const newFlagB = T < land[10] + 0.3 ? 10 : 10 + win(T, land[10] + 0.3, 0.4, ease.move);
  const [nfx, nfy] = arc(READER_C.cx - 40, READER_C.cy + 40, bx(10), RAIL, 160, ease.move(vaultU));
  const newFlagX = vaultU < 1 ? nfx : bx(newFlagB);
  const newFlagLift = vaultU < 1 ? RAIL - nfy : Math.sin(Math.PI * clamp01((T - land[10] - 0.3) / 0.4)) * 14;

  // labels
  const emptyLbl = span(T, tEmpty, voice.end(1) + 0.6);
  const createdOp = span(T, tCreated, voice.end(1) + 0.5, 0.35, 0.5);
  const endLbl = span(T, tAtEnd, voice.end(2) + 0.6);
  const zeroLbl = span(T, tZero - 0.1, voice.at(3) + 2.2);
  const chunkLbl = span(T, tReturns, tNextAsk - 0.2, 0.4, 0.4);
  const loopOp = span(T, tLoop, voice.end(6) + 0.6);
  const cacheLbl = span(T, tCache - 0.1, voice.end(6) + 0.6);
  const keptLbl = span(T, tKept, voice.end(7) + 0.4);
  const minusLbl = span(T, tMinus, voice.end(7) + 0.4);
  const dropLbl = span(T, tDrop, voice.end(7) + 0.4);
  const idleLbl = span(T, tIdle - 0.1, voice.end(7) + 0.4);
  const skipLbl = span(T, tSkip, voice.end(8) + 0.5);
  const futureLbl = span(T, tFuture, voice.end(8) + 0.6);
  const neverLbl = win(T, tNever, 0.5);
  const citeLbl = win(T, tCite - 0.1, 0.5);
  const exampleOp = win(T, tStrip + 1.6, 0.5);

  // little loop words in the label row
  const loopWords = ['ask', 'receive', 'save', 'ask again'];
  const loopTimes = [tAsk1, tRecv1, tSave1, tAsk2];
  const loopAt = countBy(T, loopTimes) - 1;

  // the request packets (GET) from the reader
  const gets: { at: number; to: number; text: string }[] = [
    { at: tGet, to: 0, text: 'GET' },
    { at: tAsk1, to: 5, text: 'GET' },
    { at: tAsk2, to: 8, text: 'GET' },
  ];
  // chunks flying up to the reader
  const chunks: { at: number; from: number; to: number }[] = [
    { at: recv1 + 0.2, from: 0, to: 5 },
    { at: recv2 + 0.1, from: 5, to: 8 },
    { at: recv3 + 0.1, from: 8, to: 10 },
  ];

  const sheen = ((T * 0.16) % 1.4) - 0.2;
  const tapeOn = unroll > 0.001;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── opening: chapter 1's tape, stripped down to its address ── */}
      {T < tStrip + 2.2 && (
        <g>
          {oldOp > 0.01 && (
            <g opacity={oldOp}>
              <Actor cx={155} cy={110} w={190} h={74} name="model" glyph="model" color={WRITER} uid={UID} size={28} scale={1 - 0.3 * stripU} />
              <Actor cx={1078} cy={110} w={236} h={74} name="browser tab" glyph="browser" color={READER} uid={UID} size={26} scale={1 - 0.3 * stripU} />
              <Flag x={cellX(G1, 14)} baseY={G1.y - 16} h={84} text="offset 14" uid={UID} side="left" size={24} />
              <g transform={`translate(0 ${30 * stripU})`}>
                <Padlock x={232} y={LABEL_Y - 4} s={1.4} color={TAPE_PALE} />
                <Txt x={258} y={LABEL_Y - 2} size={34} weight={700} anchor="start">
                  durable
                </Txt>
                <LinkIcon x={548} y={LABEL_Y - 2} s={1.3} />
                <Txt x={576} y={LABEL_Y - 2} size={34} weight={700} anchor="start">
                  addressable
                </Txt>
                <Rewind x={888} y={LABEL_Y - 2} s={1.1} />
                <Txt x={914} y={LABEL_Y - 2} size={34} weight={700} anchor="start">
                  replayable
                </Txt>
              </g>
              {[0, 1, 2].map((k) => {
                const y = 238 - k * 40 - 30 * stripU * (k + 1);
                const w = 640 - k * 60;
                return <rect key={k} x={640 - w / 2} y={y} width={w} height={32} rx={9} fill={rgba(TAPE_LIT, 0.16 + 0.08 * k)} stroke={rgba(TAPE_PALE, 0.75)} strokeWidth={1.8} />;
              })}
              <Txt x={640} y={174 - 60 * stripU} size={26} weight={700}>
                everything else is built on this
              </Txt>
            </g>
          )}
          {shellOp > 0.01 && (
            <rect x={bodyL} y={bodyT} width={bodyR - bodyL} height={bodyB - bodyT} rx={lerp(8, 12, morph)} fill={`url(#${UID}-body)`} stroke={TAPE_LIT} strokeWidth={lerp(1.5, 2.5, morph)} opacity={shellOp} />
          )}
          {/* the old cells, vanishing from both ends inward */}
          {ANSWER.map((w, i) => {
            const order = Math.min(i, 13 - i);
            const op = 1 - win(T, tStrip + 0.05 + order * 0.07, 0.3);
            return op > 0.01 ? <Cell key={i} g={G1} i={i} uid={UID} c={{ fill: 1, opacity: op, lit: 0.3 }} /> : null;
          })}
          <TapeText
            g={G1}
            cells={ANSWER.map((w, i) => ({ word: w, num: i, fill: 1, opacity: 1 - win(T, tStrip + 0.05 + Math.min(i, 13 - i) * 0.07, 0.3) }))}
          />
        </g>
      )}

      {/* the address */}
      {urlOp > 0.01 && (
        <g opacity={urlOp}>
          {toHome < 0.999 ? (
            <g>
              <ellipse cx={urlCx} cy={urlCy} rx={urlW * 0.62} ry={150 * (1 - toHome) + 30} fill={`url(#${UID}-glow)`} opacity={1 - toHome} />
              <rect x={urlCx - urlW / 2} y={urlCy - (urlSize + 24) / 2} width={urlW} height={urlSize + 24} rx={12} fill="#0a2036" stroke={TAPE_LIT} strokeWidth={2.5} />
              <LinkIcon x={urlCx - urlW / 2 + 26} y={urlCy} s={urlSize / 24} />
              <Txt x={urlCx - urlW / 2 + 48 * (urlSize / 26)} y={urlCy + 1} size={urlSize} weight={600} font={mono} color={TAPE_PALE} anchor="start">
                {URL_TEXT.slice(0, Math.round(URL_TEXT.length * urlType))}
              </Txt>
              {urlType < 1 && (
                <rect x={urlCx - urlW / 2 + 48 * (urlSize / 26) + Math.round(URL_TEXT.length * urlType) * urlSize * 0.6 + 2} y={urlCy - urlSize * 0.45} width={3} height={urlSize * 0.9} fill={TAPE_PALE} opacity={Math.sin(T * 9) > 0 ? 1 : 0.2} />
              )}
            </g>
          ) : (
            <UrlTag x={URL_HOME.x} y={URL_HOME.cy} text={URL_TEXT} size={URL_HOME.size} />
          )}
        </g>
      )}
      <Txt x={URL_BIG.cx} y={URL_BIG.cy - 64} size={32} weight={700} color={INK} opacity={span(T, Math.min(tUrlSaid - 0.2, tStrip + 1.9), voice.end(0) + 0.1, 0.4, 0.4)}>
        a stream is just a URL
      </Txt>
      <Example x={URL_BIG.cx} y={URL_BIG.cy + 54} opacity={exampleOp * (1 - toHome)}>
        an example address
      </Example>
      <Example x={1190} y={530} anchor="end" opacity={toHome * exampleOp}>
        {written > 0 ? 'example address and messages, made-up' : 'an example address'}
      </Example>

      {/* no broker, no special socket */}
      {brokerOp > 0.01 && (
        <g opacity={brokerOp}>
          <Txt x={420} y={340} size={30} color={SOFT}>
            broker to install
          </Txt>
          <Strike x={420} y={340} w={250} draw={win(T, tInstall, 0.4)} />
        </g>
      )}
      {socketOp > 0.01 && (
        <g opacity={socketOp}>
          <Txt x={870} y={340} size={30} color={SOFT}>
            special socket protocol
          </Txt>
          <Strike x={870} y={340} w={340} draw={win(T, tProtocol, 0.4)} />
        </g>
      )}
      {webOp > 0.01 && (
        <g opacity={webOp}>
          <Actor cx={260} cy={448} w={210} h={72} name="browser" glyph="browser" color={READER} uid={UID} size={28} />
          <Actor cx={1020} cy={448} w={200} h={72} name="server" glyph="server" color={TAPE_LIT} uid={UID} size={28} />
          <line x1={365} x2={920} y1={448} y2={448} stroke={TAPE_PALE} strokeWidth={3} />
          <Txt x={642} y={414} size={26} color={TAPE_PALE}>
            a web request
          </Txt>
          <circle cx={lerp(372, 912, ease.move(webPkt))} cy={448} r={8} fill={INK} />
        </g>
      )}

      {/* ── the tape ── */}
      {tapeOn && (
        <g>
          <TapeBody g={G} from={G.x0} to={Math.max(G.x0 + 1, tapeRight)} uid={UID} glow={0.55 + 0.12 * Math.sin(T * 0.7)} />
          {sheen > -0.1 && sheen < 1.1 && tapeRight > G.x0 + 100 && (
            <rect x={Math.max(G.x0, lerp(G.x0, tapeRight, sheen) - 40)} y={RAIL} width={Math.max(0, Math.min(tapeRight, lerp(G.x0, tapeRight, sheen) + 40) - Math.max(G.x0, lerp(G.x0, tapeRight, sheen) - 40))} height={G.h + 32} fill="rgba(160,205,255,0.07)" />
          )}
          {cells.map((c, i) => (
            <Cell key={i} g={G} i={i} uid={UID} c={c} />
          ))}
          <TapeText g={G} cells={cells} wordSize={24} />
          {/* padlocks */}
          {cells.map((c, i) => {
            const l = i === 3 ? Math.max(locks(i), win(T, tNever + 0.25, 0.3, ease.pop)) : locks(i);
            return l > 0.01 ? <Padlock key={i} x={cellX(G, i) + G.w - 20} y={G.y + 18} s={0.75 * l} color={SOFT} opacity={l} /> : null;
          })}
        </g>
      )}

      {/* PUT and its 201 */}
      {T > tPut && T < tPut + 1.2 && (() => {
        const u = clamp01((T - tPut) / 1.0);
        const [x, y] = arc(WRITER_C.cx, WRITER_C.cy + 40, 520, URL_HOME.cy, 40, ease.move(u));
        return <Packet x={x} y={y} text="PUT" color={WRITER} size={24} opacity={1 - clamp01((u - 0.85) / 0.15)} />;
      })()}
      {createdOp > 0.01 && (() => {
        const u = win(T, tCreated, 0.7, ease.move);
        return <Packet x={lerp(560, 400, u)} y={lerp(URL_HOME.cy, WRITER_C.cy, u)} text="201 Created" color={GOOD} size={24} opacity={createdOp} />;
      })()}

      {/* POSTs flying in */}
      {land.map((lt, i) => {
        if (i === 1) return null;
        const u = clamp01((T - (lt - FLY)) / FLY);
        if (u <= 0 || u >= 1) return null;
        const [x, y] = arc(WRITER_C.cx + 30, WRITER_C.cy + 44, cellCX(G, i), G.y + G.h / 2, 90, ease.move(u));
        return <Packet key={i} x={x} y={y} text={i === 0 ? 'POST hello' : MESSAGES[i]} color={WRITER} size={22} />;
      })}
      {/* plan? tries the middle, then the start, then lands at the end */}
      {T > tInserted - 0.6 && T < land[1] && (() => {
        const path: [number, number, number][] = [
          [tInserted - 0.6, cellCX(G, 5), G.y - 40],
          [tInserted, cellCX(G, 5), G.y - 4],
          [tInserted + 0.35, cellCX(G, 5), G.y - 46],
          [tOverwritten, cellCX(G, 0), G.y - 4],
          [tOverwritten + 0.35, cellCX(G, 0), G.y - 46],
          [land[1] - 0.2, cellCX(G, 1), G.y - 40],
          [land[1], cellCX(G, 1), G.y + G.h / 2],
        ];
        let x = WRITER_C.cx;
        let y = WRITER_C.cy + 40;
        let k = 0;
        while (k < path.length && T >= path[k][0]) {
          x = path[k][1];
          y = path[k][2];
          k++;
        }
        if (k < path.length) {
          const [t1, x1, y1] = path[k];
          const t0 = k > 0 ? path[k - 1][0] : tInserted - 1.2;
          const u = ease.move(clamp01((T - t0) / (t1 - t0)));
          x = lerp(x, x1, u);
          y = lerp(y, y1, u);
        }
        const hit = blip(T, tInserted, 0.6) + blip(T, tOverwritten + 0.05, 0.6);
        return (
          <g>
            <Packet x={x} y={y} text="POST plan?" color={WRITER} size={22} />
            {hit > 0.01 && <Txt x={x} y={G.y - 86} size={30} weight={800} color={BAD} opacity={hit}>✕</Txt>}
          </g>
        );
      })()}

      {/* the next-offset cursor and its chip */}
      {chipOp > 0.01 && (
        <g opacity={chipOp}>
          <line x1={cursorX} x2={cursorX} y1={RAIL - 6} y2={G.y + G.h + 22} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <circle cx={cursorX} cy={RAIL - 10} r={6} fill={INK} />
          {chipGrow < 0.02 ? (
            <g>
              <line x1={cursorX} x2={chipX} y1={G.y + G.h + 22} y2={LABEL_Y - 18} stroke={rgba(INK, 0.6)} strokeWidth={2} />
              <Packet x={chipX} y={LABEL_Y} text={chipText} color={TAPE_PALE} size={22} />
            </g>
          ) : (
            <g>
              {(() => {
                const cx = lerp(chipX, 945, chipGrow);
                const cy = lerp(LABEL_Y, 150, chipGrow);
                const w = lerp(chipW, 520, chipGrow);
                const h = lerp(38, 180, chipGrow);
                const crack = blip(T, tParse, 1.1);
                const mathOp = blip(T, tMath, 1.3);
                return (
                  <g>
                    <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={lerp(19, 18, chipGrow)} fill="#0b1c30" stroke={TAPE_PALE} strokeWidth={2.5} />
                    <g opacity={clamp01((chipGrow - 0.6) / 0.4)}>
                      <Txt x={cx} y={cy - 62} size={28} weight={700} color={INK}>
                        opaque = don't open it
                      </Txt>
                      {crack < 0.01 ? (
                        <Txt x={cx} y={cy - 6} size={48} weight={800} font={mono} color={FLAG_LIT}>
                          {token(10)}
                        </Txt>
                      ) : (
                        <g>
                          {['01JQ', 'XK5V', '0A'].map((p, k) => (
                            <Txt key={k} x={cx - 130 + [0, 116, 216][k] + (k - 1) * 26 * crack + 58} y={cy - 6} size={48} weight={800} font={mono} color={FLAG_LIT} anchor="middle">
                              {p}
                            </Txt>
                          ))}
                          <Txt x={cx} y={cy + 30} size={34} weight={800} color={BAD} opacity={crack}>
                            ✕
                          </Txt>
                        </g>
                      )}
                      {mathOp > 0.01 && (
                        <g opacity={mathOp}>
                          <Txt x={cx + 196} y={cy - 6} size={36} weight={800} color={SOFT} font={mono}>
                            +1
                          </Txt>
                          <Strike x={cx + 196} y={cy - 6} w={60} draw={clamp01((T - tMath - 0.2) / 0.3)} />
                        </g>
                      )}
                      <Txt x={cx} y={cy + 56} size={22} weight={600} font={mono} color={TAPE_PALE}>
                        0000000000000000_0000000000000000
                      </Txt>
                    </g>
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}
      <Txt x={Math.max(240, Math.min(1040, cursorX))} y={ABOVE_Y - 6} size={26} color={INK} opacity={endsLbl}>
        where the tape ends now
      </Txt>
      <Txt x={G.x0} y={LABEL_Y} size={26} color={INK} anchor="start" opacity={fwdLbl}>
        only moves forward →
      </Txt>
      <Txt x={Math.max(240, Math.min(1040, cursorX))} y={ABOVE_Y - 6} size={26} color={FLAG_LIT} opacity={saveLbl}>
        save it, hand it back
      </Txt>

      {/* line 1-2 labels */}
      <Txt x={640} y={LABEL_Y} size={28} color={TAPE_PALE} opacity={emptyLbl}>
        an empty tape
      </Txt>
      <Txt x={1190} y={LABEL_Y} size={26} color={TAPE_PALE} anchor="end" opacity={endLbl}>
        added at the end →
      </Txt>
      <Txt x={cellCX(G, 0) - 10} y={LABEL_Y} size={26} color={INK} anchor="start" opacity={zeroLbl}>
        ↑ first message: position 0
      </Txt>

      {/* GET packets and chunks */}
      {gets.map((g, k) => {
        const u = clamp01((T - g.at) / 0.5);
        if (T < g.at || u >= 1) return null;
        const [x, y] = arc(READER_C.cx - 40, READER_C.cy + 40, bx(g.to) + 30, RAIL - 30, 40, ease.move(u));
        return <Packet key={k} x={x} y={y} text={k > 0 && T > tLoop ? 'GET · cacheable' : g.text} color={READER_LIT} size={22} />;
      })}
      {chunks.map((c, k) => {
        const u = clamp01((T - c.at) / 0.9);
        if (T < c.at || u >= 1) return null;
        return (
          <g key={k} opacity={1 - clamp01((u - 0.8) / 0.2)}>
            {Array.from({ length: c.to - c.from }, (_, j) => {
              const i = c.from + j;
              const [x, y] = arc(cellCX(G, i), G.y, READER_C.cx - 40 + j * 12, READER_C.cy + 30, 40, ease.move(clamp01(u * 1.1 - j * 0.03)));
              return <rect key={i} x={x - 16} y={y - 16} width={32} height={32} rx={6} fill={`url(#${UID}-cell)`} stroke={READER_LIT} strokeWidth={2} />;
            })}
          </g>
        );
      })}
      {chunkLbl > 0.01 && (
        <g opacity={chunkLbl}>
          <path d={`M ${bx(0) + 6} ${RAIL - 4} V ${RAIL - 16} H ${bx(5) - 6} V ${RAIL - 4}`} fill="none" stroke={READER_LIT} strokeWidth={3} />
          <Txt x={(bx(0) + bx(5)) / 2} y={RAIL - 40} size={26} color={READER_LIT}>
            a chunk: cells 0–4
          </Txt>
        </g>
      )}

      {/* the reader and its flag */}
      <Actor cx={READER_C.cx} cy={READER_C.cy} w={READER_C.w} h={READER_C.h} name="reader" glyph="reader" color={READER} uid={UID} size={28} opacity={readerOp} dark={readerDark * 0.85} />
      {flag1In > 0.01 && (
        <g>
          <Flag x={flag1X} baseY={RAIL} h={FLAG_H} lift={f1.hop * 14} text={flag1Text} uid={UID} side="left" size={24} opacity={flag1In} glow={0.35} />
          {rewinding && <Rewind x={flag1X - 40} y={RAIL - FLAG_H - 44} s={1.2} />}
        </g>
      )}
      <Txt x={640} y={LABEL_Y} size={26} color={FLAG_LIT} opacity={span(T, tNextAsk, tLoop, 0.4, 0.4)}>
        next offset: 5
      </Txt>

      {/* the little loop */}
      {loopOp > 0.01 && (
        <g opacity={loopOp}>
          {loopWords.map((w, k) => {
            const on = win(T, loopTimes[k] - 0.1, 0.35) * (loopAt === k ? 1 : 0.6);
            const x = [330, 520, 720, 910][k];
            return (
              <g key={k}>
                <Txt x={x} y={LABEL_Y} size={30} weight={700} color={loopAt === k ? FLAG_LIT : INK} opacity={on}>
                  {w}
                </Txt>
                {k < 3 && on > 0.01 && (
                  <Txt x={x + [95, 100, 95][k]} y={LABEL_Y} size={26} color={DIM} opacity={win(T, loopTimes[k + 1] - 0.1, 0.35)}>
                    →
                  </Txt>
                )}
              </g>
            );
          })}
        </g>
      )}
      <Txt x={640} y={ABOVE_Y - 6} size={26} color={READER_LIT} opacity={cacheLbl}>
        plain, cacheable web requests
      </Txt>
      {T > tClimb && T < tClimb + 1.4 && (
        <Txt x={bx(10) - 90} y={RAIL - FLAG_H - 34} size={24} color={FLAG_LIT} opacity={blip(T, tClimb, 1.4)}>
          playhead
        </Txt>
      )}

      {/* stop, rewind, retention */}
      <Txt x={1190} y={LABEL_Y} size={26} color={SOFT} anchor="end" opacity={keptLbl}>
        while the stream is kept
      </Txt>
      <Txt x={G.x0} y={LABEL_Y} size={26} color={FLAG_LIT} anchor="start" opacity={minusLbl}>
        offset -1 = from the very beginning
      </Txt>
      {dropLbl > 0.01 && (
        <g opacity={dropLbl}>
          <rect x={bx(0) - 4} y={G.y - 2} width={2 * G.w + 8} height={G.h + 4} rx={10} fill="rgba(120,130,150,0.18)" stroke={GREY} strokeWidth={2.5} strokeDasharray="9 7" />
          <Txt x={G.x0} y={ABOVE_Y - 6} size={26} color={SOFT} anchor="start">
            old data may be dropped: 410 Gone
          </Txt>
        </g>
      )}
      {idleLbl > 0.01 && (
        <g opacity={idleLbl}>
          <Clock x={530} y={110} r={20} turn={(T - tIdle) * 0.5} opacity={1} />
          <Txt x={562} y={110} size={26} color={SOFT} anchor="start">
            an idle stream can expire
          </Txt>
        </g>
      )}

      {/* now */}
      <Actor cx={READER_C.cx} cy={READER_C.cy} w={READER_C.w + 30} h={READER_C.h} name="new reader" glyph="reader" color={READER} uid={UID} size={26} opacity={newReaderOp} scale={0.6 + 0.4 * newReaderOp} />
      {newReaderOp > 0.01 && T > tNow && (
        <Flag x={newFlagX} baseY={RAIL} h={FLAG_H} lift={newFlagLift} text="now" uid={UID} side="left" size={26} opacity={win(T, tNow, 0.4)} glow={0.4} />
      )}
      <Txt x={640} y={LABEL_Y} size={28} color={SOFT} opacity={skipLbl}>
        skips the history
      </Txt>
      <Txt x={1190} y={LABEL_Y + 0} size={26} color={READER_LIT} anchor="end" opacity={futureLbl * (1 - skipLbl * 0)}>
        only future appends
      </Txt>

      {/* never changes */}
      {T > tNever - 0.8 && T < tNever + 1.2 && (() => {
        const u = clamp01((T - (tNever - 0.8)) / 0.8);
        const back = clamp01((T - tNever) / 0.4);
        const [x, y] = arc(WRITER_C.cx + 30, WRITER_C.cy + 44, cellCX(G, 3), G.y - 10, 60, ease.move(u));
        return <Packet x={x} y={y - 60 * back} text="new bytes?" color={BAD} size={22} opacity={1 - clamp01((T - tNever - 0.6) / 0.5)} />;
      })()}
      <Txt x={640} y={ABOVE_Y - 6} size={28} weight={700} color={INK} opacity={neverLbl}>
        bytes at an offset never change
      </Txt>
      <Txt x={cellCX(G, 3) - 10} y={LABEL_Y} size={26} color={TAPE_PALE} anchor="start" opacity={citeLbl}>
        ↑ cell 3 = {token(3)}, unchanged
      </Txt>

      {/* the writer */}
      <Actor cx={WRITER_C.cx} cy={WRITER_C.cy} w={WRITER_C.w} h={WRITER_C.h} name="writer" glyph="producer" color={WRITER} uid={UID} size={28} opacity={writerOp} />
    </g>
  );
}
export const vizScene = () => scene;
