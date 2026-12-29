// almostnode, chapter 3: the code capsule. A bare example module missing its world; a function shell with nine
// parameters closes around it; require reaches a grid of forty shims, fs reaches the memory tree, imports are
// rewritten, listen becomes a row in the bridge map, the doorman passes every request on, and three cages wait below.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BridgeMap,
  Branch,
  CastDefs,
  Check,
  Chip,
  Cross,
  DIM,
  Envelope,
  Example,
  GATE,
  GATE_LIT,
  Gate,
  Hub,
  INK,
  Iframe,
  REQ,
  REQ_LIT,
  SOFT,
  Socket,
  Strike,
  Tile,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  stag,
  win,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'almostnode-3';
const D = voice.duration;
const v = voice;
const VIOLET = '#a78bfa';

// ── the example module ──────────────────────────────────────────────────────
type Kind = 'require' | 'module' | 'filename' | 'process' | 'port' | null;
const CODE: { text: string; kind: Kind }[][] = [
  [{ text: 'const fs = ', kind: null }, { text: 'require', kind: 'require' }, { text: "('fs');", kind: null }],
  [{ text: 'const me = fs.readFileSync(', kind: null }, { text: '__filename', kind: 'filename' }, { text: ');', kind: null }],
  [{ text: 'console.log(', kind: null }, { text: 'process', kind: 'process' }, { text: '.cwd());', kind: null }],
  [{ text: 'module', kind: 'module' }, { text: '.exports = server;', kind: null }],
  [{ text: 'server.listen(', kind: null }, { text: '3000', kind: 'port' }, { text: ');', kind: null }],
];
const HEAD = ['(function($exports, $require, $module,', '  $filename, $dirname, $process, $console,', '  $importMeta, $dynamicImport) {'];
const PARAMS = ['$exports', '$require', '$module', '$filename', '$dirname', '$process', '$console', '$importMeta', '$dynamicImport'];
const CODE_SIZE = 26;
const CW = CODE_SIZE * 0.6;
const HEAD_SIZE = 22;
const CAP_W = 680;
const LINE_Y = (i: number) => 236 + i * 44;
const HEAD_Y = (i: number) => 124 + i * 32;
const PARAM_OF: Record<string, number> = { require: 1, module: 2, filename: 3, process: 5 };

// the forty shims: 5 columns by 8 rows; four have their names written
const GRID = { x: 790, y: 196, w: 78, h: 30, gap: 6, cols: 5 };
const NAMES = ['fs', 'path', 'http', 'events'];
const cellXY = (i: number) => [GRID.x + (i % GRID.cols) * (GRID.w + GRID.gap) + GRID.w / 2, GRID.y + Math.floor(i / GRID.cols) * (GRID.h + GRID.gap) + GRID.h / 2] as const;

// the mini memory tree
const MT: Record<string, [number, number]> = { root: [1000, 302], src: [920, 380], index: [1080, 380], main: [860, 452], app: [920, 452], style: [980, 452] };
const MT_PARENT: Record<string, string> = { src: 'root', index: 'root', main: 'src', app: 'src', style: 'src' };

// line 8: the doorman between the requests and the bridge
const GX = 560;
const GY = 170;
const GH = 240;
const MAP = { x: 820, y: 180, w: 340 };
const ROW_Y = MAP.y + 46 + 4 + 26;

// line 9: three cages
const CAGES = [
  { name: 'sandbox', x: 250, color: REQ_LIT },
  { name: 'worker', x: 640, color: BAD },
  { name: 'main thread', x: 1030, color: BAD },
];

const t = {
  expects: v.on(0, 'expects'),
  require: v.on(0, 'require'),
  module: v.on(0, 'module'),
  filename: v.on(0, 'filename'),
  process: v.on(0, 'process'),
  world: v.on(0, 'a whole world'),
  L1: v.at(1),
  builds: v.on(1, 'builds the world'),
  wrapped: v.on(1, 'wrapped'),
  hands: v.on(1, 'hands it'),
  args: v.on(1, 'arguments'),
  L2: v.at(2),
  calls: v.on(2, 'calls require'),
  L3: v.at(3),
  packages: v.on(3, 'no folder of packages'),
  stdlib: v.on(3, 'no standard library'),
  table: v.on(3, 'table of shims'),
  hand: v.on(3, 'hand-written'),
  forty: v.on(3, 'more than forty'),
  L4: v.at(4),
  fsmod: v.on(4, 'filesystem module'),
  shim: v.on(4, 'the shim you get'),
  wired: v.on(4, 'wired straight'),
  L5: v.at(5),
  modules: v.on(5, 'as modules'),
  pass: v.on(5, 'syntax-tree pass'),
  rewrites: v.on(5, 'rewrites the imports'),
  dynamic: v.on(5, 'even dynamic'),
  serve: v.on(5, 'into calls'),
  L6: v.at(6),
  test: v.on(6, 'real test'),
  listen: v.on(6, 'listen on port'),
  p3000: v.on(6, 'port three thousand'),
  L7: v.at(7),
  socket: v.on(7, 'open a socket'),
  cannot: v.on(7, 'This one cannot'),
  becomes: v.on(7, 'listen quietly'),
  registration: v.on(7, 'registration'),
  portServer: v.on(7, 'The port and the server'),
  bridge: v.on(7, 'bridge'),
  L8: v.at(8),
  note: v.on(8, 'a note goes out'),
  worker: v.on(8, 'service worker'),
  exists: v.on(8, 'port three thousand exists'),
  sends: v.on(8, 'sends every'),
  answers: v.on(8, 'bridge answers'),
  e503: v.on(8, '503'),
  L9: v.at(9),
  question: v.on(9, 'One question left'),
  sandbox: v.on(9, 'cross-origin sandbox'),
  trust: v.on(9, 'for code you'),
  aworker: v.on(9, 'A worker'),
  main: v.on(9, 'main thread'),
  shares: v.on(9, 'shares'),
  refuse: v.on(9, 'Refuse'),
  throws: v.on(9, 'throws'),
  L10: v.at(10),
  notEmu: v.on(10, 'not an emulation'),
  good: v.on(10, 'good enough'),
  tools: v.on(10, 'real tools'),
  where: v.on(9, 'where does code run'),
  next: v.on(10, 'next chapter'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** the capsule's left edge: centred, or moved left to share the stage */
function capX(T: number): number {
  const left = win(T, t.L2 - 0.1, 1.0, ease.move);
  const back = win(T, t.L6 - 0.1, 1.0, ease.move);
  const left2 = win(T, t.cannot, 1.0, ease.move);
  const centre = 640 - CAP_W / 2;
  return lerp(lerp(lerp(centre, 50, left), centre, back), 50, left2);
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const bob = Math.sin(T * 2.2) * 3;

  // ── the capsule ──
  const X0 = capX(T);
  const drift = Math.sin(T * 0.8) * 4;
  const fullOut = 1 - win(T, t.L8, 0.6);
  const shell = win(T, t.builds - 0.1, 1.2, ease.move);
  const headOp = win(T, t.wrapped - 0.2, 0.7);
  const codeIn = win(T, 0, 0.6);
  const exTag = Math.min(win(T, 0.3, 0.5), fullOut);
  const redOf: Record<string, number> = {
    require: win(T, t.require - 0.05, 0.3),
    module: win(T, t.module - 0.05, 0.3),
    filename: win(T, t.filename - 0.05, 0.3),
    process: win(T, t.process - 0.05, 0.3),
  };
  const paramLit = (i: number) => win(T, t.hands - 0.1 + i * 0.24, 0.3);
  const greenOf = (k: string) => paramLit(PARAM_OF[k] ?? 0);
  const noneLbl = span(T, t.world - 0.1, t.L1 + 1.2);
  const reqGlow = blip(T, t.calls - 0.1, 1.4) + blip(T, t.calls + 0.9, 1.2);
  const listenLit = win(T, t.listen - 0.1, 0.4) * (1 - win(T, t.L8, 0.5));
  const portPulse = blip(T, t.p3000 - 0.05, 0.9) + blip(T, t.p3000 + 0.8, 0.9);
  const qMark = span(T, t.test - 0.1, t.L7 + 0.6);
  const serveLit = blip(T, t.serve, 1.6);

  // capsule frame: from a plain card around the code to the full shell
  const top = lerp(204, 92, shell);
  const bot = lerp(LINE_Y(4) + 34, LINE_Y(4) + 76, shell);

  // compact capsule (lines 9-10)
  const compact = win(T, t.question - 0.1, 1.0, ease.move);
  const toMid = win(T, t.notEmu + 0.2, 1.0, ease.move);
  const bigQ = Math.min(win(T, t.where - 0.1, 0.5, ease.pop), 1 - win(T, t.sandbox - 0.2, 0.4));
  const cBox = {
    x: lerp(380, 110, toMid),
    y: lerp(lerp(560, 64, compact), 160, toMid),
    w: lerp(520, 660, toMid),
    h: lerp(116, 160, toMid),
  };
  const throwWob = T > t.refuse && T < t.throws + 0.8 ? Math.sin((T - t.refuse) * 28) * 6 * (1 - clamp01((T - t.throws) / 0.8)) : 0;

  // ── line 2–4: require, the shims, fs ──
  const tokFly = win(T, t.calls + 0.3, 1.0, ease.move);
  const tokIn = win(T, t.table + 0.6, 0.9, ease.move);
  const tokOp = Math.min(win(T, t.calls + 0.3, 0.3), 1 - win(T, t.table + 1.2, 0.3));
  const strike1 = span(T, t.packages - 0.1, t.table - 0.4);
  const strike2 = span(T, t.stdlib - 0.1, t.table - 0.4);
  const gridP = win(T, t.table - 0.05, 1.4, ease.linear);
  const gridOut = 1 - win(T, t.shim, 0.6);
  const fsOut = 1 - win(T, t.L5, 0.5);
  const counter = Math.min(win(T, t.forty - 0.1, 0.5, ease.pop), 1 - win(T, t.L4 + 1.4, 0.4));
  const shimLbl = Math.min(win(T, t.table + 0.2, 0.5), 1 - win(T, t.L4 + 1.4, 0.4));
  const handLbl = Math.min(win(T, t.hand - 0.1, 0.5), 1 - win(T, t.L4 + 1.4, 0.4));
  const fsLit = win(T, t.fsmod - 0.1, 0.4);
  const fsMove = win(T, t.shim - 0.1, 0.9, ease.move);
  const wire = win(T, t.wired - 0.1, 0.8, ease.draw);
  const treeIn = win(T, t.wired + 0.3, 1.0, ease.linear);

  // ── line 5: the rewrite ──
  const rwOut = 1 - win(T, t.L6, 0.5);
  const inputs = Math.min(win(T, t.modules - 0.1, 0.5), rwOut);
  const astIn = Math.min(win(T, t.pass - 0.1, 0.6, ease.pop), rwOut);
  const r1 = win(T, t.rewrites - 0.1, 1.2, ease.move);
  const r2 = win(T, t.dynamic - 0.1, 1.2, ease.move);

  // ── line 7: no socket; listen becomes a row ──
  const sock = span(T, t.socket - 0.1, t.cannot - 0.3);
  const regTok = win(T, t.becomes - 0.05, 1.0, ease.move);
  const regDrop = win(T, t.bridge - 0.05, 0.7, ease.move);
  const regOp = Math.min(win(T, t.becomes - 0.05, 0.3), 1 - win(T, t.bridge + 0.4, 0.3));
  const regLbl = span(T, t.registration - 0.1, t.L8 + 1.0);
  const mapOp = Math.min(win(T, t.bridge - 0.1, 0.5), 1 - win(T, t.L9, 0.5));
  const row3000 = win(T, t.bridge + 0.3, 0.4);

  // ── line 8: the note, and two requests ──
  const gateOp = Math.min(win(T, t.L8, 0.6), 1 - win(T, t.L9, 0.5));
  const noteP = win(T, t.note, 1.2, ease.move);
  const noteOp = span(T, t.note, t.note + 1.3, 0.2, 0.3);
  const pad = Math.min(win(T, t.exists - 0.1, 0.4, ease.pop), gateOp);
  const passLbl = span(T, t.sends + 0.2, t.L9 + 0.2);
  const reqP = win(T, t.sends - 0.1, 2.3, ease.move);
  const reqOp = Math.min(win(T, t.sends - 0.1, 0.3), 1 - win(T, t.L9, 0.5));
  const ok3000 = win(T, t.answers - 0.05, 0.4);
  const bad4000 = win(T, t.e503 - 0.1, 0.4);

  // ── line 9: cages ──
  const cageIn = [t.sandbox, t.aworker, t.main].map((a) => win(T, a - 0.1, 0.7, ease.move));
  const cageOut = win(T, t.notEmu, 0.9, ease.move);
  const trustLbl = win(T, t.trust - 0.1, 0.5) * (1 - cageOut);
  const sameLbl = win(T, t.shares - 0.1, 0.5) * (1 - cageOut);
  const thrown = Math.min(win(T, t.throws - 0.1, 0.4, ease.pop), 1 - win(T, t.L10, 0.4));

  // ── line 10 ──
  const tools = win(T, t.good - 0.1, 1.8, ease.linear);
  const nextBox = win(T, t.next - 0.1, 0.6, ease.move);

  const capOp = Math.min(codeIn, fullOut);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-cap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16221a" />
          <stop offset="1" stopColor="#0f1612" />
        </linearGradient>
      </defs>

      {/* ── the capsule: card, shell, header, code ── */}
      {capOp > 0.01 && (
        <g opacity={capOp} transform={`translate(0 ${drift})`}>
          <rect x={X0 - 6} y={top - 6} width={CAP_W + 12} height={bot - top + 12} rx={28} fill={rgba(REQ_LIT, 0.05 * shell)} />
          <rect x={X0} y={top} width={CAP_W} height={bot - top} rx={24} fill={shell > 0.5 ? `url(#${UID}-cap)` : '#141a22'} stroke={mix('#4a515c', REQ_LIT, shell)} strokeWidth={2 + shell * 2} />
          <path d={`M ${X0 + 28} ${top + 2} L ${X0 + CAP_W - 28} ${top + 2}`} stroke="rgba(255,255,255,0.16)" strokeWidth={2} />
          {headOp > 0.01 &&
            HEAD.map((h, l) => {
              // the line, split around the parameters it holds, each parameter its own coloured span
              const parts: { text: string; param: number }[] = [];
              let rest = h;
              while (rest.length) {
                let best = -1;
                let at = rest.length;
                PARAMS.forEach((p, i) => {
                  const k = rest.search(new RegExp(`\\${p}(?![A-Za-z])`));
                  if (k >= 0 && k < at) {
                    at = k;
                    best = i;
                  }
                });
                if (best < 0) {
                  parts.push({ text: rest, param: -1 });
                  break;
                }
                if (at > 0) parts.push({ text: rest.slice(0, at), param: -1 });
                parts.push({ text: PARAMS[best], param: best });
                rest = rest.slice(at + PARAMS[best].length);
              }
              return (
                <text key={l} x={X0 + 24} y={HEAD_Y(l)} fontSize={HEAD_SIZE} fontFamily={mono} fontWeight={600} fill={DIM} opacity={headOp} dominantBaseline="middle" xmlSpace="preserve">
                  {parts.map((pt, k) => {
                    if (pt.param < 0) return <tspan key={k}>{pt.text}</tspan>;
                    const u = clamp01(paramLit(pt.param) * (1 - 0.5 * win(T, t.L2 + 0.5, 1.0)) + (pt.param === 1 || pt.param === 8 ? serveLit : 0));
                    return (
                      <tspan key={k} fill={mix(DIM, '#b8ffb8', u)} fontWeight={u > 0.3 ? 800 : 600}>
                        {pt.text}
                      </tspan>
                    );
                  })}
                </text>
              );
            })}
          {headOp > 0.01 && (
            <text x={X0 + 24} y={LINE_Y(4) + 46} fontSize={HEAD_SIZE} fontFamily={mono} fontWeight={600} fill={DIM} opacity={headOp} dominantBaseline="middle">
              {'})'}
            </text>
          )}
          {CODE.map((segs, l) => {
            const y = LINE_Y(l);
            const lineLit = l === 4 ? listenLit : 0;
            return (
              <g key={l}>
                {lineLit > 0.01 && <rect x={X0 + 12} y={y - 20} width={CAP_W - 24} height={40} rx={8} fill={rgba(GATE, 0.16 * lineLit)} stroke={rgba(GATE_LIT, 0.6 * lineLit)} strokeWidth={1.5} />}
                {l === 0 && reqGlow > 0.01 && <rect x={X0 + 12} y={y - 20} width={CAP_W - 24} height={40} rx={8} fill={rgba(REQ_LIT, 0.14 * clamp01(reqGlow))} />}
                <text x={X0 + 36} y={y} fontSize={CODE_SIZE} fontFamily={mono} fontWeight={600} fill={INK} dominantBaseline="middle" xmlSpace="preserve">
                  {segs.map((sg, k) => {
                    let fill = INK;
                    let under = false;
                    let weight = 600;
                    if (sg.kind && sg.kind !== 'port') {
                      const red = redOf[sg.kind];
                      const green = greenOf(sg.kind);
                      fill = mix(mix(INK, BAD, red), REQ_LIT, green);
                      under = Math.max(red, green) > 0.5;
                      if (under) weight = 800;
                      if (sg.kind === 'require' && reqGlow > 0.01) fill = mix(fill, '#eaffea', clamp01(reqGlow));
                    }
                    if (sg.kind === 'port') {
                      const u = Math.max(listenLit, clamp01(portPulse));
                      fill = mix(INK, GATE_LIT, u);
                      if (u > 0.3) weight = 800;
                    }
                    return (
                      <tspan key={k} fill={fill} fontWeight={weight} textDecoration={under ? 'underline' : undefined}>
                        {sg.text}
                      </tspan>
                    );
                  })}
                </text>
              </g>
            );
          })}
          {qMark > 0.01 && (
            <Txt x={X0 + CAP_W - 70} y={LINE_Y(4) - 2 - bob} size={56} color={GATE_LIT} weight={800} opacity={qMark}>
              ?
            </Txt>
          )}
        </g>
      )}
      <Example x={X0 + CAP_W} y={top - 26} anchor="end" opacity={exTag} />
      <Txt x={640} y={530} size={30} color={BAD} weight={700} opacity={noneLbl}>
        none of these exist in a browser
      </Txt>

      {/* ── line 2–3: the require token, what isn't there, and the table of shims ── */}
      {tokOp > 0.01 && (() => {
        const sx = X0 + 36 + 11 * CW + 3.5 * CW;
        const sy = LINE_Y(0);
        let x = lerp(sx, 1000, tokFly);
        let y = lerp(sy, 360, tokFly);
        const [fx, fy] = cellXY(0);
        x = lerp(x, fx, tokIn);
        y = lerp(y, fy, tokIn);
        return <Envelope x={x} y={y + bob * (1 - tokIn)} label="require('fs')" size={24} uid={UID} opacity={tokOp} scale={lerp(lerp(0.85, 1, tokFly), 0.75, tokIn)} />;
      })()}
      <g opacity={strike1}>
        <Txt x={1000} y={190} size={34} color={SOFT} weight={600}>packages on disk</Txt>
        <Strike x1={860} x2={1140} y={192} u={win(T, t.packages + 0.5, 0.5, ease.draw)} />
      </g>
      <g opacity={strike2}>
        <Txt x={1000} y={256} size={34} color={SOFT} weight={600}>standard library</Txt>
        <Strike x1={866} x2={1134} y={258} u={win(T, t.stdlib + 0.6, 0.5, ease.draw)} />
      </g>
      {gridP > 0.01 &&
        Array.from({ length: 40 }, (_, i) => {
          const u = stag(gridP, i, 40, 6);
          if (u <= 0.01) return null;
          const isFs = i === 0;
          const op = isFs ? Math.min(u, fsOut) : Math.min(u, gridOut);
          if (op <= 0.01) return null;
          let [x, y] = cellXY(i);
          let sc = 1;
          if (isFs) {
            x = lerp(x, 860, fsMove);
            y = lerp(y, 178, fsMove);
            sc = lerp(1, 1.5, fsMove);
          }
          const w = GRID.w * sc;
          const h = GRID.h * sc;
          const lit = isFs ? fsLit : 0;
          return (
            <g key={i} opacity={op} transform={`translate(0 ${(1 - u) * 10})`}>
              <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={6} fill={mix('#1d1a2e', '#2a4a2a', lit)} stroke={mix(VIOLET, REQ_LIT, lit)} strokeWidth={1.5 + lit * 1.5} strokeOpacity={0.85} />
              {i < NAMES.length ? (
                <Txt x={x} y={y + 1} size={20 * sc} color="#ffffff" font={mono} weight={700}>
                  {NAMES[i]}
                </Txt>
              ) : (
                <rect x={x - w * 0.28} y={y - 2} width={w * (0.3 + ((i * 37) % 5) * 0.06)} height={4} rx={2} fill={rgba(VIOLET, 0.55)} />
              )}
            </g>
          );
        })}
      <Txt x={850} y={128} size={80} color="#ffffff" weight={800} opacity={counter}>
        40+
      </Txt>
      <Txt x={930} y={112} size={28} color={VIOLET} weight={700} anchor="start" opacity={shimLbl}>
        shimmed modules
      </Txt>
      <Txt x={930} y={146} size={24} color={SOFT} weight={500} anchor="start" opacity={handLbl}>
        = hand-written stand-ins
      </Txt>

      {/* ── line 4: fs, wired into the memory tree ── */}
      <Txt x={960} y={178} size={28} color={REQ_LIT} weight={700} anchor="start" opacity={Math.min(win(T, t.shim, 0.5), fsOut)}>
        fs shim
      </Txt>
      {wire > 0.01 && fsOut > 0.01 && (
        <g opacity={fsOut}>
          <line x1={860} y1={200} x2={lerp(860, MT.root[0], wire)} y2={lerp(200, MT.root[1] - 26, wire)} stroke={REQ_LIT} strokeWidth={6} strokeLinecap="round" />
          <Chip x={930} y={248} text="readFile → vfs.readFileSync" size={22} rim={REQ_LIT} opacity={win(T, t.wired + 0.4, 0.5)} />
        </g>
      )}
      {treeIn > 0.01 && fsOut > 0.01 && (
        <g opacity={fsOut}>
          {Object.entries(MT_PARENT).map(([id, p], i) => (
            <Branch key={id} a={MT[p]} b={MT[id]} u={stag(treeIn, i + 1, 6, 1.5)} />
          ))}
          <Hub x={MT.root[0]} y={MT.root[1]} r={24 * ease.pop(stag(treeIn, 0, 6, 1.5))} uid={UID} lit={blip(T, t.wired + 0.9, 1)} />
          <Hub x={MT.src[0]} y={MT.src[1]} r={21 * ease.pop(stag(treeIn, 1, 6, 1.5))} uid={UID} />
          {(['index', 'main', 'app', 'style'] as const).map((id, i) => (
            <Tile key={id} x={MT[id][0]} y={MT[id][1]} s={34 * ease.pop(stag(treeIn, i + 2, 6, 1.5))} uid={UID} />
          ))}
          <Txt x={1110} y={446} size={26} color={INK} weight={600} opacity={win(T, t.wired + 1.0, 0.5)}>
            memory tree
          </Txt>
        </g>
      )}

      {/* ── line 5: import → require through a syntax tree ── */}
      {inputs > 0.01 && (
        <g>
          {[
            { from: "import x from 'y'", to: "require('y')", p: r1, y0: 150, y1: 410 },
            { from: "import('z')", to: "__dynamicImport('z')", p: r2, y0: 196, y1: 456 },
          ].map((row, i) => {
            const pin = clamp01(row.p * 2);
            const pout = clamp01(row.p * 2 - 1);
            const y = row.p < 0.5 ? lerp(row.y0, 300, ease.move(pin)) : lerp(300, row.y1, ease.move(pout));
            const text = row.p < 0.5 ? row.from : row.to;
            const op = row.p < 0.5 ? 1 - pin * 0.7 : 0.3 + pout * 0.7;
            return (
              <Txt key={i} x={1040} y={y} size={26} color={row.p < 0.5 ? SOFT : REQ_LIT} font={mono} weight={700} opacity={inputs * op}>
                {text}
              </Txt>
            );
          })}
        </g>
      )}
      {astIn > 0.01 && (
        <g opacity={astIn}>
          {(
            [
              [1040, 266, 990, 300],
              [1040, 266, 1090, 300],
              [990, 300, 960, 334],
              [990, 300, 1020, 334],
              [1090, 300, 1110, 334],
            ] as const
          ).map(([a, b, c, d], i) => (
            <line key={i} x1={a} y1={b} x2={c} y2={d} stroke={VIOLET} strokeWidth={3} />
          ))}
          {(
            [
              [1040, 266],
              [990, 300],
              [1090, 300],
              [960, 334],
              [1020, 334],
              [1110, 334],
            ] as const
          ).map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === 0 ? 11 : 8} fill={VIOLET} stroke="#e4dcff" strokeWidth={1.5} opacity={0.6 + 0.4 * Math.sin(T * 2 + i)} />
          ))}
          <Txt x={760} y={292} size={30} color={VIOLET} weight={700} anchor="start">
            syntax tree
          </Txt>
          <Txt x={760} y={326} size={22} color={SOFT} weight={500} anchor="start">
            code as nested parts
          </Txt>
        </g>
      )}

      {/* ── line 7: no socket; listen = register ── */}
      <g opacity={sock}>
        <Socket x={1080} y={LINE_Y(4) - 6} s={0.8} color={SOFT} />
        <Cross x={1080} y={LINE_Y(4) - 6} s={1.6} u={win(T, t.socket + 0.4, 0.4)} />
        <Txt x={1080} y={LINE_Y(4) + 48} size={26} color={INK}>
          no socket
        </Txt>
      </g>
      {regOp > 0.01 && (() => {
        const sx = 50 + 36 + 16 * CW;
        let x = lerp(sx, 990, regTok);
        let y = lerp(LINE_Y(4), 340, regTok);
        x = lerp(x, MAP.x + MAP.w / 2, regDrop);
        y = lerp(y, ROW_Y, regDrop);
        return <Envelope x={x} y={y + bob * (1 - regDrop)} label="3000 → server" size={24} uid={UID} opacity={regOp} scale={lerp(0.85, 1, regTok)} />;
      })()}
      <Txt x={990} y={410} size={30} color={INK} weight={700} opacity={regLbl}>
        listen = register
      </Txt>
      <Txt x={MAP.x + MAP.w / 2} y={MAP.y - 26} size={26} color={REQ_LIT} weight={600} opacity={mapOp}>
        server bridge
      </Txt>
      <BridgeMap
        x={MAP.x}
        y={MAP.y}
        w={MAP.w}
        opacity={mapOp}
        rows={[{ port: '3000', server: 'server', op: row3000, lit: blip(T, t.bridge + 0.4, 1.2) + ok3000 * (1 - win(T, t.answers + 1.5, 0.6)) * 0.8 }]}
      />

      {/* ── line 8: the doorman is told, and passes every request on ── */}
      <Gate x={GX} y={GY} h={GH} w={140} uid={UID} opacity={gateOp} lit={0.2 + 0.1 * Math.sin(T * 1.4) + blip(T, t.note + 1.2, 1) + blip(T, t.sends + 0.9, 1.2)} />
      <Txt x={GX} y={GY + GH + 36} size={28} color={GATE_LIT} weight={700} opacity={gateOp}>
        service worker
      </Txt>
      {noteOp > 0.01 && (() => {
        const x = lerp(MAP.x, GX + 120, noteP);
        const y = lerp(ROW_Y, GY + 20, noteP) - Math.sin(noteP * Math.PI) * 50;
        return <Chip x={x} y={y} text="port 3000 exists" size={22} font={mono} rim={GATE_LIT} color={GATE_LIT} fill="#2a1f08" opacity={noteOp} />;
      })()}
      {pad > 0.01 && (
        <g opacity={pad}>
          <rect x={GX + 62} y={GY - 36} width={92} height={44} rx={8} fill="#2a1f08" stroke={GATE_LIT} strokeWidth={2} />
          <Txt x={GX + 108} y={GY - 13} size={26} color={GATE_LIT} font={mono} weight={800}>
            3000
          </Txt>
        </g>
      )}
      <Txt x={GX - 40} y={GY - 50} size={28} color={INK} weight={700} anchor="end" opacity={passLbl}>
        every virtual request goes on
      </Txt>
      {reqOp > 0.01 &&
        [
          { label: 'GET …/3000/', y: ROW_Y, from: 250, to: MAP.x - 125, d: 0 },
          { label: 'GET …/4000/', y: 356, from: 360, to: 1010, d: 0.25 },
        ].map((r, i) => {
          const p = clamp01((reqP - r.d * 0.3) / (1 - r.d * 0.3));
          const x = p < 0.45 ? lerp(r.from, GX, ease.move(p / 0.45)) : lerp(GX, r.to, ease.move((p - 0.45) / 0.55));
          const fade = i === 0 ? 1 - win(T, t.answers - 0.1, 0.35) : 1;
          const bad = i === 1 ? bad4000 : 0;
          return (
            <g key={i}>
              <Envelope x={x} y={r.y + bob} label={bad > 0.5 ? '503 · no server' : r.label} size={24} uid={UID} opacity={reqOp * fade} tint={bad > 0.01 ? mix(REQ, '#b8324a', bad) : undefined} glow={blip(T, t.e503, 0.8) * (i === 1 ? 1 : 0)} />
              {i === 1 && <Example x={x} y={r.y + 46} opacity={reqOp}>port 4000: an example</Example>}
            </g>
          );
        })}
      <Check x={MAP.x + MAP.w - 30} y={ROW_Y} s={1.1} u={win(T, t.answers + 0.2, 0.4)} opacity={1 - win(T, t.L9, 0.5)} />

      <Iframe x={70} y={150} w={210} h={170} opacity={gateOp} paint={0.4} />

      {/* ── line 9: where code runs ── */}
      {cageOut < 1 &&
        CAGES.map((c, i) => {
          const u = cageIn[i];
          if (u <= 0.01) return null;
          const y0 = 250 + (1 - u) * -60 + cageOut * 200;
          const w = 300;
          const h = 170;
          return (
            <g key={c.name} opacity={u * (1 - cageOut)}>
              <rect x={c.x - w / 2} y={y0} width={w} height={h} rx={18} fill={rgba(c.color, 0.08)} stroke={c.color} strokeWidth={3} />
              {Array.from({ length: 7 }, (_, k) => (
                <line key={k} x1={c.x - w / 2 + (k + 1) * (w / 8)} y1={y0 + 4} x2={c.x - w / 2 + (k + 1) * (w / 8)} y2={y0 + h - 4} stroke={rgba(c.color, 0.55)} strokeWidth={4} />
              ))}
              <rect x={c.x - 110} y={y0 + h / 2 - 26} width={220} height={52} rx={14} fill="#10141a" stroke={rgba(c.color, 0.8)} strokeWidth={2} />
              <Txt x={c.x} y={y0 + h / 2 + 1} size={30} color="#ffffff" weight={800}>
                {c.name}
              </Txt>
            </g>
          );
        })}
      <Txt x={250} y={460} size={28} color={REQ_LIT} weight={700} opacity={trustLbl}>
        for untrusted code
      </Txt>
      <Txt x={250} y={496} size={22} color={SOFT} weight={500} opacity={trustLbl}>
        network requests still get out
      </Txt>
      {sameLbl > 0.01 && (
        <g opacity={sameLbl}>
          <path d="M 500 446 L 500 456 L 1170 456 L 1170 446" fill="none" stroke={BAD} strokeWidth={3} />
          <Txt x={835} y={488} size={28} color={BAD} weight={700}>
            same origin as the page: trusted only
          </Txt>
        </g>
      )}

      {/* the compact capsule */}
      {compact > 0.01 && (
        <g opacity={compact} transform={`translate(${throwWob} 0)`}>
          <rect x={cBox.x} y={cBox.y} width={cBox.w} height={cBox.h} rx={22} fill={`url(#${UID}-cap)`} stroke={mix(REQ_LIT, BAD, thrown)} strokeWidth={4} />
          <Txt x={cBox.x + cBox.w / 2} y={cBox.y + cBox.h / 2 - lerp(16, 22, toMid)} size={lerp(26, 32, toMid)} color={DIM} font={mono} weight={600}>
            {'(function(…) {'}
          </Txt>
          <Txt x={cBox.x + cBox.w / 2} y={cBox.y + cBox.h / 2 + lerp(20, 26, toMid)} size={lerp(26, 34, toMid)} color={INK} font={mono} weight={700}>
            {'your code })'}
          </Txt>
        </g>
      )}
      <Txt x={640} y={360} size={150} color={GATE_LIT} weight={800} opacity={bigQ}>
        ?
      </Txt>
      {thrown > 0.01 && (
        <g opacity={thrown} transform={`translate(${cBox.x + cBox.w + 120} ${cBox.y + cBox.h / 2}) rotate(-6) scale(${lerp(1.3, 1, thrown)})`}>
          <rect x={-130} y={-30} width={260} height={60} rx={12} fill="rgba(251,113,133,0.15)" stroke={BAD} strokeWidth={3} />
          <Txt x={0} y={1} size={28} color={BAD} weight={800}>
            no choice → throws
          </Txt>
        </g>
      )}

      {/* ── line 10: real tools fall for it ── */}
      {tools > 0.01 &&
        ['vitest', 'eslint', 'tsc'].map((name, i) => {
          const u = stag(tools, i, 3, 1.2);
          if (u <= 0.01) return null;
          const x = 230 + i * 210;
          const y = lerp(470, 410, ease.move(u));
          return (
            <g key={name} opacity={u}>
              <rect x={x - 90} y={y - 30} width={180} height={60} rx={30} fill={rgba(REQ, 0.35)} stroke={REQ_LIT} strokeWidth={2.5} />
              <Txt x={x - 12} y={y + 1} size={30} color="#ffffff" font={mono} weight={700}>
                {name}
              </Txt>
              <Check x={x + 58} y={y} s={0.8} u={clamp01(u * 1.5 - 0.5)} color="#d7ffd7" />
            </g>
          );
        })}
      {nextBox > 0.01 && (
        <g opacity={nextBox} transform={`translate(${lerp(80, 0, nextBox)} 0)`}>
          <rect x={860} y={196} width={360} height={210} rx={20} fill="#141920" stroke={rgba(REQ_LIT, 0.7)} strokeWidth={2.5} strokeDasharray="12 8" />
          <Txt x={1040} y={236} size={26} color={DIM} weight={600}>
            next
          </Txt>
          <Txt x={1040} y={284} size={30} color="#ffffff" weight={700}>
            the project's own
          </Txt>
          <Txt x={1040} y={324} size={30} color="#ffffff" weight={700}>
            dev server
          </Txt>
          <Txt x={1040} y={370} size={22} color={SOFT} weight={500}>
            esbuild-wasm, not Vite itself
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
