// One Gulp, chapter 1: the old build machine races a clock, files go through it one at a time and get clamped
// together, then the pipeline is removed and one amber volume takes its place, ending on a cracked object file.
import { interpolateRgb } from 'd3';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  C,
  CastDefs,
  Clamp,
  ClockRing,
  CoreLights,
  CrackedSlab,
  Duration,
  Label,
  Machine,
  MiniCube,
  PITCH,
  PriceTag,
  Sheet,
  Slab,
  VolumeShell,
  VolumeText,
  clamp01,
  codeLines,
  lerp,
  proj,
  seg,
  smooth,
  volYaw,
} from './cast';
import type { View } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-gulp-1';

// --- layout ------------------------------------------------------------------------------------------------------
const M_HOME = { x: 640, y: 305 };
const M_SCALE = 1.35;
const RING_L = { x: 390, y: 290 };
const RING_R = { x: 890, y: 290 };
const RING_PX = 190;
const GCC_SECONDS = 19 * 60 + 7;
const FTLC_SECONDS = 1.98;

const INTAKE = { x: M_HOME.x - 125 * M_SCALE, y: M_HOME.y };
const OUTLET = { x: M_HOME.x + 125 * M_SCALE, y: M_HOME.y };

// the deck of four source files waiting for the machine, front sheet first
const DECK = [
  { x: 330, y: 360 },
  { x: 268, y: 308 },
  { x: 206, y: 256 },
  { x: 144, y: 204 },
];
const SHEET_W = 112;
const SHEET_H = 142;
const HEADER = { x: 470, y: 102, w: 78, h: 60 };

// object files stack in a column on the right, then the clamp squeezes them
const COL_X = 1010;
const SLAB_W = 170;
const SLAB_H = 52;
const colY = (k: number, squeeze: number) => lerp(214 + k * 70, 235 + k * 52, squeeze);
const LUMP_Y = 313;

// the volume
const VOL = { x: 640, y: 300 };
const VOL_Q = { x: 640, y: 392 };

// the final slab
const SLAB_F = { x: 630, y: 335, w: 520, h: 270 };

// the pieces of the program lump when it dissolves
const DUST = (() => {
  const r = mulberry32(17);
  return Array.from({ length: 46 }, () => ({
    x: (r() - 0.5) * SLAB_W,
    y: (r() - 0.5) * 206,
    vx: (r() - 0.5) * 90,
    vy: -20 - r() * 70,
    s: 5 + r() * 9,
  }));
})();

// the whole program's files, sliding into the volume at once
const DECK2 = [
  { x: 210, y: 220, r: -6 },
  { x: 290, y: 310, r: 4 },
  { x: 190, y: 400, r: -3 },
  { x: 330, y: 200, r: 7 },
  { x: 340, y: 420, r: -8 },
  { x: 130, y: 300, r: 5 },
];

const toBlock = interpolateRgb(C.amber, '#3a3f4a');
const toBlockEdge = interpolateRgb(C.amberHi, C.blockEdge);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const go = (c: ChannelRef<number>, at: number, dur: number, e = ease.enter, to = 1) =>
    tl.tween(c, to, { at, dur, ease: e });

  const clock = ch('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: a sheet goes into a compiler, a program drops out; then the machine joins its clock
  const sheetIn = ch('sheetIn');
  const machIn = ch('machIn');
  const feed0 = ch('feed0');
  const prog0 = ch('prog0');
  const gccName = ch('gccName');
  const toRing = ch('toRing'); // one-way: line 0's labels and program leave
  const mPos = ch('mPos');
  const ringL = ch('ringL');
  const gcc = ch('gcc');
  go(sheetIn, 0, 0.5);
  go(machIn, 0.12, 0.6);
  go(feed0, voice.on(0, 'turns'), 1.7, ease.move);
  go(prog0, voice.on(0, 'program'), 1.2, ease.move);
  go(gccName, voice.on(0, 'GCC'), 0.5);
  go(toRing, voice.on(0, 'nineteen') - 0.1, 0.5, ease.move);
  go(mPos, voice.on(0, 'nineteen') - 0.1, 1.1, ease.move);
  go(ringL, voice.on(0, 'nineteen') - 0.1, 0.6);
  go(gcc, voice.on(0, 'nineteen'), 2.6, ease.move);

  // line 1: FTLC's name, then its ring, done almost at once
  const ftlcName = ch('ftlcName');
  const ringR = ch('ringR');
  const ftlc = ch('ftlc');
  go(ftlcName, voice.on(1, 'FTLC'), 0.7);
  go(ringR, voice.on(1, 'just') - 0.05, 0.4);
  go(ftlc, voice.on(1, 'just') + 0.1, 0.55, ease.linear);

  // line 2: maker's numbers, one thread against every core
  const tag = ch('tag');
  const pipL = ch('pipL');
  const pipR = ch('pipR');
  go(tag, voice.on(2, "makers'"), 0.6);
  go(pipL, voice.on(2, 'one thread'), 0.5);
  go(pipR, voice.on(2, 'every core'), 1.0, ease.linear);

  // line 3: the clocks go, the machine comes home, four files arrive and each reads the header
  const clocksOut = ch('clocksOut');
  go(clocksOut, voice.at(3), 0.6, ease.move);
  tl.tween(mPos, 0, { at: voice.at(3) + 0.15, dur: 1.2, ease: ease.move });
  const deckIn = ch('deckIn');
  go(deckIn, voice.on(3, 'build'), 1.4, ease.linear);
  const headerIn = ch('headerIn');
  go(headerIn, voice.on(3, 'headers') - 0.1, 0.4);
  const stampAt = [
    voice.on(3, 'headers') + 0.15,
    voice.on(3, 'shared'),
    voice.on(3, 'many'),
    voice.on(3, 'include'),
  ];
  const stamps = stampAt.map((at, k) => {
    const c = ch(`stamp${k}`);
    go(c, at, 0.4, ease.move);
    return c;
  });
  const againIn = ch('againIn');
  go(againIn, voice.on(3, 'shared'), 0.5);
  const headerOut = ch('headerOut');
  go(headerOut, voice.end(3) + 0.25, 0.5);

  // line 4: one file at a time through the machine, out as sealed slabs; the source text drops away
  const FEED_GAP = 0.72;
  const OUT_GAP = 0.55;
  const feeds = ch('feeds');
  go(feeds, voice.at(4), FEED_GAP * 3 + 0.6, ease.linear, FEED_GAP * 3 + 0.6);
  const outs = ch('outs');
  go(outs, voice.on(4, 'object') - 0.05, OUT_GAP * 3 + 0.65, ease.linear, OUT_GAP * 3 + 0.65);
  const objLabel = ch('objLabel');
  go(objLabel, voice.on(4, 'object'), 0.5);
  const textDrop = ch('textDrop');
  go(textDrop, voice.on(4, 'source'), 0.9, ease.move);
  const busy = ch('busy');
  go(busy, voice.at(4) + 0.3, 0.3);
  tl.tween(busy, 0, { at: voice.on(4, 'machine') + 0.8, dur: 0.4, ease: ease.move });

  // line 5: the linker clamps them into one program
  const clampIn = ch('clampIn');
  go(clampIn, voice.on(5, 'linker') - 0.05, 0.8, ease.move);
  tl.tween(objLabel, 0, { at: voice.on(5, 'linker'), dur: 0.4, ease: ease.move });
  const squeeze = ch('squeeze');
  go(squeeze, voice.on(5, 'bolts'), 1.1, ease.move);
  const fused = ch('fused');
  go(fused, voice.on(5, 'finished'), 0.5);

  // line 6: the pipeline goes; one amber volume
  const ghost = ch('ghost');
  go(ghost, voice.on(6, 'removed'), 0.9, ease.move);
  const dissolve = ch('dissolve');
  go(dissolve, voice.on(6, 'object files'), 1.1, ease.move);
  const clampOut = ch('clampOut');
  go(clampOut, voice.on(6, 'linker'), 0.6, ease.move);
  const volIn = ch('volIn');
  go(volIn, voice.on(6, 'One process') - 0.05, 1.1, ease.move);
  const machOut = ch('machOut');
  go(machOut, voice.on(6, 'One process'), 0.7, ease.move);
  const oneProc = ch('oneProc');
  go(oneProc, voice.on(6, 'process'), 0.5);

  // line 7: every file at once into the volume; blank price tags
  const deck2In = ch('deck2In');
  go(deck2In, voice.on(7, 'no pipeline'), 0.8);
  const gulp = ch('gulp');
  go(gulp, voice.on(7, 'whole program') - 0.05, 1.1, ease.move);
  tl.tween(oneProc, 0, { at: voice.on(7, 'whole program') - 0.1, dur: 0.4, ease: ease.move });
  const wholeLabel = ch('wholeLabel');
  go(wholeLabel, voice.on(7, 'whole program') + 0.25, 0.5);
  const tags = ch('tags');
  go(tags, voice.on(7, 'costs'), 0.9, ease.pop);

  // line 8: the question; a corner peels away
  const qIn = ch('qIn');
  go(qIn, voice.at(8), 0.6);
  const volQ = ch('volQ');
  go(volQ, voice.at(8), 1.2, ease.move);
  tl.tween(tags, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  tl.tween(wholeLabel, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  const peel = ch('peel');
  go(peel, voice.on(8, 'give'), 1.6, ease.move);
  tl.tween(qIn, 0, { at: voice.end(8) + 0.7, dur: 0.6, ease: ease.move });

  // line 9: one dark slab comes out; it cracks; source text inside
  const peelOut = ch('peelOut');
  go(peelOut, voice.at(9), 0.6, ease.move);
  const slabOut = ch('slabOut');
  go(slabOut, voice.on(9, 'Ask') + 0.1, 1.3, ease.move);
  const volOut = ch('volOut');
  go(volOut, voice.on(9, 'Ask') + 0.2, 1.2, ease.move);
  const cmd = ch('cmd');
  go(cmd, voice.on(9, 'FTLC'), 0.5);
  const crack = ch('crack');
  go(crack, voice.on(9, 'object'), 0.8, ease.draw);
  const gap = ch('gap');
  go(gap, voice.on(9, 'no machine') - 0.05, 0.9, ease.move);

  return {
    tl,
    clock,
    sheetIn,
    machIn,
    feed0,
    prog0,
    gccName,
    toRing,
    mPos,
    ringL,
    gcc,
    ftlcName,
    ringR,
    ftlc,
    tag,
    pipL,
    pipR,
    clocksOut,
    deckIn,
    headerIn,
    stamps,
    againIn,
    headerOut,
    feeds,
    outs,
    objLabel,
    textDrop,
    busy,
    clampIn,
    squeeze,
    fused,
    ghost,
    dissolve,
    clampOut,
    volIn,
    machOut,
    oneProc,
    deck2In,
    gulp,
    wholeLabel,
    tags,
    qIn,
    volQ,
    peel,
    peelOut,
    slabOut,
    volOut,
    cmd,
    crack,
    gap,
    FEED_GAP,
    OUT_GAP,
  };
}
const scene = buildScene();

function HeaderStamp({ x, y, o, k = 1 }: { x: number; y: number; o: number; k?: number }) {
  if (o <= 0.01) return null;
  const w = 50 * k;
  const h = 36 * k;
  return (
    <g opacity={o}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={4} fill="#0d1a22" stroke={C.header} strokeWidth={1.8} />
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={x - w / 2 + 7 * k}
          y={y - h / 2 + (8 + i * 9) * k}
          width={(i === 1 ? 22 : 32) * k}
          height={4 * k}
          rx={2 * k}
          fill={C.header}
        />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const t = g(scene.clock);
  const toRing = g(scene.toRing);

  // --- the machine ---------------------------------------------------------------------------------------------
  const mPos = smooth(g(scene.mPos));
  const mx = lerp(M_HOME.x, RING_L.x, mPos);
  const my = lerp(M_HOME.y, RING_L.y - 108, mPos);
  const ms = lerp(M_SCALE, 0.34, mPos);
  const machO = g(scene.machIn) * (1 - g(scene.machOut));
  const ghost = g(scene.ghost);

  // --- the clocks ----------------------------------------------------------------------------------------------
  const clocksO = 1 - g(scene.clocksOut);
  const ringL = g(scene.ringL) * clocksO;
  const ftlcName = g(scene.ftlcName) * clocksO;
  const ringR = g(scene.ringR) * clocksO;

  // --- line 0's single sheet and program -------------------------------------------------------------------------
  const f0 = g(scene.feed0);
  const p0 = g(scene.prog0);
  const prog0O = clamp01(p0 * 3) * (1 - toRing);

  // --- the volume ----------------------------------------------------------------------------------------------
  const volIn = g(scene.volIn);
  const volQ = g(scene.volQ);
  const volOut = g(scene.volOut);
  const gulp = g(scene.gulp);
  const v: View = {
    cx: lerp(VOL.x, VOL_Q.x, volQ),
    cy: lerp(VOL.y, VOL_Q.y, volQ),
    s: lerp(0, 108, volIn) - 4 * volQ - 40 * volOut,
    yaw: volYaw(t),
    pitch: PITCH,
  };
  const volO = clamp01(volIn * 1.5) * (1 - volOut);
  const bright = 0.55 + 0.45 * gulp;

  // --- the slab that cracks ------------------------------------------------------------------------------------
  const so = g(scene.slabOut);
  const slabX = lerp(v.cx, SLAB_F.x, so);
  const slabY = lerp(v.cy, SLAB_F.y, so);
  const slabK = lerp(0.25, 1, so);

  const squeeze = g(scene.squeeze);
  const fused = g(scene.fused);
  const dissolve = g(scene.dissolve);
  const clampSlide = 1 - g(scene.clampIn);
  const textDrop = g(scene.textDrop);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ---------- the clocks ---------- */}
      {ringL > 0.01 && (
        <g>
          <ClockRing cx={RING_L.x} cy={RING_L.y} r={RING_PX} frac={g(scene.gcc)} color="#c3c9d3" o={ringL} />
          <Label x={RING_L.x} y={RING_L.y - 28} text="GCC 16" size={32} o={ringL} />
          <Duration
            x={RING_L.x}
            y={RING_L.y + 56}
            seconds={Math.min(GCC_SECONDS, Math.floor(g(scene.gcc) * GCC_SECONDS + 1e-6))}
            size={80}
            o={ringL}
          />
          <CoreLights x={RING_L.x - 74} y={RING_L.y + 108} n={1} lit={() => g(scene.pipL)} o={ringL * g(scene.pipL)} id={ID} />
          <Label
            x={RING_L.x - 52}
            y={RING_L.y + 116}
            text="one thread"
            size={24}
            anchor="start"
            color={C.muted}
            o={ringL * g(scene.pipL)}
          />
        </g>
      )}
      {ftlcName > 0.01 && (
        <g>
          <ClockRing
            cx={RING_R.x}
            cy={RING_R.y}
            r={RING_PX}
            frac={(g(scene.ftlc) * FTLC_SECONDS) / GCC_SECONDS}
            color={C.amber}
            o={ringR}
          />
          <MiniCube v={{ cx: RING_R.x, cy: RING_R.y - 108, s: 26, yaw: 0.6 + t * 0.5, pitch: PITCH }} o={ftlcName} />
          <Label x={RING_R.x} y={RING_R.y - 28} text="FTLC" size={32} color={C.amber} o={ftlcName} />
          <Duration
            x={RING_R.x}
            y={RING_R.y + 56}
            seconds={g(scene.ftlc) * FTLC_SECONDS}
            decimals={2}
            size={80}
            color={C.amber}
            o={ringR * clamp01(g(scene.ftlc) * 8)}
          />
          <CoreLights
            x={RING_R.x}
            y={RING_R.y + 98}
            n={10}
            gap={22}
            r={7}
            lit={(i) => clamp01(g(scene.pipR) * 11 - i)}
            o={ringR * clamp01(g(scene.pipR) * 6)}
            id={ID}
          />
          <Label
            x={RING_R.x}
            y={RING_R.y + 140}
            text="all cores"
            size={24}
            color={C.muted}
            o={ringR * clamp01(g(scene.pipR) * 3)}
          />
        </g>
      )}
      <Label x={640} y={64} text="the maker's numbers" size={26} color={C.muted} weight={500} o={g(scene.tag) * clocksO} />

      {/* ---------- the header, read again and again ---------- */}
      {(() => {
        const o = g(scene.headerIn) * (1 - g(scene.headerOut));
        if (o <= 0.01) return null;
        return (
          <g opacity={o}>
            <Sheet cx={HEADER.x} cy={HEADER.y} w={HEADER.w} h={HEADER.h} lines={4} seed={9} color={C.header} id={ID} />
            <Label x={HEADER.x + 54} y={HEADER.y + 4} text="header" size={30} anchor="start" color={C.header} />
            <Label
              x={HEADER.x + 54}
              y={HEADER.y + 38}
              text="read again and again"
              size={24}
              anchor="start"
              color={C.muted}
              o={g(scene.againIn)}
            />
          </g>
        );
      })()}

      {/* ---------- the deck of four files ---------- */}
      {[3, 2, 1, 0].map((k) => {
        const arrive = smooth(seg(g(scene.deckIn), (3 - k) * 0.16, (3 - k) * 0.16 + 0.5));
        if (arrive <= 0) return null;
        const fu = smooth(seg(g(scene.feeds), k * scene.FEED_GAP, k * scene.FEED_GAP + 0.6));
        if (fu >= 1) return null;
        const p = DECK[k];
        const x = lerp(p.x - 260 + 260 * arrive, INTAKE.x, fu);
        const y = lerp(p.y, INTAKE.y, fu);
        const st = g(scene.stamps[k]);
        const stampX = x + 20;
        const stampY = y - 44;
        return (
          <g key={k}>
            <Sheet
              cx={x}
              cy={y}
              w={SHEET_W}
              h={SHEET_H}
              seed={20 + k}
              sx={1 - 0.85 * fu}
              o={arrive * (1 - fu * fu)}
              id={ID}
              glow={0.6}
            />
            {st > 0 && st < 1 && (
              <HeaderStamp
                x={lerp(HEADER.x, stampX, st)}
                y={lerp(HEADER.y, stampY, st) - Math.sin(st * Math.PI) * 30}
                o={1}
                k={lerp(1.4, 1, st)}
              />
            )}
            {st >= 1 && <HeaderStamp x={stampX - 20 * fu} y={stampY} o={1 - fu} k={1 - 0.6 * fu} />}
          </g>
        );
      })}

      {/* ---------- object files on the right ---------- */}
      {[0, 1, 2, 3].map((k) => {
        const u = smooth(seg(g(scene.outs), k * scene.OUT_GAP, k * scene.OUT_GAP + 0.65));
        if (u <= 0 || fused >= 1) return null;
        const x = lerp(OUTLET.x, COL_X, u);
        const y = lerp(OUTLET.y, colY(k, squeeze), u);
        const w = lerp(40, SLAB_W, u);
        const h = lerp(40, SLAB_H, u);
        const marks = codeLines(20 + k, 4);
        const inkO = 0.85 * (1 - textDrop);
        return (
          <g key={k} opacity={1 - fused}>
            <Slab cx={x} cy={y} w={w} h={h} d={10} id={ID} />
            {inkO > 0.01 && u > 0.2 && (
              <g opacity={inkO} transform={`translate(0,${textDrop * 46})`}>
                {marks.map((m, i) => (
                  <rect
                    key={i}
                    x={x - w / 2 + 14 + m.x * (w - 28)}
                    y={y - h / 2 + 9 + i * 9}
                    width={m.w * (w - 28)}
                    height={4}
                    rx={2}
                    fill={C.sheet}
                  />
                ))}
              </g>
            )}
          </g>
        );
      })}
      {fused > 0 && dissolve < 1 && (
        <g opacity={(1 - dissolve) * fused}>
          <Slab cx={COL_X} cy={LUMP_Y} w={SLAB_W} h={208} d={14} id={ID} />
          {[0, 1, 2].map((i) => (
            <line
              key={i}
              x1={COL_X - SLAB_W / 2 + 8}
              x2={COL_X + SLAB_W / 2 - 8}
              y1={LUMP_Y - 52 + i * 52}
              y2={LUMP_Y - 52 + i * 52}
              stroke="#8b93a5"
              strokeOpacity={0.3}
            />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={COL_X + (i % 2 ? 62 : -62)} cy={i < 2 ? LUMP_Y - 88 : LUMP_Y + 88} r={4} fill="#9aa2b1" />
          ))}
          <Label x={COL_X} y={LUMP_Y + 11} text="program" size={30} />
        </g>
      )}
      {dissolve > 0 && dissolve < 1 && (
        <g>
          {DUST.map((d, i) => (
            <rect
              key={i}
              x={COL_X + d.x + d.vx * dissolve}
              y={LUMP_Y + d.y + d.vy * dissolve}
              width={d.s * (1 - dissolve * 0.6)}
              height={d.s * (1 - dissolve * 0.6)}
              fill="#4b5260"
              opacity={(1 - dissolve) * clamp01(dissolve * 4)}
            />
          ))}
        </g>
      )}
      <Label x={COL_X} y={160} text="object file" size={30} o={g(scene.objLabel)} />

      {/* ---------- the clamp ---------- */}
      {(() => {
        const o = g(scene.clampIn) * (1 - g(scene.clampOut));
        if (o <= 0.01) return null;
        const top = colY(0, squeeze) - SLAB_H / 2 - 4;
        const bot = colY(3, squeeze) + SLAB_H / 2 + 4;
        return (
          <g transform={`translate(${clampSlide * 300},0)`}>
            <Clamp x0={COL_X - SLAB_W / 2} x1={COL_X + SLAB_W / 2} yTop={top} yBot={bot} o={o} ghost={ghost} id={ID} />
            <Label x={COL_X} y={82} text="linker" size={30} color="#d5dae2" o={o * (1 - ghost)} />
          </g>
        );
      })()}

      {/* ---------- the machine ---------- */}
      <Machine cx={mx} cy={my} s={ms} o={machO} ghost={ghost} spin={t * 1.3} busy={g(scene.busy)} id={ID} />
      <Label
        x={M_HOME.x + 20}
        y={M_HOME.y - 160}
        text="compiler"
        size={32}
        color="#d5dae2"
        o={g(scene.machIn) * (1 - g(scene.gccName)) * (1 - toRing)}
      />
      <Label x={M_HOME.x + 20} y={M_HOME.y - 160} text="GCC" size={32} color="#d5dae2" o={g(scene.gccName) * (1 - toRing)} />

      {/* line 0: source in, program out */}
      {f0 < 1 && (
        <g>
          <Sheet
            cx={lerp(270, INTAKE.x, smooth(f0)) - 40 * (1 - g(scene.sheetIn))}
            cy={M_HOME.y}
            w={140}
            h={176}
            seed={3}
            sx={1 - 0.85 * smooth(seg(f0, 0.5, 1))}
            o={g(scene.sheetIn) * (1 - seg(f0, 0.75, 1))}
            id={ID}
          />
          <Label x={270} y={190} text="source code" size={30} color={C.sheet} o={g(scene.sheetIn) * (1 - seg(f0, 0, 0.4))} />
        </g>
      )}
      {prog0O > 0.01 && (
        <g opacity={prog0O}>
          <Slab
            cx={lerp(OUTLET.x, 990, smooth(p0))}
            cy={lerp(M_HOME.y, 330, smooth(p0))}
            w={lerp(30, 130, smooth(p0))}
            h={lerp(30, 80, smooth(p0))}
            d={12}
            id={ID}
          />
          <Label x={990} y={420} text="program" size={30} o={seg(p0, 0.5, 1)} />
        </g>
      )}

      {/* ---------- the volume ---------- */}
      {volO > 0.01 && (
        <g opacity={volO}>
          <VolumeShell v={v} id={ID} layer="back" bright={bright} />
          <VolumeText v={v} o={0.45 + 0.55 * gulp} />
          <VolumeShell v={v} id={ID} layer="front" bright={bright} />
        </g>
      )}
      <Label x={830} y={312} text="one process" size={32} anchor="start" color={C.amber} o={g(scene.oneProc) * (1 - volOut)} />

      {/* line 7: every file at once */}
      {(() => {
        const o = g(scene.deck2In);
        if (o <= 0.01 || gulp >= 1) return null;
        return DECK2.map((p, i) => {
          const u = smooth(seg(gulp, i * 0.04, 0.8 + i * 0.04));
          return (
            <Sheet
              key={i}
              cx={lerp(p.x, v.cx, u) - (1 - o) * 60}
              cy={lerp(p.y, v.cy, u)}
              w={lerp(96, 30, u)}
              h={lerp(120, 38, u)}
              rot={p.r * (1 - u)}
              seed={40 + i}
              o={o * (1 - seg(u, 0.7, 1))}
              glow={0.5}
              lines={7}
              id={ID}
            />
          );
        });
      })()}
      <Label x={830} y={312} text="the whole program" size={32} anchor="start" color={C.amber} o={g(scene.wholeLabel)} />
      <Label x={830} y={352} text="at once" size={32} anchor="start" color={C.amber} o={g(scene.wholeLabel)} />

      {/* blank price tags: the costs, not yet named */}
      {(() => {
        const o = g(scene.tags);
        if (o <= 0.01) return null;
        const a = proj(v, -1, -1, 1);
        const b = proj(v, 1, -1, 1);
        const c = proj(v, 1, -1, -1);
        const pts = [a, b, c].sort((p, q) => p[0] - q[0]);
        const sw = Math.sin(t * 1.7) * 6;
        const right = pts[2];
        return (
          <g>
            <PriceTag ax={pts[0][0]} ay={pts[0][1]} dx={-24} dy={58 * o} o={clamp01(o)} swing={sw} />
            <PriceTag ax={pts[1][0]} ay={pts[1][1]} dx={8} dy={66 * o} o={clamp01(o)} swing={-sw} />
            <PriceTag ax={right[0]} ay={right[1]} dx={34} dy={54 * o} o={clamp01(o)} swing={sw * 0.7} />
            <Label x={right[0] + 130} y={right[1] + 72} text="costs" size={30} anchor="start" color={C.muted} o={clamp01(o)} />
          </g>
        );
      })()}

      {/* line 8: the question, and a corner of the volume peeling away */}
      {(() => {
        const p = g(scene.peel);
        const o = (1 - g(scene.peelOut)) * clamp01(p * 6) * (1 - volOut);
        if (p <= 0 || o <= 0.01) return null;
        const out = smooth(p);
        // the top corner furthest to the right on screen
        const corners: [number, number][] = [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ];
        const [cxs, czs] = corners.reduce((best, c) =>
          proj(v, c[0], 1, c[1])[0] > proj(v, best[0], 1, best[1])[0] ? c : best,
        );
        const corner = 0.72 + out * 0.9;
        const [x, y] = proj(v, cxs * (corner + out * 0.5), 0.72 + out * 0.35, czs * (corner + out * 0.5));
        return (
          <MiniCube
            v={{ cx: x, cy: y, s: v.s * 0.28, yaw: v.yaw + out * 0.9, pitch: PITCH + out * 0.3 }}
            fill={toBlock(clamp01(out * 1.4))}
            edge={toBlockEdge(clamp01(out * 1.4))}
            opaque={out > 0.3}
            o={o}
          />
        );
      })()}
      <Label x={640} y={98} text="What do you give up to compile" size={46} weight={700} o={g(scene.qIn)} />
      <Label x={640} y={158} text="a whole program in one gulp?" size={46} weight={700} o={g(scene.qIn)} />

      {/* line 9: the object file FTLC hands back */}
      {so > 0 && (
        <g
          transform={`translate(${slabX},${slabY}) scale(${slabK}) translate(${-SLAB_F.x},${-SLAB_F.y})`}
          opacity={clamp01(so * 3)}
        >
          <CrackedSlab
            cx={SLAB_F.x}
            cy={SLAB_F.y}
            w={SLAB_F.w}
            h={SLAB_F.h}
            crack={g(scene.crack)}
            d={30}
            gap={g(scene.gap) * 92}
            inner={g(scene.gap)}
            id={ID}
          />
        </g>
      )}
      <Label x={640} y={150} text="ftlc -c" size={40} mono color={C.amber} o={g(scene.cmd)} />
    </g>
  );
}

export const vizScene = () => scene;
