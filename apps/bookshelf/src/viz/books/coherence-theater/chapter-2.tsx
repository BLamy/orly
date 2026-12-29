// Coherence Theater, chapter 2: one balance becomes five tug-of-war gauges, they slide together, and couple into a ring.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  ARROW_HEAD,
  Backdrop,
  CornerTag,
  DIM,
  GREEN,
  GREEN_DEEP,
  Label,
  Marker,
  Person,
  RED,
  RED_DEEP,
  SOFT,
  Stamp,
  SummaryCard,
  WHITE,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  ui,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'coherence-theater-2';

// ── the board ──────────────────────────────────────────────────────────────
const HOME_Y = [150, 232, 314, 396, 478];
const FOCUS_Y = 126;
const BX1 = 400;
const BX2 = 880;
const LEFT = ['authority load', 'incentives', 'individual risk', 'epistemic noise', 'post hoc drift'];
const RIGHT = ['resistance capacity', 'truth pressure', 'collective correction', 'signal integrity', 'evaluation stability'];
// marker positions are a sketch: 0 = the story end, 1 = the correction end
const HEALTHY = [0.74, 0.78, 0.7, 0.76, 0.68];
const NUDGED = [0.6, 0.63, 0.56, 0.62, 0.55];
const PRESSED = [0.17, 0.13, 0.2, 0.15, 0.22];

// the ring: which gauge becomes which node (incentives on top, then clockwise)
const RC = { x: 640, y: 320, r: 180 };
const NODE_OF_GAUGE = [2, 0, 1, 3, 4];
const nodeXY = (k: number): [number, number] => {
  const a = ((-90 + k * 72) * Math.PI) / 180;
  return [RC.x + RC.r * Math.cos(a), RC.y + RC.r * Math.sin(a)];
};
const NODE_NAMES = ['incentive distortion', 'dissent costs more', 'unchecked authority', 'signals degrade', 'evaluation distorts'];
const NODE_LABEL: [number, number, 'start' | 'middle' | 'end'][] = [
  [640, 106, 'middle'],
  [842, 270, 'start'],
  [778, 480, 'start'],
  [502, 480, 'end'],
  [438, 270, 'end'],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const to = (c: ChannelRef<number>, v: number, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });

  // line 0: one beam, then five gauges
  const beam = ch('beam');
  to(beam, 1, 0, 0.6);
  const panL = ch('panL');
  const panR = ch('panR');
  to(panL, 1, voice.on(0, 'coherence') - 0.1);
  to(panR, 1, voice.on(0, 'correction') - 0.1);
  const stack = ch('stack');
  to(stack, 1, voice.on(0, 'five opposing') - 0.1, 1.2, ease.move);
  const five = ch('five');
  to(five, 1, voice.on(0, 'five opposing'), 0.6);
  to(five, 0, voice.at(1) - 0.2, 0.4, ease.move);
  const nudge = ch('nudge');
  to(nudge, 1, voice.on(0, 'all five tip') - 0.1, 0.7, ease.move);
  to(nudge, 0, voice.end(0) + 0.3, 0.8, ease.move);

  // the five markers
  const m = HEALTHY.map((v, i) => ch(`m${i}`, v));
  // each gauge's two names arrive when the voice says them
  const NAME_WORDS: [string, string][] = [
    ['authority load', 'resistance capacity'],
    ['incentives', 'truth pressure'],
    ['individual risk', 'collective correction'],
    ['epistemic noise', 'signal integrity'],
    ['drift', 'evaluation stability'],
  ];
  const nameL = NAME_WORDS.map(([w], i) => {
    const c = ch(`nameL${i}`);
    to(c, 1, voice.on(i + 1, w) - 0.1, 0.5);
    return c;
  });
  const nameR = NAME_WORDS.map(([, w], i) => {
    const c = ch(`nameR${i}`);
    to(c, 1, voice.on(i + 1, w) - 0.1, 0.5);
    return c;
  });
  const heads = ch('heads');
  to(heads, 1, voice.on(0, 'five opposing') + 0.4, 0.6);

  // lines 1–5: each pair lifted in turn
  const focus = [0, 1, 2, 3, 4].map((i) => ch(`focus${i}`));
  const vig = [0, 1, 2, 3, 4].map((i) => ch(`vig${i}`));
  for (let i = 0; i < 5; i++) {
    const line = i + 1;
    to(focus[i], 1, voice.at(line) - 0.1, 0.9, ease.move);
    to(vig[i], 1, voice.at(line) + 0.2, 0.5);
    const out = voice.at(line + 1) - 0.35;
    to(vig[i], 0, out, 0.45, ease.move);
    to(focus[i], 0, out, 0.9, ease.move);
  }
  const nudgeWords: [number, string][] = [
    [1, 'stabilize'],
    [2, 'rational'],
    [3, 'belief diverges'],
    [4, 'were signal'],
    [5, 'training'],
  ];
  nudgeWords.forEach(([line, w], i) => to(m[i], NUDGED[i], voice.on(line, w) - 0.1, 1.0, ease.move));

  // vignette 1: must answer, can't refuse
  const v1Task = ch('v1Task');
  const v1Ref = ch('v1Ref');
  const v1X = ch('v1X');
  const v1Man = ch('v1Man');
  const v1Flaw = ch('v1Flaw');
  const v1Stamp = ch('v1Stamp');
  to(v1Task, 1, voice.on(1, 'mandates') - 0.1);
  to(v1Ref, 1, voice.on(1, 'right to refuse') - 0.1);
  to(v1X, 1, voice.on(1, 'refuse'), 0.5, ease.draw);
  to(v1Man, 1, voice.on(1, 'authority') - 0.1, 0.7);
  to(v1Flaw, 1, voice.on(1, 'flawed') - 0.1, 0.5);
  to(v1Stamp, 1, voice.on(1, 'stabilize') - 0.05, 0.5);

  // vignette 2: proxies detach from truth
  const v2Truth = ch('v2Truth');
  const v2Gloss = ch('v2Gloss');
  const v2Chips = ch('v2Chips');
  const v2Press = ch('v2Press');
  const v2Drift = ch('v2Drift');
  const v2Card = ch('v2Card');
  to(v2Truth, 1, voice.on(2, 'truth') - 0.1, 0.7);
  to(v2Gloss, 1, voice.on(2, 'what evaluators') - 0.1);
  tl.tween(v2Chips, 1, { at: voice.on(2, 'responsiveness') - 0.1, dur: voice.after(2, 'confidence') - voice.on(2, 'responsiveness'), ease: ease.linear });
  to(v2Press, 1, voice.on(2, 'Under pressure') - 0.1, 0.7, ease.move);
  to(v2Drift, 1, voice.on(2, 'detach') - 0.2, 1.4, ease.move);
  to(v2Card, 1, voice.on(2, 'looks adequate') - 0.1, 0.6, ease.pop);

  // vignette 3: cost alone, benefit spread thin, agree vs doubt
  const v3Cost = ch('v3Cost');
  const v3Ben = ch('v3Ben');
  const v3Bubble = ch('v3Bubble');
  const v3Think = ch('v3Think');
  to(v3Cost, 1, voice.on(3, 'pays the cost') - 0.1);
  to(v3Ben, 1, voice.on(3, 'benefit') - 0.1, 1.2);
  to(v3Ben, 0, voice.on(3, 'agreement') - 0.5, 0.4, ease.move);
  to(v3Bubble, 1, voice.on(3, 'agreement') - 0.1);
  to(v3Think, 1, voice.on(3, 'belief') - 0.1);

  // vignette 4: lanes with walls, then blurred
  const v4Flow = ch('v4Flow');
  to(v4Flow, 1, voice.on(4, 'signal') - 0.1, 0.8);
  const v4Sep = ch('v4Sep');
  to(v4Sep, 1, voice.on(4, 'stable line') - 0.1, 1.2, ease.move);
  const v4Lanes = ch('v4Lanes');
  const v4Blur = ch('v4Blur');
  const v4Stamp = ch('v4Stamp');
  tl.tween(v4Lanes, 1, { at: voice.on(4, 'data') - 0.1, dur: voice.on(4, 'inference') - voice.on(4, 'data') + 0.4, ease: ease.linear });
  to(v4Blur, 1, voice.on(4, 'Blur') - 0.1, 1.8, ease.move);
  to(v4Stamp, 1, voice.on(4, 'routing noise') - 0.1, 0.5);

  // vignette 5: criteria move after the outcome, the metric starts training
  const v5Line = ch('v5Line');
  const v5Out = ch('v5Out');
  const v5Jump = ch('v5Jump');
  const v5Back = ch('v5Back');
  const v5Eye = ch('v5Eye');
  const v5Hand = ch('v5Hand');
  to(v5Line, 1, voice.on(5, 'evaluation') - 0.1, 1.2, ease.draw);
  to(v5Out, 1, voice.on(5, 'outcomes') - 0.1, 0.5, ease.pop);
  to(v5Jump, 1, voice.on(5, 'visible') - 0.1, 0.7, ease.move);
  to(v5Back, 1, voice.on(5, 'reshaping') - 0.1, 1.1, ease.draw);
  to(v5Eye, 1, voice.on(5, 'metric') - 0.1);
  to(v5Hand, 1, voice.on(5, 'training') - 0.15, 0.6, ease.move);

  // line 6: sustained pressure, the synchronized slide
  const press = ch('press');
  to(press, 1, voice.on(6, 'sustained') - 0.1, 0.8, ease.move);
  to(heads, 0, voice.on(6, 'sustained') - 0.1, 0.4, ease.move);
  to(press, 0, voice.on(6, 'toward') - 0.5, 0.4, ease.move);
  const ends = ch('ends');
  to(ends, 1, voice.on(6, 'toward') - 0.1);
  const tShift = voice.on(6, 'slides') - 0.1;
  m.forEach((c, i) => to(c, PRESSED[i], tShift + i * 0.05, 2.0, ease.move));
  const alone = ch('alone');
  const tAlone = voice.on(6, 'No single') - 0.1;
  to(alone, 1, tAlone, 0.5);
  m.forEach((c, i) => {
    if (i !== 2) to(c, HEALTHY[i], tAlone, 0.9, ease.move);
  });
  to(alone, 0, voice.on(6, 'synchronized') - 0.3, 0.3, ease.move);
  const sync = ch('sync');
  const tSync = voice.on(6, 'synchronized') - 0.1;
  m.forEach((c, i) => {
    if (i !== 2) to(c, PRESSED[i], tSync, 1.0, ease.move);
  });
  to(sync, 1, tSync + 0.6, 0.6);
  const tag6 = ch('tag6');
  to(tag6, 1, voice.on(6, 'Every marker'), 0.5);

  // line 7: the ring
  const ring = ch('ring');
  to(ring, 1, voice.on(7, 'coupled') - 0.5, 1.4, ease.move);
  to(ends, 0, voice.on(7, 'coupled') - 0.6, 0.4, ease.move);
  to(sync, 0, voice.on(7, 'coupled') - 0.6, 0.4, ease.move);
  to(tag6, 0, voice.on(7, 'coupled') - 0.6, 0.4, ease.move);
  const arcWords: [string, string][] = [
    ['raises', 'Incentive'],
    ['means more', 'cost of dissent'],
    ['degrades', 'unchecked'],
    ['distort evaluation', 'degrades signal'],
    ['feeds back', 'distort evaluation'],
  ];
  const arc = arcWords.map((_, k) => ch(`arc${k}`));
  const node = arcWords.map((_, k) => ch(`node${k}`));
  arcWords.forEach(([aw, nw], k) => {
    to(node[k], 1, voice.on(7, nw) - 0.1, 0.5);
    tl.tween(arc[k], 1, { at: voice.on(7, aw) - 0.1, dur: 1.0, ease: ease.draw });
  });
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(7, 'Around') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: the paper's Figure 1
  const ringOut = ch('ringOut');
  to(ringOut, 1, voice.at(8) + 0.4, 1.2, ease.move);
  const fig = ch('fig');
  const rowWords = ['three loads', 'coherence maintenance', 'flow bottoming', 'coherence theater', 'priced out'];
  const rows = rowWords.map((w, k) => {
    const c = ch(`row${k}`);
    to(c, 1, voice.on(8, w) - 0.1, 0.7, ease.enter);
    return c;
  });
  to(fig, 1, voice.on(8, 'first figure') - 0.1, 0.5);
  const figTag = ch('figTag');
  to(figTag, 1, voice.on(8, 'first figure'), 0.5);
  const figOut = ch('figOut');
  to(figOut, 1, voice.at(9) - 0.3, 1.0, ease.move);

  // line 9: coupled, so it propagates — along what?
  const ring2 = ch('ring2');
  to(ring2, 1, voice.at(9) - 0.1, 1.1, ease.move);
  const coupled = ch('coupled');
  to(coupled, 1, voice.on(9, 'propagating') - 0.1);
  const qmark = ch('qmark');
  to(qmark, 1, voice.on(9, 'along what') - 0.2, 0.7, ease.pop);
  const card = ch('card');
  to(card, 1, voice.on(9, 'one artifact') - 0.2, 1.0, ease.move);
  const gloss = ch('gloss');
  to(gloss, 1, voice.on(9, 'artifact') , 0.6);

  return {
    tl, cam, clock, beam, panL, panR, stack, five, nudge, m, nameL, nameR, heads, focus, vig, v1Task, v1Ref, v1X, v1Man, v1Flaw, v1Stamp,
    v2Truth, v2Gloss, v2Chips, v2Press, v2Drift, v2Card, v3Cost, v3Ben, v3Bubble, v3Think, v4Flow, v4Sep, v4Lanes, v4Blur, v4Stamp,
    v5Line, v5Out, v5Jump, v5Back, v5Eye, v5Hand, press, ends, alone, sync, tag6, ring, arc, node, pulse, ringOut, fig,
    rows, figTag, figOut, ring2, coupled, qmark, card, gloss,
  };
}
const scene = buildScene();

// ── drawing helpers ────────────────────────────────────────────────────────
function Track({ y, x1, x2, opacity = 1 }: { y: number; x1: number; x2: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <rect x={x1 - 8} y={y - 16} width={x2 - x1 + 16} height={32} rx={16} fill="#0a101c" stroke="#3a4963" strokeWidth={1.5} />
      <rect x={x1} y={y - 8} width={x2 - x1} height={16} rx={8} fill={`url(#${ID}-track)`} />
      <rect x={x1 + 4} y={y - 7} width={x2 - x1 - 8} height={4} rx={2} fill="#fff" opacity={0.12} />
      <line x1={(x1 + x2) / 2} x2={(x1 + x2) / 2} y1={y - 18} y2={y + 18} stroke="#6b7a93" strokeWidth={2} />
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const t = g(scene.clock);
  const beam = g(scene.beam);
  const stack = smooth(g(scene.stack));
  const ring = smooth(g(scene.ring));
  const ringOut = smooth(g(scene.ringOut));
  const focus = scene.focus.map((c) => g(c));
  const nudge = g(scene.nudge);
  // where each marker was a moment ago, for its trail
  const past = scene.tl.sample(Math.max(0, t - 0.35));
  const pastPos = scene.m.map((c) => past.get(c));

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-track`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={AMBER} stopOpacity={0.55} />
          <stop offset="0.5" stopColor="#3a4254" stopOpacity={0.4} />
          <stop offset="1" stopColor={GREEN} stopOpacity={0.55} />
        </linearGradient>
        <radialGradient id={`${ID}-q`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={RED} stopOpacity={0.32} />
          <stop offset="1" stopColor={RED} stopOpacity={0} />
        </radialGradient>
      </defs>
      <Backdrop id={ID} />
      {stack < 0.999 && <Beam s={s} beam={beam} stack={stack} />}
      {stack > 0.001 && ringOut < 0.999 && (
        <Board s={s} t={t} stack={stack} ring={ring} ringOut={ringOut} focus={focus} nudge={nudge} pastPos={pastPos} />
      )}
      <Vignettes s={s} t={t} />
      <Figure s={s} />
      <Finale s={s} t={t} />
    </Camera>
  );
}

function Beam({ s, beam, stack }: { s: SceneState; beam: number; stack: number }) {
  const t = s.get(scene.clock);
  const a = beam * (1 - smooth(stack * 1.6));
  if (a <= 0.001) return null;
  const tilt = Math.sin(t * 1.1) * 1.2;
  const pl = s.get(scene.panL);
  const pr = s.get(scene.panR);
  const cx = 640;
  const cy = 280;
  const half = 300;
  const pan = (side: number, c: string) => {
    const px = cx + side * half * Math.cos((tilt * Math.PI) / 180);
    const py = cy + side * half * Math.sin((tilt * Math.PI) / 180);
    return (
      <g>
        <line x1={px} y1={py} x2={px - 60} y2={py + 80} stroke="#8796ae" strokeWidth={2} />
        <line x1={px} y1={py} x2={px + 60} y2={py + 80} stroke="#8796ae" strokeWidth={2} />
        <path d={`M${px - 80},${py + 80} Q${px},${py + 130} ${px + 80},${py + 80} Z`} fill={mix('#141b28', c, 0.25)} stroke={c} strokeWidth={3} />
        <circle cx={px} cy={py} r={6} fill="#c8d2e2" />
      </g>
    );
  };
  return (
    <g opacity={a}>
      <path d={`M${cx},${cy + 6} L${cx - 46},${cy + 170} H${cx + 46} Z`} fill="#1c2638" stroke="#55657f" strokeWidth={2} />
      <g transform={`rotate(${tilt},${cx},${cy})`}>
        <rect x={cx - half - 10} y={cy - 8} width={2 * half + 20} height={16} rx={8} fill="#c8d2e2" />
      </g>
      <circle cx={cx} cy={cy} r={11} fill="#0b1220" stroke="#c8d2e2" strokeWidth={4} />
      {pan(-1, AMBER)}
      {pan(1, GREEN)}
      <g opacity={pl}>
        <Label x={cx - half} y={cy + 172} text="coherence" size={34} color={AMBER} weight={700} />
        <Label x={cx - half} y={cy + 208} text="enough to act" size={26} color={SOFT} weight={500} />
      </g>
      <g opacity={pr}>
        <Label x={cx + half} y={cy + 172} text="correction" size={34} color={GREEN} weight={700} />
        <Label x={cx + half} y={cy + 208} text="answerable to reality" size={26} color={SOFT} weight={500} />
      </g>
    </g>
  );
}

function Board({
  s,
  t,
  stack,
  ring,
  ringOut,
  focus,
  nudge,
  pastPos,
}: {
  s: SceneState;
  t: number;
  stack: number;
  ring: number;
  ringOut: number;
  focus: number[];
  nudge: number;
  pastPos: number[];
}) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const five = g(scene.five);
  const press = g(scene.press);
  const ends = g(scene.ends);
  const alone = g(scene.alone);
  const sync = g(scene.sync);
  const tag6 = g(scene.tag6);
  const pulse = g(scene.pulse);
  const arcs = scene.arc.map((c) => g(c));
  const nodes = scene.node.map((c) => g(c));
  const boardFade = 1 - ring; // the straight gauges give way to the ring
  const ringA = ring * (1 - ringOut);
  const markers: [number, number][] = [];
  const anyFocus = Math.max(...focus);
  const gauges = HOME_Y.map((hy, i) => {
    const others = Math.max(0, ...focus.filter((_, j) => j !== i));
    const vis = (1 - others) * clamp01(stack * 5 - i * 0.6);
    const y0 = lerp(280, hy, stack);
    const y = lerp(y0, FOCUS_Y, smooth(focus[i]));
    // a tug-of-war never sits quite still
    const tremble = 0.012 * Math.sin(t * 2.3 + i * 1.7) + 0.006 * Math.sin(t * 5.1 + i);
    const pos = g(scene.m[i]) - 0.05 * nudge + tremble * (1 - ring);
    const mx = lerp(BX1, BX2, pos);
    const [nx, ny] = nodeXY(NODE_OF_GAUGE[i]);
    markers.push([lerp(mx, nx, ring), lerp(y, ny, ring)]);
    const px = lerp(BX1, BX2, pastPos[i]);
    const lit = focus[i];
    const isAlone = i === 2 ? alone : 0;
    return { i, y, vis, mx, px, lit, isAlone };
  });
  return (
    <g opacity={1 - ringOut}>
      {/* the gauges */}
      {boardFade > 0.001 &&
        gauges.map(({ i, y, vis, lit, isAlone }) => {
          if (vis <= 0.001) return null;
          const nl = g(scene.nameL[i]) * vis * boardFade;
          const nr = g(scene.nameR[i]) * vis * boardFade;
          return (
            <g key={i}>
              <Track y={y} x1={BX1} x2={BX2} opacity={vis * boardFade} />
              {isAlone > 0.01 && <rect x={BX1 - 16} y={y - 24} width={BX2 - BX1 + 32} height={48} rx={24} fill="none" stroke={RED} strokeWidth={3} opacity={isAlone} />}
              <Label x={BX1 - 24} y={y + 9} text={LEFT[i]} size={lit > 0.5 ? 28 : 26} anchor="end" color={mix(AMBER_LIT, AMBER, lit)} opacity={nl} />
              <Label x={BX2 + 24} y={y + 9} text={RIGHT[i]} size={lit > 0.5 ? 28 : 26} anchor="start" color={mix('#a8f0cf', GREEN, lit)} opacity={nr} />
            </g>
          );
        })}
      {/* the two ends, carried over from the beam */}
      <g opacity={g(scene.heads) * (1 - anyFocus) * (1 - g(scene.ends)) * (1 - g(scene.press)) * boardFade}>
        <Label x={BX1 - 24} y={98} text="coherence" size={30} anchor="end" color={AMBER} weight={700} />
        <Label x={BX2 + 24} y={98} text="correction" size={30} anchor="start" color={GREEN} weight={700} />
      </g>
      {/* five force pairs */}
      <Label x={640} y={98} text="5 force pairs" size={30} color={SOFT} opacity={five} />
      {nudge > 0.001 && (
        <g opacity={bump(nudge) * 0.5}>
          <path d="M560,314 L470,262 V292 H330 V336 H470 V366 Z" fill={WHITE} opacity={0.5} />
        </g>
      )}
      {/* line 6: pressure, ends, one alone, all together */}
      {press > 0.001 && (
        <g opacity={press} transform={`translate(0,${lerp(-30, 0, smooth(press))})`}>
          <path d="M600,44 H680 V64 H712 L640,104 L568,64 H600 Z" fill={RED} opacity={0.85} />
          <Label x={740} y={80} text="sustained local pressure" size={26} anchor="start" color="#ffc2c2" />
        </g>
      )}
      <g opacity={ends * boardFade}>
        <Label x={BX1 - 22} y={100} text="← keep the story" size={28} anchor="end" color={AMBER} weight={700} />
        <Label x={BX2 + 22} y={100} text="correct it →" size={28} anchor="start" color={GREEN} weight={700} />
      </g>
      <Label x={640} y={100} text="one alone isn’t the regime" size={26} color="#ffc2c2" opacity={alone * boardFade} />
      {sync > 0.001 && boardFade > 0.001 && (
        <g opacity={sync * boardFade}>
          <polyline points={markers.map((p) => p.join(',')).join(' ')} fill="none" stroke={WHITE} strokeWidth={10} opacity={0.14} strokeLinejoin="round" />
          <polyline points={markers.map((p) => p.join(',')).join(' ')} fill="none" stroke={WHITE} strokeWidth={2.5} strokeDasharray="4 6" opacity={0.8} />
          <Label x={640} y={100} text="all five slide together" size={28} color={WHITE} />
        </g>
      )}
      <CornerTag text="schematic, not measured" opacity={tag6 * boardFade} y={548} />

      {/* the ring */}
      {ringA > 0.001 && (
        <g opacity={ringA}>
          <circle cx={RC.x} cy={RC.y} r={RC.r} fill="none" stroke="#2b3850" strokeWidth={2} strokeDasharray="3 7" />
          {arcs.map((a, k) => {
            if (a <= 0.001) return null;
            const a0 = -90 + k * 72 + 9;
            const a1 = a0 + (72 - 18) * a;
            const p0 = [RC.x + RC.r * Math.cos((a0 * Math.PI) / 180), RC.y + RC.r * Math.sin((a0 * Math.PI) / 180)];
            const p1 = [RC.x + RC.r * Math.cos((a1 * Math.PI) / 180), RC.y + RC.r * Math.sin((a1 * Math.PI) / 180)];
            return (
              <g key={k}>
                <path d={`M${p0[0]},${p0[1]} A${RC.r},${RC.r} 0 0 1 ${p1[0]},${p1[1]}`} fill="none" stroke={RED} strokeWidth={16} opacity={0.15} />
                <path d={`M${p0[0]},${p0[1]} A${RC.r},${RC.r} 0 0 1 ${p1[0]},${p1[1]}`} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" />
                <path d={ARROW_HEAD} transform={`translate(${p1[0]},${p1[1]}) rotate(${a1 + 90}) scale(1.3)`} fill={RED} />
              </g>
            );
          })}
          {nodes.map((n, k) => {
            const [lx, ly, anchor] = NODE_LABEL[k];
            return <Label key={k} x={lx} y={ly} text={NODE_NAMES[k]} size={26} anchor={anchor} color={mix(DIM, '#ffd0d0', n)} opacity={lerp(0.0, 1, n)} />;
          })}
          {pulse > 0.001 && (() => {
            const a = ((-90 + (t * 50) % 360) * Math.PI) / 180;
            return <circle cx={RC.x + RC.r * Math.cos(a)} cy={RC.y + RC.r * Math.sin(a)} r={10} fill="#fff1f1" opacity={pulse} />;
          })()}
        </g>
      )}
      {/* the markers ride from gauge to ring */}
      {gauges.map(({ i, vis, px, y }) => {
        const [x, yy] = markers[i];
        const o = Math.max(vis * (1 - ring), ringA);
        if (o <= 0.001) return null;
        const lit = ring > 0.5 ? scene.node.map((c) => s.get(c))[NODE_OF_GAUGE[i]] : 1;
        const trail: [number, number][] = ring < 0.05 && Math.abs(px - x) > 3 ? [[px, y], [x, y]] : [];
        return <Marker key={i} x={x} y={yy} r={lerp(10, 13, ring)} trail={trail} opacity={o * lerp(0.6, 1, lit)} />;
      })}
    </g>
  );
}

// ── the five little scenes ─────────────────────────────────────────────────
const NOISE = (() => {
  const r = mulberry32(7);
  return Array.from({ length: 36 }, () => ({ lane: Math.floor(r() * 4), off: r(), ph: r() * 6.28, sp: 0.8 + r() * 0.5 }));
})();
const LANES = ['data', 'instruction', 'commentary', 'inference'];
const LANE_COL = ['#5eead4', '#a78bfa', '#7cb8ff', '#f9a8d4'];

function Vignettes({ s, t }: { s: SceneState; t: number }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const vig = scene.vig.map((c) => g(c));
  return (
    <g>
      <g transform="translate(640,360) scale(1.18) translate(-640,-360)">
        {vig[0] > 0.001 && <V1 g={g} o={vig[0]} t={t} />}
        {vig[1] > 0.001 && <V2 g={g} o={vig[1]} t={t} />}
        {vig[2] > 0.001 && <V3 g={g} o={vig[2]} t={t} />}
        {vig[3] > 0.001 && <V4 g={g} o={vig[3]} t={t} />}
        {vig[4] > 0.001 && <V5 g={g} o={vig[4]} t={t} />}
      </g>
    </g>
  );
}
type G = (c: ChannelRef<number>) => number;

function V1({ g, o, t }: { g: G; o: number; t: number }) {
  const task = g(scene.v1Task);
  const ref = g(scene.v1Ref);
  const x = g(scene.v1X);
  const man = g(scene.v1Man);
  const flaw = g(scene.v1Flaw);
  const stamp = g(scene.v1Stamp);
  const shake = flaw > 0 && flaw < 1 ? Math.sin(t * 60) * 4 * bump(flaw) : 0;
  return (
    <g opacity={o}>
      {/* the task card */}
      <g opacity={task} transform={`translate(330,${lerp(250, 270, 1 - smooth(task))})`}>
        <rect x={-130} y={-40} width={260} height={80} rx={14} fill="#2a1d08" stroke={AMBER} strokeWidth={3} />
        <Label x={0} y={10} text="must answer" size={32} color={AMBER_LIT} weight={700} />
      </g>
      {/* the refuse button, greyed and crossed */}
      <g opacity={ref} transform={`translate(${950 + shake},270)`}>
        <rect x={-110} y={-40} width={220} height={80} rx={40} fill="#1a2030" stroke="#55607a" strokeWidth={3} />
        <Label x={0} y={11} text="refuse" size={32} color="#6c788f" weight={700} />
        <g stroke={RED} strokeWidth={6} strokeLinecap="round">
          <line x1={-90} y1={-34} x2={-90 + 180 * x} y2={-34 + 68 * x} />
        </g>
        <Label x={0} y={80} text="can’t refuse" size={28} color={RED} opacity={x} />
      </g>
      {/* the analyst at the desk, and the frame on the page */}
      <g opacity={man}>
        <Person x={560} y={470} s={1.25} color="#9fb0c9" />
        <rect x={470} y={430} width={340} height={16} rx={4} fill="#3a465c" />
        <g transform="translate(700,360) rotate(-4)">
          <rect x={-80} y={-62} width={160} height={124} rx={6} fill="#e9e4d8" />
          <rect x={-58} y={-42} width={116} height={84} fill="none" stroke={mix('#33415a', RED, flaw)} strokeWidth={6} />
          <line x1={-40} x2={30} y1={-14} y2={-14} stroke="#8b8574" strokeWidth={5} />
          <line x1={-40} x2={14} y1={6} y2={6} stroke="#8b8574" strokeWidth={5} />
        </g>
        <Label x={700} y={290} text="flawed premise" size={26} color={RED} opacity={flaw} />
      </g>
      <Stamp x={712} y={372} text="frame kept" color={AMBER} u={stamp} size={30} rotate={-10} />
    </g>
  );
}

function V2({ g, o }: { g: G; o: number; t: number }) {
  const truth = g(scene.v2Truth);
  const gloss = g(scene.v2Gloss);
  const chips = g(scene.v2Chips);
  const press = g(scene.v2Press);
  const drift = smooth(g(scene.v2Drift));
  const card = g(scene.v2Card);
  const names = ['responsiveness', 'fluency', 'confidence'];
  const TX = 1010;
  const TY = 330;
  return (
    <g opacity={o}>
      {/* truth, far off */}
      <g opacity={truth}>
        <circle cx={TX} cy={TY} r={46} fill={GREEN} opacity={0.12} />
        <circle cx={TX} cy={TY} r={20} fill={GREEN} />
        <Label x={TX} y={TY + 62} text="truth" size={30} color={GREEN} weight={700} />
      </g>
      <Label x={560} y={212} text="proxy = a stand-in score" size={26} color={DIM} weight={500} opacity={gloss} />
      {names.map((n, k) => {
        const a = stag(chips, k, 3, 0.3);
        if (a <= 0.001) return null;
        const y = 270 + k * 72;
        const x = lerp(640, 420, drift) - k * 12 * drift;
        const snap = clamp01(drift * 1.6 - 0.6);
        const tx = lerp(x + 110, TX - 20, 1 - snap * 0.5);
        return (
          <g key={n} opacity={a}>
            <line x1={x + 110} y1={y} x2={tx} y2={lerp(y, TY, 1 - snap * 0.7)} stroke={GREEN} strokeWidth={lerp(3, 1.2, drift)} strokeDasharray={snap > 0.05 ? '5 7' : undefined} opacity={1 - snap * 0.8} />
            <rect x={x - 110} y={y - 26} width={220} height={52} rx={26} fill="#152033" stroke="#7d8ba3" strokeWidth={2} />
            <Label x={x} y={y + 9} text={n} size={26} color={SOFT} />
          </g>
        );
      })}
      {press > 0.001 && (
        <g opacity={press * (1 - card)} transform={`translate(0,${lerp(-24, 0, smooth(press))})`}>
          <path d="M610,170 H670 V186 H696 L640,222 L584,186 H610 Z" fill={RED} opacity={0.8} />
        </g>
      )}
      {card > 0.001 && (
        <g opacity={clamp01(card * 2)} transform={`translate(250,340) scale(${lerp(0.6, 1, smooth(card))})`}>
          <rect x={-120} y={-50} width={240} height={100} rx={16} fill="#1b2433" stroke={AMBER} strokeWidth={3} />
          <Label x={0} y={-6} text="looks" size={28} color={AMBER_LIT} weight={700} />
          <Label x={0} y={30} text="adequate" size={28} color={AMBER_LIT} weight={700} />
          <circle cx={112} cy={-44} r={20} fill={AMBER} />
          <path d="M103,-44 l6,7 l12,-14" stroke="#2a1d08" strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

const CROWD = [700, 770, 840, 910, 980, 1050];
const DOTS3 = (() => {
  const r = mulberry32(3);
  return Array.from({ length: 26 }, () => ({ x: 680 + r() * 400, y: 250 + r() * 120, d: r() }));
})();

function V3({ g, o, t }: { g: G; o: number; t: number }) {
  const cost = g(scene.v3Cost);
  const ben = g(scene.v3Ben);
  const bub = g(scene.v3Bubble);
  const think = g(scene.v3Think);
  return (
    <g opacity={o}>
      {/* the one who verifies */}
      <Person x={300} y={470} s={1.3} color="#b8c4d8" />
      <g opacity={cost} transform={`translate(300,${lerp(250, 300, smooth(cost))})`}>
        <circle r={34} fill={RED_DEEP} stroke={RED} strokeWidth={4} />
        <text y={12} textAnchor="middle" fontSize={34} fontWeight={800} fontFamily={ui} fill={RED}>
          $
        </text>
      </g>
      <Label x={300} y={218} text="cost: now, alone" size={28} color={RED} opacity={cost} />
      {/* the crowd that would benefit */}
      {CROWD.map((x, k) => (
        <Person key={x} x={x} y={470} s={0.95} color="#7f8ca3" opacity={1} />
      ))}
      {ben > 0.001 && (
        <g opacity={ben}>
          {DOTS3.map((d, k) => (
            <circle key={k} cx={d.x} cy={d.y + Math.sin(t + d.d * 6) * 4} r={3.5} fill={GREEN} opacity={0.5 * clamp01(ben * 2 - d.d)} />
          ))}
          <Label x={875} y={218} text="benefit: late, spread thin" size={28} color={GREEN} />
        </g>
      )}
      {/* says agree, thinks doubt */}
      {[CROWD[0], CROWD[2], CROWD[4]].map((x, k) => (
        <g key={x}>
          <g opacity={bub} transform={`translate(${x + 35},${lerp(220, 210, smooth(bub))})`}>
            <rect x={-56} y={-26} width={112} height={44} rx={14} fill="#e8eef6" />
            <path d="M-10,18 l-8,16 l22,-16 Z" fill="#e8eef6" />
            <text y={6} textAnchor="middle" fontSize={24} fontWeight={700} fontFamily={ui} fill="#1b2433">
              agree
            </text>
          </g>
          <g opacity={think} transform={`translate(${x + 35},292)`}>
            <ellipse rx={58} ry={22} fill="#2a1418" stroke={RED} strokeWidth={2} strokeDasharray="4 4" />
            <circle cx={-26} cy={30} r={5} fill="#2a1418" stroke={RED} strokeWidth={1.5} />
            <text y={8} textAnchor="middle" fontSize={24} fontWeight={700} fontFamily={ui} fill="#ffb4b4">
              doubt
            </text>
          </g>
        </g>
      ))}
    </g>
  );
}

function V4({ g, o, t }: { g: G; o: number; t: number }) {
  const lanes = g(scene.v4Lanes);
  const blur = smooth(g(scene.v4Blur));
  const stamp = g(scene.v4Stamp);
  const X1 = 230;
  const X2 = 960;
  const LY = [228, 298, 368, 438];
  return (
    <g opacity={o}>
      {LY.map((y, k) => {
        const a = stag(lanes, k, 4, 0.4);
        if (a <= 0.001) return null;
        return (
          <g key={k} opacity={a}>
            <rect x={X1} y={y - 30} width={X2 - X1} height={60} fill={LANE_COL[k]} opacity={0.07 * (1 - blur)} />
            <Label x={X1 + 14} y={y + 9} text={LANES[k]} size={26} anchor="start" color={mix(LANE_COL[k], '#c3cad6', blur)} />
          </g>
        );
      })}
      {/* the walls between lanes */}
      {[263, 333, 403].map((y, k) => {
        const a = stag(lanes, k + 1, 4, 0.4) * (1 - blur);
        if (a <= 0.001) return null;
        return (
          <g key={y} opacity={a}>
            {Array.from({ length: 12 }, (_, j) => {
              const gone = clamp01(blur * 3 - ((j * 7 + k * 3) % 12) / 12);
              return <rect key={j} x={X1 + j * 62.5} y={y - 3} width={58 * (1 - gone)} height={6} rx={3} fill="#c8d2e2" />;
            })}
          </g>
        );
      })}
      {NOISE.map((p, k) => {
        const flow = g(scene.v4Flow);
        const sep = smooth(g(scene.v4Sep));
        if (flow <= 0.001) return null;
        const u = (p.off + t * 0.09 * p.sp) % 1;
        const x = lerp(X1 + 170 * sep, X2 - 10, u);
        const wander = blur * Math.sin(t * 1.3 * p.sp + p.ph) * 120;
        const merged = 333 + (p.lane - 1.5) * 9;
        const laneY = lerp(merged, LY[p.lane], sep);
        const y = Math.max(LY[0] - 22, Math.min(LY[3] + 22, laneY + Math.sin(t * 2 + p.ph) * 5 + wander));
        const col = mix(mix('#e2e8f0', LANE_COL[p.lane], sep), '#b8a0c8', blur * 0.6);
        return <circle key={k} cx={x} cy={y} r={8} fill={col} opacity={flow * 0.9 * clamp01(Math.min(u, 1 - u) * 12)} />;
      })}
      <Stamp x={1062} y={330} text="signal" color={GREEN} u={stamp} size={30} rotate={-8} />
      <Label x={1062} y={398} text="noise stamped" size={24} color={SOFT} opacity={stamp} weight={500} />
      <Label x={1062} y={426} text="as signal" size={24} color={SOFT} opacity={stamp} weight={500} />
    </g>
  );
}

function V5({ g, o }: { g: G; o: number; t: number }) {
  const line = g(scene.v5Line);
  const out = g(scene.v5Out);
  const jump = smooth(g(scene.v5Jump));
  const back = g(scene.v5Back);
  const eye = g(scene.v5Eye);
  const hand = smooth(g(scene.v5Hand));
  const X0 = 300;
  const XO = 640;
  const X1 = 900;
  const yA = 360;
  const yB = 260;
  return (
    <g opacity={o}>
      {/* behaviour, upstream */}
      <g opacity={line}>
        <rect x={X0 - 120} y={yA - 34} width={150} height={68} rx={14} fill="#152033" stroke="#7d8ba3" strokeWidth={2} />
        <Label x={X0 - 45} y={yA + 9} text="behavior" size={26} color={SOFT} />
        {/* the scoring line: flat until the outcome, then it moves */}
        <path d={`M${X0 + 50},${yA} H${XO}`} stroke={AMBER} strokeWidth={5} strokeLinecap="round" strokeDasharray={`${(XO - X0 - 50) * line} 2000`} />
        <path d={`M${XO},${lerp(yA, yB, jump)} H${X1}`} stroke={AMBER} strokeWidth={5} strokeLinecap="round" opacity={clamp01(jump * 3)} />
        {jump > 0.01 && <line x1={XO} x2={XO} y1={yA} y2={lerp(yA, yB, jump)} stroke={AMBER} strokeWidth={5} strokeDasharray="2 8" strokeLinecap="round" />}
        <Label x={(X0 + XO) / 2 + 30} y={yA + 46} text="scoring" size={26} color={AMBER_LIT} />
      </g>
      {/* the outcome */}
      {out > 0.001 && (
        <g opacity={clamp01(out * 2)}>
          <circle cx={XO} cy={yA} r={lerp(4, 16, smooth(out))} fill={WHITE} />
          <Label x={XO} y={yA + 46} text="outcome" size={26} color={WHITE} />
        </g>
      )}
      <Label x={X1 - 120} y={yB - 26} text="criteria change after results" size={26} color={AMBER_LIT} opacity={jump} />
      {/* feeding back */}
      {back > 0.001 && (
        <g>
          <path
            d={`M${X1 - 40},${yB + 16} C${X1 - 80},${yA + 160} ${X0 - 40},${yA + 170} ${X0 - 45},${yA + 40}`}
            fill="none"
            stroke={RED}
            strokeWidth={5}
            strokeDasharray={`${900 * back} 2000`}
            strokeLinecap="round"
          />
          {back > 0.95 && <path d={ARROW_HEAD} transform={`translate(${X0 - 45},${yA + 38}) rotate(-90) scale(1.3)`} fill={RED} />}
        </g>
      )}
      {/* the metric: an eye that turns into a pointing hand */}
      {eye > 0.001 && (
        <g transform={`translate(1060,${yA + 10})`} opacity={eye}>
          <g opacity={1 - hand}>
            <path d="M-54,0 Q0,-44 54,0 Q0,44 -54,0 Z" fill="#0f1726" stroke={SOFT} strokeWidth={4} />
            <circle r={16} fill={SOFT} />
            <circle r={7} fill="#0b1220" />
          </g>
          <g opacity={hand} transform={`translate(${-14 * hand},0)`}>
            <path d="M40,-14 H-30 Q-44,-14 -44,0 Q-44,14 -30,14 H10 Q18,14 18,22 V36 Q18,46 30,46 H40 Q52,46 52,34 V-2 Q52,-14 40,-14 Z" fill="#0f1726" stroke={RED} strokeWidth={4} />
          </g>
          <Label x={0} y={-60} text="metric" size={28} color={SOFT} />
          <Label x={-10} y={96} text="observer → trainer" size={26} color="#ffc2c2" opacity={hand} />
        </g>
      )}
    </g>
  );
}

// ── Figure 1, redrawn ──────────────────────────────────────────────────────
const ROWS: { y: number; boxes: string[][]; w: number; kind: 'load' | 'mid' | 'vec' | 'theater' | 'end' }[] = [
  { y: 88, boxes: [['Authority load'], ['Incentive distortion'], ['Dissent cost']], w: 290, kind: 'load' },
  { y: 186, boxes: [['Coherence maintenance over correction']], w: 560, kind: 'mid' },
  { y: 284, boxes: [['Artifact reification'], ['Metric lock-in'], ['Refusal suppression']], w: 290, kind: 'vec' },
  { y: 382, boxes: [['Coherence theater']], w: 340, kind: 'theater' },
  { y: 482, boxes: [['Correction priced out', 'threshold / hysteresis']], w: 380, kind: 'end' },
];
const boxXs = (n: number) => (n === 1 ? [640] : [325, 640, 955]);

function Figure({ s }: { s: SceneState }) {
  const fig = s.get(scene.fig);
  const out = smooth(s.get(scene.figOut));
  const rows = scene.rows.map((c) => s.get(c));
  const tag = s.get(scene.figTag);
  const ft = s.get(scene.clock);
  if (fig <= 0.001 || out >= 0.999) return null;
  const k = lerp(1, 0.3, out);
  return (
    <g opacity={fig * (1 - out)} transform={`translate(${lerp(0, -380, out)},${lerp(0, -120, out)}) translate(640,300) scale(${k}) translate(-640,-300)`}>
      {/* arrows between rows */}
      {ROWS.slice(0, -1).map((r, ri) => {
        const next = ROWS[ri + 1];
        const a = rows[ri + 1];
        if (a <= 0.001) return null;
        const from = boxXs(r.boxes.length);
        const toXs = boxXs(next.boxes.length);
        const h1 = 60;
        const segs: [number, number][] = [];
        if (from.length === 3 && toXs.length === 1) from.forEach((x) => segs.push([x, toXs[0] + (x - 640) * 0.35]));
        else if (from.length === 1 && toXs.length === 3) toXs.forEach((x) => segs.push([from[0] + (x - 640) * 0.35, x]));
        else segs.push([from[0], toXs[0]]);
        return segs.map(([x1, x2], j) => {
          const y1 = r.y + h1 / 2;
          const y2 = next.y - (next.kind === 'end' ? 39 : 30) - 5;
          const ex = lerp(x1, x2, a);
          const ey = lerp(y1, y2, a);
          return (
            <g key={`${ri}-${j}`}>
              <line x1={x1} y1={y1} x2={ex} y2={ey} stroke="#8da2be" strokeWidth={2.5} />
              {a > 0.9 && <path d={ARROW_HEAD} transform={`translate(${x2},${y2}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`} fill="#8da2be" />}
              {a >= 1 && <circle cx={lerp(x1, x2, (ft * 0.7 + j * 0.33) % 1)} cy={lerp(y1, y2, (ft * 0.7 + j * 0.33) % 1)} r={5} fill={ri >= 2 ? AMBER_LIT : WHITE} />}
            </g>
          );
        });
      })}
      {ROWS.map((r, ri) => {
        const a = rows[ri];
        if (a <= 0.001) return null;
        const xs = boxXs(r.boxes.length);
        const h = r.kind === 'end' ? 78 : 60;
        const col = r.kind === 'theater' ? AMBER : r.kind === 'end' ? RED : r.kind === 'mid' ? '#c8d2e2' : '#7d8ba3';
        const fill = r.kind === 'theater' ? '#2a1d08' : r.kind === 'end' ? RED_DEEP : '#121a2a';
        return (
          <g key={ri} opacity={a} transform={`translate(0,${lerp(10, 0, smooth(a))})`}>
            {xs.map((x, j) => (
              <g key={j}>
                <rect x={x - r.w / 2} y={r.y - h / 2} width={r.w} height={h} rx={10} fill={fill} stroke={col} strokeWidth={2.5} />
                {r.boxes[j].map((line, li) => (
                  <text
                    key={li}
                    x={x}
                    y={r.y + (r.boxes[j].length === 1 ? 9 : li === 0 ? -6 : 26)}
                    textAnchor="middle"
                    fontSize={li === 0 ? 27 : 22}
                    fontWeight={li === 0 ? 700 : 500}
                    fontFamily={ui}
                    fill={r.kind === 'theater' ? AMBER_LIT : r.kind === 'end' ? '#ffc2c2' : SOFT}
                  >
                    {line}
                  </text>
                ))}
              </g>
            ))}
          </g>
        );
      })}
      <CornerTag text="redrawn from the paper’s Figure 1" opacity={tag} x={1180} y={560} />
    </g>
  );
}

// ── the end: the ring, a question, one artifact ───────────────────────────
function Finale({ s, t }: { s: SceneState; t: number }) {
  const r2 = smooth(s.get(scene.ring2));
  if (r2 <= 0.001) return null;
  const coupled = s.get(scene.coupled);
  const q = s.get(scene.qmark);
  const card = smooth(s.get(scene.card));
  const gloss = s.get(scene.gloss);
  const cx = lerp(640, 440, card);
  const cy = 300;
  const r = lerp(205, 175, card) * lerp(0.85, 1, r2);
  return (
    <g opacity={r2}>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${ID}-q)`} />
      {[0, 1, 2, 3, 4].map((k) => {
        const a0 = -90 + k * 72 + 9;
        const a1 = a0 + 54;
        const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
        const [x0, y0] = p(a0);
        const [x1, y1] = p(a1);
        return (
          <g key={k}>
            <path d={`M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" />
            <path d={ARROW_HEAD} transform={`translate(${x1},${y1}) rotate(${a1 + 90}) scale(1.2)`} fill={RED} />
          </g>
        );
      })}
      {[0, 1, 2, 3, 4].map((k) => {
        const a = ((-90 + k * 72) * Math.PI) / 180;
        return <Marker key={k} x={cx + r * Math.cos(a)} y={cy + r * Math.sin(a)} r={11} />;
      })}
      {(() => {
        const a = ((-90 + (t * 50) % 360) * Math.PI) / 180;
        return <circle cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r={9} fill="#fff1f1" />;
      })()}
      {q > 0.001 && (
        <text x={cx} y={cy + 44} textAnchor="middle" fontSize={130 * lerp(0.5, 1, smooth(q))} fontWeight={800} fontFamily={ui} fill={WHITE} opacity={clamp01(q * 2)}>
          ?
        </text>
      )}
      <Label x={cx} y={cy + r + 56} text="coupled, so it propagates" size={30} color="#ffd0d0" opacity={coupled} />
      <Label x={cx} y={cy - r - 30} text="along what?" size={30} color={WHITE} opacity={q} />
      {card > 0.001 && (
        <g>
          <SummaryCard x={lerp(1400, 980, card)} y={290} w={270} h={160} />
          <Label x={980} y={428} text="one artifact" size={30} color={AMBER_LIT} weight={700} opacity={card} />
          <Label x={980} y={466} text="artifact = an output," size={24} color={DIM} weight={500} opacity={gloss} />
          <Label x={980} y={496} text="like a summary" size={24} color={DIM} weight={500} opacity={gloss} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
