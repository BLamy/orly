// Agent Browser & the Replay Tape, chapter 3: closing the browser starts a ring of six tries around the reel. Each try
// asks Replay about the recording, one second apart; on the third it is ready, and the reel flies up to Replay.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BrowserWindow,
  CastDefs,
  Check,
  Chip,
  Cross,
  DIM,
  FAIL_LIT,
  Glow,
  INK,
  KeyIcon,
  OK,
  PageSketch,
  PlayBadge,
  REC,
  Reel,
  TAPE_LIT,
  Txt,
  UI,
  VIDEO,
  WAIT,
  clamp,
  lerp,
  mixHex,
  smooth,
  stag,
  typed,
  windowBar,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'agent-browser-replay-tape-3';

const C = { x: 540, y: 290 }; // the ring
const R = 200;
const SLOT_R = 40;
const REEL_R = 70;
const slotAt = (k: number) => {
  const a = ((-90 + k * 60) * Math.PI) / 180;
  return { x: C.x + Math.cos(a) * R, y: C.y + Math.sin(a) * R, a };
};
const CLOUD_A = { x: 1056, y: 128, w: 260, h: 132 }; // small, top right
const CLOUD_B = { x: 450, y: 250, w: 540, h: 290 }; // the last picture
const COL = 1040; // right column

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const D = v.duration;

  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  const winU = tl.channel('winU', 1);
  const winDim = tl.channel('winDim', 0);
  const press = tl.channel('press', 0);
  const closeCmd = tl.channel('closeCmd', 0);
  const closeCmdOut = tl.channel('closeCmdOut', 0);
  const reelIn = tl.channel('reelIn', 0);
  const ring = tl.channel('ring', 0);
  const chip = tl.channel('chip', 0); // 0 none, 1 ready to hand off?, 2 still writing, 3 ready, 4 uploading…, 5 if none is ready
  const chipU = tl.channel('chipU', 0);
  const cloud = tl.channel('cloud', 0);
  const cloudMove = tl.channel('cloudMove', 0);
  const ptr = tl.channel('ptr', 0);
  const ptrOp = tl.channel('ptrOp', 0);
  const ask = tl.channel('ask', 0); // packet out, 0..1
  const answer = tl.channel('answer', 0); // packet back, 0..1
  const answerOk = tl.channel('answerOk', 0);
  const counter = tl.channel('counter', 0);
  const tryN = tl.channel('tryN', 1);
  const sixPulse = tl.channel('sixPulse', 0);
  const apart = tl.channel('apart', 0);
  const exampleTag = tl.channel('exampleTag', 0);
  const sweep = tl.channel('sweep', 0);
  const wait = [0, 1, 2, 3, 4, 5].map((k) => tl.channel(`wait${k}`, 0));
  const okS = tl.channel('ok3', 0);
  const unused = tl.channel('unused', 0);
  const unusedLbl = tl.channel('unusedLbl', 0);
  const upCmd = tl.channel('upCmd', 0);
  const upId = tl.channel('upId', 0);
  const fly = tl.channel('fly', 0);
  const arrow = tl.channel('arrow', 0);
  const solid = tl.channel('solid', 0);
  const ci = tl.channel('ci', 0);
  const key = tl.channel('key', 0);
  const alt = tl.channel('alt', 0);
  const altFill = tl.channel('altFill', 0);
  const none = tl.channel('none', 0);
  const shrug = tl.channel('shrug', 0);
  const shrugX = tl.channel('shrugX', 0);
  const report = tl.channel('report', 0);
  const reasons = tl.channel('reasons', 0);
  const altOut = tl.channel('altOut', 0);
  const uploaded = tl.channel('uploaded', 0);
  const oneRec = tl.channel('oneRec', 0);
  const other = tl.channel('other', 0);
  const otherLbl = tl.channel('otherLbl', 0);
  const spin = tl.channel('spin', 0);
  tl.tween(spin, 26, { at: 0, dur: D, ease: ease.linear });

  const setChip = (k: number, at: number) => {
    tl.set(chip, k, at);
    tl.set(chipU, 0, at);
    tl.tween(chipU, 1, { at, dur: 0.4, ease: ease.enter });
  };
  /** one try: the question goes to Replay and an answer comes back */
  const askAt = (out: number, back: number) => {
    tl.set(ask, 0, out);
    tl.tween(ask, 1, { at: out, dur: 0.7, ease: ease.move });
    tl.set(answer, 0, back);
    tl.tween(answer, 1, { at: back, dur: 0.6, ease: ease.move });
  };

  // — line 0: close starts a loop —
  tl.tween(winDim, 1, { at: v.on(0, 'end'), dur: 0.6, ease: ease.enter });
  tl.tween(closeCmd, 1, { at: v.on(0, 'Agent') - 0.05, dur: 0.8, ease: ease.linear });
  const pressAt = v.on(0, 'close');
  tl.tween(press, 1, { at: pressAt, dur: 0.15, ease: ease.enter });
  tl.tween(press, 0, { at: pressAt + 0.15, dur: 0.2, ease: ease.enter });
  tl.tween(winU, 0, { at: pressAt + 0.25, dur: 0.8, ease: ease.move });
  tl.tween(reelIn, 1, { at: pressAt + 0.55, dur: 0.6, ease: ease.pop });
  tl.tween(ring, 1, { at: v.on(0, 'loop') - 0.3, dur: 1.2, ease: ease.draw });
  setChip(1, v.on(0, 'ready') - 0.1);

  // — line 1: ask Replay, up to six times, a second apart; still being written —
  const L1 = v.at(1);
  tl.tween(closeCmdOut, 1, { at: L1, dur: 0.4, ease: ease.enter });
  tl.tween(cloud, 1, { at: L1, dur: 0.6, ease: ease.enter });
  tl.tween(ptrOp, 1, { at: v.on(1, 'asks') - 0.1, dur: 0.4, ease: ease.enter });
  askAt(v.on(1, 'asks'), v.on(1, 'first'));
  tl.tween(counter, 1, { at: v.on(1, 'six') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sixPulse, 1, { at: v.on(1, 'up'), dur: 0.9, ease: ease.linear });
  tl.tween(apart, 1, { at: v.on(1, 'second') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(exampleTag, 1, { at: v.on(1, 'first'), dur: 0.4, ease: ease.enter });
  const written = v.on(1, 'still');
  setChip(2, written - 0.05);
  tl.tween(wait[0], 1, { at: written, dur: 0.5, ease: ease.enter });

  // — line 2: one second later, the same question —
  const later = v.on(2, 'One');
  tl.tween(sweep, 1, { at: later, dur: 1.0, ease: ease.linear });
  tl.tween(ptr, 1, { at: later, dur: 1.0, ease: ease.linear });
  tl.set(tryN, 2, later + 1.0);
  askAt(later + 1.0, v.on(2, 'patience') - 0.5);
  tl.tween(wait[1], 1, { at: v.on(2, 'patience') + 0.1, dur: 0.5, ease: ease.enter });

  // — line 3: on the third try it is ready, and the loop stops —
  const third = v.on(3, 'third');
  tl.set(sweep, 0, third - 0.95);
  tl.tween(sweep, 1, { at: third - 0.95, dur: 1.0, ease: ease.linear });
  tl.tween(ptr, 2, { at: third - 0.95, dur: 1.0, ease: ease.linear });
  tl.set(tryN, 3, third + 0.05);
  askAt(third + 0.05, v.on(3, 'finishes') - 0.55);
  tl.set(answerOk, 1, v.on(3, 'finishes') - 0.55);
  const fin = v.on(3, 'finishes');
  setChip(3, fin);
  tl.tween(okS, 1, { at: fin, dur: 0.5, ease: ease.pop });
  tl.tween(unused, 1, { at: v.on(3, 'stops') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(unusedLbl, 1, { at: v.on(3, 'stops'), dur: 0.5, ease: ease.enter });

  // — line 4: replayio upload <recording id>; the reel goes to Replay —
  const L4 = v.at(4);
  tl.tween(counter, 0, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(exampleTag, 0, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(unusedLbl, 0, { at: L4, dur: 0.4, ease: ease.enter });
  tl.tween(upCmd, 1, { at: v.on(4, 'replayio') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(upId, 1, { at: v.on(4, 'recording') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(arrow, 1, { at: v.on(4, 'sending') - 0.3, dur: 0.6, ease: ease.draw });
  setChip(4, v.on(4, 'sending'));
  tl.tween(fly, 1, { at: v.on(4, 'sending'), dur: 1.1, ease: ease.move });

  // — line 5: in CI, nobody is watching; the key is set —
  const L5 = v.at(5);
  tl.tween(upCmd, 0, { at: L5, dur: 0.4, ease: ease.enter });
  tl.tween(upId, 0, { at: L5, dur: 0.4, ease: ease.enter });
  tl.tween(ci, 1, { at: v.on(5, 'without') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(key, 1, { at: v.on(5, 'Replay') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(solid, 1, { at: v.on(5, 'set') - 0.1, dur: 0.4, ease: ease.enter });

  // — line 6: if none of the six is ever ready, it reports why —
  const L6 = v.at(6);
  tl.tween(ci, 0, { at: L6, dur: 0.4, ease: ease.enter });
  tl.tween(key, 0, { at: L6, dur: 0.01, ease: ease.linear });
  tl.tween(arrow, 0, { at: L6, dur: 0.4, ease: ease.enter });
  tl.tween(cloud, 0, { at: L6, dur: 0.4, ease: ease.enter });
  tl.tween(alt, 1, { at: L6, dur: 0.4, ease: ease.enter });
  [0, 1, 2, 3, 4, 5].forEach((k) => tl.tween(wait[k], 0, { at: L6, dur: 0.3, ease: ease.enter }));
  tl.tween(okS, 0, { at: L6, dur: 0.3, ease: ease.enter });
  tl.tween(unused, 0, { at: L6, dur: 0.3, ease: ease.enter });
  tl.tween(ptrOp, 0, { at: L6, dur: 0.2, ease: ease.enter });
  setChip(5, L6 + 0.1);
  tl.tween(altFill, 1, { at: v.on(6, 'none') - 0.05, dur: 0.8, ease: ease.linear });
  tl.set(ptr, 5, v.on(6, 'none') + 0.5);
  tl.tween(ptrOp, 1, { at: v.on(6, 'none') + 0.5, dur: 0.3, ease: ease.enter });
  tl.tween(none, 1, { at: v.on(6, 'ever') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(shrug, 1, { at: v.on(6, 'does') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(shrugX, 1, { at: v.on(6, 'shrug') - 0.05, dur: 0.35, ease: ease.move });
  tl.tween(report, 1, { at: v.on(6, 'reports') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(reasons, 1, { at: v.on(6, 'still') - 0.05, dur: 0.01, ease: ease.linear });
  tl.tween(reasons, 2, { at: v.on(6, 'already') - 0.05, dur: 0.01, ease: ease.linear });
  tl.tween(reasons, 3, { at: v.on(6, 'nothing') - 0.05, dur: 0.01, ease: ease.linear });

  // — line 7: one recording, off the machine; the other witness —
  const L7 = v.at(7);
  tl.tween(altOut, 1, { at: L7, dur: 0.5, ease: ease.enter });
  tl.tween(cloud, 1, { at: L7, dur: 0.5, ease: ease.enter });
  tl.tween(cloudMove, 1, { at: L7, dur: 1.1, ease: ease.move });
  tl.tween(oneRec, 1, { at: v.on(7, 'recording') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(uploaded, 1, { at: v.on(7, 'safely') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(other, 1, { at: v.on(7, 'only') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(otherLbl, 1, { at: v.on(7, 'witnesses') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl,
    clock,
    winU,
    winDim,
    press,
    closeCmd,
    closeCmdOut,
    reelIn,
    ring,
    chip,
    chipU,
    cloud,
    cloudMove,
    ptr,
    ptrOp,
    ask,
    answer,
    answerOk,
    counter,
    tryN,
    sixPulse,
    apart,
    exampleTag,
    sweep,
    wait,
    okS,
    unused,
    unusedLbl,
    upCmd,
    upId,
    fly,
    arrow,
    solid,
    ci,
    key,
    alt,
    altFill,
    none,
    shrug,
    shrugX,
    report,
    reasons,
    altOut,
    uploaded,
    oneRec,
    other,
    otherLbl,
    spin,
  };
}
const scene = buildScene();

const CHIPS: Record<number, { text: string; color: string }> = {
  1: { text: 'ready to hand off?', color: INK },
  2: { text: 'still writing', color: WAIT },
  3: { text: 'ready', color: OK },
  4: { text: 'uploading…', color: TAPE_LIT },
  5: { text: 'if none is ever ready', color: DIM },
};

/** Replay, drawn as a cloud. */
function Cloud({ x, y, w, h, opacity, glow = 0 }: { x: number; y: number; w: number; h: number; opacity: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  const bumps = [
    { cx: -0.27, cy: 0.08, r: 0.3 },
    { cx: -0.02, cy: -0.14, r: 0.4 },
    { cx: 0.26, cy: 0.0, r: 0.32 },
  ];
  const base = { x: x - w * 0.44, y: y - h * 0.02, w: w * 0.88, h: h * 0.5 };
  const shapes = (stroke: boolean) => (
    <g fill={stroke ? 'none' : `url(#agent-browser-replay-tape-cloud)`} stroke={stroke ? TAPE_LIT : 'none'} strokeWidth={stroke ? 6 : 0}>
      {bumps.map((b, i) => (
        <circle key={i} cx={x + b.cx * w} cy={y + b.cy * h} r={b.r * h} />
      ))}
      <rect x={base.x} y={base.y} width={base.w} height={base.h} rx={base.h / 2} />
    </g>
  );
  return (
    <g opacity={opacity}>
      <Glow x={x} y={y} r={w * 0.7} color={TAPE_LIT} opacity={0.4 + glow * 0.6} />
      {shapes(true)}
      {shapes(false)}
    </g>
  );
}

/** An empty chair: nobody at the desk. */
function Chair({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g stroke="#9fb3c2" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={`M ${x - 22 * s} ${y - 50 * s} L ${x - 22 * s} ${y} L ${x + 24 * s} ${y}`} />
      <path d={`M ${x - 22 * s} ${y} L ${x - 26 * s} ${y + 34 * s} M ${x + 24 * s} ${y} L ${x + 28 * s} ${y + 34 * s}`} />
      <path d={`M ${x - 30 * s} ${y - 50 * s} L ${x - 14 * s} ${y - 50 * s}`} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const t = s.get(sc.clock);
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);

  const altOut = s.get(sc.altOut);
  const ringOp = 1 - altOut;
  const ringU = s.get(sc.ring);

  // — cloud and reel positions —
  const cm = smooth(s.get(sc.cloudMove));
  const cl = {
    x: lerp(CLOUD_A.x, CLOUD_B.x, cm),
    y: lerp(CLOUD_A.y, CLOUD_B.y, cm),
    w: lerp(CLOUD_A.w, CLOUD_B.w, cm),
    h: lerp(CLOUD_A.h, CLOUD_B.h, cm),
  };
  const cloudOp = s.get(sc.cloud);
  const fly = s.get(sc.fly);
  const inCloud = { x: cl.x - cl.w * 0.2, y: cl.y - cl.h * 0.02, r: cl.h * 0.27 };
  // the reel rises in an arc from the ring to the cloud
  const fu = smooth(fly);
  const ctrl = { x: 820, y: 40 };
  const bez = (a: number, b: number, c: number, u: number) => (1 - u) * (1 - u) * a + 2 * (1 - u) * u * b + u * u * c;
  const reel = {
    x: bez(C.x, ctrl.x, inCloud.x, fu),
    y: bez(C.y, ctrl.y, inCloud.y, fu),
    r: lerp(REEL_R, inCloud.r, fu),
  };
  const reelIn = s.get(sc.reelIn);
  const alt = s.get(sc.alt);
  // in line 6 the reel is up in the cloud, which has gone; a dashed ghost reel stands in the ring
  const reelOp = reelIn * (fly > 0.99 ? cloudOp : 1);

  // — ring —
  const ticks: ReactNode[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = R - 26;
    const r2 = i % 10 === 0 ? R - 38 : R - 32;
    ticks.push(<line key={i} x1={C.x + Math.cos(a) * r1} y1={C.y + Math.sin(a) * r1} x2={C.x + Math.cos(a) * r2} y2={C.y + Math.sin(a) * r2} stroke={TAPE_LIT} strokeOpacity={0.3} strokeWidth={i % 10 === 0 ? 2.5 : 1.5} />);
  }
  const circ = 2 * Math.PI * R;
  const ptr = s.get(sc.ptr);
  const ptrOp = s.get(sc.ptrOp) * ringOp;
  const pa = ((-90 + ptr * 60) * Math.PI) / 180;
  const sixP = s.get(sc.sixPulse);
  const altFill = s.get(sc.altFill);
  const unused = s.get(sc.unused);
  const okS = s.get(sc.okS);

  const slots: ReactNode[] = [];
  for (let k = 0; k < 6; k++) {
    const p = slotAt(k);
    const pop = clamp(ringU * 7 - 1 - k * 0.8);
    if (pop <= 0.01) continue;
    const w = Math.max(s.get(sc.wait[k]), alt > 0.01 ? stag(altFill, k, 6, 1.2) : 0);
    const ok = k === 2 ? okS : 0;
    const dim = k >= 3 ? unused : 0;
    const flash = sixP > 0 && sixP < 1 ? clamp(1 - Math.abs(sixP * 7 - 0.5 - k)) : 0;
    let fill = mixHex('#0e1a22', '#1d3149', w);
    let stroke = mixHex('#5b7080', WAIT, w);
    if (ok > 0.01) {
      fill = mixHex(fill, '#0f3a2c', ok);
      stroke = mixHex(stroke, OK, ok);
    }
    const here = ptrOp > 0.01 && Math.abs(ptr - k) < 0.5 ? 1 - Math.abs(ptr - k) * 2 : 0;
    slots.push(
      <g key={k} opacity={smooth(pop) * (1 - 0.65 * dim)} transform={`translate(${p.x}, ${p.y}) scale(${0.6 + 0.4 * smooth(pop) + 0.12 * flash})`}>
        {(w > 0.05 || ok > 0.05) && <circle r={SLOT_R * 1.5} fill={ok > 0.5 ? OK : WAIT} opacity={0.12} />}
        <circle r={SLOT_R} fill={fill} stroke={stroke} strokeWidth={4} strokeDasharray={dim > 0.5 ? '7 6' : undefined} />
        <circle r={SLOT_R + 8} fill="none" stroke={INK} strokeWidth={3} opacity={here * 0.9 + flash * 0.8} />
        <text y={12} fontSize={34} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={INK}>
          {k + 1}
        </text>
      </g>,
    );
  }

  // — the pointer: a bright notch outside the ring —
  // it sits inside the ring, between the reel and the slot, and points out at the slot
  const pr = R - 72;
  const px = C.x + Math.cos(pa) * pr;
  const py = C.y + Math.sin(pa) * pr;
  const pointer =
    ptrOp > 0.01 ? (
      <g opacity={ptrOp}>
        <path
          d={`M ${C.x + Math.cos(pa) * (R - 48)} ${C.y + Math.sin(pa) * (R - 48)} L ${px + Math.cos(pa + Math.PI / 2) * 14} ${py + Math.sin(pa + Math.PI / 2) * 14} L ${px - Math.cos(pa + Math.PI / 2) * 14} ${py - Math.sin(pa + Math.PI / 2) * 14} Z`}
          fill={REC}
        />
      </g>
    ) : null;

  // — the one-second sweep at the centre —
  const sw = s.get(sc.sweep);
  const sweepNode =
    sw > 0.001 && sw < 0.999 ? (
      <g>
        <path
          d={`M ${C.x} ${C.y} L ${C.x} ${C.y - REEL_R - 14} A ${REEL_R + 14} ${REEL_R + 14} 0 ${sw > 0.5 ? 1 : 0} 1 ${C.x + Math.sin(sw * Math.PI * 2) * (REEL_R + 14)} ${C.y - Math.cos(sw * Math.PI * 2) * (REEL_R + 14)} Z`}
          fill={REC}
          opacity={0.16}
        />
        <line x1={C.x} y1={C.y} x2={C.x + Math.sin(sw * Math.PI * 2) * (REEL_R + 18)} y2={C.y - Math.cos(sw * Math.PI * 2) * (REEL_R + 18)} stroke={REC} strokeWidth={4} strokeLinecap="round" />
        <Txt x={C.x - 104} y={C.y - 96} size={30} weight={800} color={REC}>
          1 s
        </Txt>
      </g>
    ) : null;

  // — packets between the reel and Replay —
  const ask = s.get(sc.ask);
  const answer = s.get(sc.answer);
  const P0 = { x: C.x + 70, y: C.y - 70 };
  const P1 = { x: CLOUD_A.x - CLOUD_A.w * 0.42, y: CLOUD_A.y + 10 };
  const PC = { x: 840, y: 120 };
  const packet = (u: number, back: boolean, color: string, key: string) => {
    if (u <= 0.001 || u >= 0.999) return null;
    const uu = back ? 1 - u : u;
    const x = bez(P0.x, PC.x, P1.x, uu);
    const y = bez(P0.y, PC.y, P1.y, uu);
    return (
      <g key={key}>
        <Glow x={x} y={y} r={36} color={color} />
        <circle cx={x} cy={y} r={11} fill={color} />
      </g>
    );
  };
  const askPath = `M ${P0.x} ${P0.y} Q ${PC.x} ${PC.y} ${P1.x} ${P1.y}`;
  const talking = cloudOp > 0.01 && fly < 0.01 && s.get(sc.ptrOp) > 0.01;

  // — chip under the reel —
  const chipK = Math.round(s.get(sc.chip));
  const chipU = s.get(sc.chipU);
  const chipInfo = CHIPS[chipK];
  const chipY = fly > 0.01 && chipK === 4 ? lerp(C.y + REEL_R + 44, cl.y + cl.h * 0.5 + 38, smooth(fly)) : C.y + REEL_R + 42;
  const chipX = fly > 0.01 && chipK === 4 ? lerp(C.x, cl.x, smooth(fly)) : C.x;

  // — window in line 0 —
  const wU = s.get(sc.winU);
  const W = { w: 470 * (0.2 + 0.8 * smooth(wU)), h: 296 * (0.2 + 0.8 * smooth(wU)) };
  const wx = C.x - W.w / 2;
  const wy = C.y - W.h / 2;
  const bar = windowBar(W.h);
  const pr2 = s.get(sc.press);

  const counter = s.get(sc.counter);
  const tryN = Math.round(s.get(sc.tryN));
  const ci = s.get(sc.ci);
  const keyU = s.get(sc.key);
  const solid = s.get(sc.solid);
  const arrowU = s.get(sc.arrow);
  const reasons = s.get(sc.reasons);
  const reportU = s.get(sc.report);

  const arrowPath = `M ${C.x + 60} ${C.y - REEL_R - 30} Q ${ctrl.x} ${ctrl.y + 40} ${CLOUD_A.x - CLOUD_A.w * 0.5} ${CLOUD_A.y + 20}`;

  return (
    <g>
      <CastDefs />
      <defs>
        <linearGradient id={`${ID}-ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#173a42" />
          <stop offset="1" stopColor="#0b1d22" />
        </linearGradient>
      </defs>

      {/* the ring of six tries */}
      {ringU > 0.01 && ringOp > 0.01 && (
        <g opacity={ringOp}>
          <circle cx={C.x} cy={C.y} r={R} fill="none" stroke={`url(#${ID}-ring)`} strokeWidth={34} strokeDasharray={`${circ * ringU} ${circ}`} transform={`rotate(-90, ${C.x}, ${C.y})`} />
          <circle cx={C.x} cy={C.y} r={R + 17} fill="none" stroke={TAPE_LIT} strokeOpacity={0.45} strokeWidth={2} strokeDasharray={`${(circ + 107) * ringU} ${circ + 200}`} transform={`rotate(-90, ${C.x}, ${C.y})`} />
          <circle cx={C.x} cy={C.y} r={R - 17} fill="none" stroke={TAPE_LIT} strokeOpacity={0.3} strokeWidth={1.5} strokeDasharray={`${(circ - 107) * ringU} ${circ}`} transform={`rotate(-90, ${C.x}, ${C.y})`} />
          <g opacity={ringU}>{ticks}</g>
          {slots}
          {pointer}
        </g>
      )}
      {sweepNode}

      {/* the question going up to Replay, and the answer coming back */}
      {talking && <path d={askPath} fill="none" stroke={TAPE_LIT} strokeOpacity={0.3} strokeWidth={2} strokeDasharray="6 8" />}
      {talking && packet(ask, false, REC, 'ask')}
      {talking && packet(answer, true, s.get(sc.answerOk) > 0.5 ? OK : WAIT, 'answer')}

      {/* the upload path */}
      {arrowU > 0.01 && (
        <path
          d={arrowPath}
          fill="none"
          stroke={TAPE_LIT}
          strokeWidth={4 + 2 * solid}
          strokeDasharray={solid > 0.5 ? undefined : '12 10'}
          opacity={arrowU * (0.5 + 0.5 * solid)}
        />
      )}

      <Cloud x={cl.x} y={cl.y} w={cl.w} h={cl.h} opacity={cloudOp} glow={s.get(sc.uploaded) + (talking ? 0.3 * (ask > 0.95 && answer < 0.05 ? pulse : 0) : 0)} />
      <Txt x={cl.x + cl.w * 0.18} y={cl.y + cl.h * 0.12 + 8} size={lerp(30, 44, cm)} weight={800} color={INK} opacity={cloudOp} halo={false}>
        Replay
      </Txt>

      {/* the browser window that closes into the reel */}
      {wU > 0.01 && (
        <g opacity={smooth(wU * 1.5)}>
          <BrowserWindow x={wx} y={wy} w={W.w} h={W.h} url={W.h > 250 ? 'app.example.com' : undefined}>
            <PageSketch x={wx + 16} y={wy + bar + 12} w={W.w - 32} h={W.h - bar - 24} fill={1} opacity={1 - 0.6 * s.get(sc.winDim)} />
          </BrowserWindow>
          <g transform={`translate(${wx + W.w - 34}, ${wy - 26}) scale(${1 - 0.15 * pr2})`}>
            <rect x={-62} y={-24} width={124} height={48} rx={24} fill={mixHex('#2a1615', '#5a201d', pr2)} stroke={FAIL_LIT} strokeWidth={3} />
            <text x={0} y={10} fontSize={28} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={INK}>
              close
            </text>
          </g>
        </g>
      )}

      {/* the reel, and a dashed ghost of it while the other case is shown */}
      <Reel x={reel.x} y={reel.y} r={reel.r} spin={s.get(sc.spin)} wound={1} rim={s.get(sc.okS) > 0.5 && fly < 0.5 ? mixHex(TAPE_LIT, OK, 0.6) : TAPE_LIT} opacity={reelOp * clamp(reelIn * 2)} />
      {alt > 0.01 && altOut < 0.99 && (
        <g opacity={alt * (1 - altOut)}>
          <circle cx={C.x} cy={C.y} r={REEL_R} fill="none" stroke={WAIT} strokeWidth={3} strokeDasharray="10 8" />
          <circle cx={C.x} cy={C.y} r={REEL_R * 0.3} fill="none" stroke={WAIT} strokeWidth={2.5} strokeDasharray="6 6" />
        </g>
      )}
      {chipInfo && chipU > 0.01 && (chipK !== 4 || fly < 0.999 || cloudOp > 0.01) && (chipK !== 5 || altOut < 0.99) && (
        <Txt x={chipX} y={chipY} size={chipK === 5 ? 24 : 28} weight={800} color={chipInfo.color} opacity={chipU * (chipK === 5 ? 1 - altOut : 1) * (chipK === 4 ? 1 - s.get(sc.alt) : 1)}>
          {chipInfo.text}
        </Txt>
      )}

      {/* line 0: the command */}
      <Txt x={60} y={84} size={38} anchor="start" mono weight={700} color={INK} opacity={(s.get(sc.closeCmd) > 0 ? 1 : 0) * (1 - s.get(sc.closeCmdOut))}>
        {typed('agent-browser close', s.get(sc.closeCmd))}
      </Txt>

      {/* lines 1 to 3: the counter */}
      {counter > 0.01 && (
        <g opacity={counter}>
          <Txt x={COL - 150} y={372} size={34} anchor="start" color={DIM} weight={700}>
            try
          </Txt>
          <Txt x={COL - 30} y={392} size={120} weight={800} color={INK}>
            {String(tryN)}
          </Txt>
          <Txt x={COL + 34} y={372} size={44} anchor="start" weight={700} color={INK}>
            of 6
          </Txt>
          <Txt x={COL} y={440} size={30} color={REC} opacity={s.get(sc.apart)}>
            1 second apart
          </Txt>
        </g>
      )}
      <Txt x={COL} y={486} size={22} color={DIM} weight={600} opacity={s.get(sc.exampleTag)}>
        an example, not a measurement
      </Txt>
      {/* tries 4 to 6 are never needed */}
      <Txt x={170} y={300} size={28} color={DIM} weight={700} opacity={s.get(sc.unusedLbl)}>
        tries 4–6
      </Txt>
      <Txt x={170} y={336} size={28} color={DIM} weight={700} opacity={s.get(sc.unusedLbl)}>
        not needed
      </Txt>

      {/* line 4: the upload command */}
      {s.get(sc.upCmd) > 0.01 && (
        <g>
          <Txt x={COL} y={320} size={40} mono weight={700} color={INK} opacity={clamp(s.get(sc.upCmd) * 3)}>
            {typed('replayio upload', s.get(sc.upCmd))}
          </Txt>
          <g transform={`translate(${COL}, 384) scale(${0.7 + 0.3 * s.get(sc.upId)})`}>
            <Chip x={0} y={0} text="<recording id>" size={30} opacity={s.get(sc.upId)} />
          </g>
        </g>
      )}

      {/* line 5: CI, nobody watching, and the key */}
      {ci > 0.01 && (
        <g opacity={ci} transform={`translate(${(1 - smooth(ci)) * 60}, 0)`}>
          <rect x={COL - 190} y={262} width={380} height={190} rx={18} fill="#0d1820" stroke="#5b7080" strokeWidth={3} />
          <Txt x={COL} y={306} size={28} weight={700} color={INK} halo={false}>
            CI: nobody is watching
          </Txt>
          <Chair x={COL - 110} y={384} s={1} />
          <rect x={COL - 10} y={344} width={170} height={84} rx={12} fill="#0a141b" stroke={keyU > 0.95 ? TAPE_LIT : '#3d4e5c'} strokeWidth={2.5} />
          <circle cx={COL + 30} cy={386} r={9} fill={keyU > 0.95 ? REC : '#2a3a46'} />
        </g>
      )}
      {keyU > 0.01 && (
        <g opacity={clamp(keyU * 3) * ci}>
          <KeyIcon x={lerp(COL - 40, COL + 22, smooth(keyU))} y={lerp(560, 386, smooth(keyU))} s={30} color={REC} />
          <Txt x={lerp(COL + 40, COL + 60, smooth(keyU))} y={lerp(520, 504, smooth(keyU))} size={26} mono weight={700} color={REC}>
            REPLAY_API_KEY
          </Txt>
        </g>
      )}

      {/* line 6: none ready; no shrug; the three reasons */}
      <Txt x={COL} y={150} size={34} weight={800} color={WAIT} opacity={s.get(sc.none) * (1 - altOut)}>
        6 of 6 — none ready
      </Txt>
      {s.get(sc.shrug) > 0.01 && (
        <g opacity={s.get(sc.shrug) * (1 - altOut)}>
          <Txt x={150} y={312} size={40} weight={700} color={INK}>
            ¯\_(ツ)_/¯
          </Txt>
          <Cross x={150} y={298} r={42 * s.get(sc.shrugX)} width={7} opacity={s.get(sc.shrugX)} />
        </g>
      )}
      {reportU > 0.01 && (
        <g opacity={reportU * (1 - altOut)}>
          <path d={`M ${C.x + REEL_R + 20} ${C.y} C ${C.x + 230} ${C.y} ${COL - 260} ${C.y + 56} ${COL - 200} ${C.y + 56}`} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={3} strokeDasharray={`${400 * smooth(reportU)} 400`} />
          <Txt x={COL - 196} y={C.y - 76} size={26} anchor="start" color={DIM} weight={700}>
            report:
          </Txt>
          {[
            { t: 'still writing', c: WAIT },
            { t: 'already uploaded', c: TAPE_LIT },
            { t: 'nothing found', c: '#b7c3ce' },
          ].map((r, i) => {
            const u = clamp((reasons - i) * 1);
            if (u <= 0.01) return null;
            const y = C.y - 54 + i * 80;
            return (
              <g key={r.t} opacity={u}>
                <rect x={COL - 196} y={y} width={392} height={62} rx={14} fill="#0d1820" stroke={r.c} strokeWidth={3} />
                <Txt x={COL} y={y + 41} size={30} weight={700} color={r.c} halo={false}>
                  {r.t}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {/* line 7: uploaded, and the other witness */}
      {s.get(sc.uploaded) > 0.01 && (
        <g opacity={s.get(sc.uploaded)}>
          <circle cx={cl.x + cl.w * 0.34} cy={cl.y - cl.h * 0.3} r={34} fill="#0f3a2c" stroke={OK} strokeWidth={4} />
          <Check x={cl.x + cl.w * 0.34} y={cl.y - cl.h * 0.3} r={16} progress={s.get(sc.uploaded)} />
        </g>
      )}
      <Txt x={CLOUD_B.x} y={CLOUD_B.y + CLOUD_B.h * 0.5 + 64} size={34} weight={700} opacity={s.get(sc.oneRec) * (1 - s.get(sc.uploaded))}>
        1 recording
      </Txt>
      <Txt x={CLOUD_B.x} y={CLOUD_B.y + CLOUD_B.h * 0.5 + 64} size={34} weight={700} opacity={s.get(sc.oneRec) * s.get(sc.uploaded)}>
        1 recording, uploaded
      </Txt>
      {s.get(sc.other) > 0.01 && (
        <g opacity={s.get(sc.other)} transform={`translate(${(1 - smooth(s.get(sc.other))) * 40}, 0)`}>
          <rect x={830} y={190} width={330} height={150} rx={14} fill="none" stroke={VIDEO} strokeWidth={4} strokeDasharray="14 10" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={852 + i * 92} y={222} width={78} height={86} rx={8} fill="none" stroke={VIDEO} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="6 6" />
          ))}
          <PlayBadge x={1200} y={265} r={26} opacity={1} />
          <Txt x={995} y={398} size={32} weight={700} color={VIDEO} opacity={s.get(sc.otherLbl)}>
            the other witness
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
