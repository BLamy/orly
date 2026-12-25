// Skip the Giant Model, chapter 3: a memory strip, twelve empty action slots that read it all at once, seven bars in each, and the bars woven into one motion ribbon that is run, cut, regrown and measured.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  ACTIONS, AMBER, AMBER_HI, BLUE, BLUE_HI, BenchPhoto, FONT, GREEN, GREEN_HI, Label, PURPLE, RED, RobotArm, SOFT, StateDiamond, clamp, lerp, mix, stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'turbovla-3';

// ── layout ──
const STEP = 70;
const X0 = 152;
const X = (i: number) => X0 + i * STEP;
const SLOT_W = 54;
const MID = 272;
const AMP = 78; // pixels for one normalized unit
const SLOT_TOP = MID - 92;
const SLOT_H = 184;
const MEM_Y = 444;
const N_VIS = 14;
const N_TXT = 8;
const MEM_PITCH = 34;
const MEM_X0 = 150;
const memX = (j: number) => MEM_X0 + j * MEM_PITCH;
const STATE_X = memX(N_VIS + N_TXT) + 14;
// the robot whose state is read: small, at the left, above the strip
const ARM_BASE: [number, number] = [214, 392];
const ARM_K = 0.62;
const armPt = (x: number, y: number): [number, number] => [ARM_BASE[0] + (x - ARM_BASE[0]) * ARM_K, ARM_BASE[1] + (y - ARM_BASE[1]) * ARM_K];
const ARM_SRC = armPt(ARM_BASE[0], ARM_BASE[1] - 46); // the shoulder joint

// a second chunk for the new look (a sketch, like the first)
const ACTIONS2 = ACTIONS.map((a, t) => a.map((v, d) => (d === 6 ? (t < 3 ? 0.9 : -0.9) : clamp(v * 0.8 + 0.25 * Math.sin(t * 0.7 + d), -0.95, 0.95))));

// horizon sweep (Appendix C.1, LIBERO average)
const SWEEP = [
  { h: 8, v: '96.8%' },
  { h: 10, v: '97.3%' },
  { h: 12, v: '97.6%' },
  { h: 15, v: '96.7%' },
];
const NL_Y = 404;

/** a smooth line through points (Catmull-Rom as cubic Béziers) */
function smoothPath(pts: [number, number][]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // the camera starts close on the memory strip and pulls back when the slots arrive
  const cam = tl.channel<CameraState>('cam', { x: 548, y: 410, k: 1.38 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.at(2) - 0.1, dur: 1.5, ease: ease.move });

  // line 0: the memory strip
  const vis = tl.channel('vis', 0);
  const txt = tl.channel('txt', 0);
  const memName = tl.channel('memName', 0);
  const src = tl.channel('src', 0);
  tl.tween(src, 1, { at: 0.05, dur: 0.7, ease: ease.enter });
  const srcT = tl.channel('srcT', 0);
  tl.tween(srcT, 1, { at: voice.on(0, 'and') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(vis, 1, { at: voice.on(0, 'enhanced visual') - 0.05, dur: 1.6, ease: ease.move });
  tl.tween(txt, 1, { at: voice.on(0, 'enhanced instruction') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(memName, 1, { at: voice.on(0, 'shared') - 0.05, dur: 0.5, ease: ease.enter });

  // line 1: two state tokens join, late
  const st = tl.channel('st', 0);
  const stTag = tl.channel('stTag', 0);
  const late = tl.channel('late', 0);
  tl.tween(st, 1, { at: voice.on(1, 'two'), dur: 1.4, ease: ease.move });
  tl.tween(stTag, 1, { at: voice.on(1, 'robot-state'), dur: 0.5, ease: ease.enter });
  tl.tween(late, 1, { at: voice.on(1, 'after fusion') - 0.05, dur: 0.6, ease: ease.enter });
  const armNow = tl.channel('armNow', 0);
  tl.tween(armNow, 1, { at: voice.on(1, 'where the arm') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(armNow, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });
  const toDec = tl.channel('toDec', 0);
  tl.tween(toDec, 1, { at: voice.on(1, 'straight') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(toDec, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });
  const arm = tl.channel('arm', 0);
  tl.tween(arm, 1, { at: voice.on(0, 'instruction tokens') + 0.45, dur: 0.6, ease: ease.enter });
  tl.tween(arm, 0, { at: voice.at(2) - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(stTag, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(late, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });

  // line 2: twelve slots
  const slots = tl.channel('slots', 0);
  const arrow = tl.channel('arrow', 0);
  const qName = tl.channel('qName', 0);
  tl.tween(slots, 1, { at: voice.on(2, 'twelve') - 0.05, dur: voice.after(2, 'queries') - voice.on(2, 'twelve'), ease: ease.linear });
  tl.tween(qName, 1, { at: voice.on(2, 'twelve') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(arrow, 1, { at: voice.on(2, 'one slot') - 0.05, dur: 0.9, ease: ease.draw });

  // line 3: all twelve read at once
  const wave = tl.channel('wave', 0);
  const once = tl.channel('once', 0);
  const chain = tl.channel('chain', 0);
  const cross = tl.channel('cross', 0);
  tl.tween(wave, 1, { at: voice.on(3, 'read') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(once, 1, { at: voice.on(3, 'in parallel') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(chain, 1, { at: voice.on(3, 'instead'), dur: 0.8, ease: ease.linear });
  tl.tween(cross, 1, { at: voice.on(3, 'waiting'), dur: 0.5, ease: ease.draw });
  const l3off = voice.end(3) + 0.2;
  [qName, arrow, once, chain].forEach((c) => tl.tween(c, 0, { at: l3off, dur: 0.5, ease: ease.linear }));

  // line 4: seven numbers per slot, bounded
  const bars = tl.channel('bars', 0);
  const bound = tl.channel('bound', 0);
  const seven = tl.channel('seven', 0);
  const armTag = tl.channel('armTag', 0);
  tl.tween(bars, 1, { at: voice.on(4, 'seven-dimensional') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(seven, 1, { at: voice.on(4, 'seven-dimensional') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(armTag, 1, { at: voice.on(4, 'six') - 0.05, dur: 0.5, ease: ease.enter });
  const gripTag = tl.channel('gripTag', 0);
  const grip = tl.channel('grip', 0);
  tl.tween(gripTag, 1, { at: voice.on(4, 'one gripper') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(grip, 1, { at: voice.on(4, 'effectively') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(gripTag, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(bound, 1, { at: voice.on(4, 'bounded') - 0.05, dur: 1.1, ease: ease.move });
  [seven, armTag].forEach((c) => tl.tween(c, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.linear }));

  // line 5: weave into a ribbon, one pass, denormalize
  const weave = tl.channel('weave', 0);
  const flash = tl.channel('flash', 0);
  const denorm = tl.channel('denorm', 0);
  const mem = tl.channel('mem', 1);
  tl.tween(weave, 1, { at: voice.on(5, 'weave') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(mem, 0, { at: voice.on(5, 'weave'), dur: 0.9, ease: ease.linear });
  tl.tween(flash, 1, { at: voice.on(5, 'single') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(denorm, 1, { at: voice.on(5, 'ready') - 0.05, dur: 1.1, ease: ease.move });
  const passName = tl.channel('passName', 0);
  const denName = tl.channel('denName', 0);
  tl.tween(passName, 1, { at: voice.on(5, 'single') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(denName, 1, { at: voice.on(5, 'ready') - 0.05, dur: 0.4, ease: ease.enter });
  [passName, denName].forEach((c) => tl.tween(c, 0, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.linear }));

  // line 6: run all, slice, look again
  const run = tl.channel('run', 0);
  const cut = tl.channel('cut', 0);
  const look = tl.channel('look', 0);
  const grow2 = tl.channel('grow2', 0);
  const runName = tl.channel('runName', 0);
  tl.tween(runName, 1, { at: voice.on(6, 'execute') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(run, 1, { at: voice.on(6, 'execute'), dur: voice.after(6, 'ribbon') - voice.on(6, 'execute'), ease: ease.linear });
  tl.tween(cut, 1, { at: voice.on(6, 'slice') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(look, 1, { at: voice.on(6, 'ask') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(grow2, 1, { at: voice.on(6, 'another'), dur: voice.after(6, 'observation') - voice.on(6, 'another'), ease: ease.move });
  const l6off = voice.at(7) - 0.05;
  [look, grow2, runName].forEach((c) => tl.tween(c, 0, { at: l6off, dur: 0.4, ease: ease.linear }));

  // line 7: the horizon sweep
  const H = tl.channel('H', 12);
  tl.set(H, 4, l6off + 0.38);
  tl.set(cut, 0, l6off + 0.38);
  tl.tween(run, 0, { at: l6off, dur: 0.3, ease: ease.linear });
  const nl = tl.channel('nl', 0);
  const marks = SWEEP.map((_, i) => tl.channel(`mark${i}`, 0));
  const extra = tl.channel('extra', 0);
  const lookTag = tl.channel('lookTag', 0);
  tl.tween(nl, 1, { at: voice.on(7, 'horizon'), dur: 0.6, ease: ease.enter });
  tl.tween(H, 8, { at: voice.on(7, 'horizon') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(marks[0], 1, { at: voice.on(7, 'horizon') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(H, 10, { at: voice.on(7, 'sweep'), dur: 0.5, ease: ease.move });
  tl.tween(marks[1], 1, { at: voice.on(7, 'sweep') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(H, 12, { at: voice.on(7, 'twelve') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(marks[2], 1, { at: voice.on(7, 'ninety') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(H, 15, { at: voice.on(7, 'fifteen') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(extra, 1, { at: voice.on(7, 'fifteen') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(marks[3], 1, { at: voice.on(7, 'ninety#2') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lookTag, 1, { at: voice.on(7, 'longer') - 0.05, dur: 0.5, ease: ease.enter });

  // line 8: the finished ribbon, alone
  const l7off = voice.end(7) + 0.2;
  [nl, marks[0], marks[1], marks[3], extra, lookTag].forEach((c) => tl.tween(c, 0, { at: l7off, dur: 0.5, ease: ease.linear }));
  tl.tween(H, 12, { at: voice.on(8, 'one') , dur: 0.9, ease: ease.move });
  const hero = tl.channel('hero', 0);
  const endName = tl.channel('endName', 0);
  const endChain = tl.channel('endChain', 0);
  tl.tween(hero, 1, { at: voice.on(8, 'one'), dur: 1.3, ease: ease.move });
  tl.tween(endName, 1, { at: voice.on(8, 'twelve') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(run, 1, { at: voice.on(8, 'control'), dur: voice.after(8, 'moves') - voice.on(8, 'control'), ease: ease.linear });
  tl.tween(endChain, 1, { at: voice.on(8, 'not') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(marks[2], 0, { at: voice.on(8, 'one'), dur: 0.5, ease: ease.linear });

  return { tl, cam, src, srcT, life, vis, txt, memName, st, stTag, late, slots, arrow, qName, wave, once, chain, cross, bars, bound, seven, armTag, weave, flash, denorm, mem, passName, denName, run, cut, look, grow2, runName, H, nl, marks, extra, lookTag, hero, endName, endChain, toDec, arm, gripTag, grip, armNow };
}
const scene = buildScene();

function Chain({ x, y, cross, opacity }: { x: number; y: number; cross: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const items = ['1', '2', '3', '…', '12'];
  return (
    <g opacity={opacity}>
      {items.map((t, i) => (
        <g key={i}>
          <circle cx={x + i * 54} cy={y} r={17} fill="none" stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="4 4" />
          {i < items.length - 1 && <line x1={x + i * 54 + 19} y1={y} x2={x + i * 54 + 35} y2={y} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />}
        </g>
      ))}
      <text y={y + 7} textAnchor="middle" fontSize={20} fontWeight={600} fill={SOFT} fillOpacity={0.85} fontFamily={FONT}>
        {items.map((t, i) => <tspan key={i} x={x + i * 54}>{t}</tspan>)}
      </text>
      {cross > 0 && <line x1={x - 24} y1={y + 18} x2={lerp(x - 24, x + 4 * 54 + 24, cross)} y2={lerp(y + 18, y - 18, cross)} stroke={RED} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: Parameters<typeof s.get>[0]) => s.get(c) as number;
  const life = g(scene.life);
  const src = g(scene.src);
  const srcT = g(scene.srcT);
  const vis = g(scene.vis);
  const txt = g(scene.txt);
  const memName = g(scene.memName);
  const st = g(scene.st);
  const stTag = g(scene.stTag);
  const late = g(scene.late);
  const slots = g(scene.slots);
  const arrow = g(scene.arrow);
  const qName = g(scene.qName);
  const wave = g(scene.wave);
  const once = g(scene.once);
  const chain = g(scene.chain);
  const cross = g(scene.cross);
  const bars = g(scene.bars);
  const bound = g(scene.bound);
  const seven = g(scene.seven);
  const armTag = g(scene.armTag);
  const weave = g(scene.weave);
  const flash = g(scene.flash);
  const denorm = g(scene.denorm);
  const mem = g(scene.mem);
  const passName = g(scene.passName);
  const denName = g(scene.denName);
  const run = g(scene.run);
  const cut = g(scene.cut);
  const look = g(scene.look);
  const grow2 = g(scene.grow2);
  const runName = g(scene.runName);
  const H = g(scene.H);
  const nl = g(scene.nl);
  const marks = scene.marks.map((m) => g(m));
  const extra = g(scene.extra);
  const lookTag = g(scene.lookTag);
  const hero = g(scene.hero);
  const endName = g(scene.endName);
  const endChain = g(scene.endChain);
  const toDec = g(scene.toDec);
  const armNow = g(scene.armNow);
  const armOn = g(scene.arm);
  const gripTag = g(scene.gripTag);
  const grip = g(scene.grip);

  const amp = AMP * (1 + 0.3 * denorm);
  const shimmer = (i: number, d: number) => 0.035 * Math.sin(life * 1.6 + i * 0.9 + d * 1.7) * (1 - bound * 0.6);
  const valAt = (i: number, d: number) => (d === 6 ? lerp(ACTIONS[i][d], Math.sign(ACTIONS[i][d]), grip) : ACTIONS[i][d] + shimmer(i, d));

  // ── the ribbon: seven threads through the twelve (or more) steps ──
  const hEnd = X(0) + (H - 1) * STEP;
  const ribbon = (data: number[][], x0: number, n: number, prog: number, key: string, dx = 0, xa = 0, op = 1, xb = 2000) => {
    const threads: JSX.Element[] = [];
    const last = Math.min(data.length, n);
    const clipX = x0 + (last - 1) * STEP * prog + 26;
    const env: [number, number][] = [];
    const envB: [number, number][] = [];
    for (let i = 0; i < last; i++) {
      const vs = data[i].slice(0, 6);
      env.push([x0 + i * STEP + dx, MID - Math.max(...vs) * amp - 6]);
      envB.push([x0 + i * STEP + dx, MID - Math.min(...vs) * amp + 6]);
    }
    const envD = `${smoothPath(env)} L${envB[envB.length - 1][0]},${envB[envB.length - 1][1]} ${smoothPath([...envB].reverse()).replace(/^M[^C]*/, '')} Z`;
    for (let d = 0; d < 6; d++) {
      const pts: [number, number][] = [];
      for (let i = 0; i < last; i++) pts.push([x0 + i * STEP + dx, MID - data[i][d] * amp]);
      threads.push(
        <path key={d} d={smoothPath(pts)} fill="none" stroke={mix(GREEN_HI, '#13a372', d / 5)} strokeWidth={4.5} strokeLinecap="round" opacity={0.95} />,
      );
    }
    return (
      <g key={key} opacity={op}>
        <defs>
          <clipPath id={`${ID}-${key}`}>
            <rect x={xa} y={0} width={Math.max(0, Math.min(clipX, xb) - xa)} height={720} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${ID}-${key})`}>
          <path d={envD} fill={GREEN} opacity={0.14} />
          {threads}
        </g>
      </g>
    );
  };

  // hero shift for the ending
  const heroC = lerp(640, (X(0) + X(11)) / 2, hero);
  const heroK = 1 + 0.22 * hero;

  // memory strip tokens
  const memTokens: JSX.Element[] = [];
  for (let j = 0; j < N_VIS; j++) {
    const p = stag(vis, j, N_VIS, 4);
    if (src <= 0.001) continue;
    const sx = 196 + (j % 7) * 40;
    const sy = 262 + Math.floor(j / 7) * 40;
    const x = lerp(sx, memX(j), ease.move(p));
    const y = lerp(sy, MEM_Y, ease.move(p)) - Math.sin(p * Math.PI) * 30;
    memTokens.push(<rect key={`v${j}`} x={x - 14} y={y - 14} width={28} height={28} rx={6} fill="#1f4f80" stroke={BLUE_HI} strokeWidth={2} />);
  }
  for (let j = 0; j < N_TXT; j++) {
    const p = stag(txt, j, N_TXT, 4);
    if (src <= 0.001) continue;
    const sx = 620 + j * 42;
    const sy = 282;
    const x = lerp(sx, memX(N_VIS + j), ease.move(p));
    const y = lerp(sy, MEM_Y, ease.move(p)) - Math.sin(p * Math.PI) * 30;
    memTokens.push(<rect key={`t${j}`} x={x - 15} y={y - 11} width={30} height={22} rx={11} fill="#5a3a0c" stroke={AMBER} strokeWidth={2} opacity={srcT} />);
  }
  const glintX = MEM_X0 - 40 + ((life * 90) % (memX(N_VIS + N_TXT) + 120 - MEM_X0));
  const lateGap = 8 * late;
  [0, 1].forEach((i) => {
    const p = clamp(st * 1.25 - i * 0.25);
    if (p <= 0) return;
    const q = ease.move(p);
    const x = lerp(ARM_SRC[0], STATE_X + lateGap + i * 34, q);
    const y = lerp(ARM_SRC[1], MEM_Y, q) - Math.sin(q * Math.PI) * 120;
    memTokens.push(<StateDiamond key={`s${i}`} x={x} y={y} r={13} opacity={clamp(p * 3)} />);
  });

  // slots
  const wavePos = wave; // 0 = at the strip, 1 = at the slots
  const lightAt = clamp((wave - 0.75) * 4) * (1 - clamp((wave - 0.95) * 3)) + (wave >= 1 ? 0 : 0);
  const slotGlow = wave > 0 && wave < 1 ? lightAt : 0;
  const slotEls: JSX.Element[] = [];
  for (let i = 0; i < 12; i++) {
    const p = stag(slots, i, 12, 3);
    if (p <= 0) continue;
    const frameOp = clamp(p * 2) * (1 - weave) * (1 - hero);
    const x = X(i) - SLOT_W / 2;
    const h = SLOT_H * ease.enter(p);
    slotEls.push(
      <g key={i} opacity={frameOp}>
        {slotGlow > 0 && <rect x={x - 8} y={SLOT_TOP - 8} width={SLOT_W + 16} height={SLOT_H + 16} rx={14} fill={GREEN} opacity={0.3 * slotGlow} />}
        <rect x={x} y={SLOT_TOP + (SLOT_H - h)} width={SLOT_W} height={h} rx={10} fill={mix('#0c2a20', '#14513b', 0.5 + 0.5 * Math.sin(life * 1.4 - i * 0.5))} stroke={GREEN} strokeWidth={2.2} />
      </g>,
    );
  }

  const numOp = clamp(slots * 3) * (1 - weave) * (1 - hero);
  // bars inside the slots (seven per step)
  const barEls: JSX.Element[] = [];
  const barOp = bars * (1 - weave * 0.7);
  if (bars > 0.001) {
    const bw = (SLOT_W - 8) / 7;
    const nShow = Math.min(15, Math.ceil(H));
    for (let i = 0; i < nShow; i++) {
      const vis_ = i < 12 ? 1 : clamp(H - i);
      if (vis_ <= 0) continue;
      const tail = i >= 4 ? 1 - cut : 1;
      for (let d = 0; d < 7; d++) {
        const v = (i < 12 ? valAt(i, d) : ACTIONS[i][d]) * bars;
        const inside = clamp(v, -1, 1);
        const x = X(i) - SLOT_W / 2 + 4 + d * bw + bw * 0.12;
        const col = d === 6 ? mix(GREEN_HI, '#ffffff', grip * gripTag) : i >= 12 ? AMBER : GREEN;
        const y1 = MID - Math.max(inside, 0) * amp;
        barEls.push(
          <rect key={`${i}-${d}`} x={x} y={y1} width={bw * 0.76} height={Math.max(1, Math.abs(inside) * amp)} fill={col} opacity={barOp * vis_ * tail * (i >= 12 ? extra * 0.8 + 0.2 : 1)} />,
        );
      }
    }
  }

  // ribbon progress: woven, limited to H steps; the tail beyond the cut fades
  const n = Math.ceil(H);
  const ribbonOp = weave;

  // moving dot along the ribbon
  const dotI = run * 11;
  const di = Math.min(10, Math.floor(dotI));
  const df = dotI - di;
  const dotY = MID - lerp(ACTIONS[di][0], ACTIONS[di + 1][0], df) * amp;
  const cutX = X(3) + STEP / 2;

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-wave`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={BLUE_HI} stopOpacity={0} />
          <stop offset="0.85" stopColor={GREEN_HI} stopOpacity={0.35} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.7} />
        </linearGradient>
      </defs>

      {/* ±1 guide lines */}
      {bound > 0.001 && (
        <g opacity={bound * (1 - denorm) }>
          {[1, -1].map((sgn) => (
            <g key={sgn}>
              <line x1={X(0) - 34} y1={MID - sgn * AMP} x2={X(11) + 34} y2={MID - sgn * AMP} stroke={SOFT} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="8 6" />
              <Label x={X(0) - 42} y={MID - sgn * AMP + 8} anchor="end" text={sgn > 0 ? '+1' : '−1'} size={24} color={SOFT} />
            </g>
          ))}
        </g>
      )}

      {/* the wave of reading: all twelve at once */}
      {wave > 0.001 && wave < 0.999 && (
        <rect x={X(0) - 30} y={lerp(MEM_Y - 20, SLOT_TOP + SLOT_H, wavePos)} width={X(11) - X(0) + 60} height={Math.max(0, MEM_Y - 20 - lerp(MEM_Y - 20, SLOT_TOP + SLOT_H, wavePos))} fill={`url(#${ID}-wave)`} opacity={1 - clamp((wave - 0.85) * 6)} />
      )}

      <g transform={`translate(640,${MID}) scale(${heroK}) translate(${-heroC},${-MID})`}>
        <g transform={`translate(${0},0)`}>
          {slotEls}
          {numOp > 0.001 && (
            <text y={SLOT_TOP - 14} textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={600} fill={GREEN_HI} opacity={numOp}>
              {Array.from({ length: 12 }, (_, i) => <tspan key={i} x={X(i)} opacity={stag(slots, i, 12, 3) > 0.3 ? 1 : 0}>{i + 1}</tspan>)}
            </text>
          )}
          {barEls}
          {ribbonOp > 0.001 && (
            <g opacity={ribbonOp}>
              {ribbon(ACTIONS, X(0), n, clamp(weave * 1.2) * ((H - 1) / Math.max(1, n - 1)), 'main', 0, 0, 1, cut > 0 && H > 4 ? cutX : 2000)}
              {cut > 0 && H > 4 && ribbon(ACTIONS, X(0), n, 1, 'tail', 0, cutX, 1 - cut)}
            </g>
          )}
          {/* the three extra moves at fifteen, in amber */}
          {extra > 0.001 && H > 12 && (
            <rect x={X(11) + STEP / 2} y={MID - amp - 22} width={Math.max(0, hEnd - X(11) - STEP / 2 + 26)} height={2 * amp + 44} rx={12} fill={AMBER} opacity={0.16 * extra} stroke={AMBER} strokeOpacity={0.7 * extra} strokeWidth={2} />
          )}
          {/* one forward pass: a flash along the ribbon */}
          {flash > 0 && flash < 1 && (
            <g opacity={Math.sin(flash * Math.PI)}>
              <rect x={lerp(X(0) - 30, X(11) + 10, flash)} y={MID - amp - 30} width={22} height={2 * amp + 60} rx={11} fill="#ffffff" opacity={0.5} />
            </g>
          )}
          {/* the tail after the cut fades */}
          {cut > 0 && (
            <g>
              <rect x={cutX} y={MID - 140} width={X(11) - cutX + 40} height={280} fill="#0a0e1a" opacity={0} />
              <line x1={cutX} y1={MID - amp - 30} x2={cutX} y2={MID + amp + 16} stroke={RED} strokeWidth={3} strokeDasharray="7 5" opacity={clamp(cut * 3)} />
            </g>
          )}
          {run > 0.001 && run < 0.999 && <circle cx={X(0) + dotI * STEP} cy={dotY} r={11} fill="#ffffff" stroke={GREEN} strokeWidth={4} opacity={hero > 0.5 ? 1 - clamp((run - 0.85) / 0.14) : 1} />}
          {run >= 0.999 && cut < 0.5 && hero < 0.5 && <circle cx={X(11)} cy={MID - ACTIONS[11][0] * amp} r={11} fill="#ffffff" stroke={GREEN} strokeWidth={4} opacity={1 - cut * 2} />}
        </g>
      </g>

      {/* mask the tail of the ribbon as it is cut (draws over it in the stage colour) */}
      {cut > 0.001 && H > 4 && <line x1={cutX} y1={MID - amp - 30} x2={cutX} y2={MID + amp + 16} stroke={RED} strokeWidth={3} strokeDasharray="7 5" opacity={clamp(cut * 3) * (1 - grow2 * 0)} />}

      {/* the new look: a fresh camera frame and a fresh chunk */}
      {look > 0.001 && (
        <g>
          <g transform={`translate(${cutX},${MID - amp - 92}) scale(${0.4 + 0.6 * look})`} opacity={clamp(look * 2)}>
            <rect x={-56} y={-38} width={112} height={76} rx={8} fill="#0b1626" stroke={BLUE} strokeWidth={2.5} />
            <BenchPhoto id={`${ID}-look`} x={-50} y={-32} w={100} h={64} view="main" />
          </g>
          {grow2 > 0.001 && ribbon(ACTIONS2, cutX + STEP / 2, 12, grow2, 'fresh')}
          <Label x={cutX + 76} y={MID - amp - 84} anchor="start" text="then look again" size={26} color={BLUE_HI} opacity={clamp(look * 2)} />
        </g>
      )}

      {/* the memory strip */}
      <g opacity={mem}>
        <g opacity={src}>{memTokens}</g>
        <Label x={196 + 120} y={234} text="visual tokens" size={24} color={BLUE_HI} opacity={src * (1 - clamp(vis * 1.5))} />
        <Label x={620 + 147} y={250} text="instruction tokens" size={24} color={AMBER_HI} opacity={srcT * (1 - clamp(txt * 1.5))} />
        {vis > 0.5 && <rect x={glintX - 18} y={MEM_Y - 18} width={36} height={36} rx={10} fill="#ffffff" opacity={0.16} />}
        {armOn > 0.001 && (
          <g transform={`translate(${ARM_BASE[0]},${ARM_BASE[1]}) scale(${ARM_K}) translate(${-ARM_BASE[0]},${-ARM_BASE[1]})`}>
            <RobotArm id={`${ID}-arm`} base={ARM_BASE} gx={400 + 10 * Math.sin(life * 0.9)} gy={250 + 6 * Math.cos(life * 0.7)} plate={[410, 380]} opacity={armOn} />
          </g>
        )}
        {late > 0.001 && (
          <g opacity={late}>
            <line x1={STATE_X - 22} y1={MEM_Y - 30} x2={STATE_X - 22} y2={MEM_Y + 30} stroke={PURPLE} strokeWidth={2.5} strokeDasharray="5 5" />
            <Label x={STATE_X - 34} y={MEM_Y - 44} text="added after fusion" size={22} color={PURPLE} anchor="end" />
          </g>
        )}
        {toDec > 0.001 && (
          <g opacity={clamp(toDec * 3)}>
            <line x1={STATE_X + 17} y1={MEM_Y - 24} x2={STATE_X + 17} y2={MEM_Y - 24 - 96 * toDec} stroke={PURPLE} strokeWidth={3} />
            <path d={`M${STATE_X + 8},${MEM_Y - 110 * toDec} L${STATE_X + 17},${MEM_Y - 24 - 96 * toDec - 4} L${STATE_X + 26},${MEM_Y - 110 * toDec}`} stroke={PURPLE} strokeWidth={3} fill="none" />
            <Label x={STATE_X + 2} y={MEM_Y - 96} text="straight to the decoder" size={22} color={PURPLE} anchor="end" opacity={clamp(toDec * 2 - 0.5)} />
          </g>
        )}
        <Label x={memX((N_VIS + N_TXT) / 2) - 17} y={MEM_Y + 50} text="shared memory" size={28} color={SOFT} opacity={memName} />
        <Label x={memX(3)} y={MEM_Y + 50} text="token counts: a sketch" size={20} color={SOFT} italic weight={500} opacity={memName} />
        <g opacity={stTag}>
          <Label x={STATE_X + 52} y={MEM_Y + 50} anchor="end" text="robot state:" size={24} color={PURPLE} />
          <Label x={STATE_X + 52} y={MEM_Y + 78} anchor="end" text="where the arm is now" size={22} color={PURPLE} opacity={armNow} />
        </g>
      </g>

      {/* line 2, 3 names */}
      <g opacity={qName}>
        <Label x={990} y={268} anchor="start" text="12" size={110} color={GREEN} weight={700} />
        <Label x={994} y={308} anchor="start" text="action queries" size={28} color={GREEN} />
        <Label x={994} y={340} anchor="start" text="one per future step" size={22} color={SOFT} opacity={arrow} />
      </g>
      {arrow > 0.001 && (
        <g opacity={arrow}>
          <line x1={X(0) - 20} y1={126} x2={lerp(X(0) - 20, X(11) + 20, arrow)} y2={126} stroke={SOFT} strokeWidth={2.5} />
          <path d={`M${lerp(X(0) - 20, X(11) + 20, arrow) - 10},118 L${lerp(X(0) - 20, X(11) + 20, arrow)},126 L${lerp(X(0) - 20, X(11) + 20, arrow) - 10},134`} stroke={SOFT} strokeWidth={2.5} fill="none" />
          <Label x={X(0) - 20} y={110} anchor="start" text="now" size={22} color={SOFT} />
          <Label x={X(11) + 20} y={110} anchor="end" text="later" size={22} color={SOFT} opacity={clamp(arrow * 3 - 2)} />
        </g>
      )}
      <Label x={994} y={392} anchor="start" text="all 12 at once" size={26} color={GREEN_HI} opacity={once} />
      <Chain x={X(0)} y={64} cross={cross} opacity={chain} />
      <Label x={X(4) + 44} y={72} anchor="start" text="not one after another" size={24} color={SOFT} opacity={chain * clamp(cross * 2)} />

      {/* line 4 names */}
      <g opacity={seven}>
        <Label x={990} y={268} anchor="start" text="7" size={110} color={GREEN} weight={700} />
        <Label x={994} y={308} anchor="start" text="numbers per step" size={28} color={GREEN} />
        <Label x={994} y={342} anchor="start" text="6 continuous: the arm" size={22} color="#e9eef6" opacity={armTag} />
        <Label x={994} y={372} anchor="start" text="1 gripper: open or closed" size={22} color="#e9eef6" opacity={gripTag} />
        <Label x={994} y={402} anchor="start" text="kept between −1 and +1" size={22} color="#e9eef6" opacity={clamp(bound * 2)} />
        <Label x={994} y={432} anchor="start" text="heights: a sketch" size={22} color="#e9eef6" italic weight={500} />
      </g>

      {/* line 5 names */}
      <Label x={X(11) + 50} y={MID - 20} anchor="start" text="1 forward pass" size={28} color="#ffffff" opacity={passName} />
      <Label x={X(11) + 50} y={MID + 14} anchor="start" text="denormalize:" size={22} color={SOFT} opacity={denName} />
      <Label x={X(11) + 50} y={MID + 40} anchor="start" text="back to real units" size={22} color={SOFT} opacity={denName} />

      {/* line 6 names */}
      <Label x={X(0) - 24} y={MID + amp + 62} anchor="start" text="run all 12, or only the first few" size={26} color={SOFT} opacity={runName} />
      <Label x={X(0) - 24} y={MID + amp + 92} anchor="start" text="keeping 4 is an example" size={20} color={SOFT} italic weight={500} opacity={clamp(cut * 2) * runName} />

      {/* line 7: the steps axis and the scores */}
      {nl > 0.001 && (
        <g opacity={nl}>
          <line x1={X(0) - 20} y1={NL_Y} x2={X(14) + 20} y2={NL_Y} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
          {Array.from({ length: 15 }, (_, i) => (
            <line key={i} x1={X(i)} y1={NL_Y - 6} x2={X(i)} y2={NL_Y + 6} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          ))}
          <Label x={X(0) - 30} y={NL_Y + 8} anchor="end" text="steps" size={22} color={SOFT} />
        </g>
      )}
      {SWEEP.map((m, i) => {
        const o = marks[i];
        if (o <= 0.001) return null;
        const x = X(m.h - 1);
        const best = m.h === 12;
        return (
          <g key={m.h} opacity={o}>
            <Label x={x} y={NL_Y + 32} text={`${m.h}`} size={22} color={SOFT} />
            <Label x={x} y={NL_Y + (best ? 74 : 66)} text={m.v} size={best ? 36 : 26} color={best ? GREEN : m.h === 15 ? AMBER_HI : '#e9eef6'} weight={700} />
          </g>
        );
      })}
      <g opacity={lookTag}>
        <Label x={X(13)} y={MID - amp - 92} text="more steps" size={22} color={AMBER_HI} />
        <Label x={X(13)} y={MID - amp - 66} text="before" size={22} color={AMBER_HI} />
        <Label x={X(13)} y={MID - amp - 40} text="the next look" size={22} color={AMBER_HI} />
      </g>

      {/* the end */}
      <Label x={640} y={MID + amp * heroK + 92} text="12 moves · 1 pass" size={44} color={GREEN} weight={700} opacity={endName} />
      <g transform="translate(860, 70)">
        <Chain x={0} y={0} cross={endChain} opacity={endChain} />
      </g>
      <Label x={1076} y={118} text="not 12 rounds" size={22} color={SOFT} opacity={endChain} />
    </Camera>
  );
}
export const vizScene = () => scene;
