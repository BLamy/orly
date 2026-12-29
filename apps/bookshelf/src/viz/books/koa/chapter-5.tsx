// Koa.js, chapter 5: errors ride the way back out. The onion from chapter 1 with a net at its rim: a throw deep inside
// becomes a rejection that climbs the same out halves, falls through the net's catch exit into ctx.onerror (which
// tells the app, wipes the headers and writes the error's own reply), or is caught earlier by a ring of your own.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER_LOOK,
  ArcLabel,
  Backlight,
  Band,
  CREAM_LOOK,
  Dot,
  Floor,
  Head,
  Hollow,
  K,
  MUTED,
  S200,
  S418,
  Spark,
  Stamp,
  TEXT,
  VIOLET_LOOK,
  Txt,
  arcD,
  bandD,
  clamp01,
  font,
  lerp,
  polar,
  seg,
  tripD,
  tripXY,
} from './cast';
import type { Trip } from './cast';

const voice = voiceTrack(recording);
const on = (l: number, w: string) => voice.on(l, w);

// ------------------------------------------------------------------ layout

const CX = 420;
const CY = 470;
const R_HOLLOW = 80;
const CORE = { r0: 80, r1: 160 };
const LOG = { r0: 160, r1: 240 };
const ERR = { r0: 250, r1: 320 };
const NET0 = 256;
const NET1 = 336;
const A_OUT = 30;
const CARD = { x: 820, y: 116, w: 416, h: 200 };
const CARD_CX = CARD.x + CARD.w / 2;
const STAMP_XY: Pt = [CARD.x + 80, CARD.y + 82];
const ROW1 = CARD.y + 138;
const ROW2 = CARD.y + 176;
const OE = { x: 960, y: 400, w: 240, h: 56 };
const BELL: Pt = [1150, 400];
const E_R: Pt = [836, 400];
const E_G: Pt = [818, 262];
const SLOT: Pt = [420, 96];
const NOTE_Y = 462;

type Pt = [number, number];
function bez(a: Pt, c1: Pt, c2: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
    u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
  ];
}
/** the two exits out of the net, from where the climb meets it */
function exits(netR: number) {
  const p = polar(CX, CY, netR, A_OUT);
  const red: [Pt, Pt, Pt, Pt] = [p, [p[0] + 50, p[1] + 10], [E_R[0] - 46, E_R[1]], E_R];
  const green: [Pt, Pt, Pt, Pt] = [p, [p[0] + 40, p[1] - 40], [E_G[0] - 38, E_G[1]], E_G];
  const d = (c: [Pt, Pt, Pt, Pt]) => `M${c[0][0]},${c[0][1]} C${c[1][0]},${c[1][1]} ${c[2][0]},${c[2][1]} ${c[3][0]},${c[3][1]}`;
  return { p, red, green, redD: d(red), greenD: d(green) };
}
/** where a climbing error is: up the out path at radius r, then along the red exit */
function errAt(r: number, exit: number, netR: number): Pt {
  if (exit <= 0) return polar(CX, CY, r, A_OUT);
  const e = exits(netR).red;
  return bez(e[0], e[1], e[2], e[3], clamp01(exit));
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  // line 0: a handler sets a body, then throws 418 'boom'
  const coreGlow = ch('coreGlow');
  up(coreGlow, on(0, 'handler') - 0.2, 0.6);
  up(coreGlow, voice.at(1) + 0.4, 0.6, 0);
  const cardU = ch('cardU');
  up(cardU, on(0, 'body') - 0.3, 0.6, 1, ease.pop);
  const bodyType = ch('bodyType');
  up(bodyType, on(0, 'something') - 0.1, 0.7, 1, ease.linear);
  const trouble = ch('trouble');
  up(trouble, on(0, 'trouble') - 0.2, 1.2, 1, ease.linear);
  const sparkU = ch('sparkU');
  up(sparkU, on(0, 'throw') - 0.3, 0.4, 1, ease.pop);
  const codeU = ch('codeU');
  up(codeU, on(0, 'calls') - 0.1, 0.5);
  const badgeU = ch('badgeU');
  up(badgeU, on(0, 'four') - 0.15, 0.4, 1, ease.pop);

  // line 1: the throw becomes a rejected promise and climbs like a result
  const rejU = ch('rejU');
  up(rejU, on(1, 'rejected') - 0.1, 0.6);
  up(codeU, on(1, 'rejected') - 0.1, 0.4, 0);
  const rejTag = ch('rejTag');
  up(rejTag, on(1, 'rejected') - 0.1, 0.4);
  up(rejTag, on(1, 'travels') - 0.2, 0.3, 0);
  const likeTag = ch('likeTag');
  up(likeTag, on(1, 'travels') - 0.1, 0.4);
  up(likeTag, voice.at(2) + 0.3, 0.4, 0);
  const ghost = ch('ghost');
  up(ghost, on(1, 'resolution') - 0.4, 1.1, 1, ease.draw);
  up(ghost, voice.at(2) + 0.3, 0.5, 2);
  const errR = ch('errR', 40);
  tl.tween(errR, 120, { at: on(1, 'up') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(errR, 200, { at: on(1, 'paused') - 0.1, dur: 1.2, ease: ease.move });
  const redCore = ch('redCore');
  up(redCore, on(1, 'up'), 0.5);
  const redLog = ch('redLog');
  up(redLog, on(1, 'paused') + 0.4, 0.5);

  // line 2: a fork at each paused await; nobody catches
  const forkU = ch('forkU');
  up(forkU, on(2, 'choice') - 0.1, 0.5);
  const forkCatch = ch('forkCatch');
  up(forkCatch, on(2, 'catch') - 0.15, 0.5, 1, ease.draw);
  const forkClimb = ch('forkClimb');
  up(forkClimb, on(2, 'climbing') - 0.3, 0.5, 1, ease.draw);
  const nobody = ch('nobody');
  up(nobody, on(2, 'nobody') - 0.1, 0.5);
  tl.tween(errR, 236, { at: on(2, 'nobody') + 0.3, dur: 1.0, ease: ease.move });
  up(forkU, voice.at(3) + 0.1, 0.4, 0);

  // line 3: the net at the rim, with a then exit and a catch exit
  const netU = ch('netU');
  up(netU, on(3, 'rim') - 0.2, 1.0, 1, ease.draw);
  const chainU = ch('chainU');
  up(chainU, on(3, 'chains') - 0.2, 0.5);
  up(chainU, voice.at(4) + 0.3, 0.4, 0);
  const thenU = ch('thenU');
  up(thenU, on(3, 'then') - 0.15, 0.7, 1, ease.draw);
  const catchU = ch('catchU');
  up(catchU, on(3, 'catch') - 0.15, 0.7, 1, ease.draw);
  const oeU = ch('oeU');
  up(oeU, on(3, 'onerror') - 0.6, 0.5, 1, ease.pop);
  tl.tween(errR, NET0, { at: on(3, 'routes') - 0.1, dur: 0.6, ease: ease.move });
  const errExit = ch('errExit');
  up(errExit, on(3, 'routes') + 0.5, 1.0, 1, ease.move);
  up(redCore, voice.at(4), 0.6, 0);
  up(redLog, voice.at(4), 0.6, 0);

  // line 4: onerror tells the app
  const bellU = ch('bellU');
  up(bellU, on(4, 'tell') - 0.2, 0.5, 1, ease.pop);
  const ring1 = ch('ring1');
  up(ring1, on(4, 'emits') - 0.15, 1.4, 1, ease.linear);
  const emitTag = ch('emitTag');
  up(emitTag, on(4, 'emits') - 0.1, 0.5);
  up(emitTag, voice.at(5) - 0.3, 0.4, 0);
  const listenTag = ch('listenTag');
  up(listenTag, on(4, 'listener') - 0.2, 0.5);
  up(listenTag, voice.at(5) - 0.3, 0.4, 0);
  const quietTag = ch('quietTag');
  up(quietTag, on(4, 'default') - 0.1, 0.5);
  up(quietTag, voice.at(5) - 0.3, 0.4, 0);
  const exitLbl = ch('exitLbl', 1);
  up(exitLbl, voice.at(5) + 0.2, 0.4, 0);

  // line 5: every header already set is removed
  const hdrU = ch('hdrU');
  up(hdrU, voice.at(5) + 0.2, 0.5, 1, ease.pop);
  const broomU = ch('broomU');
  up(broomU, on(5, 'cleans') - 0.1, 0.4);
  const broomX = ch('broomX');
  up(broomX, on(5, 'removed') - 0.5, 2.8, 1, ease.move);
  const peel1 = ch('peel1');
  up(peel1, on(5, 'vary') - 0.1, 0.7, 1, ease.move);
  const peel2 = ch('peel2');
  up(peel2, on(5, 'custom') - 0.1, 0.7, 1, ease.move);
  const allTag = ch('allTag');
  up(allTag, on(5, 'all') - 0.1, 0.4);
  up(allTag, on(5, 'half') - 0.2, 0.3, 0);
  up(broomU, on(5, 'half') - 0.2, 0.4, 0);
  const leakTag = ch('leakTag');
  up(leakTag, on(5, 'half') - 0.1, 0.4);
  up(leakTag, voice.at(6) + 0.1, 0.3, 0);

  // line 6: the error's own headers, except Content-Type and Content-Length; text/plain; 418
  const errHdr = ch('errHdr');
  up(errHdr, on(6, 'headers') - 0.3, 0.9, 1, ease.move);
  const ctB = ch('ctB');
  up(ctB, on(6, 'content') - 0.7, 1.5, 1, ease.linear);
  const clB = ch('clB');
  up(clB, on(6, 'length') - 0.9, 1.5, 1, ease.linear);
  const makesTag = ch('makesTag');
  up(makesTag, on(6, 'makes') - 0.2, 0.4);
  up(makesTag, on(6, 'plain') - 0.3, 0.3, 0);
  const plainRow = ch('plainRow');
  up(plainRow, on(6, 'plain') - 0.1, 0.5, 1, ease.pop);
  const badgeFly = ch('badgeFly');
  up(badgeFly, on(6, 'four') - 0.6, 0.6, 1, ease.move);
  const flip = ch('flip');
  up(flip, on(6, 'four') - 0.05, 0.5, 1, ease.move);

  // line 7: the old body is discarded; expose = true; the client reads boom
  const discard = ch('discard');
  up(discard, on(7, 'Discarded') - 0.2, 1.0, 1, ease.move);
  const exposeTag = ch('exposeTag');
  up(exposeTag, on(7, 'expose') - 0.2, 0.5, 1, ease.pop);
  up(exposeTag, voice.at(8) + 0.2, 0.4, 0);
  const clientU = ch('clientU');
  up(clientU, on(7, 'client') - 0.1, 0.6);
  const boomType = ch('boomType');
  up(boomType, on(7, 'boom') - 0.1, 0.4, 1, ease.linear);

  // line 8: scenario one, the net; scenario two, a ring of your own
  const sc1 = ch('sc1');
  up(sc1, on(8, 'scenario') - 0.1, 0.5);
  const netGlow = ch('netGlow');
  up(netGlow, on(8, 'try') - 0.2, 0.6);
  const tryLbl = ch('tryLbl');
  up(tryLbl, on(8, 'try') - 0.1, 0.5);
  up(sc1, on(8, 'scenario#2') - 0.2, 0.3, 0);
  up(netGlow, on(8, 'scenario#2') - 0.1, 0.5, 0);
  up(tryLbl, on(8, 'scenario#2') - 0.2, 0.3, 0);
  const sc2 = ch('sc2');
  up(sc2, on(8, 'scenario#2') - 0.1, 0.5);
  const ringU = ch('ringU');
  up(ringU, on(8, 'scenario#2') - 0.1, 1.2, 1, ease.move);
  const dotOut = ch('dotOut');
  up(dotOut, on(8, 'scenario#2') - 0.1, 0.5);

  // line 9: try { await next() } catch at the outer ring; it catches and shapes its own reply
  const tryCode = ch('tryCode');
  up(tryCode, on(9, 'wrap') - 0.1, 0.6);
  const catchCode = ch('catchCode');
  up(catchCode, on(9, 'try') - 0.1, 0.6);
  const ringGlow = ch('ringGlow');
  up(ringGlow, on(8, 'yourself') - 0.1, 0.8);
  up(ringGlow, on(9, 'wrap') - 0.4, 0.5, 0);
  up(ringGlow, on(9, 'official') - 0.1, 0.5);
  up(ringGlow, voice.at(10) + 0.6, 0.5, 0);
  const s2U = ch('s2U');
  up(s2U, on(9, 'catches') - 0.7, 0.3);
  const s2R = ch('s2R', 40);
  tl.tween(s2R, ERR.r0 - 4, { at: on(9, 'catches') - 0.6, dur: 0.9, ease: ease.move });
  const s2Hit = ch('s2Hit');
  up(s2Hit, on(9, 'catches') + 0.3, 0.8, 1, ease.linear);
  const turn = ch('turn');
  up(turn, on(9, 'shapes') - 0.2, 0.7, 1, ease.move);
  const yourU = ch('yourU');
  up(yourU, on(9, 'status') - 0.1, 0.5);
  const greenLit = ch('greenLit');
  up(greenLit, on(9, 'response') - 0.2, 0.6);
  up(greenLit, voice.at(11) + 0.1, 0.4, 0);

  // line 10: caught and not rethrown, the app's error event never fires
  const caught = ch('caught');
  up(caught, on(10, 'rethrow') - 0.1, 0.4);
  up(sc2, on(10, 'rethrow') - 0.2, 0.3, 0);
  const silent = ch('silent');
  up(silent, on(10, 'never') - 0.2, 0.5);
  const redDark = ch('redDark');
  up(redDark, on(10, 'ends') - 0.1, 0.6);
  up(caught, voice.at(11) - 0.1, 0.3, 0);
  up(silent, voice.at(11) + 0.1, 0.4, 0);
  up(redDark, voice.at(11) + 0.1, 0.4, 0);

  // line 11: headers already sent; onerror marks it, emits, backs off
  const ringGhost = ch('ringGhost');
  up(ringGhost, voice.at(11), 0.6);
  const edgeTag = ch('edgeTag');
  up(edgeTag, on(11, 'edge') - 0.1, 0.4);
  up(edgeTag, on(11, 'backs') - 0.3, 0.3, 0);
  up(turn, voice.at(11) + 0.2, 0.7, 2, ease.move);
  const sentTag = ch('sentTag');
  up(sentTag, on(11, 'left') - 0.6, 1.0, 1, ease.move);
  const glassU = ch('glassU');
  up(glassU, on(11, 'nothing') - 0.1, 0.5);
  const s3U = ch('s3U');
  up(s3U, on(11, 'nothing') - 0.3, 0.3);
  const s3R = ch('s3R', 40);
  tl.tween(s3R, NET1, { at: on(11, 'nothing') - 0.2, dur: 1.4, ease: ease.move });
  const s3Exit = ch('s3Exit');
  up(s3Exit, on(11, 'marks') - 0.8, 0.8, 1, ease.move);
  const hsTag = ch('hsTag');
  up(hsTag, on(11, 'header') - 0.2, 0.5, 1, ease.pop);
  const ring2 = ch('ring2');
  up(ring2, on(11, 'emits') - 0.15, 1.4, 1, ease.linear);
  const backTag = ch('backTag');
  const killTag = ch('killTag');
  up(killTag, on(11, 'destroyed') - 0.6, 0.4);
  up(killTag, on(12, 'Use') - 0.3, 0.3, 0);
  up(backTag, on(11, 'backs') - 0.2, 0.5);

  // line 12: the whole machine
  const ringOut = ch('ringOut');
  up(ringOut, voice.at(12), 0.8);
  up(glassU, voice.at(12), 0.5, 0);
  up(sentTag, voice.at(12), 0.5, 2);
  up(hsTag, voice.at(12), 0.4, 0);
  up(s3U, voice.at(12) + 0.2, 0.5, 0);
  up(backTag, on(11, 'destroyed') - 0.9, 0.3, 0);
  const useTag = ch('useTag');
  up(useTag, on(12, 'Use') - 0.1, 0.4);
  const fold = ch('fold');
  up(fold, on(12, 'compose') - 0.2, 1.6, 1, ease.linear);
  up(useTag, on(12, 'dives') - 0.4, 0.3, 0);
  const diveTag = ch('diveTag');
  up(diveTag, on(12, 'dives') - 0.2, 0.4);
  const tdU = ch('tdU');
  up(tdU, on(12, 'request') - 0.2, 0.3);
  const tdQ = ch('tdQ');
  up(tdQ, on(12, 'dives') - 0.3, 1.1, 1, ease.move);
  up(tdQ, on(12, 'climbs') - 0.3, 1.2, 2, ease.move);
  const turnLit = ch('turnLit');
  up(turnLit, on(12, 'turns') - 0.2, 0.5);
  const tdExit = ch('tdExit');
  up(tdExit, on(12, 'carrying') - 0.2, 1.0, 1, ease.move);
  const greenLit2 = ch('greenLit2');
  up(greenLit2, on(12, 'carrying') - 0.2, 0.6);
  const successTag = ch('successTag');
  up(successTag, on(12, 'success') - 0.2, 0.5);
  const s4U = ch('s4U');
  up(s4U, on(12, 'or') - 0.2, 0.3);
  const s4R = ch('s4R', 40);
  tl.tween(s4R, NET1, { at: on(12, 'or') - 0.1, dur: 1.0, ease: ease.move });
  const s4Exit = ch('s4Exit');
  up(s4Exit, on(12, 'someone') - 0.3, 0.8, 1, ease.move);
  const someTag = ch('someTag');
  up(someTag, on(12, 'someone') - 0.1, 0.5);

  return {
    tl, cam, life, coreGlow, cardU, bodyType, trouble, sparkU, codeU, badgeU, rejU, rejTag, likeTag, ghost, errR, redCore,
    redLog, forkU, forkCatch, forkClimb, nobody, netU, chainU, thenU, catchU, oeU, errExit, bellU, ring1, emitTag,
    listenTag, quietTag, exitLbl, hdrU, broomU, broomX, peel1, peel2, allTag, leakTag, errHdr, ctB, clB, makesTag,
    plainRow, badgeFly, flip, discard, exposeTag, clientU, boomType, sc1, netGlow, tryLbl, sc2, ringU, dotOut, tryCode,
    catchCode, ringGlow, s2U, s2R, s2Hit, turn, yourU, greenLit, caught, silent, redDark, ringGhost, edgeTag, sentTag,
    glassU, s3U, s3R, s3Exit, hsTag, ring2, backTag, killTag, ringOut, useTag, fold, diveTag, tdU, tdQ, turnLit, tdExit, greenLit2,
    successTag, s4U, s4R, s4Exit, someTag,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces

/** The error as it climbs: a red promise dot (or, at birth, a spark). */
function RedDot({ x, y, opacity = 1, r = 15 }: { x: number; y: number; opacity?: number; r?: number }) {
  return <Dot x={x} y={y} r={r} color={K.spark} rim={K.sparkLight} opacity={opacity} />;
}

function Badge({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 34} y={y - 18} width={68} height={36} rx={10} fill={K.violet} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />
      <text x={x} y={y + 9} fontSize={26} fontWeight={900} fill="#fff" textAnchor="middle" fontFamily={font.ui}>
        418
      </text>
    </g>
  );
}

function Bell({ x, y, swing, opacity, cross }: { x: number; y: number; swing: number; opacity: number; cross: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={34} fill="#1a232b" stroke={K.warn} strokeWidth={2.5} />
      <g transform={`translate(${x},${y}) rotate(${swing}) translate(0,-4)`}>
        <path d="M-16,10 Q-17,-16 0,-18 Q17,-16 16,10 L21,15 L-21,15 Z" fill={K.warn} />
        <circle cx={0} cy={19} r={4.5} fill={K.warn} />
        <rect x={-3} y={-23} width={6} height={6} rx={2} fill={K.warn} />
      </g>
      {cross > 0.001 && (
        <g opacity={cross}>
          <line x1={x - 26} y1={y - 26} x2={x + 26} y2={y + 26} stroke={K.spark} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function Waves({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.001 || u >= 0.999) return null;
  return (
    <g>
      {[0, 0.33, 0.66].map((o, i) => {
        const p = (u * 2 + o) % 1;
        return <circle key={i} cx={x} cy={y} r={36 + p * 46} fill="none" stroke={K.warn} strokeWidth={3} opacity={(1 - p) * 0.7 * Math.sin(Math.PI * u)} />;
      })}
    </g>
  );
}

function Broom({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(-18)`}>
      <line x1={0} y1={-70} x2={0} y2={4} stroke="#c9a26b" strokeWidth={7} strokeLinecap="round" />
      <path d="M-12,2 L12,2 L22,48 L-22,48 Z" fill={K.warn} stroke="#a97f22" strokeWidth={2} />
      {[-14, -7, 0, 7, 14].map((dx) => (
        <line key={dx} x1={dx * 0.6} y1={6} x2={dx} y2={46} stroke="#a97f22" strokeWidth={1.5} />
      ))}
    </g>
  );
}

function FlyTag({ x, y, text, color, opacity, rot = 0, crossed = 0 }: { x: number; y: number; text: string; color: string; opacity: number; rot?: number; crossed?: number }) {
  if (opacity <= 0.001) return null;
  const w = text.length * 12 + 26;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-18} width={w} height={34} rx={8} fill="#0e1820" stroke={color} strokeWidth={2.5} />
      <text x={0} y={7} fontSize={20} fontFamily={font.mono} fontWeight={700} fill="#eef5f8" textAnchor="middle">
        {text}
      </text>
      {crossed > 0.001 && <line x1={-w / 2 + 6} y1={0} x2={w / 2 - 6} y2={0} stroke={K.spark} strokeWidth={4} opacity={crossed} />}
    </g>
  );
}

/** The net at the rim: a thin arc with short cross-ties, drawn on from the left. */
function Net({ r, u, glow }: { r: number; u: number; glow: number }) {
  if (u <= 0.001) return null;
  const end = 180 - 180 * clamp01(u);
  const ties: number[] = [];
  for (let a = 178; a >= Math.max(2, end); a -= 6) ties.push(a);
  return (
    <g>
      {glow > 0.01 && <path d={arcD(CX, CY, r, 180, 0)} fill="none" stroke={K.warn} strokeWidth={18} strokeOpacity={0.2 * glow} />}
      <path d={arcD(CX, CY, r - 5, 180, Math.min(179.9, end + 0.01))} fill="none" stroke={K.cream} strokeWidth={1.6} strokeOpacity={0.55} />
      <path d={arcD(CX, CY, r + 5, 180, Math.min(179.9, end + 0.01))} fill="none" stroke={K.cream} strokeWidth={1.6} strokeOpacity={0.55} />
      {ties.map((a) => {
        const [x0, y0] = polar(CX, CY, r - 5, a);
        const [x1, y1] = polar(CX, CY, r + 5, a - 4);
        return <line key={a} x1={x0} y1={y0} x2={x1} y2={y1} stroke={K.cream} strokeWidth={1.4} strokeOpacity={0.6} />;
      })}
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const S = scene;
  const life = n(S.life);
  const ringU = n(S.ringU);
  const ringOut = n(S.ringOut);
  const netR = lerp(NET0, NET1, ringU);
  const ex = exits(netR);
  const fold = n(S.fold);

  // the bands fold to a sliver and open again (use pushes, compose folds)
  const span = (i: number) => {
    if (fold <= 0.001 || fold >= 0.999) return 1;
    const u = seg(fold, i * 0.2, i * 0.2 + 0.6);
    return 1 - 0.85 * Math.sin(Math.PI * u);
  };
  const bandA = (i: number): [number, number] => [90 + 90 * span(i), 90 - 90 * span(i)];

  // ---- the first error
  const sparkU = n(S.sparkU);
  const rejU = n(S.rejU);
  const trouble = n(S.trouble);
  const shake = trouble > 0.001 && trouble < 0.999 ? Math.sin(life * 47) * 5 * Math.sin(Math.PI * trouble) : 0;
  const errExit = n(S.errExit);
  const [ex0, ey0] = errAt(n(S.errR), errExit, NET0);
  const e1: Pt = [ex0 + shake, ey0];
  const dotOut = n(S.dotOut);
  const bob = Math.sin(life * 2.1) * 2;

  // ---- card state
  const turn = n(S.turn);
  const phase = turn < 0.5 ? 0 : turn < 1.5 ? 1 : 2;
  const cardSx = Math.max(0.03, Math.abs(Math.cos(Math.PI * turn)));
  const cardU = n(S.cardU);

  // flying 418 badge
  const badgeFly = n(S.badgeFly);
  const badgeXY: Pt = [lerp(e1[0], STAMP_XY[0], badgeFly), lerp(e1[1] - 38, STAMP_XY[1], badgeFly) - Math.sin(Math.PI * badgeFly) * 50];

  const typed = (text: string, u: number) => text.slice(0, Math.round(text.length * clamp01(u)));

  return (
    <Camera {...s.get(S.cam)}>
      <Backlight id="koa-5-back" cx={CX} cy={CY - 120} r={560} color={K.amber} />

      {/* ---------------- the onion */}
      <Floor cx={CX} cy={CY} half={380} />
      <Hollow id="koa-5-hollow" cx={CX} cy={CY} r={R_HOLLOW} lit={n(S.turnLit)} />
      <Band id="koa-5-core" cx={CX} cy={CY} r0={CORE.r0} r1={CORE.r1} a0={bandA(2)[0]} a1={bandA(2)[1]} look={CREAM_LOOK} glow={n(S.coreGlow)} />
      <Band id="koa-5-log" cx={CX} cy={CY} r0={LOG.r0} r1={LOG.r1} a0={bandA(1)[0]} a1={bandA(1)[1]} look={AMBER_LOOK} />
      <Band
        id="koa-5-err"
        cx={CX}
        cy={CY}
        r0={lerp(NET0 - 6, ERR.r0, ringU)}
        r1={lerp(NET0 + 6, ERR.r1, ringU)}
        a0={bandA(0)[0]}
        a1={bandA(0)[1]}
        look={VIOLET_LOOK}
        opacity={seg(ringU, 0, 0.4) * (1 - ringOut)}
        glow={n(S.ringGlow) + n(S.s2Hit) * (1 - n(S.s2Hit))}
        glowColor={K.violetLight}
        ghost={n(S.ringGhost)}
      />
      {/* the out halves turn red as the rejection climbs through them */}
      {n(S.redCore) > 0.001 && <path d={bandD(CX, CY, CORE.r0, CORE.r1, 90, 0)} fill={K.spark} opacity={0.32 * n(S.redCore)} />}
      {n(S.redLog) > 0.001 && <path d={bandD(CX, CY, LOG.r0, LOG.r1, 90, 0)} fill={K.spark} opacity={0.32 * n(S.redLog)} />}
      <ArcLabel id="koa-5-l-core" cx={CX} cy={CY} r={(CORE.r0 + CORE.r1) / 2 + 13} at={90} span={70} text="handler" size={26} opacity={span(2) > 0.98 ? 1 : 0} />
      <ArcLabel id="koa-5-l-log" cx={CX} cy={CY} r={(LOG.r0 + LOG.r1) / 2 + 13} at={90} span={50} text="logger" size={28} opacity={span(1) > 0.98 ? 1 : 0} />
      <ArcLabel id="koa-5-l-try" cx={CX} cy={CY} r={(ERR.r0 + ERR.r1) / 2 + 10} at={136} span={84} text="try { await next() }" size={21} color="#ffffff" weight={700} opacity={n(S.tryCode) * (1 - ringOut) * (1 - n(S.ringGhost))} />
      <ArcLabel id="koa-5-l-catch" cx={CX} cy={CY} r={(ERR.r0 + ERR.r1) / 2 + 10} at={50} span={88} text="catch (err) { ctx.status = … }" size={20} color="#ffffff" weight={700} opacity={n(S.catchCode) * (1 - ringOut) * (1 - n(S.ringGhost))} />

      {/* the net and its exits */}
      <Net r={netR} u={n(S.netU)} glow={n(S.netGlow)} />
      <ArcLabel id="koa-5-l-n0" cx={CX} cy={CY} r={netR + 40} at={150} span={40} text="try {" size={28} color={K.warn} opacity={n(S.tryLbl)} />
      <ArcLabel id="koa-5-l-n1" cx={CX} cy={CY} r={netR + 40} at={62} span={44} text="} catch" size={28} color={K.warn} opacity={n(S.tryLbl)} />
      {(() => {
        const g = n(S.thenU);
        const r = n(S.catchU);
        const gl = Math.max(n(S.greenLit), n(S.greenLit2));
        const dark = n(S.redDark);
        return (
          <g>
            {g > 0.001 && (
              <g>
                {gl > 0.01 && <path d={ex.greenD} fill="none" stroke={K.greenLight} strokeWidth={16} strokeOpacity={0.25 * gl} strokeLinecap="round" />}
                <path d={ex.greenD} fill="none" stroke={K.greenLight} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} />
                {g > 0.98 && <Head x={E_G[0]} y={E_G[1]} deg={0} color={K.greenLight} />}
                {gl > 0.01 &&
                  [0, 0.5].map((o) => {
                    const p = (life * 0.8 + o) % 1;
                    const [x, y] = bez(ex.green[0], ex.green[1], ex.green[2], ex.green[3], p);
                    return <circle key={o} cx={x} cy={y} r={6} fill="#eafff2" opacity={gl * Math.sin(Math.PI * p)} />;
                  })}
              </g>
            )}
            {r > 0.001 && (
              <g>
                <path d={ex.redD} fill="none" stroke={K.spark} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - r} />
                {dark > 0.001 && <path d={ex.redD} fill="none" stroke="#3a4048" strokeWidth={6} strokeLinecap="round" opacity={dark} />}
                {r > 0.98 && <Head x={E_R[0]} y={E_R[1]} deg={0} color={dark > 0.5 ? '#3a4048' : K.spark} />}
              </g>
            )}
            <Txt x={806} y={226} size={24} anchor="end" weight={800} color={K.greenLight} opacity={seg(g, 0.5, 1) * Math.max(n(S.exitLbl), n(S.greenLit2))} halo>
              then → respond
            </Txt>
            <Txt x={744} y={444} size={24} anchor="start" weight={800} color={K.sparkLight} opacity={seg(r, 0.5, 1) * n(S.exitLbl)} halo>
              catch →
            </Txt>
          </g>
        );
      })()}

      {/* ctx.onerror and the bell */}
      {n(S.oeU) > 0.001 && (
        <g opacity={clamp01(n(S.oeU))} transform={`translate(${OE.x},${OE.y}) scale(${0.7 + 0.3 * clamp01(n(S.oeU))}) translate(${-OE.x},${-OE.y})`}>
          <rect x={OE.x - OE.w / 2} y={OE.y - OE.h / 2 + 6} width={OE.w} height={OE.h} rx={12} fill="#000" opacity={0.35} />
          <rect x={OE.x - OE.w / 2} y={OE.y - OE.h / 2} width={OE.w} height={OE.h} rx={12} fill="#2a1416" stroke={n(S.redDark) > 0.5 ? '#4b535d' : K.spark} strokeWidth={3} />
          <text x={OE.x + 8} y={OE.y + 9} fontSize={26} fontFamily={font.mono} fontWeight={800} fill={K.cream} textAnchor="middle">
            ctx.onerror
          </text>
          <line x1={OE.x + OE.w / 2} y1={OE.y} x2={BELL[0] - 34} y2={BELL[1]} stroke={K.warn} strokeWidth={3} strokeOpacity={0.7 * clamp01(n(S.bellU))} />
        </g>
      )}
      {(() => {
        const r1 = n(S.ring1);
        const r2 = n(S.ring2);
        const ringing = (u: number) => (u > 0.001 && u < 0.999 ? Math.sin(life * 22) * 22 * Math.sin(Math.PI * u) : 0);
        return (
          <g>
            <Waves x={BELL[0]} y={BELL[1]} u={r1} />
            <Waves x={BELL[0]} y={BELL[1]} u={r2} />
            <Bell x={BELL[0]} y={BELL[1]} swing={ringing(r1) + ringing(r2)} opacity={clamp01(n(S.bellU))} cross={n(S.silent)} />
          </g>
        );
      })()}
      <Txt x={1236} y={352} size={24} mono anchor="end" weight={800} color={K.warn} opacity={n(S.emitTag)}>
        app.emit('error')
      </Txt>
      <Txt x={1236} y={352} size={24} anchor="end" weight={800} color={K.sparkLight} opacity={n(S.silent)}>
        no 'error' event
      </Txt>
      <Txt x={1032} y={NOTE_Y} size={22} weight={700} color={TEXT} opacity={n(S.listenTag)}>
        your listener — or the default logger
      </Txt>
      <Txt x={1032} y={NOTE_Y + 30} size={20} color={MUTED} opacity={n(S.quietTag)}>
        default logger skips 404 / exposed
      </Txt>

      {/* ---------------- the response card */}
      {cardU > 0.001 && (
        <g opacity={clamp01(cardU)} transform={`translate(${CARD_CX},${CARD.y + CARD.h / 2}) scale(${cardSx * (0.8 + 0.2 * clamp01(cardU))},${0.8 + 0.2 * clamp01(cardU)}) translate(${-CARD_CX},${-(CARD.y + CARD.h / 2)})`}>
          <rect x={CARD.x + 4} y={CARD.y + 8} width={CARD.w} height={CARD.h} rx={18} fill="#000" opacity={0.35} />
          <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={18} fill="#16212a" stroke={K.cream} strokeOpacity={0.7} strokeWidth={2.5} />
          {phase === 0 && (
            <g>
              <Txt x={CARD.x + 22} y={CARD.y + 32} size={21} mono anchor="start" color={MUTED} opacity={1 - n(S.clientU)}>
                ctx.response
              </Txt>
              <Txt x={CARD.x + 22} y={CARD.y + 32} size={22} anchor="start" weight={800} color={K.tealLight} opacity={n(S.clientU)}>
                the client reads
              </Txt>
              <Stamp x={STAMP_XY[0]} y={STAMP_XY[1]} a={S200} b={S418} flip={n(S.flip)} w={110} h={62} />
              {(() => {
                const dis = n(S.discard);
                const by = CARD.y + 92;
                return (
                  <g>
                    {dis < 0.999 && (
                      <g opacity={1 - seg(dis, 0.45, 1)} transform={`translate(${dis * 30},${dis * dis * 90}) rotate(${dis * 14},${CARD.x + 160},${by})`}>
                        <text x={CARD.x + 160} y={by} fontSize={24} fontFamily={font.mono} fontWeight={700} fill={K.cream}>
                          {typed("'something else'", n(S.bodyType))}
                        </text>
                        {dis > 0.001 && <line x1={CARD.x + 156} y1={by - 8} x2={CARD.x + 160 + 232 * seg(dis, 0, 0.3)} y2={by - 8} stroke={K.spark} strokeWidth={4} />}
                      </g>
                    )}
                    {n(S.boomType) > 0.001 && (
                      <text x={CARD.x + 160} y={by} fontSize={34} fontFamily={font.mono} fontWeight={800} fill="#ffffff">
                        {typed("'boom'", n(S.boomType))}
                      </text>
                    )}
                  </g>
                );
              })()}
              {/* headers already set, swept off */}
              {[
                { y: ROW1, text: 'Vary: Accept-Encoding', p: n(S.peel1) },
                { y: ROW2, text: 'X-CSRF-Token: asdf', p: n(S.peel2) },
              ].map((h) => {
                const o = clamp01(n(S.hdrU)) * (1 - seg(h.p, 0.4, 1));
                if (o <= 0.001) return null;
                return (
                  <g key={h.text} opacity={o} transform={`translate(${h.p * 140},${h.p * h.p * 40}) rotate(${h.p * 18},${CARD.x + 160},${h.y})`}>
                    <text x={CARD.x + 24} y={h.y} fontSize={21} fontFamily={font.mono} fontWeight={700} fill="#dbe6ee">
                      {h.text}
                    </text>
                  </g>
                );
              })}
              <Txt x={CARD_CX} y={(ROW1 + ROW2) / 2 + 4} size={26} weight={800} color={K.warn} opacity={n(S.allTag)}>
                all removed
              </Txt>
              <Txt x={CARD_CX} y={(ROW1 + ROW2) / 2 + 4} size={24} weight={700} color={K.warn} opacity={n(S.leakTag)}>
                no half-built answer leaks
              </Txt>
              <Txt x={CARD.x + 24} y={ROW1} size={21} anchor="start" color={MUTED} opacity={n(S.makesTag)}>
                Koa makes these itself
              </Txt>
              {n(S.plainRow) > 0.001 && (
                <text x={CARD.x + 24} y={ROW1} fontSize={21} fontFamily={font.mono} fontWeight={700} fill="#dbe6ee" opacity={clamp01(n(S.plainRow))}>
                  Content-Type: <tspan fill={K.warn}>text/plain</tspan>
                </text>
              )}
              {n(S.errHdr) > 0.001 && (() => {
                const u = n(S.errHdr);
                const tx = CARD.x + 24;
                return (
                  <text
                    x={lerp(e1[0] - 60, tx, u)}
                    y={lerp(e1[1], ROW2, u)}
                    fontSize={21}
                    fontFamily={font.mono}
                    fontWeight={700}
                    fill="#dbe6ee"
                    opacity={seg(u, 0, 0.3)}
                  >
                    err.headers <tspan fill={K.greenLight}>✓ applied</tspan>
                  </text>
                );
              })()}
            </g>
          )}
          {phase === 1 && (
            <g>
              <Txt x={CARD.x + 22} y={CARD.y + 32} size={21} mono anchor="start" color={MUTED}>
                ctx.response
              </Txt>
              <Stamp x={STAMP_XY[0]} y={STAMP_XY[1]} a={S418} w={110} h={62} />
              <text x={CARD.x + 150} y={CARD.y + 91} fontSize={22} fontFamily={font.mono} fontWeight={800} fill="#ffffff">
                {'{"message":"boom"}'}
              </text>
              <Txt x={CARD_CX} y={(ROW1 + ROW2) / 2 + 4} size={26} weight={800} color={K.violetLight} opacity={n(S.yourU)}>
                your status, your body: JSON
              </Txt>
            </g>
          )}
          {phase === 2 && (
            <g>
              <Txt x={CARD.x + 22} y={CARD.y + 32} size={21} anchor="start" color={MUTED}>
                an example response
              </Txt>
              <Stamp x={STAMP_XY[0]} y={STAMP_XY[1]} a={S200} w={110} h={62} />
              <text x={CARD.x + 160} y={CARD.y + 92} fontSize={30} fontFamily={font.mono} fontWeight={800} fill="#ffffff">
                'Hello Koa'
              </text>
              <Txt x={CARD_CX} y={(ROW1 + ROW2) / 2 + 4} size={26} weight={800} color={K.greenLight} opacity={n(S.successTag)}>
                success: 200 + body
              </Txt>
              {n(S.glassU) > 0.001 && (
                <g opacity={n(S.glassU)}>
                  <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={18} fill="#cfe8ff" opacity={0.12} stroke="#cfe8ff" strokeOpacity={0.6} strokeWidth={3} />
                  <path d={`M${CARD.x + 40},${CARD.y + CARD.h} L${CARD.x + 150},${CARD.y} L${CARD.x + 190},${CARD.y} L${CARD.x + 80},${CARD.y + CARD.h} Z`} fill="#ffffff" opacity={0.1} />
                  <g transform={`translate(${CARD.x + CARD.w - 40},${CARD.y + CARD.h - 44})`}>
                    <rect x={-14} y={0} width={28} height={22} rx={4} fill={K.warn} />
                    <path d="M-8,0 v-8 a8,8 0 0 1 16,0 v8" fill="none" stroke={K.warn} strokeWidth={4} />
                  </g>
                </g>
              )}
            </g>
          )}
        </g>
      )}
      {/* the broom sweeps the headers */}
      <Broom x={lerp(CARD.x + 10, CARD.x + CARD.w - 10, n(S.broomX))} y={(ROW1 + ROW2) / 2 - 20} opacity={n(S.broomU)} />
      {/* Content-Type and Content-Length bounce off */}
      {[
        { u: n(S.ctB), text: 'Content-Type', to: [CARD.x + 70, CARD.y + CARD.h - 4] as Pt },
        { u: n(S.clB), text: 'Content-Length', to: [CARD.x + 220, CARD.y + CARD.h - 4] as Pt },
      ].map((b) => {
        if (b.u <= 0.001 || b.u >= 0.999) return null;
        const from = E_R;
        const away: Pt = [b.to[0] - 40, 540];
        const hit = 0.45;
        const p: Pt =
          b.u < hit
            ? [lerp(from[0], b.to[0], b.u / hit), lerp(from[1], b.to[1], b.u / hit) - Math.sin((Math.PI * b.u) / hit) * 30]
            : [lerp(b.to[0], away[0], (b.u - hit) / (1 - hit)), lerp(b.to[1], away[1], ((b.u - hit) / (1 - hit)) ** 2)];
        return <FlyTag key={b.text} x={p[0]} y={p[1]} text={b.text} color={K.spark} opacity={1 - seg(b.u, 0.7, 1)} rot={b.u > hit ? (b.u - hit) * 50 : 0} crossed={seg(b.u, hit, hit + 0.1)} />;
      })}
      {/* headers already left the socket */}
      {(() => {
        const u = n(S.sentTag);
        if (u <= 0.001 || u >= 1.999) return null;
        const o = u <= 1 ? seg(u, 0, 0.3) : 1 - (u - 1);
        const y = lerp(ROW1 - 6, 74, clamp01(u));
        return <FlyTag x={CARD_CX + 40} y={y} text="headers already sent" color={K.tealRim} opacity={o} />;
      })()}

      {/* ---------------- the errors */}
      {/* the ghost of a resolution: the same way out */}
      {(() => {
        const g = n(S.ghost);
        if (g <= 0.001 || g >= 1.999) return null;
        const o = g <= 1 ? 1 : 1 - (g - 1);
        const a = polar(CX, CY, 40, A_OUT);
        const b = polar(CX, CY, NET0, A_OUT);
        const u = clamp01(g);
        const tip: Pt = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
        return (
          <g opacity={o}>
            <line x1={a[0]} y1={a[1]} x2={tip[0]} y2={tip[1]} stroke={K.tealRim} strokeWidth={4} strokeDasharray="8 8" opacity={0.8} />
            <Dot x={tip[0]} y={tip[1]} r={11} opacity={0.75} />
          </g>
        );
      })()}
      {/* the fork: catch, or let it climb */}
      {n(S.forkU) > 0.001 && (() => {
        const d = polar(CX, CY, 200, A_OUT);
        const fc = n(S.forkCatch);
        const fl = n(S.forkClimb);
        const nb = n(S.nobody);
        const cEnd: Pt = [d[0] + 10, d[1] - 92];
        const lEnd = polar(CX, CY, 262, A_OUT);
        return (
          <g opacity={n(S.forkU)}>
            {fc > 0.001 && (
              <g>
                <path d={`M${d[0]},${d[1]} Q${d[0] - 14},${d[1] - 50} ${cEnd[0]},${cEnd[1]}`} fill="none" stroke={K.cream} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - fc} />
                {fc > 0.98 && <Head x={cEnd[0]} y={cEnd[1]} deg={-62} color={K.cream} />}
                {nb > 0.001 && (
                  <g opacity={nb}>
                    <line x1={cEnd[0] - 14} y1={cEnd[1] - 4} x2={cEnd[0] + 10} y2={cEnd[1] + 24} stroke={K.spark} strokeWidth={5} strokeLinecap="round" />
                    <line x1={cEnd[0] + 10} y1={cEnd[1] - 4} x2={cEnd[0] - 14} y2={cEnd[1] + 24} stroke={K.spark} strokeWidth={5} strokeLinecap="round" />
                  </g>
                )}
              </g>
            )}
            <Txt x={cEnd[0] + 18} y={cEnd[1] - 8} size={26} anchor="start" weight={800} color={K.cream} opacity={seg(fc, 0.5, 1) * (1 - nb)} halo>
              catch
            </Txt>
            <Txt x={cEnd[0] + 16} y={cEnd[1] - 8} size={24} anchor="start" weight={800} color={K.sparkLight} opacity={nb} halo>
              nobody catches
            </Txt>
            {fl > 0.001 && (
              <g>
                <line x1={d[0]} y1={d[1]} x2={lerp(d[0], lEnd[0], fl)} y2={lerp(d[1], lEnd[1], fl)} stroke={K.sparkLight} strokeWidth={4} strokeDasharray="7 6" />
                {fl > 0.98 && <Head x={lEnd[0]} y={lEnd[1]} deg={-A_OUT} color={K.sparkLight} />}
              </g>
            )}
            <Txt x={lEnd[0] + 16} y={lEnd[1] + 40} size={24} anchor="start" weight={700} color={K.sparkLight} opacity={seg(fl, 0.5, 1)} halo>
              or let it climb
            </Txt>
          </g>
        );
      })()}

      {/* the first error: teal request, spark, rejected promise */}
      {dotOut < 0.999 && (
        <g opacity={1 - dotOut}>
          <Dot x={e1[0]} y={e1[1] + bob} r={15} opacity={1 - seg(sparkU, 0, 0.5)} />
          <Spark x={e1[0]} y={e1[1] + bob} r={lerp(10, 20, clamp01(sparkU)) * (1 - 0.3 * rejU)} spin={life * 2.4} opacity={clamp01(sparkU) * (1 - rejU)} />
          <RedDot x={e1[0]} y={e1[1] + bob} opacity={rejU} />
        </g>
      )}
      <Badge x={badgeXY[0]} y={badgeXY[1] + bob * (1 - badgeFly)} opacity={clamp01(n(S.badgeU)) * (1 - seg(badgeFly, 0.85, 1)) * (1 - dotOut)} />
      <FlyTag x={OE.x} y={NOTE_Y} text="expose = true" color={K.violetLight} opacity={clamp01(n(S.exposeTag))} />

      {/* the second error: climbs and is caught by your ring */}
      {(() => {
        const u = n(S.s2U);
        const hit = n(S.s2Hit);
        if (u <= 0.001 || hit >= 0.999) return null;
        const [x, y] = polar(CX, CY, n(S.s2R), A_OUT);
        return (
          <g>
            {hit > 0.001 && <circle cx={x} cy={y} r={20 + hit * 40} fill="none" stroke={K.violetLight} strokeWidth={4} opacity={1 - hit} />}
            <RedDot x={x} y={y} opacity={clamp01(u) * (1 - hit)} r={15 * (1 - 0.6 * hit)} />
          </g>
        );
      })()}

      {/* the third error: headers already sent */}
      {(() => {
        const u = n(S.s3U);
        if (u <= 0.001) return null;
        const [x, y] = errAt(n(S.s3R), n(S.s3Exit), NET1);
        return <RedDot x={x} y={y + bob} opacity={clamp01(u)} />;
      })()}
      <FlyTag x={OE.x} y={NOTE_Y} text="err.headerSent = true" color={K.tealRim} opacity={clamp01(n(S.hsTag))} />

      {/* the closing round trip: a teal request on success, a red rejection into the net */}
      {(() => {
        const q = n(S.tdQ);
        const tu = n(S.tdU);
        const te = n(S.tdExit);
        if (tu <= 0.001) return null;
        const trip: Trip = { cx: CX, cy: CY, aIn: 150, aOut: A_OUT, r0: NET1 };
        const p: Pt = te > 0.001 ? bez(ex.green[0], ex.green[1], ex.green[2], ex.green[3], te) : tripXY(trip, q);
        let d = tripD(trip, 0, Math.max(0.001, q));
        if (te > 0.001) {
          const pts: string[] = [];
          for (let i = 1; i <= 12; i++) {
            const [x, y] = bez(ex.green[0], ex.green[1], ex.green[2], ex.green[3], (te * i) / 12);
            pts.push(`L${x.toFixed(1)},${y.toFixed(1)}`);
          }
          d += ' ' + pts.join(' ');
        }
        return (
          <g>
            <path d={d} fill="none" stroke={K.tealRim} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" opacity={0.75} />
            <Dot x={p[0]} y={p[1]} r={15} opacity={clamp01(tu) * (1 - seg(te, 0.85, 1))} />
          </g>
        );
      })()}
      {(() => {
        const u = n(S.s4U);
        if (u <= 0.001) return null;
        const r = n(S.s4R);
        const e = n(S.s4Exit);
        const a = polar(CX, CY, 40, A_OUT);
        const b = polar(CX, CY, r, A_OUT);
        let d = `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}`;
        if (e > 0.001) {
          for (let i = 1; i <= 12; i++) {
            const [x, y] = bez(ex.red[0], ex.red[1], ex.red[2], ex.red[3], (e * i) / 12);
            d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
          }
        }
        const [x, y] = errAt(r, e, NET1);
        return (
          <g opacity={clamp01(u)}>
            <path d={d} fill="none" stroke={K.spark} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
            <RedDot x={x} y={y + bob} />
          </g>
        );
      })()}

      {/* ---------------- words in the top slot, one at a time */}
      <Txt x={SLOT[0]} y={SLOT[1]} size={34} mono weight={800} color={K.cream} opacity={n(S.codeU)}>
        ctx.throw(418, 'boom')
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={30} weight={800} color={K.sparkLight} opacity={n(S.rejTag)}>
        throw → rejected promise
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={30} weight={800} color={K.cream} opacity={n(S.likeTag)}>
        a rejection climbs like a result
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={24} mono weight={700} color={K.cream} opacity={n(S.chainU)}>
        fnMiddleware(ctx).then(…).catch(…)
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={32} weight={800} color={K.warn} opacity={n(S.sc1)}>
        scenario 1: default handler
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={32} weight={800} color={K.violetLight} opacity={n(S.sc2)}>
        scenario 2: your own catch
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={32} weight={800} color={K.violetLight} opacity={n(S.caught)}>
        caught, not rethrown
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={32} weight={800} color={K.cream} opacity={n(S.edgeTag)}>
        one edge case
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={30} weight={800} color={K.cream} opacity={n(S.backTag)}>
        event emitted, nothing rewritten
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={30} weight={800} color={K.sparkLight} opacity={n(S.killTag)}>
        unfinished response → destroyed
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={32} weight={800} color={K.cream} opacity={n(S.useTag)}>
        use pushes, compose folds
      </Txt>
      <Txt x={SLOT[0]} y={SLOT[1]} size={32} weight={800} color={K.tealLight} opacity={n(S.diveTag)}>
        dive → turn → climb
      </Txt>
      <Txt x={OE.x} y={NOTE_Y + 6} size={24} weight={800} color={K.sparkLight} opacity={n(S.someTag)}>
        someone, somewhere, catches it
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;
