// From Reset to Radio, chapter 3: a hardware FIFO catches serial bytes; a short interrupt hands them to a ring buffer and wakes a task.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { ByteSquare, CRIMSON, CRIMSON_DEEP, EventToken, F, GREY, LANE, LANE_EDGE, Label, QuestionTag, RIGHT, TASK, TROUBLE, clamp, lerp, smooth } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'esp32-reset-to-radio-3';

// Example bytes (hex) from the old scene: 45 53 50 33 32 0A = "ESP32" and a newline.
const BYTES = ['45', '53', '50', '33', '32', '0A'];

// ---- Geometry ----
const FIFO = { x0: 360, x1: 1060, y0: 340, y1: 430 };
const SLOTS = 7;
const SLOT_W = (FIFO.x1 - FIFO.x0) / SLOTS;
const slotX = (i: number) => FIFO.x0 + SLOT_W * (i + 0.5);
const FIFO_MID = (FIFO.y0 + FIFO.y1) / 2;
const THRESH_X = FIFO.x0 + SLOT_W * 6;
const WIRE_X = 1240;

const RING = { cx: 196, cy: 388, r0: 62, r1: 106, cells: 10 };
const ringAngle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / RING.cells;
const ringPos = (i: number) => {
  const r = (RING.r0 + RING.r1) / 2;
  return { x: RING.cx + r * Math.cos(ringAngle(i)), y: RING.cy + r * Math.sin(ringAngle(i)) };
};

const CPU = [
  { name: 'CPU 0: busy', x0: 450, x1: 770 },
  { name: 'CPU 1: busy', x0: 860, x1: 1180 },
];
const RAIL_Y = 96;
const RAIL_H = 36;
const PXS = 40; // px per second on the core rails

const HOOK_Y = 168;
const hookX = (i: number) => 474 + i * 48;
const HOOKS = 7;
const TAKEN = new Set([0, 1, 3, 6]);
const CHOSEN = 4;

const GRID = { x0: 450, x1: 770, y0: 196, y1: 300 };

// Row A (UART queue) and row B (event loop queue).
const ROW_A = 196;
const ROW_B = 262;
const TUBE = { x0: 560, x1: 880, h: 40 };

const T = {
  serial: voice.on(0, 'serial'),
  busy: voice.on(0, 'both'),
  hardware: voice.on(1, 'hardware'),
  burst: voice.on(1, 'burst'),
  pocket: voice.on(1, 'small'),
  allocator: voice.on(2, 'allocator'),
  chooses: voice.on(2, 'chooses'),
  compatible: voice.on(2, 'compatible'),
  reserves: voice.on(2, 'reserves'),
  source2: voice.on(2, 'this source'),
  receive: voice.on(3, 'receive-buffer'),
  threshold: voice.on(3, 'threshold'),
  trips: voice.on(3, 'trips'),
  matrix: voice.on(3, 'interrupt matrix'),
  chosen: voice.on(3, 'chosen'),
  isr: voice.on(4, 'interrupt'),
  runs: voice.on(4, 'runs'),
  short: voice.on(4, 'short'),
  ack: voice.on(4, 'acknowledge'),
  drain: voice.on(4, 'drain'),
  record: voice.on(4, 'record'),
  leave: voice.on(4, 'leave'),
  copies: voice.on(5, 'copies'),
  ring: voice.on(5, 'ring'),
  small5: voice.on(5, 'small'),
  queue5: voice.on(5, 'queue'),
  wakes: voice.on(5, 'wakes'),
  same: voice.on(6, 'same'),
  posting: voice.on(6, 'posting'),
  queue6: voice.on(6, 'queue'),
  loopTask: voice.on(6, 'loop task'),
  later: voice.on(6, 'later'),
  capture: voice.on(7, 'capture'),
  spend: voice.on(7, 'spend'),
  handoff: voice.on(7, 'handoff'),
  responsive: voice.on(7, 'keeps'),
};

const ISR_START = T.chosen + 0.3;
const ISR_END = T.leave + 0.35;
const FROZEN = ISR_END - ISR_START;
const WAKE = T.wakes + 0.2;

// "Busy" task stripes on the core rails (a sketch of activity, not data).
type Kind = 'main' | 'loop' | 'timer' | 'wifi' | 'idle';
const KINDS: Kind[] = ['loop', 'main', 'timer', 'wifi', 'main', 'loop'];
const KIND_FILL: Record<Kind, string> = { main: '#d93a60', loop: TASK.loop, timer: TASK.timer, wifi: TASK.wifi, idle: TASK.idle };
function stripes(seed: number) {
  const rand = mulberry32(seed);
  const out: { t0: number; t1: number; kind: Kind }[] = [];
  let t = -12;
  let k = Math.floor(rand() * KINDS.length);
  while (t < 90) {
    const d = 0.8 + rand() * 1.6;
    out.push({ t0: t, t1: t + d, kind: KINDS[k % KINDS.length] });
    k += 1 + Math.floor(rand() * 2);
    t += d;
  }
  return out;
}
const STRIPES = [stripes(3), stripes(11)];
const C0_ISR = ISR_START;
const C0_WAKE = WAKE - FROZEN;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const c0 = tl.channel('c0', 0);
  const c1 = tl.channel('c1', 0);
  tl.tween(c1, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  tl.tween(c0, ISR_START, { at: 0, dur: ISR_START, ease: ease.linear });
  tl.tween(c0, voice.duration - FROZEN, { at: ISR_END, dur: voice.duration - ISR_END, ease: ease.linear });
  const ch = (name: string) => tl.channel(name, 0);

  const stage = ch('stage');
  const bytesIn = ch('bytesIn');
  const madeUp = ch('madeUp');
  const nl = ch('nl');
  const unlinked = ch('unlinked');
  const named = ch('named');
  const fifoNote = ch('fifoNote');
  const overflow = ch('overflow');
  const pocket = ch('pocket');
  const hooks = ch('hooks');
  const hand = ch('hand');
  const reserve = ch('reserve');
  const uartTag = ch('uartTag');
  const allocLbl = ch('allocLbl');
  const thresh = ch('thresh');
  const bell = ch('bell');
  const pulse = ch('pulse');
  const matrixLbl = ch('matrixLbl');
  const isr = ch('isr');
  const ack = ch('ack');
  const drain = ch('drain');
  const record = ch('record');
  const leave = ch('leave');
  const steps = ch('steps');
  const gridOut = ch('gridOut');
  const rowA = ch('rowA');
  const token = ch('token');
  const wake = ch('wake');
  const stay = ch('stay');
  const rowB = ch('rowB');
  const copyB = ch('copyB');
  const tokenB = ch('tokenB');
  const handlers = ch('handlers');
  const loopIn = ch('loopIn');
  const fold = ch('fold');
  const sliver = ch('sliver');
  const bar = ch('bar');
  const arrow = ch('arrow');
  const finale = ch('finale');

  // 0
  tl.tween(stage, 1, { at: 0, dur: 0.45, ease: ease.enter });
  tl.tween(unlinked, 1, { at: voice.on(0, 'wait') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(bytesIn, 5, { at: T.serial - 0.1, dur: 3.0, ease: ease.linear });
  tl.tween(madeUp, 1, { at: T.serial + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(unlinked, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  // 1
  tl.tween(named, 1, { at: T.hardware - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fifoNote, 1, { at: voice.on(1, 'first-in') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pocket, 1, { at: T.pocket - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(overflow, 1, { at: T.pocket + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(fifoNote, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(overflow, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(pocket, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  // 2
  tl.tween(hooks, 1, { at: T.allocator - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(allocLbl, 1, { at: T.allocator, dur: 0.5, ease: ease.enter });
  tl.tween(hand, 1, { at: T.chooses, dur: 1.9, ease: ease.move });
  tl.tween(reserve, 1, { at: T.reserves - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(uartTag, 1, { at: T.source2 - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(allocLbl, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  // 3
  tl.tween(thresh, 1, { at: T.receive - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(nl, 1, { at: T.threshold - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(bell, 1, { at: T.trips, dur: 0.3, ease: ease.pop });
  tl.tween(pulse, 1, { at: T.matrix - 0.1, dur: ISR_START - T.matrix + 0.1, ease: ease.linear });
  tl.tween(matrixLbl, 1, { at: T.matrix, dur: 0.5, ease: ease.enter });
  tl.tween(matrixLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  // 4
  tl.tween(isr, 1, { at: ISR_START, dur: 0.3, ease: ease.enter });
  tl.tween(steps, 1, { at: T.ack - 0.1, dur: 0.01 });
  tl.tween(ack, 1, { at: T.ack - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(drain, 1, { at: T.drain - 0.1, dur: 1.3, ease: ease.linear });
  tl.tween(record, 1, { at: T.record - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(leave, 1, { at: T.leave - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(isr, 0, { at: ISR_END, dur: 0.3, ease: ease.move });
  tl.tween(steps, 0, { at: voice.at(5) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(gridOut, 1, { at: voice.at(5) - 0.1, dur: 0.5, ease: ease.move });
  // 5
  tl.tween(stay, 1, { at: T.ring - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rowA, 1, { at: T.small5 - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(token, 1, { at: T.small5 - 0.1, dur: WAKE - T.small5 + 0.1, ease: ease.linear });
  tl.tween(wake, 1, { at: T.wakes, dur: 0.5, ease: ease.pop });
  // 6
  tl.tween(rowB, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(copyB, 1, { at: T.posting, dur: 0.6, ease: ease.move });
  tl.tween(tokenB, 1, { at: voice.on(6, 'into') - 0.1, dur: T.loopTask - voice.on(6, 'into') + 0.3, ease: ease.linear });
  tl.tween(loopIn, 1, { at: T.loopTask - 0.15, dur: 0.4, ease: ease.pop });
  tl.tween(handlers, 1, { at: T.later - 0.5, dur: 0.7, ease: ease.move });
  // 7
  tl.tween(fold, 1, { at: voice.at(7) - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(sliver, 1, { at: T.capture - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(bar, 1, { at: T.spend - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(arrow, 1, { at: T.handoff - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(finale, 1, { at: T.responsive - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, c0, c1, stage, bytesIn, madeUp, nl, unlinked, named, fifoNote, overflow, pocket, hooks, hand, reserve, uartTag,
    allocLbl, thresh, bell, pulse, matrixLbl, isr, ack, drain, record, leave, steps, gridOut, rowA, token, wake, stay, rowB,
    copyB, tokenB, handlers, loopIn, fold, sliver, bar, arrow, finale,
  };
}
const scene = buildScene();

// The pulse's route: threshold → interrupt matrix → the reserved hook of CPU 0.
const ROUTE = [
  { x: THRESH_X, y: FIFO.y0 - 4 },
  { x: THRESH_X, y: 274 },
  { x: hookX(CHOSEN), y: 274 },
  { x: hookX(CHOSEN), y: HOOK_Y + 14 },
];
const ROUTE_LEN = ROUTE.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - ROUTE[i].x, p.y - ROUTE[i].y), 0);
function along(u: number) {
  let d = u * ROUTE_LEN;
  for (let i = 1; i < ROUTE.length; i++) {
    const a = ROUTE[i - 1];
    const b = ROUTE[i];
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    if (d <= l) return { x: lerp(a.x, b.x, d / l), y: lerp(a.y, b.y, d / l) };
    d -= l;
  }
  return ROUTE[ROUTE.length - 1];
}

export function Render({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const life = n(scene.life);
  const stage = n(scene.stage);
  const fold = n(scene.fold);
  const keepUp = 1 - fold; // things that fold away at the end
  const drain = n(scene.drain);
  const bytesIn = n(scene.bytesIn);
  const nl = n(scene.nl);
  const gridOut = n(scene.gridOut);
  const isr = n(scene.isr);
  const bell = n(scene.bell);
  const ack = n(scene.ack);
  const bellOn = bell * (1 - ack);
  const arriving = (bytesIn > 0 && bytesIn < 5) || (nl > 0 && nl < 1);

  // byte i: where it is
  const bytePos = (i: number) => {
    const inU = i < 5 ? smooth(clamp(bytesIn - i)) : smooth(nl);
    const x = lerp(WIRE_X - 20, slotX(i), inU);
    const du = clamp(drain * 1.9 - i * 0.18);
    const e = smooth(du);
    const rp = ringPos(i);
    return {
      x: lerp(x, rp.x, e),
      y: lerp(FIFO_MID, rp.y, e) - Math.sin(e * Math.PI) * 70,
      size: lerp(66, 44, e),
      vis: clamp(inU * 6),
      inRing: e,
    };
  };

  return (
    <Camera {...(s.get(scene.cam) as CameraState)}>
      <defs>
        <linearGradient id={`${ID}-fifo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#252e45" />
          <stop offset="1" stopColor="#111624" />
        </linearGradient>
        <radialGradient id={`${ID}-glow`}>
          <stop offset="0" stopColor={CRIMSON} stopOpacity="0.6" />
          <stop offset="1" stopColor={CRIMSON} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${ID}-green`}>
          <stop offset="0" stopColor={RIGHT} stopOpacity="0.45" />
          <stop offset="1" stopColor={RIGHT} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${ID}-r0`}>
          <rect x={CPU[0].x0} y={RAIL_Y} width={CPU[0].x1 - CPU[0].x0} height={RAIL_H} rx={8} />
        </clipPath>
        <clipPath id={`${ID}-r1`}>
          <rect x={CPU[1].x0} y={RAIL_Y} width={CPU[1].x1 - CPU[1].x0} height={RAIL_H} rx={8} />
        </clipPath>
      </defs>

      <QuestionTag opacity={stage} />

      {/* ---- Core rails ---- */}
      <g opacity={stage * keepUp}>
        {CPU.map((c, ci) => {
          const clock = ci === 0 ? n(scene.c0) : n(scene.c1);
          const win = (c.x1 - c.x0) / PXS;
          const xOf = (tt: number) => c.x1 - (clock - tt) * PXS;
          const segs = STRIPES[ci].filter((g) => g.t1 > clock - win && g.t0 < clock);
          const away = ci === 1 ? n(scene.rowA) : 0;
          if (away >= 0.999) return null;
          return (
            <g key={c.name} opacity={1 - away}>
              <Label x={c.x0} y={76} anchor="start" size={26} weight={700} color={colors.TEXT}>
                {c.name}
              </Label>
              <rect x={c.x0} y={RAIL_Y} width={c.x1 - c.x0} height={RAIL_H} rx={8} fill={LANE} stroke={LANE_EDGE} strokeWidth={1.5} />
              <g clipPath={`url(#${ID}-r${ci})`}>
                {segs.map((g, j) => {
                  if (ci === 0 && g.t1 > C0_ISR && g.t0 < C0_ISR) {
                    // the stripe the interrupt cut through, split around the sliver
                    return null;
                  }
                  if (ci === 0 && g.t0 >= C0_WAKE) return null;
                  const t1 = ci === 0 ? Math.min(g.t1, C0_WAKE) : g.t1;
                  const a = xOf(g.t0);
                  const b = xOf(Math.min(t1, clock));
                  if (b - a < 3) return null;
                  return <rect key={j} x={a + 1} y={RAIL_Y + 4} width={b - a - 2} height={RAIL_H - 8} rx={4} fill={KIND_FILL[g.kind]} />;
                })}
                {ci === 0 && (() => {
                  const cut = STRIPES[0].find((g) => g.t1 > C0_ISR && g.t0 < C0_ISR);
                  const els = [];
                  if (cut) {
                    const a = xOf(cut.t0);
                    const m = xOf(C0_ISR);
                    els.push(<rect key="ca" x={a + 1} y={RAIL_Y + 4} width={Math.max(0, Math.min(m, c.x1) - a - 2)} height={RAIL_H - 8} rx={4} fill={KIND_FILL[cut.kind]} />);
                    if (clock > C0_ISR) {
                      const b = xOf(Math.min(cut.t1, clock));
                      if (b > m + 10) els.push(<rect key="cb" x={m + 9} y={RAIL_Y + 4} width={b - m - 10} height={RAIL_H - 8} rx={4} fill={KIND_FILL[cut.kind]} />);
                    }
                  }
                  if (clock >= C0_ISR) {
                    const m = xOf(C0_ISR);
                    els.push(<rect key="isr" x={m} y={RAIL_Y + 2} width={8} height={RAIL_H - 4} rx={2} fill={CRIMSON} />);
                  }
                  if (clock > C0_WAKE) {
                    const a = xOf(C0_WAKE);
                    els.push(<rect key="cons" x={a + 1} y={RAIL_Y + 4} width={Math.max(0, c.x1 - a - 2)} height={RAIL_H - 8} rx={4} fill={RIGHT} />);
                  }
                  return els;
                })()}
              </g>
              <line x1={c.x1} y1={RAIL_Y - 8} x2={c.x1} y2={RAIL_Y + RAIL_H + 8} stroke={CRIMSON} strokeWidth={3} strokeLinecap="round" />
            </g>
          );
        })}
        {/* ISR label */}
        {isr > 0.001 && (
          <g opacity={isr}>
            <circle cx={CPU[0].x1 - 4} cy={RAIL_Y + RAIL_H / 2} r={26} fill={`url(#${ID}-glow)`} />
            <Label x={CPU[0].x1 - 14} y={76} anchor="end" size={24} color={CRIMSON} opacity={1 - n(scene.leave)}>
              ISR
            </Label>
          </g>
        )}
      </g>

      {/* the line toward the cores, unconnected */}
      {n(scene.unlinked) > 0.001 && (
        <g opacity={Math.min(1, n(scene.unlinked))}>
          <line x1={600} y1={FIFO.y0 - 8} x2={600} y2={lerp(FIFO.y0 - 8, 176, n(scene.unlinked))} stroke={GREY} strokeWidth={3} strokeDasharray="8 8" />
          <circle cx={600} cy={164} r={8} fill="none" stroke={GREY} strokeWidth={2.5} opacity={n(scene.unlinked)} />
        </g>
      )}

      {/* ---- Interrupt hooks and matrix ---- */}
      {n(scene.hooks) * (1 - gridOut) > 0.001 && (() => {
        const hk = n(scene.hooks) * (1 - gridOut);
        const hand = n(scene.hand);
        const handX = lerp(hookX(0), hookX(CHOSEN), hand);
        const res = n(scene.reserve);
        return (
          <g opacity={hk}>
            {Array.from({ length: HOOKS }, (_, i) => {
              const x = hookX(i);
              const taken = TAKEN.has(i);
              const chosen = i === CHOSEN;
              return (
                <g key={i}>
                  <line x1={x} y1={RAIL_Y + RAIL_H} x2={x} y2={HOOK_Y - 13} stroke={chosen && res > 0.5 ? CRIMSON : '#46516b'} strokeWidth={2.5} />
                  <circle cx={x} cy={HOOK_Y} r={13} fill={taken ? '#5b6680' : chosen && res > 0 ? CRIMSON : '#0b0f19'} stroke={chosen && res > 0 ? '#ffd1dc' : taken ? '#5b6680' : '#c5cede'} strokeWidth={2.5} />
                </g>
              );
            })}
            {hand > 0.001 && res < 1 && (
              <g opacity={Math.min(1, hand * 4) * (1 - res)}>
                <path d={`M${handX - 10} ${HOOK_Y + 22} L${handX + 10} ${HOOK_Y + 22} L${handX} ${HOOK_Y + 8} Z`} fill="#ffffff" />
              </g>
            )}
          </g>
        );
      })()}
      <g opacity={n(scene.allocLbl)}>
        <Label x={792} y={HOOK_Y} anchor="start" size={24}>
          esp_intr_alloc: pick a free line
        </Label>
      </g>
      <Label x={792} y={HOOK_Y + 36} anchor="start" size={24} color={CRIMSON} opacity={n(scene.uartTag) * (1 - gridOut)}>
        UART receive → reserved
      </Label>

      {/* matrix grid, drawn with the pulse that crosses it */}
      {n(scene.thresh) * (1 - gridOut) > 0.001 && (
        <g opacity={(1 - gridOut) * clamp(n(scene.pulse) * 6)}>
          {[0, 1, 2, 3].map((r) => (
            <line key={`h${r}`} x1={GRID.x0} y1={GRID.y0 + 14 + r * 26} x2={GRID.x1} y2={GRID.y0 + 14 + r * 26} stroke="#3b4661" strokeWidth={2} />
          ))}
          {Array.from({ length: HOOKS }, (_, i) => (
            <line key={`v${i}`} x1={hookX(i)} y1={GRID.y0} x2={hookX(i)} y2={GRID.y1 - 12} stroke="#3b4661" strokeWidth={2} />
          ))}
          {[0, 1, 2, 3].map((r) => Array.from({ length: HOOKS }, (_, i) => <circle key={`d${r}-${i}`} cx={hookX(i)} cy={GRID.y0 + 14 + r * 26} r={3} fill="#5b6680" />))}
        </g>
      )}
      <Label x={792} y={240} anchor="start" size={24} opacity={n(scene.matrixLbl)}>
        interrupt matrix: source → core
      </Label>
      {n(scene.pulse) > 0.001 && n(scene.pulse) < 1 + 1e-6 && gridOut < 1 && (() => {
        const u = n(scene.pulse);
        const pts = [ROUTE[0]];
        let d = 0;
        for (let i = 1; i < ROUTE.length; i++) {
          const l = Math.hypot(ROUTE[i].x - ROUTE[i - 1].x, ROUTE[i].y - ROUTE[i - 1].y);
          if (d + l <= u * ROUTE_LEN) pts.push(ROUTE[i]);
          d += l;
        }
        const head = along(u);
        pts.push(head);
        return (
          <g opacity={1 - gridOut}>
            <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={CRIMSON} strokeWidth={4} strokeLinejoin="round" />
            {u < 1 && <circle cx={head.x} cy={head.y} r={16} fill={`url(#${ID}-glow)`} />}
            {u < 1 && <circle cx={head.x} cy={head.y} r={6} fill="#ffffff" />}
          </g>
        );
      })()}

      {/* ---- Serial wire ---- */}
      <g opacity={stage}>
        <line x1={FIFO.x1} y1={FIFO_MID} x2={WIRE_X} y2={FIFO_MID} stroke="#5b6680" strokeWidth={4} />
        {arriving &&
          Array.from({ length: 5 }, (_, i) => {
            const x = WIRE_X - ((life * 160 + i * 36) % 180);
            return <rect key={i} x={x} y={FIFO_MID - 9} width={14} height={9} fill="#e2e8f0" opacity={0.85} />;
          })}
        <Label x={1150} y={FIFO_MID - 34} size={22} color={colors.MUTED} weight={500} opacity={1 - n(scene.steps) - n(scene.gridOut)}>
          serial wire
        </Label>
      </g>

      {/* ---- The FIFO ---- */}
      <g opacity={stage}>
        <rect x={FIFO.x0 - 8} y={FIFO.y0 - 8} width={FIFO.x1 - FIFO.x0 + 16} height={FIFO.y1 - FIFO.y0 + 16} rx={16} fill={CRIMSON} opacity={0.07 + 0.08 * n(scene.named)} />
        <rect x={FIFO.x0} y={FIFO.y0} width={FIFO.x1 - FIFO.x0} height={FIFO.y1 - FIFO.y0} rx={12} fill={`url(#${ID}-fifo)`} stroke={n(scene.named) > 0.5 ? CRIMSON : CRIMSON_DEEP} strokeWidth={2.5} />
        {Array.from({ length: SLOTS - 1 }, (_, i) => (
          <line key={i} x1={FIFO.x0 + SLOT_W * (i + 1)} y1={FIFO.y0 + 10} x2={FIFO.x0 + SLOT_W * (i + 1)} y2={FIFO.y1 - 10} stroke="#3a4560" strokeWidth={2} />
        ))}
        <line x1={FIFO.x0 + 6} y1={FIFO.y0 + 2} x2={FIFO.x1 - 6} y2={FIFO.y0 + 2} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={2} />
        {/* exit arrow at the left: first out */}
        <path d={`M${FIFO.x0 - 14} ${FIFO_MID - 12} L${FIFO.x0 - 30} ${FIFO_MID} L${FIFO.x0 - 14} ${FIFO_MID + 12}`} fill="none" stroke={colors.MUTED} strokeWidth={3} opacity={n(scene.named)} />
      </g>
      {/* the pocket of time: the slots still free */}
      {n(scene.pocket) > 0.001 && (
        <g opacity={n(scene.pocket)}>
          <rect x={FIFO.x0 + SLOT_W * 5 + 6} y={FIFO.y0 + 8} width={SLOT_W * 2 - 12} height={FIFO.y1 - FIFO.y0 - 16} rx={8} fill={RIGHT} opacity={0.12 + 0.06 * Math.sin(life * 4)} />
          <rect x={FIFO.x1 - 4} y={FIFO.y0 - 6} width={8} height={FIFO.y1 - FIFO.y0 + 12} rx={3} fill={TROUBLE} opacity={n(scene.overflow)} />
        </g>
      )}
      <Label x={FIFO.x0} y={318} anchor="start" size={28} weight={700} opacity={n(scene.named) * stage * (1 - n(scene.rowB) * keepUp)}>
        FIFO
      </Label>
      <Label x={FIFO.x0 + 78} y={318} anchor="start" size={26} color={colors.MUTED} opacity={n(scene.fifoNote)}>
        first in, first out
      </Label>
      <Label x={FIFO.x1} y={318} anchor="end" size={24} color={RIGHT} opacity={n(scene.pocket) * (1 - n(scene.thresh))}>
        the hardware's waiting room
      </Label>
      <Label x={FIFO.x1} y={460} anchor="end" size={24} color={TROUBLE} opacity={n(scene.overflow)}>
        full before read = overflow
      </Label>
      <Label x={FIFO.x0} y={460} anchor="start" size={22} color={colors.MUTED} weight={500} opacity={n(scene.madeUp)}>
        made-up bytes: 'ESP32' + newline
      </Label>

      {/* threshold and bell */}
      {n(scene.thresh) > 0.001 && (
        <g opacity={n(scene.thresh) * (1 - n(scene.steps) * 0) * (1 - gridOut)}>
          <line x1={THRESH_X} y1={FIFO.y0 - 6} x2={THRESH_X} y2={lerp(FIFO.y0 - 6, FIFO.y1 + 6, n(scene.thresh))} stroke="#ffffff" strokeWidth={3} strokeDasharray="8 6" />
          <Label x={THRESH_X - 26} y={318} anchor="end" size={24} color={colors.TEXT} opacity={bell * (1 - n(scene.steps))}>
            threshold reached
          </Label>
          <Label x={THRESH_X - 26} y={318} anchor="end" size={24} color={colors.TEXT} opacity={(1 - bell) * (1 - n(scene.steps))}>
            threshold
          </Label>
          {/* bell */}
          <g transform={`translate(${THRESH_X} ${FIFO.y0 - 22}) rotate(${bellOn * 18 * Math.sin(life * 30)})`}>
            {bellOn > 0 && <circle r={26} fill={colors.WARM} opacity={0.25 * bellOn} />}
            <path d="M-11 4 Q-11 -14 0 -14 Q11 -14 11 4 L14 8 L-14 8 Z" fill={bellOn > 0.2 ? colors.WARM : '#5b6680'} />
            <circle cy={11} r={3} fill={bellOn > 0.2 ? colors.WARM : '#5b6680'} />
          </g>
        </g>
      )}

      {/* ---- Ring buffer ---- */}
      {drain > 0.001 && (() => {
        const rec = n(scene.record);
        const cells = Array.from({ length: RING.cells }, (_, i) => {
          const a0 = ringAngle(i) - Math.PI / RING.cells + 0.03;
          const a1 = ringAngle(i) + Math.PI / RING.cells - 0.03;
          const p = (r: number, a: number) => `${RING.cx + r * Math.cos(a)} ${RING.cy + r * Math.sin(a)}`;
          const d = `M${p(RING.r1, a0)} A${RING.r1} ${RING.r1} 0 0 1 ${p(RING.r1, a1)} L${p(RING.r0, a1)} A${RING.r0} ${RING.r0} 0 0 0 ${p(RING.r0, a0)} Z`;
          const filled = i < 6 && clamp(drain * 1.9 - i * 0.18) >= 1;
          return <path key={i} d={d} fill={filled ? '#2a1420' : LANE} stroke={filled && rec > 0.5 ? CRIMSON : LANE_EDGE} strokeWidth={2} />;
        });
        return (
          <g opacity={clamp(drain * 5)}>
            <circle cx={RING.cx} cy={RING.cy} r={RING.r1 + 18} fill={`url(#${ID}-glow)`} opacity={0.4 * rec} />
            {cells}
            <Label x={RING.cx} y={RING.cy - 12} size={22} color={colors.MUTED} weight={600}>
              ring
            </Label>
            <Label x={RING.cx} y={RING.cy + 14} size={22} color={colors.MUTED} weight={600}>
              buffer
            </Label>
          </g>
        );
      })()}

      {/* ---- Bytes ---- */}
      {BYTES.map((hex, i) => {
        const p = bytePos(i);
        if (p.vis <= 0) return null;
        return <ByteSquare key={i} x={p.x} y={p.y} hex={hex} size={p.size} opacity={p.vis} color={p.inRing > 0.99 && n(scene.record) > 0.5 ? '#ffe4ea' : '#f1f5f9'} />;
      })}

      {/* ---- The four steps of the ISR ---- */}
      <g opacity={n(scene.steps)}>
        <Label x={THRESH_X - 26} y={318} anchor="end" size={24} color={colors.WARM} opacity={n(scene.ack)}>
          1 acknowledge
        </Label>
        <Label x={FIFO.x0 + 84} y={318} anchor="start" size={24} color={colors.TEXT} opacity={clamp(drain * 4)}>
          2 drain the FIFO
        </Label>
        <Label x={RING.cx} y={258} size={24} color={CRIMSON} opacity={n(scene.record)}>
          3 record
        </Label>
        <Label x={CPU[0].x1 - 14} y={76} anchor="end" size={24} color={colors.TEXT} opacity={n(scene.leave)}>
          4 leave
        </Label>
      </g>
      <Label x={RING.cx} y={258} size={22} color={colors.TEXT} opacity={n(scene.stay) * (1 - n(scene.rowB))}>
        bytes stay here
      </Label>

      {/* ---- Row A: token → queue → consumer task ---- */}
      {n(scene.rowA) * keepUp > 0.001 && (() => {
        const a = n(scene.rowA) * keepUp;
        const tk = n(scene.token);
        const wk = n(scene.wake);
        // token path: ISR on CPU 0 → down into the tube → along to the task
        const startX = CPU[0].x1 - 4;
        const pt = tk < 0.25
          ? { x: lerp(startX, TUBE.x0 + 30, smooth(tk / 0.25)), y: lerp(RAIL_Y + RAIL_H + 8, ROW_A, smooth(tk / 0.25)) }
          : { x: lerp(TUBE.x0 + 30, TUBE.x1 + 30, (tk - 0.25) / 0.75), y: ROW_A };
        return (
          <g opacity={a}>
            <rect x={TUBE.x0} y={ROW_A - TUBE.h / 2} width={TUBE.x1 - TUBE.x0} height={TUBE.h} rx={TUBE.h / 2} fill={LANE} stroke={LANE_EDGE} strokeWidth={2} />
            <Label x={(TUBE.x0 + TUBE.x1) / 2} y={ROW_A} size={22} color={colors.MUTED} weight={600} halo={false}>
              queue
            </Label>
            <g>
              <rect x={910} y={ROW_A - 26} width={250} height={52} rx={12} fill={wk > 0.5 ? RIGHT : '#2a3245'} stroke={wk > 0.5 ? '#bbf7d0' : GREY} strokeWidth={2} />
              <text x={1035} y={ROW_A + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={24} fill={wk > 0.5 ? '#04140d' : '#c5cede'}>
                consumer task
              </text>
              {wk < 1 && (
                <text x={1170} y={ROW_A - 30 - (life * 8) % 10} fontFamily={F.ui} fontWeight={700} fontSize={22} fill={colors.MUTED} opacity={1 - wk}>
                  Zzz
                </text>
              )}
            </g>
            {tk > 0 && tk < 1 && (
              <g>
                <EventToken x={pt.x} y={pt.y} r={12} />
                <Label x={pt.x} y={pt.y - 32} size={20} color={colors.WARM}>
                  bytes ready
                </Label>
              </g>
            )}
            <Label x={1035} y={ROW_A + 46} size={22} color={RIGHT} opacity={wk * (1 - n(scene.rowB))}>
              the token wakes the task
            </Label>
          </g>
        );
      })()}

      {/* ---- Row B: the event loop, the same pattern ---- */}
      {n(scene.rowB) * keepUp > 0.001 && (() => {
        const b = n(scene.rowB) * keepUp;
        const cp = n(scene.copyB);
        const tk = n(scene.tokenB);
        const hd = n(scene.handlers);
        const slide = (1 - n(scene.rowB)) * 200;
        const tx = tk > 0 ? lerp(TUBE.x0 + 30, TUBE.x1 + 30, tk) : lerp(500, TUBE.x0 + 30, smooth(cp));
        return (
          <g opacity={b} transform={`translate(${slide} 0)`}>
            <EventToken x={500} y={ROW_B} r={12} />
            <rect x={TUBE.x0} y={ROW_B - TUBE.h / 2} width={TUBE.x1 - TUBE.x0} height={TUBE.h} rx={TUBE.h / 2} fill={LANE} stroke={LANE_EDGE} strokeWidth={2} />
            <Label x={(TUBE.x0 + TUBE.x1) / 2} y={ROW_B} size={22} color={colors.MUTED} weight={600} halo={false}>
              event loop queue
            </Label>
            {cp > 0 && tk < 1 && <EventToken x={tx} y={ROW_B} r={12} />}
            <g opacity={n(scene.loopIn)}>
              <rect x={910} y={ROW_B - 24} width={130} height={48} rx={10} fill={TASK.loop} />
              <text x={975} y={ROW_B + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={22} fill="#1c1404">
                loop task
              </text>
            </g>
            {[0, 1].map((i) => (
              <g key={i} opacity={clamp(hd * 2 - i)}>
                <rect x={1058} y={ROW_B - 30 + i * 32} width={122} height={28} rx={8} fill="#2a3245" stroke={colors.WARM} strokeWidth={2} />
                {i === 1 && (
                  <text x={1119} y={ROW_B - 16 + i * 32 + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={600} fontSize={20} fill={colors.TEXT}>
                    handlers
                  </text>
                )}
              </g>
            ))}
            <Label x={700} y={318} size={24} color={colors.WARM}>
              same pattern
            </Label>
            <g opacity={hd}>
              <circle cx={1066} cy={318} r={11} fill="none" stroke={colors.WARM} strokeWidth={2.5} />
              <line x1={1066} y1={318} x2={1066} y2={311} stroke={colors.WARM} strokeWidth={2.5} />
              <line x1={1066} y1={318} x2={1072} y2={321} stroke={colors.WARM} strokeWidth={2.5} />
              <Label x={1086} y={318} anchor="start" size={22} color={colors.WARM}>
                later
              </Label>
            </g>
          </g>
        );
      })()}

      {/* ---- The fold: a thin sliver and a long bar ---- */}
      {fold > 0.001 && (() => {
        const sl = n(scene.sliver);
        const br = n(scene.bar);
        const ar = n(scene.arrow);
        const BY = 214;
        const BH = 60;
        const sx = lerp(CPU[0].x1 - 60, 400, smooth(sl));
        const sy = lerp(RAIL_Y, BY, smooth(sl));
        const barX0 = 470;
        const barX1 = 1180;
        return (
          <g>
            <rect x={380} y={BY} width={barX1 - 380} height={BH} rx={12} fill={LANE} stroke={LANE_EDGE} strokeWidth={2} opacity={fold} />
            {sl > 0.001 && (
              <g>
                <circle cx={sx + 5} cy={sy + BH / 2} r={34} fill={`url(#${ID}-glow)`} opacity={sl} />
                <rect x={sx} y={sy + 4} width={10} height={lerp(RAIL_H, BH, sl) - 8} rx={3} fill={CRIMSON} opacity={clamp(sl * 3)} />
                <Label x={366} y={BY + BH / 2} anchor="end" size={26} color={CRIMSON} opacity={clamp(sl * 2 - 1)}>
                  interrupt
                </Label>
              </g>
            )}
            {br > 0.001 && (
              <g>
                <rect x={barX0} y={BY + 4} width={(barX1 - barX0 - 4) * br} height={BH - 8} rx={8} fill={RIGHT} />
                <rect x={barX0 + 4} y={BY + 8} width={Math.max(0, (barX1 - barX0 - 12) * br)} height={12} rx={5} fill="#fff" opacity={0.25} />
                <text x={barX0 + ((barX1 - barX0) * br) / 2} y={BY + BH / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={26} fill="#04140d" opacity={clamp(br * 3 - 1)}>
                  task
                </text>
              </g>
            )}
            {ar > 0.001 && (
              <g opacity={Math.min(1, ar * 2)}>
                <path d={`M412 ${BY - 8} Q ${lerp(412, 450, ar)} ${BY - 44} ${lerp(412, 486, ar)} ${BY - 10}`} fill="none" stroke="#ffffff" strokeWidth={3} />
                {ar > 0.9 && <path d={`M478 ${BY - 20} L490 ${BY - 6} L494 ${BY - 24} Z`} fill="#ffffff" />}
                <Label x={512} y={BY - 30} anchor="start" size={26} color={colors.TEXT}>
                  handoff
                </Label>
              </g>
            )}
          </g>
        );
      })()}
      <Label x={640} y={116} size={42} weight={700} opacity={n(scene.finale)}>
        Capture now. Work later.
      </Label>
    </Camera>
  );
}
export const vizScene = () => scene;
