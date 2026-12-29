// Awakening Static Worlds, chapter 5: results earned on held-out tasks, and a boundary that moves with the learner.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  CastDefs,
  DIM,
  FAIL,
  FROST,
  GREY,
  Glow,
  ID,
  INK,
  Learner,
  Membrane,
  Padlock,
  RED_LIT,
  Txt,
  UI,
  WORLD_LIT,
  World,
  clamp,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry and the paper's numbers
// ---------------------------------------------------------------------------
const FT = 84; // frame top
const FB = 506; // frame bottom
const BASE = 440; // the bars' zero line
const PXV = 2.7; // pixels per point
const SLOTS = [515, 665, 815, 965, 1115];
const BW = 52;
const GEN = '#d4b483'; // generated environments (chapter 5 only)

type Item = {
  key: string;
  slot: number;
  g: number;
  r: number;
  gs: string;
  rs: string;
  name: [string, string?];
};
/** Table 2 and Table 3 of the paper */
const ITEMS: Item[] = [
  { key: 'alf', slot: 0, g: 62.4, r: 68.3, gs: '62.4', rs: '68.3', name: ['ALFWorld', 'average'] },
  { key: 'ood', slot: 1, g: 61.4, r: 70.4, gs: '61.4', rs: '70.4', name: ['ALFWorld', 'held-out types'] },
  { key: 'web', slot: 1, g: 38.5, r: 41.6, gs: '38.5', rs: '41.6', name: ['WebArena'] },
  { key: 'swe', slot: 2, g: 49.88, r: 52.58, gs: '49.88', rs: '52.58', name: ['SWE-bench'] },
  { key: 'steps', slot: 3, g: 55.01, r: 49.61, gs: '55.01', rs: '49.61', name: ['SWE-bench', 'average steps'] },
  { key: 'office', slot: 3, g: 54.4, r: 56.2, gs: '54.40', rs: '56.20', name: ['OfficeQA'] },
  { key: 'sheet', slot: 4, g: 45.88, r: 49.15, gs: '45.88', rs: '49.15', name: ['Spreadsheet', 'Bench'] },
];
/** Table 4: reinforcement learning on ALFWorld */
const RL = [
  { x: 640, g: 81.4, r: 87.9, gs: '81.4', rs: '87.9', name: 'in-distribution', w: 74 },
  { x: 960, g: 89.6, r: 88.8, gs: '89.6', rs: '88.8', name: 'held-out: a slight dip', w: 74 },
];
/** environment scaling to 300 environments, SWE-bench Verified */
const LAD_X = 690;
const ladY = (v: number): number => BASE - (v - 44) * 24;
const DISC = { x: 905, y: 285 };
const MW = { x: 190, y: 190 }; // the reshaped world, left of the frame
const LEARN0 = { x: 190, y: 405 };
const LEARN1 = { x: 400, y: 300 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ChannelRef<number>, at: number, dur = 0.5, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  // line 0: a locked frame, a skill carried in
  const frame = ch('frame');
  tl.tween(frame, 1, { at: 0, dur: 1.0, ease: ease.draw });
  const lock = ch('lock');
  on(lock, voice.on(0, 'untouched') - 0.1, 0.4, 1, ease.pop);
  const tiles = ch('tiles');
  on(tiles, 0.3, 0.8);
  on(tiles, voice.on(1, 'sixty-two') - 0.6, 0.5, 0);
  const neverLab = ch('neverLab');
  on(neverLab, voice.on(0, 'untouched'));
  on(neverLab, voice.at(1) + 1.0, 0.4, 0);
  const mw = ch('mw');
  on(mw, 0.2, 0.5);
  const mwLab = ch('mwLab');
  on(mwLab, voice.on(0, 'reshaped'));
  on(mwLab, voice.at(1) + 1.0, 0.4, 0);
  const card = ch('card');
  tl.tween(card, 1, { at: voice.on(0, 'reshaped'), dur: 0.9, ease: ease.move });
  const walk = ch('walk');
  tl.tween(walk, 1, { at: voice.on(0, 'held-out'), dur: 1.0, ease: ease.move });
  const absorb = ch('absorb');
  on(absorb, voice.at(1) - 0.2, 0.6, 1, ease.move);

  // lines 1–4: the scoreboard
  const bars: Record<string, { gIn: ChannelRef<number>; rIn: ChannelRef<number>; out: ChannelRef<number> }> = {};
  const mk = (key: string, gAt: number, rAt: number, outAt: number) => {
    const gIn = ch(`${key}G`);
    const rIn = ch(`${key}R`);
    const out = ch(`${key}Out`);
    on(gIn, gAt, 0.8, 1, ease.move);
    on(rIn, rAt, 0.8, 1, ease.move);
    on(out, outAt, 0.6, 1, ease.move);
    bars[key] = { gIn, rIn, out };
  };
  const clearAt = voice.on(5, 'Reinforcement') - 0.5;
  mk('alf', voice.on(1, 'sixty-two') - 0.1, voice.on(1, 'sixty-eight') - 0.1, clearAt);
  mk('ood', voice.on(1, 'nine-point') - 0.1, voice.on(1, 'nine-point') - 0.1, voice.at(2) + 0.1);
  mk('web', voice.on(2, 'thirty-eight') - 0.1, voice.on(2, 'forty-one') - 0.1, clearAt);
  mk('swe', voice.on(3, 'success') - 0.1, voice.on(3, 'fifty-two') - 0.1, clearAt);
  mk('steps', voice.on(3, 'average steps'), voice.on(3, 'fifty-five') - 0.1, voice.at(4) - 0.2);
  mk('office', voice.on(4, 'Office'), voice.on(4, 'question'), clearAt);
  mk('sheet', voice.on(4, 'spreadsheet'), voice.on(4, 'work'), clearAt);
  const insideOff = ch('insideOff');
  on(insideOff, voice.at(3), 0.5);
  const fall = ch('fall');
  on(fall, voice.on(3, 'forty-nine') - 0.1, 0.9, 1, ease.move);
  const plus9 = ch('plus9');
  on(plus9, voice.on(1, 'nine-point'), 0.5, 1, ease.pop);
  on(plus9, voice.at(2) + 0.1, 0.4, 0);
  const head1 = ch('head1');
  on(head1, voice.on(2, 'same policy'));
  on(head1, voice.at(3) + 0.6, 0.4, 0);
  const head2 = ch('head2');
  on(head2, voice.on(3, 'steps fall') - 0.2);
  on(head2, voice.at(4) - 0.2, 0.4, 0);
  const head3 = ch('head3');
  on(head3, voice.on(4, 'interface'));
  on(head3, voice.on(5, 'optimization') - 0.3, 0.4, 0);
  const glowUp = ch('glowUp');
  on(glowUp, voice.on(4, 'survives'), 0.5);
  on(glowUp, clearAt, 0.4, 0);

  // line 5: an optimization signal; reinforcement learning
  const signal = ch('signal');
  tl.tween(signal, 1, { at: voice.on(5, 'real'), dur: 1.4, ease: ease.linear });
  const sigLab = ch('sigLab');
  on(sigLab, voice.on(5, 'optimization'));
  on(sigLab, voice.at(6) + 0.4, 0.4, 0);
  const rlHead = ch('rlHead');
  on(rlHead, voice.on(5, 'Reinforcement'));
  const rlName = ch('rlName');
  on(rlName, voice.on(5, 'in-distribution'));
  const rl0g = ch('rl0g');
  on(rl0g, voice.on(5, 'Reinforcement') + 0.6, 1.0, 1, ease.move);
  const rl0v = ch('rl0v');
  on(rl0v, voice.on(5, 'eighty-one') - 0.1, 0.4);
  const rl0r = ch('rl0r');
  on(rl0r, voice.on(5, 'eighty-seven') - 0.1, 0.8, 1, ease.move);
  const rl1 = ch('rl1');
  on(rl1, voice.on(5, 'held-out') - 0.1, 0.8, 1, ease.move);
  const rlOut = ch('rlOut');
  on(rlOut, voice.on(6, 'three hundred'), 0.6, 1, ease.move);
  for (const c of [rlHead, rlName]) on(c, voice.on(6, 'three hundred'), 0.4, 0);

  // line 6: 300 environments, a climb
  const lad = ch('lad');
  on(lad, voice.on(6, 'three hundred') + 0.2, 0.6);
  const climb = ch('climb');
  on(climb, voice.on(6, 'reaches'), 1.3, 1, ease.move);
  const ladOrig = ch('ladOrig');
  on(ladOrig, voice.on(6, 'original'), 0.5, 1, ease.pop);
  const ladGen = ch('ladGen');
  on(ladGen, voice.on(6, 'generated'), 0.5, 1, ease.pop);
  const ladOut = ch('ladOut');
  on(ladOut, voice.at(7) - 0.05, 0.8, 1, ease.move);

  // line 7: the frontier
  const disc = ch('disc');
  on(disc, voice.at(7) + 0.2, 1.0, 1, ease.move);
  const toDisc = ch('toDisc');
  on(toDisc, voice.at(7), 1.2, 1, ease.move);
  const pebble = ch('pebble');
  tl.tween(pebble, 1, { at: voice.on(7, 'accepted'), dur: 0.9, ease: ease.move });
  const push = ch('push');
  on(push, voice.on(7, 'moves'), 1.2, 1, ease.move);
  const bLab = ch('bLab');
  on(bLab, voice.on(7, 'boundary'));
  on(bLab, voice.at(8) + 0.6, 0.4, 0);
  const bLabOff = ch('bLabOff', 1);
  on(bLabOff, voice.on(7, 'next diagnosis'), 0.4, 0);
  const scan = ch('scan');
  tl.tween(scan, 1, { at: voice.on(7, 'next diagnosis'), dur: voice.on(7, 'expose') - voice.on(7, 'next diagnosis'), ease: ease.move });
  const scanA = ch('scanA');
  on(scanA, voice.on(7, 'next diagnosis') - 0.1, 0.3);
  on(scanA, voice.end(7) + 0.2, 0.4, 0);
  const weak = ch('weak');
  on(weak, voice.on(7, 'expose'), 0.5, 1, ease.pop);
  const weakLab = ch('weakLab');
  on(weakLab, voice.on(7, 'weakness'));
  on(weakLab, voice.at(8) + 0.6, 0.4, 0);

  // line 8: everything together
  const gather = ch('gather');
  on(gather, voice.on(8, 'Freeze'), 1.2, 1, ease.move);
  const reshape = ch('reshape');
  on(reshape, voice.on(8, 'reshape'), 0.4);
  on(reshape, voice.on(8, 'reshape') + 0.6, 0.8, 0.35, ease.move);
  const loop = ch('loop');
  tl.tween(loop, 1, { at: voice.on(8, 'validate'), dur: 1.2, ease: ease.draw });
  const push2 = ch('push2');
  on(push2, voice.on(8, 'keep moving'), 1.2, 1, ease.move);
  const endLab = ch('endLab');
  on(endLab, voice.on(8, 'boundary'), 0.6);
  const frozenLab = ch('frozenLab');
  on(frozenLab, voice.on(8, 'Freeze') + 0.3, 0.6);

  return {
    tl, cam, life, insideOff, frame, lock, tiles, neverLab, mw, mwLab, card, walk, absorb, bars, fall, plus9, head1, head2, head3, glowUp,
    signal, sigLab, rlHead, rlName, rl0g, rl0v, rl0r, rl1, rlOut, lad, climb, ladOrig, ladGen, ladOut, disc, toDisc, pebble,
    push, bLab, bLabOff, scan, scanA, weak, weakLab, gather, reshape, loop, push2, endLab, frozenLab,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Bar({
  x,
  v,
  u,
  w,
  color,
  label,
  size = 22,
  inside,
  glow = 0,
}: {
  x: number;
  v: number;
  u: number;
  w: number;
  color: string;
  label: string;
  size?: number;
  inside?: string;
  glow?: number;
}) {
  if (u <= 0.005) return null;
  const h = v * PXV * u;
  return (
    <g>
      {glow > 0.01 && <rect x={x - w / 2 - 6} y={BASE - h - 6} width={w + 12} height={h + 6} rx={8} fill={color} opacity={0.18 * glow} />}
      <rect x={x - w / 2} y={BASE - h} width={w} height={h} rx={5} fill={color} />
      <rect x={x - w / 2} y={BASE - h} width={w * 0.3} height={h} rx={5} fill="#ffffff" opacity={0.12} />
      <Txt x={x} y={BASE - h - 10} size={size} color={INK} weight={700} opacity={clamp(u * 3 - 1.5)}>
        {label}
      </Txt>
      {inside && h > 120 && (
        <text
          transform={`translate(${x + 7} ${BASE - 12}) rotate(-90)`}
          fontSize={20}
          fontFamily={UI}
          fontWeight={700}
          fill="#0b1018"
          opacity={clamp(u * 3 - 1.5)}
        >
          {inside}
        </text>
      )}
    </g>
  );
}

function SkillCard({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y})`}>
      <rect x={-40} y={-20} width={80} height={40} rx={8} fill="#3a2a0e" stroke={AMBER} strokeWidth={2.5} />
      <text y={8} fontSize={21} fontFamily={UI} fontWeight={700} textAnchor="middle" fill="#ffe2a6">
        skill
      </text>
    </g>
  );
}

const FOG = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * Math.PI * 2;
  const v = Math.sin(i * 5.17 + 2.3) * 999;
  return { a, d: 0.15 + 0.35 * (v - Math.floor(v)), r: 16 + 14 * ((v * 7) % 1) };
});

function Frontier({ r, life, opacity }: { r: number; life: number; opacity: number }) {
  if (opacity <= 0.01 || r <= 1) return null;
  const { x, y } = DISC;
  return (
    <g opacity={opacity}>
      {/* fog beyond the edge */}
      {FOG.map((f, i) => {
        const rr = r + 26 + f.d * 60;
        const a = f.a + life * 0.03;
        return <circle key={i} cx={x + Math.cos(a) * rr} cy={y + Math.sin(a) * rr} r={f.r + 8} fill="#7d8aa0" opacity={0.07} />;
      })}
      <circle cx={x} cy={y} r={r + 40} fill="#8a97aa" opacity={0.05} />
      <circle cx={x} cy={y} r={r} fill={`url(#${ID}-5-disc)`} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={AMBER} strokeWidth={3.5} />
      <circle cx={x} cy={y} r={r - 10} fill="none" stroke={AMBER} strokeWidth={1} opacity={0.4} strokeDasharray="3 7" />
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const life = g(scene.life);
  const gather = g(scene.gather);
  const fx0 = lerp(360, 50, smooth(gather));
  const fx1 = lerp(1200, 1230, smooth(gather));
  const frame = g(scene.frame);
  const walk = g(scene.walk);
  const toDisc = g(scene.toDisc);
  const lx = lerp(lerp(LEARN0.x, LEARN1.x, walk), DISC.x, toDisc);
  const ly = lerp(lerp(LEARN0.y, LEARN1.y, walk), DISC.y, toDisc);
  const card = g(scene.card);
  const absorb = smooth(g(scene.absorb));
  const cardX = card < 1 ? lerp(MW.x, LEARN0.x, smooth(card)) + Math.sin(card * Math.PI) * 90 : lx;
  const cardY = card < 1 ? lerp(MW.y + 60, LEARN0.y - 54, smooth(card)) - Math.sin(card * Math.PI) * 30 : ly - 54 * (1 - absorb);
  const cardA = clamp(card * 4) * (1 - absorb);

  // the reshaped world: left of the frame, then centre-left at the end
  const mwX = lerp(MW.x, 330, smooth(gather));
  const mwY = lerp(MW.y, 292, smooth(gather));
  const mwK = lerp(1, 1.55, smooth(gather));

  // frontier radius
  const disc = g(scene.disc);
  const push = g(scene.push);
  const push2 = g(scene.push2);
  const R0 = 120;
  const dr = (R0 + 40 * push + 16 * push2) * smooth(disc);

  // the scoreboard
  const items: ReactElement[] = [];
  ITEMS.forEach((it) => {
    const b = scene.bars[it.key];
    const gIn = g(b.gIn);
    const rIn = g(b.rIn);
    const out = 1 - g(b.out);
    if ((gIn <= 0.01 && rIn <= 0.01) || out <= 0.01) return;
    const cx = SLOTS[it.slot];
    const rv = it.key === 'steps' ? lerp(it.g, it.r, g(scene.fall)) : it.r;
    const rs = it.key === 'steps' ? (g(scene.fall) > 0.5 ? it.rs : '') : it.rs;
    const first = it.key === 'alf';
    items.push(
      <g key={it.key}>
        <Bar x={cx - 30} v={it.g} u={gIn * out} w={BW} color={GREY} label={it.gs} size={it.gs.length > 4 ? 21 : 22} inside={first && g(scene.insideOff) < 0.5 ? 'original' : undefined} />
        <Bar
          x={cx + 30}
          v={rv}
          u={rIn * out}
          w={BW}
          color={RED_LIT}
          label={rs}
          size={it.rs.length > 4 ? 21 : 22}
          inside={first && g(scene.insideOff) < 0.5 ? 'EnvHarness' : undefined}
          glow={it.key === 'steps' ? 0 : g(scene.glowUp)}
        />
        <Txt x={cx} y={BASE + 28} size={22} color={INK} opacity={clamp(Math.max(gIn, rIn) * 2) * out}>
          {it.name[0]}
        </Txt>
        {it.name[1] && (
          <Txt x={cx} y={BASE + 52} size={20} color={DIM} weight={500} opacity={clamp(Math.max(gIn, rIn) * 2) * out * (it.key === 'alf' ? 1 - g(scene.bars.ood.out) : 1)}>
            {it.name[1]}
          </Txt>
        )}
      </g>,
    );
  });
  const anyBars = ITEMS.some((it) => g(scene.bars[it.key].gIn) > 0.01 && g(scene.bars[it.key].out) < 0.99);

  // reinforcement learning
  const rlOut = 1 - g(scene.rlOut);
  const rl0g = g(scene.rl0g) * rlOut;
  const rl0r = g(scene.rl0r) * rlOut;
  const rl1 = g(scene.rl1) * rlOut;

  // the ladder
  const lad = g(scene.lad) * (1 - g(scene.ladOut));
  const climb = g(scene.climb);
  const redV = lerp(47.67, 54.79, climb);

  // the signal pulse from the reshaped world
  const signal = g(scene.signal);

  const tiles = g(scene.tiles);
  const scan = g(scene.scan);
  const weak = g(scene.weak);
  const weakA = 2.35; // angle of the weak spot, radians
  const weakR = R0 + 22;
  const pebble = g(scene.pebble);
  const pebA = -0.75;
  const loop = g(scene.loop);
  const loopR = 146;
  const loopWords: [string, number][] = [
    ['observe', -Math.PI / 2],
    ['diagnose', 0],
    ['write', Math.PI / 2],
    ['validate', Math.PI],
  ];

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <defs>
        <radialGradient id={`${ID}-5-disc`} cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#6b4a12" stopOpacity={0.95} />
          <stop offset="0.7" stopColor="#3a2a0e" stopOpacity={0.9} />
          <stop offset="1" stopColor="#2a1f0c" stopOpacity={0.85} />
        </radialGradient>
      </defs>

      {/* the locked frame: held-out tasks */}
      <rect
        x={fx0}
        y={FT}
        width={fx1 - fx0}
        height={FB - FT}
        rx={26}
        fill="#0c121b"
        stroke={FROST}
        strokeWidth={3}
        opacity={0.95}
        pathLength={1}
        strokeDasharray={frame >= 0.999 ? undefined : `${frame} 1`}
      />
      <rect x={fx0 + 8} y={FT + 8} width={fx1 - fx0 - 16} height={FB - FT - 16} rx={20} fill="none" stroke={FROST} strokeWidth={1} opacity={0.25 * frame} />
      <g transform={`translate(${(fx0 + fx1) / 2} ${FT})`}>
        <circle r={26} fill="#0c121b" opacity={g(scene.lock)} />
        <Padlock x={0} y={4} s={30} opacity={g(scene.lock)} />
      </g>
      <Txt x={(fx0 + fx1) / 2 - 44} y={FT - 16} size={26} color={FROST} anchor="end" opacity={g(scene.lock)}>
        the test
      </Txt>
      <Txt x={(fx0 + fx1) / 2 + 44} y={FT - 16} size={22} color={DIM} anchor="start" opacity={g(scene.neverLab)}>
        never used in training
      </Txt>

      {/* sealed task tiles, before the results arrive */}
      {tiles > 0.01 &&
        Array.from({ length: 12 }, (_, i) => {
          const c = i % 6;
          const r = Math.floor(i / 6);
          const x = 480 + c * 118;
          const y = 170 + r * 140;
          const u = clamp(tiles * 2.5 - (c + r) * 0.12);
          return (
            <g key={i} opacity={u * 0.9}>
              <rect x={x} y={y} width={92} height={100} rx={10} fill="#16202d" stroke="#46566b" strokeWidth={1.5} />
              {[0, 1, 2].map((k) => (
                <rect key={k} x={x + 16} y={y + 24 + k * 18} width={k === 2 ? 34 : 60} height={6} rx={3} fill="#46566b" />
              ))}
              <Padlock x={x + 70} y={y + 80} s={16} color="#6b7a8f" />
            </g>
          );
        })}

      {/* the scoreboard */}
      {anyBars && <line x1={445} y1={BASE} x2={1180} y2={BASE} stroke="#6b7a8f" strokeWidth={2} />}
      {items}
      {g(scene.plus9) > 0.01 && (
        <Txt x={SLOTS[1]} y={168} size={64} color={RED_LIT} weight={800} opacity={clamp(g(scene.plus9))}>
          +9.0
        </Txt>
      )}
      <Txt x={850} y={136} size={26} color={INK} opacity={g(scene.head1)}>
        same policy, same skill extraction
      </Txt>
      <Txt x={850} y={136} size={26} color={INK} opacity={g(scene.head2)}>
        steps: fewer is better
      </Txt>
      <Txt x={850} y={136} size={26} color={RED_LIT} opacity={g(scene.head3)}>
        all five move up
      </Txt>

      {/* reinforcement learning */}
      {(rl0g > 0.01 || rl1 > 0.01) && <line x1={500} y1={BASE} x2={1120} y2={BASE} stroke="#6b7a8f" strokeWidth={2} />}
      {RL.map((p, i) => {
        const ug = i === 0 ? rl0g : rl1;
        const ur = i === 0 ? rl0r : rl1;
        if (ug <= 0.01 && ur <= 0.01) return null;
        const gap = p.w / 2 + 6;
        return (
          <g key={p.name}>
            <Bar x={p.x - gap} v={p.g} u={ug} w={p.w} color={GREY} label={i === 0 && g(scene.rl0v) < 0.5 ? '' : p.gs} size={30} inside="original" />
            <Bar x={p.x + gap} v={p.r} u={ur} w={p.w} color={RED_LIT} label={p.rs} size={30} inside="EnvHarness" />
            <Txt x={p.x} y={BASE + 30} size={24} color={INK} opacity={i === 0 ? g(scene.rlName) * rlOut : ug}>
              {p.name}
            </Txt>
          </g>
        );
      })}
      <Txt x={800} y={136} size={28} color={INK} opacity={g(scene.rlHead)}>
        reinforcement learning, ALFWorld
      </Txt>

      {/* the ladder: 300 environments */}
      {lad > 0.01 && (
        <g opacity={lad}>
          <Txt x={800} y={136} size={26} color={INK}>
            SWE-bench Verified · 300 environments
          </Txt>
          <line x1={LAD_X} y1={ladY(44)} x2={LAD_X} y2={ladY(56)} stroke="#6b7a8f" strokeWidth={2.5} />
          {[46, 48, 50, 52, 54, 56].map((v) => (
            <g key={v}>
              <line x1={LAD_X - 8} y1={ladY(v)} x2={LAD_X} y2={ladY(v)} stroke="#6b7a8f" strokeWidth={2} />
              <Txt x={LAD_X - 16} y={ladY(v) + 7} size={20} color={DIM} anchor="end" weight={500}>
                {v}
              </Txt>
            </g>
          ))}
          {/* red: the climb */}
          <circle cx={LAD_X} cy={ladY(47.67)} r={8} fill="none" stroke={RED_LIT} strokeWidth={2} opacity={0.7} />
          <Txt x={LAD_X + 26} y={ladY(47.67) + 8} size={22} color={DIM} anchor="start">
            from 47.67
          </Txt>
          <line x1={LAD_X} y1={ladY(47.67)} x2={LAD_X} y2={ladY(redV)} stroke={RED_LIT} strokeWidth={6} strokeLinecap="round" />
          <circle cx={LAD_X} cy={ladY(redV)} r={13} fill={RED_LIT} />
          <Txt x={LAD_X + 30} y={ladY(redV) + 10} size={climb > 0.95 ? 34 : 28} color={RED_LIT} anchor="start" weight={800} opacity={clamp(climb * 8)}>
            {`EnvHarness ${climb > 0.95 ? '54.79' : redV.toFixed(2)}`}
          </Txt>
          {g(scene.ladOrig) > 0.01 && (
            <g opacity={clamp(g(scene.ladOrig))}>
              <circle cx={LAD_X} cy={ladY(52.13)} r={10} fill={GREY} />
              <Txt x={LAD_X + 30} y={ladY(52.13) + 8} size={24} color={GREY} anchor="start" weight={700}>
                original 52.13
              </Txt>
            </g>
          )}
          {g(scene.ladGen) > 0.01 && (
            <g opacity={clamp(g(scene.ladGen))}>
              <circle cx={LAD_X} cy={ladY(50.37)} r={10} fill={GEN} />
              <Txt x={LAD_X + 30} y={ladY(50.37) + 8} size={24} color={GEN} anchor="start" weight={700}>
                generated 50.37
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* the frontier */}
      <Frontier r={dr} life={life} opacity={smooth(disc)} />
      {weak > 0.01 && (
        <g>
          <Glow x={DISC.x + Math.cos(weakA) * weakR} y={DISC.y + Math.sin(weakA) * weakR} r={40} color={FAIL} opacity={clamp(weak)} />
          <circle cx={DISC.x + Math.cos(weakA) * weakR} cy={DISC.y + Math.sin(weakA) * weakR} r={11} fill={FAIL} opacity={clamp(weak)} />
        </g>
      )}
      <Txt x={DISC.x + Math.cos(weakA) * weakR - 30} y={DISC.y + Math.sin(weakA) * weakR + 8} size={24} color={FAIL} anchor="end" opacity={g(scene.weakLab)}>
        new weakness
      </Txt>
      {pebble > 0.01 && (
        <g
          transform={`translate(${lerp(MW.x + 60, DISC.x + Math.cos(pebA) * dr, smooth(pebble))} ${lerp(MW.y, DISC.y + Math.sin(pebA) * dr, smooth(pebble)) - Math.sin(pebble * Math.PI) * 60})`}
        >
          <rect x={-14} y={-14} width={28} height={28} rx={8} fill="#2a0d10" stroke={RED_LIT} strokeWidth={4} />
        </g>
      )}
      <Txt x={DISC.x + Math.cos(pebA) * dr + 30} y={DISC.y + Math.sin(pebA) * dr - 14} size={24} color={RED_LIT} anchor="start" opacity={clamp(pebble * 3) * g(scene.bLabOff)}>
        lesson
      </Txt>
      <Txt x={DISC.x} y={DISC.y - dr - 16} size={26} color={AMBER} opacity={g(scene.bLab)}>
        boundary
      </Txt>
      {g(scene.scanA) > 0.01 && (
        <g
          opacity={g(scene.scanA)}
          transform={`translate(${DISC.x + Math.cos(lerp(-2.2, weakA, scan)) * weakR} ${DISC.y + Math.sin(lerp(-2.2, weakA, scan)) * weakR})`}
        >
          <circle r={26} fill="#ffffff" opacity={0.08} stroke={INK} strokeWidth={4} />
          <line x1={18} y1={18} x2={38} y2={38} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
      <Txt x={DISC.x} y={FB - 18} size={26} color={AMBER} opacity={g(scene.endLab)}>
        moving boundary
      </Txt>

      {/* the reshaped world */}
      <g opacity={g(scene.mw)} transform={`translate(${mwX} ${mwY}) scale(${mwK}) translate(${-MW.x} ${-MW.y})`}>
        <World cx={MW.x} cy={MW.y} size={92} shimmer={life} frost={g(scene.frozenLab)} lock={g(scene.frozenLab)} />
        <Membrane id="mw" cx={MW.x} cy={MW.y} w={132} h={132} r={30} band={14} glow={0.3 + 0.7 * g(scene.reshape)} />
        {loop > 0.01 && (
          <g>
            <circle
              cx={MW.x}
              cy={MW.y}
              r={loopR / mwK}
              fill="none"
              stroke={INK}
              strokeWidth={2.5 / mwK}
              strokeDasharray={`${(2 * Math.PI * loopR) / mwK / 4 - 64 / mwK} ${64 / mwK}`}
              strokeDashoffset={-32 / mwK}
              opacity={0.75 * loop}
            />
          </g>
        )}
      </g>
      {loop > 0.01 &&
        loopWords.map(([w, a], i) => (
          <Txt
            key={w}
            x={mwX + Math.cos(a) * (loopR + (i === 1 || i === 3 ? 8 : 0))}
            y={mwY + Math.sin(a) * loopR + 8}
            anchor={i === 1 ? 'start' : i === 3 ? 'end' : 'middle'}
            size={24}
            color={i === 3 ? GREY_TEXT : INK}
            opacity={clamp(loop * 4 - i)}
          >
            {w}
          </Txt>
        ))}
      {loop > 0.99 && (
        <circle cx={mwX + Math.cos(life * 0.9) * loopR} cy={mwY + Math.sin(life * 0.9) * loopR} r={6} fill={INK} />
      )}
      <Txt x={MW.x} y={MW.y + 100} size={22} color={RED_LIT} opacity={g(scene.mwLab)}>
        reshaped world
      </Txt>
      <Txt x={mwX} y={FB - 18} size={26} color={WORLD_LIT} opacity={g(scene.frozenLab)}>
        frozen world
      </Txt>
      {signal > 0.01 && signal < 1 && (
        <g opacity={1 - signal}>
          {[0, 1, 2].map((k) => {
            const u = clamp(signal * 1.4 - k * 0.2);
            return <circle key={k} cx={MW.x} cy={MW.y} r={70 + 260 * u} fill="none" stroke={RED_LIT} strokeWidth={3} opacity={(1 - u) * 0.8} />;
          })}
        </g>
      )}
      <Txt x={MW.x} y={MW.y + 100} size={24} color={RED_LIT} opacity={g(scene.sigLab)}>
        optimization signal
      </Txt>

      {/* the learner and its skill */}
      <Learner x={lx} y={ly} r={30} glow={0.5 + 0.4 * push + 0.5 * absorb} opacity={g(scene.mw)} />
      <g transform={`translate(${cardX} ${cardY}) scale(${1 - 0.7 * absorb}) translate(${-cardX} ${-cardY})`}>
        <SkillCard x={cardX} y={cardY} opacity={cardA} />
      </g>
      <Txt x={lx} y={ly + 58} size={24} color={AMBER} opacity={g(scene.mw) * (1 - absorb)}>
        learner
      </Txt>
    </Camera>
  );
}
const GREY_TEXT = '#e6edf6';
export const vizScene = () => scene;
