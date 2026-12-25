// From Reset to Radio, chapter 2: two core rails swept by a now-line, woven with the tasks FreeRTOS chooses.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { CameraState, SceneState } from '../../core';
import { BLUE, CRIMSON, CRIMSON_DEEP, F, GREY, LANE, Label, QuestionTag, RIGHT, TASK, clamp, lerp, smooth } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'esp32-reset-to-radio-2';

// ---- Rails ----
const X0 = 230;
const X1 = 1190;
const W = X1 - X0;
const RAIL = [
  { y: 222, h: 84, name: 'CPU 0' },
  { y: 398, h: 84, name: 'CPU 1' },
];
const GAP_Y = 352; // between the rails

// One sweep of the now-line per spoken line.
const SWEEPS = [...Array.from({ length: voice.lines }, (_, i) => (i === 7 ? voice.end(6) + 0.05 : voice.at(i))), voice.end(voice.lines - 1) + 0.6];
const LAST = SWEEPS.length - 1;
function sweepOf(t: number) {
  if (t >= SWEEPS[LAST]) return LAST - 1;
  let k = 0;
  while (k < LAST - 1 && t >= SWEEPS[k + 1]) k++;
  return k;
}
const xIn = (k: number, t: number) => X0 + ((t - SWEEPS[k]) / (SWEEPS[k + 1] - SWEEPS[k])) * W;
const xAt = (t: number) => xIn(sweepOf(t), Math.min(t, SWEEPS[LAST]));

type Kind = 'setup' | 'wait' | 'main' | 'loop' | 'timer' | 'idle' | 'wifi';
interface Seg {
  t0: number;
  t1: number;
  kind: Kind;
  label?: string;
  labelAt?: number;
}
const STYLE: Record<Kind, { fill: string; text: string; stroke?: string }> = {
  setup: { fill: `url(#${ID}-hatch)`, text: '#ffd1dc', stroke: CRIMSON_DEEP },
  wait: { fill: `url(#${ID}-grey)`, text: colors.MUTED, stroke: '#4b5670' },
  main: { fill: '#d93a60', text: '#ffffff' },
  loop: { fill: TASK.loop, text: '#1c1404' },
  timer: { fill: TASK.timer, text: '#04140d' },
  idle: { fill: TASK.idle, text: '#0b0f19' },
  wifi: { fill: BLUE, text: '#06122a' },
};

const T = {
  core0: voice.on(0, 'core'),
  shared: voice.on(0, 'shared'),
  waits: voice.on(0, 'waits'),
  prepares: voice.on(1, 'prepares'),
  releases: voice.on(1, 'releases'),
  coreOne: voice.on(1, 'core'),
  ownStart: voice.on(1, 'its own'),
  creates: voice.on(2, 'creates'),
  pinned: voice.on(2, 'pinned'),
  before: voice.on(2, 'before'),
  small: voice.on(3, 'small'),
  starts: voice.on(3, 'starts'),
  highest: voice.on(3, 'highest-priority'),
  ready3: voice.on(3, 'ready'),
  allowed: voice.on(3, 'allowed'),
  readyW: voice.on(4, 'ready'),
  preempts: voice.on(4, 'preempts'),
  polite: voice.on(4, 'polite'),
  waits5: voice.on(5, 'waits'),
  leaves: voice.on(5, 'leaves'),
  immediately: voice.on(5, 'immediately'),
  calls: voice.on(6, 'calls'),
  code6: voice.on(6, 'your'),
  ifIt: voice.on(6, 'if'),
  returns: voice.on(6, 'returns'),
  deletes: voice.on(6, 'deletes'),
  yourCode: voice.on(7, 'code'),
  shares: voice.on(7, 'shares'),
  event: voice.on(7, 'event'),
  timer: voice.on(7, 'timer'),
  idle: voice.on(7, 'idle'),
};

const LOOP_LAND = T.ready3 + 0.5;
const MAIN_LAND = T.allowed + 0.7;
const WIFI_LAND = T.preempts + 0.25;
const WIFI_END = T.polite - 0.4;
const TIMER_LAND = T.leaves;
const S7 = SWEEPS[7];

const SEGS: Seg[][] = [
  [
    { t0: T.core0, t1: MAIN_LAND, kind: 'setup', label: 'shared setup', labelAt: T.shared },
    { t0: MAIN_LAND, t1: WIFI_LAND, kind: 'main', label: 'main' },
    { t0: WIFI_LAND, t1: WIFI_END, kind: 'wifi', label: 'Wi-Fi work' },
    { t0: WIFI_END, t1: S7, kind: 'main', label: 'main' },
    { t0: S7, t1: S7 + 2.5, kind: 'main', label: 'your code', labelAt: T.yourCode },
    { t0: S7 + 2.5, t1: S7 + 3.1, kind: 'idle' },
    { t0: S7 + 3.1, t1: T.timer - 0.8, kind: 'main' },
    { t0: T.timer - 0.8, t1: T.timer + 1.4, kind: 'timer', label: 'timer', labelAt: T.timer },
    { t0: T.timer + 1.4, t1: T.timer + 2.4, kind: 'main' },
    { t0: T.timer + 2.4, t1: SWEEPS[LAST] + 1, kind: 'loop' },
  ],
  [
    { t0: T.coreOne + 0.3, t1: SWEEPS[2], kind: 'setup' },
    { t0: SWEEPS[2], t1: LOOP_LAND, kind: 'wait', label: 'waiting', labelAt: SWEEPS[2] },
    { t0: LOOP_LAND, t1: T.leaves, kind: 'loop', label: 'event loop' },
    { t0: TIMER_LAND, t1: TIMER_LAND + 3.4, kind: 'timer', label: 'timer' },
    { t0: TIMER_LAND + 3.4, t1: SWEEPS[6] + 2.8, kind: 'idle' },
    { t0: SWEEPS[6] + 2.8, t1: SWEEPS[6] + 5.0, kind: 'loop' },
    { t0: SWEEPS[6] + 5.0, t1: S7, kind: 'idle' },
    { t0: S7, t1: S7 + 0.9, kind: 'idle' },
    { t0: S7 + 0.9, t1: S7 + 1.5, kind: 'loop' },
    { t0: S7 + 1.5, t1: S7 + 2.4, kind: 'idle' },
    { t0: S7 + 2.4, t1: T.event - 1.4, kind: 'timer' },
    { t0: T.event - 1.4, t1: T.event + 1.0, kind: 'loop', label: 'event loop', labelAt: T.event },
    { t0: T.event + 1.0, t1: T.idle - 0.8, kind: 'timer' },
    { t0: T.idle - 0.8, t1: SWEEPS[LAST] + 1, kind: 'idle', label: 'idle', labelAt: T.idle },
  ],
];
const APP_MAIN_AT = T.calls;
const textW = (s: string, size: number) => s.length * size * 0.56;

// Ready pool above CPU 0.
const POOL_BOTTOM = 206;
const SLOT = [866, 980, 1094];
const SLOT_W = 96;
const H = { loop: 124, main: 80, timer: 50, wifi: 124 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string) => tl.channel(name, 0);

  const rails = ch('rails');
  const lit0 = ch('lit0');
  const lit1 = ch('lit1');
  const waitTxt = ch('waitTxt');
  const ticks = ch('ticks');
  const gate = ch('gate');
  const drop = ch('drop');
  const startTag = ch('startTag');
  const mainPop = ch('mainPop');
  const pin = ch('pin');
  const sign = ch('sign');
  const signOn = ch('signOn');
  const rtos = ch('rtos');
  const poolIn = ch('poolIn');
  const prio = ch('prio');
  const sel = ch('sel');
  const selHop = ch('selHop');
  const loopDrop = ch('loopDrop');
  const mainDrop = ch('mainDrop');
  const wifiIn = ch('wifiIn');
  const wifiReady = ch('wifiReady');
  const wifiDrop = ch('wifiDrop');
  const paused = ch('paused');
  const hourglass = ch('hourglass');
  const lift = ch('lift');
  const timerDrop = ch('timerDrop');
  const takes = ch('takes');
  const swell = ch('swell');
  const yours = ch('yours');
  const ghost = ch('ghost');
  const ghostRet = ch('ghostRet');
  const crumple = ch('crumple');
  const glow = ch('glow');
  const finale = ch('finale');

  // 0
  tl.tween(rails, 1, { at: 0, dur: 0.45, ease: ease.enter });
  tl.tween(lit0, 1, { at: T.core0 - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(waitTxt, 1, { at: T.waits - 0.1, dur: 0.5, ease: ease.enter });
  // 1
  tl.tween(ticks, 1, { at: T.prepares, dur: 0.6, ease: ease.pop });
  tl.tween(gate, 1, { at: T.releases, dur: 0.7, ease: ease.move });
  tl.tween(waitTxt, 0, { at: T.releases, dur: 0.4, ease: ease.move });
  tl.tween(drop, 1, { at: T.coreOne - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(lit1, 1, { at: T.coreOne + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(startTag, 1, { at: T.ownStart - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(drop, 2, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(ticks, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  tl.tween(startTag, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  // 2
  tl.tween(mainPop, 1, { at: T.creates, dur: 0.6, ease: ease.pop });
  tl.tween(pin, 1, { at: T.pinned - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(sign, 1, { at: T.before - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pin, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  // 3
  tl.tween(rtos, 1, { at: T.small - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(signOn, 1, { at: T.starts, dur: 0.4, ease: ease.move });
  tl.tween(sign, 0, { at: T.starts + 1.4, dur: 0.5, ease: ease.move });
  tl.tween(poolIn, 1, { at: T.starts + 0.3, dur: 0.6, ease: ease.pop });
  tl.tween(prio, 1, { at: T.starts + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(sel, 1, { at: T.highest - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(loopDrop, 1, { at: T.ready3, dur: LOOP_LAND - T.ready3, ease: ease.move });
  tl.tween(selHop, 1, { at: T.allowed - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(mainDrop, 1, { at: T.allowed + 0.3, dur: MAIN_LAND - T.allowed - 0.3, ease: ease.move });
  tl.tween(sel, 0, { at: MAIN_LAND, dur: 0.3, ease: ease.move });
  tl.tween(rtos, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(prio, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  // 4
  tl.tween(wifiIn, 1, { at: voice.on(4, 'Wi-Fi') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(wifiReady, 1, { at: T.readyW - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(wifiDrop, 1, { at: T.preempts - 0.15, dur: WIFI_LAND - T.preempts + 0.15, ease: ease.move });
  tl.tween(paused, 1, { at: WIFI_LAND, dur: 0.5, ease: ease.move });
  tl.tween(paused, 2, { at: WIFI_END - 0.4, dur: 0.4, ease: ease.move });
  // 5
  tl.tween(hourglass, 1, { at: T.waits5 - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lift, 1, { at: T.leaves, dur: 0.7, ease: ease.move });
  tl.tween(timerDrop, 1, { at: T.leaves - 0.55, dur: 0.55, ease: ease.move });
  tl.tween(takes, 1, { at: T.immediately - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hourglass, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(lift, 2, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(takes, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });
  // 6
  tl.tween(swell, 1, { at: voice.at(6), dur: 0.8, ease: ease.move });
  tl.tween(yours, 1, { at: T.code6 - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 1, { at: T.ifIt - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ghostRet, 1, { at: T.returns, dur: 0.6, ease: ease.move });
  tl.tween(crumple, 1, { at: T.deletes, dur: 0.9, ease: ease.move });
  tl.tween(yours, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(swell, 0, { at: voice.end(6) + 0.2, dur: 0.8, ease: ease.move });
  // 7
  tl.tween(glow, 1, { at: T.yourCode, dur: 0.6, ease: ease.enter });
  tl.tween(finale, 1, { at: T.idle + 0.5, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, clock, rails, lit0, lit1, waitTxt, ticks, gate, drop, startTag, mainPop, pin, sign, signOn, rtos, poolIn, prio,
    sel, selHop, loopDrop, mainDrop, wifiIn, wifiReady, wifiDrop, paused, hourglass, lift, timerDrop, takes, swell, yours, ghost,
    ghostRet, crumple, glow, finale,
  };
}
const scene = buildScene();

/** The pieces of a rail's segments visible at time t: this sweep up to now, and what's left of the last sweep beyond the gap. */
function pieces(segs: Seg[], t: number) {
  const k = sweepOf(t);
  const tc = Math.min(t, SWEEPS[LAST]);
  const now = xIn(k, tc);
  const out: { x0: number; x1: number; seg: Seg; current: boolean; fade: number }[] = [];
  for (const seg of segs) {
    const a = Math.max(seg.t0, SWEEPS[k]);
    const b = Math.min(seg.t1, tc);
    if (b > a) out.push({ x0: xIn(k, a), x1: xIn(k, b), seg, current: true, fade: 1 });
    if (k > 0) {
      const pa = Math.max(seg.t0, SWEEPS[k - 1]);
      const pb = Math.min(seg.t1, SWEEPS[k]);
      if (pb > pa) {
        const x0 = Math.max(xIn(k - 1, pa), now + 26);
        const x1 = xIn(k - 1, pb);
        if (x1 > x0) out.push({ x0, x1, seg, current: false, fade: clamp((x0 - now - 26) / 80 + 0.35) });
      }
    }
  }
  return { out, now };
}

function PoolBlock({ x, y, w, h, kind, lines, opacity = 1, sub, sub2 }: { x: number; y: number; w: number; h: number; kind: Kind; lines: string[]; opacity?: number; sub?: string; sub2?: string }) {
  if (opacity <= 0.001) return null;
  const st = STYLE[kind];
  return (
    <g opacity={opacity}>
      <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx={14} fill={st.fill} opacity={0.15} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill={st.fill} />
      <rect x={x + 5} y={y + 4} width={w - 10} height={Math.min(18, h * 0.25)} rx={6} fill="#fff" opacity={0.22} />
      {lines.map((l, i) => (
        <text key={i} x={x + w / 2} y={y + 24 + i * 24} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={22} fill={st.text}>
          {l}
        </text>
      ))}
      {sub && (
        <g>
          <rect x={x + 8} y={y + h - 54} width={w - 16} height={46} rx={7} fill="#1c1404" opacity={0.85} />
          <text x={x + w / 2} y={y + h - 42} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={20} fill={colors.WARM}>
            {sub}
          </text>
          <text x={x + w / 2} y={y + h - 20} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={20} fill={colors.WARM}>
            {sub2}
          </text>
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const t = n(scene.clock);
  const rails = n(scene.rails);
  const swell = n(scene.swell);
  const glow = n(scene.glow);
  const lits = [n(scene.lit0), n(scene.lit1)];
  const railGeom = RAIL.map((r, i) => (i === 0 ? { ...r, y: r.y - 12 * swell, h: r.h + 24 * swell } : r));

  // Moving pool blocks: from a slot to a rail at the landing x.
  const dropTo = (slot: number, h: number, railIdx: number, landT: number, u: number) => {
    const rg = railGeom[railIdx];
    const e = u;
    const lx = xAt(landT);
    return {
      x: lerp(SLOT[slot], lx - 8, e),
      y: lerp(POOL_BOTTOM - h, rg.y, e),
      w: lerp(SLOT_W, 16, e),
      h: lerp(h, rg.h, e),
    };
  };

  return (
    <Camera {...(s.get(scene.cam) as CameraState)}>
      <defs>
        <pattern id={`${ID}-hatch`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="14" fill="#4a1a2a" />
          <rect width="5" height="14" fill="#7a2a43" />
        </pattern>
        <pattern id={`${ID}-grey`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="14" fill="#1d2433" />
          <rect width="4" height="14" fill="#2c3549" />
        </pattern>
        <linearGradient id={`${ID}-lane`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#222b40" />
          <stop offset="1" stopColor="#121725" />
        </linearGradient>
        <linearGradient id={`${ID}-now`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={CRIMSON} stopOpacity="0" />
          <stop offset="1" stopColor={CRIMSON} stopOpacity="0.35" />
        </linearGradient>
      </defs>

      <QuestionTag opacity={rails} />

      {/* ---- Rails ---- */}
      {railGeom.map((r, i) => {
        const lit = lits[i];
        const { out, now } = pieces(SEGS[i], t);
        const live = i === 0 ? lit > 0 : lit > 0.01;
        const showFrom = i === 0 ? T.core0 : T.coreOne;
        return (
          <g key={r.name} opacity={rails}>
            <rect x={X0 - 6} y={r.y - 6} width={W + 12} height={r.h + 12} rx={16} fill={CRIMSON} opacity={0.08 * lit} />
            <rect x={X0} y={r.y} width={W} height={r.h} rx={12} fill={`url(#${ID}-lane)`} stroke={lit > 0.5 ? CRIMSON_DEEP : '#333d55'} strokeWidth={2} />
            {/* time ticks */}
            {Array.from({ length: 13 }, (_, j) => (
              <line key={j} x1={X0 + (j * W) / 12} y1={r.y + r.h - 8} x2={X0 + (j * W) / 12} y2={r.y + r.h - 2} stroke="#3c4762" strokeWidth={1.5} />
            ))}
            <Label x={60} y={r.y + r.h / 2} anchor="start" size={34} weight={800} color={lit > 0.5 ? colors.TEXT : colors.MUTED}>
              {r.name}
            </Label>
            {/* segments */}
            {out.map((p, j) => {
              const st = STYLE[p.seg.kind];
              const w = p.x1 - p.x0;
              const label = p.seg.label;
              const lsize = label === 'call_start_cpu1' ? 22 : 24;
              const showLabel = p.current && label && t >= (p.seg.labelAt ?? 0) && w > textW(label, lsize) * 0.93 + 8;
              const isMine = p.seg.label === 'your code' || (p.seg.kind === 'main' && t >= SWEEPS[7]);
              return (
                <g key={j} opacity={p.fade}>
                  {isMine && glow > 0 && <rect x={p.x0 - 4} y={r.y - 4} width={w + 8} height={r.h + 8} rx={10} fill={CRIMSON} opacity={0.3 * glow} />}
                  <rect x={p.x0 + 1} y={r.y + 5} width={Math.max(0, w - 2)} height={r.h - 10} rx={7} fill={st.fill} stroke={st.stroke} strokeWidth={st.stroke ? 1.5 : 0} />
                  {!st.stroke && <rect x={p.x0 + 4} y={r.y + 8} width={Math.max(0, w - 8)} height={10} rx={4} fill="#fff" opacity={0.2} />}
                  {/* app_main inside main */}
                  {p.seg.kind === 'main' && p.seg.label === 'main' && t >= APP_MAIN_AT && (() => {
                    const k = sweepOf(t);
                    if (!p.current) return null;
                    const ax0 = Math.max(p.x0, xIn(k, Math.max(APP_MAIN_AT, SWEEPS[k])));
                    const aw = p.x1 - ax0;
                    if (aw <= 2) return null;
                    return (
                      <g>
                        <rect x={ax0 + 6} y={r.y + 14} width={Math.max(0, aw - 12)} height={r.h - 28} rx={6} fill="#8f1534" stroke="#ffc2cf" strokeWidth={2} />
                        {aw > 190 && (
                          <text x={ax0 + aw / 2} y={r.y + r.h / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.mono} fontWeight={700} fontSize={26} fill="#ffffff">
                            app_main()
                          </text>
                        )}
                      </g>
                    );
                  })()}
                  {showLabel && !(p.seg.kind === 'main' && p.seg.label === 'main' && t >= APP_MAIN_AT && p.x1 - xAt(Math.max(APP_MAIN_AT, SWEEPS[sweepOf(t)])) > 20) && (
                    <text x={p.x0 + w / 2} y={r.y + r.h / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={lsize} fill={st.text}>
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
            {/* now-line */}
            {live && t >= showFrom - 0.2 && (
              <g opacity={i === 0 ? lit : lit}>
                <rect x={now - 60} y={r.y} width={60} height={r.h} fill={`url(#${ID}-now)`} />
                <line x1={now} y1={r.y - 14} x2={now} y2={r.y + r.h + 14} stroke={CRIMSON} strokeWidth={4} strokeLinecap="round" />
                <circle cx={now} cy={r.y - 14} r={5} fill={CRIMSON} />
              </g>
            )}
            {i === 0 && lit < 1 && <line x1={X0 + 2} y1={r.y - 10} x2={X0 + 2} y2={r.y + r.h + 10} stroke={CRIMSON} strokeWidth={4} opacity={1 - lit} strokeLinecap="round" />}
          </g>
        );
      })}

      {/* CPU 1 waiting at its gate */}
      {(() => {
        const g = n(scene.gate);
        const r = RAIL[1];
        if (g >= 1) return null;
        const up = g * (r.h + 30);
        return (
          <g opacity={rails * (1 - clamp((g - 0.5) * 2))}>
            <defs>
              <clipPath id={`${ID}-gate`}>
                <rect x={X0 - 20} y={r.y - 40} width={90} height={r.h + 56} />
              </clipPath>
            </defs>
            <rect x={X0 - 16} y={r.y - 18} width={8} height={r.h + 36} rx={3} fill="#9aa5b8" />
            <rect x={X0 + 56} y={r.y - 18} width={8} height={r.h + 36} rx={3} fill="#9aa5b8" />
            <g clipPath={`url(#${ID}-gate)`} transform={`translate(0 ${-up})`}>
              {[0, 1, 2, 3].map((j) => (
                <rect key={j} x={X0 - 4 + j * 16} y={r.y - 10} width={6} height={r.h + 20} rx={2} fill={colors.WARM} />
              ))}
              <rect x={X0 - 10} y={r.y + r.h / 2 - 4} width={68} height={8} rx={3} fill={colors.WARM} />
            </g>
          </g>
        );
      })()}
      <Label x={X0 + W / 2} y={RAIL[1].y + RAIL[1].h / 2} size={28} color={colors.MUTED} opacity={n(scene.waitTxt)}>
        waiting
      </Label>

      {/* ready ticks */}
      {n(scene.ticks) > 0.001 &&
        RAIL.map((r) => (
          <g key={r.name} opacity={Math.min(1, n(scene.ticks))} transform={`translate(196 ${r.y - 4}) scale(${Math.min(1.2, n(scene.ticks))})`}>
            <circle r={14} fill={RIGHT} />
            <path d="M-6 0 L-1 5 L7 -5" fill="none" stroke="#04140d" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}

      {/* CPU 0 releases CPU 1 */}
      {n(scene.drop) > 0.001 && n(scene.drop) < 2 && (() => {
        const d = Math.min(1, n(scene.drop));
        const fade = n(scene.drop) > 1 ? 2 - n(scene.drop) : 1;
        const x = xAt(T.coreOne);
        const y0 = RAIL[0].y + RAIL[0].h + 4;
        const y1 = RAIL[1].y - 4;
        const ye = lerp(y0, y1, d);
        return (
          <g opacity={fade}>
            <line x1={x} y1={y0} x2={x} y2={ye} stroke="#ffd1dc" strokeWidth={5} strokeLinecap="round" />
            <path d={`M${x - 12} ${ye - 14} L${x + 12} ${ye - 14} L${x} ${ye + 2} Z`} fill="#ffd1dc" />
          </g>
        );
      })()}
      <g opacity={n(scene.startTag)}>
        <Label x={xAt(T.coreOne) + 26} y={GAP_Y} anchor="start" size={26}>
          CPU 1 starts at
        </Label>
        <Label x={xAt(T.coreOne) + 236} y={GAP_Y} anchor="start" size={26} mono color="#ffd1dc">
          call_start_cpu1
        </Label>
      </g>

      {/* scheduler: not yet / on */}
      {n(scene.sign) > 0.001 && (() => {
        const on = n(scene.signOn);
        const cx = 640;
        return (
          <g opacity={n(scene.sign)}>
            <rect x={cx - 190} y={GAP_Y - 24} width={50} height={48 - 20} rx={14} transform="translate(0 10)" fill={on > 0.5 ? '#14532d' : '#2a3245'} stroke={on > 0.5 ? RIGHT : GREY} strokeWidth={2} />
            <circle cx={cx - 176 + 22 * on} cy={GAP_Y} r={10} fill={on > 0.5 ? RIGHT : '#c5cede'} />
            <Label x={cx - 124} y={GAP_Y} anchor="start" size={28} color={colors.MUTED} opacity={1 - on}>
              scheduler: not yet
            </Label>
            <Label x={cx - 124} y={GAP_Y} anchor="start" size={28} color={RIGHT} opacity={on}>
              scheduler: on
            </Label>
          </g>
        );
      })()}

      {/* FreeRTOS */}
      <Label x={60} y={96} anchor="start" size={30} opacity={n(scene.rtos)}>
        FreeRTOS = a small operating system
      </Label>
      <Label x={SLOT[0] - 22} y={POOL_BOTTOM - 70} anchor="end" size={22} color={colors.MUTED} weight={500} opacity={n(scene.prio)}>
        taller = higher priority
      </Label>
      <Label x={SLOT[0] - 22} y={POOL_BOTTOM - 40} anchor="end" size={22} color={colors.MUTED} weight={500} opacity={n(scene.prio)}>
        heights are an example
      </Label>

      {/* ---- Ready pool ---- */}
      {(() => {
        const mainPop = n(scene.mainPop);
        const md = n(scene.mainDrop);
        const ld = n(scene.loopDrop);
        const pool = n(scene.poolIn);
        const td = n(scene.timerDrop);
        const wd = n(scene.wifiDrop);
        const wi = n(scene.wifiIn);
        const items: ReactElement[] = [];
        if (mainPop > 0.001 && md < 1) {
          const p = dropTo(1, H.main, 0, MAIN_LAND, md);
          const sc = Math.min(1, mainPop);
          items.push(
            <g key="main" transform={`translate(${p.x + p.w / 2} ${p.y + p.h}) scale(${sc}) translate(${-(p.x + p.w / 2)} ${-(p.y + p.h)})`}>
              <PoolBlock x={p.x} y={p.y} w={p.w} h={p.h} kind="main" lines={md < 0.3 ? ['main'] : []} opacity={1} />
            </g>,
          );
        }
        if (pool > 0.001 && ld < 1) {
          const p = dropTo(0, H.loop, 1, LOOP_LAND, ld);
          items.push(<PoolBlock key="loop" x={p.x} y={p.y} w={p.w} h={p.h} kind="loop" lines={ld < 0.3 ? ['event', 'loop'] : []} sub={ld < 0.3 ? 'CPU 1' : undefined} sub2={ld < 0.3 ? 'only' : undefined} opacity={Math.min(1, pool)} />);
        }
        if (pool > 0.001 && td < 1) {
          const p = dropTo(2, H.timer, 1, TIMER_LAND, td);
          items.push(<PoolBlock key="timer" x={p.x} y={p.y} w={p.w} h={p.h} kind="timer" lines={td < 0.3 ? ['timer'] : []} opacity={Math.min(1, pool)} />);
        }
        if (wi > 0.001 && wd < 1) {
          const p = dropTo(1, H.wifi, 0, WIFI_LAND, wd);
          items.push(<PoolBlock key="wifi" x={p.x} y={p.y} w={p.w} h={p.h} kind="wifi" lines={[]} opacity={Math.min(1, wi)} />);
          if (wd < 0.2) {
            const rd = n(scene.wifiReady);
            items.push(<Label key="wl" x={SLOT[1] + SLOT_W / 2} y={POOL_BOTTOM - H.wifi - 26} size={26} color={BLUE} opacity={Math.min(1, wi) * (wd > 0.001 ? 0 : 1)}>Wi-Fi work</Label>);
            items.push(<Label key="wr" x={SLOT[1] + SLOT_W / 2 + 76} y={POOL_BOTTOM - H.wifi - 26} anchor="start" size={26} color={RIGHT} opacity={rd * (1 - wd * 5)}>ready</Label>);
          }
        }
        if (wd > 0.001) {
          // the name rides down with the block and waits above the rail until it fits inside
          const k = sweepOf(WIFI_LAND);
          const fitAt = WIFI_LAND + ((textW('Wi-Fi work', 24) * 0.93 + 10) / W) * (SWEEPS[k + 1] - SWEEPS[k]);
          if (t < fitAt) {
            const lx = lerp(SLOT[1] + SLOT_W / 2, xAt(WIFI_LAND) + 70, smooth(Math.min(1, wd)));
            const ly = lerp(POOL_BOTTOM - H.wifi - 26, RAIL[0].y - 26, smooth(Math.min(1, wd)));
            items.push(<Label key="wf" x={lx} y={ly} size={26} color={BLUE}>Wi-Fi work</Label>);
          }
        }
        return items;
      })()}


      {/* selector */}
      {n(scene.sel) > 0.001 && (() => {
        const hop = n(scene.selHop);
        const H0 = H.loop;
        const H1 = H.main;
        const x = lerp(SLOT[0], SLOT[1], hop);
        const h = lerp(H0, H1, hop);
        const ld = n(scene.loopDrop);
        const md = n(scene.mainDrop);
        const follow = hop < 0.5 ? ld : md;
        return (
          <g opacity={n(scene.sel) * clamp(1 - follow * 3)}>
            <rect x={x - 10} y={POOL_BOTTOM - h - 10} width={SLOT_W + 20} height={h + 20} rx={14} fill="none" stroke="#ffffff" strokeWidth={3.5} />
            <path d={`M${x + SLOT_W / 2 - 12} ${POOL_BOTTOM - h - 30} L${x + SLOT_W / 2 + 12} ${POOL_BOTTOM - h - 30} L${x + SLOT_W / 2} ${POOL_BOTTOM - h - 14} Z`} fill="#ffffff" />
          </g>
        );
      })()}

      {/* main: pinned by config */}
      {n(scene.pin) > 0.001 && (
        <g opacity={Math.min(1, n(scene.pin))}>
          <g transform={`translate(${SLOT[1] + SLOT_W / 2} ${POOL_BOTTOM - H.main - 26})`}>
            <circle r={11} fill={colors.TEXT} />
            <line x1={0} y1={10} x2={0} y2={30} stroke={colors.TEXT} strokeWidth={3} />
          </g>
          <Label x={SLOT[1] - 24} y={POOL_BOTTOM - H.main - 26} anchor="end" size={24}>
            pinned to a core by config
          </Label>
          <Label x={SLOT[1] - 24} y={POOL_BOTTOM - 40} anchor="end" size={24} color="#ffc2cf">
            main (a task)
          </Label>
        </g>
      )}

      {/* main, paused by Wi-Fi work */}
      {n(scene.paused) > 0.001 && n(scene.paused) < 2 && (() => {
        const u = n(scene.paused);
        const up = u <= 1 ? u : 2 - u;
        const x = xAt(WIFI_LAND);
        const r = RAIL[0];
        const y = lerp(r.y, 136, up);
        return (
          <g>
            <g opacity={Math.min(1, up * 1.5)}>
              <rect x={x - 130} y={y} width={120} height={56} rx={10} fill="#d93a60" opacity={0.85} />
              <rect x={x - 82} y={y + 15} width={8} height={26} rx={2} fill="#fff" />
              <rect x={x - 66} y={y + 15} width={8} height={26} rx={2} fill="#fff" />
            </g>
            <Label x={x - 150} y={y + 28} anchor="end" size={26} color="#ffc2cf" opacity={clamp(up * 2 - 1)}>
              main: paused, not finished
            </Label>
          </g>
        );
      })()}

      {/* event loop waits for a queue and leaves the rail */}
      {n(scene.hourglass) > 0.001 && (() => {
        const h = n(scene.hourglass);
        const l = n(scene.lift);
        const lu = Math.min(1, l);
        const r = RAIL[1];
        const lx = xAt(T.leaves);
        const hx = lu > 0 ? lx - 70 : xAt(Math.min(t, T.leaves)) - 70;
        const by = lerp(r.y + 5, GAP_Y - 26, lu);
        return (
          <g opacity={Math.min(1, h)}>
            {lu > 0.001 && (
              <g>
                <rect x={lx - 130} y={by} width={120} height={52} rx={10} fill={lu > 0.6 ? '#7c879c' : TASK.loop} />
              </g>
            )}
            <g transform={`translate(${lu > 0 ? lx + 14 : hx + 70} ${lu > 0 ? GAP_Y : r.y - 24})`}>
              <path d="M-10 -14 L10 -14 L0 0 L10 14 L-10 14 L0 0 Z" fill={colors.WARM} stroke="#fff7df" strokeWidth={1.5} />
            </g>
            <Label x={(lu > 0 ? lx : hx + 70) + 36} y={lu > 0 ? GAP_Y : r.y - 24} anchor="start" size={26} color={colors.WARM}>
              waiting for a queue
            </Label>
          </g>
        );
      })()}
      <Label x={X1} y={RAIL[1].y + RAIL[1].h + 30} anchor="end" size={26} color={RIGHT} opacity={n(scene.takes)}>
        next ready task takes over
      </Label>

      {/* app_main = your code */}
      <Label x={xAt(APP_MAIN_AT) + 10} y={RAIL[0].y - 50} anchor="start" size={28} color="#ffc2cf" opacity={n(scene.yours)}>
        app_main() = your code
      </Label>

      {/* a ghost of main: what would happen if app_main returned */}
      {n(scene.ghost) > 0.001 && (() => {
        const gx = 850;
        const gy = 118;
        const gw = 240;
        const gh = 64;
        const ret = n(scene.ghostRet);
        const cr = n(scene.crumple);
        if (cr >= 1) return null;
        const pieces6 = Array.from({ length: 8 }, (_, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const pw = gw / 4;
          const ph = gh / 2;
          const px = gx + col * pw;
          const py = gy + row * ph;
          const dx = (col - 1.5) * 40 * cr;
          const dy = cr * cr * (50 + row * 50 + col * 12);
          const rot = (i % 2 ? 1 : -1) * (30 + col * 10) * cr;
          return (
            <rect key={i} x={px} y={py} width={pw} height={ph} fill="#d93a60" opacity={0.6}
              transform={`translate(${dx} ${dy}) rotate(${rot} ${px + pw / 2} ${py + ph / 2})`} />
          );
        });
        return (
          <g opacity={n(scene.ghost) * (1 - cr)}>
            <Label x={gx + gw / 2} y={gy - 32} size={26}>
              if it returns, main deletes itself
            </Label>
            {cr > 0 ? pieces6 : (
              <g>
                <rect x={gx} y={gy} width={gw} height={gh} rx={10} fill="#d93a60" opacity={0.6} stroke="#ffc2cf" strokeDasharray="6 6" strokeWidth={2} />
                <text x={gx + 44} y={gy + gh / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={22} fill="#fff">main</text>
                <rect x={gx + 160 - lerp(70, 5, ret)} y={gy + gh / 2 - lerp(20, 5, ret)} width={lerp(140, 10, ret)} height={lerp(40, 10, ret)} rx={lerp(6, 5, ret)} fill="#8f1534" stroke="#ffc2cf" strokeWidth={2} />
                {ret < 0.3 && (
                  <text x={gx + 160} y={gy + gh / 2 + 1} textAnchor="middle" dominantBaseline="central" fontFamily={F.mono} fontSize={20} fontWeight={700} fill="#fff" opacity={1 - ret / 0.3}>
                    app_main()
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })()}

      <Label x={640} y={110} size={38} weight={700} opacity={n(scene.finale)}>
        Your code shares the cores
      </Label>
    </Camera>
  );
}
export const vizScene = () => scene;
