// Celld, chapter 5: three coordination bugs shrink to a window too narrow to wait for; one pure function, on_event,
// takes their place, with one loop of mailbox, timers and effects around it; it is dropped into a seeded simulator
// and beside workerd, gathers the book's four ideas, and ends between the nodes and the bucket.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  Arrow,
  Bucket,
  C,
  CastDefs,
  CellBox,
  Drum,
  ExampleTag,
  FONT,
  Gate,
  Label,
  NodeSlab,
  OwnerCard,
  clamp01,
  lerp,
  mix,
  seg,
  smooth,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'celld-5';
const on = (l: number, p: string) => voice.on(l, p);

// --- layout ----------------------------------------------------------------------------------------------------
const CORE = { x: 640, y: 320, w: 420, h: 200 };
const RING = { x: 640, y: 320, rx: 400, ry: 196 };
const ringPt = (a: number) => ({ x: RING.x + RING.rx * Math.cos(a), y: RING.y + RING.ry * Math.sin(a) });
const TOP = -Math.PI / 2;
const RING_PATH = `M${RING.x},${RING.y - RING.ry} A${RING.rx},${RING.ry} 0 1 1 ${RING.x},${RING.y + RING.ry} A${RING.rx},${RING.ry} 0 1 1 ${RING.x},${RING.y - RING.ry}`;
const STATION = { mail: Math.PI, timer: (Math.PI * 3) / 4, effect: 0 };
const STATE_CARD = { x: 250, y: 320 };
const NEW_STATE = { x: 1060, y: 320 };

// line 6: the simulator
const RIG_CORE = { x: 760, y: 320 };
const DIAL = { x: 250, y: 250, r: 70 };
const RUNS = [
  [0, 1, 2, 3, 4],
  [2, 0, 4, 1, 3],
  [4, 3, 0, 2, 1],
  [1, 4, 3, 0, 2], // the failing order
];
const TOKEN_COL = ['#f0a030', '#a78bfa', '#2dd4bf', '#f472b6', '#e2e8f0'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, v = 0) => tl.channel<number>(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const clock = n('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0
  const bug1 = n('bug1');
  const bug2 = n('bug2');
  const bug3 = n('bug3');
  const crack = n('crack');
  const ghosts = n('ghosts');
  up(ghosts, 0, 0.8);
  up(bug1, on(0, 'crash') - 0.3, 0.5);
  tl.tween(crack, 1, { at: on(0, 'handoff') - 0.1, dur: 0.5, ease: ease.draw });
  up(bug2, on(0, 'lease') - 0.2, 0.5);
  up(bug3, on(0, 'alarm') - 0.2, 0.5);
  const crack2 = n('crack2');
  const crack3 = n('crack3');
  tl.tween(crack2, 1, { at: on(0, 'racing'), dur: 0.5, ease: ease.draw });
  tl.tween(crack3, 1, { at: on(0, 'half'), dur: 0.5, ease: ease.draw });

  // line 1
  const collapse = n('collapse');
  const bar = n('bar');
  const windowLbl = n('windowLbl');
  const flicker = n('flicker');
  const rare = n('rare');
  const tester = n('tester');
  const lookAway = n('lookAway');
  tl.tween(collapse, 1, { at: voice.at(1) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(bar, 1, { at: voice.at(1) - 0.1, dur: 1.0, ease: ease.draw });
  up(windowLbl, on(1, 'nanoseconds') - 0.1, 0.5);
  tl.tween(flicker, 1, { at: on(1, 'open'), dur: voice.end(1) - on(1, 'open') + 0.6, ease: ease.linear });
  up(rare, on(1, 'rarely') - 0.1, 0.5);
  up(tester, on(1, 'test') - 0.2, 0.5);
  tl.tween(lookAway, 1, { at: on(1, 'wait'), dur: 0.6, ease: ease.move });

  // line 2
  const l1out = n('l1out');
  const core = n('core');
  const stateIn = n('stateIn');
  const eventIn = n('eventIn');
  const coreLit = n('coreLit');
  const newState = n('newState');
  const glass = n('glass');
  const reach = n('reach');
  const noWrites = n('noWrites');
  up(l1out, voice.end(1) + 0.2, 0.6);
  up(core, on(2, 'routes') - 0.2, 0.9, ease.move);
  tl.tween(stateIn, 1, { at: on(2, 'every'), dur: 0.8, ease: ease.move });
  tl.tween(eventIn, 1, { at: on(2, 'decision'), dur: 0.8, ease: ease.move });
  up(coreLit, on(2, 'pure') - 0.1, 0.5);
  tl.tween(newState, 1, { at: on(2, 'advances'), dur: 1.0, ease: ease.move });
  up(glass, on(2, 'through') , 0.6);
  tl.tween(reach, 1, { at: on(2, 'adapter') - 0.2, dur: 1.6, ease: ease.linear });
  up(noWrites, on(2, 'mutate') - 0.1, 0.5);
  const end2 = voice.end(2) + 0.2;
  const l2out = n('l2out');
  up(l2out, end2, 0.6);

  // line 3
  const ring = n('ring');
  const mail = n('mail');
  const timers = n('timers');
  const effects = n('effects');
  const flow = n('flow');
  const loopDot = n('loopDot');
  const oneLoop = n('oneLoop');
  tl.tween(ring, 1, { at: on(3, 'actor') - 0.2, dur: 1.2, ease: ease.draw });
  tl.tween(flow, 1, { at: on(3, 'serializes'), dur: voice.duration - on(3, 'serializes'), ease: ease.linear });
  up(mail, on(3, 'mailbox') - 0.1, 0.5, ease.pop);
  up(timers, on(3, 'timers') - 0.1, 0.5, ease.pop);
  up(effects, on(3, 'effects') - 0.2, 0.5, ease.pop);
  tl.tween(loopDot, 1, { at: on(3, 'single') - 0.2, dur: 1.2, ease: ease.linear });
  up(oneLoop, on(3, 'loop') - 0.1, 0.5);

  // line 4
  const chips = n('chips');
  const carry = n('carry');
  const adaptLbl = n('adaptLbl');
  const done = n('done');
  const closes = n('closes');
  tl.tween(chips, 1, { at: on(4, 'returns') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(carry, 1, { at: on(4, 'adapters') - 0.1, dur: 1.8, ease: ease.move });
  up(adaptLbl, on(4, 'adapters') - 0.1, 0.5);
  tl.tween(done, 1, { at: on(4, 'completions') - 0.3, dur: 1.6, ease: ease.move });
  tl.tween(closes, 1, { at: on(4, 'loop') - 0.1, dur: 0.8, ease: ease.draw });
  const end4 = voice.end(4) + 0.2;
  const l4out = n('l4out');
  up(l4out, end4, 0.5);

  // line 5
  const hung = n('hung');
  const tick = n('tick');
  const fence = n('fence');
  up(hung, on(5, 'hung') - 0.1, 0.6);
  tl.tween(tick, 1, { at: on(5, 'lease') - 0.4, dur: on(5, 'core') - on(5, 'lease') + 0.4, ease: ease.move });
  tl.tween(fence, 1, { at: on(5, 'fence') - 0.2, dur: 0.8, ease: ease.move });
  const end5 = voice.end(5) + 0.2;
  const l5out = n('l5out');
  up(l5out, end5, 0.6);

  // line 6
  const toRig = n('toRig');
  const rig = n('rig');
  const dial = n('dial');
  const runs = n('runs');
  const replay = n('replay');
  const same = n('same');
  tl.tween(toRig, 1, { at: on(6, 'core') - 0.2, dur: 1.2, ease: ease.move });
  up(rig, on(6, 'simulator') - 0.3, 0.6);
  up(dial, on(6, 'drive') - 0.4, 0.5);
  tl.tween(runs, 1, { at: on(6, 'adversarial') - 0.3, dur: on(6, 'replay') - on(6, 'adversarial') + 0.2, ease: ease.linear });
  tl.tween(replay, 1, { at: on(6, 'replay'), dur: voice.end(6) - on(6, 'replay') + 0.1, ease: ease.linear });
  up(same, on(6, 'deterministically') - 0.1, 0.5);
  const end6 = voice.end(6) + 0.2;
  const l6out = n('l6out');
  up(l6out, end6, 0.6);

  // line 7
  const panels = n('panels');
  const corpus = n('corpus');
  const outA = n('outA');
  const outB = n('outB');
  const match = n('match');
  up(panels, on(7, 'programs') - 0.2, 0.8, ease.move);
  tl.tween(corpus, 1, { at: on(7, 'corpus') - 0.2, dur: 0.9, ease: ease.move });
  up(outA, on(7, 'workerd') + 0.2, 0.5);
  up(outB, on(7, 'celld') + 0.1, 0.5);
  tl.tween(match, 1, { at: on(7, 'outputs') - 0.1, dur: 1.0, ease: ease.move });
  const end7 = voice.end(7) + 0.2;
  const l7out = n('l7out');
  up(l7out, end7, 0.6);

  // line 8
  const hub = n('hub');
  const a1 = n('a1');
  const a2 = n('a2');
  const a3 = n('a3');
  const a4 = n('a4');
  const pulse = n('pulse');
  up(hub, end7 + 0.1, 0.8, ease.move);
  up(a1, on(8, 'thread') - 0.2, 0.6);
  up(a2, on(8, 'atomic') - 0.2, 0.6);
  up(a3, on(8, 'durable') - 0.2, 0.6);
  up(a4, on(8, 'calendar') - 0.2, 0.6);
  tl.tween(pulse, 1, { at: on(8, 'function') - 0.2, dur: 1.2, ease: ease.linear });
  const end8 = voice.end(8) + 0.2;
  const l8out = n('l8out');
  up(l8out, end8, 0.6);

  // line 9
  const fin = n('fin');
  const slabsLit = n('slabsLit');
  const bucketGlow = n('bucketGlow');
  const boxGlow = n('boxGlow');
  const word = n('word');
  up(fin, end8 + 0.1, 0.9, ease.move);
  up(slabsLit, on(9, 'self') - 0.1, 0.6);
  up(bucketGlow, on(9, 'coordinated') - 0.1, 0.6);
  up(boxGlow, on(9, 'decided') - 0.1, 0.6);
  up(word, on(9, 'celld') - 0.3, 0.7);

  return {
    tl, clock, ghosts, bug1, bug2, bug3, crack, crack2, crack3, collapse, bar, windowLbl, flicker, rare, tester, lookAway, l1out, core,
    stateIn, eventIn, coreLit, newState, glass, reach, noWrites, l2out, ring, mail, timers, effects, flow, loopDot, oneLoop,
    chips, carry, adaptLbl, done, closes, l4out, hung, tick, fence, l5out, toRig, rig, dial, runs, replay, same, l6out,
    panels, corpus, outA, outB, match, l7out, hub, a1, a2, a3, a4, pulse, l8out, fin, slabsLit, bucketGlow, boxGlow, word,
  };
}
const scene = buildScene();

// --- parts -----------------------------------------------------------------------------------------------------
function CoreBox({ x, y, w, h, o, lit, glow, text = 'on_event', sub }: { x: number; y: number; w: number; h: number; o: number; lit: number; glow: number; text?: string; sub?: string }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp01(o)}>
      {glow > 0.01 && <ellipse cx={x} cy={y} rx={w * 0.85} ry={h * 1.0} fill={`url(#${ID}-white)`} opacity={glow * 0.6} />}
      <rect x={x - w / 2} y={y - h / 2 + 10} width={w} height={h} rx={26} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={26} fill="url(#celld-5-core)" />
      <rect x={x - w / 2 + 2} y={y - h / 2 + 2} width={w - 4} height={h - 4} rx={24} fill="none" stroke={mix('#64748b', '#e0f2fe', lit)} strokeWidth={3} />
      <rect x={x - w / 2 + 18} y={y - h / 2 + 12} width={w - 36} height={h * 0.18} rx={12} fill="#fff" opacity={0.06} />
      <text x={x} y={y + (sub ? -4 : 14)} fontSize={Math.min(46, w * 0.12)} textAnchor="middle" fill="#f8fafc" fontFamily={FONT.mono} fontWeight={700}>
        {text}
      </text>
      {sub && (
        <text x={x} y={y + 38} fontSize={Math.max(20, Math.min(28, w * 0.066))} textAnchor="middle" fill="#bae6fd" fontFamily={FONT.mono} fontWeight={600}>
          {sub}
        </text>
      )}
    </g>
  );
}

function Chip({ x, y, text, o, color = '#e2e8f0', ink = C.ink, w }: { x: number; y: number; text: string; o: number; color?: string; ink?: string; w?: number }) {
  if (o <= 0.01) return null;
  const ww = w ?? text.length * 14 + 30;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x - ww / 2} y={y - 20} width={ww} height={40} rx={20} fill={color} />
      <text x={x} y={y + 8} fontSize={24} textAnchor="middle" fill={ink} fontFamily={FONT.ui} fontWeight={800}>
        {text}
      </text>
    </g>
  );
}

function Adapter({ x, y, o, arm = 0, dir = 1 }: { x: number; y: number; o: number; arm?: number; dir?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp01(o)}>
      <line x1={x + dir * 18} y1={y} x2={x + dir * (18 + arm)} y2={y - 4} stroke="#94a3b8" strokeWidth={6} strokeLinecap="round" />
      <rect x={x - 20} y={y - 22} width={40} height={44} rx={10} fill="#64748b" />
      <circle cx={x - 7} cy={y - 6} r={4} fill="#e2e8f0" />
      <circle cx={x + 7} cy={y - 6} r={4} fill="#e2e8f0" />
    </g>
  );
}

function Envelope({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-20} y={-14} width={40} height={28} rx={4} fill="#f8fafc" />
      <path d="M-20,-14 L0,4 L20,-14" fill="none" stroke="#64748b" strokeWidth={3} />
    </g>
  );
}
function MiniClock({ x, y, r = 16, o = 1, t = 0 }: { x: number; y: number; r?: number; o?: number; t?: number }) {
  if (o <= 0.01) return null;
  const a = t * 2;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill="#f8fafc" stroke={C.req} strokeWidth={3} />
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.75} y2={y + Math.sin(a) * r * 0.75} stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x} y2={y - r * 0.5} stroke={C.ink} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}
function Bolt({ x, y, o = 1, color = '#2dd4bf' }: { x: number; y: number; o?: number; color?: string }) {
  if (o <= 0.01) return null;
  return <path opacity={o} transform={`translate(${x},${y})`} d="M-14,-4 L10,-4 L4,-14 L20,0 L4,14 L10,4 L-14,4 Z" fill={color} />;
}

const crackPath = (x: number, y: number, s: number, p: number) => {
  const pts = [
    [0, -1],
    [0.18, -0.45],
    [-0.12, -0.05],
    [0.2, 0.35],
    [-0.05, 1],
  ].map(([a, b]) => [x + a * s, y + b * s]);
  const lim = p * (pts.length - 1);
  return pts
    .map(([px, py], j) => {
      if (j <= lim) return `${px},${py}`;
      const q = pts[j - 1];
      const f = lim - (j - 1);
      return f > 0 ? `${lerp(q[0], px, f)},${lerp(q[1], py, f)}` : '';
    })
    .filter(Boolean)
    .join(' ');
};

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const k = scene;
  const t = g(k.clock);

  // --- line 0 and 1 -----------------------------------------------------------------------------------------------
  const collapse = smooth(g(k.collapse));
  const l1out = g(k.l1out);
  const bugO = 1 - seg(collapse, 0, 0.55);
  const W = { x: 860, y: 330 }; // the window on the bar
  const toW = (p: { x: number; y: number }) => ({ x: lerp(p.x, W.x, collapse), y: lerp(p.y, W.y, collapse) });
  const B1 = toW({ x: 250, y: 260 });
  const B2 = toW({ x: 640, y: 260 });
  const B3 = toW({ x: 1030, y: 260 });
  const sc = 1 - collapse * 0.9;
  const flicker = g(k.flicker);
  // mostly off: open for two short moments
  const winOpen = flicker > 0 && flicker < 1 ? (Math.abs(flicker - 0.32) < 0.03 || Math.abs(flicker - 0.78) < 0.025 ? 1 : 0) : 0;
  const lookAway = g(k.lookAway);

  // --- core position through the chapter ---------------------------------------------------------------------
  const coreU = g(k.core);
  const toRig = smooth(g(k.toRig));
  const l6out = g(k.l6out);
  const hub = smooth(g(k.hub));
  const fin = smooth(g(k.fin));
  let cx = lerp(CORE.x, RIG_CORE.x, toRig);
  let cy = CORE.y;
  let cw = lerp(CORE.w, 360, toRig);
  let chh = lerp(CORE.h, 180, toRig);
  // in line 7 the core becomes the celld panel; in line 8 it comes back to the middle
  const panels = smooth(g(k.panels));
  const l7out = g(k.l7out);
  const coreO = coreU * (1 - panels) + hub * (1 - 0);
  cx = lerp(cx, 640, hub);
  cy = lerp(cy, 300, hub);
  cw = lerp(cw, 380, hub);
  chh = lerp(chh, 180, hub);
  cy = lerp(cy, 300, fin);
  cw = lerp(cw, 360, fin);
  chh = lerp(chh, 140, fin);
  const coreLit = Math.max(g(k.coreLit), hub);

  // --- line 2 --------------------------------------------------------------------------------------------------
  const l2out = g(k.l2out);
  const stateIn = smooth(g(k.stateIn));
  const eventIn = smooth(g(k.eventIn));
  const newState = smooth(g(k.newState));
  const glass = g(k.glass);
  const reach = g(k.reach);

  // --- ring -------------------------------------------------------------------------------------------------------
  const ringU = g(k.ring);
  const ringO = ringU * (1 - smooth(g(k.toRig)));
  const flow = g(k.flow);
  const l4out = g(k.l4out);
  const l5out = g(k.l5out);
  const hung = g(k.hung);

  // tokens riding the ring from each station to the top, into the core one at a time
  const tokenEls: JSX.Element[] = [];
  if (ringO > 0.01 && g(k.flow) > 0) {
    const speed = 0.11; // rings per second along the path
    const kinds: { from: number; kind: 'mail' | 'timer' | 'effect'; o: number; ph: number }[] = [
      { from: STATION.mail, kind: 'mail', o: g(k.mail), ph: 0 },
      { from: STATION.timer, kind: 'timer', o: g(k.timers), ph: 0.33 },
      { from: STATION.effect, kind: 'effect', o: g(k.effects) * (1 - hung), ph: 0.66 },
    ];
    const elapsed = flow * (voice.duration - on(3, 'serializes'));
    kinds.forEach((kd, j) => {
      if (kd.o <= 0.01) return;
      // each kind sends one token every 3 s, staggered so they enter one at a time
      const period = 3;
      const local = elapsed - kd.ph * period;
      if (local < 0) return;
      const u = (local % period) / period;
      // travel from the station angle clockwise (decreasing angle... use increasing toward TOP+2pi)
      let a0 = kd.from;
      let a1 = TOP + Math.PI * 2;
      if (a0 > a1) a1 += Math.PI * 2;
      if (kd.kind === 'effect') {
        a0 = 0;
        a1 = TOP + Math.PI * 2; // right side, up and over is the long way; go counter: from 0 to -pi/2
        a1 = TOP;
      }
      const travel = 0.75;
      const p = u < travel ? ringPt(lerp(a0, a1, u / travel)) : null;
      const drop = u >= travel ? seg(u, travel, 1) : 0;
      const pos = p ?? { x: RING.x, y: lerp(RING.y - RING.ry, cy - chh / 2 + 10, drop) };
      const o = kd.o * ringO * (u >= travel ? 1 - seg(drop, 0.8, 1) : 1);
      void speed;
      if (kd.kind === 'mail') tokenEls.push(<Envelope key={j} x={pos.x} y={pos.y} s={0.8} o={o} />);
      else if (kd.kind === 'timer') tokenEls.push(<MiniClock key={j} x={pos.x} y={pos.y} r={14} o={o} t={t} />);
      else tokenEls.push(<Bolt key={j} x={pos.x} y={pos.y} o={o} />);
    });
  }

  // --- line 4: effects out and completions back ------------------------------------------------------------------
  const chips = smooth(g(k.chips));
  const carry = smooth(g(k.carry));
  const done = g(k.done);
  const closes = g(k.closes);
  const chipA0 = { x: cx + cw / 2 - 40, y: cy - 30 };
  const chipB0 = { x: cx + cw / 2 - 40, y: cy + 30 };
  const chipA1 = { x: 1010, y: 190 };
  const chipB1 = { x: 1010, y: 450 };
  const WORLD_BUCKET = { x: 1140, y: 70 };
  const WORLD_CLOCK = { x: 1180, y: 540 };
  const chipA = { x: lerp(lerp(chipA0.x, chipA1.x, chips), WORLD_BUCKET.x, carry), y: lerp(lerp(chipA0.y, chipA1.y, chips), WORLD_BUCKET.y + 40, carry) };
  const chipB = { x: lerp(lerp(chipB0.x, chipB1.x, chips), WORLD_CLOCK.x - 40, carry), y: lerp(lerp(chipB0.y, chipB1.y, chips), WORLD_CLOCK.y - 40, carry) };

  // --- line 5 -----------------------------------------------------------------------------------------------------
  const tick = g(k.tick);
  const fence = smooth(g(k.fence));

  // --- line 6 -----------------------------------------------------------------------------------------------------
  const rig = g(k.rig) * (1 - l6out);
  const runs = g(k.runs);
  const replay = g(k.replay);
  const runIdx = replay > 0 ? 3 : Math.min(3, Math.floor(runs * 4));
  const runU = replay > 0 ? replay : (runs * 4) % 1;
  const failed = runIdx === 3 && runU > 0.75;
  const dialAngle = replay > 0 ? lerp(300, 0, smooth(seg(replay, 0, 0.15))) + seg(replay, 0.15, 1) * 300 : runs * 300;

  // --- line 7 -----------------------------------------------------------------------------------------------------
  const PA = { x: 200, y: 130, w: 330, h: 300 };
  const PB = { x: 750, y: 130, w: 330, h: 300 };
  const corpus = smooth(g(k.corpus));
  const match = smooth(g(k.match));
  const panelO = panels * (1 - l7out);

  // --- line 8 -----------------------------------------------------------------------------------------------------
  const l8out = g(k.l8out);
  const A = [
    { x: 230, y: 150, lbl: 'one thread', ch: k.a1 },
    { x: 1050, y: 150, lbl: 'one atomic write', ch: k.a2 },
    { x: 1050, y: 450, lbl: 'durable first', ch: k.a3 },
    { x: 230, y: 450, lbl: 'calendar', ch: k.a4 },
  ];
  const pulse = g(k.pulse);
  const pulseGlow = pulse > 0 && pulse < 1 ? Math.sin(Math.PI * pulse) : 0;

  // --- line 9 -----------------------------------------------------------------------------------------------------
  const slabsLit = g(k.slabsLit);

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id="celld-5-core" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e3a5f" />
          <stop offset="1" stopColor="#0f1d33" />
        </linearGradient>
      </defs>

      {/* line 0: three trouble spots, each cracked --------------------------------------------------------- */}
      {bugO > 0.01 && (
        <g opacity={bugO}>
          {(() => {
            const gh = g(k.ghosts);
            const o1 = gh * (0.3 + 0.7 * g(k.bug1));
            const o2 = gh * (0.3 + 0.7 * g(k.bug2));
            const o3 = gh * (0.3 + 0.7 * g(k.bug3));
            const tr = (p: { x: number; y: number }) => `translate(${p.x},${p.y}) scale(${sc}) translate(${-p.x},${-p.y})`;
            return (
              <g>
                <g opacity={o1} transform={tr(B1)}>
                  <OwnerCard id={ID} cx={B1.x} cy={B1.y} w={260} h={160} tilt={g(k.bug1) * 6 * Math.sin(t * 2.2)} title="room-7" line1={g(k.crack) > 0.3 ? 'owner: ?' : 'owner: node-a'} size={34} />
                  <polyline points={crackPath(B1.x, B1.y, 86, g(k.crack))} fill="none" stroke={C.stop} strokeWidth={7} strokeLinejoin="round" />
                </g>
                <g opacity={o2} transform={tr(B2)}>
                  <rect x={B2.x - 80} y={B2.y - 40} width={160} height={80} rx={12} fill="#e2e8f0" />
                  <text x={B2.x} y={B2.y + 12} fontSize={34} textAnchor="middle" fill={C.ink} fontFamily={FONT.ui} fontWeight={800}>
                    lease
                  </text>
                  <Arrow x1={B2.x - 180} y1={B2.y - 110} x2={B2.x - 86} y2={B2.y - 26} p={g(k.bug2) * clamp01(0.65 + 0.35 * Math.sin(t * 3))} color={C.ok} width={8} head={22} />
                  <Arrow x1={B2.x + 180} y1={B2.y - 110} x2={B2.x + 86} y2={B2.y - 26} p={g(k.bug2) * clamp01(0.65 + 0.35 * Math.sin(t * 3 + 1.3))} color={C.stopHi} width={8} head={22} />
                  <polyline points={crackPath(B2.x, B2.y, 74, g(k.crack2))} fill="none" stroke={C.stop} strokeWidth={7} strokeLinejoin="round" />
                </g>
                <g opacity={o3} transform={tr(B3)}>
                  <Drum id={ID} cx={B3.x - 20} cy={B3.y - 70} rx={86} h={140} fill="#334155" top="#475569" />
                  <clipPath id="celld-5-half">
                    <rect x={B3.x - 120} y={B3.y + 2} width={200} height={110} />
                  </clipPath>
                  <g clipPath="url(#celld-5-half)">
                    <Drum id={ID} cx={B3.x - 20} cy={B3.y - 70} rx={86} h={140} />
                  </g>
                  <g transform={`translate(${B3.x + 86},${B3.y - 96}) rotate(${g(k.bug3) * Math.sin(t * 14) * 14})`}>
                    <path d="M-24,14 Q-24,-24 0,-26 Q24,-24 24,14 L31,24 L-31,24 Z" fill={C.req} />
                    <circle cx={0} cy={31} r={6} fill={C.req} />
                  </g>
                  <polyline points={crackPath(B3.x - 20, B3.y, 74, g(k.crack3))} fill="none" stroke={C.stop} strokeWidth={7} strokeLinejoin="round" />
                </g>
              </g>
            );
          })()}
          <Label x={250} y={410} text="crash mid-handoff" size={32} weight={700} o={g(k.bug1)} />
          <Label x={640} y={410} text="renew vs takeover" size={32} weight={700} o={g(k.bug2)} />
          <Label x={1030} y={410} text="alarm vs" size={32} weight={700} o={g(k.bug3)} />
          <Label x={1030} y={448} text="half-restored cell" size={32} weight={700} o={g(k.bug3)} />
        </g>
      )}

      {/* line 1: the window on a long band of time */}
      {g(k.bar) > 0.01 && l1out < 0.99 && (
        <g opacity={1 - l1out}>
          <clipPath id="celld-5-band">
            <rect x={100} y={W.y - 36} width={lerp(0, 1080, g(k.bar))} height={72} rx={14} />
          </clipPath>
          <g clipPath="url(#celld-5-band)">
            <rect x={100} y={W.y - 36} width={1080} height={72} rx={14} fill="#1e293b" stroke="#475569" strokeWidth={3} />
            {Array.from({ length: 46 }, (_, i) => {
              const x = 100 + ((i * 24 - t * 40) % 1104 + 1104) % 1104;
              return <line key={i} x1={x} y1={W.y - 22} x2={x} y2={W.y + 22} stroke="#334155" strokeWidth={3} />;
            })}
          </g>
          <rect x={W.x - 2} y={W.y - 50} width={4} height={100} fill={C.req} opacity={0.35 + 0.65 * winOpen} />
          {winOpen > 0 && <circle cx={W.x} cy={W.y} r={46} fill={`url(#${ID}-amber)`} />}
          <Label x={W.x} y={W.y - 70} text="the window" size={32} weight={700} color={C.reqHi} o={g(k.windowLbl)} />
          <Label x={W.x} y={W.y + 96} text="too narrow, too rare" size={34} weight={700} o={g(k.rare)} />
          {g(k.tester) > 0.01 && (
            <g opacity={g(k.tester)}>
              <circle cx={240} cy={W.y - 120} r={46} fill="#64748b" />
              {lookAway < 0.5 ? (
                <g>
                  <circle cx={226} cy={W.y - 128} r={7} fill="#f8fafc" />
                  <circle cx={256} cy={W.y - 128} r={7} fill="#f8fafc" />
                </g>
              ) : (
                <g>
                  <line x1={218} y1={W.y - 126} x2={234} y2={W.y - 126} stroke="#f8fafc" strokeWidth={4} strokeLinecap="round" />
                  <line x1={248} y1={W.y - 126} x2={264} y2={W.y - 126} stroke="#f8fafc" strokeWidth={4} strokeLinecap="round" />
                </g>
              )}
              <g transform={`translate(${330},${W.y - 120}) rotate(${(t * 90) % 180})`}>
                <path d="M-16,-24 L16,-24 L0,0 L16,24 L-16,24 L0,0 Z" fill="none" stroke={C.reqHi} strokeWidth={4} />
              </g>
              <Label x={240} y={W.y - 186} text="a test" size={28} color={C.muted} />
            </g>
          )}
        </g>
      )}

      {/* the ring: one loop ----------------------------------------------------------------------------------- */}
      {ringO > 0.01 && (
        <g opacity={ringO}>
          <path d={RING_PATH} fill="none" stroke="#475569" strokeWidth={10} pathLength={1} strokeDasharray={`${ringU} 1`} />
          <ellipse cx={RING.x} cy={RING.y} rx={RING.rx} ry={RING.ry} fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="2 18" strokeDashoffset={-t * 30} opacity={ringU} />
          {/* the entry from the top of the ring into the core */}
          <line x1={RING.x} y1={RING.y - RING.ry} x2={RING.x} y2={cy - chh / 2} stroke="#475569" strokeWidth={6} opacity={ringU} />
          {/* stations */}
          {(() => {
            const pm = ringPt(STATION.mail);
            const pt = ringPt(STATION.timer);
            const pe = ringPt(STATION.effect);
            return (
              <g>
                <g opacity={g(k.mail)}>
                  <circle cx={pm.x} cy={pm.y} r={34} fill="#0f172a" stroke="#cbd5e1" strokeWidth={3} />
                  <Envelope x={pm.x} y={pm.y} />
                  <Label x={pm.x} y={pm.y - 48} text="mailbox" size={28} weight={700} />
                </g>
                <g opacity={g(k.timers)}>
                  <circle cx={pt.x} cy={pt.y} r={34} fill="#0f172a" stroke="#cbd5e1" strokeWidth={3} />
                  <MiniClock x={pt.x} y={pt.y} r={18} t={t} />
                  <Label x={pt.x - 46} y={pt.y + 10} text="timers" size={28} anchor="end" weight={700} />
                </g>
                <g opacity={g(k.effects)}>
                  <circle cx={pe.x} cy={pe.y} r={34} fill="#0f172a" stroke={mix('#cbd5e1', '#64748b', hung)} strokeWidth={3} />
                  <Bolt x={pe.x} y={pe.y} color={mix('#2dd4bf', '#64748b', hung)} />
                  <Label x={pe.x} y={pe.y - 48} text={hung > 0.5 ? 'storage: hung' : 'effects in flight'} size={28} weight={700} color={hung > 0.5 ? '#cbd5e1' : '#f8fafc'} o={(hung > 0 && hung < 1 ? Math.abs(hung - 0.5) * 2 : 1) * (hung > 0.5 ? 1 : 1 - seg(g(k.chips), 0, 0.3) + g(k.l4out))} />
                  {hung > 0.01 && <MiniClock x={pe.x + 40} y={pe.y + 30} r={14} o={hung} t={0} />}
                </g>
              </g>
            );
          })()}
          {/* a bright dot goes round once */}
          {g(k.loopDot) > 0 && g(k.loopDot) < 1 && (() => {
            const p = ringPt(TOP + g(k.loopDot) * Math.PI * 2);
            return <circle cx={p.x} cy={p.y} r={12} fill="#ffffff" />;
          })()}
          <Label x={RING.x + 300} y={RING.y - RING.ry - 6} text="one loop" size={30} weight={700} color="#e0f2fe" o={g(k.oneLoop) * (1 - l4out * 0)} />
        </g>
      )}
      {tokenEls}

      {/* line 2: state, event, new state, the glass case, the adapters -------------------------------------------- */}
      {coreU > 0.01 && l2out < 0.99 && (
        <g opacity={1 - l2out}>
          {/* event from the top */}
          <Chip x={CORE.x} y={lerp(70, CORE.y - CORE.h / 2 - 30, eventIn)} text="event" color={C.req} ink="#2a1a00" o={eventIn > 0 ? 1 : 0} />
          {/* state card on the left */}
          <g opacity={stateIn}>
            <rect x={STATE_CARD.x - 80} y={STATE_CARD.y - 40} width={160} height={80} rx={10} fill="#e2e8f0" />
            <text x={STATE_CARD.x} y={STATE_CARD.y + 10} fontSize={30} textAnchor="middle" fill={C.ink} fontFamily={FONT.ui} fontWeight={800}>
              state
            </text>
            <line x1={STATE_CARD.x + 84} y1={STATE_CARD.y} x2={CORE.x - CORE.w / 2 - 6} y2={STATE_CARD.y} stroke="#e2e8f0" strokeWidth={4} />
          </g>
          {glass > 0.01 && (
            <g opacity={glass}>
              <rect x={STATE_CARD.x - 104} y={STATE_CARD.y - 64} width={208} height={128} rx={16} fill="#bae6fd" fillOpacity={0.1} stroke="#bae6fd" strokeWidth={4} />
              <line x1={STATE_CARD.x - 80} y1={STATE_CARD.y - 54} x2={STATE_CARD.x - 40} y2={STATE_CARD.y - 54} stroke="#fff" strokeWidth={4} opacity={0.6} />
            </g>
          )}
          {/* new state on the right */}
          {newState > 0.01 && (
            <g>
              <line x1={CORE.x + CORE.w / 2} y1={CORE.y} x2={lerp(CORE.x + CORE.w / 2, NEW_STATE.x - 90, newState)} y2={CORE.y} stroke="#e2e8f0" strokeWidth={4} />
              <rect x={lerp(CORE.x, NEW_STATE.x, newState) - 90} y={NEW_STATE.y - 40} width={180} height={80} rx={10} fill="#f0fdf4" opacity={newState} />
              <text x={lerp(CORE.x, NEW_STATE.x, newState)} y={NEW_STATE.y + 10} fontSize={28} textAnchor="middle" fill={C.ink} opacity={newState} fontFamily={FONT.ui} fontWeight={800}>
                new state
              </text>
            </g>
          )}
          {/* adapters reach for the state and bounce off the glass */}
          {reach > 0.01 &&
            [0, 1, 2].map((j) => {
              const u = clamp01(reach * 1.4 - j * 0.2);
              const arm = Math.sin(Math.PI * Math.min(1, u * 2)) * 24;
              return <Adapter key={j} x={70} y={STATE_CARD.y - 70 + j * 70} o={seg(reach, 0, 0.15)} arm={arm} dir={1} />;
            })}
          <Label x={STATE_CARD.x} y={STATE_CARD.y + 110} text="no direct writes" size={30} weight={700} color={C.stopHi} o={g(k.noWrites)} />
          <Label x={70} y={STATE_CARD.y - 116} text="adapters" size={24} color={C.muted} o={seg(reach, 0, 0.15)} />
        </g>
      )}

      {/* line 4: effects out, adapters, completions back --------------------------------------------------------- */}
      {chips > 0.01 && l4out < 0.99 && (
        <g opacity={1 - l4out}>
          <Bucket id={ID} x={WORLD_BUCKET.x - 70} y={WORLD_BUCKET.y} w={140} h={80} o={seg(g(k.carry), 0, 0.3)} />
          <MiniClock x={WORLD_CLOCK.x} y={WORLD_CLOCK.y - 20} r={30} o={seg(g(k.carry), 0, 0.3)} t={t} />
          <Chip x={chipA.x} y={chipA.y} text="upload page" o={1 - seg(carry, 0.85, 1)} />
          <Chip x={chipB.x} y={chipB.y} text="set timer" o={1 - seg(carry, 0.85, 1)} />
          {g(k.carry) > 0.01 && g(k.carry) < 0.95 && <Adapter x={chipA.x - 124} y={chipA.y} o={1} arm={14} />}
          {g(k.carry) > 0.01 && g(k.carry) < 0.95 && <Adapter x={chipB.x - 106} y={chipB.y} o={1} arm={14} />}
          <Label x={chipA1.x - 110} y={chipA1.y + 10} text="effects out" size={28} weight={700} anchor="end" o={chips * (1 - seg(carry, 0.5, 1))} />
          <Label x={1040} y={272} text="adapters do the work" size={28} weight={700} o={g(k.adaptLbl)} />
          {/* done tokens run back round the ring to the mailbox */}
          {done > 0.01 && done < 0.999 &&
            [0, 1].map((j) => {
              const u = clamp01(done * 1.3 - j * 0.3);
              if (u <= 0 || u >= 1) return null;
              const p = ringPt(lerp(j === 0 ? -0.5 : 0.5, Math.PI, smooth(u)) * (j === 0 ? 1 : 1));
              const p2 = j === 0 ? ringPt(lerp(-0.6, -Math.PI, smooth(u))) : ringPt(lerp(0.6, Math.PI, smooth(u)));
              void p;
              return <Chip key={j} x={p2.x} y={p2.y} text="done" color={C.ok} ink="#05301f" o={1} w={86} />;
            })}
          <Label x={60} y={130} text="completions back in" size={28} anchor="start" weight={700} color={C.okHi} o={seg(done, 0.3, 0.5)} />
          {closes > 0.01 && (
            <path d={RING_PATH} fill="none" stroke={C.ok} strokeWidth={6} pathLength={1} strokeDasharray={`${closes} 1`} opacity={0.85} />
          )}
        </g>
      )}

      {/* line 5: the lease tick reaches the core, the core fences the node */}
      {tick > 0.01 && l5out < 0.99 && (
        <g opacity={1 - l5out}>
          {(() => {
            const u = smooth(tick);
            const a = lerp(STATION.timer, TOP + Math.PI * 2, Math.min(1, u / 0.8));
            const p = u < 0.8 ? ringPt(a) : { x: RING.x, y: lerp(RING.y - RING.ry, cy - chh / 2 + 10, seg(u, 0.8, 1)) };
            return (
              <g>
                <Chip x={p.x} y={p.y} text="lease tick" color={C.req} ink="#2a1a00" o={1 - seg(u, 0.95, 1)} w={140} />
              </g>
            );
          })()}
          <Chip x={lerp(cx, cx, fence)} y={lerp(cy + chh / 2 - 20, cy + chh / 2 + 70, fence)} text="fence this node" color={C.stop} ink="#ffffff" o={fence} w={220} />
        </g>
      )}

      {/* line 6: the simulator rig ---------------------------------------------------------------------------- */}
      {rig > 0.01 && (
        <g opacity={rig}>
          <rect x={RIG_CORE.x - 230} y={RIG_CORE.y - 160} width={460} height={320} rx={28} fill="#bae6fd" fillOpacity={0.05} stroke="#bae6fd" strokeWidth={4} />
          <Label x={RIG_CORE.x} y={RIG_CORE.y - 176} text="simulator" size={32} weight={700} color="#e0f2fe" />
          {/* outcome lamp */}
          <circle cx={RIG_CORE.x + 190} cy={RIG_CORE.y - 120} r={16} fill={failed ? C.stop : runU > 0.75 ? C.ok : '#334155'} />
          {g(k.dial) > 0.01 && (
            <g opacity={g(k.dial)}>
              <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} fill="#0f172a" stroke="#cbd5e1" strokeWidth={4} />
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2;
                return <line key={i} x1={DIAL.x + Math.cos(a) * DIAL.r * 0.75} y1={DIAL.y + Math.sin(a) * DIAL.r * 0.75} x2={DIAL.x + Math.cos(a) * DIAL.r * 0.9} y2={DIAL.y + Math.sin(a) * DIAL.r * 0.9} stroke="#64748b" strokeWidth={3} />;
              })}
              <line x1={DIAL.x} y1={DIAL.y} x2={DIAL.x + Math.cos(((dialAngle - 90) * Math.PI) / 180) * DIAL.r * 0.7} y2={DIAL.y + Math.sin(((dialAngle - 90) * Math.PI) / 180) * DIAL.r * 0.7} stroke={C.req} strokeWidth={6} strokeLinecap="round" />
              <Label x={DIAL.x} y={DIAL.y + DIAL.r + 42} text="seed 4182" size={32} weight={800} mono />
              <ExampleTag x={DIAL.x} y={DIAL.y + DIAL.r + 80} text="an example" anchor="middle" />
            </g>
          )}
          {/* the schedule: an order of events, fed into the core one by one */}
          {(runs > 0 || replay > 0) && (
            <g>
              <path d={`M${DIAL.x + DIAL.r + 10},${DIAL.y + 20} C ${480},${DIAL.y + 60} ${560},${RIG_CORE.y + 136} ${RIG_CORE.x - 110},${RIG_CORE.y + 136}`} fill="none" stroke="#475569" strokeWidth={3} strokeDasharray="6 8" strokeDashoffset={-t * 30} />
              <rect x={RIG_CORE.x - 104} y={RIG_CORE.y + 116} width={208} height={40} rx={20} fill="#0f172a" stroke={failed ? C.stopHi : '#475569'} strokeWidth={3} />
              {RUNS[runIdx].map((tk, j) => {
                const u = seg(runU, 0.05 + j * 0.13, 0.15 + j * 0.13);
                return <circle key={j} cx={RIG_CORE.x - 68 + j * 34} cy={lerp(RIG_CORE.y + 136, RIG_CORE.y + 80, u)} r={12} fill={TOKEN_COL[tk]} opacity={1 - u} />;
              })}
            </g>
          )}
          {failed && <rect x={RIG_CORE.x - 186} y={RIG_CORE.y - 96} width={372} height={192} rx={30} fill="none" stroke={C.stop} strokeWidth={6} />}
          <Label x={RIG_CORE.x} y={RIG_CORE.y + 210} text="same seed, same failure" size={32} weight={700} color={C.stopHi} o={g(k.same)} />
        </g>
      )}

      {/* the core ----------------------------------------------------------------------------------------------- */}
      <CoreBox
        x={cx}
        y={cy}
        w={cw}
        h={chh}
        o={coreO * (1 - l7out * 0)}
        lit={coreLit}
        glow={g(k.coreLit) * 0.6 + pulseGlow + g(k.boxGlow) * 0.8 + (fence > 0.01 && l5out < 1 ? fence * 0.4 * (1 - l5out) : 0)}
        sub={hub > 0.5 || coreU < 0.01 ? undefined : '(state, event)'}
      />

      {/* line 7: workerd and celld ------------------------------------------------------------------------------- */}
      {panelO > 0.01 && (
        <g opacity={panelO}>
          {[PA, PB].map((p, j) => (
            <g key={j}>
              <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={24} fill={j === 0 ? '#1f2937' : '#1e3a5f'} stroke={j === 0 ? '#f59e0b' : '#7dd3fc'} strokeWidth={3} />
              <text x={p.x + p.w / 2} y={p.y + 52} fontSize={36} textAnchor="middle" fill="#f8fafc" fontFamily={FONT.mono} fontWeight={800}>
                {j === 0 ? 'workerd' : 'celld'}
              </text>
              <line x1={p.x + 30} y1={p.y + p.h - 60} x2={p.x + p.w - 30} y2={p.y + p.h - 60} stroke="#475569" strokeWidth={3} />
              {/* the program card falls in */}
              <rect x={p.x + p.w / 2 - 50} y={lerp(40, p.y + 90, corpus)} width={100} height={70} rx={8} fill="#e2e8f0" opacity={corpus} />
              <rect x={p.x + p.w / 2 - 34} y={lerp(40, p.y + 90, corpus) + 18} width={68} height={6} rx={3} fill="#94a3b8" opacity={corpus} />
              <rect x={p.x + p.w / 2 - 34} y={lerp(40, p.y + 90, corpus) + 34} width={50} height={6} rx={3} fill="#94a3b8" opacity={corpus} />
            </g>
          ))}
          <Label x={PA.x + PA.w / 2} y={PA.y + 84} text="Cloudflare's runtime" size={22} color={C.muted} />
          <Label x={640} y={88} text="same program, both runtimes" size={30} weight={700} o={corpus} />
          {/* outputs slide together */}
          {[g(k.outA), g(k.outB)].map((o, j) => {
            const p = j === 0 ? PA : PB;
            const x0 = p.x + p.w / 2;
            const x1 = j === 0 ? 598 : 682;
            const x = lerp(x0, x1, match);
            const y = lerp(p.y + p.h - 28, 300, match);
            return (
              <g key={j} opacity={o}>
                <rect x={x - 34} y={y - 24} width={68} height={48} rx={8} fill={C.ok} opacity={0.9} />
                <text x={x} y={y + 9} fontSize={24} textAnchor="middle" fill="#05301f" fontFamily={FONT.mono} fontWeight={800}>
                  {'{…}'}
                </text>
              </g>
            );
          })}
          <Label x={640} y={312} text="=" size={44} weight={800} color={C.ok} o={seg(match, 0.7, 1)} />
          <Label x={640} y={380} text="outputs" size={28} weight={700} color={C.okHi} o={seg(match, 0.5, 1)} />
          <Label x={640} y={414} text="must match" size={28} weight={700} color={C.okHi} o={seg(match, 0.5, 1)} />
        </g>
      )}

      {/* line 8: the four ideas around the core ------------------------------------------------------------------- */}
      {hub > 0.01 && l8out < 0.99 && (
        <g opacity={1 - l8out}>
          {A.map((a, j) => {
            const o = g(a.ch);
            if (o <= 0.01) return null;
            const toward = { x: cx + (a.x < 640 ? -cw / 2 : cw / 2), y: cy + (a.y < 300 ? -40 : 40) };
            return (
              <g key={j} opacity={o}>
                <line x1={a.x + (a.x < 640 ? 90 : -90)} y1={a.y} x2={lerp(a.x, toward.x, o)} y2={lerp(a.y, toward.y, o)} stroke="#94a3b8" strokeWidth={3} />
                {j === 0 && (
                  <g>
                    <CellBox id={ID} cx={a.x} cy={a.y} s={110} name="room-7" nameSize={22} glow={0.4} />
                    <line x1={a.x - 46} y1={a.y + 6} x2={a.x + 46} y2={a.y + 6} stroke="#fff" strokeWidth={5} strokeLinecap="round" />
                  </g>
                )}
                {j === 1 && <OwnerCard id={ID} cx={a.x} cy={a.y} w={180} h={100} title="room-7" line1="owner: node-b" line2="epoch 4" size={22} />}
                {j === 2 && <Gate x={a.x} y={a.y - 60} h={110} open={0.5 + 0.5 * Math.sin(t * 1.4)} thick={24} />}
                {j === 3 && (
                  <g>
                    {[0, 1, 2].map((d) => (
                      <g key={d}>
                        <rect x={a.x - 96 + d * 66} y={a.y - 34} width={58} height={68} rx={8} fill="#163a3a" stroke={C.bucketHi} strokeWidth={2} />
                        <rect x={a.x - 88 + d * 66} y={a.y + 4} width={42} height={18} rx={3} fill={d === 1 ? '#fff7d6' : '#e2e8f0'} />
                      </g>
                    ))}
                  </g>
                )}
                <Label x={a.x} y={a.y < 300 ? a.y + 96 : a.y - 82} text={a.lbl} size={30} weight={700} />
              </g>
            );
          })}
          <ExampleTag x={1050} y={250 + 46} text="names: an example" anchor="middle" o={g(k.a2)} />
        </g>
      )}

      {/* line 9: nodes, the core, the bucket ---------------------------------------------------------------------- */}
      {fin > 0.01 && (
        <g opacity={fin}>
          {[160, 490, 820].map((x, j) => (
            <NodeSlab key={j} id={ID} x={x} y={lerp(80, 142, fin)} w={300} h={62} name={['node-a', 'node-b', 'node-c'][j]} nameSize={26} lit={slabsLit} leds={t + j * 0.4} vents={false} />
          ))}
          {[310, 640, 970].map((x, j) => (
            <line key={j} x1={x} y1={204} x2={lerp(x, 640, 0.6)} y2={cy - chh / 2} stroke="#94a3b8" strokeWidth={3} opacity={0.7} />
          ))}
          <line x1={640} y1={cy + chh / 2} x2={640} y2={420} stroke={C.bucketHi} strokeWidth={4} opacity={0.8} />
          <Bucket id={ID} x={300} y={lerp(470, 432, fin)} w={680} h={110} o={1} glow={0.3 + g(k.bucketGlow) * 0.6} label="a bucket coordinates" labelSize={26} labelO={g(k.bucketGlow)} />
          <Label x={cx + cw / 2 + 24} y={cy + 10} text="one function decides" size={28} anchor="start" weight={700} color="#e0f2fe" o={g(k.boxGlow)} />
          <Label x={640} y={236} text="self-hosted durable objects" size={28} weight={700} o={slabsLit * 0} />
          <Label x={cx - cw / 2 - 24} y={cy + 10} text="self-hosted durable objects" size={28} anchor="end" weight={700} o={slabsLit} />
          <ExampleTag x={1130} y={240} text="made-up names" anchor="end" o={fin} />
          <Label x={640} y={102} text="celld" size={76} weight={800} color="#ffffff" o={g(k.word)} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
