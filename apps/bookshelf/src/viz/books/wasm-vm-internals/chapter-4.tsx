// Linux in a Tab, chapter 4: one long line of the machine's history — a wall of freezes, then keyframes and a thin log, then a tape.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CastDefs,
  Cross,
  DIM,
  Drum,
  Glow,
  HOT,
  HOT_LIT,
  INK,
  Label,
  LockIcon,
  SEAL,
  Node,
  PEER,
  PEER_LIT,
  RIGHT,
  SOFT,
  StageLight,
  TAB_LIT,
  TROUBLE,
  TabFrame,
  Tag,
  Tick,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  prog,
  rgba,
  smooth,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'wasm-vm-internals-4';

// ---------------------------------------------------------------------------- the line
const LX0 = 110;
const LX1 = 1170;
const LY = 400;
const LW = LX1 - LX0;
const at = (u: number) => LX0 + u * LW;
const AGENT = '#a78bfa';

// The arithmetic, as the plan gives it: 11,530,215 bytes × 10,000,000 a second ≥ 115 TB a second.
const SNAP_BYTES = 11_530_215;
const IPS = 10_000_000;
const TB_PER_S = (SNAP_BYTES * IPS) / 1e12; // 115.3

// The inputs that come in from outside (positions are an illustration, not a recording).
const KINDS = [
  { name: 'typed keys', color: TAB_LIT, word: 'typed' },
  { name: 'disk read done', color: HOT, word: 'disk' },
  { name: 'network arrival', color: PEER_LIT, word: 'network' },
  { name: 'random bytes', color: AGENT, word: 'random' },
  { name: 'interrupts', color: INK, word: 'interrupt' },
];
const INPUTS = (() => {
  const r = mulberry32(21);
  const list: { u: number; k: number }[] = [];
  for (let k = 0; k < 5; k++) {
    const n = k === 4 ? 16 : 6;
    for (let j = 0; j < n; j++) list.push({ u: k === 4 ? (j + 0.5) / n : 0.04 + r() * 0.92, k });
  }
  return list;
})();
const KEYS = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map((u) => 0.03 + u * 0.88);
const TARGET = 0.34; // the moment we seek to
const KEY_BEFORE = KEYS.filter((k) => k <= TARGET).slice(-1)[0];

// Memory pages of a keyframe: a few are dirty.
const PCOLS = 12;
const PROWS = 7;
const DIRTY = new Set([5, 17, 18, 40, 41, 63, 70]);

const LEDGER_HAVE = ['Deterministic execution', 'Keyframes on instructions', 'Dirty page maps', 'A deduping store', 'One core'];
const HAVE_WORDS = ['Deterministic', 'Keyframes', 'Dirty', 'deduping', 'one core'];
const LEDGER_MISS = ['Full recorder', 'Full replay mode', 'Scrubbing'];
const MISS_WORDS = ['full recorder', 'full replay', 'scrubbing'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the goal
  const line = prog(tl, 'line', 0.05, 1.3, ease.draw);
  const goal = vis(tl, 'goal', voice.on(0, 'Linux'), voice.at(1) + 0.4, 0.5, 0.5);
  const head = tl.channel('head', 0.92);
  tl.tween(head, 0.45, { at: voice.on(0, 'rewind'), dur: 1.4, ease: ease.move });
  tl.tween(head, 0.92, { at: voice.on(0, 'obvious'), dur: 1.0, ease: ease.move });
  const shutter = vis(tl, 'shutter', voice.on(0, 'obvious'), voice.on(1, 'Each'), 0.4, 0.5);
  const blank = vis(tl, 'blank', voice.on(0, 'arithmetic'), voice.on(1, 'That is') , 0.5, 0.4);

  // 1 — a freeze per instruction
  const wall = prog(tl, 'wall', voice.on(1, 'every instruction'), voice.end(1) - voice.on(1, 'every instruction'), ease.linear);
  const wallV = vis(tl, 'wallV', voice.on(1, 'every instruction'), voice.on(2, 'almost') + 0.4, 0.4, 0.7);
  const mb = vis(tl, 'mb', voice.on(1, 'eleven'), voice.on(2, 'almost') + 0.4, 0.5, 0.5);
  const ips = vis(tl, 'ips', voice.on(1, 'ten million'), voice.end(2), 0.5, 0.5);
  const total = tl.channel('total', 0);
  tl.tween(total, TB_PER_S, { at: voice.on(1, 'hundred'), dur: 1.3, ease: ease.enter });
  const totalV = vis(tl, 'totalV', voice.on(1, 'hundred'), voice.end(2) + 0.2, 0.4, 0.5);
  const totalSmall = prog(tl, 'totalSmall', voice.on(2, 'almost'), 1.0, ease.move);

  // 2 — almost nothing new; a machine is a function
  const twins = vis(tl, 'twins', voice.on(2, 'almost'), voice.on(2, 'A machine') - 0.2, 0.6, 0.5);
  const diff = prog(tl, 'diff', voice.on(2, 'nothing'), 0.8, ease.enter);
  const fn = vis(tl, 'fn', voice.on(2, 'A machine') - 0.1, voice.at(3) + 0.6, 0.6, 0.6);
  const run1 = prog(tl, 'run1', voice.on(2, 'give'), 2 * (voice.on(2, 'next state') - voice.on(2, 'give')) - 0.8, ease.linear);
  const run2 = prog(tl, 'run2', voice.on(2, 'every time') - 0.4, 0.9, ease.move);

  // 3 — record the arrows coming in
  const arrows = vis(tl, 'arrows', voice.on(3, 'arrows'), undefined, 0.5);
  const drop = prog(tl, 'drop', voice.on(3, 'arrows'), 1.2, ease.enter);
  const browserL = vis(tl, 'browserL', voice.on(9, 'browser') - 0.1, voice.at(10) - 0.1, 0.4, 0.5);
  const kinds = KINDS.map((k, i) => prog(tl, `kind${i}`, voice.on(3, k.word) - 0.1, 0.6, ease.enter));
  const kindL = vis(tl, 'kindL', voice.on(3, 'typed'), voice.at(4) + 0.4, 0.4, 0.5);

  // 4 — one fingerprint, native and browser
  const fp = prog(tl, 'fp', voice.on(4, 'fingerprint'), 0.6, ease.pop);
  const fpV = vis(tl, 'fpV', voice.on(4, 'fingerprint'), voice.at(5) + 0.4, 0.4, 0.5);
  const gate = vis(tl, 'gate', voice.on(4, 'build gate'), voice.at(5) + 0.4, 0.5, 0.5);
  const native = prog(tl, 'native', voice.on(4, 'same program'), 0.8, ease.move);
  const browser = prog(tl, 'browser', voice.on(4, 'browser'), 0.6, ease.move);
  const golden = vis(tl, 'golden', voice.on(4, 'same fingerprint') - 0.1, voice.at(5) + 0.4, 0.4, 0.5);

  // 5 — time is instructions
  const ruler = prog(tl, 'ruler', voice.on(5, 'retired'), 1.0, ease.move);
  const flag = prog(tl, 'flag', voice.on(5, 'Instruction'), 0.7, ease.pop);
  const flagV = vis(tl, 'flagV', voice.on(5, 'Instruction'), voice.at(7) - 0.2, 0.4, 0.5);
  const twoThirty = vis(tl, 'twoThirty', voice.on(5, 'Half'), voice.end(5) + 0.4, 0.4, 0.7);

  // 6 — keyframes and a thin log
  const keys = prog(tl, 'keys', voice.on(6, 'Keyframes'), 1.2, ease.linear);
  const log = prog(tl, 'log', voice.on(6, 'thin log'), 1.4, ease.linear);
  const keyL = vis(tl, 'keyL', voice.on(6, 'Keyframes'), voice.at(7) - 0.2, 0.5, 0.5);
  const logL = vis(tl, 'logL', voice.on(6, 'thin log'), voice.at(7) - 0.2, 0.5, 0.5);
  const tower = vis(tl, 'tower', voice.on(6, 'megabytes'), voice.at(7) - 0.2, 0.5, 0.5);
  const towerX = prog(tl, 'towerX', voice.on(6, 'terabytes'), 0.5, ease.enter);

  // 7 — restore, then replay
  const seek = vis(tl, 'seek', voice.on(7, 'reach'), voice.at(8) - 0.1, 0.5, 0.5);
  const restore = prog(tl, 'restore', voice.on(7, 'restore'), 0.6, ease.enter);
  const replay = prog(tl, 'replay', voice.on(7, 'replay'), 1.0, ease.move);
  const step = prog(tl, 'step', voice.on(7, 'one instruction') - 0.1, 0.5, ease.move);
  const again = prog(tl, 'again', voice.on(7, 'asking'), 1.2, ease.move);

  // 8 — dirty pages, shared
  const open = prog(tl, 'open', voice.at(8) + 0.3, 1.0, ease.move);
  const openV = vis(tl, 'openV', voice.at(8) + 0.3, voice.at(9) - 0.1, 0.5, 0.5);
  const dirty = prog(tl, 'dirty', voice.on(8, 'dirty'), 0.8, ease.enter);
  const storeV = vis(tl, 'storeV', voice.on(8, 'content-addressed'), voice.at(9) - 0.1, 0.5, 0.5);
  const write = prog(tl, 'write', voice.on(8, 'Store only'), 1.0, ease.move);
  const share = prog(tl, 'share', voice.on(8, 'share'), 0.8, ease.draw);

  // 9 — resume reads live; replay must not
  const taps = vis(tl, 'taps', voice.on(9, 'restores'), voice.at(10) - 0.1, 0.5, 0.5);
  const tapA = prog(tl, 'tapA', voice.on(9, 'wall clock'), 0.6, ease.draw);
  const tapB = prog(tl, 'tapB', voice.on(9, 'randomness'), 0.6, ease.draw);
  const wrong = prog(tl, 'wrong', voice.on(9, 'exactly wrong'), 0.5, ease.enter);
  const fromLog = prog(tl, 'fromLog', voice.on(9, 'take those'), 1.0, ease.move);
  const mode = vis(tl, 'mode', voice.on(9, 'mode'), voice.at(10) - 0.1, 0.5, 0.5);

  // 10 — the honest ledger
  const ledger = vis(tl, 'ledger', voice.on(10, 'honest'), voice.at(11) - 0.1, 0.5, 0.5);
  const have = HAVE_WORDS.map((w, k) => prog(tl, `have${k}`, voice.on(10, w) - 0.1, 0.5, ease.enter));
  const missV = vis(tl, 'missV', voice.on(10, 'Missing'), voice.at(11) - 0.1, 0.4, 0.5);
  const miss = MISS_WORDS.map((w, k) => prog(tl, `miss${k}`, voice.on(10, w) - 0.1, 0.5, ease.enter));

  // 11 — an append-only stream
  const tape = prog(tl, 'tape', voice.on(11, 'somewhere'), 1.2, ease.move);
  const tapeL = vis(tl, 'tapeL', voice.on(11, 'append-only'), voice.at(12) - 0.1, 0.5, 0.5);
  const append = tl.channel('append', 0);
  tl.tween(append, 1, { at: voice.on(11, 'append-only'), dur: voice.on(11, 'not appending') - voice.on(11, 'append-only'), ease: ease.linear });
  const pause = vis(tl, 'pause', voice.on(11, 'not appending'), voice.at(12) - 0.1, 0.4, 0.5);
  const tail = prog(tl, 'tail', voice.on(11, 'restoring'), 1.6, ease.move);
  const tailV = vis(tl, 'tailV', voice.on(11, 'restoring'), voice.at(12) - 0.1, 0.3, 0.5);
  const machineL = vis(tl, 'machineL', voice.on(11, 'machine itself'), voice.on(11, 'Suspend'), 0.4, 0.5);

  // 12 — the agent is another input
  const agent = prog(tl, 'agent', voice.on(12, 'agent'), 1.0, ease.move);
  const agentMarks = prog(tl, 'agentMarks', voice.on(12, 'every command'), 2.4, ease.linear);
  const oneRec = vis(tl, 'oneRec', voice.on(12, 'one recording'), voice.at(13) - 0.1, 0.5, 0.5);
  const another = vis(tl, 'another', voice.on(12, 'another'), voice.at(13) - 0.1, 0.4, 0.5);

  // 13 — replicas
  const reps = prog(tl, 'reps', voice.on(13, 'subscribes'), 1.2, ease.move);
  const sealed = prog(tl, 'sealed', voice.on(13, 'sealed'), 0.6, ease.enter);
  const truth = vis(tl, 'truth', voice.on(13, 'stream is the truth') - 0.2, voice.at(14) - 0.1, 0.5, 0.5);
  const cache = vis(tl, 'cache', voice.on(13, 'Every copy'), voice.at(14) - 0.1, 0.5, 0.5);
  const repsOff = prog(tl, 'repsOff', voice.at(14) - 0.2, 0.6, ease.move);

  // 14 — whole-computer time travel
  const scrub = vis(tl, 'scrub', voice.on(14, 'Run'), voice.at(15) - 0.1, 0.5, 0.5);
  const jump = prog(tl, 'jump', voice.on(14, 'Run'), 0.7, ease.move);
  const back = prog(tl, 'back', voice.on(14, 'step'), 0.4, ease.move);
  const value = prog(tl, 'value', voice.on(14, 'value'), 0.5, ease.enter);
  const proc = vis(tl, 'proc', voice.on(14, 'one process'), voice.at(15) - 0.1, 0.4, 0.5);
  const grow = [voice.on(14, 'kernel'), voice.on(14, 'filesystem'), voice.on(14, 'agent')].map((a, k) => prog(tl, `grow${k}`, a - 0.1, 0.6, ease.move));
  const countL = vis(tl, 'countL', voice.on(14, 'addressable') - 0.1, voice.at(15) - 0.1, 0.4, 0.5);

  // 15 — the shape is exact
  const fin = prog(tl, 'fin', voice.at(15), 1.0, ease.move);
  const slot = vis(tl, 'slot', voice.on(15, 'full recorder'), undefined, 0.5);
  const braid = [voice.on(15, 'a machine'), voice.on(15, 'user'), voice.on(15, 'agent')].map((a, k) => prog(tl, `braid${k}`, a - 0.1, 0.6, ease.enter));
  const checks = prog(tl, 'checks', voice.on(15, 'checkpoints') - 0.3, 0.8, ease.linear);
  const proven = vis(tl, 'proven', voice.on(15, 'proven') - 0.15, undefined, 0.4);

  return {
    tl, clock, line, goal, head, shutter, blank, wall, wallV, mb, ips, total, totalV, totalSmall, twins, diff, fn, run1, run2,
    arrows, drop, browserL, tailV, kinds, kindL, fp, fpV, gate, native, browser, golden, ruler, flag, flagV, twoThirty, keys, log, keyL, logL, tower,
    towerX, seek, restore, replay, step, again, open, openV, dirty, storeV, write, share, taps, tapA, tapB, wrong, fromLog, mode,
    ledger, have, missV, miss, tape, tapeL, append, pause, tail, machineL, agent, agentMarks, oneRec, another, reps, truth, cache,
    repsOff, sealed, scrub, jump, back, value, proc, grow, countL, fin, slot, braid, checks, proven,
  };
}
const scene = buildScene();
type Ch = Parameters<SceneState['get']>[0];

// ---------------------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const g = (ch: unknown) => s.get(ch as Ch) as number;
  const t = g(scene.clock);
  const parts: ReactNode[] = [];
  const add = (n: ReactNode) => parts.push(n);

  const lineP = g(scene.line);
  const tape = g(scene.tape);
  const fin = g(scene.fin);
  const ledger = g(scene.ledger);
  const openV = g(scene.openV);
  const fnV = g(scene.fn);
  const twins = g(scene.twins);
  const lineHide = Math.max(ledger, openV, fnV * 0.999, twins * 0.999, g(scene.taps), fin);
  const lineOp = 1 - lineHide;

  // ------------------------------------------------ the line of history (the slow life: a drifting shimmer)
  if (lineOp > 0.01) {
    const ticks: ReactNode[] = [];
    const rl = g(scene.ruler);
    const N = 53;
    for (let k = 0; k <= N; k++) {
      const u = k / N;
      const x = at(u);
      if (u > lineP) break;
      const major = k % 13 === 0;
      const shimmer = 0.35 + 0.25 * Math.sin(k * 0.6 - t * 1.4);
      ticks.push(<line key={k} x1={x} x2={x} y1={LY - (major ? 12 : 6)} y2={LY + (major ? 12 : 6)} stroke={SOFT} strokeWidth={major ? 2 : 1.2} opacity={shimmer + (major ? 0.3 : 0)} />);
    }
    const th = tape;
    add(
      <g key="line" opacity={lineOp}>
        {th > 0.01 && <rect x={LX0} y={LY - 26 * th} width={LW} height={52 * th} rx={10} fill={`url(#${UID}-tape)`} stroke={rgba(TAB_LIT, 0.5)} strokeWidth={1.5} opacity={th} />}
        <line x1={LX0} x2={at(lineP)} y1={LY} y2={LY} stroke={SOFT} strokeWidth={2.5} />
        {ticks}
        <Label x={LX0} y={lerp(LY + 50, LY + 110, g(scene.arrows))} text={rl > 0.5 ? 'retired instructions →' : 'time →'} size={24} color={SOFT} anchor="start" opacity={lineP * (1 - g(scene.kindL)) * (1 - tape) * (1 - g(scene.wallV))} />
      </g>,
    );
  }

  // ------------------------------------------------ 0 — the goal and the playhead
  {
    const gv = g(scene.goal);
    add(<Label key="goal" x={640} y={170} text="Goal: rewind a Linux machine" size={40} weight={700} opacity={gv} />);
    const hv = (1 - g(scene.wallV)) * lineOp * (1 - g(scene.keys));
    if (hv > 0.01 && t < voice.at(2)) {
      const hx = at(g(scene.head));
      add(
        <g key="head" opacity={hv}>
          <line x1={hx} x2={hx} y1={LY - 70} y2={LY + 30} stroke={TAB_LIT} strokeWidth={3} />
          <path d={`M${hx - 12},${LY - 84} h24 l-12,16 z`} fill={TAB_LIT} />
          <Label x={hx} y={LY - 100} text="now" size={24} color={TAB_LIT} />
        </g>,
      );
    }
    const sh = g(scene.shutter);
    if (sh > 0.01) {
      const flashes: ReactNode[] = [];
      for (let k = 0; k < 14; k++) {
        const u = (k + 0.5) / 14;
        const ph = (t * 3 - k * 0.25) % 1;
        flashes.push(<circle key={k} cx={at(u)} cy={LY - 30} r={6 + 6 * ph} fill="none" stroke={INK} strokeWidth={2} opacity={sh * (1 - ph)} />);
      }
      add(<g key="shutter">{flashes}</g>);
      add(<Label key="shL" x={640} y={LY - 70} text="freeze it at every step?" size={28} color={SOFT} opacity={sh * (1 - g(scene.wallV))} />);
    }
    add(<Label key="blank" x={LX1 - 30} y={LY - 30} text="= ?" size={44} weight={700} color={HOT_LIT} anchor="end" opacity={g(scene.blank)} />);
  }

  // ------------------------------------------------ 1 — the wall of freezes
  {
    const wv = g(scene.wallV);
    if (wv > 0.01) {
      const w = g(scene.wall);
      const cols = 26;
      const bw = LW / cols;
      const blocks: ReactNode[] = [];
      for (let c = 0; c < cols; c++) {
        const h = Math.max(0, w * 30 - c * 0.35) * 34; // grows past the top of the stage
        const n = Math.min(10, Math.floor(h / 34));
        for (let r = 0; r < n; r++) {
          const y = LY - 8 - (r + 1) * 34;
          blocks.push(<rect key={`${c}-${r}`} x={LX0 + c * bw + 2} y={y} width={bw - 4} height={30} rx={3} fill={mix('#1a2630', TAB_LIT, 0.35 + 0.1 * Math.sin(c + r))} stroke={rgba(TAB_LIT, 0.6)} strokeWidth={1} />);
        }
      }
      const small = g(scene.totalSmall);
      add(<g key="wall" opacity={wv}>{blocks}</g>);
      add(
        <g key="mbL" opacity={g(scene.mb) * wv}>
          <rect x={LX0 - 4} y={LY - 46} width={bw + 4} height={38} rx={4} fill="none" stroke={HOT_LIT} strokeWidth={2.5} />
          <Label x={LX0 + bw + 14} y={LY + 46} text="each freeze ≥ 11.5 MB" size={30} color={HOT_LIT} anchor="start" />
        </g>,
      );
      void small;
    }
    const iv = g(scene.ips);
    const tv = g(scene.totalV);
    const sm = g(scene.totalSmall);
    if (iv > 0.01 || tv > 0.01) {
      const x = lerp(640, 1060, sm);
      const y = lerp(230, 78, sm);
      add(
        <g key="tot">
          <rect x={lerp(260, 900, sm)} y={lerp(130, 40, sm)} width={lerp(760, 330, sm)} height={lerp(170, 82, sm)} rx={16} fill="rgba(8,12,18,0.88)" opacity={Math.max(iv, tv)} />
          <Label x={x} y={y - lerp(50, 22, sm)} text="× an assumed 10,000,000 a second" size={lerp(34, 22, sm)} color={SOFT} opacity={iv} />
          <Label x={x} y={y + lerp(40, 22, sm)} text={`≥ ${Math.round(g(scene.total))} TB every second`} size={lerp(72, 30, sm)} weight={700} color={TROUBLE} opacity={tv} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 2 — two neighbouring freezes; a machine is a function
  if (twins > 0.01) {
    const df = g(scene.diff);
    const grid = (x0: number, y0: number, specks: boolean) => {
      const cells: ReactNode[] = [];
      for (let r = 0; r < 10; r++)
        for (let c = 0; c < 14; c++) {
          const v = Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1;
          const changed = specks && (r * 14 + c === 37 || r * 14 + c === 102);
          cells.push(<rect key={`${r}-${c}`} x={x0 + c * 20} y={y0 + r * 20} width={18} height={18} rx={2} fill={changed ? mix('#2a3a48', HOT, df) : mix('#16222c', '#5b8fd0', v * 0.6)} />);
          if (changed && df > 0.5) cells.push(<rect key={`g${r}-${c}`} x={x0 + c * 20 - 6} y={y0 + r * 20 - 6} width={30} height={30} rx={6} fill="none" stroke={HOT_LIT} strokeWidth={2} opacity={df} />);
        }
      return cells;
    };
    add(
      <g key="twins" opacity={twins}>
        <g>{grid(200, 200, false)}</g>
        <g>{grid(800, 200, true)}</g>
        <Label x={340} y={180} text="freeze at step n" size={26} color={SOFT} />
        <Label x={940} y={180} text="step n + 1" size={26} color={SOFT} />
        <Label x={640} y={320} text="≈" size={72} color={SOFT} />
        <Label x={640} y={460} text="almost nothing new" size={34} color={HOT_LIT} opacity={df} />
      </g>,
    );
  }
  if (fnV > 0.01) {
    const r1 = g(scene.run1);
    const r2 = g(scene.run2);
    const box = { x: 520, y: 180, w: 240, h: 150 };
    const row = (y: number, u: number, k: string) => (
      <g key={k}>
        <rect x={lerp(200, box.x - 120, Math.min(1, u * 2))} y={y - 22} width={100} height={44} rx={8} fill="#183f4a" stroke={TAB_LIT} strokeWidth={2} opacity={clamp01(u * 4)} />
        <text x={lerp(250, box.x - 70, Math.min(1, u * 2))} y={y + 8} fontSize={22} fontWeight={700} fill={INK} textAnchor="middle" opacity={clamp01(u * 4)}>
          state
        </text>
        <rect x={lerp(200, box.x - 120, Math.min(1, u * 2))} y={y + 30} width={100} height={44} rx={8} fill="#3a2d16" stroke={HOT} strokeWidth={2} opacity={clamp01(u * 4)} />
        <text x={lerp(250, box.x - 70, Math.min(1, u * 2))} y={y + 60} fontSize={22} fontWeight={700} fill={INK} textAnchor="middle" opacity={clamp01(u * 4)}>
          inputs
        </text>
        <rect x={lerp(box.x + box.w / 2 - 70, box.x + box.w + 30, clamp01(u * 2 - 1))} y={y} width={140} height={48} rx={8} fill="#123a2a" stroke={PEER_LIT} strokeWidth={2} opacity={clamp01(u * 2 - 1)} />
        <text x={lerp(box.x + box.w / 2, box.x + box.w + 100, clamp01(u * 2 - 1))} y={y + 32} fontSize={22} fontWeight={700} fill={INK} textAnchor="middle" opacity={clamp01(u * 2 - 1)}>
          next state
        </text>
      </g>
    );
    add(
      <g key="fn" opacity={fnV}>
        <Glow uid={UID} kind="gTab" x={box.x + box.w / 2} y={box.y + box.h / 2 + 30} r={200} opacity={0.6} />
        <rect x={box.x} y={box.y} width={box.w} height={box.h + 60} rx={18} fill={`url(#${UID}-fnbox)`} stroke={TAB_LIT} strokeWidth={2.5} />
        <Label x={box.x + box.w / 2} y={box.y + 110} text="machine" size={36} weight={700} />
        <Label x={box.x + box.w / 2} y={box.y - 20} text="a machine is a function" size={30} color={TAB_LIT} />
        {row(box.y + 70, r1, 'r1')}
        {r2 > 0.01 && r2 < 0.99 && <rect x={box.x - 6} y={box.y - 6} width={box.w + 12} height={box.h + 72} rx={22} fill="none" stroke={PEER_LIT} strokeWidth={3} opacity={bump(r2)} />}
        {r2 > 0.9 && <Tick x={box.x + box.w + 200} y={box.y + 140} s={1} p={clamp01((r2 - 0.9) * 10)} />}
        <Label x={box.x + box.w / 2} y={box.y + box.h + 110} text="same in, same out, every time" size={28} color={PEER_LIT} opacity={clamp01(r2 * 2 - 1)} />
      </g>,
    );
  }

  // ------------------------------------------------ 3 — inputs arriving from outside
  {
    const av = g(scene.arrows) * lineOp * (1 - g(scene.keys) * 0.0);
    if (av > 0.01) {
      const ks = scene.kinds.map((c) => g(c));
      const logP = g(scene.log);
      const keysP = g(scene.keys);
      const marks: ReactNode[] = [];
      const dr = g(scene.drop);
      INPUTS.forEach((m, i) => {
        const u = Math.max(ks[m.k], clamp01(dr * 3 - (i % 7) * 0.25) * 0.999);
        if (u <= 0.01) return;
        const colr = mix(DIM, KINDS[m.k].color, ks[m.k]);
        const x = at(m.u);
        const thin = keysP > 0 ? 1 : 0;
        const len = lerp(lerp(70, 26, thin), 26, 0);
        const d = m.k === 4 ? 0 : 1;
        const yTop = LY + 8;
        const yBot = yTop + len * u;
        marks.push(
          <g key={i}>
            {d ? <line x1={x} x2={x} y1={yBot} y2={yTop} stroke={colr} strokeWidth={lerp(3, 2, thin)} /> : <line x1={x} x2={x} y1={LY - 14} y2={LY + 14} stroke={colr} strokeWidth={2} opacity={u} />}
            {d && <path d={`M${x - 6},${yTop + 10} l6,-10 l6,10`} fill={colr} opacity={u} />}
          </g>,
        );
      });
      void logP;
      add(<g key="inputs" opacity={av}>{marks}</g>);
      const kl = g(scene.kindL);
      if (kl > 0.01) {
        KINDS.forEach((k, i) => {
          add(<Label key={`kl${i}`} x={180 + i * 230} y={LY + 120} text={k.name} size={28} color={k.color} opacity={kl * ks[i]} />);
        });
        add(<Label key="kinT" x={640} y={LY - 90} text="record only what comes in" size={32} opacity={kl} />);
      }
    }
  }

  // ------------------------------------------------ 4 — one fingerprint, two builds
  {
    const fv = g(scene.fpV);
    if (fv > 0.01) {
      const fp = g(scene.fp);
      const nv = g(scene.native);
      const bv = g(scene.browser);
      const gt = g(scene.gate);
      const gd = g(scene.golden);
      const FX = 1110;
      const Finger = ({ x, y, sc, op }: { x: number; y: number; sc: number; op: number }) => (
        <g opacity={op} transform={`translate(${x},${y}) scale(${sc})`}>
          <circle r={34} fill="#0f1c24" stroke={TAB_LIT} strokeWidth={2.5} />
          {[8, 15, 22].map((r) => (
            <path key={r} d={`M${-r},6 A${r},${r} 0 0 1 ${r},6`} fill="none" stroke={TAB_LIT} strokeWidth={2.5} />
          ))}
          <path d="M0,-2 v16" stroke={TAB_LIT} strokeWidth={2.5} />
        </g>
      );
      add(
        <g key="fp" opacity={fv}>
          <Finger x={FX} y={LY - 80} sc={lerp(0.4, 1, fp)} op={clamp01(fp * 2)} />
          <Label x={FX - 50} y={LY - 72} text="one fingerprint" size={28} color={TAB_LIT} anchor="end" opacity={fp} />
          <g opacity={gt}>
            <rect x={FX - 140} y={110} width={36} height={130} rx={8} fill={rgba(RIGHT, 0.15)} stroke={RIGHT} strokeWidth={2} />
            <Label x={FX - 122} y={96} text="build gate" size={24} color={RIGHT} />
          </g>
          <g opacity={nv}>
            <line x1={LX0} x2={lerp(LX0, FX - 30, nv)} y1={145} y2={145} stroke={SOFT} strokeWidth={2} />
            <Label x={LX0} y={128} text="native run" size={28} color={SOFT} anchor="start" />
            <Finger x={FX} y={145} sc={0.75} op={clamp01(nv * 2 - 1)} />
          </g>
          <g opacity={bv}>
            <line x1={LX0} x2={lerp(LX0, FX - 30, bv)} y1={210} y2={210} stroke={SOFT} strokeWidth={2} />
            <Label x={LX0} y={193} text="browser run" size={28} color={SOFT} anchor="start" />
            <Finger x={FX} y={210} sc={0.75} op={clamp01(bv * 2 - 1)} />
          </g>
          <g opacity={gd * bv}>
            <path d={`M${FX + 36},145 h20 v65 h-20`} fill="none" stroke={PEER_LIT} strokeWidth={2.5} />
            <Tick x={FX + 82} y={178} s={0.8} p={bv} />
          </g>
        </g>,
      );
    }
  }

  // ------------------------------------------------ 5 — instruction four billion is a place
  {
    const fv = g(scene.flagV) * lineOp;
    if (fv > 0.01) {
      const fl = g(scene.flag);
      const fx = at(0.62);
      add(
        <g key="flag" opacity={fv}>
          <line x1={fx} x2={fx} y1={LY} y2={LY - 120 * fl} stroke={HOT_LIT} strokeWidth={3} />
          <path d={`M${fx},${LY - 120 * fl} l48,14 l-48,14 z`} fill={HOT} opacity={fl} />
          <Label x={fx} y={LY - 140} text="instruction 4,000,000,000" size={30} weight={700} color={HOT_LIT} opacity={fl * (1 - g(scene.keys))} />
          <Label x={fx + 60} y={LY - 90} text="a place you can return to" size={26} color={SOFT} anchor="start" opacity={fl * (1 - g(scene.keys))} />
        </g>,
      );
    }
    const tt = g(scene.twoThirty);
    if (tt > 0.01) {
      const cx = 200;
      const cy = 170 - (1 - tt) * 20 + Math.sin(t * 1.5) * 6;
      add(
        <g key="230" opacity={tt}>
          <circle cx={cx} cy={cy} r={48} fill="#10161d" stroke={DIM} strokeWidth={3} strokeDasharray="6 5" />
          <line x1={cx} y1={cy} x2={cx} y2={cy + 30} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={cx + 18} y2={cy + 6} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <Label x={cx + 70} y={cy + 10} text="2:30 is not a place" size={28} color={SOFT} anchor="start" />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 6–7 — keyframes, the thin log, the seek
  {
    const kp = g(scene.keys);
    const kv = kp * lineOp * (1 - tape);
    if (kv > 0.01) {
      const rs = g(scene.restore);
      const rp = g(scene.replay);
      const st = g(scene.step);
      const ag = g(scene.again);
      const blocks: ReactNode[] = [];
      KEYS.forEach((u, k) => {
        const on = clamp01(kp * KEYS.length - k);
        const isB = u === KEY_BEFORE && rs > 0;
        blocks.push(
          <g key={k} opacity={on}>
            {isB && <Glow uid={UID} kind="gHot" x={at(u)} y={LY - 40} r={70} opacity={rs} />}
            <rect x={at(u) - 15} y={LY - 78 * on} width={30} height={78 * on} rx={4} fill={isB ? mix('#3a2d16', HOT, rs) : `url(#${UID}-key)`} stroke={isB ? HOT_LIT : rgba(HOT, 0.8)} strokeWidth={1.5} />
          </g>,
        );
      });
      add(<g key="keys">{blocks}</g>);
      const logP = g(scene.log);
      if (logP > 0.01) {
        const dots: ReactNode[] = [];
        for (let k = 0; k < 120; k++) {
          const u = (k + 0.5) / 120;
          if (u > logP) break;
          dots.push(<rect key={k} x={at(u * 0.96 + 0.02) - 1} y={LY + 6} width={2} height={10} fill={KINDS[k % 5].color} opacity={0.8} />);
        }
        add(<g key="log">{dots}</g>);
      }
      add(<Label key="keyL" x={at(KEYS[1])} y={LY - 100} text="keyframe: rare and big" size={28} color={HOT_LIT} anchor="start" opacity={g(scene.keyL)} />);
      add(<Label key="logL" x={at(0.5)} y={LY + 56} text="input log: constant and thin" size={28} color={SOFT} opacity={g(scene.logL)} />);
      const tw = g(scene.tower);
      if (tw > 0.01) {
        add(
          <g key="tower" opacity={tw}>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <rect key={k} x={1120} y={200 - k * 22} width={40} height={20} rx={2} fill={mix('#1a2630', TAB_LIT, 0.35)} stroke={rgba(TAB_LIT, 0.6)} />
            ))}
            <Label x={1140} y={250} text="115 TB/s" size={24} color={TROUBLE} />
            <Cross x={1140} y={150} s={2} p={g(scene.towerX)} />
            <Label x={920} y={150} text="megabytes a minute" size={28} color={PEER_LIT} />
            <Label x={920} y={184} text="an estimate" size={22} color={SOFT} />
          </g>,
        );
      }
      const sv = g(scene.seek);
      if (sv > 0.01) {
        const tgtU = TARGET - st * 0.012 * (1 - 0) ;
        const tx = at(tgtU);
        const kx = at(KEY_BEFORE);
        const runU = ag > 0 ? smooth(ag) : smooth(rp);
        const mx = lerp(kx, tx, runU);
        add(
          <g key="seek" opacity={sv}>
            <line x1={tx} x2={tx} y1={LY - 130} y2={LY + 20} stroke={TAB_LIT} strokeWidth={3} />
            <path d={`M${tx - 12},${LY - 144} h24 l-12,16 z`} fill={TAB_LIT} />
            <Label x={tx + 18} y={LY - 128} text={st > 0.5 ? 'one instruction back' : 'any moment'} size={26} color={TAB_LIT} anchor="start" />
            <Label x={LX0 + 10} y={190} text="1  Restore the keyframe" size={32} anchor="start" color={HOT_LIT} opacity={rs} />
            <Label x={LX0 + 10} y={236} text="2  Replay the log" size={32} anchor="start" color={TAB_LIT} opacity={clamp01(rp * 3)} />
            {(rp > 0.01 || ag > 0.01) && <circle cx={mx} cy={LY} r={9} fill={TAB_LIT} />}
            {(rp > 0.01 || ag > 0.01) && <line x1={kx} x2={mx} y1={LY} y2={LY} stroke={TAB_LIT} strokeWidth={5} opacity={0.8} />}
          </g>,
        );
      }
    }
  }

  // ------------------------------------------------ 8 — a keyframe opened into pages
  if (openV > 0.01) {
    const op = g(scene.open);
    const dt = g(scene.dirty);
    const sv = g(scene.storeV);
    const wr = g(scene.write);
    const sh = g(scene.share);
    const PW = 22;
    const A = { x: 150, y: 170 };
    const B = { x: 850, y: 170 };
    const S = { x: 640, y: 420 };
    const pages = (o: { x: number; y: number }, lit: boolean, k0: string) => {
      const cells: ReactNode[] = [];
      for (let i = 0; i < PCOLS * PROWS; i++) {
        const c = i % PCOLS;
        const r = Math.floor(i / PCOLS);
        const d = lit && DIRTY.has(i);
        const u = clamp01(op * 1.5 - (c + r) / 30);
        cells.push(<rect key={`${k0}${i}`} x={o.x + c * PW} y={o.y + r * PW} width={PW - 3} height={PW - 3} rx={2} fill={d ? mix('#26323c', HOT, dt) : mix('#26323c', '#3d5466', 0.5 + 0.5 * Math.sin(c * 0.7 + r * 0.5 - t * 2.2))} stroke={d && dt > 0.5 ? HOT_LIT : 'none'} opacity={u} />);
      }
      return cells;
    };
    const flying: ReactNode[] = [];
    [...DIRTY].forEach((i, k) => {
      const c = i % PCOLS;
      const r = Math.floor(i / PCOLS);
      const u = smooth(clamp01(wr * 1.6 - k * 0.08));
      if (u <= 0) return;
      const sx = A.x + c * PW;
      const sy = A.y + r * PW;
      const tx = S.x - 70 + (k % 4) * 36;
      const ty = S.y - 40 + Math.floor(k / 4) * 30;
      flying.push(<rect key={k} x={lerp(sx, tx, u)} y={lerp(sy, ty, u)} width={PW - 3} height={PW - 3} rx={2} fill={HOT} />);
    });
    const links: ReactNode[] = [];
    if (sh > 0.01) {
      for (let k = 0; k < 6; k++) {
        const i = [0, 11, 30, 50, 77, 83][k];
        const c = i % PCOLS;
        const r = Math.floor(i / PCOLS);
        const ax = A.x + c * PW + 9;
        const ay = A.y + r * PW + 9;
        const bx = B.x + c * PW + 9;
        links.push(<path key={k} d={`M${bx},${ay} C${bx - 200},${ay - 80} ${ax + 200},${ay - 80} ${ax},${ay}`} fill="none" stroke={PEER_LIT} strokeWidth={1.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - sh} opacity={0.8} />);
        void bx;
        void ay;
      }
    }
    add(
      <g key="pages" opacity={openV}>
        {pages(A, true, 'a')}
        <Label x={A.x + (PCOLS * PW) / 2} y={A.y - 24} text="keyframe" size={28} color={HOT_LIT} />
        <Label x={A.x + (PCOLS * PW) / 2} y={A.y + PROWS * PW + 40} text="dirty pages lit" size={26} color={HOT_LIT} opacity={dt} />
        <g opacity={sh > 0 ? 1 : 0}>
          {pages(B, false, 'b')}
          <Label x={B.x + (PCOLS * PW) / 2} y={B.y - 24} text="next keyframe" size={28} color={SOFT} />
        </g>
        {links}
        <Label x={640} y={150} text="share the rest" size={28} color={PEER_LIT} opacity={sh} />
        <g opacity={sv}>
          <rect x={S.x - 110} y={S.y - 70} width={220} height={120} rx={14} fill="#0f1820" stroke={SOFT} strokeWidth={2} />
          <Label x={S.x} y={S.y + 84} text="content-addressed store" size={26} color={SOFT} />
        </g>
        {flying}
        <Label x={S.x} y={S.y - 86} text="only changed pages" size={26} color={HOT_LIT} opacity={clamp01(wr * 2)} />
      </g>,
    );
  }

  // ------------------------------------------------ 9 — resume reads live, replay takes from the log
  {
    const tv = g(scene.taps);
    if (tv > 0.01) {
      const ta = g(scene.tapA);
      const tb = g(scene.tapB);
      const wr = g(scene.wrong);
      const fl = g(scene.fromLog);
      const md = g(scene.mode);
      const M = { x: 540, y: 230, w: 300, h: 170 };
      const col = mix(HOT, TROUBLE, wr);
      add(
        <g key="taps" opacity={tv}>
          <rect x={200} y={90} width={880} height={46} rx={12} fill="#10171e" stroke={SOFT} strokeWidth={1.5} opacity={1 - fl} />
          <Label x={300} y={122} text="the browser" size={24} color={SOFT} opacity={(1 - fl) * g(scene.browserL)} />
          <TabFrame uid={UID} x={M.x} y={M.y} w={M.w} h={M.h} />
          <Label x={M.x + M.w / 2} y={M.y + 110} text="restored machine" size={26} color={SOFT} />
          {/* live taps from above */}
          <g opacity={1 - fl}>
            <path d={`M${M.x + 80},136 V${lerp(136, M.y, ta)}`} stroke={col} strokeWidth={8} strokeLinecap="round" />
            <path d={`M${M.x + 220},136 V${lerp(136, M.y, tb)}`} stroke={col} strokeWidth={8} strokeLinecap="round" />
            <Label x={M.x + 60} y={196} text="wall clock" size={26} color={col} anchor="end" opacity={ta} />
            <Label x={M.x + 240} y={196} text="randomness" size={26} color={col} anchor="start" opacity={tb} />
            {[0, 1, 2].map((k) => {
              const ph = (t * 0.9 + k / 3) % 1;
              return (
                <g key={`p${k}`}>
                  <circle cx={M.x + 80} cy={lerp(136, M.y, ph)} r={6} fill={HOT_LIT} opacity={ta > 0.95 ? 1 - ph * 0.5 : 0} />
                  <circle cx={M.x + 220} cy={lerp(136, M.y, (ph + 0.15) % 1)} r={6} fill={HOT_LIT} opacity={tb > 0.95 ? 1 - ph * 0.5 : 0} />
                </g>
              );
            })}
          </g>
          <Label x={M.x + M.w / 2} y={M.y + M.h + 46} text="wrong for replay" size={30} weight={700} color={TROUBLE} opacity={wr * (1 - fl)} />
          <Tag x={1080} y={60} text="Replay mode: design, not built yet" color={HOT} anchor="end" opacity={wr} />
          {/* from the log, below */}
          <g opacity={fl}>
            <line x1={LX0} x2={LX1} y1={LY + 70} y2={LY + 70} stroke={SOFT} strokeWidth={2.5} />
            {Array.from({ length: 40 }, (_, k) => (
              <rect key={k} x={LX0 + 10 + k * 26} y={LY + 64} width={2} height={12} fill={KINDS[k % 5].color} />
            ))}
            <Label x={LX0} y={LY + 110} text="the input log" size={26} color={SOFT} anchor="start" />
            <path d={`M${M.x + 80},${LY + 64} V${M.y + M.h}`} stroke={TAB_LIT} strokeWidth={6} strokeLinecap="round" />
            <path d={`M${M.x + 220},${LY + 64} V${M.y + M.h}`} stroke={TAB_LIT} strokeWidth={6} strokeLinecap="round" />
            {[0, 1, 2].map((k) => {
              const ph = (t * 0.9 + k / 3) % 1;
              return (
                <g key={`q${k}`}>
                  <circle cx={M.x + 80} cy={lerp(LY + 64, M.y + M.h, ph)} r={6} fill={TAB_LIT} />
                  <circle cx={M.x + 220} cy={lerp(LY + 64, M.y + M.h, (ph + 0.5) % 1)} r={6} fill={TAB_LIT} />
                </g>
              );
            })}
          </g>
          <g opacity={md}>
            <rect x={940} y={250} width={220} height={64} rx={32} fill="#111a22" stroke={SOFT} strokeWidth={2} />
            <rect x={lerp(944, 1050, fl)} y={254} width={106} height={56} rx={28} fill={fl > 0.5 ? TAB_LIT : HOT} />
            <text x={997} y={290} fontSize={22} fontWeight={700} fill={fl > 0.5 ? SOFT : '#1b1200'} textAnchor="middle">
              Resume
            </text>
            <text x={1103} y={290} fontSize={22} fontWeight={700} fill={fl > 0.5 ? '#04222a' : SOFT} textAnchor="middle">
              Replay
            </text>
            <Label x={1050} y={350} text="a mode, not a default" size={26} color={SOFT} />
          </g>
        </g>,
      );
    }
  }

  // ------------------------------------------------ 10 — the honest ledger
  if (ledger > 0.01) {
    const hv = scene.have.map((c) => g(c));
    const mv = scene.miss.map((c) => g(c));
    const missV = g(scene.missV);
    add(
      <g key="ledger" opacity={ledger}>
        <Label x={130} y={120} text="Here" size={36} weight={700} color={RIGHT} anchor="start" />
        {LEDGER_HAVE.map((txt, k) => (
          <g key={k} opacity={hv[k]}>
            <Tick x={150} y={176 + k * 64} s={0.9} p={hv[k]} />
            <Label x={185} y={186 + k * 64} text={txt} size={30} anchor="start" />
          </g>
        ))}
        <Label x={300} y={186 + 0 * 64 + 34} text="" size={22} />
        <g opacity={missV}>
          <Label x={800} y={120} text="Missing" size={36} weight={700} color={TROUBLE} anchor="start" />
          {LEDGER_MISS.map((txt, k) => (
            <g key={k} opacity={mv[k]}>
              <rect x={800} y={150 + k * 96} width={360} height={64} rx={10} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 6" />
              <Label x={824} y={192 + k * 96} text={txt} size={30} anchor="start" color={SOFT} />
            </g>
          ))}
          <Label x={980} y={260 + 96} text="" size={22} />
        </g>
      </g>,
    );
  }

  // ------------------------------------------------ 11–15 — the tape
  if (tape > 0.01 && lineOp > 0.01) {
    const ap = g(scene.append);
    const pz = g(scene.pause);
    const tl2 = g(scene.tail);
    const agent = g(scene.agent);
    const am = g(scene.agentMarks);
    const DR = { x: 1205, y: LY };
    const end = at(0.25 + 0.6 * ap);
    const items: ReactNode[] = [];
    // marks along the tape up to its growing end; new ones slide in from the right
    for (let k = 0; k < 70; k++) {
      const u = (k + 0.5) / 70;
      const x = at(u * 0.85);
      if (x > end) break;
      const isKey = k % 10 === 0;
      items.push(isKey ? <rect key={k} x={x - 8} y={LY - 22} width={16} height={28} rx={3} fill={HOT} /> : <rect key={k} x={x - 1} y={LY - 4} width={2.5} height={18} fill={KINDS[k % 5].color} />);
    }
    // the agent's lane
    if (agent > 0.01) {
      items.push(<line key="agentLane" x1={LX0} x2={lerp(LX0, end, agent)} y1={LY + 36} y2={LY + 36} stroke={AGENT} strokeWidth={3} />);
      for (let k = 0; k < 18; k++) {
        const u = (k + 0.5) / 18;
        const x = at(u * 0.85);
        if (x > end || u > am) continue;
        items.push(<rect key={`am${k}`} x={x - 5} y={LY + 30} width={10} height={12} rx={2} fill={AGENT} />);
      }
    }
    const tv = g(scene.tapeL);
    add(
      <g key="tape" opacity={lineOp * tape * (1 - fin)}>
        {items}
        <Drum uid={UID} x={DR.x - 20} y={DR.y - 110} r={40} h={50} />
        <path d={`M${end + 6},${LY} C${end + 60},${LY} ${DR.x - 70},${LY - 40} ${DR.x - 40},${LY - 96}`} fill="none" stroke={rgba(TAB_LIT, 0.6)} strokeWidth={3} strokeDasharray="6 6" />
        {ap > 0 && ap < 1 && <rect x={end - 6} y={LY - 26} width={12} height={52} rx={3} fill={TAB_LIT} opacity={0.4 + 0.4 * Math.sin(t * 8)} />}
        <Label x={640} y={LY - 140} text="an append-only stream" size={34} color={TAB_LIT} opacity={tv} />
        <Label x={640} y={LY - 96} text="the recording is the machine" size={26} color={SOFT} opacity={g(scene.machineL)} />
        <g opacity={pz}>
          <rect x={end + 12} y={LY - 30} width={10} height={60} fill={INK} />
          <rect x={end + 28} y={LY - 30} width={10} height={60} fill={INK} />
          <Label x={end + 25} y={LY + 64} text="suspend = stop appending" size={26} color={INK} />
        </g>
        {tl2 > 0.01 && (
          <g opacity={g(scene.tailV)}>
            <Glow uid={UID} kind="gHot" x={at((60 + 0.5) / 70 * 0.85)} y={LY - 8} r={50} opacity={bump(tl2) + 0.3} />
            <line x1={at((60 + 0.5) / 70 * 0.85)} x2={lerp(at((60 + 0.5) / 70 * 0.85), end, smooth(tl2))} y1={LY - 36} y2={LY - 36} stroke={TAB_LIT} strokeWidth={5} />
            <Label x={at(0.55)} y={LY - 56} text="resume = last keyframe + the tail" size={26} color={TAB_LIT} />
          </g>
        )}
        <Label x={at(0.18)} y={LY + 72} text="agent: another input source" size={26} color={AGENT} opacity={g(scene.another)} />
        <g opacity={g(scene.oneRec)}>
          <path d={`M${LX0 - 14},${LY - 30} h-10 v74 h10`} fill="none" stroke={INK} strokeWidth={2.5} />
          <Label x={640} y={LY + 112} text="one recording: agent + operating system" size={28} />
        </g>
      </g>,
    );
    add(<Tag key="design" x={180} y={80} text="Design, not built yet" color={HOT} opacity={tape * (1 - g(scene.scrub)) * (1 - fin)} />);

    // 13 — live replicas on tailnet devices
    const rp = g(scene.reps) * (1 - g(scene.repsOff));
    const sl = g(scene.sealed);
    if (rp > 0.01) {
      const devs = [
        { x: 260, y: 170 },
        { x: 640, y: 150 },
        { x: 1000, y: 170 },
      ];
      add(
        <g key="reps" opacity={rp}>
          {devs.map((d, k) => (
            <g key={k}>
              <line x1={d.x} y1={d.y + 30} x2={d.x} y2={LY - 30} stroke={PEER} strokeWidth={1.5} strokeDasharray="5 6" />
              <Node uid={UID} x={d.x - 110} y={d.y} r={13} kind="peer" />
              <rect x={d.x - 90} y={d.y - 14} width={180} height={28} rx={6} fill={mix('#0f1a14', '#2a1118', sl)} stroke={mix(PEER, SEAL, sl)} strokeWidth={1.5} />
              {Array.from({ length: 12 }, (_, j) => {
                const x = d.x - 84 + ((j * 15 + t * 30) % 170);
                return <rect key={j} x={x} y={d.y - 6} width={j % 4 === 0 ? 8 : 2} height={12} fill={sl > 0.5 ? SEAL : j % 4 === 0 ? HOT : TAB_LIT} opacity={0.8} />;
              })}
              <LockIcon x={d.x + 112} y={d.y} s={0.8} color={SEAL} opacity={sl} />
            </g>
          ))}
          <Label x={640} y={110} text="live replicas" size={26} color={PEER_LIT} opacity={(1 - sl) * (1 - g(scene.cache))} />
          <Label x={640} y={110} text="sealed: only the key holder reads them" size={26} color={SEAL} opacity={sl * (1 - g(scene.cache))} />
          <Label x={640} y={110} text="every copy is a cache" size={28} color={PEER_LIT} opacity={g(scene.cache)} />
          <Label x={640} y={LY + 70} text="the stream is the truth" size={32} weight={700} color={TAB_LIT} opacity={g(scene.truth)} />
        </g>,
      );
    }
  }

  // ------------------------------------------------ 14 — time travel for the whole computer
  {
    const sv = g(scene.scrub) * (1 - fin);
    if (sv > 0.01) {
      const jp = g(scene.jump);
      const bk = g(scene.back);
      const vl = g(scene.value);
      const pv = g(scene.proc);
      const gr = scene.grow.map((c) => g(c));
      const hx = at(lerp(0.2, 0.62, smooth(jp)) - 0.015 * bk);
      const ringR = lerp(30, 70, gr[0]) + 28 * gr[1] + 28 * gr[2];
      add(
        <g key="scrub" opacity={sv}>
          <line x1={hx} x2={hx} y1={LY - 70} y2={LY + 30} stroke={TAB_LIT} strokeWidth={3} />
          <path d={`M${hx - 12},${LY - 84} h24 l-12,16 z`} fill={TAB_LIT} />
          <g opacity={vl}>
            <rect x={hx + 20} y={LY + 52} width={120} height={44} rx={8} fill="#0f1820" stroke={HOT} strokeWidth={2} />
            <text x={hx + 80} y={LY + 82} fontSize={24} fontFamily={mono} fontWeight={700} fill={HOT_LIT} textAnchor="middle">
              {vl > 0.5 ? 'x = 41' : 'x = 42'}
            </text>
            <Label x={hx + 150} y={LY + 82} text="an example value" size={22} color={DIM} anchor="start" />
          </g>
          <g opacity={pv}>
            <circle cx={640} cy={200} r={ringR} fill={rgba(TAB_LIT, 0.06)} stroke={TAB_LIT} strokeWidth={2.5} />
            <circle cx={640} cy={200} r={26} fill={rgba(HOT, 0.3)} stroke={HOT} strokeWidth={2} />
            <Label x={640} y={208} text="1 process" size={20} color={HOT_LIT} />
            <Label x={640 - ringR * 0.72} y={200 - ringR * 0.72} text="kernel" anchor="end" size={26} color={TAB_LIT} opacity={gr[0]} />
            <Label x={640 + ringR * 0.8} y={200 - ringR * 0.4} text="filesystem" size={26} color={TAB_LIT} opacity={gr[1]} anchor="start" />
            <Label x={640 + ringR * 0.75} y={200 + ringR * 0.6} text="agent" size={26} color={AGENT} opacity={gr[2]} anchor="start" />
          </g>
          <Label x={LX0} y={LY + 120} text="addressable by instruction count" size={26} color={SOFT} anchor="start" opacity={g(scene.countL)} />
        </g>,
      );
      add(<Tag key="nby" x={150} y={80} text="Not built yet" color={HOT} opacity={sv} />);
    }
  }

  // ------------------------------------------------ 15 — the last frame: one braided stream
  if (fin > 0.01) {
    const br = scene.braid.map((c) => g(c));
    const ck = g(scene.checks);
    const sl = g(scene.slot);
    const pv = g(scene.proven);
    const lanes = [
      { y: LY - 34, c: TAB_LIT, name: 'machine' },
      { y: LY, c: HOT, name: 'user' },
      { y: LY + 34, c: AGENT, name: 'agent' },
    ];
    const X0 = 220;
    const X1 = 1010;
    add(
      <g key="fin" opacity={fin}>
        <rect x={X0 - 10} y={LY - 60} width={X1 - X0 + 20} height={120} rx={16} fill={`url(#${UID}-tape)`} stroke={rgba(TAB_LIT, 0.5)} strokeWidth={1.5} />
        {lanes.map((l, k) => {
          const pts: string[] = [];
          for (let j = 0; j <= 60; j++) {
            const x = X0 + (j / 60) * (X1 - X0);
            const y = l.y + Math.sin(j * 0.35 + k * 2.1 + t * 0.8) * 9;
            pts.push(`${x},${y}`);
          }
          return (
            <g key={k}>
              <polyline points={pts.join(' ')} fill="none" stroke={mix(DIM, l.c, br[k])} strokeWidth={lerp(2, 4, br[k])} strokeLinecap="round" opacity={0.35 + 0.65 * br[k]} />
              <Label x={X0 - 18} y={l.y + 8} text={l.name} size={24} color={l.c} anchor="end" opacity={br[k]} />
            </g>
          );
        })}
        {[0.2, 0.45, 0.7, 0.92].map((u, k) => {
          const on = clamp01(ck * 4 - k);
          const x = X0 + u * (X1 - X0);
          return (
            <g key={`ck${k}`} opacity={on}>
              <line x1={x} x2={x} y1={LY - 60} y2={LY - 110} stroke={HOT_LIT} strokeWidth={2.5} />
              <path d={`M${x},${LY - 110} l30,10 l-30,10 z`} fill={HOT} />
            </g>
          );
        })}
        <Label x={X0 + 0.45 * (X1 - X0)} y={LY - 124} text="saved checkpoints" size={26} color={HOT_LIT} opacity={ck} />
        <g opacity={sl}>
          <rect x={X1 + 30} y={LY - 60} width={120} height={120} rx={14} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="9 7" />
          <Label x={X1 + 90} y={LY + 8} text="recorder" size={24} color={SOFT} />
          <Label x={X1 + 90} y={LY + 100} text="not written yet" size={24} color={SOFT} />
        </g>
        <Label x={640} y={170} text="One stream: machine + user + agent" size={34} weight={700} opacity={br[2]} />
        <g opacity={pv}>
          <rect x={X0 + 0.2 * (X1 - X0) - 50} y={LY + 76} width={100} height={36} rx={18} fill={rgba(RIGHT, 0.15)} stroke={RIGHT} strokeWidth={2} />
          <Label x={X0 + 0.2 * (X1 - X0)} y={LY + 101} text="proven" size={22} color={RIGHT} />
        </g>
      </g>,
    );
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-tape`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a3440" />
          <stop offset="0.5" stopColor="#0c1820" />
          <stop offset="1" stopColor="#14303a" />
        </linearGradient>
        <linearGradient id={`${UID}-key`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd35c" />
          <stop offset="1" stopColor="#8a5c00" />
        </linearGradient>
        <linearGradient id={`${UID}-fnbox`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#1f4f5c" />
          <stop offset="1" stopColor="#0c1f27" />
        </linearGradient>
      </defs>
      <StageLight uid={UID} x={640} y={LY - 60} rx={720} ry={320} />
      {parts}
    </g>
  );
}

export const vizScene = () => scene;
