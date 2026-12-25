// Skip the Giant Model, chapter 1: one road from cameras and words to a robot arm; a giant slab blocks it, cracks and falls, and the streams braid straight into a small green decoder.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ACTIONS, AMBER, BLUE, BLUE_HI, CamTiles, Decoder, GREEN, GREEN_HI, Label, MiniSlot, PURPLE, RED, RobotArm, SLATE, SLATE_HI, SOFT,
  Slab, StateDiamond, WordPill, benchTiles, clamp, lerp, pillW, seg, stag,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'turbovla-1';

// ── layout ──
const CAM_MAIN = { x: 62, y: 104, w: 138, h: 96 };
const CAM_WRIST = { x: 222, y: 104, w: 138, h: 96 };
const TILES_MAIN = benchTiles('main', 12, 8);
const TILES_WRIST = benchTiles('wrist', 12, 8);
const WORDS = ['put', 'the', 'bowl', 'on', 'the', 'plate'];
const WSIZE = 22;
const WORD_POS = (() => {
  const rows = [WORDS.slice(0, 3), WORDS.slice(3)];
  const out: { x: number; y: number; t: string }[] = [];
  rows.forEach((row, r) => {
    const total = row.reduce((s, w) => s + pillW(w, WSIZE), 0) + (row.length - 1) * 8;
    let x = 211 - total / 2;
    row.forEach((w) => {
      const pw = pillW(w, WSIZE);
      out.push({ x: x + pw / 2, y: 270 + r * 46, t: w });
      x += pw + 8;
    });
  });
  return out;
})();
const ROAD_Y = 222;
const SLAB = { x: 470, y: 66, w: 270, h: 318 };
const DEC = { x: 800, y: 187, w: 74, h: 70 };
const RING = { x: 1128, y: 214, r: 106 };
const BASE: [number, number] = [1182, 350];
const PLATE: [number, number] = [1094, 336];
const CHUNK = { x: 772, y: 104, pitch: 20, w: 16, h: 38 };

// time rows
const ROW_PI = 418;
const ROW_TV = 474;
const BAR_X = 210;
const PX_MS = 1.75;
const PI_MS = 238.8;
const TV_MS = 31.2;
const TICK_MS = 1000 / 32; // 31.25 ms per tick at 32 updates a second
const TICKS = Array.from({ length: 7 }, (_, k) => (k + 1) * TICK_MS);
const SQ_X = 832;
const SQ_MAX = 54; // side of the 3.4B square; areas match parameter counts
const MEM_X = 958;
const PX_GIB = 17;

// stream paths: source → lane on the road; lanes braid together once the slab is gone
function streamPoint(kind: 'blue' | 'amber', s: number, meet: number, phase: number): [number, number] {
  const src: [number, number] = kind === 'blue' ? [366, 152] : [330, 292];
  const lane = kind === 'blue' ? ROAD_Y - 30 : ROAD_Y + 30;
  const join = 430;
  if (s < 0.14) {
    const u = s / 0.14;
    const cx = (src[0] + join) / 2 + 10;
    const x = (1 - u) * (1 - u) * src[0] + 2 * u * (1 - u) * cx + u * u * join;
    const y = (1 - u) * (1 - u) * src[1] + 2 * u * (1 - u) * lane + u * u * lane;
    return [x, y];
  }
  const u = (s - 0.14) / 0.86;
  const x = join + u * (DEC.x - 6 - join);
  const sign = kind === 'blue' ? 1 : -1;
  const braided = ROAD_Y + sign * 16 * Math.sin((x - join) / 34 - phase) * Math.min(1, (x - join) / 60);
  return [x, lerp(lane, braided, meet)];
}
const S_AT_SLAB = 0.14 + ((SLAB.x - 430) / (DEC.x - 6 - 430)) * 0.86;
const N_PART = 40;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, D * 0.5, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const cams = tl.channel('cams', 0);
  const words = tl.channel('words', 0);
  const ring = tl.channel('ring', 0);
  const drift = tl.channel('drift', 0);
  tl.tween(cams, 1, { at: voice.on(0, 'two') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(words, 1, { at: voice.on(0, 'one instruction') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(ring, 1, { at: voice.on(0, 'need'), dur: 2.1, ease: ease.linear });
  tl.tween(drift, 1, { at: voice.on(0, 'need'), dur: 2.4, ease: ease.move });

  // line 1: the slab
  const slab = tl.channel('slab', 0);
  const pour = tl.channel('pour', 0);
  const dec = tl.channel('dec', 0);
  tl.tween(slab, 1, { at: voice.on(1, 'a large') - 0.05, dur: 1.0, ease: ease.pop });
  tl.tween(pour, 1, { at: voice.on(1, 'large'), dur: 1.0, ease: ease.enter });
  tl.tween(dec, 1, { at: voice.on(1, 'decode') - 0.1, dur: 0.6, ease: ease.enter });

  // line 2: π0.5's time bar and the ticks that pile up
  const piBar = tl.channel('piBar', 0);
  const piName = tl.channel('piName', 0);
  const ticks = tl.channel('ticks', 0);
  const work = tl.channel('work', 0);
  tl.tween(piName, 1, { at: voice.on(2, 'pi'), dur: 0.5, ease: ease.enter });
  tl.tween(piBar, 1, { at: voice.on(2, 'takes'), dur: voice.after(2, 'milliseconds') - voice.on(2, 'takes'), ease: ease.linear });
  tl.tween(work, 1, { at: voice.on(2, 'takes'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(2, 'next'), dur: voice.after(2, 'finishes') - voice.on(2, 'next'), ease: ease.linear });
  tl.tween(ring, 8, { at: voice.on(2, 'next'), dur: voice.after(2, 'finishes') - voice.on(2, 'next'), ease: ease.linear });
  const tickLabel = tl.channel('tickLabel', 1);
  tl.tween(tickLabel, 0, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(work, 0, { at: voice.on(3, 'removes'), dur: 0.4, ease: ease.linear });

  // line 3: the slab cracks and falls; the streams braid; the decoder lights
  const crack = tl.channel('crack', 0);
  const meet = tl.channel('meet', 0);
  const extend = tl.channel('extend', 0);
  tl.tween(crack, 1, { at: voice.on(3, 'removes') - 0.05, dur: 1.3, ease: ease.linear });
  tl.tween(extend, 1, { at: voice.on(3, 'vision') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(meet, 1, { at: voice.on(3, 'meet') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(dec, 2, { at: voice.on(3, 'compact') - 0.1, dur: 0.7, ease: ease.enter });

  // line 4: TurboVLA's bar, the chunk, the 32 beats
  const tvBar = tl.channel('tvBar', 0);
  const tvName = tl.channel('tvName', 0);
  const chunk = tl.channel('chunk', 0);
  const beats = tl.channel('beats', 0);
  tl.tween(chunk, 1, { at: voice.on(4, 'complete'), dur: 1.1, ease: ease.linear });
  tl.tween(tvName, 1, { at: voice.on(4, 'thirty one') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(tvBar, 1, { at: voice.on(4, 'thirty one'), dur: voice.after(4, 'milliseconds') - voice.on(4, 'thirty one'), ease: ease.linear });
  const alone = tl.channel('alone', 0);
  tl.tween(alone, 1, { at: voice.on(4, 'policy time') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(beats, 1, { at: voice.on(4, 'thirty two'), dur: voice.after(4, 'second') - voice.on(4, 'thirty two'), ease: ease.linear });

  // line 5: parameter blocks and memory bars
  const params = tl.channel('params', 0);
  const mem = tl.channel('mem', 0);
  const card = tl.channel('card', 0);
  tl.tween(params, 1, { at: voice.on(5, 'two hundred'), dur: 1.0, ease: ease.move });
  tl.tween(mem, 1, { at: voice.on(5, 'nine'), dur: 1.0, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(5, 'tested'), dur: 0.5, ease: ease.enter });
  const baseSetup = tl.channel('baseSetup', 0);
  tl.tween(baseSetup, 1, { at: voice.on(5, 'base setup') - 0.05, dur: 0.5, ease: ease.enter });

  // line 6: the three strips snap into one decoder memory
  const vis = tl.channel('vis', 0);
  const txt = tl.channel('txt', 0);
  const st = tl.channel('st', 0);
  const memName = tl.channel('memName', 0);
  const beatLabel = tl.channel('beatLabel', 1);
  tl.tween(beatLabel, 0, { at: voice.on(5, 'with') - 0.4, dur: 0.4, ease: ease.linear });
  tl.tween(beats, 0, { at: voice.end(5) + 0.2, dur: 0.01, ease: ease.linear });
  const aside = tl.channel('aside', 1);
  tl.tween(aside, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.linear });
  tl.tween(aside, 1, { at: voice.on(6, 'one decoder') - 0.1, dur: 0.5, ease: ease.linear });
  const camName = tl.channel('camName', 1);
  tl.tween(camName, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.linear });
  const ringShow = tl.channel('ringShow', 1);
  tl.tween(ringShow, 0, { at: voice.end(5) + 0.2, dur: 0.01, ease: ease.linear });
  tl.tween(ringShow, 1, { at: voice.on(7, 'one tick') - 0.05, dur: 0.3, ease: ease.linear });
  tl.tween(vis, 1, { at: voice.on(6, 'visual') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(txt, 1, { at: voice.on(6, 'text') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(st, 1, { at: voice.on(6, 'two state') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(memName, 1, { at: voice.on(6, 'one decoder') - 0.05, dur: 0.6, ease: ease.enter });

  // after line 6: the rows leave; line 7: one clean tick
  const rows = tl.channel('rows', 1);
  tl.tween(rows, 0, { at: voice.end(6) + 0.15, dur: 0.7, ease: ease.linear });
  const final = tl.channel('final', 0);
  const run = tl.channel('run', 0);
  const place = tl.channel('place', 0);
  tl.tween(final, 1, { at: voice.on(7, 'one tick') - 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(run, 1, { at: voice.on(7, 'travels'), dur: voice.after(7, 'motion') - voice.on(7, 'travels') + 0.4, ease: ease.linear });
  tl.tween(place, 1, { at: voice.on(7, 'travels'), dur: 2.4, ease: ease.move });
  tl.tween(ring, 9, { at: voice.on(7, 'one tick'), dur: voice.after(7, 'middle') - voice.on(7, 'one tick') - 0.4, ease: ease.linear });

  return { tl, flow, cams, words, ring, drift, slab, pour, dec, piBar, piName, ticks, work, tickLabel, crack, meet, extend, tvBar, tvName, chunk, beats, params, mem, card, vis, txt, st, memName, rows, final, run, place, beatLabel, alone, baseSetup, ringShow, aside, camName };
}
const scene = buildScene();

const fmt = (v: number) => v.toFixed(1);

export function Render({ s }: { s: SceneState }) {
  const flow = s.get(scene.flow);
  const cams = s.get(scene.cams);
  const words = s.get(scene.words);
  const ring = s.get(scene.ring);
  const drift = s.get(scene.drift);
  const slab = s.get(scene.slab);
  const pour = s.get(scene.pour);
  const dec = s.get(scene.dec);
  const piBar = s.get(scene.piBar);
  const piName = s.get(scene.piName);
  const ticks = s.get(scene.ticks);
  const work = s.get(scene.work);
  const tickLabel = s.get(scene.tickLabel);
  const crack = s.get(scene.crack);
  const meet = s.get(scene.meet);
  const extend = s.get(scene.extend);
  const tvBar = s.get(scene.tvBar);
  const tvName = s.get(scene.tvName);
  const chunk = s.get(scene.chunk);
  const beats = s.get(scene.beats);
  const params = s.get(scene.params);
  const mem = s.get(scene.mem);
  const card = s.get(scene.card);
  const vis = s.get(scene.vis);
  const txt = s.get(scene.txt);
  const st = s.get(scene.st);
  const memName = s.get(scene.memName);
  const rows = s.get(scene.rows);
  const final = s.get(scene.final);
  const run = s.get(scene.run);
  const place = s.get(scene.place);
  const beatLabel = s.get(scene.beatLabel);
  const ringShow = s.get(scene.ringShow);
  const aside = s.get(scene.aside);
  const camName = s.get(scene.camName);
  const alone = s.get(scene.alone);
  const baseSetup = s.get(scene.baseSetup);

  // ── streams ──
  const sCut = lerp(S_AT_SLAB, 1, extend);
  const stripOn = Math.min(vis, txt);
  const parts: JSX.Element[] = [];
  if (pour > 0.001) {
    (['blue', 'amber'] as const).forEach((kind, k) => {
      for (let i = 0; i < N_PART; i++) {
        const sp = (flow * 0.55 + i / N_PART + k * 0.017) % 1;
        if (sp > sCut) continue;
        const [x, y] = streamPoint(kind, sp, meet, flow * 9);
        const fadeIn = clamp((sp - 0) / 0.04);
        const fadeOut = clamp((sCut - sp) / 0.03);
        const o = pour * fadeIn * fadeOut * (1 - stripOn);
        if (o < 0.02) continue;
        parts.push(
          kind === 'blue'
            ? <rect key={`b${i}`} x={x - 7} y={y - 7} width={14} height={14} rx={3.5} fill={BLUE} stroke={BLUE_HI} strokeWidth={1.5} opacity={o} />
            : <rect key={`a${i}`} x={x - 11} y={y - 6} width={22} height={12} rx={6} fill={AMBER} stroke="#ffd58f" strokeWidth={1.5} opacity={o} />,
        );
      }
    });
  }

  // ── arm pose: drift a little while the tick runs, later set the bowl on the plate ──
  const sway = Math.sin(flow * 2.2) * 3;
  const gx = lerp(lerp(1082, 1068, drift), PLATE[0], place) + sway * (1 - place);
  const gy = lerp(lerp(176, 168, drift), PLATE[1] - 30, place);

  // ── ring ──
  const ringFrac = ring <= 0 ? 0 : ring - Math.floor(ring) || 1;
  const beatsOn = beats > 0 && final < 0.5;
  const arcEnd = -Math.PI / 2 + ringFrac * Math.PI * 2;
  const arcPath = (() => {
    if (ringFrac <= 0.001) return '';
    if (ringFrac >= 0.999) return `M${RING.x},${RING.y - RING.r} A${RING.r},${RING.r} 0 1 1 ${RING.x - 0.01},${RING.y - RING.r}`;
    const ex = RING.x + RING.r * Math.cos(arcEnd);
    const ey = RING.y + RING.r * Math.sin(arcEnd);
    return `M${RING.x},${RING.y - RING.r} A${RING.r},${RING.r} 0 ${ringFrac > 0.5 ? 1 : 0} 1 ${ex},${ey}`;
  })();
  const ringOn = clamp(ring * 4) * ringShow;

  // ── time rows ──
  const piW = PI_MS * PX_MS * piBar;
  const tvW = TV_MS * PX_MS * tvBar;
  const nTicks = TICKS.filter((_, k) => ticks * 7.6 >= k + 1).length;

  // ── memory strip ──
  const stripTokens: JSX.Element[] = [];
  const SX = 396;
  for (let i = 0; i < 7; i++) {
    const tx = SX + i * 27;
    const from: [number, number] = [CAM_MAIN.x + 40 + i * 30, 150];
    const p = stag(vis, i, 7, 3);
    const x = lerp(from[0], tx, p);
    const y = lerp(from[1], ROAD_Y, p);
    stripTokens.push(<rect key={`v${i}`} x={x - 11} y={y - 11} width={22} height={22} rx={5} fill="#1f4f80" stroke={BLUE_HI} strokeWidth={2} opacity={clamp(vis * 3)} />);
  }
  for (let i = 0; i < 5; i++) {
    const tx = SX + 7 * 27 + 6 + i * 29 + 4;
    const from = WORD_POS[i];
    const p = stag(txt, i, 5, 3);
    const x = lerp(from.x, tx, p);
    const y = lerp(from.y, ROAD_Y, p);
    stripTokens.push(<rect key={`t${i}`} x={x - 13} y={y - 9} width={26} height={18} rx={9} fill="#5a3a0c" stroke={AMBER} strokeWidth={2} opacity={clamp(txt * 3)} />);
  }
  const stateX = SX + 7 * 27 + 12 + 5 * 29 + 14;
  [0, 1].forEach((i) => {
    const p = clamp(st * 1.3 - i * 0.3);
    const x = lerp(BASE[0] - 10 + i * 24, stateX + i * 28, p);
    const y = lerp(BASE[1] - 20, ROAD_Y, p) - Math.sin(p * Math.PI) * 60;
    stripTokens.push(<StateDiamond key={`s${i}`} x={x} y={y} r={11} opacity={clamp(st * 4)} />);
  });

  const slabScale = 0.25 + 0.75 * slab;
  const slabCx = SLAB.x + SLAB.w / 2;
  const slabCy = SLAB.y + SLAB.h / 2;

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.02} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0.1} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.02} />
        </linearGradient>
        <linearGradient id={`${ID}-pi`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a94a6" />
          <stop offset="1" stopColor="#4a5260" />
        </linearGradient>
        <linearGradient id={`${ID}-tv`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN_HI} />
          <stop offset="1" stopColor={GREEN} />
        </linearGradient>
      </defs>

      {/* the road: one tick's path from seeing to moving */}
      <rect x={372} y={ROAD_Y - 66} width={652} height={132} rx={24} fill={`url(#${ID}-road)`} />
      <line x1={390} y1={ROAD_Y - 66} x2={1006} y2={ROAD_Y - 66} stroke={SOFT} strokeOpacity={0.3} strokeWidth={2.5} />
      <line x1={390} y1={ROAD_Y + 66} x2={1006} y2={ROAD_Y + 66} stroke={SOFT} strokeOpacity={0.3} strokeWidth={2.5} />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 380 + ((i * 42 + flow * 30) % 640);
        return <rect key={i} x={x} y={ROAD_Y - 1.5} width={18} height={3} rx={1.5} fill={SOFT} opacity={0.1} />;
      })}

      {/* inputs */}
      <CamTiles id={`${ID}-cm`} {...CAM_MAIN} view="main" cols={12} rows={8} tiles={TILES_MAIN} opacity={clamp(cams * 1.4)} />
      <CamTiles id={`${ID}-cw`} {...CAM_WRIST} view="wrist" cols={12} rows={8} tiles={TILES_WRIST} opacity={clamp(cams * 1.4 - 0.4)} />
      <Label x={CAM_MAIN.x + CAM_MAIN.w / 2} y={CAM_MAIN.y - 16} text="main view" size={22} color={BLUE_HI} opacity={clamp(cams * 1.4) * camName} />
      <Label x={CAM_WRIST.x + CAM_WRIST.w / 2} y={CAM_WRIST.y - 16} text="wrist view" size={22} color={BLUE_HI} opacity={clamp(cams * 1.4 - 0.4) * camName} />
      {WORD_POS.map((w, i) => (
        <WordPill key={i} x={w.x} y={w.y + (1 - stag(words, i, 6, 2)) * 10} text={w.t} size={WSIZE} opacity={stag(words, i, 6, 2) * (1 - stag(txt, Math.min(i, 4), 5, 3))} />
      ))}
      <Label x={211} y={366} text="an example" size={20} color={AMBER} italic weight={500} opacity={clamp(words * 2 - 1) * (1 - txt)} />

      {/* streams under the slab */}
      {parts}

      {/* the giant language model */}
      {slab > 0.001 && crack < 1 && (
        <g transform={`translate(${slabCx},${slabCy}) scale(${slabScale}) translate(${-slabCx},${-slabCy})`}>
          <Slab id={`${ID}-slab`} {...SLAB} glow={0.4 + 0.6 * work} work={flow * 3} crack={crack} opacity={clamp(slab * 2) * (1 - seg(crack, 0.75, 1))} />
          <g opacity={1 - clamp(crack * 5)}>
            <Label x={slabCx} y={slabCy - 10} text="giant" size={40} color="#eef2f8" weight={700} />
            <Label x={slabCx} y={slabCy + 32} text="language model" size={34} color="#eef2f8" weight={700} />
          </g>
        </g>
      )}

      {/* the compact action decoder */}
      <Decoder {...DEC} lit={clamp(dec - 1)} opacity={clamp(dec)} />
      <Label x={DEC.x + DEC.w / 2 + 6} y={DEC.y + DEC.h + 34} text="action decoder" size={24} color={GREEN} opacity={clamp(dec) * aside} />

      {/* the decoder memory */}
      {stripTokens}
      <Label x={SX + 160} y={ROAD_Y - 34} text="decoder memory" size={28} color={SOFT} opacity={memName} />
      <Label x={SX + 150} y={ROAD_Y + 48} text="token counts are a sketch" size={20} color={SOFT} italic weight={500} opacity={memName * (1 - final)} />
      {st > 0.5 && <Label x={stateX + 14} y={ROAD_Y + 48} text="state" size={22} color={PURPLE} opacity={clamp(st * 2 - 1) * (1 - final)} />}

      {/* the action chunk */}
      {chunk > 0.001 &&
        Array.from({ length: 12 }, (_, i) => {
          const p = stag(chunk, i, 12, 3);
          if (p <= 0) return null;
          const tx = CHUNK.x + i * CHUNK.pitch;
          const x = lerp(DEC.x + DEC.w / 2, tx, p);
          const y = lerp(DEC.y + 20, CHUNK.y, p);
          const lit = run > 0 ? clamp(run * 13 - i) : 0;
          return <MiniSlot key={i} x={x - CHUNK.w / 2 + CHUNK.w / 2} y={y} w={CHUNK.w} h={CHUNK.h} vals={ACTIONS[i]} fill={p} opacity={0.55 + 0.45 * Math.max(p > 0.99 && run === 0 ? 1 : 0, lit)} />;
        })}
      <Label x={CHUNK.x - 14} y={CHUNK.y + 20} anchor="end" text="action chunk: 12 moves" size={24} color={GREEN} opacity={clamp(chunk * 3 - 2) * aside} />

      {/* the robot and its clock ring */}
      <RobotArm id={`${ID}-arm`} base={BASE} gx={gx} gy={gy} plate={PLATE} />
      <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke={SOFT} strokeOpacity={0.14 * ringOn} strokeWidth={6} />
      {arcPath && !beatsOn && ringShow > 0 && <path d={arcPath} fill="none" stroke={ring > 1.01 && ring <= 8 ? RED : GREEN} strokeWidth={6} strokeLinecap="round" opacity={0.9} />}
      {beatsOn &&
        Array.from({ length: 32 }, (_, i) => {
          const a = -Math.PI / 2 + (i / 32) * Math.PI * 2;
          const on = clamp(beats * 32 - i);
          return <circle key={i} cx={RING.x + RING.r * Math.cos(a)} cy={RING.y + RING.r * Math.sin(a)} r={3 + 2.5 * on} fill={on > 0 ? GREEN : SOFT} opacity={0.25 + 0.75 * on} />;
        })}
      <Label x={1236} y={RING.y - RING.r - 22} anchor="end" text="one control tick" size={24} color={SOFT} opacity={ringOn * (1 - clamp(beats * 8))} />
      <Label x={1236} y={RING.y - RING.r - 22} anchor="end" text="32 policy updates a second" size={24} color={GREEN} opacity={clamp(beats * 8) * (1 - final) * beatLabel} />

      {/* time per tick, on one scale */}
      <g opacity={rows}>
        <Label x={60} y={ROW_PI + 10} anchor="start" text="π0.5" size={30} color={SLATE_HI} weight={700} opacity={piName} />
        {piW > 0 && <rect x={BAR_X} y={ROW_PI - 15} width={piW} height={30} rx={5} fill={`url(#${ID}-pi)`} stroke={SLATE_HI} strokeOpacity={0.6} />}
        {piBar > 0 && <Label x={BAR_X + piW + 12} y={ROW_PI + 11} anchor="start" text={`${fmt(PI_MS * piBar)} ms`} size={30} color="#e9eef6" weight={700} />}
        {TICKS.map((ms, k) => {
          const on = clamp(ticks * 7.6 - k);
          if (on <= 0) return null;
          const x = BAR_X + ms * PX_MS;
          return (
            <g key={k} opacity={on}>
              <line x1={x} y1={ROW_PI - 24} x2={x} y2={ROW_PI + 15} stroke={RED} strokeWidth={3} />
              <circle cx={x} cy={ROW_PI - 28 - (1 - on) * 10} r={6} fill={RED} />
            </g>
          );
        })}
        <Label x={BAR_X + PI_MS * PX_MS} y={ROW_PI + 48} anchor="end" text={nTicks === 1 ? '1 new tick arrives' : `${nTicks} new ticks arrive`} size={24} color="#ffb3bf" weight={700} opacity={clamp(ticks * 7.6) * tickLabel} />

        <Label x={60} y={ROW_TV + 10} anchor="start" text="TurboVLA" size={30} color={GREEN} weight={700} opacity={tvName} />
        {tvW > 0 && <rect x={BAR_X} y={ROW_TV - 15} width={tvW} height={30} rx={5} fill={`url(#${ID}-tv)`} />}
        {tvBar > 0 && <Label x={BAR_X + tvW + 12} y={ROW_TV + 11} anchor="start" text={`${fmt(TV_MS * tvBar)} ms`} size={30} color="#e9eef6" weight={700} />}
        <Label x={BAR_X + TV_MS * PX_MS + 165} y={ROW_TV + 9} anchor="start" text="policy time alone" size={22} color={SOFT} italic weight={500} opacity={alone * (1 - params)} />

        {/* parameters: areas to scale; memory: lengths to scale */}
        <Label x={SQ_X + 20} y={ROW_PI - 46} text="parameters" size={22} color={SOFT} opacity={params} />
        <Label x={SQ_X - 22} y={ROW_TV + 8} anchor="end" text="base setup" size={22} color={SOFT} italic weight={500} opacity={baseSetup} />
        {params > 0 && (
          <g>
            <rect x={SQ_X - (SQ_MAX * params) / 2} y={ROW_PI - (SQ_MAX * params) / 2} width={SQ_MAX * params} height={SQ_MAX * params} rx={4} fill={SLATE} stroke={SLATE_HI} strokeWidth={2} />
            <Label x={SQ_X + 36} y={ROW_PI + 10} anchor="start" text="3.4B" size={28} color={SLATE_HI} weight={700} opacity={params} />
            {(() => {
              const side = SQ_MAX * Math.sqrt(0.2 / 3.4) * params;
              return <rect x={SQ_X - side / 2} y={ROW_TV - side / 2} width={side} height={side} rx={2} fill={GREEN} />;
            })()}
            <Label x={SQ_X + 36} y={ROW_TV + 10} anchor="start" text="≈0.2B" size={28} color={GREEN} weight={700} opacity={params} />
          </g>
        )}
        <Label x={MEM_X + 112} y={ROW_PI - 46} text="memory" size={22} color={SOFT} opacity={mem * (1 - card)} />
        <Label x={MEM_X + 112} y={ROW_PI - 46} text="memory on an RTX 4090" size={22} color={SOFT} opacity={card} />
        {mem > 0 && (
          <g>
            <rect x={MEM_X} y={ROW_PI - 13} width={7.7 * PX_GIB * mem} height={26} rx={4} fill={`url(#${ID}-pi)`} />
            <Label x={MEM_X + 7.7 * PX_GIB * mem + 10} y={ROW_PI + 10} anchor="start" text="7.7 GiB" size={28} color={SLATE_HI} weight={700} opacity={mem} />
            <rect x={MEM_X} y={ROW_TV - 13} width={0.9 * PX_GIB * mem} height={26} rx={4} fill={GREEN} />
            <Label x={MEM_X + 0.9 * PX_GIB * mem + 10} y={ROW_TV + 10} anchor="start" text="0.9 GiB" size={28} color={GREEN} weight={700} opacity={mem} />
          </g>
        )}
      </g>

      {/* the clean ending: one tick, twice the essentials */}
      <g opacity={final}>
        <Label x={360} y={470} text="31.2 ms" size={76} color={GREEN} weight={700} />
        <Label x={360} y={512} text="policy time per chunk" size={28} color={SOFT} />
        <Label x={880} y={470} text="32" size={76} color={GREEN} weight={700} />
        <Label x={880} y={512} text="times a second" size={28} color={SOFT} />
      </g>
    </g>
  );
}
export const vizScene = () => scene;
