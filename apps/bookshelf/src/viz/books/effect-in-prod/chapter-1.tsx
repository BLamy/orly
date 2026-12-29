// Effect in Prod, chapter 1: a tree of fibers grows from the request, a scope sweeps its fibers away, a detached fiber
// keeps running alone, a FiberSet interrupts all its fibers at once, and the tree ends inside one scope.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  Backdrop,
  CastDefs,
  Check,
  ClockFace,
  Crumble,
  DIM,
  Fiber,
  GREY,
  INK,
  Label,
  RED,
  RED_TXT,
  RequestToken,
  SCOPE,
  ScopeOutline,
  TEAL,
  TEAL_HI,
  TEAL_TXT,
  Tag,
  bump,
  clamp,
  env,
  frac,
  hash,
  lerp,
  mix,
  smooth,
  stag,
  wave,
  win,
} from './cast';

const voice = voiceTrack(recording);

const G = 'effect-in-prod-1';

// ───────────────────────── moments ─────────────────────────
const K = {
  retries: voice.on(0, 'retries'),
  timeouts: voice.on(0, 'timeouts'),
  background: voice.on(0, 'background'),
  every0: voice.on(0, 'every'),
  fiber0: voice.on(0, 'fiber'),
  forking: voice.on(1, 'Forking'),
  newFiber: voice.on(1, 'new'),
  thread: voice.on(1, 'thread'),
  runtime: voice.on(1, 'runtime'),
  thousands: voice.on(1, 'many'),
  cheap: voice.on(1, 'cheap'),
  again: voice.at(2),
  again2: voice.on(2, 'again#2'),
  remembers: voice.on(2, 'child'),
  forkedIt: voice.on(2, 'forked'),
  tree: voice.on(2, 'tree'),
  pile: voice.on(2, 'not'),
  end2: voice.end(2),
  structured: voice.on(3, 'Structured'),
  ownership: voice.on(3, 'ownership'),
  everyParent: voice.on(3, 'every'),
  at4: voice.at(4),
  scope4: voice.on(4, 'scope'),
  forkScoped: voice.on(4, 'Fork'),
  lifetime: voice.on(4, 'lifetime'),
  closes: voice.on(5, 'closes'),
  inside: voice.on(5, 'inside'),
  interrupted5: voice.on(5, 'interrupted'),
  loops: voice.on(5, 'loops'),
  pollers: voice.on(5, 'pollers'),
  cleanup: voice.on(5, 'cleanup'),
  end5: voice.end(5),
  forkDetached: voice.on(6, 'fork'),
  noParent: voice.on(6, 'no'),
  nobody: voice.on(6, 'answers'),
  finishes: voice.on(7, 'main'),
  children7: voice.on(7, 'children'),
  interrupted7: voice.on(7, 'interrupted'),
  detached7: voice.on(7, 'detached'),
  leaks: voice.on(7, 'leaks'),
  production7: voice.on(7, 'production'),
  end7: voice.end(7),
  dynamic: voice.on(8, 'dynamic'),
  manages: voice.on(8, 'many'),
  run: voice.on(8, 'Run'),
  itself: voice.on(8, 'itself'),
  moment: voice.on(8, 'moment'),
  owned: voice.on(9, 'owned'),
  close9: voice.on(9, 'Close'),
  still: voice.on(9, 'every'),
  interrupted9: voice.on(9, 'interrupted'),
  allOf: voice.on(9, 'all'),
  at10: voice.at(10),
  forkChildren: voice.on(10, 'fork'),
  scopesOwn: voice.on(10, 'scopes'),
  treat: voice.on(10, 'treat'),
  gun: voice.on(10, 'loaded'),
  interruption: voice.on(10, 'interruption'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, life };
}
const scene = buildScene();

// ───────────────────────── the tree ─────────────────────────
interface NodeDef {
  label: string;
  parent: number;
  a: { x: number; y: number; w: number };
  b: { x: number; y: number; w: number };
}
const NODES: NodeDef[] = [
  { label: 'request', parent: -1, a: { x: 640, y: 150, w: 240 }, b: { x: 520, y: 175, w: 230 } },
  { label: 'retry', parent: 0, a: { x: 270, y: 300, w: 200 }, b: { x: 230, y: 305, w: 180 } },
  { label: 'timeout', parent: 0, a: { x: 600, y: 300, w: 210 }, b: { x: 490, y: 305, w: 190 } },
  { label: 'background work', parent: 0, a: { x: 980, y: 300, w: 290 }, b: { x: 800, y: 305, w: 270 } },
  { label: 'child', parent: 3, a: { x: 870, y: 440, w: 180 }, b: { x: 700, y: 425, w: 160 } },
  { label: 'child', parent: 3, a: { x: 1090, y: 440, w: 180 }, b: { x: 890, y: 425, w: 160 } },
];
const BAR_H = 56;
const REQ_H = 70;

// The swarm of "thousands": tiny identical fibers on a loose grid below the tree.
const SWARM = Array.from({ length: 198 }, (_, i) => {
  const c = i % 22;
  const r = Math.floor(i / 22);
  return {
    x: 175 + c * 27 + (hash(i, 7) - 0.5) * 12,
    y: 398 + r * 13 + (hash(i, 8) - 0.5) * 6,
    d: hash(i, 9) * 0.9,
    d2: hash(i, 10) * 0.5,
  };
});

// A pile: the same fibers, unconnected and tumbled.
const PILE = Array.from({ length: 9 }, (_, i) => ({
  x: 190 + i * 46 + (hash(i, 21) - 0.5) * 30,
  y: 478 - (i % 3) * 22 - hash(i, 22) * 10,
  rot: (hash(i, 23) - 0.5) * 70,
}));

// The FiberSet: six slots, and when each fiber entered and how long it runs.
const SLOTS = [
  { x: 420, y: 300 },
  { x: 640, y: 300 },
  { x: 860, y: 300 },
  { x: 420, y: 400 },
  { x: 640, y: 400 },
  { x: 860, y: 400 },
];

// cubic edge from a child's top to its parent's bottom
function edgePath(cx: number, cy: number, px: number, py: number) {
  const my = (cy + py) / 2;
  return { d: `M${cx} ${cy} C${cx} ${my} ${px} ${my} ${px} ${py}`, len: Math.hypot(cx - px, cy - py) * 1.12, pts: [cx, cy, cx, my, px, my, px, py] };
}
function cubicAt(p: number[], u: number) {
  const v = 1 - u;
  const a = v * v * v;
  const b = 3 * v * v * u;
  const c = 3 * v * u * u;
  const d = u * u * u;
  return { x: a * p[0] + b * p[2] + c * p[4] + d * p[6], y: a * p[1] + b * p[3] + c * p[5] + d * p[7] };
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.life);

  // ── which layout the tree stands in: the main one, then the compact one inside the final scope
  const fin = win(T, K.at10 - 0.4, 1.2, ease.move);
  const pos = (i: number) => {
    const n = NODES[i];
    return { x: lerp(n.a.x, n.b.x, fin), y: lerp(n.a.y, n.b.y, fin), w: lerp(n.a.w, n.b.w, fin) };
  };

  // ── first life of the tree (lines 0 to 7): appearance of each node
  const appear = [
    win(T, 0, 0.45),
    win(T, K.retries, 0.75, ease.pop),
    win(T, K.timeouts, 0.75, ease.pop),
    win(T, K.background, 0.75, ease.pop),
    win(T, K.forking, 0.75, ease.pop),
    win(T, K.again2, 0.75, ease.pop),
  ];
  // second life: regrown inside the final scope
  const regrow = (i: number) => win(T, K.at10 + i * 0.16, 0.6, ease.pop);
  const firstLife = T < K.at10 - 0.2;
  const morph = (i: number) => (i >= 4 ? 1 : win(T, K.every0 + (i - 1) * 0.3, 0.9, ease.move));

  // ── line 7: the main fiber finishes, children interrupted and crumbling
  const done = win(T, K.finishes + 0.3, 0.6);
  const redAt = (i: number) => K.children7 + (i - 1) * 0.2;
  const crumAt = (i: number) => K.interrupted7 + 0.9 + (i - 1) * 0.22;
  const treeOut = win(T, K.end7 + 0.2, 0.6, ease.move); // the grey request leaves before the FiberSet

  const nodeState = (i: number) => {
    const p = pos(i);
    if (firstLife) {
      const a = appear[i];
      if (i === 0) return { ...p, s: a, o: clamp(a * 2) * (1 - treeOut), red: 0, crum: 0 };
      const red = win(T, redAt(i), 0.3);
      const crum = clamp((T - crumAt(i)) / 1.0);
      const par = pos(NODES[i].parent);
      const src = i >= 4 ? pos(3) : pos(0);
      const x = lerp(src.x, p.x, a);
      const y = lerp(src.y, p.y, a);
      void par;
      return { x, y, w: p.w, s: lerp(0.3, 1, clamp(a)), o: clamp(a * 3) * (1 - win(T, crumAt(i), 0.25)), red, crum };
    }
    const a = regrow(i);
    return { ...p, s: lerp(0.3, 1, clamp(a)), o: clamp(a * 3), red: 0, crum: 0 };
  };
  const nodes = NODES.map((_, i) => nodeState(i));

  // ── edges: drawn when each child "remembers who forked it", and again on the regrow
  const edgeU = (i: number) => {
    if (firstLife) return stag(win(T, K.remembers, 1.6, ease.linear), i - 1, 5, 0.5);
    return win(T, K.at10 + 0.3 + i * 0.12, 0.6, ease.draw);
  };
  const own = env(T, K.ownership, 0.6, K.at4 + 0.4, 0.5);
  const pulseP = clamp((T - K.everyParent) / 2.6);

  // ── amber blink for "interruption", and pulses of the closing summary
  const blinkU = T > K.interruption && T < K.interruption + 2 ? wave(T - K.interruption, 1) : 0;
  const pTree = bump(T, K.forkChildren, 1.0);
  const pScope = bump(T, K.scopesOwn, 1.0);
  const pDet = bump(T, K.treat + 0.4, 1.2) + bump(T, K.gun, 1.0);

  // ── swarm
  const swarmIn = (d: number) => clamp((T - K.thousands - d) / 0.8);
  const swarmBack = (d: number) => clamp((T - K.again - d) / 0.6);
  const showSwarm = T > K.thousands && T < K.again + 1.3;

  // ── scope of lines 4 and 5
  const SC = { x: 140, y: 372, w: 630, h: 150 };
  const scDraw = win(T, K.scope4 - 0.5, 1.0, ease.draw);
  const scClose = win(T, K.closes, 0.7, ease.move);
  const scShrink = 8 * scClose;
  const scOut = win(T, K.end5 + 0.2, 0.6, ease.move);
  const scoped = [
    { label: 'loop', x: 330, y: 460, crumAt: K.loops - 0.2 },
    { label: 'poller', x: 590, y: 460, crumAt: K.pollers - 0.25 },
  ];
  const travel = win(T, K.forkScoped, 1.1, ease.move);
  const reattach = win(T, K.lifetime - 0.1, 0.8, ease.move);
  const red5 = win(T, K.inside, 0.35);

  // ── detached fiber
  const DET_A = { x: 1090, y: 140 };
  const DET_B = { x: 1120, y: 255 };
  const detIn = win(T, K.forkDetached, 1.4, ease.move);
  const detOut = win(T, K.dynamic + 0.5, 0.6, ease.move);
  const detBack = win(T, K.at10 + 0.5, 0.8);
  const detFirst = T < K.at10;
  const detX = detFirst ? lerp(640, DET_A.x, detIn) : DET_B.x;
  const detY = detFirst ? DET_A.y : DET_B.y;
  const detO = detFirst ? clamp(detIn * 3) * (1 - detOut) : detBack;
  const detGlow = win(T, K.detached7, 0.6) * (1 - detOut);

  // ── FiberSet
  const trayIn = env(T, K.dynamic - 0.3, 0.6, K.at10 - 0.5, 0.5);
  const starts = [K.dynamic, K.dynamic + 0.8, K.dynamic + 1.6, K.manages - 0.2, K.manages + 0.6, K.run + 0.5];
  const durs = [K.itself - K.dynamic, 16, 19, 15, 21, 17];
  const red9 = win(T, K.interrupted9, 0.3);
  const crum9 = clamp((T - K.allOf) / 1.1);
  const S2 = { x: 270, y: 180, w: 740, h: 315 };
  const FIN = { x: 95, y: 108, w: 925, h: 375 };
  const s2Draw = win(T, K.owned - 0.3, 1.0, ease.draw);
  const s2Close = win(T, K.close9, 0.7, ease.move) * (1 - win(T, K.at10 - 0.3, 0.9, ease.move));
  const s2Morph = win(T, K.at10 - 0.4, 1.2, ease.move);
  const scopeRect = {
    x: lerp(S2.x, FIN.x, s2Morph) + 8 * s2Close * (1 - s2Morph),
    y: lerp(S2.y, FIN.y, s2Morph) + 8 * s2Close * (1 - s2Morph),
    w: lerp(S2.w, FIN.w, s2Morph) - 16 * s2Close * (1 - s2Morph),
    h: lerp(S2.h, FIN.h, s2Morph) - 16 * s2Close * (1 - s2Morph),
  };

  const sheen = (i: number) => frac(T / 2.4 + i * 0.23);

  return (
    <g>
      <defs>
        <CastDefs g={G} />
        <linearGradient id={`${G}-tray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#173a3c" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0c1a22" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={`${G}-slab`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#59606c" />
          <stop offset="1" stopColor="#2b3039" />
        </linearGradient>
      </defs>
      <Backdrop g={G} t={T} />

      {/* ───── title of line 3 ───── */}
      <Label x={640} y={72} text="structured concurrency" fs={40} color={INK} o={env(T, K.structured, 0.7, K.at4 + 1.2, 0.6)} weight={750} />

      {/* ───── OS thread, crossed out ───── */}
      {T > K.thread - 0.1 && T < K.runtime + 0.5 && (
        <g opacity={env(T, K.thread - 0.1, 0.5, K.runtime - 0.4, 0.5)}>
          <rect x={110} y={112} width={220} height={78} rx={10} fill={`url(#${G}-slab)`} stroke="#79818f" strokeWidth={2} />
          {[0, 1, 2, 3].map((k) => (
            <circle key={k} cx={k % 2 ? 316 : 124} cy={k < 2 ? 126 : 176} r={3.5} fill="#9aa2ad" />
          ))}
          <Label x={220} y={160} text="OS thread" fs={28} color="#dde2ea" halo={false} />
          <line x1={104} y1={196} x2={104 + 232 * win(T, K.thread + 0.3, 0.4)} y2={196 - 92 * win(T, K.thread + 0.3, 0.4)} stroke={RED} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}

      {/* ───── scope of lines 4 and 5 ───── */}
      {T > K.scope4 - 0.6 && scOut < 1 && (
        <g opacity={1 - scOut}>
          <ScopeOutline
            x={SC.x + scShrink}
            y={SC.y + scShrink}
            w={SC.w - 2 * scShrink}
            h={SC.h - 2 * scShrink}
            draw={scDraw}
            closed={scClose}
            label="scope"
            flash={bump(T, K.cleanup, 1.6)}
          />
          {scoped.map((f, k) => {
            const sx = lerp(640, f.x, travel);
            const sy = (1 - travel) * (1 - travel) * 185 + 2 * travel * (1 - travel) * 300 + travel * travel * f.y;
            const cr = clamp((T - f.crumAt) / 1.0);
            const fo = clamp(travel * 4) * (1 - win(T, f.crumAt, 0.25));
            // the link: to the request while forking, then to the scope's edge
            const tx = lerp(640, f.x, reattach);
            const ty = lerp(NODES[0].a.y + REQ_H / 2, SC.y + scShrink, reattach);
            return (
              <g key={k}>
                {fo > 0.01 && travel > 0.05 && (
                  <line x1={sx} y1={sy - 28} x2={tx} y2={ty} stroke={mix(TEAL_HI, SCOPE, reattach)} strokeWidth={4} strokeDasharray={reattach < 0.99 ? '9 7' : undefined} opacity={fo * 0.9} />
                )}
                <Fiber g={G} x={sx} y={sy} w={190} h={BAR_H} s={lerp(0.35, 1, travel)} o={fo * (1 - red5)} label={f.label} sheen={sheen(k + 7)} />
                <Fiber g={G} x={sx} y={sy} w={190} h={BAR_H} s={lerp(0.35, 1, travel)} o={fo * red5} tone="red" label={f.label} />
                <Crumble x={f.x} y={f.y} w={190} h={BAR_H} u={cr} color={RED} seed={k + 3} />
              </g>
            );
          })}
          {/* the lifetime badge moves from the fibers onto the scope */}
          {(() => {
            const o = env(T, K.lifetime - 0.6, 0.4, K.end5 + 0.2, 0.5);
            const bx = lerp(460, 640, reattach);
            const by = lerp(414, SC.y + scShrink, reattach);
            return o > 0.01 ? (
              <g opacity={o}>
                <ClockFace x={bx} y={by} r={17} hand={T / 3} color={INK} />
                <Tag x={bx + 26} y={by} text="lifetime" anchor="start" color={INK} fs={22} />
              </g>
            ) : null;
          })()}
          <Tag x={455} y={411} text="interrupted" color={RED_TXT} o={env(T, K.interrupted5 - 0.1, 0.4, K.cleanup, 0.4)} />
          <Tag x={455} y={448} text="no orphans" color={INK} fs={26} o={env(T, K.cleanup - 0.2, 0.5, K.end5 + 0.2, 0.5)} />
        </g>
      )}

      {showSwarm && (
        <g>
          {SWARM.map((d, k) => {
            const u = smooth(swarmIn(d.d));
            const b = smooth(swarmBack(d.d2));
            if (u <= 0 || b >= 1) return null;
            const src = nodes[4];
            const x = lerp(src.x, lerp(d.x, src.x, b), u);
            const y = lerp(src.y, lerp(d.y, src.y, b), u);
            const tw = 0.55 + 0.45 * wave(T + k * 0.37, 1.8);
            return <rect key={k} x={x - 9} y={y - 4} width={18} height={8} rx={4} fill={TEAL} opacity={tw * (1 - b * 0.5)} />;
          })}
          <Label x={470} y={372} text="many, cheap" fs={30} color={TEAL_TXT} o={env(T, K.thousands + 0.4, 0.5, K.again + 0.2, 0.5)} />
        </g>
      )}

      {/* ───── tree edges ───── */}
      {NODES.map((n, i) => {
        if (i === 0) return null;
        const c = nodes[i];
        const p = nodes[n.parent];
        const u = edgeU(i);
        const lo = Math.min(c.o, p.o) * (firstLife ? 1 - win(T, crumAt(i) - 0.2, 0.5) : 1);
        if (u <= 0.01 || lo <= 0.01) return null;
        const ph = n.parent === 0 ? REQ_H : BAR_H;
        const e = edgePath(c.x, c.y - BAR_H / 2, p.x, p.y + ph / 2);
        const w = 5 + 4 * own + 3 * pTree;
        const col = mix(TEAL_HI, AMBER, blinkU * 0.8);
        // a pulse travelling up from child to parent, one line after another
        const pu = stag(pulseP, i - 1, 5, 0.45);
        const pp = pu > 0 && pu < 1 ? cubicAt(e.pts, pu) : null;
        return (
          <g key={`e${i}`} opacity={lo}>
            <path d={e.d} fill="none" stroke={col} strokeWidth={w + 10} opacity={0.12} strokeDasharray={`${e.len * u} ${e.len}`} strokeLinecap="round" />
            <path d={e.d} fill="none" stroke={col} strokeWidth={w} strokeDasharray={`${e.len * u} ${e.len}`} strokeLinecap="round" opacity={0.9} />
            {pp && (
              <g>
                <circle cx={pp.x} cy={pp.y} r={20} fill={TEAL_HI} opacity={0.25} />
                <circle cx={pp.x} cy={pp.y} r={9} fill="#e9fffc" />
              </g>
            )}
          </g>
        );
      })}

      {/* ───── tree nodes ───── */}
      {NODES.map((n, i) => {
        const st = nodes[i];
        if (st.o <= 0.01 && st.crum <= 0) return null;
        if (i === 0) {
          const grey = done * (firstLife ? 1 : 0);
          return (
            <g key="n0">
              <RequestToken g={G} x={st.x} y={st.y} w={st.w} h={REQ_H} o={st.o * (1 - grey)} s={st.s * (1 + 0.05 * pTree)} glow={0.6 + pTree * 0.5} />
              <RequestToken g={G} x={st.x} y={st.y} w={st.w} h={REQ_H} o={st.o * grey} s={st.s} tone="grey" glow={0} />
              {grey > 0.01 && (
                <g opacity={st.o}>
                  <circle cx={st.x + st.w / 2 - 2} cy={st.y - REQ_H / 2 + 4} r={22 * grey} fill={colors.POSITIVE} />
                  <Check x={st.x + st.w / 2 - 2} y={st.y - REQ_H / 2 + 4} size={18} u={win(T, K.finishes + 0.6, 0.4)} />
                </g>
              )}
            </g>
          );
        }
        const m = morph(i);
        const w = lerp(BAR_H, st.w, m);
        const amber = blinkU;
        const lab = n.label;
        return (
          <g key={`n${i}`}>
            <Fiber g={G} x={st.x} y={st.y} w={w} h={BAR_H} s={st.s * (1 + 0.04 * pTree)} o={st.o * (1 - st.red) * (1 - amber * 0.85)} sheen={m > 0.9 ? sheen(i) : undefined} glow={pTree * 0.4} />
            {amber > 0.01 && <Fiber g={G} x={st.x} y={st.y} w={w} h={BAR_H} s={st.s} o={st.o * amber * 0.85} tone="amber" />}
            {st.red > 0.01 && <Fiber g={G} x={st.x} y={st.y} w={w} h={BAR_H} s={st.s} o={st.o * st.red} tone="red" />}
            <Label x={st.x} y={lerp(st.y + 66, st.y + 9, m)} text={lab} fs={26} o={st.o} color={INK} halo={m < 0.5} />
            <Crumble x={st.x} y={st.y} w={st.w} h={BAR_H} u={st.crum} color={RED} seed={i * 5} />
          </g>
        );
      })}

      {/* "fiber" beneath each of the first three */}
      {[1, 2, 3].map((i) => (
        <Tag key={`ft${i}`} x={nodes[i].x} y={nodes[i].y + 50} text="fiber" color={TEAL_TXT} fs={22} o={env(T, K.fiber0 - 0.1, 0.4, K.newFiber + 0.6, 0.5)} />
      ))}

      {/* ───── line 1: the forked child, the runtime and the swarm ───── */}
      {(() => {
        const c = nodes[4];
        const ring = env(T, K.runtime - 0.1, 0.5, K.again + 0.5, 0.5);
        return (
          <g>
            {ring > 0.01 && (
              <ellipse cx={c.x} cy={c.y} rx={118} ry={44} fill="none" stroke={TEAL_HI} strokeWidth={3} strokeDasharray="14 10" strokeDashoffset={-T * 40} opacity={ring * 0.8} />
            )}
            <Tag x={c.x} y={c.y + 62} text="new fiber" color={TEAL_TXT} o={env(T, K.newFiber, 0.4, K.runtime - 0.3, 0.3)} />
            <Tag x={c.x} y={c.y + 62} text="the runtime schedules it" color={TEAL_TXT} fs={22} o={env(T, K.runtime, 0.4, K.again + 0.6, 0.4)} />
          </g>
        );
      })()}
      {/* ───── line 2: "forked by", "a tree", "not a pile" ───── */}
      {(() => {
        const e = edgePath(nodes[5].x, nodes[5].y - BAR_H / 2, nodes[3].x, nodes[3].y + BAR_H / 2);
        const m = cubicAt(e.pts, 0.5);
        return <Tag x={m.x + 82} y={m.y} text="forked by" color={TEAL_TXT} fs={22} o={env(T, K.forkedIt, 0.4, K.structured, 0.5)} />;
      })()}
      <Tag x={880} y={150} text="a tree" color={TEAL_TXT} fs={28} o={env(T, K.tree, 0.4, K.structured + 0.3, 0.5)} />
      {T > K.pile - 0.1 && T < K.end2 + 2.5 && (
        <g opacity={env(T, K.pile - 0.1, 0.4, K.end2 + 1.4, 0.6)}>
          {PILE.map((p, k) => (
            <g key={k} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}>
              <rect x={-36} y={-12} width={72} height={24} rx={12} fill={GREY} stroke="#7b8799" strokeWidth={2} />
            </g>
          ))}
          <Tag x={375} y={400} text="not a pile" color={DIM} fs={26} />
        </g>
      )}

      {/* ───── line 3: owner badges ───── */}
      <Tag x={830} y={150} text="owner" color={TEAL_TXT} fs={22} o={own * (firstLife ? 1 : 0)} />
      <Tag x={1080} y={238} text="owner" color={TEAL_TXT} fs={22} o={own} />

      {/* ───── lines 6 and 7: the detached fiber ───── */}
      {detO > 0.01 && (
        <g>
          {/* leak: drips falling into a puddle */}
          {T > K.production7 && detFirst && (
            <g opacity={1 - detOut}>
              {[0, 1, 2].map((k) => {
                const tt = T - K.production7 - k * 0.3;
                if (tt < 0) return null;
                const u = frac(tt / 0.9);
                const y = lerp(DET_A.y + 34, 428, u * u);
                return (
                  <g key={k}>
                    <circle cx={DET_A.x + 40} cy={y} r={22} fill={RED} opacity={0.2 * (1 - u)} />
                    <path d={`M${DET_A.x + 40} ${y - 24} Q${DET_A.x + 56} ${y + 2} ${DET_A.x + 40} ${y + 12} Q${DET_A.x + 24} ${y + 2} ${DET_A.x + 40} ${y - 24} Z`} fill={RED} opacity={0.95} />
                  </g>
                );
              })}
              <ellipse cx={DET_A.x + 40} cy={436} rx={90 * win(T, K.production7 + 0.5, 1.4)} ry={16 * win(T, K.production7 + 0.5, 1.4)} fill={RED} opacity={0.6} />
              <ellipse cx={DET_A.x + 40} cy={432} rx={60 * win(T, K.production7 + 0.5, 1.4)} ry={7 * win(T, K.production7 + 0.5, 1.4)} fill="#ffb3ae" opacity={0.35} />
              <Tag x={DET_A.x + 40} y={482} text="a leak" color={RED_TXT} fs={26} o={win(T, K.leaks, 0.4)} />
            </g>
          )}
          <Fiber
            g={G}
            x={detX}
            y={detY}
            w={detFirst ? 230 : 190}
            h={BAR_H}
            s={lerp(0.4, 1, detFirst ? detIn : detBack) * (1 + 0.08 * pDet)}
            o={detO}
            ring={RED}
            ringW={5}
            label="detached"
            sheen={frac(T / (detGlow > 0.5 ? 0.9 : 2.4))}
            glow={detGlow + pDet}
            tone="teal"
          />
          <Tag x={DET_A.x} y={86} text="forkDetach" color={RED_TXT} fs={24} o={env(T, K.forkDetached + 0.3, 0.4, K.finishes, 0.5)} />
          <Tag x={DET_A.x} y={212} text="owner?" color={DIM} fs={24} o={env(T, K.noParent, 0.4, K.nobody - 0.15, 0.3)} />
          {(() => {
            const st = win(T, K.nobody, 0.45, ease.pop);
            const o = st * (1 - win(T, K.detached7 + 0.2, 0.4));
            return o > 0.01 ? (
              <g transform={`translate(${DET_A.x} 216) rotate(-7) scale(${lerp(1.7, 1, clamp(st))})`} opacity={o}>
                <rect x={-96} y={-26} width={192} height={52} rx={8} fill="none" stroke={RED} strokeWidth={5} />
                <Label x={0} y={11} text="NO OWNER" fs={30} color={RED_TXT} weight={850} halo={false} />
              </g>
            ) : null;
          })()}
          <Tag x={DET_A.x} y={212} text="still running" color={RED_TXT} o={env(T, K.detached7 + 0.6, 0.4, K.dynamic + 0.5, 0.5)} />
          <Tag x={DET_B.x} y={325} text="loaded gun" color={RED_TXT} fs={26} o={detFirst ? 0 : win(T, K.gun, 0.45, ease.pop)} />
        </g>
      )}
      <Tag x={500} y={150} anchor="end" text="main fiber: done" color={DIM} o={env(T, K.finishes + 0.4, 0.4, K.end7 + 0.2, 0.5)} />
      <Tag x={430} y={392} text="interrupted" color={RED_TXT} o={env(T, K.interrupted7 - 0.1, 0.4, crumAt(5) + 0.6, 0.4)} />

      {/* ───── lines 8 and 9: the FiberSet ───── */}
      {trayIn > 0.01 && (
        <g opacity={trayIn}>
          <rect x={300} y={238} width={680} height={224} rx={30} fill={`url(#${G}-tray)`} stroke={TEAL} strokeOpacity={0.55} strokeWidth={3} />
          <path d="M300 300 L300 432 Q300 462 330 462 L950 462 Q980 462 980 432 L980 300" fill="none" stroke={TEAL_HI} strokeWidth={6} strokeLinecap="round" opacity={0.75} />
          <Label x={640} y={216} text="FiberSet" fs={36} color={TEAL_TXT} weight={800} />
          {SLOTS.map((sl, k) => {
            const st = starts[k];
            let x = sl.x;
            let y = sl.y;
            let o = 1;
            if (k === 5) {
              const u = win(T, K.run, 1.0, ease.move);
              x = lerp(1150, sl.x, u);
              o = clamp(u * 3);
            } else {
              const u = win(T, st - 0.45, 0.6, ease.pop);
              y = lerp(sl.y - 170, sl.y, u);
              o = clamp(u * 3);
            }
            if (T < (k === 5 ? K.run : st - 0.45)) return null;
            const fill = clamp((T - st) / durs[k]);
            const doneK = k === 0 ? win(T, K.itself, 0.3) : 0;
            if (k === 0) {
              const ex = win(T, K.moment - 0.1, 0.8, ease.move);
              y = lerp(y, 150, ex);
              o *= 1 - win(T, K.owned - 1.0, 0.5);
            }
            const cr = clamp((T - K.allOf - k * 0.03) / 1.0);
            const isRunning = k !== 0;
            const r9 = isRunning ? red9 : 0;
            const oo = o * (isRunning ? 1 - win(T, K.allOf, 0.2) : 1);
            return (
              <g key={k}>
                <Fiber g={G} x={x} y={y} w={190} h={54} fill={k === 0 && doneK > 0 ? 1 : fill} o={oo * (1 - r9)} sheen={sheen(k + 2)} glow={isRunning ? bump(T, K.still, 1.2) : 0} />
                {r9 > 0.01 && <Fiber g={G} x={x} y={y} w={190} h={54} fill={fill} o={oo * r9} tone="red" />}
                {k === 0 && doneK > 0.01 && (
                  <g opacity={o}>
                    <circle cx={x + 95} cy={y - 24} r={20 * doneK} fill={colors.POSITIVE} />
                    <Check x={x + 95} y={y - 24} size={16} u={doneK} />
                  </g>
                )}
                {isRunning && <Crumble x={x} y={y} w={190} h={54} u={cr} color={RED} seed={40 + k} />}
              </g>
            );
          })}
          <Tag x={1110} y={300} text="many fibers" color={TEAL_TXT} o={env(T, K.manages, 0.4, K.run - 0.4, 0.4)} />
          {(() => {
            const o = env(T, K.run, 0.3, K.moment + 0.4, 0.5);
            return o > 0.01 ? (
              <g opacity={o}>
                <Tag x={1090} y={338} text="run into the set" color={TEAL_TXT} fs={22} />
              </g>
            ) : null;
          })()}
          <Tag x={545} y={150} anchor="start" text="done → removes itself" color={INK} o={env(T, K.moment, 0.4, K.owned - 1.0, 0.5)} />
          <Tag x={640} y={350} text="interrupted" color={RED_TXT} fs={26} o={env(T, K.interrupted9 - 0.05, 0.3, K.allOf + 1.0, 0.4)} />
          <Tag x={640} y={350} text="all at once" color={RED_TXT} fs={26} o={env(T, K.allOf + 1.0, 0.3, K.at10 - 0.5, 0.4)} />
        </g>
      )}

      {/* ───── the scope of lines 9 and 10 ───── */}
      {T > K.owned - 0.4 && (
        <ScopeOutline
          x={scopeRect.x}
          y={scopeRect.y}
          w={scopeRect.w}
          h={scopeRect.h}
          draw={s2Draw}
          closed={s2Close}
          label={T < K.at10 ? 'scope' : 'scope'}
          flash={pScope}
        />
      )}
      <Tag x={235} y={430} text="fork children" color={TEAL_TXT} o={win(T, K.forkChildren, 0.4)} />
      <Tag x={770} y={FIN.y} text="scopes own lifetimes" color={INK} fs={24} o={win(T, K.scopesOwn, 0.4)} />
    </g>
  );
}

export const vizScene = () => scene;
