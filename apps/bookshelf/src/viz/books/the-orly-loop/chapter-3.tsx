// ORLY Loop, chapter 3: a caption ribbon runs a rail of gates to the voice, is bounced, rewritten, and comes back as a timed waveform.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BAD,
  DIM,
  GOOD,
  Gate,
  INK,
  MONO,
  PAPER,
  PAPER_INK,
  StationRing,
  T,
  TEAL,
  TEAL_GLOW,
  TEAL_HI,
  Tick,
  Cross,
  UI,
  clamp01,
  lerp,
  seg,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'the-orly-loop-3';

// ───────── geometry ─────────
const RAIL_Y = 340;
const GATES = [600, 685, 770, 855, 940, 1025];
const GATE_Y0 = 262;
const GATE_Y1 = 418;
const GATE_NAMES = ['url', 'code punct', '', 'camelCase', '', 'acronym'];
const GATE_ROW = [458, 494, 458, 494, 458, 494];
const MIC = { x: 1150, y: 330 };
const COIN = { x: 1150, y: 214 };
const RIB_H = 60;
const RIB_X = 50;
const FS = 25; // ribbon text size

// rough text widths for laying out the ribbon
const sansW = (s: string) => s.length * FS * 0.52;
const monoW = (s: string) => s.length * FS * 0.6;
const PAD = 18;
const FIRST = 'The voice reads every caption.';
const PRE = 'Then ';
const IDENT = 'registerSlot()';
const POST = ' fires again.';
const PLAIN = 'registering the slot';
const W_FIRST = sansW(FIRST) + PAD * 2;
const W_BAD = sansW(PRE) + monoW(IDENT) + sansW(POST) + PAD * 2;
const W_GOOD = sansW(PRE) + sansW(PLAIN) + sansW(POST) + PAD * 2;
const STOP_X = GATES[3] - 14 - W_BAD; // ribbon left edge when it stops at the camelCase gate

// the screen above, where the code goes
const SCREEN = { x: 70, y: 70, w: 450, h: 150 };

// the recording: three captions, 0.6 s breaths between them
const PX = 46.3; // pixels per second
const WX0 = 80;
const wx = (t: number) => WX0 + t * PX;
const SEGS = [
  { a: 0, b: 5.7 },
  { a: 6.31, b: 12.25 },
  { a: 12.85, b: 18.3 },
];
const CUES = ['0.00 s', '6.31 s', '12.85 s'];
const END_T = 18.3;
const JUNK_T = 20.6;
const WAVE_Y = 340;
const BAR = 4;
const rand = mulberry32(31);
const WAVE: { x: number; h: number; junk: boolean }[] = [];
{
  let smooth = 0.5;
  for (let x = WX0; x <= wx(JUNK_T); x += BAR) {
    const t = (x - WX0) / PX;
    const inSeg = SEGS.some((s) => t >= s.a && t <= s.b);
    const junk = t > END_T;
    smooth = smooth * 0.55 + rand() * 0.45;
    const syll = 0.55 + 0.45 * Math.abs(Math.sin(t * 7.3 + rand() * 0.6));
    const h = junk ? 0.12 + rand() * 0.28 : inSeg ? Math.max(0.08, smooth * syll) : 0.03;
    WAVE.push({ x, h, junk });
  }
}
// one tick per character of each caption
const CHAR_COUNTS = [38, 41, 36];
const TICKS: number[] = [];
SEGS.forEach((s, i) => {
  for (let k = 0; k < CHAR_COUNTS[i]; k++) TICKS.push(s.a + ((s.b - s.a - 0.1) * k) / (CHAR_COUNTS[i] - 1));
});
// the zoomed word: "slot" in the first caption, its letters' times
const ZOOM_K = [22, 23, 24, 25];
const ZOOM_T = ZOOM_K.map((k) => (SEGS[0].b - SEGS[0].a - 0.1) * (k / (CHAR_COUNTS[0] - 1)));
const ZOOM_X0 = wx(ZOOM_T[0]);
const ZOOM_X1 = wx(ZOOM_T[3]);
const MANIFEST = { x: 740, y: 60, w: 260, h: 136 };

// ───────── timeline ─────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0
  const rib1 = tl.channel('rib1', 0);
  tl.tween(rib1, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const stationLabel = tl.channel('stationLabel', 0);
  tl.tween(stationLabel, 1, { at: voice.on(0, 'station'), dur: 0.5, ease: ease.enter });
  tl.tween(stationLabel, 0, { at: voice.on(0, 'refuses'), dur: 0.5, ease: ease.move });
  const mic = tl.channel('mic', 0);
  tl.tween(mic, 1, { at: voice.on(0, 'eleven'), dur: 0.6, ease: ease.pop });
  const rib1X = tl.channel('rib1X', 0);
  tl.tween(rib1X, 1, { at: voice.on(0, 'reads'), dur: 1.4, ease: ease.move });
  tl.tween(rib1X, 0, { at: voice.on(0, 'refuses') - 0.4, dur: 0.8, ease: ease.move });
  const gates = tl.channel('gates', 0);
  tl.tween(gates, 1, { at: voice.on(0, 'refuses'), dur: 1.3, ease: ease.linear });

  // line 1: the gauntlet
  const coin = tl.channel('coin', 0);
  tl.tween(coin, 1, { at: voice.on(1, 'cent'), dur: 0.5, ease: ease.pop });
  const named = tl.channel('named', 0); // how many gates have been named
  const nameAt = [voice.on(1, 'web'), voice.on(1, 'code'), voice.on(1, 'hex'), voice.on(1, 'identifiers'), voice.on(1, 'identifiers') + 0.45, voice.on(1, 'alphabet')];
  nameAt.forEach((at, i) => tl.tween(named, i + 1, { at, dur: 0.35, ease: ease.enter }));

  // line 2: the bad line rolls up to the camelCase gate
  const rib1Out = tl.channel('rib1Out', 0);
  tl.tween(rib1Out, 1, { at: voice.at(2) - 0.2, dur: 0.6, ease: ease.move });
  const rib2 = tl.channel('rib2', 0);
  tl.tween(rib2, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  const rib2X = tl.channel('rib2X', RIB_X);
  tl.tween(rib2X, STOP_X, { at: voice.on(2, 'function') - 0.2, dur: 1.2, ease: ease.move });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  const choke = tl.channel('choke', 0);
  tl.tween(choke, 1, { at: voice.on(2, 'reads fine'), dur: 0.5, ease: ease.enter });
  tl.tween(choke, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // line 3: bounced
  tl.tween(rib2X, RIB_X, { at: voice.on(3, 'bounced'), dur: 0.9, ease: ease.pop });
  const flag = tl.channel('flag', 0);
  tl.tween(flag, 1, { at: voice.on(3, 'flags'), dur: 0.4, ease: ease.pop });
  const term = tl.channel('term', 0);
  tl.tween(term, 1, { at: voice.on(3, 'exits'), dur: 0.5, ease: ease.enter });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(3, 'no narration'), dur: 0.5, ease: ease.pop });

  // line 4: move the name on screen; plain words for the voice
  const l3Out = tl.channel('l3Out', 0);
  tl.tween(l3Out, 1, { at: voice.at(4) + 1.0, dur: 0.6, ease: ease.move });
  const screen = tl.channel('screen', 0);
  tl.tween(screen, 1, { at: voice.on(4, 'move'), dur: 0.6, ease: ease.enter });
  const liftId = tl.channel('liftId', 0);
  tl.tween(liftId, 1, { at: voice.on(4, 'move'), dur: 2.0, ease: ease.move });
  const codeTag = tl.channel('codeTag', 0);
  tl.tween(codeTag, 1, { at: voice.on(4, 'on screen'), dur: 0.5, ease: ease.enter });
  const plain = tl.channel('plain', 0);
  tl.tween(plain, 1, { at: voice.on(4, 'plain'), dur: 0.7, ease: ease.move });
  const plainTag = tl.channel('plainTag', 0);
  tl.tween(plainTag, 1, { at: voice.on(4, 'voice'), dur: 0.5, ease: ease.enter });

  // line 5: it clears every gate
  const exampleOut = tl.channel('exampleOut', 0);
  const run = tl.channel('run', 0);
  tl.tween(run, 1, { at: voice.on(5, 'clears') - 0.5, dur: 1.4, ease: ease.move });
  const ear = tl.channel('ear', 0);
  tl.tween(ear, 1, { at: voice.on(5, 'rewritten'), dur: 1.0, ease: ease.linear });
  const allPass = tl.channel('allPass', 0);
  tl.tween(allPass, 1, { at: voice.on(5, 'gate'), dur: 0.5, ease: ease.pop });
  const swallow = tl.channel('swallow', 0);
  tl.tween(swallow, 1, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.move });
  const l4Out = tl.channel('l4Out', 0);
  tl.tween(l4Out, 1, { at: voice.on(5, 'this time'), dur: 0.5, ease: ease.move });

  // line 6: three clean lines join with breaths, one request
  const gatesOut = tl.channel('gatesOut', 0);
  tl.tween(gatesOut, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(exampleOut, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const three = tl.channel('three', 0);
  tl.tween(three, 1, { at: voice.on(6, 'clean'), dur: 0.6, ease: ease.enter });
  const join = tl.channel('join', 0);
  tl.tween(join, 1, { at: voice.on(6, 'joined'), dur: 1.1, ease: ease.move });
  const breath = tl.channel('breath', 0);
  tl.tween(breath, 1, { at: voice.on(6, 'natural'), dur: 0.5, ease: ease.enter });
  tl.tween(breath, 0, { at: voice.on(6, 'one request'), dur: 0.4, ease: ease.move });
  const pack = tl.channel('pack', 0);
  tl.tween(pack, 1, { at: voice.on(6, 'one request') - 0.1, dur: 0.6, ease: ease.move });
  const send = tl.channel('send', 0);
  tl.tween(send, 1, { at: voice.on(6, 'chapter') - 0.1, dur: 0.8, ease: ease.move });

  // line 7: the waveform comes back, a time for every character
  const wave = tl.channel('wave', 0);
  tl.tween(wave, 1, { at: voice.on(7, 'answer'), dur: 1.3, ease: ease.move });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(7, 'timestamp'), dur: 1.6, ease: ease.linear });
  const zoom = tl.channel('zoom', 0);
  tl.tween(zoom, 1, { at: voice.on(7, 'not every'), dur: 0.7, ease: ease.move });
  tl.tween(zoom, 0, { at: voice.at(8) + 0.2, dur: 0.5, ease: ease.move });
  const charLabel = tl.channel('charLabel', 0);
  tl.tween(charLabel, 1, { at: voice.on(7, 'timestamp'), dur: 0.5, ease: ease.enter });
  tl.tween(charLabel, 0, { at: voice.on(8, 'second') - 0.3, dur: 0.4, ease: ease.move });

  // line 8: three cues
  const lens = tl.channel('lens', 0);
  tl.tween(lens, 1, { at: voice.on(8, 'finding'), dur: 0.5, ease: ease.enter });
  const lensX = tl.channel('lensX', -1);
  tl.tween(lensX, 0, { at: voice.on(8, 'second') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(lensX, 1, { at: voice.on(8, 'first'), dur: 0.5, ease: ease.move });
  tl.tween(lensX, 2, { at: voice.on(8, 'starts'), dur: 0.5, ease: ease.move });
  tl.tween(lens, 0, { at: voice.on(8, 'three'), dur: 0.4, ease: ease.move });
  const pins = tl.channel('pins', 0);
  tl.tween(pins, 1, { at: voice.on(8, 'second'), dur: 0.3, ease: ease.pop });
  tl.tween(pins, 2, { at: voice.on(8, 'first') + 0.4, dur: 0.3, ease: ease.pop });
  tl.tween(pins, 3, { at: voice.on(8, 'starts') + 0.4, dur: 0.3, ease: ease.pop });
  const cueTag = tl.channel('cueTag', 0);
  tl.tween(cueTag, 1, { at: voice.on(8, 'three'), dur: 0.5, ease: ease.enter });

  // line 9: the manifest; the recording is the clock
  const manifest = tl.channel('manifest', 0);
  tl.tween(manifest, 1, { at: voice.on(9, 'ship') - 0.3, dur: 1.1, ease: ease.move });
  const mLabel = tl.channel('mLabel', 0);
  tl.tween(mLabel, 1, { at: voice.on(9, 'manifest'), dur: 0.5, ease: ease.enter });
  const play = tl.channel('play', -1);
  tl.set(play, 0, voice.on(9, 'playback'));
  tl.tween(play, 1, { at: voice.on(9, 'playback'), dur: voice.after(9, 'word') - voice.on(9, 'playback') + 0.3, ease: ease.linear });
  const clockTag = tl.channel('clockTag', 0);
  tl.tween(clockTag, 1, { at: voice.on(9, 'clock'), dur: 0.5, ease: ease.enter });
  tl.tween(clockTag, 0, { at: voice.on(10, 'mumbles'), dur: 0.4, ease: ease.move });

  // line 10: the trim; station three
  const junk = tl.channel('junk', 0);
  tl.tween(junk, 1, { at: voice.on(10, 'mumbles'), dur: 0.7, ease: ease.enter });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(10, 'cut') - 0.1, dur: 0.5, ease: ease.move });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(10, 'alignment'), dur: 0.9, ease: ease.move });
  const trimTag = tl.channel('trimTag', 0);
  tl.tween(trimTag, 1, { at: voice.on(10, 'alignment'), dur: 0.5, ease: ease.enter });
  const lit = tl.channel('lit', 2);
  tl.tween(lit, 3, { at: voice.on(10, 'station'), dur: 0.7, ease: ease.enter });
  const speak = tl.channel('speak', 0);
  tl.tween(speak, 1, { at: voice.on(10, 'speak') - 0.5, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, rib1, stationLabel, mic, rib1X, gates, coin, named, rib1Out, rib2, rib2X, example, choke, flag, term,
    lock, l3Out, screen, liftId, codeTag, plain, plainTag, exampleOut, run, ear, allPass, swallow, l4Out, gatesOut, three,
    join, breath, pack, send, wave, ticks, zoom, charLabel, lens, lensX, pins, cueTag, manifest, mLabel, play, clockTag,
    junk, cut, drop, trimTag, lit, speak,
  };
}
const scene = buildScene();

// ───────── pieces ─────────
function Mic({ x, y, u, speak, life }: { x: number; y: number; u: number; speak: number; life: number }) {
  if (u <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * u})`} opacity={clamp01(u * 1.5)}>
      <circle r={86} fill={TEAL_HI} opacity={0.06 + 0.05 * speak} />
      <rect x={-30} y={-62} width={60} height={96} rx={30} fill={`url(#${ID}-mic)`} stroke={TEAL_GLOW} strokeWidth={2} />
      {[-34, -20, -6, 8].map((yy) => (
        <path key={yy} d={`M-18,${yy} H18`} stroke="#0b3b3d" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
      ))}
      <path d="M-44,0 Q-44,52 0,52 Q44,52 44,0" fill="none" stroke="#9fb3c4" strokeWidth={6} strokeLinecap="round" />
      <path d="M0,52 V76 M-26,78 H26" stroke="#9fb3c4" strokeWidth={6} strokeLinecap="round" />
      {speak > 0 &&
        [0, 1, 2].map((k) => {
          const ph = (life * 0.9 + k / 3) % 1;
          return <path key={k} d={`M${-70 - ph * 40},${-40} Q${-90 - ph * 40},0 ${-70 - ph * 40},40`} fill="none" stroke={TEAL_GLOW} strokeWidth={5} strokeLinecap="round" opacity={speak * (1 - ph)} />;
        })}
      <T x={0} y={118} size={28} anchor="middle" weight={750}>
        Eleven Labs
      </T>
    </g>
  );
}

function Coin({ x, y, u, lock }: { x: number; y: number; u: number; lock: number }) {
  if (u <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${u})`}>
      <ellipse cx={0} cy={4} rx={26} ry={26} fill="#7c8794" />
      <circle r={26} fill="#cfd8e2" />
      <circle r={18} fill="none" stroke="#8e9aa8" strokeWidth={3} />
      {lock > 0 && (
        <g transform={`translate(22 12) scale(${0.6 + 0.4 * lock})`} opacity={lock}>
          <path d="M-9,-2 V-9 A9,9 0 0 1 9,-9 V-2" fill="none" stroke={BAD} strokeWidth={4.5} />
          <rect x={-13} y={-3} width={26} height={20} rx={4} fill={BAD} />
        </g>
      )}
    </g>
  );
}

/** the gate's icon or name */
function GateName({ i, u, flagged }: { i: number; u: number; flagged: number }) {
  if (u <= 0.001) return null;
  const x = GATES[i];
  const y = GATE_ROW[i];
  const col = flagged > 0.5 && i === 3 ? BAD : INK;
  if (i === 2)
    return (
      <g opacity={u} transform={`translate(${x} ${y - 9})`}>
        {['#f2645f', '#46c9bf', '#a78bfa'].map((c, k) => (
          <rect key={c} x={-27 + k * 19} y={-10} width={16} height={20} rx={3} fill={c} />
        ))}
      </g>
    );
  if (i === 4)
    return (
      <g opacity={u} transform={`translate(${x} ${y - 9})`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round">
        <path d="M-8,-16 Q-20,0 -8,16" />
        <path d="M8,-16 Q20,0 8,16" />
      </g>
    );
  return (
    <T x={x} y={y} size={26} anchor="middle" weight={700} mono={i === 3} color={col} opacity={u}>
      {GATE_NAMES[i]}
    </T>
  );
}

function Ribbon({ x, w, y = RAIL_Y, children, glow = 0, scaleX = 1, opacity = 1, anchorRight = false }: { x: number; w: number; y?: number; children?: ReactNode; glow?: number; scaleX?: number; opacity?: number; anchorRight?: boolean }) {
  if (opacity <= 0.001 || scaleX <= 0.001) return null;
  const ox = anchorRight ? x + w : x;
  return (
    <g transform={`translate(${ox} 0) scale(${scaleX} 1) translate(${-ox} 0)`} opacity={opacity}>
      {glow > 0 && <rect x={x - 8} y={y - RIB_H / 2 - 8} width={w + 16} height={RIB_H + 16} rx={RIB_H / 2 + 8} fill={GOOD} opacity={0.18 * glow} />}
      <rect x={x} y={y - RIB_H / 2} width={w} height={RIB_H} rx={14} fill={`url(#${ID}-ribbon)`} />
      <rect x={x + 6} y={y - RIB_H / 2 + 4} width={w - 12} height={8} rx={4} fill="#ffffff" opacity={0.5} />
      {children}
    </g>
  );
}

// ───────── render ─────────
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const mic = s.get(scene.mic);
  const gatesIn = s.get(scene.gates);
  const gatesOut = s.get(scene.gatesOut);
  const named = s.get(scene.named);
  const coin = s.get(scene.coin);
  const lock = s.get(scene.lock);
  const allPass = s.get(scene.allPass);

  const rib1 = s.get(scene.rib1) * (1 - s.get(scene.rib1Out));
  const rib1X = RIB_X + s.get(scene.rib1X) * 150;
  const rib1Y = RAIL_Y + s.get(scene.rib1Out) * 90;

  const rib2 = s.get(scene.rib2);
  const rib2X = s.get(scene.rib2X);
  const run = s.get(scene.run);
  const swallow = s.get(scene.swallow);
  const flag = s.get(scene.flag);
  const plain = s.get(scene.plain);
  const liftId = s.get(scene.liftId);
  const l3Out = s.get(scene.l3Out);
  const l4Out = s.get(scene.l4Out);
  const exampleU = s.get(scene.example) * (1 - s.get(scene.exampleOut));

  // the second ribbon: bad line, then the plain one, then the run through the rail
  const ribW = lerp(W_BAD, W_GOOD, plain);
  const runX = lerp(RIB_X, MIC.x - 40 - ribW, run);
  const r2x = run > 0 ? runX : rib2X;
  const r2Front = r2x + ribW;
  // the gates' state
  const gateState = GATES.map((gx, i) => {
    const passing = rib2 > 0 && swallow < 1 && r2Front > gx + 4 && r2x < gx + 40;
    const passedRun = run > 0 && r2Front > gx;
    const stopped = i === 3 && flag > 0 && run <= 0;
    const lead = rib2 > 0 && run <= 0 && plain <= 0 && rib2X > RIB_X + 20 && r2Front > gx && i < 3;
    return { pass: passedRun || lead || (passing && i < 3) ? 1 : 0, stop: stopped ? flag : 0 };
  });

  const identX0 = r2x + PAD + sansW(PRE);
  const identFly = {
    x: lerp(identX0, SCREEN.x + 210, liftId),
    y: lerp(RAIL_Y + 9, SCREEN.y + 104, liftId) - Math.sin(Math.PI * liftId) * 40,
  };

  // line 6
  const three = s.get(scene.three);
  const join = s.get(scene.join);
  const pack = s.get(scene.pack);
  const send = s.get(scene.send);
  const breath = s.get(scene.breath);

  // line 7+
  const wave = s.get(scene.wave);
  const ticks = s.get(scene.ticks);
  const zoom = s.get(scene.zoom);
  const lens = s.get(scene.lens);
  const lensX = s.get(scene.lensX);
  const pins = s.get(scene.pins);
  const manifest = s.get(scene.manifest);
  const play = s.get(scene.play);
  const junk = s.get(scene.junk);
  const cut = s.get(scene.cut);
  const drop = s.get(scene.drop);
  const speak = s.get(scene.speak);
  const playT = play >= 0 ? play * END_T : -1;

  const gateOpacity = gatesIn > 0 ? 1 - gatesOut : 0;

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-ribbon`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f8fa" />
          <stop offset="1" stopColor="#c9d6de" />
        </linearGradient>
        <linearGradient id={`${ID}-mic`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={TEAL_GLOW} />
          <stop offset="1" stopColor={TEAL} />
        </linearGradient>
        <linearGradient id={`${ID}-wave`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={TEAL_GLOW} />
          <stop offset="0.5" stopColor={TEAL_HI} />
          <stop offset="1" stopColor={TEAL_GLOW} />
        </linearGradient>
      </defs>

      {/* the rail */}
      {gatesOut < 1 && <rect x={40} y={RAIL_Y - 2} width={MIC.x - 100} height={4} rx={2} fill="#3b4a5c" opacity={(1 - gatesOut) * Math.min(1, rib1 + rib2 + gatesIn)} />}

      {/* the gates */}
      {gateOpacity > 0 &&
        GATES.map((gx, i) => {
          const u = clamp01(gatesIn * 6 - i);
          if (u <= 0) return null;
          const st = gateState[i];
          return (
            <g key={i} opacity={gateOpacity}>
              <g transform={`translate(0 ${(1 - u) * 60})`} opacity={u}>
                <Gate x={gx} y0={GATE_Y0} y1={GATE_Y1} w={20} pass={st.pass} stop={st.stop} mark={false} />
                {clamp01(named - i) > 0 && clamp01(named - i) < 1 && <circle cx={gx} cy={(GATE_Y0 + GATE_Y1) / 2} r={40 * clamp01(named - i)} fill="none" stroke={TEAL_GLOW} strokeWidth={4} opacity={1 - clamp01(named - i)} />}
              </g>
              <GateName i={i} u={clamp01(named - i)} flagged={flag * (1 - l3Out)} />
            </g>
          );
        })}
      {flag > 0 && run <= 0 && (
        <g opacity={1 - l3Out}>
          <Cross x={GATES[3]} y={GATE_Y0 - 30} r={22} u={flag} />
          <T x={GATES[3] + 32} y={GATE_Y0 - 22} size={26} weight={750} color={BAD} opacity={flag}>
            flagged
          </T>
        </g>
      )}

      {/* line 0: the first ribbon */}
      <Ribbon x={rib1X} y={rib1Y} w={W_FIRST} opacity={rib1}>
        <T x={rib1X + PAD} y={rib1Y + 9} size={FS} weight={650} color={PAPER_INK}>
          {FIRST}
        </T>
      </Ribbon>
      {rib1 > 0 && (
        <T x={rib1X + 4} y={rib1Y - 46} size={24} italic color={DIM} opacity={rib1}>
          a made-up caption
        </T>
      )}

      {/* lines 2–5: the line with a function name in it */}
      {rib2 > 0 && swallow < 1 && (
        <Ribbon x={r2x + swallow * 90} w={ribW} opacity={rib2 * (1 - swallow)} glow={Math.max(allPass, s.get(scene.ear) > 0 && s.get(scene.ear) < 1 ? Math.sin(Math.PI * s.get(scene.ear)) : 0)}>
          <text x={r2x + PAD} y={RAIL_Y + 9} fontSize={FS} fontWeight={650} fill={PAPER_INK} fontFamily={UI}>
            {PRE}
            {plain < 0.5 ? (
              <tspan fontFamily={MONO} fill={liftId > 0 ? 'transparent' : flag > 0 && l3Out < 1 ? '#c0392b' : '#0b5f60'}>
                {IDENT}
              </tspan>
            ) : (
              <tspan fill="#0b5f60">{PLAIN}</tspan>
            )}
            {POST}
          </text>
          {liftId > 0 && plain < 0.5 && <rect x={identX0} y={RAIL_Y - 16} width={monoW(IDENT)} height={30} rx={6} fill="none" stroke="#8a9aa8" strokeWidth={2} strokeDasharray="5 5" opacity={liftId} />}
        </Ribbon>
      )}
      {exampleU > 0 && rib2 > 0 && (
        <T x={r2x + 4} y={RAIL_Y - 46} size={24} italic color={DIM} opacity={exampleU * (1 - swallow)}>
          an example
        </T>
      )}
      {s.get(scene.choke) > 0 && (
        <T x={STOP_X + W_BAD / 2} y={RAIL_Y - 84} size={28} weight={750} anchor="middle" opacity={s.get(scene.choke)}>
          reads fine, sounds bad
        </T>
      )}
      {s.get(scene.term) > 0 && (
        <g opacity={s.get(scene.term) * (1 - l3Out)}>
          <rect x={RIB_X} y={RAIL_Y + 52} width={330} height={52} rx={10} fill="#160b0d" stroke={BAD} strokeWidth={2} />
          <T x={RIB_X + 18} y={RAIL_Y + 87} size={26} mono weight={700} color={BAD}>
            ✕ build stops
          </T>
        </g>
      )}

      {/* line 4: the screen, where the code goes */}
      {s.get(scene.screen) > 0 && (
        <g opacity={s.get(scene.screen) * (1 - l4Out)}>
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={16} fill="#0e1a23" stroke="#5b6b80" strokeWidth={2} />
          {/* the thing it names: a slot with a peg dropping in */}
          <rect x={SCREEN.x + 34} y={SCREEN.y + 50} width={110} height={70} rx={12} fill="none" stroke={TEAL_HI} strokeWidth={4} />
          <rect x={SCREEN.x + 72} y={SCREEN.y + 50 + 18 + 12 * Math.sin(life * 2.5)} width={34} height={34} rx={6} fill={TEAL_HI} />
          <T x={SCREEN.x + 24} y={SCREEN.y + 36} size={24} weight={750} color={TEAL_HI} opacity={s.get(scene.codeTag)}>
            code → on screen
          </T>
        </g>
      )}
      {liftId > 0 && plain < 1.01 && l4Out < 1 && (
        <g opacity={1 - l4Out}>
          <rect x={identFly.x - 10} y={identFly.y - 26} width={monoW(IDENT) + 20} height={38} rx={8} fill="#10262a" stroke={TEAL_HI} strokeWidth={2} />
          <T x={identFly.x} y={identFly.y} size={FS} mono weight={700} color={TEAL_GLOW}>
            {IDENT}
          </T>
        </g>
      )}
      {s.get(scene.plainTag) > 0 && (
        <T x={RIB_X + W_GOOD / 2} y={RAIL_Y - 84} size={28} weight={750} anchor="middle" color={GOOD} opacity={s.get(scene.plainTag) * (1 - l4Out)}>
          plain words → voice
        </T>
      )}

      {/* the coin */}
      <g opacity={1 - gatesOut}>
        <Coin x={COIN.x} y={COIN.y} u={coin} lock={lock * (1 - allPass)} />
        <T x={COIN.x - 40} y={COIN.y - 22} size={26} weight={750} anchor="end" color={BAD} opacity={lock * (1 - l3Out)}>
          no audio bought
        </T>
      </g>
      {allPass > 0 && (
        <g opacity={1 - gatesOut}>
          <Tick x={MIC.x - 120} y={GATE_Y0 - 40} r={30} u={allPass} />
          <T x={MIC.x - 164} y={GATE_Y0 - 30} size={28} weight={750} anchor="end" color={GOOD} opacity={allPass}>
            all gates pass
          </T>
        </g>
      )}

      {/* line 6: three clean lines join, with breaths; one request */}
      {three > 0 && pack < 1 &&
        SEGS.map((sg, i) => {
          const u = clamp01(three * 3 - i);
          const x0 = 120 + i * 40;
          const y0 = 190 + i * 74;
          const x1 = wx(sg.a);
          const w1 = wx(sg.b) - wx(sg.a);
          const x = lerp(x0, x1, join);
          const y = lerp(y0, RAIL_Y, join);
          const w = lerp(w1, w1, join);
          const px = lerp(x, 520, pack);
          return (
            <g key={i} opacity={u * (1 - pack)} transform={`translate(${px - x} 0) scale(1 1)`}>
              <rect x={x} y={y - 24} width={w * (1 - pack * 0.8)} height={48} rx={12} fill={`url(#${ID}-ribbon)`} />
              {[0, 1, 2, 3, 4].map((k) => (
                <rect key={k} x={x + 14 + k * ((w - 28) / 5)} y={y - 4} width={(w - 28) / 5 - 10} height={8} rx={4} fill="#5b6b80" />
              ))}
            </g>
          );
        })}
      {breath > 0 && (
        <g opacity={breath}>
          <path d={`M${wx(SEGS[0].b) + 2},${RAIL_Y + 34} V${RAIL_Y + 46} H${wx(SEGS[1].a) - 2} V${RAIL_Y + 34}`} fill="none" stroke={TEAL_GLOW} strokeWidth={3} />
          <T x={(wx(SEGS[0].b) + wx(SEGS[1].a)) / 2} y={RAIL_Y + 84} size={28} weight={750} anchor="middle" color={TEAL_GLOW}>
            paragraph break ≈ 0.6 s breath
          </T>
        </g>
      )}
      {pack > 0 && send < 1 && (
        <g transform={`translate(${lerp(520, MIC.x - 20, send)} ${lerp(RAIL_Y, MIC.y - 20, send)}) scale(${(0.4 + 0.6 * pack) * (1 - send * 0.6)})`} opacity={1 - clamp01(send * 1.5 - 0.5)}>
          <rect x={-70} y={-46} width={140} height={92} rx={10} fill={PAPER} />
          <path d="M-70,-46 L0,10 L70,-46" fill="none" stroke="#8a9aa8" strokeWidth={4} />
        </g>
      )}
      {pack > 0 && (
        <T x={520} y={RAIL_Y - 80} size={30} weight={750} anchor="middle" opacity={pack * (1 - s.get(scene.wave))}>
          one request per chapter
        </T>
      )}

      {/* lines 7–10: the waveform */}
      {wave > 0 && (
        <g>
          {WAVE.map((b, k) => {
            const from = (wx(JUNK_T) - b.x) / (wx(JUNK_T) - WX0);
            const u = clamp01((wave * 1.15 - from) * 6);
            if (u <= 0) return null;
            if (b.junk) {
              if (junk <= 0) return null;
              const dy = drop * 140;
              return (
                <rect key={k} x={b.x} y={WAVE_Y - b.h * 60 * junk + dy} width={2.6} height={Math.max(2, b.h * 120 * junk)} rx={1.3} fill="#8796a8" opacity={junk * (1 - drop)} />
              );
            }
            const lit = playT >= 0 && SEGS.findIndex((sg) => (b.x - WX0) / PX >= sg.a && (b.x - WX0) / PX <= sg.b) >= 0 && (b.x - WX0) / PX <= playT;
            const breathe = 1 + 0.12 * Math.sin(life * 3 + k * 0.35) * speak;
            const h = b.h * 200 * u * breathe;
            return <rect key={k} x={b.x} y={WAVE_Y - h / 2} width={2.6} height={Math.max(2, h)} rx={1.3} fill={lit ? TEAL_GLOW : `url(#${ID}-wave)`} opacity={lit ? 1 : 0.85} />;
          })}
        </g>
      )}
      {ticks > 0 &&
        TICKS.map((t, k) => {
          const u = clamp01(ticks * TICKS.length * 1.1 - k);
          if (u <= 0) return null;
          const inZoom = zoom > 0 && t >= ZOOM_T[0] - 0.01 && t <= ZOOM_T[3] + 0.01;
          return <rect key={k} x={wx(t) - 1} y={WAVE_Y + 86} width={2} height={inZoom ? 22 : 14} fill={inZoom ? TEAL_GLOW : '#c9d6df'} opacity={u} />;
        })}
      {s.get(scene.charLabel) > 0 && (
        <T x={WX0} y={WAVE_Y + 140} size={28} weight={750} opacity={s.get(scene.charLabel)}>
          a time for every character
        </T>
      )}
      {zoom > 0 && (
        <g opacity={zoom}>
          <path d={`M${ZOOM_X0 - 4},${WAVE_Y + 84} L330,214 M${ZOOM_X1 + 4},${WAVE_Y + 84} L830,214`} stroke={TEAL_GLOW} strokeWidth={2} opacity={0.6} />
          <g transform={`translate(580 140) scale(${0.5 + 0.5 * zoom})`}>
            <rect x={-250} y={-76} width={500} height={150} rx={18} fill="#0b141c" stroke={TEAL_GLOW} strokeWidth={3} />
            {['s', 'l', 'o', 't'].map((c, k) => (
              <g key={c} transform={`translate(${-165 + k * 110} 0)`}>
                <T x={0} y={4} size={52} mono weight={700} anchor="middle">
                  {c}
                </T>
                <rect x={-1.5} y={14} width={3} height={14} fill={TEAL_GLOW} />
                <T x={0} y={56} size={24} mono weight={600} anchor="middle" color={TEAL_GLOW}>
                  {ZOOM_T[k].toFixed(2)}
                </T>
              </g>
            ))}
            <T x={240} y={-50} size={22} italic anchor="end" color={DIM}>
              an example
            </T>
          </g>
        </g>
      )}

      {/* line 8: the lens finds each caption's first character, pins the cues */}
      {lens > 0 && lensX >= 0 && (
        <g transform={`translate(${wx(SEGS[Math.min(2, Math.floor(lensX))].a) + (lensX % 1) * (wx(SEGS[Math.min(2, Math.ceil(lensX))].a) - wx(SEGS[Math.min(2, Math.floor(lensX))].a))} ${WAVE_Y + 94})`} opacity={lens}>
          <circle r={24} fill={TEAL_GLOW} opacity={0.15} stroke={TEAL_GLOW} strokeWidth={4} />
          <path d="M17,17 L36,36" stroke={TEAL_GLOW} strokeWidth={8} strokeLinecap="round" />
        </g>
      )}
      {pins > 0 &&
        SEGS.map((sg, i) => {
          const u = clamp01(pins - i);
          if (u <= 0) return null;
          const x = wx(sg.a);
          const fire = playT >= sg.a && playT < sg.a + 0.9 ? 1 - (playT - sg.a) / 0.9 : 0;
          return (
            <g key={i}>
              <path d={`M${x},${WAVE_Y - 104} V${WAVE_Y + 104}`} stroke={INK} strokeWidth={3} opacity={u} />
              <circle cx={x} cy={WAVE_Y - 108} r={11 * (0.6 + 0.4 * u) + fire * 10} fill={TEAL_GLOW} opacity={u} />
              {fire > 0 && <circle cx={x} cy={WAVE_Y - 108} r={16 + (1 - fire) * 30} fill="none" stroke={TEAL_GLOW} strokeWidth={3} opacity={fire} />}
              <T x={i === 0 ? x - 8 : x} y={WAVE_Y - 132} size={28} mono weight={750} anchor={i === 0 ? 'start' : 'middle'} opacity={u}>
                {CUES[i]}
              </T>
            </g>
          );
        })}
      {s.get(scene.cueTag) > 0 && (
        <T x={WX0} y={WAVE_Y + 140} size={26} italic color={DIM} opacity={s.get(scene.cueTag)}>
          example cues
        </T>
      )}

      {/* line 9: the manifest, and playback with the sound as the clock */}
      {manifest > 0 && (
        <g>
          {CUES.map((c, i) => {
            const u = clamp01(manifest * 1.5 - i * 0.25);
            if (u >= 1) return null;
            const x0 = i === 0 ? wx(SEGS[0].a) + 40 : wx(SEGS[i].a);
            return (
              <T key={i} x={lerp(x0, MANIFEST.x + 40 + i * 80, u)} y={lerp(WAVE_Y - 132, MANIFEST.y + 114, u)} size={24} mono weight={700} anchor="middle" color={TEAL_GLOW} opacity={u * (1 - u) * 4}>
                {c.replace(' s', '')}
              </T>
            );
          })}
          <g opacity={clamp01(manifest * 2 - 0.6)}>
            <rect x={MANIFEST.x} y={MANIFEST.y} width={MANIFEST.w} height={MANIFEST.h} rx={14} fill="#0f1b24" stroke={TEAL_HI} strokeWidth={2.5} />
            <path d={`M${MANIFEST.x + MANIFEST.w - 34},${MANIFEST.y} V${MANIFEST.y + 26} H${MANIFEST.x + MANIFEST.w}`} fill="none" stroke={TEAL_HI} strokeWidth={2} />
            <T x={MANIFEST.x + 20} y={MANIFEST.y + 38} size={26} weight={800} color={TEAL_HI}>
              manifest
            </T>
            <T x={MANIFEST.x + 20} y={MANIFEST.y + 114} size={24} mono weight={700} opacity={clamp01(manifest * 2 - 1)}>
              0.00 · 6.31 · 12.85
            </T>
          </g>
          <T x={MANIFEST.x + 20} y={MANIFEST.y + 72} size={22} weight={650} color={DIM} opacity={s.get(scene.mLabel)}>
            the book's data file
          </T>
        </g>
      )}
      {playT >= 0 && playT <= END_T && (
        <g>
          <rect x={wx(playT) - 2} y={WAVE_Y - 90} width={4} height={180} rx={2} fill={BAD} />
          <path d={`M${wx(playT) - 9},${WAVE_Y - 96} h18 l-9,12 Z`} fill={BAD} />
        </g>
      )}
      {s.get(scene.clockTag) > 0 && (
        <T x={WX0} y={WAVE_Y - 182} size={28} weight={750} color={INK} opacity={s.get(scene.clockTag)}>
          the sound is the clock
        </T>
      )}

      {/* line 10: scissors at the last timed character */}
      {cut > 0 && (
        <g opacity={1 - clamp01((drop - 0.6) * 2.5)}>
          <path d={`M${wx(END_T) + 3},${WAVE_Y - 80} V${WAVE_Y + 80}`} stroke={WARN_LINE} strokeWidth={3} strokeDasharray="6 6" opacity={cut} />
          <g transform={`translate(${wx(END_T) + 3} ${lerp(WAVE_Y - 110, WAVE_Y + 40, cut)}) rotate(90)`}>
            <circle cx={-26} cy={-9} r={9} fill="none" stroke={INK} strokeWidth={4} />
            <circle cx={-26} cy={9} r={9} fill="none" stroke={INK} strokeWidth={4} />
            <path d={`M-18,-5 L${12 - seg(cut, 0, 1) * 4},${6 - Math.sin(cut * 12) * 4} M-18,5 L${12 - seg(cut, 0, 1) * 4},${-6 + Math.sin(cut * 12) * 4}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          </g>
        </g>
      )}
      {s.get(scene.trimTag) > 0 && (
        <T x={wx(END_T)} y={WAVE_Y + 176} size={26} weight={700} anchor="middle" opacity={s.get(scene.trimTag)}>
          trimmed to the last timed character
        </T>
      )}

      <Mic x={MIC.x} y={MIC.y} u={mic} speak={speak} life={life} />
      <StationRing
        lit={s.get(scene.lit)}
        below
        label="Station 3: the voice"
        labelU={Math.max(s.get(scene.stationLabel), clamp01(s.get(scene.lit) - 2))}
        pulse={2}
        pulseU={s.get(scene.lit) < 2.5 ? 0.5 + 0.5 * Math.sin(life * 2.4) : 0}
      />
    </Camera>
  );
}

const WARN_LINE = '#fde047';

export const vizScene = () => scene;
