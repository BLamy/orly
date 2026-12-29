// Effect in Prod, chapter 3: a failed request's retries rise as a staircase of doubling waits; 24 clients on the same
// schedule hit the service in waves, jitter spreads the later waves, a budget of five retries ends in the real error,
// and our request lands on its third attempt; an idempotent charge is safe to send twice.
import { Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Backdrop,
  Ball,
  CastDefs,
  Check,
  DIM,
  GREEN,
  GREEN_TXT,
  INK,
  Label,
  MONO,
  RED,
  RED_TXT,
  RequestToken,
  TEAL,
  TEAL_HI,
  TEAL_TXT,
  Tag,
  UI,
  bump,
  clamp,
  env,
  frac,
  lerp,
  mix,
  smooth,
  wave,
  win,
} from './cast';

const voice = voiceTrack(recording);
const G = 'effect-in-prod-3';

const K = {
  failed: voice.on(0, 'failed'),
  weather: voice.on(0, 'weather'),
  sick: voice.on(0, 'sick'),
  blinked: voice.on(0, 'blinked'),
  when: voice.on(0, 'when'),
  at1: voice.at(1),
  schedule: voice.on(1, 'schedule'),
  stepped: voice.on(1, 'stepped'),
  stops: voice.on(1, 'stops'),
  says: voice.on(1, 'says'),
  next: voice.on(1, 'next'),
  at2: voice.at(2),
  exponential: voice.on(2, 'exponential'),
  hundred1: voice.on(2, 'one'),
  two: voice.on(2, 'two'),
  four: voice.on(2, 'four'),
  doubling: voice.on(2, 'doubling'),
  each3: voice.on(3, 'each'),
  struggling: voice.on(3, 'struggling'),
  room: voice.on(3, 'room'),
  trap: voice.on(4, 'trap'),
  oneClient: voice.on(4, 'one'),
  twentyFour: voice.on(4, 'twenty'),
  same: voice.on(4, 'all'),
  delays: voice.on(5, 'delays'),
  lands: voice.on(5, 'lands'),
  spikes: voice.on(5, 'load'),
  ram: voice.on(5, 'battering'),
  at6: voice.at(6),
  jittered: voice.on(6, 'Jittered'),
  scales: voice.on(6, 'scales'),
  point8: voice.on(6, 'point'),
  onePoint2: voice.on(6, 'one#2'),
  at7: voice.at(7),
  waves7: voice.on(7, 'waves'),
  later: voice.on(7, 'later'),
  first7: voice.on(7, 'first'),
  at8: voice.at(8),
  budget: voice.on(8, 'budget'),
  cap: voice.on(8, 'Cap'),
  six: voice.on(8, 'six'),
  spent: voice.on(8, 'spent'),
  realError: voice.on(8, 'real'),
  at9: voice.at(9),
  request9: voice.on(9, 'request'),
  fail1: voice.on(9, 'fail'),
  wait1: voice.on(9, 'wait'),
  fail2: voice.on(9, 'fail#2'),
  wait2: voice.on(9, 'wait#2'),
  third: voice.on(9, 'third'),
  lands9: voice.on(9, 'lands'),
  at10: voice.at(10),
  timeoutDoesnt: voice.on(10, 'timeout'),
  charge: voice.on(10, 'charge'),
  retry10: voice.on(10, 'retry#2'),
  idempotent: voice.on(10, 'idempotent'),
  once: voice.on(10, 'once'),
  however: voice.on(10, 'however'),
};

// ───────────────────────── the schedule, computed ─────────────────────────
// Schedule.exponential("100 millis"), factor 2: delay = 100 ms × 2^(n−1)
const DELAYS = [100, 200, 400, 800, 1600];
const ATTEMPT_MS = DELAYS.reduce<number[]>((acc, d) => [...acc, acc[acc.length - 1] + d], [0]); // 0 100 300 700 1500 3100

// 24 clients, the first four retries; with jitter each delay is scaled by 0.8 + 0.4·random
const N = 24;
const SYNC_MS = ATTEMPT_MS.slice(0, 5); // 0 100 300 700 1500
const rand = mulberry32(1729);
const JIT_MS: number[][] = Array.from({ length: N }, () => {
  const ts = [0];
  for (const d of DELAYS.slice(0, 4)) ts.push(ts[ts.length - 1] + d * (0.8 + 0.4 * rand()));
  return ts;
});

// the herd's time axis
const T_MAX = 1900;
const HX0 = 250;
const HX1 = 1150;
const tx = (ms: number) => HX0 + (ms / T_MAX) * (HX1 - HX0);
const ROW0 = 110;
const ROW_DY = 10;
const rowY = (i: number) => ROW0 + i * ROW_DY;
// load histogram: 50 ms bins centred on multiples of 50 ms
const BIN = 50;
const NB = Math.ceil(T_MAX / BIN) + 1;
const binOf = (ms: number) => Math.round(ms / BIN);
function bins(times: number[][]): number[] {
  const b = new Array<number>(NB).fill(0);
  for (const ts of times) for (const t of ts) b[Math.min(NB - 1, binOf(t))]++;
  return b;
}
const SYNC_BINS = bins(Array.from({ length: N }, () => SYNC_MS));
const JIT_BINS = bins(JIT_MS);
const HIST_BASE = 498;
const PER = 132 / N; // px per arrival: 24 arrivals reach 132 px

// the staircase: attempts at even slots, waits drawn to scale as heights
const AX_Y = 440;
const SLOT = [150, 320, 490, 660, 830, 1000];
const STEP_H = (d: number) => d * 0.18; // 18 36 72 144 288
const barCX = (i: number) => (SLOT[i] + SLOT[i + 1]) / 2;
const BAR_W = 112;

// gear teeth, once
const GEAR = (() => {
  const pts: string[] = [];
  const n = 10;
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? 1 : 0.8;
    pts.push(`${(Math.cos(a) * r).toFixed(3)},${(Math.sin(a) * r).toFixed(3)}`);
  }
  return `M${pts.join(' L')} Z`;
})();

const CAM_HOME: CameraState = { x: 640, y: 360, k: 1 };
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAM_HOME, cameraInterp);
  tl.tween(cam, { x: 300, y: 200, k: 2.3 }, { at: K.scales - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAM_HOME, { at: K.at7 - 0.1, dur: 1.3, ease: ease.move });
  return { tl, life, cam };
}
const scene = buildScene();

function Gear({ x, y, r, rot, o = 1 }: { x: number; y: number; r: number; rot: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x} ${y})`}>
      <circle r={r * 1.5} fill={TEAL} opacity={0.08} />
      <path d={GEAR} transform={`rotate(${rot}) scale(${r})`} fill={`url(#${G}-teal)`} stroke="#c9fff8" strokeOpacity={0.5} strokeWidth={2 / r} />
      <circle r={r * 0.36} fill="#0b1a20" stroke="#c9fff8" strokeOpacity={0.4} strokeWidth={2} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.life);
  const cam = s.get(scene.cam);

  // ── phases
  const fold = win(T, K.trap, 1.3, ease.move); // staircase → herd row 0
  const unfold = win(T, K.at8 + 0.3, 1.3, ease.move); // herd row 0 → staircase
  const inHerd = T > K.trap && T < K.at8 + 1.8;
  const jit = win(T, K.waves7, 1.4, ease.move);

  // ── staircase state: dot k (0..5) appear / red; bar i (0..4) height
  const dotAppear = [win(T, K.failed, 0.6), win(T, K.next - 0.3, 0.5), win(T, K.two + 0.5, 0.4), win(T, K.four + 0.6, 0.4), win(T, K.doubling + 0.3, 0.3), win(T, K.doubling + 1.3, 0.4)];
  const dotRedFirst = [win(T, K.failed, 0.4), win(T, K.two - 0.3, 0.3), win(T, K.four - 0.3, 0.3), win(T, K.doubling - 0.3, 0.3), win(T, K.doubling + 0.55, 0.3), 0];
  const barRise = [win(T, K.hundred1, 0.7, ease.move), win(T, K.two, 0.7, ease.move), win(T, K.four, 0.7, ease.move), win(T, K.doubling, 0.7, ease.move), win(T, K.doubling + 0.7, 0.8, ease.move)];
  const waitGap = win(T, K.says + 0.2, 0.9, ease.move); // the first wait, flat, in line 1

  // second life of the staircase (lines 8 to 10)
  const second = T > K.at8;
  const budgetRed = win(T, K.spent - 0.1, 0.35); // dot 6 fails when the budget is spent
  const reset9 = win(T, K.at9 - 0.6, 0.6); // our request starts again from neutral dots
  const red9 = [win(T, K.fail1, 0.3), win(T, K.fail2, 0.3)];
  const green9 = win(T, K.third, 0.4, ease.pop);
  const laterOut = win(T, K.lands9 + 0.2, 0.7, ease.move);

  const life9 = T > K.at9 - 0.6;
  const dotTone = (k: number): { red: number; green: number } => {
    if (!second) return { red: dotRedFirst[k], green: 0 };
    if (!life9) return { red: k < 5 ? 1 : budgetRed, green: 0 };
    const base = (k < 5 ? 1 : budgetRed) * (1 - reset9);
    if (k < 2) return { red: Math.max(base, red9[k]), green: 0 };
    if (k === 2) return { red: base * (1 - green9), green: green9 };
    return { red: base, green: 0 };
  };

  // ── the herd
  const rowIn = (i: number) => (i === 0 ? 1 : win(T, K.twentyFour + (i - 1) * 0.05, 0.4));
  const herdOut = win(T, K.at8, 0.8, ease.move);
  const retryIn = (c: number, i: number) => win(T, K.delays + (c - 1) * 0.35 + i * 0.012, 0.35, ease.pop);
  const histIn = win(T, K.lands - 0.2, 0.9, ease.move) * (1 - herdOut);
  const spikeRed = env(T, K.spikes, 0.4, K.at6 + 0.4, 0.6);
  const dotR = lerp(8, 4.6, win(T, K.twentyFour, 1.0, ease.move));
  const ramShake = T > K.ram && T < K.ram + 1.2 ? Math.sin((T - K.ram) * 30) * 5 * (1 - (T - K.ram) / 1.2) : 0;

  return (
    <g>
      <defs>
        <CastDefs g={G} />
        <linearGradient id={`${G}-cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c3cddb" />
          <stop offset="1" stopColor="#6b7789" />
        </linearGradient>
      </defs>
      <Backdrop g={G} t={T} cy={330} />

      <Camera {...cam}>
        {/* ───────── the herd (lines 4 to 7) ───────── */}
        {inHerd && (
          <g opacity={1 - herdOut} transform={`translate(${ramShake} 0)`}>
            {/* time axis */}
            <line x1={HX0} y1={rowY(N - 1) + 14} x2={HX1} y2={rowY(N - 1) + 14} stroke="#3a475b" strokeWidth={2} opacity={win(T, K.twentyFour, 0.6)} />
            <Label x={HX1} y={rowY(N - 1) + 40} text="time →" fs={20} color={DIM} anchor="end" o={win(T, K.trap + 0.6, 0.6)} />
            {/* jitter bands of lines 6 and 7 */}
            {[0, 1, 2, 3].map((c) => {
              const ms = SYNC_MS[c + 1];
              const show = c === 0 ? env(T, K.scales, 0.6, K.at8 - 0.2, 0.5) : env(T, K.waves7 + 0.3 * c, 0.6, K.at8 - 0.2, 0.5);
              if (show <= 0.01) return null;
              const glow = c === 0 ? 0.5 + 0.5 * bump(T, K.first7, 1.6) : 0.5;
              return (
                <rect key={c} x={tx(ms * 0.8)} y={ROW0 - 12} width={tx(ms * 1.2) - tx(ms * 0.8)} height={rowY(N - 1) - ROW0 + 24} rx={4} fill={TEAL_HI} opacity={0.14 * show * (1 + glow)} stroke={TEAL_HI} strokeOpacity={0.35 * show} strokeWidth={1.5} />
              );
            })}
            {/* same moment */}
            {(() => {
              const u = win(T, K.same, 0.6, ease.draw);
              const o = 1 - win(T, K.delays, 0.5);
              if (u <= 0.01 || o <= 0.01) return null;
              return (
                <g opacity={o}>
                  <line x1={tx(0)} y1={ROW0 - 18} x2={tx(0)} y2={ROW0 - 18 + (rowY(N - 1) - ROW0 + 36) * u} stroke={RED} strokeWidth={3} strokeDasharray="6 5" />
                  <Tag x={tx(0) + 16} y={ROW0 - 34} anchor="start" text="all failed at the same moment" color={RED_TXT} fs={22} o={win(T, K.same + 0.2, 0.4)} />
                </g>
              );
            })()}
            {/* rows */}
            {Array.from({ length: N }, (_, i) => {
              const ri = rowIn(i);
              if (ri <= 0.01) return null;
              const y = rowY(i);
              const fall = i === 0 ? 0 : herdOut * (40 + i * 6);
              return (
                <g key={i} opacity={i === 0 ? 1 : ri} transform={`translate(0 ${fall})`}>
                  <line x1={HX0} y1={y} x2={HX0 + (HX1 - HX0) * ri} y2={y} stroke="#2a3446" strokeWidth={1.5} />
                  {/* the failure at time 0 (row 0's comes from the staircase) */}
                  {(i > 0 || (fold >= 1 && unfold <= 0)) && <circle cx={tx(0)} cy={y} r={i === 0 ? dotR : 4.6} fill={RED} />}
                  {[1, 2, 3, 4].map((c) => {
                    const u = i === 0 ? (fold >= 1 && unfold <= 0 ? 1 : 0) : retryIn(c, i);
                    if (u <= 0.01) return null;
                    const ms = lerp(SYNC_MS[c], JIT_MS[i][c], jit);
                    return <circle key={c} cx={tx(ms)} cy={y} r={(i === 0 ? dotR : 4.6) * clamp(u, 0, 1.4)} fill={INK} />;
                  })}
                </g>
              );
            })}
            <Tag x={tx(1500) + 30} y={rowY(0) + 34} anchor="start" text="one client" color={INK} fs={24} o={env(T, K.oneClient - 0.2, 0.4, K.twentyFour + 0.2, 0.4)} />
            {/* load on the service */}
            {histIn > 0.01 && (
              <g>
                <line x1={HX0 - 20} y1={HIST_BASE} x2={HX1 + 10} y2={HIST_BASE} stroke="#4a5870" strokeWidth={2} />
                {SYNC_BINS.map((sv, b) => {
                  const v = lerp(sv, JIT_BINS[b], jit) * histIn;
                  if (v <= 0.05) return null;
                  const h = v * PER;
                  const x = tx(b * BIN);
                  const tall = clamp((v - 12) / 8);
                  const col = mix(TEAL, RED, spikeRed * tall);
                  return <rect key={b} x={x - 10} y={HIST_BASE - h} width={20} height={h} rx={3} fill={col} opacity={0.9} />;
                })}
                {/* 24 at once */}
                <g opacity={env(T, K.lands + 0.6, 0.5, K.at6 + 0.4, 0.5)}>
                  <line x1={HX0 - 20} y1={HIST_BASE - N * PER} x2={HX1 + 10} y2={HIST_BASE - N * PER} stroke={INK} strokeWidth={1.5} strokeDasharray="5 6" opacity={0.6} />
                  <Label x={HX1 + 16} y={HIST_BASE - N * PER + 8} text="24" fs={24} color={INK} anchor="start" />
                </g>
              </g>
            )}
            {/* first-retry arithmetic, drawn small so the zoom makes it large */}
            {(() => {
              const o = env(T, K.point8 - 0.1, 0.4, K.at7 - 0.2, 0.4);
              if (o <= 0.01) return null;
              return (
                <g opacity={o}>
                  <Label x={tx(80) - 4} y={ROW0 - 18} text="100 × 0.8 = 80 ms" fs={12} anchor="end" color={TEAL_TXT} />
                  <Label x={tx(120) + 4} y={ROW0 - 18} text="100 × 1.2 = 120 ms" fs={12} anchor="start" color={TEAL_TXT} o={win(T, K.onePoint2, 0.4)} />
                </g>
              );
            })()}
            {/* band labels of line 7 */}
            <Tag x={1186} y={ROW0 - 40} anchor="end" text="4th retry lands at 1,200 – 1,800 ms" color={TEAL_TXT} fs={22} o={env(T, K.waves7 + 1.1, 0.5, K.at8, 0.5)} />
            <Tag x={tx(100) + 30} y={372} anchor="start" text="1st retry lands at 80 – 120 ms" color={TEAL_TXT} fs={22} o={env(T, K.first7 - 0.1, 0.5, K.at8, 0.5)} />
            <Tag x={tx(1500) - 40} y={HIST_BASE - 60} text="spread out" color={INK} fs={22} o={env(T, K.later + 0.3, 0.5, K.at8, 0.5)} />
          </g>
        )}
      </Camera>

      {/* the herd's names, on the screen */}
      {inHerd && (
        <g opacity={1 - herdOut}>
          {(() => {
            const o = env(T, K.twentyFour, 0.4, K.jittered - 0.3, 0.5);
            return (
              <g opacity={o}>
                <Label x={140} y={220} text="24" fs={88} color={INK} weight={800} />
                <Label x={140} y={258} text="clients" fs={28} color={INK} />
                <Label x={140} y={288} text="an example" fs={20} color={DIM} />
              </g>
            );
          })()}
          <Label x={140} y={420} text="load on" fs={26} color={TEAL_TXT} o={histIn * (1 - win(T, K.jittered - 0.3, 0.5)) + histIn * win(T, K.at7 + 1.0, 0.5)} />
          <Label x={140} y={450} text="the service" fs={26} color={TEAL_TXT} o={histIn * (1 - win(T, K.jittered - 0.3, 0.5)) + histIn * win(T, K.at7 + 1.0, 0.5)} />
          <Tag x={1000} y={540 - 150} text="a battering ram" color={RED_TXT} fs={26} o={env(T, K.ram, 0.4, K.at6 + 0.6, 0.5)} />
        </g>
      )}
      {/* Schedule.jittered, on the screen */}
      {(() => {
        const o = env(T, K.jittered - 0.1, 0.5, K.at8, 0.5);
        if (o <= 0.01) return null;
        return (
          <g opacity={o}>
            <rect x={50} y={34} width={300} height={46} rx={23} fill="#0b1a20" stroke={TEAL_HI} strokeWidth={2.5} />
            <text x={200} y={65} fill={TEAL_TXT} fontSize={26} fontFamily={MONO} fontWeight={700} textAnchor="middle">
              Schedule.jittered
            </text>
            <Label x={370} y={66} text="delay × 0.8 to 1.2" fs={26} color={INK} anchor="start" o={win(T, K.at7 + 0.6, 0.5)} />
          </g>
        );
      })()}

      {/* ───────── the staircase (lines 0 to 3, and 8 to 10) ───────── */}
      {(!inHerd || fold < 1 || unfold > 0) && (
        <g>
          {/* axis */}
          {(() => {
            const u = win(T, 0, 1.0, ease.draw);
            const o = second ? unfold : 1 - fold;
            return o > 0.01 ? <line x1={110} y1={AX_Y} x2={110 + (1080 - 110) * u} y2={AX_Y} stroke="#4a5870" strokeWidth={3} strokeLinecap="round" opacity={o} /> : null;
          })()}

          {/* the waits, as steps */}
          {DELAYS.map((d, i) => {
            let h = STEP_H(d) * barRise[i];
            let o = barRise[i] > 0 ? 1 : 0;
            if (i === 0 && barRise[0] <= 0) {
              h = 8 * waitGap;
              o = waitGap;
            }
            h *= 1 - fold;
            o *= 1 - fold;
            if (second) {
              h = STEP_H(d) * unfold;
              o = unfold * (i >= 2 ? 1 - laterOut : 1);
            }
            if (o <= 0.01) return null;
            const cx = barCX(i);
            const glow3 = bump(T, K.each3 + i * 0.55, 1.0);
            const glow9 = i === 0 ? env(T, K.wait1, 0.3, K.fail2, 0.3) : i === 1 ? env(T, K.wait2, 0.3, K.third, 0.4) : 0;
            const glow = Math.max(glow3, glow9);
            const label = `${d} ms`;
            const labelO = (second ? 1 : barRise[i]) * (T > K.at10 + 2 ? 1 - win(T, K.at10 + 2, 0.5) : 1);
            return (
              <g key={i} opacity={o}>
                {glow > 0.01 && <rect x={cx - BAR_W / 2 - 10} y={AX_Y - h - 10} width={BAR_W + 20} height={h + 10} rx={10} fill={TEAL_HI} opacity={0.22 * glow} />}
                <rect x={cx - BAR_W / 2} y={AX_Y - h} width={BAR_W} height={Math.max(h, 0.1)} rx={Math.min(8, h / 2)} fill={`url(#${G}-teal)`} />
                <rect x={cx - BAR_W / 2 + 6} y={AX_Y - h + 3} width={BAR_W - 12} height={Math.min(h * 0.4, 30)} rx={4} fill={`url(#${G}-shine)`} />
                {i === 0 && barRise[0] <= 0 && !second && <Tag x={cx} y={AX_Y - 36} text="wait" color={TEAL_TXT} fs={24} o={win(T, K.says + 0.6, 0.4)} />}
                {(barRise[i] > 0 || second) && <Label x={cx} y={AX_Y - h - 14} text={label} fs={26} color={INK} o={labelO} />}
              </g>
            );
          })}

          {/* attempts */}
          {SLOT.map((x0, k) => {
            let x = x0;
            let y = AX_Y;
            let o = dotAppear[k];
            const h = second ? 1 - unfold : fold; // 1 = sitting on the herd's row 0 at its real time
            if (!second) {
              if (k < 5) {
                x = lerp(x0, tx(ATTEMPT_MS[k]), fold);
                y = lerp(AX_Y, rowY(0), fold);
              } else o *= 1 - fold;
            } else {
              if (k < 5) {
                x = lerp(k === 0 ? tx(0) : tx(JIT_MS[0][k]), x0, unfold);
                y = lerp(rowY(0), AX_Y, unfold);
                o = k >= 3 ? 1 - laterOut : 1;
              } else {
                o = unfold * (1 - laterOut);
              }
            }
            if (o <= 0.01) return null;
            const r = lerp(20, dotR, h);
            const t0 = dotTone(k);
            const white = k === 0 ? 0 : h;
            const tone = { red: t0.red * (1 - white), green: t0.green };
            const numO = second ? win(T, K.cap, 0.5) * (1 - win(T, K.lands9, 0.5)) : 0;
            return (
              <g key={k} opacity={o}>
                <circle cx={x} cy={y} r={r} fill="#0b1018" stroke={INK} strokeWidth={3} opacity={1 - Math.max(tone.red, tone.green)} />
                <Ball g={G} x={x} y={y} r={r} tone="red" o={tone.red} />
                {white > 0.01 && <circle cx={x} cy={y} r={r} fill={INK} opacity={white} />}
                <Ball g={G} x={x} y={y} r={r} tone="green" o={tone.green} glow={tone.green} />
                {numO > 0.01 && <Label x={x} y={y + 8} text={`${k + 1}`} fs={22} color={INK} o={numO} halo={false} />}
                {k === 2 && tone.green > 0.5 && <Check x={x} y={y} size={14} u={green9} w={4} />}
              </g>
            );
          })}

          {/* line 0: the request fails; weather */}
          {(() => {
            const tok = 1 - win(T, K.failed + 0.2, 0.7, ease.move);
            const red = win(T, K.failed, 0.3);
            return (
              <g>
                <RequestToken g={G} x={SLOT[0]} y={lerp(AX_Y, 370, tok)} w={170} h={56} fs={26} s={lerp(0.3, 1, tok) * win(T, 0, 0.4)} o={tok * (1 - red)} />
                <RequestToken g={G} x={SLOT[0]} y={lerp(AX_Y, 370, tok)} w={170} h={56} fs={26} s={lerp(0.3, 1, tok)} o={tok * red} tone="red" />
              </g>
            );
          })()}
          <Tag x={SLOT[0] + 30} y={AX_Y - 50} text="request failed" color={RED_TXT} fs={24} o={env(T, K.failed + 0.4, 0.4, K.schedule, 0.4)} />
          {(() => {
            const o = env(T, K.weather - 0.2, 0.7, K.at1 + 0.2, 0.6);
            if (o <= 0.01) return null;
            const cx = lerp(180, 300, win(T, K.weather - 0.2, 2.5, ease.move)) + Math.sin(T * 0.6) * 6;
            const cy = 250;
            const flash = bump(T, K.blinked, 0.5);
            return (
              <g opacity={o}>
                {flash > 0.01 && <path d={`M${cx + 10} ${cy + 36} L${cx - 14} ${cy + 86} L${cx + 4} ${cy + 86} L${cx - 10} ${cy + 130} L${cx + 26} ${cy + 72} L${cx + 8} ${cy + 72} Z`} fill="#ffe08a" opacity={flash} />}
                {Array.from({ length: 9 }, (_, i) => {
                  const u = frac(T / 0.8 + i * 0.37);
                  const x = cx - 60 + i * 15;
                  const y = cy + 36 + u * 110;
                  return <line key={i} x1={x} y1={y} x2={x - 5} y2={y + 14} stroke="#8fb3d9" strokeWidth={2.5} opacity={0.7 * (1 - u)} strokeLinecap="round" />;
                })}
                <g fill={`url(#${G}-cloud)`}>
                  <circle cx={cx - 40} cy={cy + 10} r={30} />
                  <circle cx={cx} cy={cy - 8} r={42} />
                  <circle cx={cx + 44} cy={cy + 8} r={32} />
                  <rect x={cx - 70} y={cy + 6} width={146} height={36} rx={18} />
                </g>
                <Tag x={cx + 110} y={cy - 22} anchor="start" text="dependency sick" color={INK} fs={24} o={win(T, K.sick - 0.4, 0.4)} />
                <Tag x={cx + 110} y={cy + 24} anchor="start" text="network blinked" color={INK} fs={24} o={win(T, K.blinked - 0.3, 0.4)} />
              </g>
            );
          })()}
          {(() => {
            const o = env(T, K.when, 0.5, K.schedule + 0.2, 0.5);
            if (o <= 0.01) return null;
            return (
              <g opacity={o}>
                <path d={`M${SLOT[0] + 24} ${AX_Y - 20} Q${(SLOT[0] + 640) / 2} ${AX_Y - 150} 600 ${AX_Y - 60}`} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="8 8" opacity={0.6} />
                <Label x={680} y={AX_Y - 50} text="when?" fs={64} color={INK} weight={800} />
              </g>
            );
          })()}

          {/* line 1: the schedule */}
          {(() => {
            const o = win(T, K.schedule - 0.2, 0.6) * (1 - win(T, K.trap, 0.6));
            if (o <= 0.01) return null;
            const small = win(T, K.exponential - 0.3, 1.0, ease.move);
            const notch = win(T, K.stepped + 0.6, 0.5, ease.pop) * 18 + win(T, K.hundred1, 0.4, ease.pop) * 18 + win(T, K.two, 0.4, ease.pop) * 18 + win(T, K.four, 0.4, ease.pop) * 18;
            const gx = lerp(360, 160, small);
            const gy = lerp(250, 92, small);
            const r = lerp(56, 30, small);
            const pulseU = clamp((T - K.stepped) / 0.7);
            return (
              <g>
                {/* failure into the schedule */}
                {pulseU > 0 && pulseU < 1 && <circle cx={lerp(SLOT[0], gx, pulseU)} cy={lerp(AX_Y, gy, pulseU)} r={10} fill={RED} />}
                {/* stop branch */}
                {(() => {
                  const so = env(T, K.stops - 0.2, 0.5, K.at2 + 0.2, 0.5);
                  if (so <= 0.01) return null;
                  return (
                    <g opacity={so}>
                      <line x1={gx + 50} y1={gy - 30} x2={540} y2={160} stroke={RED} strokeWidth={4} strokeDasharray="9 7" />
                      <g transform="translate(590 150)">
                        <path d="M-17 -41 L17 -41 L41 -17 L41 17 L17 41 L-17 41 L-41 17 L-41 -17 Z" fill={RED} stroke="#ffd0cd" strokeWidth={3} />
                        <text y={9} fill="#fff" fontSize={24} fontFamily={UI} fontWeight={800} textAnchor="middle">
                          stop
                        </text>
                      </g>
                    </g>
                  );
                })()}
                {/* wait branch */}
                {(() => {
                  const wo = env(T, K.says - 0.2, 0.5, K.at2 + 0.2, 0.5);
                  return wo > 0.01 ? <line x1={gx} y1={gy + 60} x2={barCX(0)} y2={AX_Y - 50} stroke={GREEN} strokeWidth={4} strokeDasharray="9 7" opacity={wo} /> : null;
                })()}
                <g opacity={o}>
                  <Gear x={gx} y={gy} r={r} rot={T * 6 + notch} />
                  <Label x={gx} y={gy + r + 34} text="schedule" fs={28} color={TEAL_TXT} o={1 - small} />
                  <Label x={gx + r + 18} y={gy + 10} text="exponential: × 2 each time" fs={30} color={TEAL_TXT} anchor="start" o={small} />
                </g>
              </g>
            );
          })()}

          {/* line 3: the struggling service and its room to recover */}
          {(() => {
            const o = env(T, K.struggling - 0.5, 0.6, K.trap, 0.6);
            if (o <= 0.01) return null;
            // room grows with the total wait so far: 100, 300, 700, 1500, 3100 ms of 3100
            const steps = [0, 1, 2, 3, 4].map((i) => win(T, K.each3 + i * 0.55, 0.45, ease.move));
            let room = 0;
            steps.forEach((u, i) => (room += (DELAYS[i] / 3100) * u));
            return (
              <g opacity={o}>
                <rect x={130} y={160} width={330} height={130} rx={18} fill="#0e1622" stroke="#5b6779" strokeWidth={2.5} />
                <Label x={295} y={200} text="struggling service" fs={26} color={INK} />
                <rect x={155} y={222} width={280} height={26} rx={13} fill="#14202c" stroke="#2f3d50" strokeWidth={2} />
                <rect x={155} y={222} width={280 * room} height={26} rx={13} fill={`url(#${G}-green)`} />
                <Label x={295} y={276} text="room to recover" fs={22} color={GREEN_TXT} o={win(T, K.room - 0.2, 0.4)} />
              </g>
            );
          })()}

          {/* line 8: the budget */}
          {(() => {
            const o = env(T, K.cap - 0.2, 0.5, K.at10 - 0.4, 0.5);
            if (o <= 0.01) return null;
            return (
              <g opacity={o}>
                <rect x={110} y={52} width={190} height={52} rx={26} fill="#0b1a20" stroke={TEAL_HI} strokeWidth={2.5} />
                <text x={205} y={87} fill={TEAL_TXT} fontSize={28} fontFamily={MONO} fontWeight={700} textAnchor="middle">
                  times: 5
                </text>
                <Label x={330} y={88} text="1 + 5 retries = 6 attempts" fs={28} color={INK} anchor="start" o={win(T, K.six, 0.5)} />
              </g>
            );
          })()}
          {(() => {
            const u = win(T, K.spent + 0.2, 0.7, ease.draw);
            const o = 1 - win(T, K.at9 - 0.6, 0.5);
            if (u <= 0.01 || o <= 0.01) return null;
            const wx = 1078;
            const pop = win(T, K.realError, 0.6, ease.pop);
            return (
              <g opacity={o}>
                <rect x={wx - 9} y={AX_Y - 220 * u} width={18} height={220 * u + 20} rx={4} fill={`url(#${G}-red)`} />
                {Array.from({ length: Math.floor(10 * u) }, (_, i) => (
                  <line key={i} x1={wx - 9} y1={AX_Y + 10 - i * 22} x2={wx + 9} y2={AX_Y + 10 - i * 22} stroke="#5a1210" strokeWidth={2} />
                ))}
                <g transform={`translate(${lerp(wx, 1162, clamp(pop))} ${AX_Y - 110}) scale(${clamp(pop, 0, 1.2)})`}>
                  <rect x={-70} y={-30} width={140} height={60} rx={12} fill="#2a0f12" stroke={RED} strokeWidth={3.5} />
                  <text y={9} fill={RED_TXT} fontSize={26} fontFamily={UI} fontWeight={800} textAnchor="middle">
                    real error
                  </text>
                </g>
                <Tag x={1162} y={AX_Y - 175} text="budget spent" color={RED_TXT} fs={22} o={win(T, K.spent, 0.4)} />
              </g>
            );
          })()}
          {/* brace under the attempts */}
          {(() => {
            const o = env(T, K.cap + 0.3, 0.5, K.at9 - 0.6, 0.5);
            if (o <= 0.01) return null;
            const y = AX_Y + 34;
            return (
              <g opacity={o}>
                <path d={`M${SLOT[1] - 20} ${y} L${SLOT[1] - 20} ${y + 10} L${SLOT[5] + 20} ${y + 10} L${SLOT[5] + 20} ${y}`} fill="none" stroke={INK} strokeWidth={2.5} opacity={0.7} />
                <Label x={(SLOT[1] + SLOT[5]) / 2} y={y + 40} text="retries 1 – 5" fs={24} color={INK} />
              </g>
            );
          })()}

          {/* line 9: our request hops along its attempts */}
          {(() => {
            const o = env(T, K.request9 - 0.2, 0.5, K.at10 + 0.4, 0.6);
            if (o <= 0.01) return null;
            const h1 = win(T, K.wait1, 0.6, ease.move);
            const h2 = win(T, K.wait2, 1.4, ease.move);
            const seg = h2 > 0 ? 1 + h2 : h1;
            const x = seg <= 1 ? lerp(SLOT[0], SLOT[1], seg) : lerp(SLOT[1], SLOT[2], seg - 1);
            const hop = Math.sin(frac(seg) * Math.PI) * (seg < 1 ? 30 : 50);
            return (
              <g>
                <RequestToken g={G} x={x} y={AX_Y - 160 - hop} w={150} h={50} fs={24} o={o} glow={0.4} />
                <Tag x={SLOT[0]} y={AX_Y + 52} text="fail" color={RED_TXT} fs={24} o={env(T, K.fail1, 0.3, K.at10, 0.5)} />
                <Tag x={SLOT[1]} y={AX_Y + 52} text="fail" color={RED_TXT} fs={24} o={env(T, K.fail2, 0.3, K.at10, 0.5)} />
                <Tag x={SLOT[2]} y={AX_Y + 52} text="success" color={GREEN_TXT} fs={24} o={env(T, K.third, 0.3, K.at10, 0.5)} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ───────── line 10: a charge, sent twice ───────── */}
      {T > K.at10 - 0.5 && (
        <g>
          <Tag x={640} y={70} text="retry only what is safe to repeat" color={INK} fs={28} o={win(T, K.at10, 0.5)} />
          {(() => {
            const o = win(T, K.at10 + 0.6, 0.6);
            const SX = 1010;
            const SY = 250;
            const CX = 640;
            // three sends: the first, the retry, and one more
            const sends = [K.timeoutDoesnt - 0.2, K.retry10, K.however];
            const charged = win(T, sends[0] + 0.9, 0.3);
            const lateReply = clamp((T - sends[0] - 1.1) / 2.4);
            const timedOut = win(T, K.charge - 0.1, 0.4);
            return (
              <g opacity={o}>
                {/* client: our request */}
                <RequestToken g={G} x={CX} y={SY} w={170} h={56} fs={26} glow={0.3} />
                {/* the service, with its ledger */}
                <rect x={SX - 120} y={SY - 90} width={240} height={180} rx={18} fill="#0e1622" stroke="#6b7a90" strokeWidth={2.5} />
                <Label x={SX} y={SY - 56} text="service" fs={26} color={INK} />
                <g opacity={charged}>
                  <rect x={SX - 96} y={SY - 30} width={192} height={54} rx={12} fill="#0b2a16" stroke={GREEN} strokeWidth={2.5} />
                  <Label x={SX - 18} y={SY + 6} text="$ charged" fs={24} color={GREEN_TXT} halo={false} />
                  <Check x={SX + 66} y={SY - 3} size={14} w={4} color={GREEN_TXT} u={charged} />
                </g>
                <Label x={SX} y={SY + 64} text="charged once" fs={24} color={INK} o={win(T, K.once - 0.2, 0.4)} />
                {/* the sends */}
                {sends.map((at, k) => {
                  const u = clamp((T - at) / 0.9);
                  if (u <= 0 || u >= 1) return null;
                  const x = lerp(CX + 90, SX - 126, smooth(u));
                  return (
                    <g key={k} transform={`translate(${x} ${SY - 4})`}>
                      <rect x={-56} y={-20} width={112} height={40} rx={10} fill="#1d1608" stroke="#f5b82e" strokeWidth={2.5} />
                      <text y={8} fill="#ffd36b" fontSize={22} fontFamily={UI} fontWeight={800} textAnchor="middle">
                        charge $
                      </text>
                    </g>
                  );
                })}
                {/* the late reply */}
                {lateReply > 0 && lateReply < 1 && (
                  <g transform={`translate(${lerp(SX - 126, CX + 90, lateReply)} ${SY + 40})`}>
                    <rect x={-34} y={-15} width={68} height={30} rx={8} fill="#0b2a16" stroke={GREEN} strokeWidth={2} />
                    <Check x={0} y={0} size={10} w={3} color={GREEN_TXT} />
                  </g>
                )}
                <Tag x={CX} y={SY + 66} text="timed out ≠ failed" color={RED_TXT} fs={24} o={timedOut * (1 - win(T, K.retry10 - 0.3, 0.4))} />
                {/* the retry: idempotent, so the second send lands on the same charge */}
                {(() => {
                  const io = win(T, K.idempotent - 0.1, 0.5);
                  const hit = bump(T, K.retry10 + 0.85, 0.6) + bump(T, K.however + 0.85, 0.6);
                  return (
                    <g>
                      {hit > 0.01 && <rect x={SX - 104} y={SY - 38} width={208} height={70} rx={16} fill="none" stroke={GREEN_TXT} strokeWidth={3} opacity={hit} />}
                      <Tag x={CX} y={SY + 66} text="retry" color={INK} fs={24} o={env(T, K.retry10 - 0.2, 0.3, K.idempotent - 0.3, 0.3)} />
                      <Tag x={(CX + SX) / 2 + 40} y={SY + 150} text="idempotent = safe to send twice" color={GREEN_TXT} fs={26} o={io} />
                      <Label x={SX} y={SY + 118} text="an example: a charge" fs={20} color={DIM} o={win(T, K.at10 + 1.0, 0.5)} />
                    </g>
                  );
                })()}
              </g>
            );
          })()}
          {/* the request's three attempts stay, small, at the left */}
        </g>
      )}
      {/* subtle rest motion on the final frame */}
      {T > K.at10 && <circle cx={1010} cy={250} r={140 + 6 * wave(T, 3)} fill={GREEN} opacity={0.03} />}
    </g>
  );
}

export const vizScene = () => scene;
