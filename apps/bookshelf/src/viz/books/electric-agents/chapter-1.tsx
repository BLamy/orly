// Electric Agents, chapter 1: the log hidden inside a laptop is pulled out and becomes the agent,
// a long red tape that a model and three readers subscribe to.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Block,
  Bracket,
  Cross,
  DIM,
  EV,
  INK,
  Laptop,
  MONO,
  ModelBadge,
  Marker,
  Padlock,
  READER,
  RED,
  RED_LIT,
  ReaderIcon,
  TABLE,
  TROUBLE,
  TablePanel,
  Tape,
  TapeDefs,
  Tick,
  Txt,
  clamp,
  lerp,
  smooth,
} from './cast';
import type { ReaderKind } from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-agents-1';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const LAP = { x: 640, y: 400 };
const LAP_SMALL = { x: 170, y: 430, s: 0.36 };
/** the screen's inner box on the stage, laptop at LAP, scale 1 */
const SCR = { x: 420, y: 118, w: 440, h: 266 };
const TY = 250; // the tape's centre line
const TH = 104;
const TX0 = 60;
const TX1 = 1190;
const STRIP = { x0: 530, x1: 750, y: 254, h: 26 };
const BW = 112;
const bx = (i: number): number => 70 + i * 120;
const BY = TY - 8;
const BH = 62;

const EVENTS: { kind: keyof typeof EV; label: string }[] = [
  { kind: 'inbox', label: 'message' },
  { kind: 'step', label: 'model\ncall' },
  { kind: 'tool', label: 'tool\ncall' },
  { kind: 'inbox', label: 'message' },
  { kind: 'step', label: 'model\ncall' },
  { kind: 'tool', label: 'tool\ncall' },
  { kind: 'step', label: 'model\ncall' },
  { kind: 'inbox', label: 'message' },
  { kind: 'tool', label: 'tool\ncall' },
];

const READERS: { kind: ReaderKind; name: string; slot: number; cx: number }[] = [
  { kind: 'phone', name: 'phone', slot: 3, cx: bx(3) + BW / 2 },
  { kind: 'teammate', name: 'teammate', slot: 6, cx: bx(6) + BW / 2 },
  { kind: 'supervisor', name: 'supervisor', slot: 8, cx: bx(8) + BW / 2 },
];
// where the three locked-out readers stand around the closed laptop
const AROUND = [
  { x: 270, y: 300, name: 'phone' },
  { x: 640, y: 150, name: 'colleague' },
  { x: 1010, y: 300, name: 'supervisor agent' },
];
const RX_Y = 372; // docked readers' centre line

// screen rows for the session scrolling on the laptop
const ROW_KINDS: (keyof typeof EV)[] = ['inbox', 'step', 'text', 'text', 'tool', 'text', 'step', 'text', 'tool', 'text', 'inbox', 'step'];
const ROW_LEN = [0.7, 0.5, 0.85, 0.6, 0.45, 0.9, 0.55, 0.75, 0.4, 0.65, 0.8, 0.5];

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.45) => tl.tween(c, 0, { at, dur, ease: ease.move });

  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: laptop, timer, lid, session locked in
  const lap = ch('lap', 1);
  const scroll = ch('scroll');
  tl.tween(scroll, 7, { at: 0, dur: 5.2, ease: ease.linear });
  const timer = ch('timer');
  tl.tween(timer, 1, { at: 0.3, dur: voice.after(0, 'ten minutes') - 0.3 - 0.4, ease: ease.linear });
  const timerVis = ch('timerVis', 1);
  down(timerVis, voice.end(1) + 0.3);
  const lid = ch('lid', 1);
  tl.tween(lid, 0, { at: voice.on(0, 'close'), dur: 0.9, ease: ease.move });
  const lidLabel = ch('lidLabel');
  up(lidLabel, voice.on(0, 'lid'));
  down(lidLabel, voice.end(0) + 0.3);
  tl.tween(cam, { x: 640, y: 330, k: 1.22 }, { at: voice.on(0, 'lid') + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(2, 'session') - 0.4, dur: 1.3, ease: ease.move });
  const sess = ch('sess');
  tl.tween(sess, 1, { at: voice.on(0, 'session'), dur: 1.1, ease: ease.move });
  const sessLabel = ch('sessLabel');
  up(sessLabel, voice.on(0, 'session'));
  down(sessLabel, voice.end(0) + 0.4);

  // line 1: three readers, each crossed out; a padlock
  const rIn = [ch('rIn0'), ch('rIn1'), ch('rIn2')];
  const rX = [ch('rX0'), ch('rX1'), ch('rX2')];
  const names1 = ['phone', 'colleague', 'supervisor'];
  names1.forEach((w, i) => {
    up(rIn[i], voice.on(1, w) - 0.15, 0.5);
    tl.tween(rX[i], 1, { at: voice.on(1, w) + 0.25, dur: 0.5, ease: ease.move });
  });
  const lock = ch('lock');
  tl.tween(lock, 1, { at: voice.on(1, 'trapped') - 0.1, dur: 0.6, ease: ease.pop });
  const trapped = ch('trapped');
  up(trapped, voice.on(1, 'trapped'));

  // line 2: they collapse into one problem; the laptop opens; hidden file; gate; no address
  const merge = ch('merge');
  tl.tween(merge, 1, { at: voice.on(2, 'one problem') - 0.1, dur: 1.1, ease: ease.move });
  const oneP = ch('oneP');
  up(oneP, voice.on(2, 'one problem'));
  down(oneP, voice.on(2, 'session') + 0.2);
  down(trapped, voice.on(2, 'one problem') - 0.3, 0.3);
  const unlock = ch('unlock');
  tl.tween(unlock, 1, { at: voice.on(2, 'session') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lid, 1, { at: voice.on(2, 'session'), dur: 0.9, ease: ease.move });
  const folder = ch('folder');
  up(folder, voice.on(2, 'session') + 0.5, 0.5);
  const fall = ch('fall');
  tl.tween(fall, 1, { at: voice.on(2, 'hidden') - 0.1, dur: 0.7, ease: ease.move });
  const fileLabel = ch('fileLabel');
  up(fileLabel, voice.on(2, 'hidden'));
  const bars = ch('bars');
  tl.tween(bars, 1, { at: voice.on(2, 'guarded'), dur: 0.8, ease: ease.move });
  const gateLabel = ch('gateLabel');
  up(gateLabel, voice.on(2, 'guarded'));
  const tag = ch('tag');
  tl.tween(tag, 1, { at: voice.on(2, 'addressable') - 0.2, dur: 0.6, ease: ease.pop });
  [fileLabel, gateLabel, tag].forEach((c) => down(c, voice.end(2) + 0.35));

  // line 3: laptop aside; a database; its log; three projections
  const aside = ch('aside');
  tl.tween(aside, 1, { at: voice.at(3), dur: 1.1, ease: ease.move });
  const db = ch('db');
  up(db, voice.at(3) + 0.4, 0.8);
  const klepp = ch('klepp');
  up(klepp, voice.on(3, 'Martin'));
  const dbOpen = ch('dbOpen');
  tl.tween(dbOpen, 1, { at: voice.on(3, 'pointed'), dur: 1.0, ease: ease.move });
  const isDb = ch('isDb');
  up(isDb, voice.on(3, 'that is'));
  const proj = [ch('proj0'), ch('proj1'), ch('proj2')];
  ['indexes', 'caches', 'views'].forEach((w, i) => up(proj[i], voice.on(3, w) - 0.1, 0.55));
  const rebuild = ch('rebuild');
  tl.tween(rebuild, 1, { at: voice.on(3, 'projections'), dur: 1.4, ease: ease.linear });
  const projLabel = ch('projLabel');
  up(projLabel, voice.on(3, 'projections'));
  const dbOut = voice.end(3) + 0.15;
  [db, klepp, isDb, projLabel, ...proj].forEach((c) => down(c, dbOut, 0.55));

  // line 4: the laptop comes back and is turned inside out
  tl.tween(aside, 0, { at: voice.at(4), dur: 1.1, ease: ease.move });
  const inside = ch('inside');
  tl.tween(inside, 1, { at: voice.on(4, 'turn'), dur: 1.7, ease: ease.move });
  const insideLabel = ch('insideLabel');
  up(insideLabel, voice.on(4, 'inside'));
  down(insideLabel, voice.end(4) + 0.3);
  const dsLabel = ch('dsLabel');
  up(dsLabel, voice.on(4, 'durable'));
  const glow = ch('glow');
  tl.tween(glow, 1, { at: voice.on(4, 'durable'), dur: 0.5, ease: ease.enter });
  tl.tween(glow, 0.15, { at: voice.end(4) + 0.2, dur: 0.8, ease: ease.move });

  // line 5: events land in order
  const b = EVENTS.map((_, i) => ch(`b${i}`));
  const landAt = [
    voice.on(5, 'Messages'),
    voice.on(5, 'model'),
    voice.on(5, 'tool'),
    voice.on(5, 'every'),
    voice.on(5, 'lands'),
    voice.on(6, 'Spawning'),
    voice.on(7, 'subscriber') - 1.2,
    voice.on(8, 'dock'),
    voice.on(8, 'supervisor') + 0.6,
  ];
  b.forEach((c, i) => tl.tween(c, 1, { at: landAt[i] - 0.1, dur: 0.6, ease: ease.pop }));
  tl.tween(glow, 1, { at: voice.on(5, 'stream') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(glow, 0.15, { at: voice.after(5, 'agent'), dur: 0.8, ease: ease.move });
  const num = ch('num', 1);
  down(num, voice.end(5) + 0.3, 0.6);
  const appendOnly = ch('appendOnly');
  up(appendOnly, voice.on(5, 'append-only'));
  down(appendOnly, voice.end(5) + 0.3);
  const cloud = ch('cloud');
  up(cloud, voice.on(5, 'online') - 0.1, 0.6);
  down(cloud, voice.end(5) + 0.4);

  // line 6: an address; reached from anywhere
  const addr = ch('addr');
  tl.tween(addr, 1, { at: voice.on(6, 'its own') - 0.1, dur: 0.7, ease: ease.pop });
  const reach = ch('reach');
  tl.tween(reach, 1, { at: voice.on(6, 'talk') - 0.1, dur: 1.3, ease: ease.move });
  down(addr, voice.end(6) + 0.35);

  // line 7: the model, demoted, swapped
  const model = ch('model');
  up(model, voice.on(7, 'model') - 0.1, 0.6);
  const demote = ch('demote');
  tl.tween(demote, 1, { at: voice.on(7, 'demoted') - 0.1, dur: 1.2, ease: ease.move });
  const subLabel = ch('subLabel');
  up(subLabel, voice.on(7, 'subscriber') - 0.1);
  down(subLabel, voice.on(7, 'Swap') - 0.1, 0.3);
  const flip = ch('flip');
  tl.tween(flip, 1, { at: voice.on(7, 'Swap'), dur: 0.8, ease: ease.move });
  const swapLabel = ch('swapLabel');
  up(swapLabel, voice.on(7, 'Swap') + 0.15);
  down(swapLabel, voice.end(7) + 0.35);
  const same = ch('same');
  up(same, voice.on(7, 'the agent'));
  down(same, voice.end(7) + 0.35);
  tl.tween(glow, 0.9, { at: voice.on(7, 'the agent'), dur: 0.4, ease: ease.enter });
  tl.tween(glow, 0.15, { at: voice.end(7), dur: 0.8, ease: ease.move });

  // line 8: three readers dock, each with its own position
  const dock = [ch('dock0'), ch('dock1'), ch('dock2')];
  ['phone', 'teammate', 'supervisor'].forEach((w, i) => up(dock[i], voice.on(8, w) - 0.1, 0.6));
  const marks = ch('marks');
  tl.tween(marks, 1, { at: voice.on(8, 'its own') - 0.1, dur: 1.4, ease: ease.move });
  const ownLabel = ch('ownLabel');
  up(ownLabel, voice.on(8, 'own read'));
  down(ownLabel, voice.end(8) + 0.35);

  // line 9: what one inversion buys
  const feat = [ch('f0'), ch('f1'), ch('f2'), ch('f3'), ch('f4')];
  ['survive', 'observe', 'resume', 'share', 'fork'].forEach((w, i) => up(feat[i], voice.on(9, w) - 0.1, 0.5));
  const fork = ch('fork');
  tl.tween(fork, 1, { at: voice.on(9, 'fork') - 0.1, dur: 1.2, ease: ease.draw });
  const featOut = voice.end(9) + 0.25;
  [...feat, fork].forEach((c) => down(c, featOut, 0.6));

  // line 10: the thesis
  const thesis = ch('thesis');
  up(thesis, voice.on(10, 'the agent') - 0.1, 0.7);
  tl.tween(glow, 1, { at: voice.on(10, 'the agent'), dur: 0.6, ease: ease.enter });
  tl.tween(glow, 0.5, { at: voice.end(10) - 1.2, dur: 0.8, ease: ease.move });
  const projT = ch('projT');
  up(projT, voice.on(10, 'projection') - 0.1, 0.6);
  const subT = ch('subT');
  up(subT, voice.on(10, 'subscriber') - 0.1, 0.6);

  return {
    tl, cam, clock, lap, scroll, timer, timerVis, lid, lidLabel, sess, sessLabel, rIn, rX, lock, trapped, merge, oneP,
    unlock, folder, fall, fileLabel, bars, gateLabel, tag, aside, db, klepp, dbOpen, isDb, proj, rebuild, projLabel,
    inside, insideLabel, dsLabel, glow, b, appendOnly, cloud, addr, reach, model, demote, subLabel, flip, swapLabel,
    same, num, dock, marks, ownLabel, feat, fork, thesis, projT, subT,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function fmtTimer(v: number): string {
  const total = Math.round(v * 600);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

/** The session scrolling on the screen: rows of event chips. */
function SessionRows({ scroll }: { scroll: number }) {
  const rowH = 30;
  const first = Math.floor(scroll);
  const out = [];
  for (let k = 0; k < 11; k++) {
    const i = first + k;
    const y = 16 + k * rowH - (scroll - first) * rowH;
    const kind = ROW_KINDS[i % ROW_KINDS.length];
    out.push(
      <g key={i}>
        <rect x={20} y={y} width={44} height={16} rx={5} fill={EV[kind]} />
        <rect x={76} y={y + 3} width={320 * ROW_LEN[i % ROW_LEN.length]} height={10} rx={5} fill="#94a3b8" opacity={0.45} />
      </g>,
    );
  }
  return <g>{out}</g>;
}

/** The hidden file on the screen, the strip of log in it, and the gate over it. */
function HiddenFile({ folder, fall, bars, showStrip }: { folder: number; fall: number; bars: number; showStrip: boolean }) {
  if (folder <= 0.01) return null;
  const fx = 90;
  const fy = 74;
  const fw = 260;
  const fh = 140;
  const sy = lerp(-30, 136, smooth(fall));
  return (
    <g opacity={folder}>
      <path d={`M${fx} ${fy}h70l14 -16h56l14 16h${fw - 154}v${fh}h${-fw}z`} fill="#121a27" stroke="#475569" strokeWidth={2} />
      {showStrip && fall > 0 && (
        <g>
          <rect x={110} y={sy - 13} width={220} height={26} rx={5} fill={RED} />
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={118 + k * 42} y={sy - 8} width={34} height={16} rx={3} fill={[EV.inbox, EV.step, EV.tool, EV.text, EV.inbox][k]} />
          ))}
        </g>
      )}
      {bars > 0.01 && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6].map((k) => {
            const x = fx + 10 + k * 40;
            const h = fh * smooth(clamp(bars * 1.6 - k * 0.1));
            return <rect key={k} x={x} y={fy} width={10} height={h} rx={3} fill="#cbd5e1" />;
          })}
          <rect x={fx} y={fy - 4} width={fw} height={8} rx={3} fill="#cbd5e1" opacity={smooth(clamp(bars * 2))} />
        </g>
      )}
    </g>
  );
}

function Cylinder({ op, open, children }: { op: number; open: number; children?: ReactNode }) {
  if (op <= 0.01) return null;
  const cx = 620;
  const top = 150;
  const bot = 400;
  const rx = 200;
  const ry = 44;
  const body = `M${cx - rx} ${top}V${bot}A${rx} ${ry} 0 0 0 ${cx + rx} ${bot}V${top}`;
  return (
    <g opacity={op}>
      <defs>
        <linearGradient id={`${ID}-cyl`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1e293b" />
          <stop offset="0.3" stopColor="#64748b" />
          <stop offset="0.55" stopColor="#475569" />
          <stop offset="1" stopColor="#111827" />
        </linearGradient>
      </defs>
      {/* the inside wall */}
      <path d={body + 'Z'} fill="#0b111b" />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="#0b111b" />
      {children}
      {/* the front shell, made see-through as it opens */}
      <path d={body} fill={`url(#${ID}-cyl)`} opacity={1 - open * 0.82} />
      {[230, 315].map((y) => (
        <path
          key={y}
          d={`M${cx - rx} ${y}A${rx} ${ry} 0 0 0 ${cx + rx} ${y}`}
          fill="none"
          stroke="#94a3b8"
          strokeWidth={2}
          opacity={0.5 * (1 - open * 0.7)}
        />
      ))}
      <path d={body} fill="none" stroke="#94a3b8" strokeWidth={2.5} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="#334155" stroke="#cbd5e1" strokeWidth={2.5} opacity={1 - open * 0.6} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="none" stroke="#cbd5e1" strokeWidth={2.5} />
    </g>
  );
}

function Cloud({ x, y, op }: { x: number; y: number; op: number }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op} transform={`translate(${x} ${y + (1 - op) * 14})`}>
      <path
        d="M-52 22h104a24 24 0 0 0 0-48a34 34 0 0 0-64-8a26 26 0 0 0-40 26a16 16 0 0 0 0 30z"
        fill="#1e293b"
        stroke={INK}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <Txt x={0} y={60} size={28}>
        online
      </Txt>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const t = g(scene.clock);
  const inside = g(scene.inside);
  const aside = g(scene.aside);
  const lid = g(scene.lid);
  const merge = g(scene.merge);
  const glow = g(scene.glow);
  const demote = g(scene.demote);
  const marks = g(scene.marks);
  const fork = g(scene.fork);

  // the laptop: centre, aside, then turned inside out
  const ui = smooth(clamp(inside * 1.4));
  const lapX = lerp(LAP.x, LAP_SMALL.x, aside);
  const lapY = lerp(LAP.y, LAP_SMALL.y, aside) + ui * 70;
  const lapS = lerp(1, LAP_SMALL.s, aside) * lerp(1, 0.55, ui);
  const lapOp = g(scene.lap) * (1 - smooth(clamp(inside * 1.6 - 0.3)));
  const pulling = inside > 0.001;

  // the tape, grown out of the strip in the screen
  const tu = smooth(inside);
  const tape = {
    x0: lerp(STRIP.x0, TX0, tu),
    x1: lerp(STRIP.x1, TX1, tu),
    y: lerp(STRIP.y, TY, tu),
    h: lerp(STRIP.h, TH, tu),
  };

  // the model badge: big in the middle, then small at the tip
  const du = smooth(demote);
  const mx = lerp(640, TX1, du);
  const my = lerp(150, TY - TH / 2 - 50, du);
  const mr = lerp(96, 42, du);
  const flip = g(scene.flip);
  const flipScale = Math.cos(flip * Math.PI);
  const mLabel = mr > 70 ? (flip < 0.5 ? 'model A' : 'model B') : flip < 0.5 ? 'A' : 'B';

  const num = g(scene.num);
  const sess = g(scene.sess);
  const lockP = g(scene.lock);
  const unlock = g(scene.unlock);

  return (
    <Camera {...g(scene.cam)}>
      <TapeDefs id={ID} />

      {/* ---- line 3: the database and its log ---- */}
      <Cylinder op={g(scene.db)} open={g(scene.dbOpen)}>
        {g(scene.dbOpen) > 0.01 && (
          <g opacity={g(scene.dbOpen)}>
            <Tape id={ID} x0={440} x1={800} y={275} h={44} glow={g(scene.dbOpen) * 0.8} shimmer={t * 0.25} tip={0.7} />
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <rect key={k} x={456 + k * 52} y={262} width={42} height={22} rx={4} fill={[EV.inbox, EV.step, EV.tool, EV.text, EV.step, EV.inbox][k]} />
            ))}
          </g>
        )}
      </Cylinder>
      <Txt x={620} y={78} size={34} opacity={g(scene.klepp)}>
        Kleppmann, 2015
      </Txt>
      <Txt x={620} y={345} size={28} opacity={g(scene.isDb)}>
        that is the database
      </Txt>
      {scene.proj.map((c, i) => {
        const op = g(c);
        if (op <= 0.01) return null;
        const py = 150 + i * 92;
        const r = g(scene.rebuild);
        // the rows drain and come back from the log, one panel after another
        const local = clamp(r * 1.6 - i * 0.3);
        const fill = local <= 0 ? 1 : local < 0.4 ? 1 - local / 0.4 : clamp((local - 0.4) / 0.6);
        return (
          <g key={i} opacity={op}>
            <path
              d={`M800 275C870 275 880 ${py + 31} ${950} ${py + 31}`}
              fill="none"
              stroke={RED_LIT}
              strokeWidth={2.5}
              strokeDasharray="6 6"
              opacity={0.8}
            />
            <TablePanel x={950} y={py} w={220} h={62} opacity={1}>
              <rect x={958} y={py + 8} width={204 * fill} height={46} rx={9} fill={TABLE} opacity={0.12} />
              <Txt x={1060} y={py + 40} size={28} halo={false}>
                {['indexes', 'caches', 'views'][i]}
              </Txt>
            </TablePanel>
          </g>
        );
      })}
      <Txt x={1060} y={130} size={26} color={DIM} opacity={g(scene.projLabel)}>
        projections
      </Txt>

      {/* ---- the laptop ---- */}
      <Laptop id={ID} x={lapX} y={lapY} s={lapS} lid={lid} opacity={lapOp}>
        <g opacity={1 - g(scene.folder)}>
          <SessionRows scroll={g(scene.scroll)} />
        </g>
        <HiddenFile folder={g(scene.folder)} fall={g(scene.fall)} bars={g(scene.bars) * (1 - aside)} showStrip={!pulling} />
      </Laptop>
      {/* the session locked inside the closed lid */}
      {sess > 0.01 && lapOp > 0.01 && lid < 0.5 && (
        <g opacity={(1 - clamp(lid * 3)) * lapOp}>
          <ellipse cx={lapX} cy={lapY - 6 * lapS} rx={250 * lapS} ry={26 * lapS} fill={RED} opacity={0.35 * smooth(clamp(sess * 2 - 1))} />
          {(() => {
            const u = smooth(sess);
            const y = lerp(lapY - 120, lapY - 8, u);
            const sc = lerp(1, 0.9, u);
            return (
              <g transform={`translate(${lapX} ${y}) scale(${sc * lapS})`} opacity={1 - clamp(u * 1.4 - 0.4) * 0.15}>
                <rect x={-120} y={-12} width={240} height={24} rx={5} fill={RED} />
                {[0, 1, 2, 3, 4].map((k) => (
                  <rect key={k} x={-112 + k * 46} y={-7} width={38} height={14} rx={3} fill={[EV.inbox, EV.step, EV.tool, EV.text, EV.inbox][k]} />
                ))}
              </g>
            );
          })()}
        </g>
      )}

      {/* ---- line 0 labels ---- */}
      <g opacity={g(scene.timerVis)}>
        <Txt x={1025} y={150} size={76} mono weight={700}>
          {fmtTimer(g(scene.timer))}
        </Txt>
        <Txt x={1025} y={192} size={28} color={DIM} opacity={clamp(g(scene.timer) * 3 - 2)}>
          10 minutes
        </Txt>
      </g>
      <Txt x={LAP.x} y={478} size={30} color={DIM} opacity={g(scene.lidLabel)}>
        lid closed
      </Txt>
      <Txt x={LAP.x} y={330} size={30} opacity={g(scene.sessLabel)}>
        session: on this laptop
      </Txt>

      {/* ---- line 1: readers locked out ---- */}
      {AROUND.map((r, i) => {
        const op = g(scene.rIn[i]);
        if (op <= 0.01) return null;
        const m = smooth(merge);
        const x = lerp(r.x, LAP.x, m);
        const y = lerp(r.y, 340, m);
        const sc = lerp(1, 0.1, m);
        const fade = 1 - clamp(m * 1.3 - 0.3);
        const lineEnd = { x: LAP.x + (r.x - LAP.x) * 0.25, y: 360 };
        return (
          <g key={i} opacity={op * fade}>
            {m < 0.05 && (
              <line
                x1={r.x}
                y1={r.y}
                x2={lineEnd.x}
                y2={lineEnd.y}
                stroke={READER}
                strokeWidth={3}
                strokeDasharray="4 10"
                opacity={0.6 * (1 - g(scene.rX[i]))}
              />
            )}
            <ReaderIcon kind={(['phone', 'teammate', 'supervisor'] as ReaderKind[])[i]} x={x} y={y + (1 - op) * 20} s={sc} />
            <Cross x={x} y={y} r={38 * sc} p={g(scene.rX[i])} />
            <Txt x={x} y={y + 78} size={28} opacity={1 - m}>
              {r.name}
            </Txt>
          </g>
        );
      })}
      <Padlock
        x={LAP.x}
        y={340 - unlock * 50}
        s={1.0 * (1 + 0.18 * Math.sin(clamp(merge) * Math.PI))}
        p={lockP}
        opacity={clamp(lockP * 3) * (1 - unlock)}
      />
      <Txt x={LAP.x} y={478} size={36} color={TROUBLE} opacity={g(scene.trapped)}>
        trapped
      </Txt>
      <Txt x={LAP.x} y={478} size={36} opacity={g(scene.oneP)}>
        one problem
      </Txt>

      {/* ---- line 2 labels ---- */}
      <Txt x={905} y={215} size={30} anchor="start" opacity={g(scene.fileLabel)}>
        hidden file
      </Txt>
      <Txt x={905} y={262} size={30} anchor="start" opacity={g(scene.gateLabel)}>
        behind an interface
      </Txt>
      {g(scene.tag) > 0.01 && (
        <g opacity={clamp(g(scene.tag) * 2)} transform={`rotate(${(1 - g(scene.tag)) * -12} 880 300)`}>
          <line x1={860} y1={290} x2={908} y2={318} stroke="#cbd5e1" strokeWidth={2.5} />
          <path d="M905 300h220a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10h-220l-14-28z" fill="#1e293b" stroke="#cbd5e1" strokeWidth={2.5} />
          <circle cx={912} cy={328} r={5} fill="#cbd5e1" />
          <text x={926} y={338} fontSize={26} fontFamily={MONO} fontWeight={700} fill={INK}>
            address:
          </text>
          <text x={1060} y={338} fontSize={26} fontFamily={MONO} fontWeight={800} fill={TROUBLE}>
            none
          </text>
        </g>
      )}

      {/* ---- the tape ---- */}
      {pulling && (
        <Tape id={ID} x0={tape.x0} x1={tape.x1} y={tape.y} h={tape.h} glow={glow} shimmer={t * 0.09} tip={0.75 + 0.25 * Math.sin(t * 2.2)} />
      )}
      {/* offsets printed along the tape's lower edge, and the blocks */}
      {scene.b.map((c, i) => {
        const p = g(c);
        if (p <= 0.01) return null;
        const ev = EVENTS[i];
        const dy = -110 * (1 - clamp(p * 1.25));
        return (
          <g key={i}>
            <Block id={ID} x={bx(i)} y={BY} w={BW} h={BH} color={EV[ev.kind]} label={i < 3 ? ev.label : undefined} dy={dy} opacity={clamp(p * 3)} glow={1 - p} />
            {num > 0.01 && (
              <text x={bx(i) + BW / 2} y={TY + 44} fontSize={20} fontFamily={MONO} fontWeight={700} fill="#ffd9dc" textAnchor="middle" opacity={clamp(p * 2 - 1) * num}>
                {i + 1}
              </text>
            )}
          </g>
        );
      })}
      <Txt x={TX0 + 8} y={TY - TH / 2 - 18} size={32} anchor="start" opacity={g(scene.dsLabel) * (1 - g(scene.addr)) * (1 - g(scene.thesis))}>
        durable stream
      </Txt>
      <Txt x={LAP.x} y={140} size={40} opacity={g(scene.insideLabel)}>
        inside out
      </Txt>
      {g(scene.appendOnly) > 0.01 && (
        <g opacity={g(scene.appendOnly)}>
          <Txt x={TX1 - 30} y={TY + TH / 2 + 50} size={30} anchor="end">
            append-only
          </Txt>
          <path d={`M${TX1 - 20} ${TY + TH / 2 + 40}h26l-8 -8m8 8l-8 8`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      )}
      <Cloud x={900} y={110} op={g(scene.cloud)} />

      {/* ---- line 6: the address ---- */}
      {g(scene.addr) > 0.01 && (() => {
        const a = g(scene.addr);
        const r = g(scene.reach);
        const tagGlow = clamp((r - 0.7) / 0.3) * (1 - clamp((r - 0.95) / 0.05) * 0.4);
        const sources = [
          { x: 60, y: 60 },
          { x: 1220, y: 70 },
          { x: 900, y: 40 },
        ];
        return (
          <g opacity={clamp(a * 2)}>
            <line x1={110} y1={168} x2={110} y2={TY - TH / 2 + 4} stroke="#cbd5e1" strokeWidth={3} />
            <g transform={`translate(0 ${(1 - a) * -20})`}>
              {tagGlow > 0.01 && <rect x={62} y={82} width={476} height={96} rx={16} fill={READER} opacity={tagGlow * 0.3} />}
              <path d="M90 90h430a10 10 0 0 1 10 10v60a10 10 0 0 1-10 10h-430l-20-40z" fill="#1e293b" stroke="#e2e8f0" strokeWidth={2.5} />
              <circle cx={96} cy={130} r={6} fill="#e2e8f0" />
              <text x={116} y={122} fontSize={22} fontFamily="inherit" fontWeight={600} fill={DIM}>
                stable address
              </text>
              <text x={116} y={156} fontSize={28} fontFamily={MONO} fontWeight={700} fill={INK}>
                /coder/landing-page-build
              </text>
            </g>
            <Txt x={552} y={160} size={22} color={DIM} anchor="start">
              example from the docs
            </Txt>
            {r > 0.01 &&
              sources.map((src, k) => {
                const u = smooth(clamp(r * 1.3 - k * 0.15));
                if (u <= 0 || u >= 1) return null;
                const tx = 300;
                const ty = 130;
                const x = lerp(src.x, tx, u);
                const y = lerp(src.y, ty, u) - Math.sin(u * Math.PI) * 30;
                return (
                  <g key={k}>
                    <circle cx={x} cy={y} r={14} fill={READER} opacity={0.3} />
                    <circle cx={x} cy={y} r={8} fill={READER} />
                  </g>
                );
              })}
          </g>
        );
      })()}

      {/* ---- line 7: the model ---- */}
      {g(scene.model) > 0.01 && (
        <g>
          {du > 0.6 && (
            <line x1={mx} y1={my + mr} x2={mx} y2={TY - TH / 2} stroke={MODEL_LIT_LINE} strokeWidth={3} strokeDasharray="5 6" opacity={(du - 0.6) / 0.4} />
          )}
          <ModelBadge id={ID} x={mx} y={my} r={mr * (0.7 + 0.3 * g(scene.model))} label={mLabel} size={mr > 70 ? 36 : 32} opacity={g(scene.model)} flip={flipScale} glow={g(scene.subT)} />
        </g>
      )}
      <Txt x={TX1 - 60} y={TY - TH / 2 - 40} size={28} anchor="end" opacity={g(scene.subLabel)}>
        model: just a subscriber
      </Txt>
      <Txt x={TX1 - 60} y={TY - TH / 2 - 40} size={28} anchor="end" opacity={g(scene.swapLabel)}>
        model A → model B
      </Txt>
      <Txt x={640} y={TY + TH / 2 + 58} size={32} color="#ffd0d3" opacity={g(scene.same)}>
        same agent
      </Txt>

      {/* ---- line 8: readers docked ---- */}
      {READERS.map((r, i) => {
        const op = g(scene.dock[i]);
        if (op <= 0.01) return null;
        const mu = smooth(clamp(marks * 1.5 - i * 0.25));
        const mxp = lerp(TX0 + 30, r.cx, mu);
        return (
          <g key={i}>
            <ReaderIcon kind={r.kind} x={r.cx} y={RX_Y + (1 - op) * 40} s={0.8} opacity={op} />
            <Txt x={r.cx} y={RX_Y + 70} size={28} opacity={op}>
              {r.name}
            </Txt>
            {marks > 0.01 && (
              <g opacity={clamp(marks * 4)}>
                <line x1={r.cx} y1={RX_Y - 34} x2={mxp} y2={TY + TH / 2 + 10} stroke={READER} strokeWidth={2} opacity={0.6} />
                <Marker x={mxp} y={TY + TH / 2 + 4} />
              </g>
            )}
          </g>
        );
      })}
      <Txt x={666} y={RX_Y + 8} size={26} color={READER} opacity={g(scene.ownLabel)}>
        own read position
      </Txt>

      {/* ---- line 9: what it buys ---- */}
      {[
        { x: 70, w: 'survives crashes' },
        { x: 360, w: 'observe anywhere' },
        { x: 650, w: 'resume from any point' },
        { x: 990, w: 'share' },
        { x: 1110, w: 'fork' },
      ].map((f, i) => {
        const op = g(scene.feat[i]);
        if (op <= 0.01) return null;
        return (
          <g key={i} opacity={op}>
            <Tick x={f.x + 12} y={84} r={13} p={op} />
            <Txt x={f.x + 34} y={94} size={28} anchor="start">
              {f.w}
            </Txt>
          </g>
        );
      })}
      {fork > 0.01 && (() => {
        const sx = bx(4) + BW / 2;
        const d = `M${sx} ${TY - 20}C${sx + 40} ${TY - 100} ${sx + 90} 150 ${sx + 170} 150H1070`;
        const op = Math.min(1, g(scene.feat[4]) * 2);
        return (
          <g opacity={op}>
            <path d={d} fill="none" stroke="#7a0f17" strokeWidth={46} strokeLinecap="round" pathLength={1} strokeDasharray={`${fork} 2`} transform="translate(0 4)" />
            <path d={d} fill="none" stroke={RED} strokeWidth={42} strokeLinecap="round" pathLength={1} strokeDasharray={`${fork} 2`} />
            <path d={d} fill="none" stroke={RED_LIT} strokeWidth={3} pathLength={1} strokeDasharray={`${fork} 2`} transform="translate(0 -19)" opacity={0.7} />
            {[0, 1, 2].map((k) => {
              const p = clamp(fork * 4 - 1.6 - k * 0.5);
              return p > 0 ? (
                <rect key={k} x={sx + 220 + k * 80} y={137} width={66} height={26} rx={5} fill={[EV.step, EV.tool, EV.inbox][k]} opacity={p} />
              ) : null;
            })}
            {fork > 0.95 && <circle cx={1070} cy={150} r={14} fill="#fff4f5" opacity={(fork - 0.95) * 20} />}
          </g>
        );
      })()}

      {/* ---- line 10: the thesis ---- */}
      {g(scene.thesis) > 0.01 && (
        <g opacity={g(scene.thesis)} transform={`translate(0 ${(1 - g(scene.thesis)) * 12})`}>
          <text x={600} y={118} fontSize={52} fontWeight={800} fontFamily="inherit" textAnchor="middle" fill={INK} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 8 }}>
            The agent is the <tspan fill={RED_LIT}>durable stream</tspan>
          </text>
        </g>
      )}
      {g(scene.projT) > 0.01 && (
        <g opacity={g(scene.projT)}>
          {[0, 1, 2].map((k) => (
            <line key={k} x1={110 + k * 70} y1={TY + TH / 2 + 6} x2={110 + k * 70} y2={350} stroke={TABLE} strokeWidth={2} strokeDasharray="3 6" opacity={0.6} />
          ))}
          <TablePanel x={70} y={350} w={300} h={108} title="projection" titleSize={28}>
            <rect x={88} y={412} width={180} height={14} rx={7} fill={TABLE} opacity={0.35} />
            <rect x={88} y={434} width={240} height={14} rx={7} fill={TABLE} opacity={0.35} />
          </TablePanel>
        </g>
      )}
      {g(scene.subT) > 0.01 && (
        <g opacity={g(scene.subT)}>
          <Txt x={TX1 - 60} y={TY - TH / 2 - 40} size={28} anchor="end" color="#c4b5fd">
            subscriber
          </Txt>
          <Bracket x0={READERS[0].cx - 50} x1={READERS[2].cx + 50} y={RX_Y + 84} color={READER} />
          <Txt x={(READERS[0].cx + READERS[2].cx) / 2} y={RX_Y + 128} size={28} color={READER}>
            subscribers
          </Txt>
        </g>
      )}
    </Camera>
  );
}
const MODEL_LIT_LINE = '#b79cff';

export const vizScene = () => scene;
