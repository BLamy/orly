// Tuning at Home, chapter 4: one ring with four stations (data, training rig, adapter, chat). A dot runs round it; the
// ring steps aside while each station and its measured numbers are shown, then the loop turns again and closes.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  ADAPTER_LIT,
  BGHEX,
  CARD,
  CARD_LIT,
  CPU,
  CPU_LIT,
  Card,
  CastDefs,
  CpuBar,
  EXPERT,
  Glow,
  ICE,
  INK,
  Label,
  Padlock,
  SOFT,
  Sliver,
  StageLight,
  TROUBLE,
  WEIGHT_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-tuning-home-4';
const PI = Math.PI;

interface Ring {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  sc: number;
}
const BIG: Ring = { cx: 640, cy: 300, rx: 300, ry: 200, sc: 1 };
const SMALL: Ring = { cx: 220, cy: 320, rx: 140, ry: 125, sc: 0.62 };
const lerpRing = (a: Ring, b: Ring, t: number): Ring => ({
  cx: lerp(a.cx, b.cx, t),
  cy: lerp(a.cy, b.cy, t),
  rx: lerp(a.rx, b.rx, t),
  ry: lerp(a.ry, b.ry, t),
  sc: lerp(a.sc, b.sc, t),
});
const at = (r: Ring, a: number) => ({ x: r.cx + r.rx * Math.cos(a), y: r.cy + r.ry * Math.sin(a) });
// stations: data top, rig right, adapter bottom, chat left
const ANG = [-PI / 2, 0, PI / 2, PI];
const NAMES = ['data', 'training rig', 'adapter', 'chat'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, at0: number, dur: number, e = ease.enter, to = 1) => {
    const c = tl.channel(name, 0);
    tl.tween(c, to, { at: at0, dur, ease: e });
    return c;
  };
  const ring = tl.channel<Ring>('ring', BIG);
  const dot = tl.channel('dot', -PI / 2);
  const go = (to: number, t0: number, t1: number) => tl.tween(dot, to, { at: t0, dur: Math.max(0.2, t1 - t0), ease: ease.move });

  // L0: the circle and one lap
  const draw = ch('draw', 0.1, voice.after(0, 'circle') - 0.1, ease.draw);
  const st = [
    ch('st0', voice.on(0, 'data') - 0.15, 0.5, ease.pop),
    ch('st1', voice.on(0, 'goes') + 0.2, 0.5, ease.pop),
    ch('st2', voice.on(0, 'adapter') - 0.15, 0.5, ease.pop),
    ch('st3', voice.on(0, 'answers') - 0.15, 0.5, ease.pop),
  ];
  const dotIn = ch('dotIn', voice.on(0, 'data') - 0.1, 0.4);
  go(0, voice.on(0, 'goes'), voice.on(0, 'adapter') - 0.2);
  go(PI / 2, voice.on(0, 'adapter') - 0.2, voice.on(0, 'comes'));
  go(PI, voice.on(0, 'answers') - 0.4, voice.on(0, 'questions'));
  go((3 * PI) / 2, voice.on(0, 'produce'), voice.after(0, 'better data'));
  const better = ch('better', voice.on(0, 'better') - 0.1, 0.8, ease.linear);

  // L1: station one, the rig
  tl.tween(ring, SMALL, { at: voice.at(1), dur: 1.2, ease: ease.move });
  go(2 * PI, voice.at(1), voice.at(1) + 0.9);
  const rig = ch('rig', voice.on(1, 'Station one') + 0.2, 0.9, ease.move);
  const cmd = ch('cmd', voice.on(1, 'launch command') - 0.1, 1.0, ease.linear);
  const grind = ch('grind', voice.on(1, 'grinds') - 0.1, voice.after(1, 'rig') - voice.on(1, 'grinds') + 0.3, ease.linear);
  const dial = ch('dial', voice.on(1, 'full six') - 0.1, 0.6, ease.move);
  const sweep = ch('sweep', voice.on(1, 'two hundred') - 0.1, 1.2, ease.move);

  // L2: the adapter falls out
  const out1 = ch('out1', voice.at(2), 0.5);
  go(2 * PI + PI / 2, voice.at(2), voice.at(2) + 0.9);
  const giant = ch('giant', voice.on(2, 'small') - 0.1, 0.8, ease.move);
  const note = ch('note', voice.on(2, 'portable') - 0.1, 0.6);
  const file = ch('file', voice.on(2, 'safetensors') - 0.3, 1.1, ease.move);
  const saves = ch('saves', voice.on(2, 'saves') - 0.1, 0.5);
  const sliverP = ch('sliverP', voice.on(2, 'sliver') - 0.1, 1.0, ease.linear);
  const frozen = ch('frozen', voice.on(2, 'frozen giant') - 0.1, 0.5);

  // L3: chat, base plus adapter, the API door
  const out2 = ch('out2', voice.at(3), 0.6);
  go(3 * PI, voice.at(3), voice.at(3) + 0.9);
  const snap = ch('snap', voice.on(3, 'base plus') - 0.2, 0.8, ease.move);
  const backend = ch('backend', voice.on(3, 'same backend') - 0.1, 0.5);
  const chat = ch('chat', voice.on(3, 'chat command') - 0.1, 0.6, ease.pop);
  const api = ch('api', voice.on(3, 'interface') - 0.1, 0.7, ease.move);
  const anyc = ch('anyc', voice.on(3, 'any client') - 0.1, 0.5);

  // L4: three bars, tokens per second
  const out3 = ch('out3', voice.at(4), 0.6);
  const head4 = ch('head4', voice.on(4, 'Deepseek') - 0.1, 0.5);
  const kt = ch('kt', voice.on(4, 'fine tunes') - 0.1, voice.after(4, 'thirty') - voice.on(4, 'fine tunes'), ease.move);
  const ktVal = ch('ktVal', voice.on(4, 'five hundred') - 0.1, 0.4);
  const v2p = ch('v2p', voice.on(4, 'sixteen') - 0.1, 0.5);
  const hUp = ch('hUp', voice.on(4, 'fine tunes') - 0.3, 0.9, ease.move);
  const tps = ch('tps', voice.on(4, 'five hundred') - 0.1, 0.5);
  const stock = ch('stock', voice.on(4, 'three hundred') - 0.1, 1.1, ease.move);
  const uns = ch('uns', voice.on(4, 'stock') - 0.1, 1.0, ease.move);

  // L5: the medical benchmark
  const drop4 = ch('drop4', voice.on(5, 'medical') - 0.2, 0.7, ease.move);
  const head5 = ch('head5', voice.on(5, 'medical') - 0.1, 0.6);
  const baseB = ch('baseB', voice.on(5, 'six hundred') - 0.1, voice.after(5, 'percent') - voice.on(5, 'six hundred'), ease.move);
  const tuneB = ch('tuneB', voice.on(5, 'after') - 0.1, voice.after(5, 'seventy nine') - voice.on(5, 'after') + 0.1, ease.move);

  // L6: the wheel turns again
  const out5 = ch('out5', voice.at(6), 0.6);
  tl.tween(ring, BIG, { at: voice.at(6), dur: 1.3, ease: ease.move });
  const stumble = ch('stumble', voice.on(6, 'collect') - 0.1, voice.after(6, 'stumbles') - voice.on(6, 'collect') + 0.4, ease.linear);
  const fold = ch('fold', voice.on(6, 'fold') - 0.1, voice.after(6, 'dataset') - voice.on(6, 'fold') + 0.2, ease.move);
  go(3 * PI, voice.at(6), voice.on(6, 'chat'));
  go(3.5 * PI, voice.on(6, 'fold') - 0.1, voice.after(6, 'dataset') + 0.1);
  const again = ch('again', voice.on(6, 'train again') - 0.1, 2.6, ease.linear);
  go(5.5 * PI, voice.on(6, 'train again') - 0.1, voice.on(6, 'train again') + 2.5);
  const funds = ch('funds', voice.on(6, 'Local') - 0.1, 1.6, ease.linear);

  // L7: the whole series around the ring
  go(6.5 * PI, voice.at(7), voice.end(7) - 0.4);
  const t1 = ch('t1', voice.on(7, 'two memories') - 0.1, 0.5, ease.pop);
  const t2 = ch('t2', voice.on(7, 'experts') - 0.1, 0.5, ease.pop);
  const t3 = ch('t3', voice.on(7, 'precision') - 0.1, 0.5, ease.pop);
  const loop = ch('loop', voice.on(7, 'fine tuning loop') - 0.1, 1.0, ease.move);
  const tagsOut = ch('tagsOut', voice.after(7, 'live') - 0.1, 0.8);

  return {
    tl, ktVal, v2p, hUp, tps, life, ring, dot, draw, st, dotIn, better, rig, cmd, grind, dial, sweep, out1, giant, note, file, saves, sliverP, frozen,
    out2, snap, backend, chat, api, anyc, out3, head4, kt, stock, uns, drop4, head5, baseB, tuneB, out5, stumble, fold, again,
    funds, t1, t2, t3, loop, tagsOut,
  };
}
const scene = buildScene();

function DataIcon({ x, y, s, glow = 0, grow = 0 }: { x: number; y: number; s: number; glow?: number; grow?: number }) {
  const k = s * (1 + 0.15 * grow);
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      {[2, 1, 0].map((i) => (
        <g key={i} transform={`translate(${i * 8 - 8}, ${-i * 8 + 8})`}>
          <rect x={-30} y={-38} width={60} height={76} rx={6} fill={mix('#1a2638', '#2b3f5c', glow)} stroke={mix('#9fb6d6', '#ffffff', glow)} strokeWidth={2.5} />
          {i === 0 && [0, 1, 2, 3].map((l) => <rect key={l} x={-20} y={-24 + l * 14} width={l % 2 ? 26 : 40} height={5} rx={2.5} fill={WEIGHT_LIT} opacity={0.8} />)}
        </g>
      ))}
    </g>
  );
}
function RigIcon({ uid, x, y, s, glow = 0, spin = 0 }: { uid: string; x: number; y: number; s: number; glow?: number; spin?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <Card uid={uid} x={-46} y={-44} w={92} h={50} name="" glow={glow} spin={spin} />
      <CpuBar uid={uid} x={-56} y={14} w={112} h={28} glow={glow} />
    </g>
  );
}
function ChatIcon({ x, y, s, glow = 0, typing = 0 }: { x: number; y: number; s: number; glow?: number; typing?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-44,-30 h88 a10,10 0 0 1 10,10 v40 a10,10 0 0 1 -10,10 h-56 l-20,18 v-18 h-12 a10,10 0 0 1 -10,-10 v-40 a10,10 0 0 1 10,-10 Z" fill={mix('#1a2638', '#2b3f5c', glow)} stroke={mix('#e6edf6', '#ffffff', glow)} strokeWidth={3} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={-20 + i * 20} cy={0} r={6} fill="#e6edf6" opacity={0.4 + 0.6 * bump(clamp01(typing * 3 - i * 0.5) % 1)} />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const ring = s.get(scene.ring);
  const dotA = v(scene.dot);
  const drawP = v(scene.draw);
  const st = scene.st.map((c) => v(c));
  const dotIn = v(scene.dotIn);
  const better = v(scene.better);
  const rig = v(scene.rig);
  const cmd = v(scene.cmd);
  const grind = v(scene.grind);
  const dial = v(scene.dial);
  const sweep = v(scene.sweep);
  const out1 = v(scene.out1);
  const giant = v(scene.giant);
  const note = v(scene.note);
  const file = v(scene.file);
  const saves = v(scene.saves);
  const sliverP = v(scene.sliverP);
  const frozen = v(scene.frozen);
  const out2 = v(scene.out2);
  const snap = v(scene.snap);
  const backend = v(scene.backend);
  const chat = v(scene.chat);
  const api = v(scene.api);
  const anyc = v(scene.anyc);
  const out3 = v(scene.out3);
  const head4 = v(scene.head4);
  const kt = v(scene.kt);
  const stock = v(scene.stock);
  const uns = v(scene.uns);
  const drop4 = v(scene.drop4);
  const head5 = v(scene.head5);
  const baseB = v(scene.baseB);
  const tuneB = v(scene.tuneB);
  const out5 = v(scene.out5);
  const stumble = v(scene.stumble);
  const fold = v(scene.fold);
  const again = v(scene.again);
  const funds = v(scene.funds);
  const tt = [v(scene.t1), v(scene.t2), v(scene.t3)];
  const loop = v(scene.loop);
  const tagsOut = v(scene.tagsOut);

  const els: ReactNode[] = [];
  const hud: ReactNode[] = [];
  const spin = life * 0.3;
  const small = clamp01((BIG.rx - ring.rx) / (BIG.rx - SMALL.rx));

  // which station is in focus
  const norm = (a: number) => ((a % (2 * PI)) + 2 * PI) % (2 * PI);
  const dn = norm(dotA + PI / 2); // 0 at data
  const near = (i: number) => {
    const d = Math.abs(((dn - i * (PI / 2) + 3 * PI) % (2 * PI)) - PI);
    return 1 - smooth(d, 0.05, 0.6);
  };

  // ── the ring ──
  const N = 120;
  const pts: string[] = [];
  for (let i = 0; i <= N; i++) {
    const a = -PI / 2 + (i / N) * 2 * PI;
    const p = at(ring, a);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  const len = Math.PI * (3 * (ring.rx + ring.ry) - Math.sqrt((3 * ring.rx + ring.ry) * (ring.rx + 3 * ring.ry)));
  const lit = 0.25 + 0.75 * Math.max(loop, bump(funds) * 0.8);
  const width = 10 * (0.6 + 0.4 * ring.sc);
  els.push(
    <g key="ring">
      <polyline points={pts.join(' ')} fill="none" stroke={mix('#2a3a55', ADAPTER_LIT, 0.35 * lit)} strokeWidth={width + 10} opacity={0.35} strokeDasharray={len} strokeDashoffset={len * (1 - smooth(drawP))} />
      <polyline points={pts.join(' ')} fill="none" stroke={mix('#4a6286', ADAPTER_LIT, lit * 0.8)} strokeWidth={width} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - smooth(drawP))} />
    </g>,
  );
  // flowing marks along the ring: always moving, clockwise
  if (drawP > 0.6) {
    const marks: ReactNode[] = [];
    for (let i = 0; i < 24; i++) {
      const a = -PI / 2 + ((i / 24 + life * 0.025) % 1) * 2 * PI;
      const p = at(ring, a);
      marks.push(<circle key={i} cx={p.x} cy={p.y} r={2.4 * (0.6 + 0.4 * ring.sc)} fill="#dbe7f6" opacity={0.55 * smooth(drawP, 0.6, 1)} />);
    }
    els.push(<g key="marks">{marks}</g>);
    // direction chevrons between stations
    [-PI / 4, PI / 4, (3 * PI) / 4, (5 * PI) / 4].forEach((a, i) => {
      const p = at(ring, a);
      const tx = -ring.rx * Math.sin(a);
      const ty = ring.ry * Math.cos(a);
      const ang = (Math.atan2(ty, tx) * 180) / PI;
      const c = 9 * (0.6 + 0.4 * ring.sc);
      els.push(<path key={`chev${i}`} d={`M${-c},${-c} L${c * 0.6},0 L${-c},${c}`} transform={`translate(${p.x},${p.y}) rotate(${ang})`} fill="none" stroke="#dbe7f6" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.8 * smooth(drawP, 0.8, 1)} />);
    });
  }
  // lit trail for the second lap
  if (again > 0 && again < 1) {
    const a0 = 3.5 * PI;
    const a1 = dotA;
    const tp: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = lerp(Math.max(a0, a1 - 2 * PI), a1, i / 60);
      const p = at(ring, a);
      tp.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    els.push(<polyline key="trail" points={tp.join(' ')} fill="none" stroke={ADAPTER_LIT} strokeWidth={width} strokeLinecap="round" opacity={0.9 * (1 - smooth(again, 0.85, 1))} />);
  }

  // ── stations ──
  const growData = smooth(fold, 0.7, 1);
  ANG.forEach((a, i) => {
    const p = at(ring, a);
    const sp = smooth(st[i]);
    if (sp < 0.01) return;
    const focus = near(i) * (dotIn > 0.5 ? 1 : 0);
    const s0 = ring.sc * (0.4 + 0.6 * sp);
    els.push(<Glow key={`sg${i}`} uid={UID} kind={i === 2 ? 'glowLime' : i === 1 ? 'glowGreen' : 'glowWhite'} x={p.x} y={p.y} r={80 * ring.sc} opacity={0.15 + 0.5 * focus} />);
    els.push(<circle key={`sb${i}`} cx={p.x} cy={p.y} r={58 * ring.sc} fill={BGHEX} stroke={mix('#4a6286', '#ffffff', focus)} strokeWidth={2.5} opacity={sp} />);
    if (i === 0) els.push(<DataIcon key="i0" x={p.x} y={p.y} s={s0 * 0.75} glow={focus} grow={growData} />);
    if (i === 1) els.push(<RigIcon key="i1" uid={UID} x={p.x} y={p.y} s={s0 * 0.78} glow={focus} spin={spin} />);
    if (i === 2) els.push(<Sliver key="i2" uid={UID} x={p.x - 5 * s0} y={p.y - 34 * s0} w={10 * s0} h={68 * s0} glow={0.4 + 0.6 * focus} />);
    if (i === 3) els.push(<ChatIcon key="i3" x={p.x} y={p.y - 4 * s0} s={s0 * 0.75} glow={focus} typing={life * 0.8} />);
    // names
    const lr = ring.sc;
    const nameSize = lerp(30, 22, small);
    let lx = p.x;
    let ly = p.y;
    let anchor: 'start' | 'middle' | 'end' = 'middle';
    if (i === 0) {
      lx = p.x + 72 * lr;
      ly = p.y + 10;
      anchor = 'start';
    } else if (i === 1) {
      lx = p.x + 70 * lr;
      ly = p.y + 10;
      anchor = 'start';
    } else if (i === 2) {
      lx = p.x + 72 * lr;
      ly = p.y + 10;
      anchor = 'start';
    } else {
      lx = lerp(p.x - 72, p.x, small);
      ly = lerp(p.y + 10, p.y + 72, small);
      anchor = small > 0.5 ? 'middle' : 'end';
    }
    const name = small > 0.5 && i === 1 ? 'rig' : NAMES[i];
    hud.push(<Label key={`sn${i}`} x={lx} y={ly} text={name} size={nameSize} color={i === 2 ? ADAPTER_LIT : i === 1 ? CARD_LIT : INK} anchor={anchor} weight={700} opacity={sp * (0.75 + 0.25 * focus)} />);
  });

  // the dot
  if (dotIn > 0.01) {
    const p = at(ring, dotA);
    els.push(
      <g key="dot" opacity={dotIn}>
        <Glow uid={UID} kind="glowWhite" x={p.x} y={p.y} r={36 * ring.sc + 8} />
        <circle cx={p.x} cy={p.y} r={10 * ring.sc + 3} fill="#ffffff" />
      </g>,
    );
  }
  if (better > 0.01 && better < 1) {
    hud.push(<Label key="better" x={BIG.cx - 230} y={BIG.cy - 150} text="better data" size={28} color={ADAPTER_LIT} weight={700} opacity={bump(better) * (1 - small)} />);
  }

  // ── L1: the rig up close ──
  const o1 = 1 - out1;
  if (rig > 0.01 && o1 > 0.01) {
    const rp = smooth(rig);
    const typed = 'accelerate launch …';
    const c = typed.slice(0, Math.round(typed.length * cmd));
    hud.push(
      <g key="rig" opacity={rp * o1} transform={`translate(${(1 - rp) * 40}, 0)`}>
        <rect x={500} y={90} width={430} height={54} rx={10} fill="#0b111d" stroke="#3d4d66" strokeWidth={2} opacity={smooth(cmd, 0, 0.1)} />
        {cmd > 0.01 && <Label x={520} y={126} text={`$ ${c}`} size={24} color={INK} anchor="start" family={mono} weight={700} halo={false} />}
        <Card uid={UID} x={530} y={200} w={140} h={84} name="" spin={spin} glow={0.3 + 0.4 * bump(grind)} />
        <Card uid={UID} x={690} y={200} w={140} h={84} name="" spin={spin} glow={0.3 + 0.4 * bump(grind)} />
        <CpuBar uid={UID} x={520} y={312} w={320} h={70} glow={0.3 + 0.4 * bump(grind)} />
        <Label x={680} y={420} text="split rig" size={26} color={SOFT} />
      </g>,
    );
    // the dataset flows in
    if (grind > 0 && grind < 1) {
      for (let i = 0; i < 6; i++) {
        const t = (grind * 3 - i * 0.35) % 1;
        if (t <= 0 || grind * 3 - i * 0.35 < 0) continue;
        const from = at(ring, -PI / 2);
        const x = lerp(from.x + 40, 680, t);
        const y = lerp(from.y, 300, t) - Math.sin(PI * t) * 90;
        hud.push(<rect key={`sheet${i}`} x={x - 10} y={y - 13} width={20} height={26} rx={3} fill="#dbe7f6" opacity={o1 * bump(t)} />);
      }
    }
    // step clocks, both to one scale: a full turn is 240 s
    if (dial > 0.01) {
      const dp = smooth(dial);
      const big = { x: 1010, y: 290, r: 128 };
      const sm = { x: 1172, y: 452, r: 40 };
      const arc = (cx: number, cy: number, r: number, f: number) => {
        const a1 = -PI / 2 + 2 * PI * Math.min(f, 0.9999);
        const large = f > 0.5 ? 1 : 0;
        return `M${cx},${cy - r} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}`;
      };
      const sv = smooth(sweep);
      const ticks: ReactNode[] = [];
      for (let i = 0; i < 8; i++) {
        const a = -PI / 2 + (i / 8) * 2 * PI;
        ticks.push(<line key={i} x1={big.x + (big.r - 10) * Math.cos(a)} y1={big.y + (big.r - 10) * Math.sin(a)} x2={big.x + (big.r + 4) * Math.cos(a)} y2={big.y + (big.r + 4) * Math.sin(a)} stroke={SOFT} strokeWidth={2} opacity={0.6} />);
      }
      const hand = -PI / 2 + 2 * PI * (203 / 240) * sv;
      hud.push(
        <g key="dial" opacity={dp * o1}>
          <circle cx={big.x} cy={big.y} r={big.r} fill="#0d1422" stroke="#33445f" strokeWidth={14} />
          {sv > 0.001 && <path d={arc(big.x, big.y, big.r, (203 / 240) * sv)} fill="none" stroke={EXPERT} strokeWidth={14} strokeLinecap="round" />}
          {ticks}
          <line x1={big.x} y1={big.y} x2={big.x + (big.r - 26) * Math.cos(hand)} y2={big.y + (big.r - 26) * Math.sin(hand)} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
          <Label x={big.x} y={big.y + 22} text={`${Math.round(203 * sv)} s`} size={64} color={INK} weight={800} opacity={smooth(sweep, 0, 0.2)} />
          <Label x={big.x} y={big.y + big.r + 44} text="one step, 671B" size={26} color={SOFT} />
          <circle cx={sm.x} cy={sm.y} r={sm.r} fill="#0d1422" stroke="#33445f" strokeWidth={8} opacity={smooth(sweep, 0.5, 1)} />
          {sv > 0.5 && <path d={arc(sm.x, sm.y, sm.r, (36 / 240) * smooth(sweep, 0.5, 1))} fill="none" stroke={CARD_LIT} strokeWidth={8} strokeLinecap="round" />}
          <Label x={sm.x} y={sm.y + sm.r + 32} text="V2-Lite: 36 s" size={22} color={CARD_LIT} opacity={smooth(sweep, 0.6, 1)} />
        </g>,
      );
    }
  }
  // the 203 s rides along with the rig station until line 2 is over
  if (sweep > 0.5 && out2 < 1) {
    const p = at(ring, 0);
    hud.push(<Label key="203tag" x={p.x + 18} y={p.y + 46} text="203 s a step" size={22} color={EXPERT} anchor="start" weight={700} opacity={smooth(out1, 0.75, 1) * (1 - out2)} />);
  }

  // ── L2–L3: the adapter and the frozen giant ──
  const o3 = 1 - out3;
  const gp = smooth(giant);
  const snapP = smooth(snap);
  const G0 = { x: 830, y: 160, w: 330, h: 320 };
  const G1 = { x: 540, y: 190, w: 230, h: 224 };
  const G = { x: lerp(G0.x, G1.x, snapP), y: lerp(G0.y, G1.y, snapP), w: lerp(G0.w, G1.w, snapP), h: lerp(G0.h, G1.h, snapP) };
  if (gp > 0.01 && o3 > 0.01) {
    hud.push(
      <g key="giant" opacity={gp * o3} transform={`translate(${(1 - gp) * 50}, 0)`}>
        <Glow uid={UID} kind="glowBlue" x={G.x + G.w / 2} y={G.y + G.h / 2} r={G.w * 0.8} opacity={0.35} />
        <path d={`M${G.x + G.w},${G.y} l26,-14 v${G.h} l-26,14 Z`} fill={mix(ICE, '#000000', 0.45)} />
        <path d={`M${G.x},${G.y} l26,-14 h${G.w} l-26,14 Z`} fill={mix(ICE, '#ffffff', 0.3)} />
        <rect x={G.x} y={G.y} width={G.w} height={G.h} fill={mix('#1f6fb2', ICE, 0.62)} />
        <rect x={G.x} y={G.y} width={G.w} height={G.h} fill={`url(#${UID}-shadeX)`} />
        <Padlock x={G.x + G.w / 2} y={G.y + G.h / 2 - 20} s={1.1} color="#0c2338" />
        <Label x={G.x + G.w / 2} y={G.y + G.h / 2 + 46} text="frozen giant" size={30} color="#0c2338" weight={800} opacity={frozen * (1 - snapP)} halo={false} />
      </g>,
    );
  }
  if (note > 0.01 && out3 < 1) {
    hud.push(
      <g key="note" opacity={smooth(note) * (1 - out3)}>
        <Label x={1200} y={84} text="350 GB → 35 MB" size={36} color={INK} anchor="end" weight={800} />
        <Label x={1200} y={114} text="GPT-3, LoRA paper" size={22} color={SOFT} anchor="end" />
      </g>,
    );
  }
  // the folder
  const fo = smooth(file, 0, 0.4) * (1 - smooth(out2));
  if (fo > 0.01) {
    const fx = 520;
    const fy = 300;
    hud.push(
      <g key="folder" opacity={fo}>
        <path d={`M${fx},${fy} h80 l16,18 h124 v140 h-220 Z`} fill="#2b3a52" stroke="#7d93b6" strokeWidth={2.5} />
        <rect x={fx} y={fy + 28} width={240} height={130} rx={8} fill="#3a4d6b" stroke="#9fb6d6" strokeWidth={2.5} />
        <Label x={fx + 120} y={fy + 140} text="saves" size={28} color="#ffffff" weight={700} opacity={saves} halo={false} />
      </g>,
    );
  }
  // the adapter file: falls out of the rig station into the folder, then snaps onto the giant
  if (file > 0.01 && o3 > 0.01) {
    const fp = smooth(file);
    const from = at(ring, 0);
    const inFolder = { x: 640, y: 330 };
    let x = lerp(from.x, inFolder.x, fp);
    let y = lerp(from.y, inFolder.y, fp) - Math.sin(PI * fp) * 120;
    let w = 14;
    let h = lerp(40, 96, fp);
    let showFile = 1 - snapP;
    if (snapP > 0) {
      x = lerp(x, G.x + G.w + 34, snapP);
      y = lerp(y, G.y + G.h / 2, snapP);
      h = lerp(h, G.h, snapP);
      w = lerp(w, 16, snapP);
    }
    const pulse = sliverP > 0 && sliverP < 1 ? bump(sliverP) : 0;
    hud.push(<Sliver key="adapter" uid={UID} x={x - w / 2} y={y - h / 2} w={w} h={h} opacity={o3} glow={0.5 + 0.5 * pulse + 0.4 * bump(snap)} />);
    hud.push(<Label key="fileL" x={640} y={262} text="adapter.safetensors" size={24} color={ADAPTER_LIT} family={mono} weight={700} opacity={smooth(file, 0.6, 1) * showFile * (1 - out2)} />);
  }
  // L3: chat, backend, API
  if (snap > 0.01 && o3 > 0.01) {
    hud.push(<Label key="bpa" x={G1.x + G1.w / 2 + 14} y={G1.y + G1.h + 50} text="base + adapter" size={30} color={INK} weight={700} opacity={smooth(snap, 0.5, 1) * o3} />);
    hud.push(<Label key="ib" x={G1.x + G1.w / 2 + 14} y={G1.y - 40} text="infer_backend: ktransformers" size={22} color={CARD_LIT} family={mono} weight={700} opacity={backend * o3} />);
  }
  if (chat > 0.01 && o3 > 0.01) {
    const cp = clamp01(chat);
    hud.push(
      <g key="bubble" opacity={cp * o3}>
        <ChatIcon x={1040} y={220} s={1.6} glow={0.3} typing={life * 0.9} />
      </g>,
    );
  }
  if (api > 0.01 && o3 > 0.01) {
    const ap = smooth(api);
    const ax = 900;
    const ay = 330;
    hud.push(
      <g key="api" opacity={ap * o3}>
        <rect x={ax} y={ay} width={280} height={110} rx={16} fill="#121a2a" stroke={CPU_LIT} strokeWidth={3} />
        <rect x={ax + 26} y={ay + 30} width={50} height={50} rx={8} fill={mix(CPU, '#0b0618', 0.4)} stroke={CPU_LIT} strokeWidth={2.5} />
        <rect x={ax + 38} y={ay + 18} width={8} height={14} fill={CPU_LIT} />
        <rect x={ax + 56} y={ay + 18} width={8} height={14} fill={CPU_LIT} />
        <line x1={ax + 51} y1={ay + 80} x2={ax + 51} y2={ay + 96} stroke={CPU_LIT} strokeWidth={4} />
        <Label x={ax + 170} y={ay + 68} text="API" size={40} color="#ffffff" weight={800} halo={false} />
        <Label x={ax + 140} y={ay + 146} text="any client" size={26} color={SOFT} opacity={anyc} />
      </g>,
    );
  }

  // ── L4: tokens per second ──
  const o5 = 1 - out5;
  const base4 = 500;
  if (head4 > 0.01 && o5 > 0.01) {
    const show4 = 1 - smooth(drop4);
    const hu = smooth(v(scene.hUp));
    hud.push(<Label key="h4" x={860} y={lerp(270, 92, hu)} text="DeepSeek-V2-Lite" size={lerp(48, 32, hu)} color={INK} weight={800} opacity={head4 * show4} />);
    hud.push(<Label key="h4p" x={860} y={lerp(318, 126, hu)} text={hu > 0.5 ? '15.7B · tokens per second' : '15.7B parameters'} size={lerp(30, 24, hu)} color={SOFT} opacity={v(scene.v2p) * show4 * (hu > 0.5 ? v(scene.tps) : 1) * (hu > 0.3 && hu < 0.7 ? 0 : 1)} />);
    const px = 300 / 530.38;
    const bars = [
      { x: 560, v: 303.58, p: smooth(stock), name: 'stock', col: '#7d8aa0', vc: INK },
      { x: 780, v: 455.37, p: smooth(uns), name: 'Unsloth', col: '#56657d', vc: SOFT },
      { x: 1000, v: 530.38, p: smooth(kt), name: 'KTransformers', col: CARD, vc: CARD_LIT },
    ];
    bars.forEach((b, i) => {
      if (b.p < 0.01) return;
      const h = b.v * px * b.p * show4;
      hud.push(
        <g key={`b4${i}`} opacity={show4 > 0.02 ? 1 : 0}>
          <rect x={b.x} y={base4 - h} width={140} height={h} fill={b.col} />
          <rect x={b.x} y={base4 - h} width={140} height={h} fill={`url(#${UID}-shadeX)`} />
          <Label x={b.x + 70} y={base4 - h - 14} text={b.v.toFixed(2)} size={i === 2 ? 44 : 36} color={b.vc} weight={800} opacity={(i === 2 ? v(scene.ktVal) : smooth(b.p, 0.6, 1)) * show4} />
          <Label x={b.x + 70} y={base4 + 34} text={b.name} size={24} color={i === 2 ? CARD_LIT : SOFT} opacity={show4} />
        </g>,
      );
    });
    hud.push(<line key="base4" x1={530} y1={base4} x2={1180} y2={base4} stroke={SOFT} strokeWidth={2} opacity={smooth(kt, 0, 0.3) * show4} />);
  }
  // ── L5: the medical benchmark ──
  if (head5 > 0.01 && o5 > 0.01) {
    hud.push(<Label key="h5" x={860} y={92} text="AfriMed-QA, medical" size={32} color={INK} weight={700} opacity={head5 * o5} />);
    hud.push(<Label key="h5b" x={860} y={126} text="multiple choice" size={24} color={SOFT} opacity={head5 * o5} />);
    const px = 360 / 100;
    const bars = [
      { x: 620, v: 58.33, p: smooth(baseB), name: '671B base', col: mix('#1f6fb2', ICE, 0.5), vc: ICE },
      { x: 920, v: 79.3, p: smooth(tuneB), name: 'with adapter', col: ADAPTER_LIT, vc: ADAPTER_LIT },
    ];
    bars.forEach((b, i) => {
      if (b.p < 0.01) return;
      const h = b.v * px * b.p;
      hud.push(
        <g key={`b5${i}`} opacity={o5}>
          <rect x={b.x} y={base4 - h} width={170} height={h} fill={b.col} />
          <rect x={b.x} y={base4 - h} width={170} height={h} fill={`url(#${UID}-shadeX)`} />
          <Label x={b.x + 85} y={base4 - h - 16} text={`${(b.v * b.p).toFixed(2)}%`} size={52} color={b.vc} weight={800} opacity={smooth(b.p, 0.2, 0.5)} />
          <Label x={b.x + 85} y={base4 + 34} text={b.name} size={26} color={b.vc} />
        </g>,
      );
    });
    hud.push(<line key="base5" x1={580} y1={base4} x2={1140} y2={base4} stroke={SOFT} strokeWidth={2} opacity={smooth(baseB, 0, 0.3) * o5} />);
  }

  // ── L6: stumbles fold back into the data ──
  if (stumble > 0.01) {
    const chatP = at(ring, PI);
    const dataP = at(ring, -PI / 2);
    const fp = smooth(fold);
    for (let i = 0; i < 3; i++) {
      const p = smooth(stag(stumble, i, 3, 1));
      if (p < 0.01) continue;
      const home = { x: chatP.x - 120 + i * 10, y: chatP.y + 80 + i * 44 };
      // carried along the arc from chat to data
      const a = lerp(PI, 1.5 * PI, fp);
      const r = at(ring, a);
      const x = lerp(home.x, r.x - 30 + i * 22, smooth(fp, 0, 0.3));
      const y = lerp(home.y, r.y + 20 - i * 6, smooth(fp, 0, 0.3));
      const xx = fp > 0.3 ? r.x - 30 + i * 22 : x;
      const yy = fp > 0.3 ? r.y + 20 - i * 6 : y;
      const op = p * (1 - smooth(fold, 0.85, 1));
      hud.push(
        <g key={`stm${i}`} opacity={op} transform={`translate(${xx}, ${yy}) rotate(${-8 + i * 7})`}>
          <rect x={-40} y={-20} width={80} height={40} rx={6} fill={mix(TROUBLE, '#0a0e1a', 0.75)} stroke={TROUBLE} strokeWidth={2.5} />
          <path d="M-10,-9 L10,9 M10,-9 L-10,9" stroke={TROUBLE} strokeWidth={4} strokeLinecap="round" />
        </g>,
      );
    }
    hud.push(<Label key="stumL" x={chatP.x - 60} y={chatP.y + 230} text="where it still stumbles" size={26} color={TROUBLE} weight={700} opacity={smooth(stumble, 0.2, 0.6) * (1 - smooth(fold, 0, 0.4))} />);
    hud.push(<Label key="backL" x={dataP.x + 90} y={dataP.y - 36} text="back into the dataset" size={26} color={ADAPTER_LIT} anchor="start" weight={700} opacity={smooth(fold, 0.5, 1) * (1 - smooth(again, 0.6, 1))} />);
  }

  // ── L7: three tags and one phrase ──
  const tags = [
    { t: 'split memory', a: -PI / 4, c: CPU_LIT },
    { t: 'experts', a: PI / 4, c: EXPERT },
    { t: 'precision', a: (3 * PI) / 4, c: WEIGHT_LIT },
  ];
  tags.forEach((tg, i) => {
    const p = smooth(tt[i]);
    if (p < 0.01) return;
    const q = at({ ...BIG, rx: BIG.rx * 1.4, ry: BIG.ry * 1.4 }, tg.a);
    const w = tg.t.length * 15 + 40;
    hud.push(
      <g key={`tag${i}`} opacity={p * (1 - tagsOut)} transform={`translate(${q.x}, ${q.y}) scale(${0.8 + 0.2 * p})`}>
        <rect x={-w / 2} y={-24} width={w} height={48} rx={24} fill={mix(tg.c, '#0a0e1a', 0.75)} stroke={tg.c} strokeWidth={2.5} />
        <Label x={0} y={10} text={tg.t} size={28} color="#ffffff" weight={700} halo={false} />
      </g>,
    );
  });
  if (loop > 0.01) {
    hud.push(<Label key="live" x={BIG.cx} y={BIG.cy + 14} text="runs where you live" size={44} color={ADAPTER_LIT} weight={800} opacity={smooth(loop)} />);
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} />
      {els}
      {hud}
    </g>
  );
}
export const vizScene = () => scene;
