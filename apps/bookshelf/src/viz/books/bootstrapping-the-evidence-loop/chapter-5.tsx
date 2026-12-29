// Bootstrapping the Evidence Loop, chapter 5: one big net of journeys. A ticket lights one cell, each later ticket
// earns one more, and an epic widens the whole net: a fresh exploration adds cells past its edge, the missing
// "run all" is shown missing, the queue picks only eligible cells, the epic driver sweeps every cell, and the
// critic takes the gate. The net ends larger than it began.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  CastDefs,
  Check,
  Critic,
  Cross,
  DIM,
  Digest,
  GREEN,
  GREEN_LIT,
  Glow,
  INK,
  P,
  Pin,
  RED,
  RED_LIT,
  SKY,
  SKY_LIT,
  Scout,
  Stamp,
  TEAL,
  TEAL_LIT,
  Tape,
  Thread,
  Txt,
  VIOLET,
  VIOLET_LIT,
  WHITE,
  back,
  bump,
  clamp,
  easeOut,
  lerp,
  mixHex,
  quad,
  ramp,
  span,
} from './cast';
import recording from './chapter-5.voice.json';

const v = voiceTrack(recording);
const D = v.duration;

const K = {
  // 0
  ticket: v.on(0, 'ticket'),
  narrow: v.on(0, 'narrow journey'),
  head: v.on(0, 'exact head'),
  rec: v.on(0, 'one recording'),
  critic0: v.on(0, 'critic'),
  l0end: v.end(0),
  // 1
  next: v.on(1, 'next ticket'),
  names: [v.on(1, 'Sign in'), v.on(1, 'send'), v.on(1, 'edit'), v.on(1, 'mention'), v.on(1, 'cancel'), v.on(1, 'private channel')],
  catalog: v.on(1, 'catalog grows'),
  l1end: v.end(1),
  // 2
  epic: v.on(2, 'epic'),
  duty: v.on(2, 'duty'),
  pieces: v.on(2, 'pieces'),
  passAlone: v.on(2, 'pass alone'),
  fail: v.on(2, 'fail when they meet'),
  widen: v.on(2, 'widen the net'),
  l2end: v.end(2),
  // 3
  first: v.at(3),
  fresh: v.on(3, 'fresh exploration'),
  epicHead: v.on(3, 'exact epic head'),
  beyond: v.on(3, 'reaches beyond'),
  reconnect: v.on(3, 'reconnect'),
  audit: v.on(3, 'audit'),
  refreshes: v.on(3, 'refreshes'),
  l3end: v.end(3),
  // 4
  l4: v.at(4),
  missing: v.on(4, 'missing shortcut'),
  noPublic: v.on(4, 'no public'),
  tool: v.on(4, 'tool today'),
  force: v.on(4, 'does not force'),
  l4end: v.end(4),
  // 5
  l5: v.at(5),
  queue: v.on(5, 'ordinary queue'),
  never: v.on(5, 'never run'),
  repaired: v.on(5, 'repaired after a bug'),
  infra: v.on(5, 'infrastructure failure'),
  skipped: v.on(5, 'intentionally skipped'),
  l5end: v.end(5),
  // 6
  l6: v.at(6),
  list: v.on(6, 'list every standing journey'),
  retrigger: v.on(6, 'retrigger every one'),
  pin: v.on(6, 'pin them'),
  wait: v.on(6, 'and wait'),
  future: v.on(6, 'future suite endpoint'),
  l6end: v.end(6),
  // 7
  l7: v.at(7),
  terminal: v.on(7, 'terminal state'),
  recId: v.on(7, 'recording identifier'),
  digest: v.on(7, 'final digest'),
  rebuild: v.on(7, 'rebuild'),
  sameHead: v.on(7, 'same head'),
  l7end: v.end(7),
  // 8
  l8: v.at(8),
  critic8: v.on(8, 'critic'),
  gate: v.on(8, 'gate'),
  recordings: v.on(8, 'recordings'),
  digests: v.on(8, 'stream digests'),
  attacks: v.on(8, 'independent attacks'),
  l8end: v.end(8),
  // 9
  l9: v.at(9),
  refutation: v.on(9, 'refutation'),
  point: v.on(9, 'recording point'),
  offset: v.on(9, 'event offset'),
  journey: v.on(9, 'failing journey'),
  verification: v.on(9, 'Verification'),
  larger: v.on(9, 'larger catalog'),
  l9end: v.end(9),
  // 10
  ends: [v.on(10, 'Initialize'), v.on(10, 'Explore'), v.on(10, 'Regress'), v.on(10, 'Criticize')],
};

// ---------------------------------------------------------------------------
// The net: flat-topped hexagons, one per journey
// ---------------------------------------------------------------------------
const G = { x: 480, y: 310 };
const HR = 40;
const S3 = Math.sqrt(3);
const hexXY = (q: number, r: number) => ({ x: G.x + 1.5 * HR * q, y: G.y + S3 * HR * (r + q / 2) });
const hexPath = (rad: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    pts.push(`${(Math.cos(a) * rad).toFixed(2)},${(Math.sin(a) * rad).toFixed(2)}`);
  }
  return `M ${pts.join(' L ')} Z`;
};
const HEX = hexPath(HR - 3);
const HEX_SMALL = hexPath(12);

interface Cell {
  q: number;
  r: number;
  x: number;
  y: number;
  ring: number;
  born: number;
  name?: string;
  /** turns green when the epic's pieces "pass alone" */
  greenAt: number;
  /** amber again: a new version, or never run */
  amberAt: number;
  /** green again when the driver's wave passes */
  regreenAt: number;
  v2: boolean;
  scaffold: boolean;
}

const KEY = (q: number, r: number) => `${q},${r}`;
const coordsAt = (n: number) => {
  const out: { q: number; r: number }[] = [];
  for (let q = -n; q <= n; q++)
    for (let r = -n; r <= n; r++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) === n) out.push({ q, r });
  // clockwise from the top
  const ang = (c: { q: number; r: number }) => {
    const p = hexXY(c.q, c.r);
    const a = Math.atan2(p.x - G.x, -(p.y - G.y));
    return a < -1e-6 ? a + Math.PI * 2 : a;
  };
  return out.sort((a, b) => ang(a) - ang(b));
};
const NAMES = ['sign in', 'send', 'edit', 'mention', 'cancel', 'private'];
const V2 = new Set([KEY(1, -1), KEY(-1, 1), KEY(0, -2)]);
const NEW3 = [KEY(3, -3), KEY(3, -2), KEY(3, -1)];
// the driver's wave sweeps left to right
const WAVE_X0 = 280;
const WAVE_X1 = 720;
const WAVE_DUR = 1.6;
const waveTime = (x: number) => K.retrigger + ((x - WAVE_X0) / (WAVE_X1 - WAVE_X0)) * WAVE_DUR;

const CELLS: Cell[] = (() => {
  const cells: Cell[] = [];
  const add = (q: number, r: number, ring: number, born: number, extra: Partial<Cell> = {}) => {
    const p = hexXY(q, r);
    cells.push({ q, r, x: p.x, y: p.y, ring, born, greenAt: Infinity, amberAt: Infinity, regreenAt: Infinity, v2: false, scaffold: ring <= 2, ...extra });
  };
  add(0, 0, 0, K.narrow, { greenAt: K.passAlone + 0.2 });
  coordsAt(1).forEach((c, i) => add(c.q, c.r, 1, K.names[i], { name: NAMES[i], greenAt: K.passAlone + 0.25 + i * 0.05 }));
  coordsAt(2).forEach((c, i) => add(c.q, c.r, 2, K.passAlone + i * 0.07, { greenAt: K.passAlone + i * 0.07 }));
  coordsAt(3).forEach((c, i) => {
    const k = NEW3.indexOf(KEY(c.q, c.r));
    if (k >= 0) add(c.q, c.r, 3, k === 0 ? K.beyond + 0.6 : k === 1 ? K.reconnect : K.audit, { amberAt: 0, greenAt: Infinity });
    else add(c.q, c.r, 3, K.larger + i * 0.05, { greenAt: 0 });
  });
  for (const c of cells) {
    if (V2.has(KEY(c.q, c.r))) {
      c.v2 = true;
      c.amberAt = K.refreshes + [...V2].indexOf(KEY(c.q, c.r)) * 0.3;
    }
    if (c.amberAt < Infinity) c.regreenAt = waveTime(c.x) + 0.2;
  }
  return cells;
})();
const cellAt = (q: number, r: number) => CELLS.find((c) => c.q === q && c.r === r) as Cell;
const C0 = cellAt(0, 0);
const CRACK_A = cellAt(1, 0); // "edit"
const CRACK_B = cellAt(2, -1);
const RECONNECT = cellAt(3, -2);
const AUDIT = cellAt(3, -1);
const INFRA = cellAt(-1, 2);

// The rest of the stage
const TICKET = { x: 236, y: 320 };
const EPIC_R = 215;
const BIG_R = 270;
const EPIC_HEAD = { x: G.x + Math.cos(-Math.PI / 3) * EPIC_R, y: G.y + Math.sin(-Math.PI / 3) * EPIC_R };
const BTN = { x: 880, y: 122 };
const LANE = { x: 790, y: 152, w: 270, h: 268 };
const LIST = { x: 66, y: 156, w: 166, h: 300, row: 30 };
const GATE = { x: 1110, y: 270, r: 70 };
const DIG = { x: 770, y: 200, pitch: 70 };
const CARD = { x: 985, y: 352, w: 250, h: 152 };
const ENDS = { x: 850, y: 170, pitch: 80 };

const CAM0: CameraState = { x: 480, y: 320, k: 1.45 };
const CAM1: CameraState = { x: 480, y: 320, k: 1.3 };
const CAM2: CameraState = { x: 560, y: 320, k: 1.15 };
const CAM_END: CameraState = { x: 600, y: 340, k: 0.86 };

function buildScene() {
  const tl = new Timeline();
  v.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAM0, cameraInterp);
  tl.tween(cam, CAM1, { at: K.next - 0.2, dur: 1.6, ease: ease.move });
  tl.tween(cam, CAM2, { at: K.duty - 0.3, dur: 1.8, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: K.l4 - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAM_END, { at: K.verification + 0.6, dur: 1.6, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// the scout's path in line 3, from the epic's head out past the net's right edge
const SCOUT_PATH = [EPIC_HEAD, { x: 690, y: 150 }, { x: 724, y: 232 }, { x: 716, y: 318 }, { x: 700, y: 400 }];
function scoutAt(u: number) {
  const n = SCOUT_PATH.length - 1;
  const f = clamp(u) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const a = SCOUT_PATH[i];
  const b = SCOUT_PATH[i + 1];
  const k = f - i;
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const cam = s.get(scene.cam);
  const under: ReactNode[] = [];
  const nodes: ReactNode[] = [];
  const over: ReactNode[] = [];

  // ===== the epic outline and, at the end, the bigger ring =====
  const epicU = ramp(t, K.widen - 0.2, 1.0, easeOut);
  if (epicU > 0.01) {
    const r = lerp(150, EPIC_R, epicU);
    const fade = 1 - ramp(t, K.larger + 0.6, 0.8) * 0.55;
    const labelOut = ramp(t, K.verification, 0.5);
    under.push(
      <g key="epic" opacity={epicU * fade}>
        <circle cx={G.x} cy={G.y} r={r} fill="none" stroke={WHITE} strokeWidth={3} strokeDasharray="10 10" strokeDashoffset={-t * 8} opacity={0.75} />
        <Txt x={G.x - 158} y={G.y - 150} size={28} anchor="end" color={WHITE} weight={800} opacity={1 - labelOut}>
          epic
        </Txt>
      </g>,
    );
  }
  const bigU = ramp(t, K.larger, 1.3, ease.draw);
  if (bigU > 0.01) {
    const c = 2 * Math.PI * BIG_R;
    under.push(
      <g key="big">
        <Glow x={G.x} y={G.y} r={BIG_R + 40} color={GREEN} opacity={0.18 * bigU} />
        <circle cx={G.x} cy={G.y} r={BIG_R} fill="none" stroke={GREEN_LIT} strokeWidth={5} strokeDasharray={`${c * bigU} ${c}`} transform={`rotate(-90 ${G.x} ${G.y})`} strokeLinecap="round" />
      </g>,
    );
  }

  // ===== the cells =====
  const outline = ramp(t, 0, 0.9);
  const namesOp = ramp(t, 0, 0.1) * (1 - ramp(t, K.duty - 0.6, 0.5));
  const dimGreen = span(t, K.force, K.l5end + 0.2, 0.5);
  const crack = ramp(t, K.fail, 0.6) * (1 - ramp(t, K.first, 0.6));
  const regressGlow = bump(ramp(t, K.ends[2] - 0.1, 1.4));
  const pinsOut = ramp(t, K.l7, 0.5);
  const ringsOut = ramp(t, K.verification, 0.6);
  const v2Out = ramp(t, K.l9, 0.5);
  for (const c of CELLS) {
    const born = ramp(t, c.born, 0.5, back);
    if (!c.scaffold && born <= 0.01) continue;
    const greenU = c.greenAt === 0 ? 1 : ramp(t, c.greenAt, 0.5);
    const amberU = c.amberAt === 0 ? 1 : ramp(t, c.amberAt, 0.4);
    const regreen = ramp(t, c.regreenAt, 0.4);
    const ver = ramp(t, K.verification + 0.2, 0.6);
    let g = greenU * (1 - amberU) + regreen;
    if (c.amberAt === 0) g = Math.max(regreen, ver);
    g = clamp(g);
    const lit = clamp(born);
    const isCrack = c === CRACK_A || c === CRACK_B;
    const shim = 0.86 + 0.14 * Math.sin(t * 1.3 + c.x * 0.02 + c.y * 0.013);
    const flash = bump(clamp((t - waveTime(c.x)) / 0.7));
    const neverRun = c.amberAt === 0 ? 1 - g : 0;
    const strokeC = isCrack && crack > 0.01 ? mixHex(mixHex(AMBER_LIT, GREEN_LIT, g), RED_LIT, crack) : mixHex(AMBER_LIT, GREEN_LIT, g);
    const fillC = mixHex('#0f172a', mixHex(AMBER, GREEN, g), (neverRun > 0.5 ? 0.12 : 0.3) * shim * (1 - dimGreen * g * 0.5) + flash * 0.3 + regressGlow * g * 0.25);
    let dx = 0;
    let dy = 0;
    if (isCrack && crack > 0.01) {
      const o = c === CRACK_A ? CRACK_B : CRACK_A;
      const L = Math.hypot(o.x - c.x, o.y - c.y);
      dx = ((o.x - c.x) / L) * 4 * crack;
      dy = ((o.y - c.y) / L) * 4 * crack;
    }
    const sc = c.scaffold && born <= 0.01 ? 1 : lerp(0.55, 1, born);
    nodes.push(
      <g key={`c${c.q},${c.r}`} transform={`translate(${c.x + dx} ${c.y + dy}) scale(${sc})`}>
        {c.scaffold && <path d={HEX} fill="none" stroke="#334155" strokeWidth={2} opacity={outline * (1 - lit)} />}
        {lit > 0.01 && (
          <path d={HEX} fill={fillC} stroke={strokeC} strokeWidth={flash > 0.05 ? 3 + flash * 2 : 2.6} strokeDasharray={neverRun > 0.5 ? '7 6' : undefined} opacity={lit * (1 - dimGreen * g * 0.35)} />
        )}
        {c.name && lit > 0.01 && (
          <g opacity={namesOp * lit}>
            {c.name === 'private' && <Padlock x={0} y={-12} />}
            <Txt x={0} y={c.name === 'private' ? 20 : 6} size={17} color={WHITE} weight={700} halo={false}>
              {c.name}
            </Txt>
          </g>
        )}
        {c.v2 && amberU > 0.01 && (
          <Txt x={0} y={8} size={22} color="#fef3c7" weight={800} halo={false} opacity={amberU * (1 - v2Out)}>
            v2
          </Txt>
        )}
      </g>,
    );
    // line 6: the same pin lands on every cell
    const pinT = waveTime(c.x) + (K.pin - K.retrigger);
    const pinU = c.born < K.pin ? ramp(t, pinT, 0.4, back) * (1 - pinsOut) : 0;
    if (pinU > 0.01) nodes.push(<Pin key={`pn${c.q},${c.r}`} x={c.x + 14} y={c.y - 4 - (1 - pinU) * 30} s={0.5} color={WHITE} opacity={clamp(pinU * 2)} />);
    // line 7: each run reaches a terminal state and carries a recording id
    const ringU = c.born < K.terminal ? ramp(t, K.terminal + (c.x - WAVE_X0) / 600, 0.7, ease.draw) * (1 - ringsOut) : 0;
    if (ringU > 0.01) {
      const circ = 2 * Math.PI * 22;
      nodes.push(<circle key={`rg${c.q},${c.r}`} cx={c.x} cy={c.y} r={22} fill="none" stroke={GREEN_LIT} strokeWidth={3} strokeDasharray={`${circ * ringU} ${circ}`} transform={`rotate(-90 ${c.x} ${c.y})`} opacity={1 - ringsOut} />);
    }
    const tagU = c.born < K.recId ? ramp(t, K.recId + (c.x - WAVE_X0) / 600, 0.4, back) * (1 - ringsOut) : 0;
    if (tagU > 0.01) nodes.push(<rect key={`tg${c.q},${c.r}`} x={c.x - 9} y={c.y + 24} width={18 * tagU} height={8} rx={2} fill={TEAL_LIT} opacity={clamp(tagU * 2)} />);
  }
  // the crack where two green pieces meet
  if (crack > 0.01) {
    const mx = (CRACK_A.x + CRACK_B.x) / 2;
    const my = (CRACK_A.y + CRACK_B.y) / 2;
    const L = Math.hypot(CRACK_B.x - CRACK_A.x, CRACK_B.y - CRACK_A.y);
    const nx = -(CRACK_B.y - CRACK_A.y) / L;
    const ny = (CRACK_B.x - CRACK_A.x) / L;
    const pts: string[] = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6 - 0.5;
      const w = i % 2 === 0 ? 0 : i % 4 === 1 ? 5 : -5;
      pts.push(`${(mx + nx * u * 44 * crack + ((CRACK_B.x - CRACK_A.x) / L) * w).toFixed(1)},${(my + ny * u * 44 * crack + ((CRACK_B.y - CRACK_A.y) / L) * w).toFixed(1)}`);
    }
    nodes.push(
      <g key="crack" opacity={crack}>
        <Glow x={mx} y={my} r={46} color={RED} opacity={0.8} />
        <polyline points={pts.join(' ')} fill="none" stroke={RED_LIT} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      </g>,
    );
    nodes.push(
      <Txt key="crack-l" x={656} y={418} size={24} anchor="start" color={RED_LIT} weight={700} opacity={ramp(t, K.fail + 0.2, 0.4) * (1 - ramp(t, K.first, 0.6))}>
        green alone, red together
      </Txt>,
    );
  }

  // ===== line 0: one ticket, one cell, one head, one recording =====
  const card0 = ramp(t, K.ticket - 0.1, 0.5) * (1 - ramp(t, K.narrow - 0.2, 0.01));
  const fly0 = ramp(t, K.narrow - 0.5, 0.55, ease.move);
  if (t < K.narrow + 0.2) {
    const x = lerp(TICKET.x, C0.x, fly0);
    const y = lerp(TICKET.y, C0.y, fly0);
    const sc = lerp(1, 0.3, fly0);
    nodes.push(
      <g key="card0" opacity={Math.max(card0, fly0 < 1 ? ramp(t, K.ticket - 0.1, 0.5) : 0) * (1 - ramp(t, K.narrow, 0.15))}>
        <TicketCard x={x} y={y} s={sc} />
      </g>,
    );
  }
  over.push(
    <Txt key="l0" x={G.x} y={118} size={22} color={INK} weight={700} opacity={ramp(t, K.narrow, 0.4) * (1 - ramp(t, K.next - 0.3, 0.4))}>
      one ticket = one narrow journey
    </Txt>,
  );
  const headPin = ramp(t, K.head - 0.1, 0.5, back) * (1 - ramp(t, K.epic, 0.5));
  if (headPin > 0.01) {
    nodes.push(<Pin key="hp" x={C0.x} y={C0.y + 8 - (1 - headPin) * 26} s={lerp(0.9, 0.7, ramp(t, K.next, 0.6))} color={WHITE} opacity={clamp(headPin * 2)} />);
  }
  over.push(
    <Txt key="hp-l" x={C0.x + 16} y={C0.y - 22} size={20} anchor="start" color={WHITE} weight={700} opacity={ramp(t, K.head, 0.4) * (1 - ramp(t, K.next - 0.3, 0.4))}>
      head = the exact commit
    </Txt>,
  );
  // the recording hangs from the cell, then folds into a small teal tag on it
  const tapeIn = ramp(t, K.rec - 0.1, 0.6);
  const fold = ramp(t, K.next - 0.2, 0.8, ease.move);
  if (tapeIn > 0.01) {
    const tx = lerp(C0.x + 50, C0.x - 9, fold);
    const ty = lerp(C0.y + 52, C0.y + 24, fold);
    const tw = lerp(130, 18, fold);
    const th = lerp(34, 8, fold);
    const tagOut = ramp(t, K.terminal - 0.6, 0.4);
    nodes.push(
      <g key="tape0" opacity={tapeIn * (1 - tagOut)}>
        {fold < 0.99 && <Thread a={{ x: C0.x + 14, y: C0.y + 16 }} b={{ x: tx + 8, y: ty + th / 2 }} bend={-8} color={TEAL_LIT} width={2.5} opacity={1 - fold} />}
        {fold < 0.6 ? <Tape x={tx} y={ty} w={tw} h={th} len={tapeIn} glow={bump(ramp(t, K.critic0, 1.6)) * 0.6} /> : <rect x={tx} y={ty} width={tw} height={th} rx={2} fill={TEAL_LIT} />}
      </g>,
    );
  }
  const crit0 = ramp(t, K.critic0 - 0.2, 0.5) * (1 - ramp(t, K.next - 0.3, 0.5));
  if (crit0 > 0.01) {
    nodes.push(<Critic key="crit0" x={C0.x + 118 + Math.sin(t * 2.2) * 14} y={C0.y + 104 + Math.cos(t * 1.7) * 4} r={16} opacity={crit0} glow={0.4} />);
  }

  // ===== line 1: one earned cell per promise =====
  const card1 = ramp(t, K.next - 0.1, 0.5) * (1 - ramp(t, K.catalog, 0.5));
  if (card1 > 0.01) {
    nodes.push(
      <g key="card1" opacity={card1}>
        <TicketCard x={TICKET.x} y={TICKET.y + Math.sin(t * 2) * 3} s={1} label="next ticket" />
      </g>,
    );
    K.names.forEach((nt, i) => {
      const u = ramp(t, nt - 0.45, 0.45, ease.move);
      if (u <= 0.01 || u >= 0.99) return;
      const c = cellAt(coordsAt(1)[i].q, coordsAt(1)[i].r);
      const p = quad({ x: TICKET.x + 60, y: TICKET.y }, { x: (TICKET.x + c.x) / 2, y: Math.min(TICKET.y, c.y) - 90 }, c, u);
      nodes.push(<circle key={`sp${i}`} cx={p.x} cy={p.y} r={7} fill={AMBER_LIT} />);
    });
  }

  // ===== line 2: the epic =====
  over.push(
    <Txt key="epic-gloss" x={G.x} y={66} size={24} color={INK} weight={700} opacity={ramp(t, K.pieces, 0.5) * (1 - ramp(t, K.fresh, 0.5))}>
      epic = a big feature made of many tickets
    </Txt>,
  );

  // ===== line 3: a fresh exploration from the epic head =====
  const eh = ramp(t, K.first - 0.1, 0.5, back) * (1 - ramp(t, K.l8, 0.5));
  if (eh > 0.01) nodes.push(<Pin key="eh" x={EPIC_HEAD.x} y={EPIC_HEAD.y - (1 - eh) * 30} s={1} color={WHITE} opacity={clamp(eh * 2)} />);
  over.push(
    <Txt key="eh-l" x={EPIC_HEAD.x + 26} y={EPIC_HEAD.y - 30} size={24} anchor="start" color={TEAL_LIT} weight={700} opacity={ramp(t, K.epicHead, 0.4) * (1 - ramp(t, K.l3end, 0.5))}>
      exploration at the epic head
    </Txt>,
  );
  const scoutIn = ramp(t, K.fresh - 0.1, 0.5) * (1 - ramp(t, K.l3end, 0.6));
  if (scoutIn > 0.01) {
    const u = ramp(t, K.beyond - 0.3, K.audit - K.beyond + 0.9, ease.linear);
    const pts: string[] = [];
    for (let i = 0; i <= 30; i++) {
      const p = scoutAt((i / 30) * u);
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    const p = scoutAt(u);
    nodes.push(
      <g key="scout" opacity={scoutIn}>
        {u > 0.01 && <polyline points={pts.join(' ')} fill="none" stroke={TEAL_LIT} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 9" opacity={0.8} />}
        <Scout x={p.x} y={p.y} r={11} />
      </g>,
    );
  }
  [RECONNECT, AUDIT].forEach((c, i) => {
    over.push(
      <Txt key={`new${i}`} x={c.x + 50} y={c.y + 8} size={24} anchor="start" color={AMBER_LIT} weight={700} opacity={ramp(t, c.born, 0.4) * (1 - ramp(t, K.l4 - 0.2, 0.5))}>
        {i === 0 ? 'reconnect' : 'audit'}
      </Txt>,
    );
  });

  // ===== line 4: the missing "run all" =====
  const btnU = ramp(t, K.missing - 0.1, 0.5, back) * (1 - ramp(t, K.l5 - 0.3, 0.5));
  if (btnU > 0.01) {
    nodes.push(
      <g key="btn" opacity={clamp(btnU * 2)} transform={`translate(${BTN.x} ${BTN.y}) scale(${lerp(0.7, 1, btnU)})`}>
        <rect x={-112} y={-30} width={224} height={60} rx={30} fill="#111827" stroke="#64748b" strokeWidth={3} strokeDasharray="10 8" strokeDashoffset={t * 10} />
        <Txt x={-18} y={10} size={28} color={DIM} weight={800} halo={false}>
          run all
        </Txt>
        <Cross x={80} y={0} s={16} u={ramp(t, K.noPublic, 0.5)} width={6} />
      </g>,
    );
  }
  over.push(
    <Txt key="btn-n1" x={BTN.x} y={BTN.y + 66} size={24} color={RED_LIT} weight={700} opacity={ramp(t, K.noPublic + 0.3, 0.4) * (1 - ramp(t, K.l5 - 0.3, 0.5))}>
      no public “run all” MCP tool
    </Txt>,
  );
  over.push(
    <Txt key="btn-n2" x={BTN.x + 60} y={BTN.y + 104} size={24} color={DIM} weight={700} opacity={ramp(t, K.force, 0.4) * (1 - ramp(t, K.l5 - 0.3, 0.5))}>
      green journeys don’t rerun on their own
    </Txt>,
  );

  // ===== line 5: the ordinary queue =====
  const laneU = ramp(t, K.queue - 0.1, 0.6, easeOut) * (1 - ramp(t, K.l6 - 0.2, 0.5));
  if (laneU > 0.01) {
    nodes.push(
      <g key="lane" opacity={laneU}>
        <rect x={LANE.x} y={LANE.y} width={LANE.w} height={LANE.h * laneU} rx={18} fill={`url(#${P}-panel)`} stroke="#475569" strokeWidth={2} />
        <Txt x={LANE.x + LANE.w / 2} y={LANE.y - 16} size={26} color={INK} weight={700}>
          queue: eligible work
        </Txt>
      </g>,
    );
    const SRC = [RECONNECT, CRACK_A, INFRA];
    const TIMES = [K.never, K.repaired, K.infra];
    const LABELS = ['never run', 'bug fixed', 'infra failure'];
    SRC.forEach((c, i) => {
      const u = ramp(t, TIMES[i] - 0.5, 0.65, ease.move);
      if (u <= 0.01) return;
      const slot = { x: LANE.x + 46, y: LANE.y + 56 + i * 80 };
      const p = quad(c, { x: (c.x + slot.x) / 2, y: Math.min(c.y, slot.y) - 70 }, slot, u);
      nodes.push(
        <g key={`q${i}`} opacity={laneU}>
          <g transform={`translate(${p.x} ${p.y}) scale(${lerp(1, 0.78, u)})`}>
            <path d={HEX} fill={mixHex('#0f172a', i === 0 ? AMBER : i === 1 ? AMBER : '#64748b', i === 0 ? 0.12 : 0.3)} stroke={i === 0 ? '#94a3b8' : i === 1 ? AMBER_LIT : '#94a3b8'} strokeWidth={2.6} strokeDasharray={i === 0 ? '7 6' : undefined} />
            {i === 1 && <Wrench x={0} y={0} />}
            {i === 2 && <Plug x={0} y={0} />}
          </g>
          <Txt x={slot.x + 46} y={slot.y + 8} size={24} anchor="start" color={INK} weight={700} opacity={ramp(t, TIMES[i] + 0.1, 0.4)}>
            {LABELS[i]}
          </Txt>
        </g>,
      );
    });
  }
  over.push(
    <Txt key="skipped" x={G.x} y={66} size={24} color={GREEN_LIT} weight={700} opacity={ramp(t, K.skipped - 0.1, 0.4) * (1 - ramp(t, K.l6 - 0.2, 0.5))}>
      green = skipped on purpose
    </Txt>,
  );

  // ===== line 6: the epic driver, by hand =====
  const listU = ramp(t, K.list - 0.2, 0.6, easeOut) * (1 - ramp(t, K.l7 - 0.2, 0.5));
  if (listU > 0.01) {
    const rows = CELLS.filter((c) => c.born < K.list);
    const scroll = ramp(t, K.list, K.retrigger - K.list, ease.move) * Math.max(0, rows.length * LIST.row - (LIST.h - 20));
    nodes.push(
      <g key="list" opacity={listU}>
        <defs>
          <clipPath id={`${P}-c5-list`}>
            <rect x={LIST.x} y={LIST.y} width={LIST.w} height={LIST.h} rx={14} />
          </clipPath>
        </defs>
        <rect x={LIST.x} y={LIST.y} width={LIST.w} height={LIST.h} rx={14} fill={`url(#${P}-panel)`} stroke="#475569" strokeWidth={2} />
        <Txt x={LIST.x + LIST.w / 2} y={LIST.y - 16} size={24} color={INK} weight={700}>
          every journey
        </Txt>
        <g clipPath={`url(#${P}-c5-list)`}>
          {rows.map((c, i) => {
            const y = LIST.y + 22 + i * LIST.row - scroll;
            if (y < LIST.y - 20 || y > LIST.y + LIST.h + 20) return null;
            const hit = bump(clamp((t - waveTime(c.x)) / 0.7));
            return (
              <g key={i}>
                <path d={HEX_SMALL} transform={`translate(${LIST.x + 24} ${y})`} fill={mixHex('#0f172a', GREEN, 0.4 + hit * 0.5)} stroke={GREEN_LIT} strokeWidth={1.5} />
                <rect x={LIST.x + 44} y={y - 5} width={[96, 80, 104, 70, 90][i % 5]} height={10} rx={5} fill={mixHex('#475569', WHITE, hit)} />
              </g>
            );
          })}
        </g>
      </g>,
    );
  }
  // the wave of retriggers
  const waveU = ramp(t, K.retrigger, WAVE_DUR, ease.linear);
  if (waveU > 0.01 && waveU < 0.99) {
    const wx = lerp(WAVE_X0, WAVE_X1, waveU);
    nodes.push(
      <g key="wave" opacity={bump(waveU)}>
        <rect x={wx - 30} y={G.y - 230} width={60} height={460} fill={WHITE} opacity={0.12} rx={30} />
        <line x1={wx} y1={G.y - 220} x2={wx} y2={G.y + 220} stroke={WHITE} strokeWidth={3} opacity={0.6} />
      </g>,
    );
  }
  over.push(
    <Txt key="retrig-l" x={G.x} y={66} size={24} color={WHITE} weight={700} opacity={ramp(t, K.retrigger, 0.4) * (1 - ramp(t, K.l7 - 0.3, 0.4))}>
      retrigger all
    </Txt>,
  );
  over.push(
    <Txt key="pin-l" x={EPIC_HEAD.x + 26} y={EPIC_HEAD.y - 26} size={24} anchor="start" color={WHITE} weight={700} opacity={ramp(t, K.pin, 0.4) * (1 - ramp(t, K.l7 - 0.3, 0.4))}>
      pin to head
    </Txt>,
  );
  const hgU = ramp(t, K.wait - 0.15, 0.5, back) * (1 - ramp(t, K.l7 - 0.2, 0.5));
  if (hgU > 0.01) {
    const turn = 180 * ease.move(ramp(t, K.wait, 0.8)) + 180 * ease.move(ramp(t, K.wait + 2.4, 0.8));
    nodes.push(
      <g key="hg" opacity={clamp(hgU * 2)}>
        <g transform={`translate(${BTN.x} 300) rotate(${turn}) scale(${hgU})`}>
          <Hourglass sand={ramp(t, K.wait + 0.8, 1.6, ease.linear)} />
        </g>
        <Txt x={BTN.x} y={372} size={24} color={INK} weight={700}>
          wait
        </Txt>
      </g>,
    );
  }
  const ghost = ramp(t, K.future - 0.1, 0.6) * (1 - ramp(t, K.l7 - 0.2, 0.5));
  if (ghost > 0.01) {
    nodes.push(
      <g key="ghost" opacity={ghost} transform={`translate(${BTN.x} ${BTN.y + Math.sin(t * 1.6) * 4})`}>
        <rect x={-122} y={-30} width={244} height={60} rx={30} fill="none" stroke={VIOLET_LIT} strokeWidth={2.6} strokeDasharray="8 8" strokeDashoffset={-t * 10} />
        <Txt x={0} y={9} size={24} color={VIOLET_LIT} weight={800} halo={false}>
          one suite call
        </Txt>
        <Txt x={0} y={64} size={22} color={DIM} weight={700}>
          future, doesn’t exist yet
        </Txt>
      </g>,
    );
  }

  // ===== line 7: every run terminal, every digest rebuilt =====
  over.push(
    <Txt key="run-l" x={G.x} y={66} size={24} color={TEAL_LIT} weight={700} opacity={ramp(t, K.recId, 0.4) * (1 - ramp(t, K.l8 + 1.0, 0.5))}>
      each run: terminal + a recording id
    </Txt>,
  );
  const digU = ramp(t, K.digest - 0.1, 0.5) * (1 - ramp(t, K.l9 - 0.2, 0.5));
  if (digU > 0.01) {
    const rowsN = 4;
    const rows: ReactNode[] = [];
    for (let i = 0; i < rowsN; i++) {
      const y = DIG.y + i * DIG.pitch;
      const sw = (t - (K.rebuild - 0.3 + i * 0.35)) / 0.9;
      const built = ramp(t, K.rebuild + 0.5 + i * 0.35, 0.4);
      const tick = ramp(t, K.sameHead - 0.15 + i * 0.12, 0.4);
      rows.push(
        <g key={i} opacity={ramp(t, K.digest - 0.1 + i * 0.1, 0.4)}>
          {[0, 1, 2].map((k) => {
            const on = sw > 0 && sw < 1.2 ? clamp(1 - Math.abs(sw * 3 - (k + 0.5))) : 0;
            return <rect key={k} x={DIG.x + k * 26} y={y - 15} width={22} height={30} rx={4} fill={mixHex('#082f49', SKY_LIT, on * 0.8)} stroke={SKY} strokeWidth={2} />;
          })}
          <rect x={DIG.x + 108 - 22} y={y - 22} width={44} height={44} rx={8} fill="#06263a" stroke={SKY} strokeWidth={2.2} />
          <Digest x={DIG.x + 108} y={y} s={44} seed={3 + i * 4} opacity={built} lit={tick * 0.6} />
          <Check x={DIG.x + 154} y={y} s={12} u={tick} width={5} />
        </g>,
      );
    }
    nodes.push(
      <g key="dig" opacity={digU}>
        {rows}
      </g>,
    );
  }
  over.push(
    <Txt key="dig-l" x={DIG.x + 88} y={DIG.y - 48} size={24} color={SKY_LIT} weight={700} opacity={ramp(t, K.rebuild, 0.4) * (1 - ramp(t, K.l8 - 0.2, 0.4))}>
      digest rebuilds from its offsets
    </Txt>,
  );

  // ===== line 8: the critic takes the gate =====
  const gateU = ramp(t, K.gate - 0.15, 0.8, ease.draw);
  const gateOut = ramp(t, K.ends[0] - 0.4, 0.5);
  const critU = ramp(t, K.critic8 - 0.2, 0.5);
  if (critU > 0.01 || gateU > 0.01) {
    const circ = 2 * Math.PI * GATE.r;
    const verU = ramp(t, K.verification, 0.6);
    nodes.push(
      <g key="gate" opacity={1 - gateOut}>
        <Glow x={GATE.x} y={GATE.y} r={GATE.r + 50} color={verU > 0.5 ? GREEN : WHITE} opacity={0.25 + verU * 0.3} />
        <circle cx={GATE.x} cy={GATE.y} r={GATE.r} fill="#0b1120" fillOpacity={0.6 * gateU} stroke={mixHex(WHITE, GREEN_LIT, verU)} strokeWidth={10} strokeDasharray={`${circ * gateU} ${circ}`} transform={`rotate(-90 ${GATE.x} ${GATE.y})`} strokeLinecap="round" />
        <Txt x={GATE.x} y={GATE.y - GATE.r - 22} size={26} color={INK} weight={700} opacity={ramp(t, K.gate, 0.4)}>
          gate
        </Txt>
      </g>,
    );
  }
  // the critic: at the gate, and at the end it becomes the last label's icon
  if (critU > 0.01) {
    const toEnd = ramp(t, K.ends[3] - 0.5, 0.6, ease.move);
    const endP = { x: ENDS.x, y: ENDS.y + 3 * ENDS.pitch };
    over.push(<Critic key="crit8" x={lerp(GATE.x, endP.x, toEnd)} y={lerp(GATE.y + Math.sin(t * 1.4) * 4 * (1 - toEnd), endP.y, toEnd)} r={lerp(26, 18, toEnd)} opacity={critU * (toEnd > 0 ? 1 : 1 - gateOut)} glow={0.4} />);
  }
  // three streams into the gate
  const streamsOut = ramp(t, K.l9 - 0.2, 0.5);
  const recU = ramp(t, K.recordings - 0.2, 0.6) * (1 - streamsOut);
  if (recU > 0.01) {
    const a = { x: 640, y: 180 };
    const b = { x: GATE.x - GATE.r - 8, y: GATE.y - 30 };
    const c = { x: 840, y: 16 };
    const items: ReactNode[] = [];
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.45 + k / 3) % 1) * 0.66;
      const p = quad(a, c, b, u);
      items.push(<Tape key={k} x={p.x - 22} y={p.y - 10} w={44} h={20} opacity={bump(u / 0.66)} />);
    }
    const pts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const p = quad(a, c, b, i / 24);
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    nodes.push(
      <g key="recS" opacity={recU}>
        <polyline points={pts.join(' ')} fill="none" stroke={TEAL} strokeWidth={3} strokeDasharray="4 8" opacity={0.7} />
        {items}
      </g>,
    );
  }
  over.push(
    <Txt key="recS-l" x={850} y={80} size={24} color={TEAL_LIT} weight={700} opacity={ramp(t, K.recordings, 0.4) * (1 - streamsOut)}>
      recordings → browser claims
    </Txt>,
  );
  const digS = ramp(t, K.digests - 0.2, 0.6) * (1 - streamsOut);
  if (digS > 0.01) {
    const items: ReactNode[] = [];
    for (let i = 0; i < 4; i++) {
      const a = { x: DIG.x + 140, y: DIG.y + i * DIG.pitch };
      const b = { x: GATE.x - GATE.r - 6, y: GATE.y - 10 + i * 8 };
      const u = (t * 0.5 + i * 0.27) % 1;
      items.push(
        <g key={i}>
          <line x1={a.x + 30} y1={a.y} x2={b.x} y2={b.y} stroke={SKY} strokeWidth={2} strokeDasharray="3 7" opacity={0.6} />
          <rect x={lerp(a.x + 30, b.x, u) - 7} y={lerp(a.y, b.y, u) - 7} width={14} height={14} rx={3} fill={SKY_LIT} opacity={bump(u)} />
        </g>,
      );
    }
    nodes.push(
      <g key="digS" opacity={digS}>
        {items}
      </g>,
    );
  }
  over.push(
    <Txt key="digS-l" x={DIG.x + 88} y={DIG.y - 38} size={24} color={SKY_LIT} weight={700} opacity={ramp(t, K.digests, 0.4) * (1 - streamsOut)}>
      digests → state
    </Txt>,
  );
  const atk = ramp(t, K.attacks - 0.2, 0.6) * (1 - streamsOut);
  if (atk > 0.01) {
    const items: ReactNode[] = [];
    [0, 1, 2].forEach((k) => {
      const a = { x: GATE.x - 45 + k * 6, y: GATE.y + 54 + k * 6 };
      const ang = (60 + k * 26) * (Math.PI / 180);
      const b = { x: G.x + Math.cos(ang) * (EPIC_R + 6), y: G.y + Math.sin(ang) * (EPIC_R + 6) };
      const c = { x: 900 - k * 40, y: 600 - k * 14 };
      const u = ramp(t, K.attacks + k * 0.25, 0.7, ease.move);
      const pts: string[] = [];
      for (let i = 0; i <= 24; i++) {
        const p = quad(a, c, b, (i / 24) * u);
        pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      }
      const tip = quad(a, c, b, u);
      const pre = quad(a, c, b, Math.max(0, u - 0.04));
      const ga = Math.atan2(tip.y - pre.y, tip.x - pre.x);
      const pulse = (t * 0.7 + k * 0.33) % 1;
      const pp = quad(a, c, b, pulse);
      items.push(
        <g key={k}>
          <polyline points={pts.join(' ')} fill="none" stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
          <path d={`M ${tip.x} ${tip.y} l ${Math.cos(ga + 2.6) * 16} ${Math.sin(ga + 2.6) * 16} M ${tip.x} ${tip.y} l ${Math.cos(ga - 2.6) * 16} ${Math.sin(ga - 2.6) * 16}`} stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
          {u >= 0.99 && <circle cx={pp.x} cy={pp.y} r={6} fill={RED_LIT} opacity={bump(pulse)} />}
          {u >= 0.99 && <Glow x={b.x} y={b.y} r={34} color={RED} opacity={0.5 + 0.3 * Math.sin(t * 3 + k)} />}
        </g>,
      );
    });
    nodes.push(
      <g key="atk" opacity={atk}>
        {items}
      </g>,
    );
  }
  over.push(
    <g key="atk-l" opacity={ramp(t, K.attacks + 0.4, 0.4) * (1 - streamsOut)}>
      <Txt x={GATE.x + 24} y={GATE.y + GATE.r + 50} size={24} color={RED_LIT} weight={700}>
        own attacks,
      </Txt>
      <Txt x={GATE.x + 24} y={GATE.y + GATE.r + 80} size={24} color={RED_LIT} weight={700}>
        not the builder’s
      </Txt>
    </g>,
  );

  // ===== line 9: a refutation, then verification and a bigger net =====
  const cardU = ramp(t, K.refutation - 0.1, 0.6, back) * (1 - ramp(t, K.verification - 0.1, 0.5));
  if (cardU > 0.01) {
    const FIELDS = [
      { at: K.point, text: 'recording point', color: TEAL_LIT, to: RECONNECT },
      { at: K.offset, text: 'event offset', color: SKY_LIT, to: CRACK_B },
      { at: K.journey, text: 'failing journey', color: AMBER_LIT, to: cellAt(2, 0) },
    ];
    const dropY = lerp(GATE.y, CARD.y, clamp(cardU));
    nodes.push(
      <g key="card" opacity={clamp(cardU * 2)}>
        {FIELDS.map((f, i) => {
          const u = ramp(t, f.at - 0.1, 0.5, ease.move);
          const fy = dropY + 70 + i * 32;
          return u > 0.01 ? <Thread key={`th${i}`} a={{ x: CARD.x, y: fy - 7 }} b={{ x: f.to.x + 20, y: f.to.y }} bend={20} u={u} color={RED_LIT} width={2.5} dashed /> : null;
        })}
        <rect x={CARD.x} y={dropY} width={CARD.w} height={CARD.h} rx={14} fill="#1f0b0b" stroke={RED_LIT} strokeWidth={3} />
        <Txt x={CARD.x + CARD.w / 2} y={dropY + 36} size={24} color={RED_LIT} weight={800} halo={false}>
          refutation
        </Txt>
        {FIELDS.map((f, i) => {
          const u = ramp(t, f.at - 0.1, 0.4);
          const fy = dropY + 70 + i * 32;
          return (
            <g key={i} opacity={u}>
              <rect x={CARD.x + 18} y={fy - 14} width={14} height={14} rx={3} fill={f.color} />
              <Txt x={CARD.x + 42} y={fy} size={22} anchor="start" color={WHITE} weight={600} halo={false}>
                {f.text}
              </Txt>
            </g>
          );
        })}
      </g>,
    );
  }
  const stampU = ramp(t, K.verification - 0.05, 0.5);
  if (stampU > 0.01) nodes.push(<Stamp key="ver" x={GATE.x} y={GATE.y + GATE.r + 44} kind="verified" u={stampU} size={0.8} rot={-5} opacity={1 - gateOut} />);
  over.push(
    <g key="bigger" opacity={ramp(t, K.larger + 0.2, 0.5) * (1 - gateOut)}>
      <Txt x={GATE.x} y={GATE.y + GATE.r + 112} size={26} color="#bbf7d0" weight={800}>
        next epic inherits
      </Txt>
      <Txt x={GATE.x} y={GATE.y + GATE.r + 144} size={26} color="#bbf7d0" weight={800}>
        a bigger net
      </Txt>
    </g>,
  );

  // ===== line 10: four rules =====
  const RULES = ['Initialize once', 'Explore to discover', 'Regress to remember', 'Criticize to trust'];
  RULES.forEach((rule, i) => {
    const u = ramp(t, K.ends[i] - 0.1, 0.5, back);
    if (u <= 0.01) return;
    const y = ENDS.y + i * ENDS.pitch;
    const glow = bump(ramp(t, K.ends[i] - 0.1, 1.4));
    over.push(
      <g key={`end${i}`} opacity={clamp(u * 2)}>
        {i === 0 && (
          <g>
            <Glow x={ENDS.x} y={y} r={46} color={VIOLET} opacity={0.4 + glow} />
            <circle cx={ENDS.x} cy={y} r={18} fill="none" stroke={VIOLET} strokeWidth={9} />
            <circle cx={ENDS.x} cy={y} r={18} fill="none" stroke={VIOLET_LIT} strokeWidth={2} />
          </g>
        )}
        {i === 1 && <Scout x={ENDS.x + Math.sin(t * 2) * 4} y={y} r={12} />}
        {i === 2 && (
          <g>
            <Glow x={ENDS.x} y={y} r={40} color={GREEN} opacity={glow} />
            <path d={hexPath(20)} transform={`translate(${ENDS.x} ${y})`} fill={mixHex('#0f172a', GREEN, 0.35)} stroke={GREEN_LIT} strokeWidth={2.6} />
          </g>
        )}
        <Txt x={ENDS.x + 44} y={y + 11} size={30} anchor="start" color={mixHex('#e2e8f0', WHITE, glow)} weight={800}>
          {rule}
        </Txt>
      </g>,
    );
  });

  return (
    <Camera {...cam}>
      <CastDefs />
      {under}
      {nodes}
      {over}
    </Camera>
  );
}

// ---------------------------------------------------------------------------
function TicketCard({ x, y, s, label = 'ticket' }: { x: number; y: number; s: number; label?: string }) {
  const w = label.length > 7 ? 150 : 118;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-w / 2} y={-34} width={w} height={68} rx={10} fill="#111827" stroke={AMBER_LIT} strokeWidth={2.4} />
      <rect x={-w / 2 + 14} y={-20} width={36} height={6} rx={3} fill={AMBER_LIT} />
      <Txt x={0} y={18} size={22} color={WHITE} weight={700} halo={false}>
        {label}
      </Txt>
    </g>
  );
}

function Padlock({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M -7 -2 v -6 a 7 7 0 0 1 14 0 v 6" fill="none" stroke={WHITE} strokeWidth={3} />
      <rect x={-10} y={-2} width={20} height={14} rx={3} fill={WHITE} />
    </g>
  );
}

function Wrench({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-45)`} fill={WHITE}>
      <rect x={-3.5} y={-4} width={7} height={22} rx={3} />
      <path d="M -9 -10 a 10 10 0 1 0 18 0 l -5 0 l 0 6 l -8 0 l 0 -6 Z" />
    </g>
  );
}

function Plug({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-10} y={-8} width={20} height={16} rx={4} fill={WHITE} />
      <rect x={-6} y={-16} width={3} height={8} fill={WHITE} />
      <rect x={3} y={-16} width={3} height={8} fill={WHITE} />
      <path d="M 0 8 q 0 10 10 12" fill="none" stroke={WHITE} strokeWidth={3} />
    </g>
  );
}

function Hourglass({ sand }: { sand: number }) {
  return (
    <g>
      <path d="M -20 -30 h 40 M -20 30 h 40" stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
      <path d="M -15 -28 L 15 -28 L 3 0 L 15 28 L -15 28 L -3 0 Z" fill="none" stroke={WHITE} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M ${-11 * (1 - sand)} ${-24 + 20 * sand} L ${11 * (1 - sand)} ${-24 + 20 * sand} L 0 -2 Z`} fill={AMBER_LIT} opacity={sand < 0.98 ? 1 : 0} />
      <path d={`M -12 26 L 12 26 L ${12 - 9 * sand} ${26 - 18 * sand} L ${-12 + 9 * sand} ${26 - 18 * sand} Z`} fill={AMBER_LIT} opacity={sand > 0.02 ? 1 : 0} />
    </g>
  );
}

export const vizScene = () => scene;
