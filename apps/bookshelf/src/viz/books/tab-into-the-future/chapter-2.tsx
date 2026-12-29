// Tab Into the Future, chapter 2: a loop of event beads. The model's own guesses circle back into its feedback buffer
// (an echo); the track splits into a violet extension lane and a green person lane, and at the end only one straight
// green line from the person runs into the buffer.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Bead,
  BeadDefs,
  DIM,
  GREEN,
  INK,
  ModelOrb,
  PersonIcon,
  ROSE,
  TEALK,
  Toggle,
  Txt,
  VIOLET,
  VIOLET_LIT,
  clamp,
  lerp,
} from './cast';
import type { BeadKind } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'tab-into-the-future-2';

// ---------------------------------------------------------------------------------------------------------------
// geometry
// ---------------------------------------------------------------------------------------------------------------
const ORB_X = 170;
const ORB_R = 66;
const TRACK_Y = 310;
const LANE_V = 205;
const LANE_G = 415;
const LX0 = 250;
const LX1 = 850;
const BOX = { x: 965, y: 190, w: 190, h: 240 };
const BOX_CX = BOX.x + BOX.w / 2;
const METER = { x: 960, y0: 150, y1: 430 };

// the echo loop: the track (orb → buffer), then the top half of an ellipse back from the buffer to the orb
const EC = { x: (ORB_X + BOX_CX) / 2, y: TRACK_Y, rx: (BOX_CX - ORB_X) / 2, ry: 212 };
const ARC: { x: number; y: number }[] = [];
for (let i = 0; i <= 80; i++) {
  const th = ((28 + (160 - 28) * (i / 80)) * Math.PI) / 180;
  ARC.push({ x: EC.x + EC.rx * Math.cos(th), y: EC.y - EC.ry * Math.sin(th) });
}
const arcD = 'M' + ARC.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L');
const ARC_LEN = ARC.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - ARC[i].x, p.y - ARC[i].y), 0);
const TRACK_LEN = BOX.x - LX0;
const GAP_BOX = 140;
const GAP_ORB = 90;
const LOOP_LEN = TRACK_LEN + GAP_BOX + ARC_LEN + GAP_ORB;
const N_LOOP = 9;
function onLoop(s: number): { x: number; y: number; vis: number } {
  let u = ((s % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
  if (u < TRACK_LEN) {
    const edge = Math.min(u / 40, (TRACK_LEN - u) / 30, 1);
    return { x: LX0 + u, y: TRACK_Y, vis: clamp(edge) };
  }
  u -= TRACK_LEN;
  if (u < GAP_BOX) return { x: BOX.x, y: TRACK_Y, vis: 0 };
  u -= GAP_BOX;
  if (u < ARC_LEN) {
    const f = u / ARC_LEN;
    const k = f * (ARC.length - 1);
    const i = Math.min(ARC.length - 2, Math.floor(k));
    const t = k - i;
    const edge = Math.min(u / 40, (ARC_LEN - u) / 30, 1);
    return { x: lerp(ARC[i].x, ARC[i + 1].x, t), y: lerp(ARC[i].y, ARC[i + 1].y, t), vis: clamp(edge) };
  }
  return { x: ORB_X, y: TRACK_Y, vis: 0 };
}

// beads that pile up inside the buffer
const SLOTS: { x: number; y: number }[] = [];
for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) SLOTS.push({ x: BOX.x + 38 + c * 38, y: BOX.y + BOX.h - 30 - r * 38 });

interface BeadState {
  x: number;
  y: number;
  r: number;
  op: number;
  lab: number;
}
const B0: BeadState = { x: 0, y: 0, r: 24, op: 0, lab: 0 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  const enter = tl.channel('enter', 0);
  const split = tl.channel('split', 0);
  const person = tl.channel('person', 0);
  const stream = tl.channel('stream', 0);
  const reveal = tl.channel('reveal', 0);
  const orbLit = tl.channel('orbLit', 0);
  const examples = tl.channel('examples', 0);
  const extLine = tl.channel('extLine', 0);
  const loopOp = tl.channel('loopOp', 0);
  const loopGlow = tl.channel('loopGlow', 0);
  const loopText = tl.channel('loopText', 0);
  const echo = tl.channel('echo', 0);
  const box = tl.channel('box', 0);
  const boxFill = tl.channel('boxFill', 3);
  const boxGreen = tl.channel('boxGreen', 0);
  const notLabel = tl.channel('notLabel', 0);
  const A = tl.channel<BeadState>('A', B0);
  const B = tl.channel<BeadState>('B', B0);
  const C = tl.channel<BeadState>('C', B0);
  const D = tl.channel<BeadState>('D', B0);
  const own = tl.channel('own', 0);
  const laneTags = tl.channel('laneTags', 0);
  const meter = tl.channel('meter', 0);
  const mTop = tl.channel('mTop', 0);
  const mBot = tl.channel('mBot', 0);
  const mSide = tl.channel('mSide', 0);
  const choice = tl.channel('choice', 0);
  const accepted = tl.channel('accepted', 0);
  const qmark = tl.channel('qmark', 0);
  const trust = tl.channel('trust', 0);
  const easy = tl.channel('easy', 0);
  const wanted = tl.channel('wanted', 0);
  const dice = tl.channel('dice', 0);
  const weightF = tl.channel('weightF', 0);
  const ex = tl.channel('ex', 0);
  const exResult = tl.channel('exResult', 0);
  const price = tl.channel('price', 0);
  const greenIn = tl.channel('greenIn', 0);
  const greenStream = tl.channel('greenStream', 0);
  const sw = tl.channel('sw', 0);
  const recOn = tl.channel('recOn', 1);
  const modeGlow = tl.channel('modeGlow', 0);
  const roll = tl.channel('roll', 0);
  const cards = tl.channel('cards', 0);
  const straight = tl.channel('straight', 0);
  const finale = tl.channel('finale', 0);
  const extTag = tl.channel('extTag', 0);

  // 0 ── a model that learns from examples; the examples turn out to be its own guesses: a loop
  tl.tween(enter, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(box, 1, { at: 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(stream, 1, { at: 0.2, dur: 0.8, ease: ease.enter });
  tl.tween(loopOp, 1, { at: 0.3, dur: 1.0, ease: ease.draw });
  tl.tween(orbLit, 1, { at: v.on(0, 'improve'), dur: 2.4, ease: ease.move });
  tl.tween(boxFill, 9, { at: 1.0, dur: 9.5, ease: ease.linear });
  tl.tween(examples, 1, { at: v.on(0, 'useful examples'), dur: 0.5, ease: ease.enter });
  const tOwn = v.on(0, 'its own');
  tl.tween(reveal, 1, { at: tOwn, dur: 0.8, ease: ease.move });
  tl.tween(loopGlow, 1, { at: tOwn, dur: 0.8, ease: ease.move });
  tl.tween(loopText, 1, { at: tOwn + 0.1, dur: 0.6, ease: ease.enter });

  // 1 ── a suggestion, a focus move; the focus move heads for the buffer as a positive label: no. an echo.
  const t1 = v.at(1);
  tl.tween(stream, 0, { at: t1 - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(loopText, 0, { at: t1 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(examples, 0, { at: t1 + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(loopGlow, 0.3, { at: t1 + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(extLine, 1, { at: v.on(1, 'suggests'), dur: 0.5, ease: ease.enter });
  tl.set(A, { x: ORB_X, y: TRACK_Y, r: 6, op: 0, lab: 0 }, v.on(1, 'suggests') - 0.01);
  tl.tween(A, { x: 410, y: TRACK_Y, r: 25, op: 1, lab: 1 }, { at: v.on(1, 'suggests'), dur: 0.8, ease: ease.move });
  tl.set(B, { x: ORB_X, y: TRACK_Y, r: 6, op: 0, lab: 0 }, v.on(1, 'moves') - 0.01);
  tl.tween(B, { x: 640, y: TRACK_Y, r: 25, op: 1, lab: 1 }, { at: v.on(1, 'moves'), dur: 0.9, ease: ease.move });
  tl.tween(own, 1, { at: v.on(1, 'focus') + 0.2, dur: 0.5, ease: ease.enter });
  const tPos = v.on(1, 'positive');
  tl.tween(own, 0, { at: tPos - 0.15, dur: 0.4, ease: ease.move });
  tl.tween(B, { x: 925, y: TRACK_Y, r: 25, op: 1, lab: 1 }, { at: tPos - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(notLabel, 1, { at: tPos + 0.45, dur: 0.35, ease: ease.pop });
  tl.tween(B, { x: 840, y: TRACK_Y, r: 25, op: 1, lab: 1 }, { at: tPos + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(loopGlow, 1.4, { at: v.on(1, 'echo') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(echo, 1, { at: v.on(1, 'echo') - 0.05, dur: 0.5, ease: ease.enter });

  // 2 ── the track splits: extension lane above, person lane below; three kinds of evidence
  const t2 = v.at(2);
  const out1 = v.after(1, 'echo') + 1.6;
  tl.tween(own, 0, { at: t2, dur: 0.4, ease: ease.move });
  for (const c of [loopOp, echo, notLabel, box]) tl.tween(c, 0, { at: out1, dur: 0.6, ease: ease.move });
  tl.tween(loopGlow, 0, { at: out1, dur: 0.6, ease: ease.move });
  tl.tween(split, 1, { at: v.on(2, 'distinguish') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(person, 1, { at: v.on(2, 'distinguish'), dur: 0.7, ease: ease.enter });
  tl.tween(extTag, 1, { at: v.on(2, 'distinguish') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(A, { x: 400, y: LANE_V, r: 25, op: 1, lab: 1 }, { at: v.on(2, 'a suggestion') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(B, { x: 600, y: LANE_V, r: 25, op: 1, lab: 1 }, { at: v.on(2, 'accepted') - 0.05, dur: 0.9, ease: ease.move });
  tl.set(C, { x: 230, y: LANE_G, r: 6, op: 0, lab: 0 }, v.on(2, 'what the person') - 0.01);
  tl.tween(C, { x: 720, y: LANE_G, r: 25, op: 1, lab: 1 }, { at: v.on(2, 'what the person'), dur: 1.0, ease: ease.move });
  tl.tween(laneTags, 1, { at: v.on(2, 'different') - 0.05, dur: 0.6, ease: ease.enter });

  // 3 ── a strength meter: typing high, a focus move low, a dismissal off to the side; our own choice
  const t3 = v.at(3);
  tl.tween(laneTags, 0, { at: t3 + 0.1, dur: 0.5, ease: ease.move });
  const tTyp = v.on(3, 'typing');
  tl.tween(meter, 1, { at: tTyp - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(C, { x: METER.x, y: METER.y0 + 28, r: 25, op: 1, lab: 0 }, { at: tTyp, dur: 0.9, ease: ease.move });
  tl.tween(mTop, 1, { at: tTyp + 0.5, dur: 0.5, ease: ease.enter });
  const tFm = v.on(3, 'focus move');
  tl.tween(B, { x: METER.x, y: METER.y1 - 28, r: 25, op: 1, lab: 0 }, { at: tFm - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(mBot, 1, { at: tFm + 0.3, dur: 0.5, ease: ease.enter });
  const tDis = v.on(3, 'dismissal');
  tl.set(D, { x: 230, y: LANE_G, r: 6, op: 0, lab: 0 }, tDis - 0.2);
  tl.tween(D, { x: 700, y: LANE_G, r: 25, op: 1, lab: 0 }, { at: tDis - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(D, { x: 1110, y: 290, r: 25, op: 1, lab: 0 }, { at: tDis + 0.45, dur: 0.8, ease: ease.move });
  tl.tween(mSide, 1, { at: tDis + 0.9, dur: 0.5, ease: ease.enter });
  tl.tween(choice, 1, { at: v.on(3, 'our own') - 0.05, dur: 0.45, ease: ease.pop });

  // 4 ── an accepted focus move, looked at closely: what I wanted, or just easy? trust bias
  const out3 = v.end(3) + 0.25;
  for (const c of [meter, mTop, mBot, mSide, choice]) tl.tween(c, 0, { at: out3, dur: 0.5, ease: ease.move });
  tl.tween(D, { x: 1110, y: 290, r: 10, op: 0, lab: 0 }, { at: out3, dur: 0.5, ease: ease.move });
  tl.tween(C, { x: 720, y: LANE_G, r: 25, op: 1, lab: 1 }, { at: out3, dur: 0.9, ease: ease.move });
  const tAcc = v.on(4, 'acceptance');
  tl.tween(B, { x: 990, y: 270, r: 40, op: 1, lab: 1 }, { at: tAcc - 0.5, dur: 0.9, ease: ease.move });
  tl.tween(accepted, 1, { at: tAcc, dur: 0.5, ease: ease.enter });
  tl.tween(qmark, 1, { at: v.on(4, 'interpretation'), dur: 0.45, ease: ease.pop });
  tl.tween(trust, 1, { at: v.on(4, 'follow'), dur: 0.5, ease: ease.enter });
  tl.tween(easy, 1, { at: v.on(4, 'convenient') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(wanted, 1, { at: v.on(4, 'matches') - 0.05, dur: 0.5, ease: ease.enter });

  // 5 ── keep some suggestions random; weight = 1 ÷ chance shown (an example: 1 ÷ 0.5 = 2); a cost paid on purpose
  const out4 = v.end(4) + 1.6;
  for (const c of [accepted, qmark, trust, easy, wanted]) tl.tween(c, 0, { at: out4, dur: 0.5, ease: ease.move });
  tl.tween(B, { x: 600, y: LANE_V, r: 25, op: 1, lab: 1 }, { at: out4, dur: 0.9, ease: ease.move });
  const tRand = v.on(5, 'keep');
  tl.tween(A, { x: 400, y: LANE_V, r: 25, op: 0, lab: 0 }, { at: tRand - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(B, { x: 600, y: LANE_V, r: 25, op: 0, lab: 0 }, { at: tRand - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(dice, 1, { at: tRand, dur: 0.7, ease: ease.enter });
  tl.tween(extTag, 0, { at: tRand - 0.3, dur: 0.4, ease: ease.move });
  const tW = v.on(5, 'weight');
  tl.tween(C, { x: 1000, y: 280, r: 34, op: 1, lab: 1 }, { at: tW - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(weightF, 1, { at: v.on(5, 'one over') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(ex, 1, { at: v.on(5, 'likely'), dur: 0.5, ease: ease.enter });
  tl.tween(C, { x: 1000, y: 280, r: 34, op: 1, lab: 0 }, { at: v.on(5, 'likely'), dur: 0.4, ease: ease.move });
  tl.tween(exResult, 1, { at: v.on(5, 'shown') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(price, 1, { at: v.on(5, 'costs') - 0.05, dur: 0.5, ease: ease.pop });

  // 6 ── recording, training, model use: separate controls; the buffer takes only the person's beads; stop; roll back
  const out5 = v.end(5) + 0.1;
  for (const c of [dice, weightF, ex, exResult, price]) tl.tween(c, 0, { at: out5, dur: 0.5, ease: ease.move });
  tl.tween(C, { x: 720, y: LANE_G, r: 25, op: 0, lab: 0 }, { at: out5, dur: 0.5, ease: ease.move });
  tl.set(boxFill, 0, out5);
  const t6 = v.at(6);
  tl.tween(box, 1, { at: t6 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(greenIn, 1, { at: t6, dur: 0.9, ease: ease.draw });
  tl.tween(greenStream, 1, { at: t6 + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(boxGreen, 8, { at: t6 + 1.2, dur: v.on(6, 'stop') - t6 - 1.1, ease: ease.linear });
  tl.tween(sw, 1, { at: v.on(6, 'recording'), dur: 0.5, ease: ease.enter });
  tl.tween(sw, 2, { at: v.on(6, 'training'), dur: 0.5, ease: ease.enter });
  tl.tween(sw, 3, { at: v.on(6, 'using'), dur: 0.5, ease: ease.enter });
  tl.tween(modeGlow, 1, { at: v.on(6, 'see the mode'), dur: 0.4, ease: ease.enter });
  tl.tween(recOn, 0, { at: v.on(6, 'stop') - 0.05, dur: 0.45, ease: ease.move });
  tl.tween(greenStream, 0, { at: v.on(6, 'stop'), dur: 0.6, ease: ease.move });
  tl.tween(roll, 1, { at: v.on(6, 'roll') - 0.05, dur: 0.9, ease: ease.move });

  // 7 ── two records; then one straight green line from the person into the buffer
  const out6 = v.end(6) + 0.6;
  tl.tween(sw, 4, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(roll, 2, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(modeGlow, 0, { at: out6, dur: 0.4, ease: ease.move });
  tl.tween(recOn, 1, { at: out6 + 0.5, dur: 0.01, ease: ease.linear });
  tl.tween(cards, 1, { at: v.at(7), dur: 0.7, ease: ease.enter });
  tl.tween(straight, 1, { at: v.on(7, 'follows') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(finale, 1, { at: v.on(7, 'faithfully') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(greenStream, 1, { at: v.on(7, 'follows'), dur: 0.8, ease: ease.enter });
  tl.tween(cards, 0, { at: v.on(7, 'mistake') - 0.3, dur: 0.6, ease: ease.move });

  return {
    tl, flow, enter, split, person, stream, reveal, orbLit, examples, extLine, loopOp, loopGlow, loopText, echo, box,
    boxFill, boxGreen, notLabel, A, B, C, D, own, laneTags, meter, mTop, mBot, mSide, choice, accepted, qmark, trust, easy,
    wanted, dice, weightF, ex, exResult, price, greenIn, greenStream, sw, recOn, modeGlow, roll, cards, straight, finale, extTag,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
function Die({ x, y, s, face, opacity = 1 }: { x: number; y: number; s: number; face: number; opacity?: number }) {
  if (opacity <= 0.002) return null;
  const pips: [number, number][][] = [
    [[0, 0]],
    [[-1, -1], [1, 1]],
    [[-1, -1], [0, 0], [1, 1]],
    [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  ];
  return (
    <g opacity={opacity}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.22} fill="#ede9fe" stroke={VIOLET} strokeWidth={2} />
      {pips[face % pips.length].map(([a, b], i) => (
        <circle key={i} cx={x + a * s * 0.25} cy={y + b * s * 0.25} r={s * 0.09} fill="#4c1d95" />
      ))}
    </g>
  );
}

/** a lane: a dark groove with a coloured rim and a bright core */
function Groove({ x0, x1, y, color }: { x0: number; x1: number; y: number; color: string }) {
  const h = 36;
  return (
    <g>
      <rect x={x0} y={y - h / 2} width={x1 - x0} height={h} rx={h / 2} fill={color} opacity={0.08} />
      <rect x={x0} y={y - h / 2} width={x1 - x0} height={h} rx={h / 2} fill="#070b16" fillOpacity={0.7} stroke={color} strokeOpacity={0.55} strokeWidth={2} />
      <line x1={x0 + 18} y1={y} x2={x1 - 18} y2={y} stroke={color} strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
      <line x1={x0 + 18} y1={y - 11} x2={x1 - 18} y2={y - 11} stroke="#ffffff" strokeOpacity={0.06} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

function BeadL({ b, kind, name, s, above = true }: { b: BeadState; kind: BeadKind; name: string; s: SceneState; above?: boolean }) {
  if (b.op <= 0.002) return null;
  const c = kind === 'ext' ? VIOLET_LIT : GREEN;
  return (
    <g>
      <Bead id={ID} x={b.x} y={b.y} r={b.r} kind={kind} opacity={b.op} glow={0.4 + 0.3 * Math.sin(s.get(scene.flow) * 2 + b.x * 0.01)} />
      <Txt x={b.x} y={above ? b.y - b.r - 14 : b.y + b.r + 30} size={24} anchor="middle" color={c} weight={600} opacity={b.op * b.lab}>
        {name}
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const flow = s.get(sc.flow);
  const enter = s.get(sc.enter);
  const split = s.get(sc.split);
  const orbY = lerp(TRACK_Y, LANE_V, split);
  const stream = s.get(sc.stream);
  const reveal = s.get(sc.reveal);
  const loopOp = s.get(sc.loopOp);
  const loopGlow = s.get(sc.loopGlow);
  const box = s.get(sc.box);
  const A = s.get(sc.A);
  const B = s.get(sc.B);
  const C = s.get(sc.C);
  const D = s.get(sc.D);
  const greenIn = s.get(sc.greenIn);
  const greenStream = s.get(sc.greenStream);
  const swv = s.get(sc.sw);
  const roll = s.get(sc.roll);
  const straight = s.get(sc.straight);
  const dice = s.get(sc.dice);
  const exResult = s.get(sc.exResult);
  const personOp = s.get(sc.person);
  const vY = orbY; // the extension lane follows the orb up
  const gY = lerp(TRACK_Y, LANE_G, split);
  const fill = Math.floor(s.get(sc.boxFill));
  const fillG = Math.floor(s.get(sc.boxGreen));

  // a soft light runs along each lane: the life underneath
  const pulseX = LX0 + ((flow * 90) % (LX1 - LX0 + 200)) - 100;
  const pulseX2 = LX0 + ((flow * 90 + 330) % (LX1 - LX0 + 200)) - 100;

  return (
    <g opacity={enter}>
      <BeadDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#334155" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0f172a" stopOpacity="0.75" />
        </linearGradient>
        <radialGradient id={`${ID}-pulse`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* the echo loop: from the buffer back over the top into the model */}
      {loopOp > 0.002 && (
        <g opacity={loopOp}>
          <path d={arcD} fill="none" stroke={VIOLET} strokeOpacity={0.12 + 0.18 * loopGlow} strokeWidth={10 + 10 * loopGlow} strokeLinecap="round" />
          <path
            d={arcD}
            fill="none"
            stroke={lerp(0, 1, reveal) > 0.5 ? VIOLET : '#94a3b8'}
            strokeWidth={4}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - loopOp}
          />
          {/* arrowhead into the orb */}
          {(() => {
            const p = ARC[ARC.length - 1];
            const q = ARC[ARC.length - 6];
            const a = Math.atan2(p.y - q.y, p.x - q.x);
            const L = 18;
            return (
              <path
                d={`M${p.x} ${p.y} L${p.x - L * Math.cos(a - 0.45)} ${p.y - L * Math.sin(a - 0.45)} M${p.x} ${p.y} L${p.x - L * Math.cos(a + 0.45)} ${p.y - L * Math.sin(a + 0.45)}`}
                stroke={reveal > 0.5 ? VIOLET : '#94a3b8'}
                strokeWidth={4}
                strokeLinecap="round"
              />
            );
          })()}
        </g>
      )}
      {/* its own guess becomes its own proof */}
      {s.get(sc.loopText) > 0 && (
        <g opacity={s.get(sc.loopText)}>
          <circle cx={EC.x} cy={EC.y - EC.ry} r={20} fill="#3f0d1a" stroke={ROSE} strokeWidth={3} />
          <Txt x={EC.x} y={EC.y - EC.ry + 9} size={26} anchor="middle" color={ROSE} weight={800}>
            !
          </Txt>
          <Txt x={EC.x} y={EC.y - 88} size={30} anchor="middle" color={INK} weight={600}>
            its own guess becomes its own proof
          </Txt>
        </g>
      )}
      <Txt x={EC.x} y={EC.y - EC.ry - 22} size={34} anchor="middle" color={VIOLET_LIT} weight={700} opacity={s.get(sc.echo)}>
        echo
      </Txt>

      {/* the lanes */}
      <Groove x0={LX0} x1={split < 0.02 ? lerp(LX1, BOX.x, box) : LX1} y={vY} color={VIOLET} />
      {split > 0.02 && (
        <g opacity={split}>
          <Groove x0={LX0} x1={LX1} y={gY} color={GREEN} />
          <rect x={LX1 + 22} y={vY - 22} width={8} height={44} rx={4} fill={VIOLET} />
        </g>
      )}
      <circle cx={pulseX} cy={vY} r={26} fill={`url(#${ID}-pulse)`} opacity={0.5} />
      {split > 0.5 && <circle cx={pulseX2} cy={gY} r={26} fill={`url(#${ID}-pulse)`} opacity={0.5 * split} />}

      {/* the person's line into the buffer: green, straight */}
      {greenIn > 0 && (
        <g>
          <line
            x1={LX1}
            y1={LANE_G}
            x2={lerp(LX1, BOX.x, greenIn)}
            y2={LANE_G}
            stroke={GREEN}
            strokeWidth={6 + 4 * straight}
            strokeOpacity={0.6 + 0.4 * straight}
            strokeLinecap="round"
          />
          {straight > 0 && <line x1={LX0} y1={LANE_G} x2={BOX.x} y2={LANE_G} stroke={GREEN} strokeOpacity={0.18 * straight} strokeWidth={22} strokeLinecap="round" />}
          {greenIn > 0.95 && (
            <path d={`M${BOX.x - 4} ${LANE_G} l-18 -11 M${BOX.x - 4} ${LANE_G} l-18 11`} stroke={GREEN} strokeWidth={5} strokeLinecap="round" />
          )}
        </g>
      )}
      {/* the person's beads streaming into the buffer */}
      {greenStream > 0.01 &&
        [0, 1, 2, 3, 4].map((i) => {
          const L = BOX.x - LX0 - 30;
          const u = (flow * 120 + i * (L / 5)) % L;
          const x = LX0 + 30 + u;
          const vis = clamp(Math.min(u / 40, (L - u) / 40));
          return <Bead key={i} id={ID} x={x} y={LANE_G} r={13} kind="person" opacity={greenStream * vis} />;
        })}

      {/* the circulating beads: examples, which turn out to be the model's own guesses */}
      {stream > 0.01 &&
        Array.from({ length: N_LOOP }, (_, i) => {
          const p = onLoop(flow * 150 + (i * LOOP_LEN) / N_LOOP);
          if (p.vis <= 0) return null;
          return (
            <g key={i}>
              <Bead id={ID} x={p.x} y={p.y} r={17} kind="plain" opacity={stream * p.vis * (1 - reveal)} />
              <Bead id={ID} x={p.x} y={p.y} r={17} kind="ext" opacity={stream * p.vis * reveal} />
            </g>
          );
        })}
      <Txt x={520} y={TRACK_Y + 56} size={28} anchor="middle" color={lerp(0, 1, reveal) > 0.5 ? VIOLET_LIT : INK} weight={600} opacity={s.get(sc.examples)}>
        {reveal > 0.5 ? 'examples = its own guesses' : 'examples'}
      </Txt>

      {/* the feedback buffer */}
      {box > 0.002 && (
        <g opacity={box}>
          <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx={22} fill={`url(#${ID}-glass)`} stroke="#94a3b8" strokeOpacity={0.6} strokeWidth={2} />
          <rect x={BOX.x + 10} y={BOX.y + 8} width={BOX.w * 0.35} height={BOX.h - 16} rx={14} fill="#fff" opacity={0.04} />
          {SLOTS.slice(0, split > 0.5 ? fillG : fill).map((p, i) => (
            <Bead key={i} id={ID} x={p.x} y={p.y} r={15} kind={split > 0.5 ? 'person' : reveal > 0.5 ? 'ext' : 'plain'} />
          ))}
          <Txt x={BOX_CX} y={BOX.y + BOX.h + 40} size={28} anchor="middle" color={INK} weight={600}>
            feedback buffer
          </Txt>
        </g>
      )}
      {/* × not a positive label */}
      {s.get(sc.notLabel) > 0 && (
        <g opacity={clamp(s.get(sc.notLabel))}>
          <circle cx={BOX.x - 22} cy={TRACK_Y} r={22} fill="#3f0d1a" stroke={ROSE} strokeWidth={3.5} />
          <path d={`M${BOX.x - 31} ${TRACK_Y - 9} l18 18 M${BOX.x - 13} ${TRACK_Y - 9} l-18 18`} stroke={ROSE} strokeWidth={4} strokeLinecap="round" />
          <Txt x={BOX.x - 8} y={TRACK_Y + 70} size={28} anchor="end" color={ROSE} weight={700}>
            not a positive label
          </Txt>
        </g>
      )}

      {/* sources: the model (in the extension) and the person */}
      <ModelOrb id={ID} x={ORB_X} y={orbY} r={ORB_R} pattern={0} twinkle={flow} lit={s.get(sc.orbLit) * (0.6 + 0.4 * Math.sin(flow * 3))} />
      <Txt x={ORB_X} y={orbY + 104} size={26} anchor="middle" color={INK} weight={600}>
        personal model
      </Txt>
      <Txt x={ORB_X} y={orbY + 132} size={22} anchor="middle" color={VIOLET_LIT} opacity={s.get(sc.extLine) * (1 - split)}>
        in the extension
      </Txt>
      <PersonIcon x={ORB_X} y={LANE_G} r={46} opacity={personOp} />
      <Txt x={ORB_X} y={LANE_G + 80} size={26} anchor="middle" color={GREEN} weight={600} opacity={personOp}>
        person
      </Txt>
      <Txt x={LX0 + 10} y={LANE_V + 56} size={24} color={VIOLET_LIT} opacity={s.get(sc.extTag)}>
        made by the extension
      </Txt>

      {/* the named beads */}
      <BeadL b={A} kind="ext" name="suggestion shown" s={s} />
      <BeadL b={B} kind="ext" name="focus moved" s={s} />
      <Txt x={B.x} y={B.y + 56} size={24} anchor="middle" color={VIOLET_LIT} opacity={s.get(sc.own) * B.op}>
        the extension's own doing
      </Txt>
      <BeadL b={C} kind="person" name="person types" s={s} />
      <BeadL b={D} kind="person" name="dismissal" s={s} />

      {/* exposure / needs interpretation */}
      {s.get(sc.laneTags) > 0 && (
        <g opacity={s.get(sc.laneTags)}>
          <Txt x={LX1 + 52} y={LANE_V + 2} size={30} color={VIOLET_LIT} weight={700}>
            exposure
          </Txt>
          <Txt x={LX1 + 52} y={LANE_V + 32} size={22} color={DIM}>
            = shown to the person
          </Txt>
          <Txt x={LX1 + 52} y={LANE_G - 6} size={30} color={GREEN} weight={700}>
            needs
          </Txt>
          <Txt x={LX1 + 52} y={LANE_G + 26} size={30} color={GREEN} weight={700}>
            interpretation
          </Txt>
        </g>
      )}

      {/* the strength meter: an ordering, no numbers */}
      {s.get(sc.meter) > 0 && (
        <g opacity={s.get(sc.meter)}>
          <defs>
            <linearGradient id={`${ID}-meter`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={GREEN} stopOpacity="0.9" />
              <stop offset="1" stopColor="#334155" stopOpacity="0.6" />
            </linearGradient>
          </defs>
          <rect x={METER.x - 9} y={METER.y0} width={18} height={METER.y1 - METER.y0} rx={9} fill={`url(#${ID}-meter)`} />
          <path d={`M${METER.x - 14} ${METER.y0 - 6} l14 -18 l14 18`} fill="none" stroke={GREEN} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      <Txt x={METER.x + 38} y={METER.y0 + 37} size={28} color={GREEN} weight={700} opacity={s.get(sc.mTop)}>
        typing: stronger
      </Txt>
      <Txt x={METER.x + 38} y={METER.y1 - 19} size={26} color={VIOLET_LIT} weight={700} opacity={s.get(sc.mBot)}>
        focus move: weaker
      </Txt>
      {s.get(sc.mSide) > 0 && (
        <g opacity={s.get(sc.mSide)}>
          <path d={`M${METER.x + 22} 290 H${1078}`} stroke={DIM} strokeWidth={3} strokeDasharray="6 6" />
          <path d={`M${1072} 282 l9 8 l-9 8`} fill="none" stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <Txt x={1110} y={342} size={24} anchor="middle" color={GREEN} weight={600}>
            dismissal:
          </Txt>
          <Txt x={1110} y={370} size={24} anchor="middle" color={INK}>
            something else
          </Txt>
        </g>
      )}
      {s.get(sc.choice) > 0 && (
        <g opacity={clamp(s.get(sc.choice))} transform={`rotate(-3 1040 96)`}>
          <rect x={850} y={72} width={380} height={48} rx={10} fill="#1c1407" fillOpacity={0.9} stroke={AMBER} strokeWidth={3} />
          <Txt x={1040} y={105} size={25} anchor="middle" color={AMBER} weight={700}>
            our choice · not yet measured
          </Txt>
        </g>
      )}

      {/* accepted ≠ wanted */}
      <Txt x={990} y={150} size={36} anchor="middle" color={INK} weight={700} opacity={s.get(sc.accepted)}>
        accepted ≠ wanted
      </Txt>
      {s.get(sc.qmark) > 0 && (
        <Txt x={B.x} y={B.y + 15} size={44} anchor="middle" color="#1e1b4b" weight={800} opacity={clamp(s.get(sc.qmark))}>
          ?
        </Txt>
      )}
      {s.get(sc.trust) > 0 && (
        <g opacity={s.get(sc.trust)}>
          <rect x={1052} y={252} width={150} height={44} rx={22} fill="#1c1407" stroke={AMBER} strokeWidth={2.5} />
          <Txt x={1127} y={282} size={24} anchor="middle" color={AMBER} weight={700}>
            trust bias
          </Txt>
        </g>
      )}
      {[
        { op: s.get(sc.easy), y: 372, t: 'it was just easy' },
        { op: s.get(sc.wanted), y: 438, t: 'it was what I wanted' },
      ].map((b, i) =>
        b.op > 0 ? (
          <g key={i} opacity={b.op}>
            <circle cx={990 - 10 + i * 4} cy={325 + i * 2} r={5 - i} fill="#cbd5e1" />
            <rect x={990 - 150} y={b.y - 34} width={300} height={48} rx={24} fill="#1e293b" stroke="#94a3b8" strokeWidth={1.5} />
            <Txt x={990} y={b.y} size={26} anchor="middle" color={INK}>
              {b.t}
            </Txt>
          </g>
        ) : null,
      )}

      {/* keep some suggestions random */}
      {dice > 0 && (
        <g opacity={clamp(dice * 1.5)}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const L = LX1 - LX0 - 40;
            const u = (flow * 60 + i * (L / 6)) % L;
            const x = LX0 + 30 + u;
            const vis = clamp(Math.min(u / 40, (L - u) / 40));
            return i % 3 === 1 ? (
              <Die key={i} x={x} y={LANE_V} s={30} face={i + Math.floor(flow * 0.7)} opacity={vis} />
            ) : (
              <Bead key={i} id={ID} x={x} y={LANE_V} r={13} kind="ext" opacity={vis} />
            );
          })}
          <Die x={LX0 + 40} y={LANE_V - 70} s={40} face={4} />
          <Txt x={LX0 + 78} y={LANE_V - 60} size={28} color={VIOLET_LIT} weight={700}>
            some suggestions random
          </Txt>
        </g>
      )}
      {s.get(sc.price) > 0 && (
        <g opacity={clamp(s.get(sc.price))}>
          <line x1={LX0 + 40} y1={LANE_V - 90} x2={LX0 + 40} y2={LANE_V - 112} stroke={AMBER} strokeWidth={2.5} />
          <path d={`M${LX0 + 24} ${LANE_V - 160} h330 a10 10 0 0 1 10 10 v28 a10 10 0 0 1 -10 10 h-330 l-14 -24 z`} fill="#1c1407" stroke={AMBER} strokeWidth={2.5} />
          <Txt x={LX0 + 38} y={LANE_V - 128} size={25} color={AMBER} weight={700}>
            cost: some ranking quality
          </Txt>
        </g>
      )}
      {/* weight = 1 ÷ chance shown; the example */}
      <Txt x={1040} y={150} size={30} anchor="middle" color={INK} weight={700} opacity={s.get(sc.weightF)}>
        weight = 1 ÷ chance shown
      </Txt>
      {s.get(sc.ex) > 0 && (
        <g opacity={s.get(sc.ex)}>
          <Txt x={C.x} y={C.y + 66} size={26} anchor="middle" color={DIM}>
            chance shown: 0.5
          </Txt>
          <Txt x={1040} y={446} size={22} anchor="middle" color={DIM}>
            an example, made-up numbers
          </Txt>
        </g>
      )}
      {exResult > 0 && (
        <g>
          <Bead id={ID} x={lerp(C.x, C.x + 80, exResult)} y={C.y} r={34} kind="person" opacity={exResult} />
          <Txt x={1040} y={C.y + 114} size={40} anchor="middle" color={GREEN} weight={800} opacity={exResult}>
            1 ÷ 0.5 = 2
          </Txt>
        </g>
      )}

      {/* three separate controls */}
      {swv > 0 &&
        ['Recording', 'Training', 'Model use'].map((name, i) => {
          const p = swv <= 3 ? clamp(swv - i) : 4 - swv;
          if (p <= 0) return null;
          const x = 270 + i * 290;
          const on = i === 0 ? s.get(sc.recOn) : 1;
          const glow = s.get(sc.modeGlow);
          return (
            <g key={name} opacity={p} transform={`translate(0 ${(1 - p) * 10})`}>
              <rect x={x} y={70} width={262} height={58} rx={29} fill="#1e293b" stroke={glow > 0 ? lerp(0, 1, glow) > 0.5 ? TEALK : '#64748b' : '#64748b'} strokeWidth={1.5 + glow * 1.5} />
              <Txt x={x + 22} y={108} size={26} color={INK} weight={600}>
                {name}
              </Txt>
              <Toggle x={x + 182} y={99} on={on} w={62} />
            </g>
          );
        })}
      <Txt x={270 + 22} y={156} size={22} color={TEALK} weight={600} opacity={s.get(sc.modeGlow) * (swv <= 3 ? 1 : 4 - swv)}>
        {s.get(sc.recOn) > 0.5 ? 'recording: on' : 'recording: off'}
      </Txt>
      {/* roll back a bad model */}
      {roll > 0 && roll < 2 && (
        <g opacity={roll <= 1 ? clamp(roll * 2) : 2 - roll}>
          <circle cx={ORB_X} cy={orbY} r={74} fill="none" stroke={ROSE} strokeOpacity={0.6 * clamp(1 - (roll - 0.5) * 2)} strokeWidth={3} />
          <path
            d={`M${ORB_X + 70} ${orbY - 50} A 86 86 0 0 0 ${ORB_X - 70} ${orbY - 50}`}
            fill="none"
            stroke={AMBER}
            strokeWidth={4}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - clamp(roll)}
            strokeLinecap="round"
          />
          <path d={`M${ORB_X - 70} ${orbY - 50} l-2 -18 M${ORB_X - 70} ${orbY - 50} l17 -6`} stroke={AMBER} strokeWidth={4} strokeLinecap="round" opacity={clamp(roll * 2 - 1)} />
          <Txt x={ORB_X} y={orbY - 120} size={28} anchor="middle" color={AMBER} weight={700}>
            roll back
          </Txt>
        </g>
      )}

      {/* two records */}
      {s.get(sc.cards) > 0 && (
        <g opacity={s.get(sc.cards)}>
          <Bead id={ID} x={520} y={LANE_V} r={26} kind="ext" glow={0.8} />
          <rect x={560} y={LANE_V - 38} width={300} height={76} rx={14} fill="#1b1533" stroke={VIOLET} strokeWidth={2} />
          <Txt x={580} y={LANE_V - 6} size={26} color={INK} weight={700}>
            Tab accepted
          </Txt>
          <Txt x={580} y={LANE_V + 24} size={22} color={VIOLET_LIT}>
            source: extension
          </Txt>
          <Bead id={ID} x={520} y={LANE_G} r={26} kind="person" glow={0.8} />
          <rect x={560} y={LANE_G - 38} width={300} height={76} rx={14} fill="#062a1e" stroke={GREEN} strokeWidth={2} />
          <Txt x={580} y={LANE_G - 6} size={26} color={INK} weight={700}>
            dismissed
          </Txt>
          <Txt x={580} y={LANE_G + 24} size={22} color={GREEN}>
            source: person
          </Txt>
        </g>
      )}
      <Txt x={640} y={110} size={40} anchor="middle" color={INK} weight={700} opacity={s.get(sc.finale)}>
        follow the person, not the echo
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
