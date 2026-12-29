// Coherence Theater, chapter 4: two returns cross; the marker crosses into the story and won't come back the same way.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  ARROW_HEAD,
  Backdrop,
  CornerTag,
  DIM,
  GREEN,
  Label,
  Marker,
  Person,
  RED,
  SOFT,
  WHITE,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  ui,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'coherence-theater-4';

// ── the sketch (the book's own, not fitted to data) ───────────────────────
const PX0 = 170;
const PX1 = 940;
const PY0 = 470; // return 0
const PYK = 370; // pixels per unit of return
const X = (p: number) => PX0 + p * (PX1 - PX0);
const Y = (r: number) => PY0 - r * PYK;
const G = (p: number) => 0.92 - 0.8 * p; // what checking the source pays
const W = (p: number) => 0.08 + 0.62 * p; // what preserving the story pays
const P_CROSS = 0.84 / 1.42; // where they cross going up
const P_BACK = 0.25; // where checking pays again coming down (placed by the book for the sketch)
const G2_SLOPE = (W(P_BACK) - G(0)) / P_BACK;
const G2 = (p: number) => G(0) + G2_SLOPE * p; // what checking pays once the system has reorganized
const P_G2_ZERO = -G(0) / G2_SLOPE;
const P_START = 0.03;
const P_TOP = 0.95;
const P_END = 0.11;

// the marker's route, as four pieces, each a function of 0..1
const ROUTE: ((u: number) => [number, number])[] = [
  (u) => {
    const p = lerp(P_START, P_CROSS, u);
    return [p, G(p)];
  },
  (u) => {
    const p = lerp(P_CROSS, P_TOP, u);
    return [p, W(p)];
  },
  (u) => {
    const p = lerp(P_TOP, P_BACK, u);
    return [p, W(p)];
  },
  (u) => {
    const p = lerp(P_BACK, P_END, u);
    return [p, G2(p)];
  },
];
const routeAt = (r: number): [number, number] => {
  const k = Math.min(3, Math.max(0, Math.floor(r)));
  return ROUTE[k](clamp01(r - k));
};
const uOfP = (seg: number, p: number) => {
  const ends = [
    [P_START, P_CROSS],
    [P_CROSS, P_TOP],
    [P_TOP, P_BACK],
    [P_BACK, P_END],
  ][seg];
  return seg + (p - ends[0]) / (ends[1] - ends[0]);
};
// the loop: up along checking to the crossing, back along the story to the second crossing, home along the new checking line
const LOOP = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= 30; i++) {
    const p = (P_CROSS * i) / 30;
    pts.push(`${X(p)},${Y(G(p))}`);
  }
  for (let i = 0; i <= 20; i++) {
    const p = lerp(P_CROSS, P_BACK, i / 20);
    pts.push(`${X(p)},${Y(W(p))}`);
  }
  for (let i = 0; i <= 12; i++) {
    const p = lerp(P_BACK, 0, i / 12);
    pts.push(`${X(p)},${Y(G2(p))}`);
  }
  return pts.join(' ');
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const to = (c: ChannelRef<number>, v: number, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });

  // line 0: the chart draws in
  const axes = ch('axes');
  to(axes, 1, 0, 1.2, ease.draw);
  const sketch = ch('sketch');
  to(sketch, 1, 0.3, 0.6);
  const pressure = ch('pressure');
  to(pressure, 1, voice.on(0, 'local pressure') - 0.1, 0.6);
  const green = ch('green');
  to(green, 1, voice.on(0, 'checks the source') - 0.2, 1.2, ease.draw);
  const warm = ch('warm');
  to(warm, 1, voice.on(0, 'preserves the story') - 0.2, 1.2, ease.draw);
  const actors = ch('actors');
  to(actors, 1, voice.on(0, 'Every actor') - 0.1, 0.8);
  to(actors, 0, voice.at(1) + 1.4, 0.6, ease.move);

  // the marker's journey
  const route = ch('route', 0);
  const marker = ch('marker');
  to(marker, 1, voice.on(0, 'reads this chart') - 0.1, 0.5);
  tl.tween(route, uOfP(0, 0.45), { at: voice.at(1) + 0.2, dur: voice.end(1) - voice.at(1) - 0.2, ease: ease.linear });
  tl.tween(route, 1, { at: voice.at(2) + 0.1, dur: voice.on(2, 'cross') - voice.at(2) + 0.1, ease: ease.move });
  tl.tween(route, uOfP(1, 0.68), { at: voice.on(2, 'Correction'), dur: voice.end(2) - voice.on(2, 'Correction'), ease: ease.linear });
  tl.tween(route, 2, { at: voice.at(3), dur: voice.end(3) - voice.at(3), ease: ease.linear });
  const tPast = voice.on(4, 'past the original');
  tl.tween(route, uOfP(2, P_CROSS - 0.02), { at: voice.on(4, 'Reduce') + 0.3, dur: tPast - voice.on(4, 'Reduce') - 0.3, ease: ease.linear });
  const tHop = voice.on(5, 'pay again');
  tl.tween(route, 3, { at: tPast, dur: tHop - tPast, ease: ease.linear });
  tl.tween(route, 4, { at: tHop + 0.1, dur: 5.0, ease: ease.move });

  // line 1: below the crossing
  const below = ch('below');
  to(below, 1, voice.on(1, 'crossing') - 0.2, 0.8);
  const n1 = ['imperfect', 'errors', 'disagreement'].map((w, k) => {
    const c = ch(`n1-${k}`);
    to(c, 1, voice.on(1, w) - 0.1, 0.5);
    return c;
  });
  const recover = ch('recover');
  to(recover, 1, voice.on(1, 'recoverable') - 0.3, 0.6);
  const l1Out = ch('l1Out');
  to(l1Out, 1, voice.on(2, 'Correction') - 0.3, 0.6, ease.move);

  // line 2: the lines cross, quietly
  const crossLine = ch('crossLine');
  to(crossLine, 1, voice.on(2, 'lines cross') - 0.1, 0.9, ease.draw);
  const n2 = ['locally irrational', 'exceeds', 'Nothing dramatic'].map((w, k) => {
    const c = ch(`n2-${k}`);
    to(c, 1, voice.on(2, w) - 0.1, 0.5);
    return c;
  });
  const l2Out = ch('l2Out');
  to(l2Out, 1, voice.on(3, 'Dissent') - 0.4, 0.6, ease.move);

  // line 3: above the threshold
  const above = ch('above');
  to(above, 1, voice.on(3, 'Above') - 0.1, 0.8);
  const n3 = ['Dissent', 'Provisional', 'Evaluators'].map((w, k) => {
    const c = ch(`n3-${k}`);
    to(c, 1, voice.on(3, w) - 0.1, 0.5);
    return c;
  });
  const settled = ch('settled');
  to(settled, 1, voice.on(3, 'settled') - 0.2, 0.6);
  const l3Out = ch('l3Out');
  to(l3Out, 1, voice.on(4, 'Reduce') - 0.3, 0.6, ease.move);
  const zonesOut = ch('zonesOut');
  to(zonesOut, 1, voice.on(4, 'Reduce') - 0.3, 0.8, ease.move);

  // line 4: pressure falls, the marker rides the story line back
  const falls = ch('falls');
  to(falls, 1, voice.on(4, 'Reduce') - 0.1, 0.8, ease.move);
  const droop = ch('droop');
  to(droop, 1, voice.on(4, 'does not retrace') - 0.1, 1.4, ease.move);
  const ghost = ch('ghost');
  to(ghost, 1, voice.on(4, 'original crossing') - 0.1, 0.6);
  const reorg = ch('reorg');
  to(reorg, 1, voice.on(4, 'because') - 0.1, 0.6);
  const l4Out = ch('l4Out');
  to(l4Out, 1, voice.at(5) + 2.4, 0.6, ease.move);

  // line 5: the second crossing and the debt
  const hop = ch('hop');
  to(hop, 1, tHop - 0.1, 0.6, ease.pop);
  const area = ch('area');
  to(area, 1, voice.on(5, 'enclose') - 0.1, 1.2, ease.move);
  const debt = ch('debt');
  to(debt, 1, voice.on(5, 'epistemic debt') - 0.1, 0.6, ease.pop);
  const n5 = ['Unresolved', 'provisional', 'explanations'].map((w, k) => {
    const c = ch(`n5-${k}`);
    to(c, 1, voice.on(5, w) - 0.1, 0.5);
    return c;
  });
  const stock = ch('stock');
  to(stock, 1, voice.on(5, 'stock') - 0.1, 1.0);
  const l5Out = ch('l5Out');
  to(l5Out, 1, voice.at(6) + 0.8, 0.6, ease.move);

  // line 6: five reasons recognition is not enough
  const five = ch('five');
  to(five, 1, voice.on(6, 'five reasons') - 0.1, 0.5);
  const r6 = ['Local and global', 'Coordination', 'recoded', 'Distorted outputs', 'oversight'].map((w, k) => {
    const c = ch(`r6-${k}`);
    to(c, 1, voice.on(6, w) - 0.1, 0.5, ease.enter);
    return c;
  });
  const l6Out = ch('l6Out');
  to(l6Out, 1, voice.end(6) + 0.9, 0.6, ease.move);

  // line 7: memory
  const patch = ch('patch');
  to(patch, 1, voice.on(7, 'fixing one') - 0.1, 0.6, ease.pop);
  const noReset = ch('noReset');
  to(noReset, 1, voice.on(7, 'reset') - 0.2, 0.5);
  const tech = ch('tech');
  to(tech, 1, voice.on(7, 'technical debt') - 0.1, 0.6);
  const next = ch('next');
  to(next, 1, voice.on(7, 'Can correction') - 0.1, 0.6);

  return {
    tl, cam, clock, axes, sketch, pressure, green, warm, actors, route, marker, below, n1, recover, l1Out, crossLine, n2,
    l2Out, above, n3, settled, l3Out, zonesOut, falls, droop, ghost, reorg, l4Out, hop, area, debt, n5, stock, l5Out,
    five, r6, l6Out, patch, noReset, tech, next,
  };
}
const scene = buildScene();
type G_ = (c: ChannelRef<number>) => number;

const NOTE_X = 990;

function Note({ y, lines, color = SOFT, o, size = 26 }: { y: number; lines: string[]; color?: string; o: number; size?: number }) {
  if (o <= 0.001) return null;
  return (
    <g opacity={o} transform={`translate(${lerp(16, 0, smooth(o))},0)`}>
      {lines.map((l, i) => (
        <Label key={i} x={NOTE_X} y={y + i * (size + 6)} text={l} size={i === 0 ? size : size - 2} anchor="start" color={i === 0 ? color : SOFT} weight={i === 0 ? 700 : 500} />
      ))}
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g: G_ = (c) => s.get(c);
  const t = g(scene.clock);
  const axes = g(scene.axes);
  const green = g(scene.green);
  const warm = g(scene.warm);
  const below = g(scene.below) * (1 - g(scene.zonesOut));
  const above = g(scene.above) * (1 - g(scene.zonesOut));
  const droop = smooth(g(scene.droop));
  const area = g(scene.area);
  const stock = g(scene.stock);
  const route = g(scene.route);
  const marker = g(scene.marker);
  const [mp, mr] = routeAt(route);
  // the trail: everything the marker has travelled so far
  const trail: [number, number][] = [];
  if (marker > 0.001) {
    const steps = Math.ceil(route * 30);
    for (let i = 0; i <= steps; i++) {
      const [p, r] = routeAt(Math.min(route, i / 30));
      trail.push([X(p), Y(r)]);
    }
  }
  const crossX = X(P_CROSS);
  const crossY = Y(W(P_CROSS));
  const breathe = stock > 0 ? 1 + 0.025 * stock * Math.sin(t * 1.6) : 1;
  const debtCx = 400;
  const debtCy = 284;
  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <clipPath id={`${ID}-plot`}>
          <rect x={PX0} y={Y(1.05)} width={PX1 - PX0} height={PY0 - Y(1.05)} />
        </clipPath>
        <linearGradient id={`${ID}-debt`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c3aed" stopOpacity={0.55} />
          <stop offset="1" stopColor={RED} stopOpacity={0.45} />
        </linearGradient>
      </defs>
      <Backdrop id={ID} />
      {/* zones */}
      <g clipPath={`url(#${ID}-plot)`}>
        {below > 0.001 && <rect x={PX0} y={Y(1.05)} width={crossX - PX0} height={PY0 - Y(1.05)} fill={GREEN} opacity={0.08 * below} />}
        {above > 0.001 && <rect x={crossX} y={Y(1.05)} width={PX1 - crossX} height={PY0 - Y(1.05)} fill={RED} opacity={0.09 * above} />}
        {/* the debt the two paths enclose */}
        {area > 0.001 && (
          <g transform={`translate(${debtCx},${debtCy}) scale(${breathe}) translate(${-debtCx},${-debtCy})`}>
            <polygon points={LOOP} fill={`url(#${ID}-debt)`} opacity={area} />
            <polygon points={LOOP} fill="none" stroke="#c4b5fd" strokeWidth={2} opacity={area * 0.8} />
          </g>
        )}
      </g>
      {/* axes */}
      <g opacity={axes}>
        <line x1={PX0} x2={lerp(PX0, PX1 + 20, axes)} y1={PY0} y2={PY0} stroke="#8796ae" strokeWidth={3} strokeLinecap="round" />
        <line x1={PX0} x2={PX0} y1={PY0} y2={lerp(PY0, Y(1.08), axes)} stroke="#8796ae" strokeWidth={3} strokeLinecap="round" />
        <path d={ARROW_HEAD} transform={`translate(${PX1 + 26},${PY0})`} fill="#8796ae" />
        <path d={ARROW_HEAD} transform={`translate(${PX0},${Y(1.08) - 6}) rotate(-90)`} fill="#8796ae" />
        <Label x={PX0 - 16} y={Y(1.04) + 8} text="return" size={24} anchor="end" color={DIM} weight={500} />
      </g>
      <Label x={PX1 + 20} y={PY0 + 40} text="local pressure →" size={26} anchor="end" color={SOFT} opacity={g(scene.pressure)} />
      {/* the two returns */}
      <g clipPath={`url(#${ID}-plot)`}>
        {green > 0.001 && (
          <line x1={X(0)} y1={Y(G(0))} x2={X(lerp(0, 1, green))} y2={Y(G(lerp(0, 1, green)))} stroke={GREEN} strokeWidth={6} strokeLinecap="round" />
        )}
        {droop > 0.001 && (
          <line
            x1={X(0)}
            y1={Y(G(0))}
            x2={X(P_G2_ZERO * 1.02)}
            y2={Y(lerp(G(P_G2_ZERO * 1.02), G2(P_G2_ZERO * 1.02), droop))}
            stroke={GREEN}
            strokeWidth={5}
            strokeDasharray="12 8"
            strokeLinecap="round"
            opacity={0.95}
          />
        )}
        {warm > 0.001 && <line x1={X(0)} y1={Y(W(0))} x2={X(warm)} y2={Y(W(warm))} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />}
      </g>
      <g opacity={green} transform={`translate(${X(0.03)},${Y(G(0.03)) - 16}) rotate(${(Math.atan2(0.8 * PYK, PX1 - PX0) * 180) / Math.PI})`}>
        <Label x={0} y={0} text="gain from checking the source" size={26} anchor="start" color={GREEN} />
      </g>
      <g opacity={warm}>
        <Label x={PX1} y={Y(W(1)) - 28} text="gain from preserving the story" size={26} anchor="end" color={AMBER} />
      </g>
      <Label x={186} y={PY0 - 10} text="checking pays less now" size={24} anchor="start" color="#a8f0cf" opacity={g(scene.reorg) * (1 - g(scene.l4Out))} />
      {/* the crossing */}
      <Crossing g={g} crossX={crossX} crossY={crossY} />
      {/* zone captions */}
      <Label x={(PX0 + crossX) / 2} y={PY0 - 14} text="below the crossing" size={26} color="#a8f0cf" opacity={below * (1 - g(scene.recover))} />
      <Label x={(PX0 + crossX) / 2} y={PY0 - 14} text="flawed, but correctable" size={26} color="#a8f0cf" opacity={below * g(scene.recover)} />
      <Label x={(crossX + PX1) / 2 + 20} y={PY0 - 14} text="above: settled, not stuck" size={26} color="#ffc2c2" opacity={above * g(scene.settled)} />
      {/* pressure falls */}
      {g(scene.falls) > 0.001 && (
        <g opacity={g(scene.falls) * (1 - g(scene.l4Out))}>
          <path d={`M${PX1 - 40},${PY0 - 24} H${PX1 - 220}`} stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
          <path d={ARROW_HEAD} transform={`translate(${PX1 - 226},${PY0 - 24}) rotate(180) scale(1.2)`} fill={WHITE} />
          <Label x={PX1 - 240} y={PY0 - 15} text="pressure falls" size={26} anchor="end" color={WHITE} />
        </g>
      )}
      {/* epistemic debt */}
      <g opacity={g(scene.debt)}>
        <Label x={debtCx + 30} y={debtCy + 36} text="epistemic" size={32} color={WHITE} weight={800} />
        <Label x={debtCx + 30} y={debtCy + 68} text="debt" size={32} color={WHITE} weight={800} />
      </g>
      {/* the patch: one bad output fixed, nothing else moves */}
      {g(scene.patch) > 0.001 && (
        <g transform={`translate(${X(0.8)},${Y(W(0.8))}) rotate(-28) scale(${lerp(0.4, 1, smooth(g(scene.patch)))})`} opacity={clamp01(g(scene.patch) * 2)}>
          <rect x={-26} y={-12} width={52} height={24} rx={6} fill="#e8d9b8" stroke="#8b7a56" strokeWidth={2} />
          <line x1={-6} x2={-6} y1={-8} y2={8} stroke="#8b7a56" strokeWidth={2} />
          <line x1={6} x2={6} y1={-8} y2={8} stroke="#8b7a56" strokeWidth={2} />
        </g>
      )}
      {/* the marker, with its trail */}
      {marker > 0.001 && <circle cx={X(mp)} cy={Y(mr)} r={22 + 6 * Math.sin(t * 2.4)} fill="none" stroke={WHITE} strokeWidth={1.5} opacity={0.35 * marker} />}
      <Marker x={X(mp)} y={Y(mr)} trail={trail} opacity={marker} r={12} />
      {g(scene.hop) > 0.001 && g(scene.hop) < 0.999 && (
        <circle cx={X(P_BACK)} cy={Y(W(P_BACK))} r={14 + 40 * g(scene.hop)} fill="none" stroke={GREEN} strokeWidth={3} opacity={1 - g(scene.hop)} />
      )}
      <Notes g={g} t={t} />
      <CornerTag text="a sketch of the idea, not data" opacity={g(scene.sketch)} y={556} />
    </Camera>
  );
}

function Crossing({ g, crossX, crossY }: { g: G_; crossX: number; crossY: number }) {
  const c = g(scene.crossLine);
  if (c <= 0.001) return null;
  const ghost = g(scene.ghost);
  return (
    <g>
      <line x1={crossX} x2={crossX} y1={PY0} y2={lerp(PY0, Y(1.0), c)} stroke={WHITE} strokeWidth={2} strokeDasharray="5 7" opacity={0.7} />
      <circle cx={crossX} cy={crossY} r={9} fill="none" stroke={WHITE} strokeWidth={2.5} opacity={c} />
      <Label x={crossX} y={Y(1.0) - 10} text={ghost > 0.5 ? 'the original crossing' : 'the lines cross'} size={26} color={WHITE} opacity={c * (1 - g(scene.five))} />
    </g>
  );
}

function Notes({ g, t }: { g: G_; t: number }) {
  const n1 = scene.n1.map((c) => g(c));
  const o1 = 1 - g(scene.l1Out);
  const n2 = scene.n2.map((c) => g(c));
  const o2 = 1 - g(scene.l2Out);
  const n3 = scene.n3.map((c) => g(c));
  const o3 = 1 - g(scene.l3Out);
  const o4 = 1 - g(scene.l4Out);
  const n5 = scene.n5.map((c) => g(c));
  const o5 = 1 - g(scene.l5Out);
  const r6 = scene.r6.map((c) => g(c));
  const o6 = 1 - g(scene.l6Out);
  const actors = g(scene.actors);
  return (
    <g>
      {/* everyone reads the chart */}
      {actors > 0.001 && (
        <g opacity={actors}>
          {[0, 1, 2, 3].map((k) => (
            <Person key={k} x={1020 + k * 58} y={470 + Math.sin(t * 1.4 + k * 1.3) * 3} s={0.62} color="#9fb0c9" opacity={stag(actors, k, 4, 1)} />
          ))}
          <Label x={NOTE_X} y={350} text="every actor" size={26} anchor="start" color={SOFT} />
          <Label x={NOTE_X} y={382} text="reads this chart" size={24} anchor="start" color={DIM} weight={500} />
        </g>
      )}
      {/* line 1 */}
      <Note y={150} lines={['metrics imperfect']} color={DIM} o={n1[0] * o1} />
      <Note y={204} lines={['errors recur']} color={DIM} o={n1[1] * o1} />
      {n1[2] * o1 > 0.001 && (
        <g opacity={n1[2] * o1}>
          <Note y={290} lines={['disagreement', 'is actionable']} color="#a8f0cf" o={1} />
          <g transform={`translate(${NOTE_X + 200},${282 + Math.sin(t * 3) * 3})`}>
            <path d="M-8,18 V-14 Q-8,-22 0,-22 Q8,-22 8,-14 V0 H14 Q22,0 22,8 V18 Z" fill="#a8f0cf" />
          </g>
        </g>
      )}
      {/* line 2 */}
      <Note y={150} lines={['correction:', 'locally irrational']} color="#ffc2c2" o={n2[0] * o2} />
      <Note y={250} lines={['challenge costs', 'more than it pays']} color={AMBER_LIT} o={n2[1] * o2} />
      <Note y={350} lines={['no alarm goes off']} color={SOFT} o={n2[2] * o2} />
      {/* line 3 */}
      <Note y={150} lines={['dissent: allowed,', 'but neutralized']} color="#ffc2c2" o={n3[0] * o3} />
      <Note y={250} lines={['provisional', 'artifacts harden']} color={AMBER_LIT} o={n3[1] * o3} />
      <Note y={350} lines={['baselines inherited,', 'already shifted']} color="#ffc2c2" o={n3[2] * o3} />
      {/* line 4 */}
      <Note y={150} lines={['pressure falls…']} color={WHITE} o={g(scene.falls) * o4} />
      <Note y={204} lines={['the marker stays', 'on the story line']} color={AMBER_LIT} o={g(scene.droop) * o4} />
      <Note y={300} lines={['the system has', 'reorganized around', 'its artifacts']} color={SOFT} o={g(scene.reorg) * o4} size={24} />
      {/* line 5 */}
      <Note y={150} lines={['unresolved', 'contradictions']} color="#c4b5fd" o={n5[0] * o5} />
      <Note y={250} lines={['provisional claims', 'treated as settled']} color="#c4b5fd" o={n5[1] * o5} />
      <Note y={350} lines={['explanations that', 'keep the record']} color="#c4b5fd" o={n5[2] * o5} />
      {/* line 6: five reasons */}
      {g(scene.five) * o6 > 0.001 && (
        <g opacity={g(scene.five) * o6}>
          {[
            ['incentives diverge'],
            ['no one moves first'],
            ['correction seen', 'as dysfunction'],
            ['outputs set baselines'],
            ['oversight inherits it'],
          ].map(([txt, more], k) => {
            const u = r6[k];
            if (u <= 0.001) return null;
            const y = 130 + k * 64 + (k > 2 ? 30 : 0);
            return (
              <g key={k} opacity={u} transform={`translate(${lerp(16, 0, smooth(u))},0)`}>
                <circle cx={NOTE_X + 14} cy={y - 8} r={15} fill="#2a1418" stroke={RED} strokeWidth={2} />
                <text x={NOTE_X + 14} y={y} textAnchor="middle" fontSize={20} fontWeight={700} fontFamily={ui} fill="#ffc2c2">
                  {k + 1}
                </text>
                <Label x={NOTE_X + 40} y={y} text={txt} size={24} anchor="start" color={SOFT} />
                {more && <Label x={NOTE_X + 40} y={y + 30} text={more} size={24} anchor="start" color={SOFT} />}
              </g>
            );
          })}
        </g>
      )}
      {/* line 7 */}
      <Note y={170} lines={['one fix does not', 'reset the loop']} color="#e8d9b8" o={g(scene.noReset)} />
      <Note y={280} lines={['technical debt:', 'hard to see', 'in a system']} color="#c4b5fd" o={g(scene.tech)} size={26} />
      {g(scene.next) > 0.001 && (
        <g opacity={g(scene.next)}>
          <Label x={NOTE_X} y={440} text="next: can correction" size={26} anchor="start" color={mix(GREEN, WHITE, 0.3)} weight={700} />
          <Label x={NOTE_X} y={472} text="still travel?" size={26} anchor="start" color={mix(GREEN, WHITE, 0.3)} weight={700} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
