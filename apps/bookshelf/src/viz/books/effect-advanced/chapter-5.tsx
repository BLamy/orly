// Effect, chapter 5: one service graph built of sockets (plug on top = provides, notch underneath = requires). A
// tangle becomes one Layer, its type is read like a socket, the repository is plugged and sealed, the graph grows,
// is memoized, built bottom up in a scope, launched, and torn down top down.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, colors, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  CastDefs,
  DIM,
  Fiber,
  GREEN,
  Glow,
  INK,
  JournalIcon,
  Label,
  PURPLE,
  PURPLE_LIT,
  PullPacket,
  RED,
  RingIcon,
  SOFT,
  TEAL,
  Tile,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  span,
  vis,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const UID = 'effect-advanced-5';
const D = voice.duration;

// ── the graph, at full size ──
const H = 128;
const ROWS = [150, 280, 410];
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const G: Record<string, Box> = {
  App: { x: 640, y: ROWS[0], w: 820, h: H },
  Mailer: { x: 420, y: ROWS[1], w: 340, h: H },
  Repo: { x: 860, y: ROWS[1], w: 340, h: H },
  Smtp: { x: 420, y: ROWS[2], w: 300, h: H },
  Sql: { x: 860, y: ROWS[2], w: 320, h: H },
};
// ── the single layer, close up (lines 0–4) ──
const F: Box = { x: 640, y: 250, w: 600, h: 200 };
const FSQL: Box = { x: 640, y: F.y + F.h / 2 + H / 2 + 2, w: 320, h: H };

/** A socket outline with plugs on top and notches underneath, at given x positions. */
function sockPath(b: Box, plugs: number[], notches: number[]) {
  const r = 20;
  const pr = 17;
  const x0 = b.x - b.w / 2;
  const x1 = b.x + b.w / 2;
  const y0 = b.y - b.h / 2;
  const y1 = b.y + b.h / 2;
  let d = `M ${x0 + r} ${y0} `;
  for (const px of [...plugs].sort((a, c) => a - c)) d += `L ${px - pr} ${y0} A ${pr} ${pr} 0 0 1 ${px + pr} ${y0} `;
  d += `L ${x1 - r} ${y0} Q ${x1} ${y0} ${x1} ${y0 + r} L ${x1} ${y1 - r} Q ${x1} ${y1} ${x1 - r} ${y1} `;
  for (const nx of [...notches].sort((a, c) => c - a)) d += `L ${nx + pr + 1} ${y1} A ${pr + 1} ${pr + 1} 0 0 0 ${nx - pr - 1} ${y1} `;
  d += `L ${x0 + r} ${y1} Q ${x0} ${y1} ${x0} ${y1 - r} L ${x0} ${y0 + r} Q ${x0} ${y0} ${x0 + r} ${y0} Z`;
  return d;
}
const lerpBox = (a: Box, b: Box, u: number): Box => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

// the tangle of line 0 (made-up names)
const TANGLE = [
  { name: 'cache', x: 280, y: 150 },
  { name: 'metrics', x: 640, y: 110 },
  { name: 'auth', x: 1000, y: 160 },
  { name: 'queue', x: 250, y: 390 },
  { name: 'logger', x: 620, y: 430 },
  { name: 'smtp', x: 1010, y: 400 },
];
const TANGLE_LINKS = [
  [0, 4],
  [0, 2],
  [1, 3],
  [1, 5],
  [2, 3],
  [2, 4],
  [3, 5],
  [4, 1],
  [5, 0],
  [0, 1],
];

const IDEAS = ['streams pull', 'queues hand off', 'hubs broadcast', 'all or nothing', 'layers wire'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the tangle becomes one layer
  const tangle = vis(tl, 'tangle', 0, undefined, 0.5);
  const many = vis(tl, 'many', voice.on(0, 'hundreds'), voice.on(0, 'So') - 0.1);
  const which = vis(tl, 'which', voice.on(0, 'wrong'), voice.on(0, 'So'), 0.35, 0.5);
  const gather = tl.channel('gather', 0);
  tl.tween(gather, 1, { at: voice.on(0, 'made'), dur: 2.0, ease: ease.move });
  const layerIn = vis(tl, 'layerIn', voice.on(0, 'layer') - 0.4, undefined, 0.8);
  const describes = vis(tl, 'describes', voice.on(0, 'describes'), voice.at(1) + 0.4);

  // line 1: read the type
  const prov = vis(tl, 'prov', voice.on(1, 'on top'), voice.at(2), 0.5, 0.5);
  const fail = vis(tl, 'fail', voice.on(1, 'side'), voice.at(2), 0.5, 0.5);
  const req = vis(tl, 'req', voice.on(1, 'Underneath'), voice.at(2), 0.5, 0.5);
  const type = vis(tl, 'type', voice.on(1, 'type') - 0.1, voice.at(2), 0.6, 0.5);

  // line 2: the repository layer, with an open socket
  const repo = vis(tl, 'repo', voice.on(2, 'repository'), undefined, 0.6);
  const effect = vis(tl, 'effect', voice.on(2, 'built'), voice.at(3) - 0.1);
  const provR = vis(tl, 'provR', voice.on(2, 'provides'), voice.at(5), 0.5, 0.5);
  const open = vis(tl, 'open', voice.on(2, 'requires'), voice.on(3, 'seals') - 0.2, 0.5, 0.4);

  // line 3: provide plugs the client in, seals, hides it
  const provide = vis(tl, 'provide', voice.on(3, 'Provide'), voice.at(4), 0.5, 0.5);
  const sqlUp = tl.channel('sqlUp', 0);
  tl.tween(sqlUp, 1, { at: voice.on(3, 'plugs'), dur: 1.3, ease: ease.move });
  const seal = tl.channel('seal', 0);
  tl.tween(seal, 1, { at: voice.on(3, 'seals') - 0.2, dur: 0.9, ease: ease.move });
  const hidden = tl.channel('hidden', 0);
  tl.tween(hidden, 1, { at: voice.on(3, 'hidden') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(hidden, 0, { at: voice.on(4, 'both visible') - 0.2, dur: 0.8, ease: ease.move });
  const viewer = vis(tl, 'viewer', voice.on(3, 'Downstream'), voice.at(4), 0.5, 0.5);

  // line 4: provideMerge
  const merge = vis(tl, 'merge', voice.on(4, 'Provide merge'), voice.at(5), 0.5, 0.5);
  const plug2 = tl.channel('plug2', 0);
  tl.tween(plug2, 1, { at: voice.on(4, 'keeps'), dur: 0.9, ease: ease.pop });
  tl.tween(plug2, 0, { at: voice.at(5), dur: 0.6, ease: ease.move });
  const surface = vis(tl, 'surface', voice.on(4, 'choose'), voice.at(5), 0.5, 0.5);

  // line 5: the graph grows
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.at(5) - 0.1, dur: 1.4, ease: ease.move });
  const slots = vis(tl, 'slots', voice.at(5) + 0.3, voice.on(5, 'top') + 0.4, 0.8, 0.6);
  const mailer = tl.channel('mailer', 0);
  tl.tween(mailer, 1, { at: voice.on(5, 'mailer'), dur: 0.8, ease: ease.move });
  const smtp = tl.channel('smtp', 0);
  tl.tween(smtp, 1, { at: voice.on(5, 'mail transport') - 0.2, dur: 0.9, ease: ease.move });
  const repoPulse = tl.channel('repoPulse', 0);
  tl.tween(repoPulse, 1, { at: voice.on(5, 'repository'), dur: 1.4, ease: ease.linear });
  const app = tl.channel('app', 0);
  tl.tween(app, 1, { at: voice.on(5, 'rest'), dur: 1.1, ease: ease.move });
  const sealAll = tl.channel('sealAll', 0);
  tl.tween(sealAll, 1, { at: voice.on(5, 'top') - 0.1, dur: 0.9, ease: ease.move });

  // line 6: memoized
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(6, 'two branches'), dur: 0.7, ease: ease.enter });
  tl.tween(ghost, 2, { at: voice.on(6, 'builds'), dur: 0.9, ease: ease.move });
  const asked = vis(tl, 'asked', voice.on(6, 'ask'), voice.on(6, 'builds') - 0.1, 0.5, 0.4);
  const memo = vis(tl, 'memo', voice.on(6, 'memoized'), voice.at(7) - 0.1);
  const branch2 = vis(tl, 'branch2', voice.on(6, 'two branches') - 0.1, voice.at(7) - 0.1, 0.5, 0.5);
  const pools = vis(tl, 'pools', voice.on(6, 'one database'), voice.at(7) + 0.5);

  // line 7: built bottom up, inside a scope; acquire with its release
  const scope = vis(tl, 'scope', voice.on(7, 'inside'), voice.at(10), 0.6, 0.6);
  const built = [tl.channel('b2', 0), tl.channel('b1', 0), tl.channel('b0', 0)]; // bottom row first
  tl.tween(built[0], 1, { at: voice.on(7, 'bottom'), dur: 0.5, ease: ease.enter });
  tl.tween(built[1], 1, { at: voice.on(7, 'up'), dur: 0.5, ease: ease.enter });
  tl.tween(built[2], 1, { at: voice.on(7, 'scope') - 0.1, dur: 0.5, ease: ease.enter });
  const fin = tl.channel('fin', 0); // finalizers on the stack, 0..5
  tl.tween(fin, 2, { at: voice.on(7, 'bottom'), dur: 0.5, ease: ease.move });
  tl.tween(fin, 4, { at: voice.on(7, 'up'), dur: 0.5, ease: ease.move });
  tl.tween(fin, 5, { at: voice.on(7, 'scope') - 0.1, dur: 0.4, ease: ease.move });
  const acquire = vis(tl, 'acquire', voice.on(7, 'acquired'), voice.at(8) + 0.2, 0.4, 0.5);
  const release = vis(tl, 'release', voice.on(7, 'release'), voice.at(8) + 0.2, 0.5, 0.5);
  const knows = tl.channel('knows', 0);
  tl.tween(knows, 1, { at: voice.on(7, 'every resource'), dur: 2.0, ease: ease.linear });

  // line 8: launch
  const launch = vis(tl, 'launch', voice.on(8, 'launch'), voice.at(9) + 0.3, 0.5, 0.5);
  const hum = vis(tl, 'hum', voice.on(8, 'application') - 0.3, voice.on(9, 'app stops'), 0.6, 0.6);
  const w1 = vis(tl, 'w1', voice.on(8, 'server'), voice.on(9, 'app stops'), 0.5, 0.5);
  const w2 = vis(tl, 'w2', voice.on(8, 'background'), voice.on(9, 'app stops'), 0.5, 0.5);
  const until = vis(tl, 'until', voice.on(8, 'until'), voice.at(9) + 0.3, 0.5, 0.5);

  // line 9: teardown, top down
  const stop = vis(tl, 'stop', voice.on(9, 'shutdown') - 0.2, voice.at(10), 0.35, 0.5);
  const arrows = vis(tl, 'arrows', voice.on(9, 'exactly'), voice.at(10), 0.6, 0.5);
  const dark = [tl.channel('d0', 0), tl.channel('d1', 0), tl.channel('d2', 0)]; // top row first
  tl.tween(dark[0], 1, { at: voice.on(9, 'app stops'), dur: 0.5, ease: ease.move });
  tl.tween(dark[1], 1, { at: voice.on(9, 'first') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(dark[2], 1, { at: voice.on(9, 'close last') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(fin, 4, { at: voice.on(9, 'app stops'), dur: 0.4, ease: ease.move });
  tl.tween(fin, 2, { at: voice.on(9, 'first') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(fin, 0, { at: voice.on(9, 'close last') - 0.1, dur: 0.4, ease: ease.move });
  const never = vis(tl, 'never', voice.on(9, 'you never'), voice.at(10) + 0.2, 0.5, 0.5);

  // line 10: the book
  dark.forEach((ch) => tl.tween(ch, 0, { at: voice.at(10), dur: 1.0, ease: ease.move }));
  const gk = tl.channel('gk', 0);
  tl.tween(gk, 1, { at: voice.at(10), dur: 1.2, ease: ease.move });
  const ideas = [
    vis(tl, 'i0', voice.on(10, 'Streams'), undefined, 0.6),
    vis(tl, 'i1', voice.on(10, 'queues'), undefined, 0.6),
    vis(tl, 'i2', voice.on(10, 'hubs'), undefined, 0.6),
    vis(tl, 'i3', voice.on(10, 'transactions'), undefined, 0.6),
    vis(tl, 'i4', voice.on(10, 'layers'), undefined, 0.6),
  ];
  const good = vis(tl, 'good', voice.on(10, 'good parts') - 0.15, undefined, 0.6);

  return {
    tl, life, tangle, many, which, gather, layerIn, describes, prov, fail, req, type, repo, effect, provR, open, provide,
    sqlUp, seal, hidden, viewer, merge, plug2, surface, grow, mailer, smtp, repoPulse, app, sealAll, ghost, asked, memo,
    pools, branch2, slots, scope, built, fin, acquire, release, knows, launch, hum, w1, w2, until, stop, arrows, dark, never, gk, ideas,
    good,
  };
}
const scene = buildScene();

/** One socket box. */
function Sock({ b, plugs, notches, name, size = 30, font, op, lit = 0, darkU = 0, dim = 0, dashed = false, notchRed = 0 }: {
  b: Box; plugs: number[]; notches: number[]; name: string; size?: number; font?: string; op: number; lit?: number; darkU?: number; dim?: number; dashed?: boolean; notchRed?: number;
}) {
  if (op <= 0.003) return null;
  const d = sockPath(b, plugs, notches);
  const stroke = mix(mix(PURPLE_LIT, '#ffffff', lit * 0.45), '#3b3550', darkU);
  return (
    <g opacity={op * (1 - dim * 0.6)}>
      {lit > 0.02 && <Glow uid={UID} kind="gPurple" x={b.x} y={b.y} r={Math.max(b.w, b.h) * 0.7} opacity={lit * (1 - darkU)} />}
      {!dashed && <path d={d} transform="translate(0 6)" fill="#000" opacity={0.4} />}
      <path
        d={d}
        fill={dashed ? 'none' : `url(#${UID}-socket)`}
        opacity={1 - darkU * 0.5}
        stroke={stroke}
        strokeWidth={3}
        strokeDasharray={dashed ? '10 8' : undefined}
      />
      {!dashed && <rect x={b.x - b.w / 2 + 16} y={b.y - b.h / 2 + 8} width={b.w - 32} height={8} rx={4} fill="#fff" opacity={0.08 * (1 - darkU)} />}
      {notchRed > 0.01 &&
        notches.map((nx) => (
          <path key={nx} d={`M ${nx - 18} ${b.y + b.h / 2} A 18 18 0 0 0 ${nx + 18} ${b.y + b.h / 2}`} fill="none" stroke={RED} strokeWidth={5} opacity={notchRed} />
        ))}
      {name !== '' && dim < 0.98 && (
        <text x={b.x} y={b.y + 2} fontSize={size} fontWeight={650} fontFamily={font ?? colors.font.ui} fill={darkU > 0.5 ? DIM : INK} textAnchor="middle" dominantBaseline="middle" opacity={1 - dim}>
          {name}
        </text>
      )}
    </g>
  );
}

/** A small database drum: one connection pool. */
function Pool({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 14} y={y - 12} width={28} height={26} fill={TEAL} opacity={0.85} />
      <ellipse cx={x} cy={y + 14} rx={14} ry={5} fill={TEAL} opacity={0.85} />
      <ellipse cx={x} cy={y - 12} rx={14} ry={5} fill="#99f6e4" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const S = scene;
  const t = v(S.life);
  const els: ReactElement[] = [];
  const workers: ReactElement[] = [];
  const over: ReactElement[] = [];

  // ── line 0: the tangle ──
  const gather = v(S.gather);
  const tangle = v(S.tangle);
  if (tangle > 0.01 && gather < 0.999) {
    const g = smooth(gather);
    const pos = TANGLE.map((b, i) => ({
      x: lerp(b.x + Math.sin(t * 0.9 + i * 1.7) * 8, F.x, g),
      y: lerp(b.y + Math.cos(t * 0.8 + i) * 6, F.y, g),
    }));
    TANGLE_LINKS.forEach(([a, b], i) => {
      const p = pos[a];
      const q = pos[b];
      const mx = (p.x + q.x) / 2 + Math.sin(t * 0.7 + i) * 60;
      const my = (p.y + q.y) / 2 + Math.cos(t * 0.6 + i * 2) * 50;
      els.push(<path key={`tl${i}`} d={`M ${p.x} ${p.y} Q ${mx} ${my} ${q.x} ${q.y}`} fill="none" stroke="#5b6478" strokeWidth={2.5} opacity={0.7 * tangle * (1 - g)} />);
    });
    TANGLE.forEach((b, i) => {
      const p = pos[i];
      const sc = 1 - g * 0.7;
      els.push(
        <g key={`tb${i}`} opacity={tangle * (1 - span(gather, 0.6, 1))} transform={`translate(${p.x} ${p.y}) scale(${sc})`}>
          <rect x={-85} y={-32} width={170} height={64} rx={16} fill="#1b2130" stroke="#5b6478" strokeWidth={2.5} />
          {sc > 0.72 && (
            <text x={0} y={2} fontSize={28} fontWeight={600} fontFamily={colors.font.ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle" opacity={span(sc, 0.72, 0.9)}>
              {b.name}
            </text>
          )}
        </g>,
      );
    });
  }
  over.push(
    <Label key="many" x={640} y={270} size={28} color={SOFT} opacity={v(S.many) * (1 - v(S.which))}>
      many services, each needing others
    </Label>,
  );
  const which = v(S.which);
  if (which > 0.01) {
    over.push(
      <g key="which" opacity={which} transform={`rotate(-8 640 270)`}>
        <rect x={500} y={238} width={280} height={64} rx={10} fill="none" stroke={RED} strokeWidth={4} />
        <Label x={640} y={271} size={36} weight={800} color={RED}>
          which first?
        </Label>
      </g>,
    );
  }
  over.push(
    <Label key="madeUp" x={640} y={500} size={24} color={DIM} opacity={tangle * (1 - gather)}>
      made-up names
    </Label>,
  );

  // ── the focus layer (lines 0–4) and the graph (line 5 on) ──
  const grow = smooth(v(S.grow));
  const layerIn = v(S.layerIn);
  const repo = v(S.repo);
  const sqlUp = v(S.sqlUp);
  const seal = v(S.seal);
  const hidden = v(S.hidden);
  const plug2 = v(S.plug2);
  const gk = smooth(v(S.gk));
  const built = S.built.map((c) => v(c));
  const darkU = S.dark.map((c) => v(c));
  const hum = v(S.hum);
  const humLit = hum * (0.55 + 0.45 * Math.sin(t * 4));
  const gx = (b: Box): Box => ({ x: lerp(b.x, (b.x - 640) * 0.72 + 640, gk), y: lerp(b.y, (b.y - 280) * 0.72 + 235, gk), w: b.w * lerp(1, 0.72, gk), h: b.h * lerp(1, 0.72, gk) });
  const graph: ReactElement[] = [];

  // the repository box: the focus box, then its place in the graph
  if (layerIn > 0.01) {
    const b = gx(lerpBox(F, G.Repo, grow));
    const name = repo > 0.5 ? (grow > 0.5 ? 'UserRepository' : seal > 0.5 ? 'UserRepository.layer' : 'UserRepository.layerNoDeps') : 'Layer';
    const isMono = repo > 0.5 && grow < 0.5;
    const plugs = [b.x];
    if (plug2 > 0.01) plugs[0] = b.x - 90 * plug2;
    const sz = name === 'Layer' ? 60 : isMono ? 30 : lerp(30, 30 * 0.72, gk);
    const lit = Math.max(built[1], humLit * 0.5, bump(v(S.repoPulse)) * 0.8);
    graph.push(
      <Sock key="repo" b={b} plugs={plugs} notches={[b.x]} name={name} size={sz} font={isMono ? mono : undefined} op={layerIn * (repo > 0.01 && repo < 0.99 ? 1 : 1)} lit={lit} darkU={darkU[1]} notchRed={v(S.open) * (0.6 + 0.4 * Math.sin(t * 5))} />,
    );
    // the second plug, provideMerge
    if (plug2 > 0.01) {
      const px = b.x + 110;
      const y0 = b.y - b.h / 2;
      graph.push(
        <g key="plug2" opacity={plug2}>
          <path d={`M ${px - 17} ${y0 + 1} A 17 17 0 0 1 ${px + 17} ${y0 + 1}`} fill={PURPLE} stroke={TEAL} strokeWidth={3} />
          <path d={`M ${FSQL.x + FSQL.w / 2} ${FSQL.y} C ${b.x + b.w / 2 + 70} ${FSQL.y} ${px + 80} ${y0 - 30} ${px + 18} ${y0 - 6}`} fill="none" stroke={TEAL} strokeWidth={3} strokeDasharray="6 6" />
        </g>,
      );
    }
  }
  // the SqlClient box: slides up and plugs in, then takes its place
  if (sqlUp > 0.01) {
    const from: Box = { ...FSQL, y: FSQL.y + 220 };
    const fb = lerpBox(from, FSQL, smooth(sqlUp));
    const b = gx(lerpBox(fb, G.Sql, grow));
    graph.push(<Sock key="sql" b={b} plugs={[b.x]} notches={[]} name="SqlClient" size={lerp(30, 30 * 0.72, gk)} op={clamp01(sqlUp * 2)} dim={hidden} lit={Math.max(built[0], humLit * 0.4)} darkU={darkU[2]} />);
    // pools: two before memoization, one after
    const gh = v(S.ghost);
    if (gh > 0.01) {
      graph.push(<Pool key="pool1" x={b.x + b.w / 2 - 34} y={b.y} opacity={Math.min(1, gh)} />);
    }
  }
  // seam seal rings
  const ring = (key: string, x: number, y: number, u: number) => {
    if (u <= 0.01 || u >= 0.999) return;
    graph.push(<ellipse key={key} cx={x} cy={y} rx={22 + 50 * u} ry={8 + 16 * u} fill="none" stroke="#e9d5ff" strokeWidth={4} opacity={1 - u} />);
  };
  if (layerIn > 0.01 && grow < 0.5) ring('seal', F.x, F.y + F.h / 2, seal);

  // the rest of the graph
  const mailer = v(S.mailer);
  const smtp = v(S.smtp);
  const appU = v(S.app);
  if (mailer > 0.01) {
    const b0 = { ...G.Mailer, y: G.Mailer.y - 60 };
    const b = gx(lerpBox(b0, G.Mailer, smooth(mailer)));
    graph.push(<Sock key="mailer" b={b} plugs={[b.x]} notches={[b.x]} name="Mailer" size={30 * lerp(1, 0.72, gk)} op={mailer} lit={Math.max(built[1], humLit * 0.5)} darkU={darkU[1]} />);
  }
  if (smtp > 0.01) {
    const b0 = { ...G.Smtp, y: G.Smtp.y + 160 };
    const b = gx(lerpBox(b0, G.Smtp, smooth(smtp)));
    graph.push(<Sock key="smtp" b={b} plugs={[b.x]} notches={[]} name="Smtp" size={30 * lerp(1, 0.72, gk)} op={clamp01(smtp * 2)} lit={Math.max(built[0], humLit * 0.4, v(S.acquire) * 0.8)} darkU={darkU[2]} />);
  }
  if (appU > 0.01) {
    const b0 = { ...G.App, y: G.App.y - 120 };
    const b = gx(lerpBox(b0, G.App, smooth(appU)));
    const nx = [gx(G.Mailer).x, gx(G.Repo).x];
    graph.push(<Sock key="app" b={b} plugs={[b.x]} notches={nx} name="App" size={36 * lerp(1, 0.72, gk)} op={clamp01(appU * 2)} lit={Math.max(built[2], humLit)} darkU={darkU[0]} />);
  }
  const sl = v(S.slots);
  if (sl > 0.01) {
    const slot = (key: string, b0: Box, filled: number, plugs: number[], notches: number[]) => {
      const op = sl * (1 - clamp01(filled * 1.5)) * (0.55 + 0.2 * Math.sin(t * 3));
      if (op > 0.01) graph.unshift(<Sock key={key} b={b0} plugs={plugs} notches={notches} name="" op={op} dashed />);
    };
    slot('slotA', G.App, appU, [G.App.x], [G.Mailer.x, G.Repo.x]);
    slot('slotM', G.Mailer, mailer, [G.Mailer.x], [G.Mailer.x]);
    slot('slotS', G.Smtp, smtp, [G.Smtp.x], []);
  }
  const sa = v(S.sealAll);
  if (sa > 0.01 && sa < 0.999) {
    ring('s1', G.Mailer.x, G.Mailer.y - H / 2, sa);
    ring('s2', G.Repo.x, G.Repo.y - H / 2, sa);
    ring('s3', G.Smtp.x, G.Smtp.y - H / 2, sa);
    ring('s4', G.Sql.x, G.Sql.y - H / 2, sa);
  }
  // the ghost SqlClient (line 6), asked for by a second branch
  const gh = v(S.ghost);
  const br = v(S.branch2);
  if (br > 0.01) {
    const sb: Box = { x: 1138, y: 268, w: 196, h: 76 };
    const u = clamp01(gh - 1);
    // its line runs to the ghost, then follows it into the one real client
    const tx = lerp(1140, G.Sql.x + G.Sql.w / 2 - 30, smooth(u));
    const ty = G.Sql.y - (u > 0.5 ? H / 2 : 48);
    graph.push(<path key="br2L" d={`M ${sb.x} ${sb.y + sb.h / 2 + 4} C ${sb.x} ${sb.y + 80} ${tx} ${ty - 50} ${tx} ${ty}`} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="7 7" opacity={0.8 * br} />);
    graph.push(<Sock key="br2" b={sb} plugs={[]} notches={[sb.x]} name="" op={br} dashed />);
    over.push(
      <Label key="br2N" x={sb.x} y={sb.y + 1} size={22} color={SOFT} opacity={br}>
        another branch
      </Label>,
    );
  }
  if (gh > 0.01 && gh < 1.999) {
    const u = clamp01(gh - 1);
    const b: Box = { x: lerp(1140, G.Sql.x, smooth(u)), y: G.Sql.y, w: 180, h: 96 };
    const op = Math.min(1, gh) * (1 - span(u, 0.7, 1));
    graph.push(<Sock key="ghost" b={b} plugs={[b.x]} notches={[]} name="" op={op} dashed />);
    graph.push(<Pool key="pool2" x={b.x + 70} y={b.y + 2} opacity={op} />);
  }
  els.push(<g key="graph">{graph}</g>);

  // ── labels around the focus layer ──
  const fTop = F.y - F.h / 2;
  const fBot = F.y + F.h / 2;
  over.push(
    <Label key="desc" x={640} y={fBot + 54} size={30} color={SOFT} opacity={v(S.describes)}>
      describes how to build a service
    </Label>,
  );
  over.push(
    <Label key="prov" x={F.x} y={fTop - 44} size={30} color={INK} opacity={v(S.prov)}>
      provides: ROut
    </Label>,
  );
  const failA = v(S.fail);
  if (failA > 0.01) {
    over.push(
      <g key="fail" opacity={failA}>
        <rect x={F.x + F.w / 2} y={F.y - 4} width={34} height={8} fill={RED} />
        <rect x={F.x + F.w / 2 + 30} y={F.y - 26} width={150} height={52} rx={12} fill="#2a1420" stroke={RED} strokeWidth={3} />
        <Label x={F.x + F.w / 2 + 105} y={F.y + 1} size={26} color={RED}>
          can fail: E
        </Label>
      </g>,
    );
  }
  over.push(
    <Label key="req" x={F.x} y={fBot + 46} size={30} color={INK} opacity={v(S.req)}>
      requires: RIn
    </Label>,
  );
  const ty = v(S.type);
  if (ty > 0.01) {
    const lit = [v(S.prov), v(S.fail), v(S.req)];
    over.push(
      <text key="type" x={640} y={fBot + 120} fontSize={40} fontWeight={700} fontFamily={mono} fill={SOFT} textAnchor="middle" dominantBaseline="middle" opacity={ty}>
        {'Layer<'}
        <tspan fill={mix('#8da2be', '#ffffff', lit[0])}>ROut</tspan>
        {', '}
        <tspan fill={mix('#8da2be', RED, lit[1])}>E</tspan>
        {', '}
        <tspan fill={mix('#8da2be', '#ffffff', lit[2])}>RIn</tspan>
        {'>'}
      </text>,
    );
  }
  const pr = v(S.provR) * (1 - grow);
  over.push(
    <Label key="provR" x={F.x - (plug2 > 0.01 ? 90 * plug2 : 0)} y={fTop - 44} size={28} color={INK} opacity={pr}>
      {plug2 > 0.02 ? 'UserRepository' : 'provides: UserRepository'}
    </Label>,
  );
  over.push(
    <Label key="provS" x={F.x + 130} y={fTop - 44} size={28} color={TEAL} opacity={span(plug2, 0.7, 1) * (1 - grow)}>
      + SqlClient
    </Label>,
  );
  over.push(
    <Label key="eff" x={F.x - F.w / 2 - 24} y={F.y} anchor="end" size={26} color={SOFT} opacity={v(S.effect)}>
      built from an effect
    </Label>,
  );
  const op = v(S.open);
  if (op > 0.01) {
    over.push(
      <Label key="open" x={F.x} y={fBot + 50} size={28} color={RED} opacity={op * (1 - span(sqlUp, 0, 0.3))}>
        requires: SqlClient
      </Label>,
    );
  }
  over.push(
    <Label key="provide" x={640} y={56} size={26} font={mono} weight={600} color={PURPLE_LIT} opacity={v(S.provide)}>
      Layer.provide(SqlClientLayer)
    </Label>,
  );
  over.push(
    <Label key="merge" x={640} y={56} size={26} font={mono} weight={600} color={TEAL} opacity={v(S.merge)}>
      Layer.provideMerge(SqlClientLayer)
    </Label>,
  );
  over.push(
    <Label key="hid" x={FSQL.x + FSQL.w / 2 + 24} y={FSQL.y} anchor="start" size={26} color={SOFT} opacity={hidden * (1 - grow)}>
      hidden: SqlClient
    </Label>,
  );
  const vw = v(S.viewer);
  if (vw > 0.01) {
    const ex = 1090;
    const ey = 96;
    over.push(
      <g key="viewer" opacity={vw}>
        <path d={`M ${ex - 34} ${ey} Q ${ex} ${ey - 28} ${ex + 34} ${ey} Q ${ex} ${ey + 28} ${ex - 34} ${ey} Z`} fill="#e6edf6" stroke={SOFT} strokeWidth={2} />
        <circle cx={ex - 8 + Math.sin(t * 1.3) * 6} cy={ey + 4 + Math.cos(t * 1.7) * 2} r={11} fill="#1e293b" />
        <line x1={ex - 40} y1={ey + 16} x2={F.x + F.w / 2 - 40} y2={fTop + 14} stroke={SOFT} strokeWidth={2} strokeDasharray="5 6" strokeDashoffset={-t * 12} />
        <Label x={ex} y={ey + 46} size={24} color={SOFT}>
          sees a repository
        </Label>
      </g>,
    );
  }
  over.push(
    <Label key="surface" x={F.x - F.w / 2 - 24} y={F.y} anchor="end" size={26} color={TEAL} opacity={v(S.surface)}>
      you choose the surface
    </Label>,
  );

  // ── line 6: memoized ──
  over.push(
    <Label key="asked" x={1140} y={196} size={26} color={SOFT} opacity={v(S.asked)}>
      asked twice
    </Label>,
  );
  over.push(
    <Label key="memo" x={1140} y={196} size={30} weight={750} color={GREEN} opacity={v(S.memo)}>
      memoized
    </Label>,
  );
  over.push(
    <Label key="pools" x={1140} y={404} size={28} color={TEAL} opacity={v(S.pools)}>
      1 client,
    </Label>,
    <Label key="pools2" x={1140} y={440} size={28} color={TEAL} opacity={v(S.pools)}>
      not 2 pools
    </Label>,
  );

  // ── line 7: scope, finalizers, acquire/release ──
  const sc = v(S.scope);
  if (sc > 0.01) {
    els.push(
      <rect key="scope" x={205} y={58} width={860} height={436} rx={30} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="12 9" strokeDashoffset={-t * 8} opacity={0.75 * sc * (1 - gk)} />,
    );
    over.push(
      <g key="scopeL" opacity={sc * (1 - gk)}>
        <rect x={216} y={40} width={520} height={36} rx={8} fill={colors.BG} />
        <Label x={226} y={58} anchor="start" size={26} color={SOFT}>
          scope: closes its resources when it ends
        </Label>
      </g>,
    );
  }
  const fin = v(S.fin);
  // a finalizer badge on each built box: SqlClient, Smtp, UserRepository, Mailer, App
  const FIN: Box[] = [G.Sql, G.Smtp, G.Repo, G.Mailer, G.App];
  FIN.forEach((b0, i) => {
    const u = clamp01(fin - i);
    const b = gx(b0);
    const k = lerp(1, 0.72, gk);
    const bx = b.x + b.w / 2 - 26 * k;
    const by = b.y - b.h / 2 + 26 * k;
    const gone = darkU[0] > 0.01 ? 1 - u : 0;
    const scl = k * (0.6 + 0.4 * smooth(Math.max(u, 0.0001)) + gone * 0.8);
    const op = gone > 0 ? 1 - gone : u;
    if (op <= 0.01) return;
    over.push(
      <g key={`fin${i}`} opacity={op} transform={`translate(${bx} ${by}) scale(${scl})`}>
        <circle r={13} fill="#0f2a22" stroke={GREEN} strokeWidth={3} />
        <path d="M -6 -3 A 7 7 0 1 1 -3 5" fill="none" stroke={GREEN} strokeWidth={2.5} transform={`rotate(${t * 40 + i * 70})`} />
      </g>,
    );
  });
  const finL = Math.min(v(S.knows) > 0 ? 1 : 0, sc) * (1 - gk);
  if (finL > 0.01) {
    over.push(
      <g key="finL" opacity={clamp01(v(S.knows) * 3) * sc * (1 - gk)}>
        <circle cx={1090} cy={G.Repo.y} r={13} fill="#0f2a22" stroke={GREEN} strokeWidth={3} />
        <Label x={1112} y={G.Repo.y + 1} anchor="start" size={26} color={GREEN}>
          finalizer
        </Label>
        <Label x={1112} y={G.Repo.y + 33} anchor="start" size={22} color={SOFT}>
          = its cleanup
        </Label>
      </g>,
    );
  }
  const acq = v(S.acquire);
  if (acq > 0.01) {
    const kx = G.Smtp.x - G.Smtp.w / 2 + 34;
    const ky = G.Smtp.y;
    over.push(
      <g key="key" opacity={acq}>
        <circle cx={kx} cy={ky} r={11} fill="none" stroke={GREEN} strokeWidth={4} />
        <line x1={kx + 11} y1={ky} x2={kx + 34} y2={ky} stroke={GREEN} strokeWidth={4} />
        <line x1={kx + 28} y1={ky} x2={kx + 28} y2={ky + 9} stroke={GREEN} strokeWidth={4} />
      </g>,
    );
  }
  over.push(
    <Label key="rel" x={G.Smtp.x} y={G.Smtp.y + H / 2 + 38} size={24} font={mono} weight={650} color={mix(SOFT, '#ffffff', bump(v(S.knows)))} opacity={v(S.release)}>
      release: transporter.close()
    </Label>,
  );

  // ── line 8: launch ──
  const la = v(S.launch);
  if (la > 0.01) {
    over.push(
      <g key="launch" opacity={la}>
        <circle cx={122} cy={130} r={30} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={3} />
        <polygon points="112,114 112,146 138,130" fill="#f3e8ff" />
        <Label x={124} y={190} size={22} font={mono} weight={700} color={PURPLE_LIT}>
          Layer.launch
        </Label>
      </g>,
    );
  }
  const w1 = v(S.w1);
  const w2 = v(S.w2);
  if (w1 > 0.01) workers.push(<Fiber key="w1" uid={UID} x={400} y={G.App.y} name="HTTP server" w={210} h={46} size={22} phase={t} opacity={w1} />);
  if (w2 > 0.01) workers.push(<Fiber key="w2" uid={UID} x={870} y={G.App.y} name="background worker" w={270} h={46} size={22} phase={t + 1} opacity={w2} />);
  const un = v(S.until);
  if (un > 0.01) {
    over.push(
      <g key="until" opacity={un}>
        <path d={`M 1110 112 A 26 26 0 1 1 1136 138`} fill="none" stroke={PURPLE_LIT} strokeWidth={4} transform={`rotate(${t * 90} 1136 112)`} />
        <Label x={1140} y={170} size={26} color={PURPLE_LIT}>
          runs until
        </Label>
        <Label x={1140} y={202} size={26} color={PURPLE_LIT}>
          interrupted
        </Label>
      </g>,
    );
  }

  // ── line 9: stop; build up, tear down ──
  const st = v(S.stop);
  if (st > 0.01) {
    const pts = Array.from({ length: 8 }, (_, i) => {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      return `${122 + Math.cos(a) * 40},${130 + Math.sin(a) * 40}`;
    }).join(' ');
    over.push(
      <g key="stop" opacity={st} transform={`translate(122 130) scale(${0.7 + 0.3 * st}) translate(-122 -130)`}>
        <polygon points={pts} fill={RED} stroke="#fff" strokeWidth={3} />
        <Label x={122} y={131} size={22} weight={900} color="#fff">
          STOP
        </Label>
      </g>,
    );
  }
  const ar = v(S.arrows);
  if (ar > 0.01) {
    over.push(
      <g key="arrows" opacity={ar}>
        <line x1={88} y1={450} x2={88} y2={230} stroke={PURPLE_LIT} strokeWidth={6} strokeLinecap="round" />
        <path d="M 72 248 L 88 226 L 104 248" fill="none" stroke={PURPLE_LIT} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
        <text x={62} y={340} fontSize={26} fontWeight={700} fontFamily={colors.font.ui} fill={PURPLE_LIT} textAnchor="middle" dominantBaseline="middle" transform="rotate(-90 62 340)">
          build
        </text>
        <line x1={150} y1={230} x2={150} y2={450} stroke={RED} strokeWidth={6} strokeLinecap="round" />
        <path d="M 134 432 L 150 454 L 166 432" fill="none" stroke={RED} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
        <text x={176} y={340} fontSize={26} fontWeight={700} fontFamily={colors.font.ui} fill={RED} textAnchor="middle" dominantBaseline="middle" transform="rotate(90 176 340)">
          teardown
        </text>
      </g>,
    );
  }
  over.push(
    <Label key="never" x={1084} y={388} anchor="start" size={26} color={GREEN} opacity={v(S.never)}>
      its order:
    </Label>,
    <Label key="never2" x={1084} y={420} anchor="start" size={26} color={GREEN} opacity={v(S.never)}>
      automatic
    </Label>,
  );

  // ── line 10: the five ideas ──
  const ideas = S.ideas.map((c) => v(c));
  IDEAS.forEach((txt, i) => {
    const a = ideas[i];
    if (a <= 0.01) return;
    const x = 176 + i * 232;
    const y = 432;
    const dy = (1 - a) * 20;
    const icon =
      i === 0 ? (
        <PullPacket uid={UID} x={x} y={y + dy} r={22} />
      ) : i === 1 ? (
        <Tile x={x} y={y + dy} v={3} s={50} text="" />
      ) : i === 2 ? (
        <RingIcon x={x} y={y + dy} r={24} />
      ) : i === 3 ? (
        <JournalIcon uid={UID} x={x} y={y + dy} s={0.95} />
      ) : (
        <path d={`M ${x - 34} ${y + dy - 18} L ${x - 14} ${y + dy - 18} A 14 14 0 0 1 ${x + 14} ${y + dy - 18} L ${x + 34} ${y + dy - 18} L ${x + 34} ${y + dy + 20} L ${x + 14} ${y + dy + 20} A 14 14 0 0 0 ${x - 14} ${y + dy + 20} L ${x - 34} ${y + dy + 20} Z`} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={3} />
      );
    els.push(
      <g key={`idea${i}`} opacity={a}>
        {icon}
      </g>,
    );
    over.push(
      <Label key={`ideaL${i}`} x={x} y={y + 58 + dy} size={26} color={INK} opacity={a}>
        {txt}
      </Label>,
    );
  });
  const good = v(S.good);
  if (good > 0.01) {
    over.push(
      <Label key="good" x={640} y={58} size={46} weight={800} color={PURPLE_LIT} opacity={good} spacing={1}>
        the good parts
      </Label>,
    );
  }

  return (
    <Camera {...CAMERA_HOME}>
      <CastDefs uid={UID} />
      {els}
      {workers}
      {over}
    </Camera>
  );
}
export const vizScene = () => scene;
