// The Progress Judge, chapter 1: a builder and a critic volley around a loop; their verdicts land as dots on a ground
// cross-section (findings across, depth down); a healthy rework digs down to the 0 wall, this one orbits at 4 findings,
// and a teal eye arrives to read the whole curve.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BLUE_T,
  BuilderTag,
  CARD,
  CARD_EDGE,
  CriticTag,
  Cross,
  DIM,
  ExampleTag,
  GREEN,
  GREEN_T,
  Glow,
  INK,
  JudgeEye,
  ORANGE_T,
  RED,
  RED_T,
  SOFT,
  TEAL_T,
  Tick,
  Txt,
  VerdictDot,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  smoothPath,
  span,
  stag,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'the-progress-judge-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const W = {
  loop: voice.on(0, 'loop'),
  builder: voice.on(0, 'builder'),
  claim: voice.on(0, 'makes a claim'),
  critic: voice.on(0, 'critic'),
  breakIt: voice.on(0, 'break it'),
  reworks: voice.on(0, 'reworks forever'),
  never: voice.on(0, 'never notices'),
  watch: voice.at(1),
  attempt1: voice.on(1, 'Attempt one'),
  refuted1: voice.on(1, 'refuted'),
  four1: voice.on(1, 'four findings'),
  fair1: voice.on(1, 'Fair findings'),
  job: voice.on(1, 'the critic is doing'),
  end1: voice.end(1),
  attempt2: voice.on(2, 'Attempt two'),
  fixes: voice.on(2, 'fixes those'),
  four2: voice.on(2, 'four different'),
  alsoFair: voice.on(2, 'Also fair'),
  attempt3: voice.on(2, 'Attempt three'),
  same3: voice.on(2, 'the same'),
  every: voice.on(2, 'Every single verdict'),
  locally: voice.on(2, 'locally reasonable'),
  step: voice.on(3, 'step back'),
  plot: voice.on(3, 'plot the sequence'),
  howMany: voice.on(3, 'how many findings'),
  howDeep: voice.on(3, 'how deep'),
  healthy: voice.on(4, 'A healthy rework narrows'),
  old: voice.on(4, 'Old findings close'),
  newOnes: voice.on(4, 'new ones move'),
  until: voice.on(4, 'until no blocking'),
  noBlocking: voice.on(4, 'blocking finding stands'),
  verified: voice.on(4, 'writes verified'),
  follow: voice.on(4, 'Follow-ups'),
  end4: voice.end(4),
  thisTask: voice.at(5),
  sameClass: voice.on(5, 'Same class of failure'),
  cosmetic: voice.on(5, 'cosmetic changes'),
  scope: voice.on(5, 'scope creeping wider'),
  orbit: voice.on(5, 'The points orbit'),
  neverZero: voice.on(5, 'never approaches zero'),
  end5: voice.end(5),
  gap: voice.on(6, 'And here is the gap'),
  reads: voice.on(6, 'builder reads'),
  log: voice.on(6, 'Verification log'),
  every6: voice.on(6, 'every verdict is in front'),
  nobody: voice.on(6, 'Nobody is asked'),
  progress6: voice.on(6, 'The progress critic'),
  window6: voice.on(6, 'one three-run window'),
  end6: voice.end(6),
  notAny: voice.on(7, 'not a property of any verdict'),
  traj: voice.on(7, 'property of the trajectory'),
  windows7: voice.on(7, 'only in three-run windows'),
  end7: voice.end(7),
  burn: voice.on(8, 'burn tokens'),
  letIt: voice.on(8, 'as long as you let it'),
  plausible: voice.on(8, 'one plausible attempt'),
  leftAlone: voice.on(8, 'Left alone'),
  adding: voice.on(8, 'never adding anything up'),
  end8: voice.end(8),
  judge: voice.on(9, 'a judge of its own'),
  third: voice.on(9, 'A third critic'),
  neitherB: voice.on(9, 'neither the builder'),
  refuting: voice.on(9, 'the one refuting'),
  onlyJob: voice.on(9, 'whose only job'),
  readCurve: voice.on(9, 'read the curve'),
  next: voice.on(9, 'the machine we open next'),
};

// ── the plane: a cross-section of ground ───────────────────────────────────
const WX = 190; // the 0 wall
const UNIT = 150; // one finding
const fx = (f: number) => WX + f * UNIT;
const TOP = 96;
const BAND = 72;
const BOTTOM = TOP + BAND * 5; // 456
const RIGHT = 975;
const levelY = (l: number) => TOP + BAND * (l - 0.5);

// three refuted attempts, all at 4 findings, depth level 1, stacked inside the band
const ATT = [109, 132, 155].map((y) => ({ x: fx(4), y }));
// the orbit: an ellipse around 4 findings whose top is attempt three
const OC = { x: fx(4), y: 212, rx: 132, ry: 60 };
const orbitAt = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: OC.x + OC.rx * Math.cos(a), y: OC.y + OC.ry * Math.sin(a) };
};
const ORBIT_DEG = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => -90 + 40 * k);
const DOTS = [...ATT, ...ORBIT_DEG.map(orbitAt)]; // 11 verdicts, in order
const ORBIT_D = `M ${OC.x} ${OC.y - OC.ry} A ${OC.rx} ${OC.ry} 0 1 1 ${OC.x} ${OC.y + OC.ry} A ${OC.rx} ${OC.ry} 0 1 1 ${OC.x} ${OC.y - OC.ry}`;
// healthy rework: findings 4,3,2,1,0 while depth climbs from level 1 to level 5
const HEALTHY = [
  { x: fx(4), y: 132 },
  { x: fx(3), y: 208 },
  { x: fx(2), y: 282 },
  { x: fx(1), y: 352 },
  { x: fx(0), y: levelY(5) },
];
const HEALTHY_D = smoothPath(HEALTHY);
const H_AT = [W.healthy - 0.3, W.healthy + 0.5, W.old + 0.3, W.newOnes + 0.4, W.noBlocking];
/** how much of the healthy path is drawn: it reaches dot i when dot i lands */
function healthyDrawAt(T: number): number {
  for (let i = 1; i < H_AT.length; i++) {
    const a = H_AT[i - 1] + 0.1;
    const b = H_AT[i];
    if (T < b) return clamp01((i - 1 + clamp01((T - a) / (b - a))) / 4);
  }
  return 1;
}

/** a three-dot window for the lens: centre, angle and length */
function windowOf(i: number) {
  const a = DOTS[i];
  const b = DOTS[i + 2];
  const m = DOTS[i + 1];
  const cx = (a.x + b.x + m.x) / 3;
  const cy = (a.y + b.y + m.y) / 3;
  let ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  if (ang > 90) ang -= 180;
  if (ang < -90) ang += 180;
  return { x: cx, y: cy, rot: ang, w: Math.hypot(b.x - a.x, b.y - a.y) + 66 };
}
const WINS = [windowOf(0), windowOf(3), windowOf(6)];

// ground grains, fixed once
const rand = mulberry32(31);
const GRAINS = Array.from({ length: 240 }, () => {
  const depth = Math.pow(rand(), 0.8);
  return { u: rand(), y: TOP + 6 + depth * (BOTTOM - TOP - 12), r: 0.8 + rand() * 1.6, a: 0.1 + depth * 0.28 + rand() * 0.1 };
});

// the loop of line 0
const RING = { x: 640, y: 290, rx: 300, ry: 165 };
const ringAt = (a: number) => ({ x: RING.x + RING.rx * Math.cos(a), y: RING.y + RING.ry * Math.sin(a) });
const LAP = 3.4;

// corner places for the two tags
const B_HOME = { x: 1190, y: 100 };
const C_HOME = { x: 1190, y: 452 };

// cards of lines 1 and 2
const CARD_C = { x: 450, y: 262 };
const CARDS = [
  { at: W.attempt1, n: 1, stamp: W.refuted1, chips: W.four1, fair: W.fair1, gone: W.end1 + 0.1, f: ['F1', 'F2', 'F3', 'F4'] },
  { at: W.attempt2, n: 2, stamp: voice.on(2, 'refuted'), chips: W.four2, fair: W.alsoFair, gone: W.attempt3 - 0.62, f: ['F5', 'F6', 'F7', 'F8'] },
  { at: W.attempt3, n: 3, stamp: W.attempt3 + 0.35, chips: W.same3 - 0.45, fair: W.same3 + 0.25, gone: W.every - 0.45, f: ['F9', 'F10', 'F11', 'F12'] },
];
// when each of the 11 verdict dots lands
const DOT_AT = [
  CARDS[0].gone + 0.55,
  CARDS[1].gone + 0.55,
  CARDS[2].gone + 0.5,
  W.thisTask + 1.3,
  W.sameClass,
  W.sameClass + 0.95,
  W.cosmetic,
  W.cosmetic + 0.8,
  W.scope,
  W.scope + 0.8,
  W.orbit,
];
const SINGLE = 7;
const COMET_AT = W.orbit + 1.0;
const COMET_LAP = 3.6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 700, y: 280, k: 1.06 }, { at: W.watch, dur: 1.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: W.step, dur: 1.3, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Plane({ T, op }: { T: number; op: number }) {
  if (op <= 0.01) return null;
  const sweep = (l: number) => bump(T, W.howDeep + 0.25 * l, 0.5);
  const drift = T * 3;
  const deepLit = span(T, W.howDeep, voice.end(3) + 1.0, 0.4, 0.6);
  return (
    <g opacity={op}>
      <defs>
        <linearGradient id={`${UID}-wall`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor={GREEN} stopOpacity={0.35} />
          <stop offset="100%" stopColor={GREEN} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${UID}-ground`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#8aa0bd" stopOpacity={0.07} />
          <stop offset="100%" stopColor="#8aa0bd" stopOpacity={0.2} />
        </linearGradient>
        <clipPath id={`${UID}-clip`}>
          <rect x={WX} y={TOP} width={RIGHT - WX} height={BOTTOM - TOP} rx={6} />
        </clipPath>
      </defs>
      <rect x={WX} y={TOP} width={RIGHT - WX} height={BOTTOM - TOP} rx={6} fill={`url(#${UID}-ground)`} />
      {[1, 2, 3, 4, 5].map((l) => (
        <rect key={l} x={WX} y={TOP + BAND * (l - 1)} width={RIGHT - WX} height={BAND} fill={rgba('#a5b4cc', 0.02 * l + 0.1 * sweep(l))} />
      ))}
      <g clipPath={`url(#${UID}-clip)`}>
        {GRAINS.map((g, i) => {
          const x = WX + ((g.u * (RIGHT - WX) + drift * (0.4 + (i % 3) * 0.3)) % (RIGHT - WX));
          return <circle key={i} cx={x} cy={g.y} r={g.r} fill="#b8c6da" opacity={g.a} />;
        })}
      </g>
      {[1, 2, 3, 4].map((l) => (
        <line key={l} x1={WX} x2={RIGHT} y1={TOP + BAND * l} y2={TOP + BAND * l} stroke="rgba(165,180,204,0.16)" strokeWidth={1.5} strokeDasharray="3 7" />
      ))}
      <rect x={WX} y={TOP} width={RIGHT - WX} height={BOTTOM - TOP} rx={6} fill="none" stroke="rgba(165,180,204,0.22)" strokeWidth={1.5} />
      {/* depth, named */}
      <Txt x={RIGHT + 30} y={(TOP + BOTTOM) / 2} size={26} color={mix(DIM, INK, deepLit)} rotate={90} weight={600}>
        how deep →
      </Txt>
    </g>
  );
}

function Wall({ T, lit }: { T: number; lit: number }) {
  const op = win(T, W.attempt1, 0.6);
  if (op <= 0.01) return null;
  return (
    <g opacity={op}>
      <rect x={WX} y={TOP} width={46 + 30 * lit} height={BOTTOM - TOP} fill={`url(#${UID}-wall)`} opacity={0.5 + 0.5 * lit} />
      <line x1={WX} x2={WX} y1={TOP - 6} y2={BOTTOM + 6} stroke={mix('#3d6b52', '#6ee7a0', lit)} strokeWidth={5 + 2 * lit} strokeLinecap="round" />
    </g>
  );
}

function Axis({ T }: { T: number }) {
  const p = win(T, W.howMany - 0.1, 1.2, ease.linear);
  const lit = span(T, W.howMany, W.howDeep + 0.2, 0.3, 0.6);
  const titleOp = win(T, W.howMany, 0.5);
  if (p <= 0.01) return null;
  return (
    <g>
      {[0, 1, 2, 3, 4, 5].map((f) => {
        const u = stag(p, f, 6, 1.2);
        if (u <= 0.01) return null;
        return (
          <g key={f} opacity={u}>
            <line x1={fx(f)} x2={fx(f)} y1={BOTTOM} y2={BOTTOM + 10} stroke={DIM} strokeWidth={2} />
            <Txt x={fx(f)} y={BOTTOM + 28} size={f === 4 || f === 0 ? 28 : 24} color={f === 4 ? RED_T : f === 0 ? GREEN_T : SOFT} weight={700}>
              {f}
            </Txt>
          </g>
        );
      })}
      <Txt x={RIGHT} y={BOTTOM + 64} size={26} anchor="end" color={mix(DIM, INK, lit)} opacity={titleOp}>
        findings raised →
      </Txt>
    </g>
  );
}

function VerdictCard({ T, c }: { T: number; c: (typeof CARDS)[number] }) {
  const inU = win(T, c.at, 0.5);
  if (T < c.at || T > c.gone + 0.7) return null;
  const shrink = win(T, c.gone, 0.6, ease.move);
  const target = ATT[c.n - 1];
  const cx = lerp(CARD_C.x, target.x, shrink);
  const cy = lerp(CARD_C.y - 60 * (1 - inU), target.y, shrink);
  const k = lerp(1, 0.08, shrink);
  const op = inU * (1 - win(T, c.gone + 0.4, 0.2));
  const stamp = win(T, c.stamp, 0.35, ease.pop);
  const chipsP = clamp01((T - c.chips) / 0.8);
  const fairP = clamp01((T - c.fair) / 0.8);
  const w = 300;
  const h = 180;
  return (
    <g opacity={op} transform={`translate(${cx} ${cy}) scale(${k})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} rx={16} fill="rgba(0,0,0,0.35)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill={CARD} stroke={mix(CARD_EDGE, RED, stamp * 0.7)} strokeWidth={3} />
      <Txt x={0} y={-h / 2 + 36} size={32} color={INK} weight={700}>
        Attempt {c.n}
      </Txt>
      {stamp > 0.01 && (
        <g transform={`translate(0 6) rotate(-6) scale(${lerp(1.6, 1, stamp)})`} opacity={clamp01(stamp * 1.4)}>
          <rect x={-104} y={-24} width={208} height={48} rx={8} fill="rgba(217,83,79,0.12)" stroke={RED} strokeWidth={3.5} />
          <Txt x={0} y={2} size={34} color={RED_T} weight={800} spacing={3}>
            REFUTED
          </Txt>
        </g>
      )}
      <Txt x={0} y={h / 2 - 32} size={30} color={INK} weight={700} opacity={win(T, c.chips, 0.4)}>
        4 findings
      </Txt>
      {/* the four finding chips under the card */}
      {c.f.map((name, i) => {
        const u = stag(chipsP, i, 4, 1.2);
        if (u <= 0.01) return null;
        const x = -117 + i * 78;
        const y = h / 2 + 50 - 14 * (1 - u);
        const t = stag(fairP, i, 4, 1.2);
        return (
          <g key={name} opacity={u}>
            <rect x={x - 33} y={y - 21} width={66} height={42} rx={10} fill="rgba(217,83,79,0.16)" stroke={RED} strokeWidth={2.5} />
            <Txt x={x} y={y + 1} size={23} color={INK} weight={700} font={mono}>
              {name}
            </Txt>
            <Tick x={x + 30} y={y - 26} s={13} u={t} width={4.5} />
          </g>
        );
      })}
      <Txt x={w / 2 + 30} y={h / 2 + 52} size={30} anchor="start" color={GREEN_T} weight={700} opacity={win(T, c.fair, 0.4)}>
        fair
      </Txt>
    </g>
  );
}

function LogScroll({ T }: { T: number }) {
  const op = span(T, W.log - 0.1, W.end6 + 1.2, 0.5, 0.6);
  if (op <= 0.01) return null;
  const unroll = win(T, W.log - 0.1, 0.9, ease.move);
  const glowU = span(T, W.every6, W.end6 + 1.2, 0.5, 0.6);
  const x = 1030;
  const y = 150;
  const w = 200;
  const h = 244 * unroll;
  const rows = DOTS.length;
  return (
    <g opacity={op}>
      {glowU > 0 && <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={18} fill={rgba('#3b6fd4', 0.18 * glowU)} />}
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#1b2438" stroke={mix(CARD_EDGE, '#86aaf2', glowU)} strokeWidth={2.5} />
      <rect x={x - 6} y={y - 8} width={w + 12} height={16} rx={8} fill="#2a3550" />
      <rect x={x - 6} y={y + h - 8} width={w + 12} height={16} rx={8} fill="#2a3550" />
      <Txt x={x + w / 2} y={y + 30} size={24} color={INK} weight={700} opacity={clamp01(unroll * 2 - 0.5)}>
        Verification log
      </Txt>
      {Array.from({ length: rows }, (_, i) => {
        const ry = y + 58 + i * 16.5;
        if (ry > y + h - 14) return null;
        const lit = clamp01((T - W.every6 - i * 0.08) / 0.3);
        return (
          <g key={i}>
            <circle cx={x + 26} cy={ry} r={6} fill="none" stroke={RED} strokeWidth={2.5} />
            <rect x={x + 42} y={ry - 3} width={110 - (i % 3) * 18} height={6} rx={3} fill={mix('#4b5670', '#86aaf2', lit * glowU)} />
          </g>
        );
      })}
    </g>
  );
}

function TokenMeter({ T }: { T: number }) {
  const op = span(T, W.burn - 0.1, W.judge - 0.6, 0.5, 0.6);
  if (op <= 0.01) return null;
  const x = 1092;
  const y = 196;
  const w = 56;
  const h = 210;
  // climbs one notch each time the comet passes a verdict
  const passes = Math.max(0, (T - W.burn) / (COMET_LAP / 9));
  const fill = Math.min(0.97, passes * 0.032 + 0.04);
  const fy = y + h - h * fill;
  return (
    <g opacity={op}>
      <Txt x={x + w / 2} y={y - 26} size={26} color={INK} weight={700}>
        tokens spent
      </Txt>
      <rect x={x} y={y} width={w} height={h} rx={w / 2} fill="rgba(148,163,184,0.08)" stroke="#5b6782" strokeWidth={2.5} />
      <defs>
        <linearGradient id={`${UID}-fuel`} x1="0" x2="0" y1="1" y2="0">
          <stop offset="0%" stopColor="#b33a36" />
          <stop offset="100%" stopColor="#f08a5d" />
        </linearGradient>
        <clipPath id={`${UID}-tube`}>
          <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx={w / 2 - 4} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${UID}-tube)`}>
        <rect x={x} y={fy} width={w} height={y + h - fy} fill={`url(#${UID}-fuel)`} />
        <rect x={x + 10} y={fy} width={8} height={y + h - fy} fill="rgba(255,255,255,0.18)" />
      </g>
      {[1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1={x + w - 14} x2={x + w - 4} y1={y + (h * i) / 6} y2={y + (h * i) / 6} stroke="rgba(230,237,246,0.35)" strokeWidth={2} />
      ))}
      <Txt x={x + w + 22} y={fy} size={30} color={RED_T} weight={800} opacity={win(T, W.burn + 0.4, 0.4)}>
        ↑
      </Txt>
    </g>
  );
}

// ── the frame ──────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const camState = s.get(scene.cam);

  // line 0: the loop
  const ringDraw = win(T, W.loop - 0.15, 1.3, ease.draw);
  const toCorner = win(T, W.watch, 1.5, ease.move);
  const ringOp = 1 - win(T, W.watch + 0.4, 1.0);
  const spin = T * 0.35 + Math.max(0, T - W.reworks) * 0.9;
  const bIn = win(T, W.builder - 0.1, 0.5, ease.pop);
  const cIn = win(T, W.critic - 0.1, 0.5, ease.pop);

  // tag places: big on the ring, then small in the corners
  const bPos = { x: lerp(RING.x - RING.rx, B_HOME.x, toCorner), y: lerp(RING.y, B_HOME.y, toCorner) };
  const cPos = { x: lerp(RING.x + RING.rx, C_HOME.x, toCorner), y: lerp(RING.y, C_HOME.y, toCorner) };
  const bSize = lerp(112, 54, toCorner);
  const cSize = lerp(124, 62, toCorner);

  // the claim card circulating on the ring
  const cardRun = T >= W.claim && T < W.watch + 0.8;
  const cardA = Math.PI + (2 * Math.PI * Math.max(0, T - W.claim)) / LAP;
  const onBottom = Math.sin(cardA) > 0;
  const cardP = ringAt(cardA);
  const refutedTint = onBottom ? clamp01(Math.sin(cardA) * 4) : 0;
  const cardOp = cardRun ? Math.min(win(T, W.claim, 0.3), 1 - win(T, W.watch, 0.6)) : 0;

  // builder hammer: swings when the card comes home, and when it "fixes those"
  const lapPhase = ((Math.max(0, T - W.claim) / LAP) % 1 + 1) % 1;
  const homeSwing = T > W.claim + LAP * 0.9 && T < W.watch ? bump(lapPhase, 0.0, 0.08) + bump(lapPhase, 1.0, 0.08) : 0;
  const swing = -40 * Math.max(homeSwing, bump(T, W.fixes + 0.2, 0.3), bump(T, W.attempt3 - 0.2, 0.25));

  // plane and its parts
  const planeOp = win(T, W.watch + 0.4, 1.4);
  const wallLit = span(T, W.noBlocking, W.thisTask + 0.2, 0.5, 0.8);
  const exampleOp = win(T, W.attempt1, 0.5);

  // three attempt dots: hidden while the healthy path is shown
  const healthyDraw = healthyDrawAt(T);
  const healthyOp = span(T, W.healthy - 0.4, W.thisTask, 0.5, 0.7);
  const attHide = span(T, W.healthy - 0.4, W.thisTask, 0.4, 0.5);
  const fairBadge = span(T, W.locally - 0.4, W.step + 0.5, 0.3, 0.5);
  const everyFair = span(T, W.every, W.step + 0.5, 0.4, 0.5);

  // the trajectory curve and its states
  const stub = span(T, W.plot, W.healthy - 0.4, 0.8, 0.5) + win(T, W.thisTask + 0.3, 0.6) * (1 - win(T, W.nobody, 0.8)) + win(T, W.traj, 1.0);
  const orbitDraw = win(T, W.orbit + 0.1, 1.3, ease.draw);
  const orbitErase = win(T, W.nobody, 0.9, ease.move);
  const orbitRedraw = win(T, W.traj, 1.3, ease.draw);
  const curveTeal = win(T, W.readCurve - 0.1, 1.0);
  const grey = win(T, W.nobody + 0.2, 0.8) * (1 - win(T, W.traj, 0.8));
  const single = span(T, W.notAny, W.traj - 0.1, 0.4, 0.4);
  const trajLit = win(T, W.traj, 1.0);

  // the comet that keeps going round
  const cometOp = win(T, COMET_AT, 0.5);
  const cometDeg = -90 + (360 * Math.max(0, T - COMET_AT)) / COMET_LAP;

  // lens and eye
  const lensIn = win(T, W.progress6 + 0.3, 1.3, ease.move);
  const lensOut = win(T, W.burn - 0.6, 0.5);
  const hop1 = win(T, W.windows7, 0.55, ease.move);
  const hop2 = win(T, W.windows7 + 0.85, 0.55, ease.move);
  const wsel = hop2 > 0 ? { a: WINS[1], b: WINS[2], u: hop2 } : { a: WINS[0], b: WINS[1], u: hop1 };
  const lens = {
    x: lerp(wsel.a.x, wsel.b.x, wsel.u),
    y: lerp(wsel.a.y, wsel.b.y, wsel.u),
    rot: lerp(wsel.a.rot, wsel.b.rot, wsel.u),
    w: lerp(wsel.a.w, wsel.b.w, wsel.u),
  };
  const lensX = lerp(-200, lens.x, lensIn);
  const lensOp = lensIn * (1 - lensOut);
  const inWindow = (i: number) => {
    if (lensOp < 0.05) return 0;
    const start = hop2 > 0.5 ? 6 : hop1 > 0.5 ? 3 : 0;
    return i >= start && i < start + 3 ? lensOp : 0;
  };
  const eyeU = win(T, W.judge - 0.1, 1.2, ease.move);
  const eyeLook = win(T, W.readCurve - 0.2, 1.4, ease.move);
  const eyeX = 450;
  const eyeY = 290;
  const lookA = (T - W.readCurve) * 1.6;
  const lookX = lerp(0.85, 0.85 + 0.12 * Math.cos(lookA), eyeLook);
  const lookY = lerp(-0.5, -0.5 + 0.4 * Math.sin(lookA), eyeLook);

  // labels of lines 5 to 9
  const l5 = (at: number) => span(T, at, W.gap + 0.8, 0.45, 0.5);
  const gapOp = span(T, W.neverZero, W.gap + 0.9, 0.5, 0.5);
  const gapDraw = win(T, W.neverZero, 0.9, ease.draw);
  const nobodyOp = span(T, W.nobody, W.notAny - 0.1, 0.45, 0.5);
  const pcLabel = span(T, W.progress6, W.burn - 0.6, 0.45, 0.5);
  const trajLabel = span(T, W.traj + 0.2, W.burn - 0.6, 0.45, 0.5);
  const plausibleOp = span(T, W.plausible, W.judge - 0.6, 0.4, 0.5);
  const addOp = span(T, W.adding, W.judge - 0.6, 0.45, 0.5);
  const thirdOp = win(T, W.third, 0.5);
  const jobOp = win(T, W.onlyJob, 0.5);
  const crossB = win(T, W.neitherB + 0.4, 0.5, ease.draw);
  const crossC = win(T, W.refuting, 0.5, ease.draw);
  const nextGlow = win(T, W.next, 0.8);

  // dot appearance
  const dotOp = (i: number) => {
    const land = win(T, DOT_AT[i], 0.35, ease.pop);
    const hide = i < 3 ? attHide : 0;
    return land * (1 - hide);
  };

  const cometP = orbitAt(cometDeg);
  const cometTail = [1, 2, 3, 4].map((k) => orbitAt(cometDeg - k * 7));

  return (
    <Camera {...camState}>
      {/* ── the loop of line 0 ── */}
      {ringOp > 0.01 && (
        <g opacity={ringOp} transform={`translate(${lerp(0, OC.x - RING.x, toCorner)} ${lerp(0, OC.y - RING.y, toCorner)}) translate(${RING.x} ${RING.y}) scale(${lerp(1, 0.33, toCorner)}) translate(${-RING.x} ${-RING.y})`}>
          <ellipse cx={RING.x} cy={RING.y} rx={RING.rx} ry={RING.ry} fill="none" stroke="rgba(230,237,246,0.10)" strokeWidth={26} />
          <ellipse
            cx={RING.x}
            cy={RING.y}
            rx={RING.rx}
            ry={RING.ry}
            fill="none"
            stroke="rgba(230,237,246,0.55)"
            strokeWidth={5}
            pathLength={100}
            strokeDasharray={`${ringDraw * 100} 100`}
          />
          {ringDraw > 0.95 &&
            [0, 1, 2].map((k) => {
              const a = spin + (k * 2 * Math.PI) / 3;
              const p = ringAt(a);
              const tx = -RING.rx * Math.sin(a);
              const ty = RING.ry * Math.cos(a);
              const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
              return <path key={k} d="M -16 -13 L 12 0 L -16 13 Z" fill="rgba(230,237,246,0.85)" transform={`translate(${p.x} ${p.y}) rotate(${ang})`} />;
            })}
          {cardOp > 0.01 && (
            <g opacity={cardOp} transform={`translate(${cardP.x} ${cardP.y})`}>
              <rect x={-30} y={-38} width={60} height={76} rx={8} fill={mix('#e6edf6', '#f3b2af', refutedTint)} stroke={mix('#ffffff', RED, refutedTint)} strokeWidth={3} />
              {[0, 1, 2].map((r) => (
                <rect key={r} x={-18} y={-22 + r * 16} width={36 - r * 8} height={6} rx={3} fill="rgba(23,32,51,0.45)" />
              ))}
              {refutedTint > 0.05 && <Cross x={0} y={0} s={20} u={refutedTint} color={RED} width={6} />}
            </g>
          )}
          <Txt x={RING.x} y={RING.y - RING.ry - 40} size={30} color={INK} opacity={win(T, W.reworks, 0.5) * (1 - toCorner)}>
            reworks forever
          </Txt>
          <Txt x={RING.x} y={RING.y + 8} size={132} color={SOFT} weight={300} opacity={win(T, W.never, 0.6) * (1 - toCorner)}>
            ?
          </Txt>
        </g>
      )}

      {/* ── the plane ── */}
      <Plane T={T} op={planeOp} />
      <Wall T={T} lit={wallLit} />
      <Axis T={T} />
      <ExampleTag x={RIGHT} y={64} anchor="end" opacity={exampleOp} />

      {/* the healthy rework */}
      {healthyOp > 0.01 && (
        <g opacity={healthyOp}>
          <path d={HEALTHY_D} fill="none" stroke="rgba(230,237,246,0.5)" strokeWidth={4} pathLength={100} strokeDasharray={`${100 * healthyDraw} 100`} strokeLinecap="round" />
          {HEALTHY.map((p, i) => {
            const at = H_AT[i];
            const u = win(T, at, 0.35, ease.pop);
            const g = i === 4 ? win(T, W.verified, 0.5) : 0;
            return (
              <g key={i}>
                {i === 4 && <Glow x={p.x} y={p.y} r={70 * g} color={GREEN} opacity={g} />}
                <VerdictDot x={p.x} y={p.y} r={lerp(12, 15, g)} green={g} opacity={u} />
              </g>
            );
          })}
          {/* old findings close */}
          <g opacity={win(T, W.old, 0.45)}>
            {[0, 1, 2].map((k) => {
              const x = 330 + k * 46;
              const strike = win(T, W.old + 0.25 + k * 0.2, 0.3, ease.draw);
              return (
                <g key={k}>
                  <rect x={x - 18} y={134} width={36} height={26} rx={7} fill="rgba(217,83,79,0.14)" stroke={RED} strokeWidth={2} />
                  <line x1={x - 24} y1={147} x2={x - 24 + 48 * strike} y2={147} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
                </g>
              );
            })}
            <Txt x={330 - 30} y={190} size={28} anchor="start" color={INK}>
              old findings close
            </Txt>
          </g>
          <g opacity={win(T, W.newOnes, 0.45)}>
            <Txt x={250} y={238} size={28} anchor="start" color={INK}>
              new ones go deeper
            </Txt>
            <path d={`M 228 ${216} L 228 ${266}`} stroke={INK} strokeWidth={3} />
            <path d="M 219 256 L 228 270 L 237 256" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </g>
          <Txt x={WX + 34} y={levelY(5) - 4} size={30} anchor="start" color={GREEN_T} weight={800} opacity={win(T, W.noBlocking, 0.5)}>
            0 blocking = verified
          </Txt>
          <Txt x={WX + 34} y={levelY(5) + 24} size={22} anchor="start" color={SOFT} weight={500} opacity={win(T, W.follow, 0.5)}>
            follow-ups: logged, don't block
          </Txt>
        </g>
      )}

      {/* the orbit's curve */}
      {stub > 0.01 && (
        <line x1={ATT[0].x} y1={ATT[0].y} x2={ATT[2].x} y2={ATT[2].y} stroke={curveTeal > 0 ? mix('#e6edf6', TEAL_T, curveTeal) : 'rgba(239,123,119,0.7)'} strokeWidth={3.5} opacity={Math.min(1, stub)} />
      )}
      {orbitDraw > 0.01 && (orbitErase < 0.99 || orbitRedraw > 0.01) && (
        <g>
          {trajLit > 0 && <ellipse cx={OC.x} cy={OC.y} rx={OC.rx} ry={OC.ry} fill="none" stroke={rgba(curveTeal > 0 ? '#45c9c9' : '#e6edf6', 0.12 * trajLit)} strokeWidth={18} />}
          <path
            d={ORBIT_D}
            fill="none"
            stroke={trajLit > 0 ? mix('#e6edf6', TEAL_T, curveTeal) : 'rgba(239,123,119,0.75)'}
            strokeWidth={trajLit > 0 ? 4.5 : 3.5}
            pathLength={100}
            strokeDasharray={orbitRedraw > 0 ? `${orbitRedraw * 100} 100` : `${orbitDraw * (1 - orbitErase) * 100} 100`}
          />
        </g>
      )}
      {/* scope halos that swell each lap */}
      {DOTS.map((p, i) => {
        if (i < 3) return null;
        const u = win(T, Math.max(DOT_AT[i], W.scope), 0.6) * win(T, DOT_AT[i], 0.3) * (1 - win(T, W.gap + 0.6, 0.6));
        if (u <= 0.01) return null;
        return <circle key={`h${i}`} cx={p.x} cy={p.y} r={16 + (i - 3) * 3.4} fill="none" stroke="rgba(239,123,119,0.4)" strokeWidth={2} opacity={u} />;
      })}
      {/* the verdict dots */}
      {DOTS.map((p, i) => {
        const op = dotOp(i);
        if (op <= 0.01) return null;
        const isSingle = i === SINGLE ? single : 0;
        const g = Math.max(grey * (1 - isSingle), single > 0 && i !== SINGLE ? single * 0.75 : 0);
        const w = inWindow(i);
        const glyph = i >= 3 || T > W.thisTask ? win(T, W.sameClass, 0.4) * (1 - win(T, W.gap + 0.6, 0.6)) : 0;
        const tint = win(T, W.cosmetic, 0.5) * glyph;
        return (
          <g key={i}>
            {w > 0 && <circle cx={p.x} cy={p.y} r={21} fill={rgba('#45c9c9', 0.25 * w)} />}
            <VerdictDot x={p.x} y={p.y} r={12} grey={g} opacity={op} glow={0.6 + 0.6 * isSingle} />
            {glyph > 0.01 && (
              <path
                d={`M ${p.x} ${p.y - 6} L ${p.x + 5.5} ${p.y + 4} L ${p.x - 5.5} ${p.y + 4} Z`}
                fill={mix('#f3b2af', ['#f9c97a', '#b9a4f5', '#9fe0f0', '#f6a6c9'][i % 4], tint)}
                opacity={glyph * op * (1 - g * 0.6)}
              />
            )}
            {i < 3 && fairBadge > 0.01 && (
              <g opacity={fairBadge * stag(win(T, W.locally - 0.4, 0.6, ease.linear), i, 3, 1.2)}>
                <circle cx={p.x + 24} cy={p.y} r={9} fill={GREEN} />
                <Tick x={p.x + 24} y={p.y + 0.5} s={6} width={2.6} color="#ffffff" />
              </g>
            )}
          </g>
        );
      })}
      <Txt x={ATT[1].x - 30} y={ATT[1].y} size={28} anchor="end" color={GREEN_T} weight={700} opacity={everyFair}>
        every verdict fair
      </Txt>
      {/* one verdict alone */}
      {single > 0.01 && (
        <g opacity={single}>
          <Cross x={DOTS[SINGLE].x} y={DOTS[SINGLE].y} s={22} u={win(T, W.notAny + 0.5, 0.5, ease.draw)} color={INK} width={4} />
          <Txt x={DOTS[SINGLE].x} y={DOTS[SINGLE].y + 48} size={28} color={INK}>
            one verdict says little
          </Txt>
        </g>
      )}
      <Txt x={450} y={300} size={30} color={INK} opacity={trajLabel}>
        the trajectory says it
      </Txt>

      {/* labels of the orbit */}
      <g>
        <g opacity={l5(W.sameClass)}>
          <path d="M 640 328 L 647 340 L 633 340 Z" fill="#f3b2af" />
          <Txt x={662} y={334} size={28} anchor="start" color={INK}>
            same kind of failure
          </Txt>
        </g>
        <g opacity={l5(W.cosmetic)}>
          <rect x={628} y={366} width={24} height={16} rx={4} fill="none" stroke="#b9a4f5" strokeWidth={2.5} />
          <Txt x={662} y={375} size={28} anchor="start" color={INK}>
            cosmetic change
          </Txt>
        </g>
        <g opacity={l5(W.scope)}>
          <circle cx={640} cy={416} r={11} fill="none" stroke="rgba(239,123,119,0.8)" strokeWidth={2.5} />
          <circle cx={640} cy={416} r={5} fill="none" stroke="rgba(239,123,119,0.8)" strokeWidth={2} />
          <Txt x={662} y={416} size={28} anchor="start" color={INK}>
            scope grows
          </Txt>
        </g>
      </g>
      {gapOp > 0.01 && (
        <g opacity={gapOp}>
          <line x1={WX + 8} y1={OC.y} x2={lerp(WX + 8, OC.x - OC.rx - 22, gapDraw)} y2={OC.y} stroke={INK} strokeWidth={3} strokeDasharray="10 8" />
          <path d={`M ${WX + 8} ${OC.y - 12} L ${WX + 8} ${OC.y + 12}`} stroke={INK} strokeWidth={3} />
          <path d={`M ${OC.x - OC.rx - 22} ${OC.y - 12} L ${OC.x - OC.rx - 22} ${OC.y + 12}`} stroke={INK} strokeWidth={3} opacity={gapDraw} />
          <Txt x={(WX + OC.x - OC.rx) / 2} y={OC.y - 30} size={30} color={INK} weight={700}>
            gap to 0 never closes
          </Txt>
        </g>
      )}
      <Txt x={450} y={330} size={30} color={SOFT} opacity={nobodyOp}>
        nobody plots the curve
      </Txt>

      {/* the comet going round and round */}
      {cometOp > 0.01 && T > COMET_AT && (
        <g opacity={cometOp}>
          {cometTail.map((p, k) => (
            <circle key={k} cx={p.x} cy={p.y} r={6 - k} fill={curveTeal > 0.5 ? TEAL_T : '#ffd0c8'} opacity={0.5 - k * 0.1} />
          ))}
          <circle cx={cometP.x} cy={cometP.y} r={11} fill={rgba(curveTeal > 0.5 ? '#45c9c9' : '#ff9d94', 0.3)} />
          <circle cx={cometP.x} cy={cometP.y} r={6} fill="#fff4f2" />
          {plausibleOp > 0.01 && (
            <g opacity={plausibleOp}>
              <rect x={cometP.x + 16} y={cometP.y - 46} width={176} height={34} rx={17} fill="#1b2438" stroke="#5b6782" strokeWidth={2} />
              <Txt x={cometP.x + 104} y={cometP.y - 28} size={22} color={SOFT} weight={600}>
                looks plausible
              </Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={450} y={330} size={30} color={INK} opacity={addOp}>
        nobody adds it up
      </Txt>
      <Txt x={450} y={250} size={96} color={SOFT} weight={300} opacity={addOp}>
        ?
      </Txt>

      {/* the progress critic's lens */}
      {lensOp > 0.01 && (
        <g>
          <JudgeEye id={`${UID}-lens`} x={lensX} y={lens.y} w={lens.w} h={52} iris={0} rotate={lens.rot} opacity={lensOp} fillAlpha={0.1} />
        </g>
      )}
      <g opacity={pcLabel}>
        <Txt x={OC.x - 140} y={112} size={30} anchor="end" color={TEAL_T} weight={700}>
          progress critic
        </Txt>
        <Txt x={OC.x - 140} y={146} size={26} anchor="end" color={INK} weight={600}>
          3 runs at a time
        </Txt>
      </g>

      {/* the log and the meter in the right column */}
      <LogScroll T={T} />
      <TokenMeter T={T} />

      {/* the judge of its own */}
      {eyeLook > 0.01 && (
        <g opacity={eyeLook}>
          <defs>
            <linearGradient id={`${UID}-beam`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#45c9c9" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#45c9c9" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <path
            d={`M ${eyeX + 70} ${eyeY - 30} L ${OC.x - OC.rx - 10} ${OC.y - OC.ry - 18} L ${OC.x + OC.rx + 10} ${OC.y - OC.ry - 18} L ${OC.x + OC.rx + 10} ${OC.y + OC.ry + 18} L ${OC.x - OC.rx - 10} ${OC.y + OC.ry + 18} Z`}
            fill={`url(#${UID}-beam)`}
          />
        </g>
      )}
      {eyeU > 0.01 && (
        <g>
          <Glow x={eyeX} y={eyeY} r={200 * eyeU} color="#198a8a" opacity={0.6 + 0.4 * nextGlow} />
          <JudgeEye id={`${UID}-eye`} x={eyeX} y={eyeY} w={320 * eyeU} h={150 * eyeU} iris={eyeU} open={clamp01(eyeU * 1.3)} lookX={lookX} lookY={lookY} />
        </g>
      )}
      <Txt x={eyeX} y={eyeY + 102} size={34} color={TEAL_T} weight={800} opacity={thirdOp}>
        a third critic
      </Txt>
      <Txt x={eyeX} y={eyeY + 138} size={26} color={INK} opacity={jobOp}>
        its only job: read the curve
      </Txt>

      {/* ── Builder and Critic ── */}
      <BuilderTag x={bPos.x} y={bPos.y} size={bSize} opacity={bIn} label={false} swing={swing} lit={Math.max(bump(T, W.fixes + 0.2, 0.6), span(T, W.reads, W.end6, 0.4, 0.5))} crossed={crossB} />
      <CriticTag x={cPos.x} y={cPos.y} size={cSize} opacity={cIn} label={false} lit={Math.max(span(T, W.job, W.end1 + 0.3, 0.3, 0.5), bump(T, W.breakIt + 0.2, 0.5))} nod={bump(T, W.job + 0.35, 0.25) + bump(T, W.job + 0.85, 0.25)} crossed={crossC} />
      <g opacity={bIn}>
        <Txt x={lerp(bPos.x, bPos.x - 44, toCorner)} y={lerp(bPos.y + 92, bPos.y, toCorner)} size={lerp(36, 28, toCorner)} anchor={toCorner > 0.5 ? 'end' : 'middle'} color={BLUE_T} weight={700}>
          Builder
        </Txt>
        <Txt x={bPos.x} y={bPos.y + 130} size={26} color={INK} weight={500} opacity={win(T, W.claim, 0.5) * (1 - toCorner * 2)}>
          makes a claim
        </Txt>
      </g>
      <g opacity={cIn}>
        <Txt x={lerp(cPos.x, cPos.x - 48, toCorner)} y={lerp(cPos.y + 98, cPos.y, toCorner)} size={lerp(36, 28, toCorner)} anchor={toCorner > 0.5 ? 'end' : 'middle'} color={ORANGE_T} weight={700}>
          Critic
        </Txt>
        <Txt x={cPos.x} y={cPos.y + 136} size={26} color={INK} weight={500} opacity={win(T, W.breakIt - 0.3, 0.5) * (1 - toCorner * 2)}>
          tries to break it
        </Txt>
      </g>

      {/* the cards of attempts one to three */}
      {CARDS.map((c) => (
        <VerdictCard key={c.n} T={T} c={c} />
      ))}
    </Camera>
  );
}
export const vizScene = () => scene;
