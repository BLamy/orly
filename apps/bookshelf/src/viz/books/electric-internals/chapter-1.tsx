// Electric Internals, chapter 1: a streaming wire snaps and loses what was in flight; it thickens into
// the tape, an append-only strip of cells with offsets, which a reader plays, loses and resumes.
import { interpolateRgb } from 'd3';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BOOK,
  Box,
  CastDefs,
  Cell,
  DIM,
  DrawLine,
  ExampleTag,
  Flag,
  Head,
  MONO,
  PROD,
  PROD_LIT,
  Playhead,
  Pool,
  READ,
  READ_LIT,
  RIGHT,
  Rail,
  Shine,
  Stamp,
  TAPE,
  TAPE_LIT,
  TROUBLE,
  Txt,
  clamp,
  hash,
  lerp,
  smooth,
  stag,
  vis,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-internals-1';

// The tape's geometry.
const X0 = 90;
const PITCH = 100;
const CW = 90;
const CH = 100;
const TY = 280; // top of the cells
const TCY = TY + CH / 2;
const cellX = (i: number) => X0 + i * PITCH;
const edgeX = (i: number) => X0 + i * PITCH - 5; // the line before cell i
const CODES = ['a3', 'b7', 'c1', 'd9', 'e4', 'f2', 'g6', 'h1', 'j5', 'k8', 'm3'];

// The wire of the opening.
const WX0 = 250;
const WX1 = 1030;
const WIRE_GREY = '#9aa6b8';
const wireToRail = interpolateRgb(WIRE_GREY, TAPE);
const DOT_GAP = 0.3;
const DOT_TRAVEL = 2.4;
const DOTS = 40;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);

  const life = ch('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // Line 0: Model, You and the wire.
  const intro = ch('intro', 0);
  tl.tween(intro, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const wire1 = ch('wire1', 0);
  tl.tween(wire1, 1, { at: 0.15, dur: 1.2, ease: ease.draw });
  const phase1 = ch('phase1', 0);
  const snapAt = voice.on(1, 'snaps') - 0.08;
  tl.tween(phase1, snapAt - voice.on(0, 'streaming'), { at: voice.on(0, 'streaming'), dur: snapAt - voice.on(0, 'streaming'), ease: ease.linear });
  const wireWord = ch('wireWord', 0);
  tl.tween(wireWord, 1, { at: voice.on(0, 'wire') - 0.1, dur: 0.4, ease: ease.enter });
  const wireGlow = ch('wireGlow', 0);
  tl.tween(wireGlow, 1, { at: voice.on(0, 'wire') - 0.05, dur: 0.25, ease: ease.enter });
  tl.tween(wireGlow, 0, { at: voice.on(0, 'wire') + 0.3, dur: 0.9, ease: ease.move });

  // Line 1: the tab dies, the wire snaps, what was in flight is gone.
  const youDark = ch('youDark', 0);
  tl.tween(youDark, 1, { at: voice.on(1, 'kill'), dur: 0.5, ease: ease.enter });
  tl.tween(youDark, 0, { at: voice.on(2, 'reconnect'), dur: 0.5, ease: ease.enter });
  const snap = ch('snap', 0);
  tl.tween(snap, 1, { at: snapAt, dur: 0.8, ease: ease.enter });
  const gone = ch('gone', 0);
  tl.tween(gone, 1, { at: voice.on(1, 'flight'), dur: 1.0, ease: ease.move });
  const lost = ch('lost', 0);
  tl.tween(lost, 1, { at: voice.on(1, 'just'), dur: 0.45, ease: ease.pop });
  const lostOut = ch('lostOut', 0);
  tl.tween(lostOut, 1, { at: voice.on(2, 'reconnect'), dur: 0.4, ease: ease.move });

  // Line 2: reconnect, start over, pay twice.
  const wire2 = ch('wire2', 0);
  tl.tween(wire2, 1, { at: voice.on(2, 'reconnect'), dur: 1.0, ease: ease.draw });
  const formAt = voice.on(3, 'stop');
  const phase2 = ch('phase2', 0);
  tl.tween(phase2, formAt - voice.on(2, 'start'), { at: voice.on(2, 'start'), dur: formAt - voice.on(2, 'start'), ease: ease.linear });
  const paid = ch('paid', 0);
  tl.tween(paid, 1, { at: voice.on(2, 'pay'), dur: 0.4, ease: ease.pop });
  tl.tween(paid, 2, { at: voice.on(2, 'again'), dur: 0.4, ease: ease.pop });
  const paidOut = ch('paidOut', 0);
  tl.tween(paidOut, 1, { at: formAt, dur: 0.5, ease: ease.move });

  // Line 3: the wire thickens into the tape. The camera sits close while the tape is short.
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: 640, y: 325, k: 1.25 }, { at: formAt, dur: 1.6, ease: ease.move });
  tl.tween(cam, { x: 640, y: 335, k: 1.12 }, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(6, 'upstream'), dur: 3.8, ease: ease.move });
  const form = ch('form', 0);
  tl.tween(form, 1, { at: formAt, dur: 1.4, ease: ease.move });
  const cells = ch('cells', 0);
  const land = (n: number, at: number) => tl.tween(cells, n, { at, dur: 0.5, ease: ease.enter });
  land(1, voice.on(3, 'wire') + 0.2);
  land(2, voice.on(3, 'appending'));
  land(3, voice.on(3, 'tape'));
  land(4, voice.on(3, 'append-only'));
  const prodLabel = ch('prodLabel', 0);
  tl.tween(prodLabel, 1, { at: voice.on(3, 'appending'), dur: 0.5, ease: ease.move });
  const appendOnly = ch('appendOnly', 0);
  tl.tween(appendOnly, 1, { at: voice.on(3, 'append-only'), dur: 0.5, ease: ease.enter });
  tl.tween(appendOnly, 0, { at: voice.end(3) + 0.2, dur: 0.4, ease: ease.move });
  const url = ch('url', 0);
  tl.tween(url, 1, { at: voice.on(3, 'lives'), dur: 0.6, ease: ease.enter });
  tl.tween(url, 0, { at: voice.end(3) + 0.25, dur: 0.4, ease: ease.move });

  // Line 4: offsets.
  land(5, voice.on(4, 'write'));
  const labels = ch('labels', 0);
  tl.tween(labels, 1, { at: voice.on(4, 'lands'), dur: 1.2, ease: ease.linear });
  const offsetWord = ch('offsetWord', 0);
  tl.tween(offsetWord, 1, { at: voice.on(4, 'offset'), dur: 0.5, ease: ease.enter });
  const opaque = ch('opaque', 0);
  tl.tween(opaque, 1, { at: voice.on(4, 'opaque'), dur: 0.5, ease: ease.enter });
  const sort = ch('sort', 0);
  tl.tween(sort, 1, { at: voice.on(4, 'sort'), dur: 1.1, ease: ease.draw });
  const named = ch('named', 0);
  tl.tween(named, 1, { at: voice.on(4, 'position'), dur: 1.2, ease: ease.linear });
  const l4Out = ch('l4Out', 0);
  tl.tween(l4Out, 1, { at: voice.end(4) + 0.3, dur: 0.4, ease: ease.move });
  const tag = ch('tag', 0);
  tl.tween(tag, 1, { at: voice.on(4, 'offset'), dur: 0.5, ease: ease.enter });

  // Line 5: the reader plays the tape; each read leaves a bookmark.
  const readerOn = ch('readerOn', 0);
  tl.tween(readerOn, 1, { at: voice.on(5, 'readers'), dur: 0.6, ease: ease.enter });
  const ph = ch('ph', 0);
  const phOn = ch('phOn', 0);
  tl.tween(phOn, 1, { at: voice.on(5, 'play'), dur: 0.35, ease: ease.enter });
  const flagB = ch('flagB', 1);
  const flagOn = ch('flagOn', 0);
  tl.tween(flagOn, 1, { at: voice.on(5, 'next'), dur: 0.5, ease: ease.pop });
  tl.tween(ph, 1, { at: voice.on(5, 'which'), dur: 0.5, ease: ease.move });
  tl.tween(flagB, 2, { at: voice.on(5, 'bookmark'), dur: 0.6, ease: ease.move });
  const nextWord = ch('nextWord', 0);
  tl.tween(nextWord, 1, { at: voice.on(5, 'next'), dur: 0.4, ease: ease.enter });
  const bookWord = ch('bookWord', 0);
  tl.tween(bookWord, 1, { at: voice.on(5, 'bookmark'), dur: 0.4, ease: ease.enter });
  tl.tween(nextWord, 0, { at: voice.end(5) + 0.3, dur: 0.4, ease: ease.move });

  // Line 6: the reader dies; the producer keeps appending.
  const readerDark = ch('readerDark', 0);
  tl.tween(readerDark, 1, { at: voice.on(6, 'dies'), dur: 0.5, ease: ease.enter });
  tl.tween(phOn, 0, { at: voice.on(6, 'dies'), dur: 0.4, ease: ease.move });
  land(6, voice.on(6, 'upstream'));
  land(7, voice.on(6, 'keeps'));
  land(8, voice.on(6, 'appending') + 0.6);
  land(9, voice.on(6, 'keeps#2'));
  const growWord = ch('growWord', 0);
  tl.tween(growWord, 1, { at: voice.on(6, 'keeps#2'), dur: 0.5, ease: ease.enter });
  tl.tween(growWord, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });

  // Line 7: back with the bookmark, catch up, ride the live edge.
  tl.tween(readerDark, 0, { at: voice.on(7, 'comes'), dur: 0.4, ease: ease.enter });
  tl.tween(ph, 2, { at: voice.on(7, 'hands'), dur: 0.7, ease: ease.move });
  tl.tween(phOn, 1, { at: voice.on(7, 'hands'), dur: 0.4, ease: ease.enter });
  const flagFlash = ch('flagFlash', 0);
  tl.tween(flagFlash, 1, { at: voice.on(7, 'bookmark') - 0.1, dur: 0.25, ease: ease.enter });
  tl.tween(flagFlash, 0, { at: voice.on(7, 'bookmark') + 0.4, dur: 0.8, ease: ease.move });
  const catchAt = voice.on(7, 'catch');
  tl.tween(ph, 8, { at: catchAt, dur: 1.7, ease: ease.linear });
  tl.tween(flagB, 9, { at: catchAt + 0.15, dur: 1.7, ease: ease.linear });
  const liveAt = voice.on(7, 'live');
  land(10, liveAt - 0.1);
  tl.tween(ph, 9, { at: liveAt, dur: 0.5, ease: ease.move });
  tl.tween(flagB, 10, { at: liveAt + 0.35, dur: 0.5, ease: ease.move });
  const live = ch('live', 0);
  tl.tween(live, 1, { at: liveAt, dur: 0.5, ease: ease.enter });
  const catchWord = ch('catchWord', 0);
  tl.tween(catchWord, 1, { at: catchAt, dur: 0.4, ease: ease.enter });
  tl.tween(catchWord, 0, { at: voice.end(7) + 0.3, dur: 0.4, ease: ease.move });

  // Line 8: the two special offsets.
  tl.tween(flagOn, 0, { at: voice.at(8), dur: 0.4, ease: ease.move });
  tl.tween(live, 0, { at: voice.at(8) + 0.4, dur: 0.5, ease: ease.move });
  const pinA = ch('pinA', 0);
  tl.tween(pinA, 1, { at: voice.on(8, 'minus'), dur: 0.5, ease: ease.pop });
  tl.tween(ph, 0, { at: voice.on(8, 'one'), dur: 0.6, ease: ease.move });
  tl.tween(ph, 9, { at: voice.on(8, 'everything'), dur: 1.45, ease: ease.linear });
  const pinB = ch('pinB', 0);
  tl.tween(pinB, 1, { at: voice.on(8, 'now'), dur: 0.5, ease: ease.pop });
  tl.tween(ph, 10, { at: voice.on(8, 'skip'), dur: 0.55, ease: ease.move });
  land(11, voice.on(8, 'lands') - 0.1);
  const pinsOut = ch('pinsOut', 0);
  tl.tween(pinsOut, 1, { at: voice.end(8) + 0.35, dur: 0.5, ease: ease.move });
  tl.tween(readerOn, 0, { at: voice.end(8) + 0.35, dur: 0.6, ease: ease.move });
  const prodOut = ch('prodOut', 0);
  tl.tween(prodOut, 1, { at: voice.end(8) + 0.35, dur: 0.6, ease: ease.move });

  // Line 9: durable, ordered, resumable, over plain web requests.
  const w1 = ch('w1', 0);
  const w2 = ch('w2', 0);
  const w3 = ch('w3', 0);
  const w4 = ch('w4', 0);
  tl.tween(w1, 1, { at: voice.on(9, 'durable'), dur: 0.4, ease: ease.pop });
  tl.tween(w2, 1, { at: voice.on(9, 'ordered'), dur: 0.4, ease: ease.pop });
  tl.tween(w3, 1, { at: voice.on(9, 'resumable'), dur: 0.4, ease: ease.pop });
  tl.tween(w4, 1, { at: voice.on(9, 'plain'), dur: 0.5, ease: ease.enter });
  const wordsOut = ch('wordsOut', 0);
  tl.tween(wordsOut, 1, { at: voice.end(9) + 0.4, dur: 0.5, ease: ease.move });

  // Line 10: three things the tape can carry.
  const codesOut = ch('codesOut', 0);
  tl.tween(codesOut, 1, { at: voice.at(10), dur: 0.6, ease: ease.move });
  const ic1 = ch('ic1', 0);
  const ic2 = ch('ic2', 0);
  const ic3 = ch('ic3', 0);
  tl.tween(ic1, 1, { at: voice.on(10, 'model'), dur: 0.7, ease: ease.enter });
  tl.tween(ic2, 1, { at: voice.on(10, 'database'), dur: 0.7, ease: ease.enter });
  tl.tween(ic3, 1, { at: voice.on(10, 'shared'), dur: 0.7, ease: ease.enter });
  const icOut = ch('icOut', 0);
  tl.tween(icOut, 1, { at: voice.at(11), dur: 0.45, ease: ease.move });

  // Line 11: four blocks, one tape.
  const blocks = ch('blocks', 0);
  tl.tween(blocks, 1, { at: voice.on(11, 'four'), dur: 1.1, ease: ease.linear });
  const oneTape = ch('oneTape', 0);
  tl.tween(oneTape, 1, { at: voice.on(11, 'one'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    cam,
    life, intro, wire1, phase1, wireGlow, youDark, snap, gone, lost, lostOut, wire2, phase2, paid, paidOut,
    form, cells, prodLabel, appendOnly, url, labels, offsetWord, opaque, sort, named, l4Out, tag,
    readerOn, ph, phOn, flagB, flagOn, nextWord, bookWord, readerDark, growWord, flagFlash, live, catchWord,
    pinA, pinB, pinsOut, prodOut, w1, w2, w3, w4, wordsOut, ic1, ic2, ic3, icOut, blocks, oneTape, codesOut, wireWord,
  };
}
const scene = buildScene();

/** The flowing words on the wire. */
function WireDots({ phase, cut, fall, fade }: { phase: number; cut: boolean; fall: number; fade: number }) {
  if (fade >= 0.99 || phase <= 0) return null;
  const out: JSX.Element[] = [];
  for (let i = 0; i < DOTS; i++) {
    const u = (phase - i * DOT_GAP) / DOT_TRAVEL;
    if (u < 0 || u > 1) continue;
    const w = 16 + hash(i, 3) * 26;
    let x = lerp(WX0 + 10, WX1 - 10 - w, u);
    let y = TCY - 6;
    if (cut) {
      const right = x > 640;
      x += (right ? 1 : -1) * fall * 18;
      y += fall * (24 + hash(i, 9) * 50);
    }
    out.push(<rect key={i} x={x} y={y} width={w} height={12} rx={6} fill={i % 5 === 0 ? PROD_LIT : '#e8eef8'} />);
  }
  return <g opacity={1 - fade}>{out}</g>;
}

function Coin({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.01) return null;
  const k = 0.4 + 0.6 * clamp(p);
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={clamp(p * 2)}>
      <circle r={26} fill="#3a1820" stroke={TROUBLE} strokeWidth={5} />
      <circle r={15} fill="none" stroke={TROUBLE} strokeWidth={3} opacity={0.7} />
    </g>
  );
}

function Icon({ kind, x, y, p, out }: { kind: 0 | 1 | 2; x: number; y: number; p: number; out: number }) {
  const o = vis(p * 1.4, out);
  if (o <= 0.01) return null;
  const dy = (1 - smooth(p)) * 50;
  const names = ['a model response', 'a database', 'a shared filesystem'];
  let art: JSX.Element;
  if (kind === 0) {
    art = (
      <g>
        <rect x={-70} y={-38} width={140} height={76} rx={20} fill="#132033" stroke={TAPE_LIT} strokeWidth={3} />
        {[0, 1].map((r) =>
          [0, 1, 2].map((c) => (
            <rect key={`${r}${c}`} x={-52 + c * 36 + (r ? 8 : 0)} y={-18 + r * 24} width={28 - (c === 2 && r ? 12 : 0)} height={10} rx={5} fill={c === 0 && r === 0 ? PROD_LIT : '#e8eef8'} />
          )),
        )}
      </g>
    );
  } else if (kind === 1) {
    art = (
      <g>
        <rect x={-70} y={-40} width={140} height={80} rx={10} fill="#132033" stroke={TAPE_LIT} strokeWidth={3} />
        <rect x={-70} y={-40} width={140} height={22} rx={10} fill={TAPE} />
        {[0, 1, 2].map((r) => (
          <line key={r} x1={-70} x2={70} y1={-18 + r * 19.5} y2={-18 + r * 19.5} stroke={TAPE_LIT} strokeWidth={2} opacity={0.6} />
        ))}
        <line x1={-20} x2={-20} y1={-40} y2={40} stroke={TAPE_LIT} strokeWidth={2} opacity={0.6} />
      </g>
    );
  } else {
    art = (
      <g>
        <path d="M-70 -34h46l12 12h82v62h-140z" fill="#132033" stroke={TAPE_LIT} strokeWidth={3} strokeLinejoin="round" />
        <path d="M-70 -14h140v54h-140z" fill={TAPE} opacity={0.75} />
      </g>
    );
  }
  return (
    <g opacity={o} transform={`translate(0,${dy})`}>
      <g transform={`translate(${x},${y})`}>{art}</g>
      <Txt x={x} y={y + 82} size={28}>
        {names[kind]}
      </Txt>
      <line x1={x} y1={y + 96} x2={x} y2={TY - 8} stroke={TAPE_LIT} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const T = life * voice.duration;
  const pulse = 0.5 + 0.5 * Math.sin(T * 2.6);

  const intro = s.get(S.intro);
  const form = s.get(S.form);
  const cells = s.get(S.cells);
  const snap = s.get(S.snap);
  const wire2 = s.get(S.wire2);
  const youDark = s.get(S.youDark);
  const readerOn = s.get(S.readerOn);
  const readerDark = s.get(S.readerDark);
  const ph = s.get(S.ph);
  const phOn = s.get(S.phOn);
  const flagB = s.get(S.flagB);
  const flagOn = s.get(S.flagOn);
  const live = s.get(S.live);
  const prodOut = s.get(S.prodOut);

  // The tape stays centred while it is short, and slides left as it grows.
  const off = form > 0 ? ((11 - cells) * PITCH) / 2 : 0;
  const cX = (i: number) => cellX(i) + off;
  const eX = (i: number) => edgeX(i) + off;
  // The head: just past the newest cell.
  const headX = form > 0 ? eX(cells) + 2 : WX1;
  const fullCells = Math.ceil(cells - 0.001);

  // --- the wire / rail -----------------------------------------------------
  const railX0 = lerp(WX0, X0 - 16 + off, form);
  const railX1 = lerp(WX1, headX + 24, form);
  const railH = lerp(5, CH + 30, form);
  const wireColor = wireToRail(form);

  // --- producer (Model) box: from the left to above the head ------------------
  const prodX = lerp(150, clamp(headX - 50, 220, 1150), form);
  const prodY = lerp(TCY, 140, form);
  const prodW = lerp(180, 170, form);
  const prodH = lerp(110, 80, form);
  const prodLabel = s.get(S.prodLabel);

  // --- reader box ------------------------------------------------------------
  const readX = clamp(cX(ph) + CW / 2, 200, 1160);
  const readY = 485;

  const wire1 = s.get(S.wire1);
  const wireGlow = s.get(S.wireGlow);
  const tag = s.get(S.tag);
  const labels = s.get(S.labels);
  const named = s.get(S.named);
  const l4Out = s.get(S.l4Out);
  const pinA = s.get(S.pinA);
  const pinB = s.get(S.pinB);
  const pinsOut = s.get(S.pinsOut);
  const wordsOut = s.get(S.wordsOut);
  const icOut = s.get(S.icOut);
  const blocks = s.get(S.blocks);
  const codesOut = s.get(S.codesOut);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs id={ID} />
      <Pool id={ID} x={640} y={TCY} rx={700} ry={260} opacity={0.4 + 0.6 * form} />

      {/* ---- the wire (lines 0-2) ---- */}
      {form < 1 && snap < 0.01 && wire1 > 0 && (
        <g opacity={1 - form}>
          <line x1={WX0} y1={TCY} x2={lerp(WX0, WX1, wire1)} y2={TCY} stroke={WIRE_GREY} strokeWidth={5} strokeLinecap="round" />
          {wireGlow > 0.01 && (
            <line x1={WX0} y1={TCY} x2={WX1} y2={TCY} stroke="#dfe9ff" strokeWidth={16} strokeLinecap="round" opacity={0.35 * wireGlow} />
          )}
        </g>
      )}
      {snap > 0.01 && wire2 < 1 && (
        <g opacity={1 - smooth(wire2 * 2)} stroke={WIRE_GREY} strokeWidth={5} fill="none" strokeLinecap="round">
          <path d={`M${WX0} ${TCY}Q${560} ${TCY} ${640 - 26 * snap} ${TCY + 70 * snap}`} />
          <path d={`M${WX1} ${TCY}Q${720} ${TCY} ${640 + 26 * snap} ${TCY + 82 * snap}`} />
          {snap < 0.9 &&
            [0, 1, 2, 3, 4, 5].map((k) => {
              const a = (k / 6) * Math.PI * 2 + 0.4;
              const r0 = 12 + snap * 30;
              const r1 = r0 + 26 * (1 - snap);
              return (
                <line
                  key={k}
                  x1={640 + Math.cos(a) * r0}
                  y1={TCY + Math.sin(a) * r0}
                  x2={640 + Math.cos(a) * r1}
                  y2={TCY + Math.sin(a) * r1}
                  stroke="#ffe3a8"
                  strokeWidth={4}
                  opacity={1 - snap}
                />
              );
            })}
        </g>
      )}
      {wire2 > 0.01 && form < 1 && (
        <line x1={WX0} y1={TCY} x2={lerp(WX0, WX1, wire2)} y2={TCY} stroke={WIRE_GREY} strokeWidth={5} strokeLinecap="round" opacity={1 - form} />
      )}
      {wire2 < 0.01 ? (
        <WireDots phase={s.get(S.phase1)} cut={snap > 0.01} fall={snap} fade={s.get(S.gone)} />
      ) : (
        <WireDots phase={s.get(S.phase2)} cut={false} fall={0} fade={smooth(form * 2.5)} />
      )}
      <Txt x={640} y={TCY - 34} size={30} color={DIM} opacity={s.get(S.wireWord) * (1 - snap) * (1 - form)}>
        a wire
      </Txt>
      <Stamp x={640} y={TCY - 80} text="lost" p={s.get(S.lost)} opacity={1 - s.get(S.lostOut)} size={64} />

      {/* ---- the tape ---- */}
      {form > 0.01 && (
        <g>
          <Rail x0={railX0} x1={railX1} y={TCY} h={railH} stroke={wireColor} />
          {form > 0.6 &&
            Array.from({ length: fullCells }, (_, i) => {
              const a = clamp(cells - i);
              const e = smooth(a);
              const lit = phOn * readerOn * (1 - readerDark) * clamp(1 - Math.abs(ph - i));
              const liveLit = live * (i === 9 ? 1 : 0);
              const labelOp = (i < 5 ? stag(labels, i, 5, 1) : e) * (1 - codesOut);
              const nameGlow = named > 0 && named < 1 ? clamp(1 - Math.abs(named * 6 - i - 0.5)) : 0;
              return (
                <Cell
                  key={i}
                  id={ID}
                  x={cX(i)}
                  y={TY - (1 - e) * 80}
                  w={CW}
                  h={CH}
                  seed={i + 1}
                  opacity={clamp(a * 2)}
                  marks={labelOp < 0.5}
                  lit={Math.max(lit, liveLit, nameGlow * 0.6)}
                  litColor={liveLit > lit ? RIGHT : lit > 0 ? READ_LIT : BOOK}
                >
                  {labelOp > 0.01 && (
                    <text x={CW / 2} y={CH / 2 + 12} fontSize={36} fontWeight={800} fontFamily={MONO} textAnchor="middle" fill="#ffd27a" opacity={labelOp}>
                      {CODES[i]}
                    </text>
                  )}
                </Cell>
              );
            })}
          <Shine id={ID} x0={railX0} x1={railX1} y={TCY} h={railH - 8} phase={T / 7} opacity={form} />
          {cells > 0.3 && <Head id={ID} x={headX} y={TCY} h={CH} pulse={pulse} opacity={form} />}
        </g>
      )}

      {/* producer nozzle */}
      {form > 0.5 && (
        <DrawLine x1={prodX} y1={prodY + prodH / 2} x2={headX - 4} y2={TY - 10} p={1} color={PROD} width={4} opacity={(form - 0.5) * 2 * (1 - prodOut)} dash="2 9" />
      )}

      {/* Model / producer */}
      <Box
        id={ID}
        x={prodX}
        y={prodY}
        w={prodW}
        h={prodH}
        color={PROD}
        label={prodLabel < 0.5 ? 'Model' : 'producer'}
        size={34}
        opacity={intro * (prodLabel > 0 && prodLabel < 1 ? Math.abs(prodLabel - 0.5) * 2 * 0.6 + 0.4 : 1) * (1 - prodOut)}
      />
      {/* You */}
      <Box id={ID} x={1130} y={TCY} w={180} h={110} color={READ} label="You" size={34} dark={youDark} opacity={intro * (1 - smooth(form * 1.6))} />

      {/* paid once / paid twice */}
      {s.get(S.paid) > 0.01 && (
        <g opacity={1 - s.get(S.paidOut)}>
          <Coin x={120} y={175} p={s.get(S.paid)} />
          <Coin x={180} y={175} p={s.get(S.paid) - 1} />
          <Txt x={150} y={240} size={30} color={TROUBLE} opacity={clamp(s.get(S.paid) * 2)}>
            {s.get(S.paid) > 1.5 ? 'paid twice' : 'paid once'}
          </Txt>
        </g>
      )}

      {/* append-only */}
      <Txt x={headX - 30} y={TY - 40} size={30} anchor="end" color={TAPE_LIT} opacity={s.get(S.appendOnly)}>
        append-only →
      </Txt>

      {/* the address */}
      {s.get(S.url) > 0.01 && (
        <g opacity={s.get(S.url)} transform={`translate(0,${(1 - s.get(S.url)) * 20})`}>
          <rect x={330} y={418} width={620} height={54} rx={27} fill="#101a28" stroke={TAPE_LIT} strokeWidth={2.5} />
          <circle cx={362} cy={445} r={10} fill="none" stroke={TAPE_LIT} strokeWidth={3} />
          <Txt x={386} y={454} size={25} mono anchor="start" weight={600} halo={false}>
            https://example.com/streams/answer
          </Txt>
          <ExampleTag x={640} y={500} text="a URL (an example address)" />
        </g>
      )}

      {/* offsets: the word, the sort arrow, the opaque note */}
      {l4Out < 0.99 && (
        <g opacity={1 - l4Out}>
          <Txt x={cX(4) + CW / 2} y={442} size={30} color="#ffd27a" opacity={s.get(S.offsetWord)}>
            ↑ offset
          </Txt>
          {s.get(S.sort) > 0.01 && (
            <g>
              <line x1={cX(0)} y1={410} x2={lerp(cX(0), cX(3) + 40, s.get(S.sort))} y2={410} stroke="#ffd27a" strokeWidth={4} strokeLinecap="round" />
              <path d={`M${lerp(cX(0), cX(3) + 40, s.get(S.sort))} 410l-14 -9v18z`} fill="#ffd27a" />
            </g>
          )}
          <Txt x={cX(0)} y={478} size={28} anchor="start" opacity={s.get(S.opaque)}>
            {s.get(S.sort) > 0.05 ? 'codes are opaque, but they sort' : 'codes are opaque'}
          </Txt>
        </g>
      )}
      <ExampleTag x={X0 + 10 + off} y={262} anchor="start" text="example codes" opacity={tag * (1 - pinA * (1 - pinsOut)) * (1 - codesOut) * (1 - s.get(S.nextWord))} />

      {/* the bookmark flag */}
      {flagOn > 0.01 && (
        <g>
          {s.get(S.flagFlash) > 0.01 && <circle cx={eX(flagB)} cy={TY - 70} r={60} fill={`url(#${ID}-glow)`} opacity={s.get(S.flagFlash)} />}
          <Flag x={eX(flagB)} yBase={TY - 4} height={86} label={CODES[Math.min(10, Math.round(flagB))]} rise={flagOn} />
          <Txt x={eX(flagB) - 14} y={TY - 62} size={26} color={BOOK} opacity={s.get(S.nextWord)} anchor="end">
            next offset
          </Txt>
          <Txt x={eX(flagB) - 14} y={TY - 30} size={26} color={BOOK} opacity={s.get(S.nextWord) * s.get(S.bookWord)} anchor="end">
            = bookmark
          </Txt>
        </g>
      )}

      {/* the reader */}
      {readerOn > 0.01 && (
        <g opacity={readerOn}>
          <Playhead x={cX(ph)} y={TY} w={CW} h={CH} opacity={phOn * (1 - readerDark)} color={live > 0.5 ? RIGHT : READ_LIT} glow={live} />
          <line
            x1={cX(ph) + CW / 2}
            y1={TY + CH + 10}
            x2={readX}
            y2={readY - 32}
            stroke={live > 0.5 ? RIGHT : READ_LIT}
            strokeWidth={4}
            opacity={phOn * (1 - readerDark)}
          />
          <Box id={ID} x={readX} y={readY + (1 - readerOn) * 40} w={150} h={64} color={live > 0.5 ? RIGHT : READ} label="reader" size={30} dark={readerDark} />
          <Txt x={readX + 92} y={readY + 10} size={28} color={TROUBLE} anchor="start" opacity={readerDark}>
            reader gone
          </Txt>
        </g>
      )}
      <Txt x={headX - 70} y={TY - 40} size={30} anchor="end" color={TAPE_LIT} opacity={s.get(S.growWord)}>
        tape keeps growing →
      </Txt>
      <Txt x={640} y={TY - 120} size={30} color={READ_LIT} opacity={s.get(S.catchWord) * (1 - live)}>
        catch up →
      </Txt>
      <Txt x={readX - 96} y={readY + 10} size={30} color={RIGHT} anchor="end" opacity={live}>
        live edge
      </Txt>

      {/* the two special offsets */}
      {pinA > 0.01 && (
        <g opacity={1 - pinsOut}>
          <Flag x={eX(0)} yBase={TY - 4} height={86} label="-1" rise={pinA} size={34} />
          <Txt x={eX(0) + 96} y={TY - 70} size={28} anchor="start" opacity={pinA}>
            from the start
          </Txt>
        </g>
      )}
      {pinB > 0.01 && (
        <g opacity={1 - pinsOut}>
          <Flag x={eX(10)} yBase={TY - 4} height={86} label="now" rise={pinB} size={30} />
          <Txt x={eX(10) - 16} y={TY - 52} size={28} anchor="end" opacity={pinB}>
            only what lands next
          </Txt>
        </g>
      )}

      {/* durable, ordered, resumable */}
      <g opacity={1 - wordsOut}>
        <Stamp x={360} y={180} text="durable" p={s.get(S.w1)} color={TAPE_LIT} size={46} rotate={-3} />
        <Stamp x={640} y={180} text="ordered" p={s.get(S.w2)} color={TAPE_LIT} size={46} rotate={2} />
        <Stamp x={920} y={180} text="resumable" p={s.get(S.w3)} color={TAPE_LIT} size={46} rotate={-2} />
        <Txt x={640} y={470} size={36} opacity={s.get(S.w4)}>
          plain web requests
        </Txt>
      </g>

      {/* three things it can carry */}
      <Icon kind={0} x={300} y={120} p={s.get(S.ic1)} out={icOut} />
      <Icon kind={1} x={640} y={120} p={s.get(S.ic2)} out={icOut} />
      <Icon kind={2} x={980} y={120} p={s.get(S.ic3)} out={icOut} />

      {/* four blocks, one tape */}
      {blocks > 0.01 &&
        ['Durable Proxy', 'Durable State', 'StreamDB', 'StreamFS'].map((name, i) => {
          const a = stag(blocks, i, 4, 1);
          const x = 195 + i * 270;
          return (
            <g key={name} opacity={a}>
              <line x1={x} y1={TY + CH + 12} x2={x} y2={TY + CH + 12 + 40 * smooth(a)} stroke={TAPE_LIT} strokeWidth={3} />
              <circle cx={x} cy={TY + CH + 12} r={5} fill={TAPE_LIT} />
              <Txt x={x} y={TY + CH + 92} size={32}>
                {name}
              </Txt>
            </g>
          );
        })}
      <Txt x={640} y={210} size={52} weight={700} opacity={s.get(S.oneTape)}>
        one tape
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;
