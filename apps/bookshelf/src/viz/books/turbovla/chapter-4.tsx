// Skip the Giant Model, chapter 4: one scatter of latency against success, one dot per policy; the dots spread by speed, swell by size, grow memory halos, and the TurboVLA dot opens into its four suite scores, loses them without language, and ends alone beside a fenced-off gap.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { AMBER, AMBER_HI, GREEN, GREEN_HI, Label, RED, SLATE, SLATE_HI, SOFT, WordPill, clamp, lerp, mix, pillW, stag } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'turbovla-4';

// Table 1: latency ms, average success, params B, VRAM GiB (one RTX 4090, batch size one)
interface Policy { name: string; ms: number; ok: number; p: number; gib: number }
const POLICIES: Policy[] = [
  { name: 'Diffusion Policy', ms: 924.8, ok: 72.4, p: 0.3, gib: 1.1 },
  { name: 'OpenVLA', ms: 202.9, ok: 76.5, p: 7.5, gib: 14.9 },
  { name: 'π0', ms: 219.2, ok: 94.2, p: 3.2, gib: 7.2 },
  { name: 'π0.5', ms: 238.8, ok: 96.9, p: 3.4, gib: 7.7 },
  { name: 'OpenVLA-OFT', ms: 112.2, ok: 97.1, p: 7.7, gib: 15.7 },
  { name: 'DDVLA', ms: 60.8, ok: 96.4, p: 7.5, gib: 14.5 },
  { name: 'SmolVLA', ms: 212.7, ok: 87.3, p: 0.5, gib: 1.4 },
  { name: 'VLA-Adapter', ms: 87.3, ok: 97.3, p: 1.5, gib: 4.3 },
  { name: 'CogVLA', ms: 115.5, ok: 97.4, p: 8.3, gib: 16.1 },
  { name: 'VLA-JEPA', ms: 108.7, ok: 97.2, p: 2.8, gib: 5.3 },
  { name: 'Evo-1', ms: 137.2, ok: 94.8, p: 0.8, gib: 1.7 },
  { name: 'TurboVLA', ms: 31.2, ok: 97.6, p: 0.2, gib: 0.9 },
];
const TV = 11;
const PI = 3;
const COG = 8;
const DIFF = 0;

// plot frame
const PX0 = 176;
const PX1 = 1010;
const MS_MAX = 300; // x axis cut here; Diffusion Policy is pinned past the cut
const PY0 = 456; // 70%
const PY1 = 92; // 100%
const xOf = (ms: number) => (ms > MS_MAX ? PX1 + 58 : PX0 + (ms / MS_MAX) * (PX1 - PX0));
const yOf = (ok: number) => PY0 - ((ok - 70) / 30) * (PY0 - PY1);
const COL_X = 470;
const rOf = (p: number) => 12 * Math.sqrt(p);
const ringW = (g: number) => 1.2 + 0.6 * g;

// the four suites (Table 1) and without language (Table 3)
const SUITES = [
  { name: 'Spatial', full: 97.0, bare: 87.4 },
  { name: 'Object', full: 100.0, bare: 99.8 },
  { name: 'Goal', full: 98.2, bare: 8.6 },
  { name: 'Long', full: 95.2, bare: 78.0 },
];
const B_BASE = 440;
const B_PX = 2.9; // pixels per percentage point, from zero
const B_X = (i: number) => 380 + i * 164;
const B_W = 124;
const INSTR = ['pick', 'up', 'the', 'black', 'bowl', '…'];
const INSTR_X = (() => {
  const ws = INSTR.map((w) => pillW(w, 22));
  const total = ws.reduce((a, b) => a + b, 0) + (INSTR.length - 1) * 8;
  let x = 640 - total / 2;
  return ws.map((w) => {
    const c = x + w / 2;
    x += w + 8;
    return c;
  });
})();

// the recipe, orbiting the dot
const DOT_C = { x: 640, y: 270 };
const RECIPE = [
  { text: 'semantic instructions', x: 640, y: 120, anchor: 'middle' as const, word: 'semantic' },
  { text: '6 fusion layers, both ways', x: 760, y: 280, anchor: 'start' as const, word: 'six' },
  { text: '12-step chunks', x: 640, y: 440, anchor: 'middle' as const, word: 'twelve-step' },
  { text: 'masked loss', x: 520, y: 280, anchor: 'end' as const, word: 'masked' },
];
const END_C = { x: 440, y: 270 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: one column by success, then spread by latency
  const col = tl.channel('col', 0);
  const spread = tl.channel('spread', 0);
  const card = tl.channel('card', 0);
  tl.tween(col, 1, { at: voice.on(0, 'success'), dur: 1.0, ease: ease.linear });
  tl.tween(spread, 1, { at: voice.on(0, 'runs'), dur: 1.6, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(0, 'same') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(card, 0, { at: voice.on(1, 'turbo') - 0.05, dur: 0.5, ease: ease.linear });

  // line 1: TurboVLA's crosshair; π0.5 named; the rest dim
  const focus = tl.channel('focus', 0);
  const crossX = tl.channel('crossX', 0);
  const crossY = tl.channel('crossY', 0);
  tl.tween(focus, 1, { at: voice.on(1, 'turbo') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(crossX, 1, { at: voice.on(1, 'thirty') - 0.05, dur: 0.7, ease: ease.draw });
  tl.tween(crossY, 1, { at: voice.on(1, 'ninety') - 0.05, dur: 0.7, ease: ease.draw });

  // line 2: size = parameters
  const size = tl.channel('size', 0);
  const sizeKey = tl.channel('sizeKey', 0);
  tl.tween(focus, 0, { at: voice.on(2, 'point size') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(size, 1, { at: voice.on(2, 'point size') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(sizeKey, 1, { at: voice.on(2, 'point size') - 0.05, dur: 0.5, ease: ease.enter });
  const tvSmall = tl.channel('tvSmall', 0);
  tl.tween(tvSmall, 1, { at: voice.on(2, 'two hundred') - 0.05, dur: 0.5, ease: ease.enter });

  // line 3: memory halos
  const halo = tl.channel('halo', 0);
  const memTag = tl.channel('memTag', 0);
  tl.tween(halo, 1, { at: voice.on(3, 'memory halo') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(memTag, 1, { at: voice.on(3, 'nine') - 0.05, dur: 0.5, ease: ease.enter });

  // line 4: the plot leaves, TurboVLA opens into four bars
  const plot = tl.channel('plot', 1);
  const open = tl.channel('open', 0);
  const suites = tl.channel('suites', 0);
  tl.tween(plot, 0, { at: voice.at(4) - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(open, 1, { at: voice.at(4) - 0.1, dur: 1.1, ease: ease.move });
  const avgOn = tl.channel('avgOn', 0);
  tl.tween(avgOn, 1, { at: voice.on(4, 'average') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(suites, 1, { at: voice.on(4, 'ninety') - 0.05, dur: voice.after(4, 'long-horizon') - voice.on(4, 'ninety'), ease: ease.linear });

  // line 5: no language
  const instr = tl.channel('instr', 0);
  const lid = tl.channel('lid', 0);
  const slump = tl.channel('slump', 0);
  const avgDrop = tl.channel('avgDrop', 0);
  const goalTag = tl.channel('goalTag', 0);
  tl.tween(instr, 1, { at: voice.on(5, 'language-free') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lid, 1, { at: voice.on(5, 'removing') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(slump, 1, { at: voice.on(5, 'drops') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(avgDrop, 1, { at: voice.on(5, 'drops') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(goalTag, 1, { at: voice.on(5, 'goal') - 0.05, dur: 0.5, ease: ease.enter });
  const skips = tl.channel('skips', 0);
  tl.tween(skips, 1, { at: voice.on(6, 'copies') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(skips, 0, { at: voice.on(7, 'fast') - 0.3, dur: 0.5, ease: ease.linear });

  // line 6: fold back into the dot; the recipe orbits it
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: voice.on(6, 'semantic') - 0.6, dur: 0.8, ease: ease.move });
  const recipe = RECIPE.map((r, i) => {
    const c = tl.channel(`recipe${i}`, 0);
    tl.tween(c, 1, { at: voice.on(6, r.word) - 0.05, dur: 0.5, ease: ease.enter });
    tl.tween(c, 0, { at: voice.on(7, 'fast') - 0.3, dur: 0.5, ease: ease.linear });
    return c;
  });
  const orbit = tl.channel('orbit', 0);
  tl.tween(orbit, 3, { at: voice.at(6) - 0.1, dur: voice.duration - voice.at(6), ease: ease.linear });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(6, 'semantic') - 0.3, dur: 0.9, ease: ease.enter });
  tl.tween(ring, 0, { at: voice.on(7, 'fast') - 0.3, dur: 0.5, ease: ease.linear });

  // line 7: fast, compact, follows the instruction; planning stays outside
  const endMove = tl.channel('endMove', 0);
  const words = ['fast', 'compact', 'language-conditioned'].map((w, i) => {
    const c = tl.channel(`word${i}`, 0);
    tl.tween(c, 1, { at: voice.on(7, w) - 0.05, dur: 0.5, ease: ease.enter });
    return c;
  });
  const fence = tl.channel('fence', 0);
  const notClaim = tl.channel('notClaim', 0);
  tl.tween(endMove, 1, { at: voice.on(7, 'fast') - 0.35, dur: 1.0, ease: ease.move });
  tl.tween(fence, 1, { at: voice.on(7, 'high-level') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(notClaim, 1, { at: voice.on(7, 'outside') - 0.05, dur: 0.5, ease: ease.enter });

  return { tl, ring, life, col, spread, card, focus, crossX, crossY, size, sizeKey, tvSmall, halo, memTag, plot, open, suites, instr, lid, slump, avgDrop, goalTag, fold, recipe, orbit, endMove, words, fence, notClaim, avgOn, skips };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = (c: Parameters<typeof s.get>[0]) => s.get(c) as number;
  const life = g(scene.life);
  const col = g(scene.col);
  const spread = g(scene.spread);
  const card = g(scene.card);
  const focus = g(scene.focus);
  const crossX = g(scene.crossX);
  const crossY = g(scene.crossY);
  const size = g(scene.size);
  const sizeKey = g(scene.sizeKey);
  const tvSmall = g(scene.tvSmall);
  const halo = g(scene.halo);
  const memTag = g(scene.memTag);
  const plot = g(scene.plot);
  const open = g(scene.open);
  const suites = g(scene.suites);
  const instr = g(scene.instr);
  const lid = g(scene.lid);
  const slump = g(scene.slump);
  const avgDrop = g(scene.avgDrop);
  const goalTag = g(scene.goalTag);
  const fold = g(scene.fold);
  const recipe = scene.recipe.map((c) => g(c));
  const orbit = g(scene.orbit);
  const ring = g(scene.ring);
  const endMove = g(scene.endMove);
  const words = scene.words.map((c) => g(c));
  const fence = g(scene.fence);
  const notClaim = g(scene.notClaim);
  const avgOn = g(scene.avgOn);
  const skips = g(scene.skips);

  const drift = (i: number) => 1.6 * Math.sin(life * 0.9 + i * 1.7);
  const tvPos = { x: xOf(POLICIES[TV].ms), y: yOf(POLICIES[TV].ok) };

  // ── the dots ──
  const dots = plot > 0.001 && col > 0.001
    ? POLICIES.map((p, i) => {
        const x = lerp(COL_X, xOf(p.ms), spread) + drift(i) * 0.6;
        const y = yOf(p.ok) + drift(i + 3) * 0.5;
        const r = lerp(9, rOf(p.p), size);
        const isTV = i === TV;
        const isPI = i === PI;
        const dim = isTV || isPI ? 1 : 1 - 0.7 * focus;
        const fill = isTV ? GREEN : isPI ? SLATE : '#9fb0c8';
        const appear = stag(col, i, 12, 4);
        if (isTV && open > 0) return null;
        return (
          <g key={i} opacity={appear * dim * plot}>
            {halo > 0 && <circle cx={x} cy={y} r={r + 4 + ringW(p.gib) / 2} fill="none" stroke={isTV ? GREEN_HI : isPI ? SLATE_HI : '#c3cfdf'} strokeOpacity={0.55} strokeWidth={ringW(p.gib) * halo} />}
            <circle cx={x} cy={y} r={r} fill={fill} fillOpacity={isTV || isPI ? 0.95 : 0.45} stroke={isTV ? GREEN_HI : isPI ? SLATE_HI : '#c3cfdf'} strokeWidth={2} />
            {isTV && <circle cx={x} cy={y} r={r + 10 + 3 * Math.sin(life * 2.4)} fill={GREEN} opacity={0.15} />}
          </g>
        );
      })
    : null;

  const piPos = { x: xOf(POLICIES[PI].ms), y: yOf(POLICIES[PI].ok) };
  const cogPos = { x: xOf(POLICIES[COG].ms), y: yOf(POLICIES[COG].ok) };

  // ── the four bars ──
  const barTop = (i: number) => {
    const v = lerp(SUITES[i].full, SUITES[i].bare, slump);
    return v * stag(suites, i, 4, 1.4);
  };
  const avg = lerp(97.6, 68.5, avgDrop);
  const barsOp = open * (1 - fold);

  // where the single dot is
  const dotX = fold > 0 ? lerp(640, DOT_C.x, fold) : lerp(tvPos.x, 640, open);
  const dotY = fold > 0 ? lerp(B_BASE, DOT_C.y, fold) : lerp(tvPos.y, B_BASE, open);
  const ex = lerp(dotX, END_C.x, endMove);
  const ey = lerp(dotY, END_C.y, endMove);
  const dotR = lerp(lerp(rOf(0.2), 16, open), 56, fold) * (1 - barsOp * 0.9) + 64 * endMove;

  return (
    <g>
      {/* axes, arriving with the dots */}
      {plot > 0.001 && col > 0.001 && (
        <g opacity={plot * clamp(col * 2)}>
          <line x1={PX0} y1={PY0 + 14} x2={PX0} y2={PY1 - 10} stroke={SOFT} strokeOpacity={0.55} strokeWidth={2} />
          {[70, 80, 90, 100].map((v) => (
            <g key={v}>
              <line x1={PX0 - 6} y1={yOf(v)} x2={PX0} y2={yOf(v)} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
              <line x1={PX0} y1={yOf(v)} x2={PX1} y2={yOf(v)} stroke={SOFT} strokeOpacity={0.07} strokeWidth={1.5} />
              <Label x={PX0 - 12} y={yOf(v) + 7} anchor="end" text={`${v}%`} size={20} color={SOFT} weight={500} opacity={v === 100 ? 1 - crossY : 1 - focus * 0.4} />
            </g>
          ))}
          <Label x={PX0 - 12} y={PY1 - 26} anchor="start" text="success ↑" size={22} color={SOFT} />
          <g opacity={spread}>
            <line x1={PX0} y1={PY0 + 14} x2={PX1 + 14} y2={PY0 + 14} stroke={SOFT} strokeOpacity={0.55} strokeWidth={2} />
            {[0, 100, 200, 300].map((ms) => (
              <g key={ms}>
                <line x1={xOf(ms)} y1={PY0 + 14} x2={xOf(ms)} y2={PY0 + 20} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
                <Label x={xOf(ms)} y={PY0 + 42} text={`${ms}`} size={20} color={SOFT} weight={500} opacity={1 - crossX * (ms === 0 ? 1 : 0)} />
              </g>
            ))}
            <path d={`M${PX1 + 22},${PY0 + 6} l8,16 M${PX1 + 30},${PY0 + 6} l8,16`} stroke={SOFT} strokeWidth={2} />
            <Label x={PX1 + 60} y={PY0 + 42} text="ms →" size={20} color={SOFT} weight={500} />
            {/* Diffusion Policy, past the cut */}
            <Label x={xOf(924.8)} y={yOf(72.4) - 24} text="924.8 ms" size={22} color="#c3cfdf" opacity={1 - focus * 0.7} />
          </g>
        </g>
      )}
      {dots}

      {/* line 0 words */}
      <Label x={COL_X + 40} y={250} anchor="start" text="success alone:" size={26} color={SOFT} opacity={col * (1 - spread)} />
      <Label x={COL_X + 40} y={282} anchor="start" text="nearly all look the same" size={26} color={SOFT} opacity={col * (1 - spread)} />
      <g opacity={card * plot}>
        <Label x={PX0 + 70} y={300} anchor="start" text="one RTX 4090 · batch size one" size={24} color={SOFT} />
        <Label x={PX0 + 70} y={334} anchor="start" text="left = faster · up = better" size={24} color={SOFT} />
      </g>

      {/* line 1: crosshair and names */}
      {plot > 0.001 && (
        <g opacity={plot}>
          {crossX > 0 && <line x1={tvPos.x} y1={tvPos.y} x2={tvPos.x} y2={lerp(tvPos.y, PY0 + 14, crossX)} stroke={GREEN} strokeWidth={2.5} strokeDasharray="6 5" />}
          {crossY > 0 && <line x1={tvPos.x} y1={tvPos.y} x2={lerp(tvPos.x, PX0, crossY)} y2={tvPos.y} stroke={GREEN} strokeWidth={2.5} strokeDasharray="6 5" />}
          <Label x={tvPos.x} y={PY0 + 44} text="31.2 ms" size={26} color={GREEN} weight={700} opacity={clamp(crossX * 2) * (1 - halo * 0)} />
          <Label x={PX0 - 12} y={tvPos.y + 8} anchor="end" text="97.6%" size={24} color={GREEN} weight={700} opacity={clamp(crossY * 2)} />
          <line x1={tvPos.x + 8} y1={tvPos.y + 12} x2={tvPos.x + 22} y2={tvPos.y + 58} stroke={GREEN} strokeWidth={2} opacity={clamp(focus * 2 + size * 2)} />
          <Label x={tvPos.x + 14} y={tvPos.y + 84} anchor="start" text="TurboVLA" size={28} color={GREEN} weight={700} opacity={clamp(focus * 2 + size * 2)} />
          <Label x={tvPos.x + 14} y={tvPos.y + 114} anchor="start" text={`${tvSmall > 0.5 ? '0.2B, base setup' : ''}${memTag > 0.5 ? ' · 0.9 GiB' : ''}`} size={24} color={GREEN} weight={700} opacity={tvSmall} />
          <Label x={piPos.x} y={piPos.y - 30 - lerp(0, rOf(3.4) - 9, size) - (halo * ringW(7.7))} text={size > 0.5 ? (memTag > 0.5 ? 'π0.5 · 3.4B · 7.7 GiB' : 'π0.5 · 3.4B') : 'π0.5 · 238.8 ms · 96.9%'} size={24} color={SLATE_HI} weight={700} opacity={focus > 0 ? clamp(focus * 2) : clamp(size * 2)} />
          <Label x={cogPos.x + 10} y={cogPos.y - 30 - lerp(0, rOf(8.3) - 9, size) - halo * ringW(16.1) * 0.6} text="CogVLA · 8.3B" size={22} color="#c3cfdf" opacity={sizeKey} />
          <g opacity={sizeKey}>
            <Label x={PX0 + 110} y={300} anchor="start" text="dot size = parameters" size={26} color={SOFT} />
            <Label x={PX0 + 110} y={336} anchor="start" text="ring = memory" size={26} color={SOFT} opacity={halo} />
          </g>
        </g>
      )}

      {/* line 4, 5: the four suite bars */}
      {barsOp > 0.001 && (
        <g opacity={barsOp}>
          <line x1={B_X(0) - 80} y1={B_BASE} x2={B_X(3) + 80} y2={B_BASE} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          {SUITES.map((su, i) => {
            const v = barTop(i);
            const h = v * B_PX * open;
            const x = lerp(640, B_X(i), open);
            const ghost = slump > 0;
            const isGoal = i === 2;
            return (
              <g key={i}>
                {ghost && <rect x={x - B_W / 2} y={B_BASE - su.full * B_PX} width={B_W} height={su.full * B_PX} rx={6} fill="none" stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="6 5" />}
                <rect x={x - B_W / 2} y={B_BASE - h} width={B_W} height={h} rx={6} fill={mix(GREEN, isGoal ? RED : '#2a8f68', slump * (isGoal ? 1 : 0.6))} />
                <rect x={x - B_W / 2 + 7} y={B_BASE - h + 5} width={B_W * 0.22} height={Math.max(0, h - 10)} rx={4} fill="#fff" opacity={0.14} />
                <Label x={x} y={B_BASE - su.full * B_PX * stag(suites, i, 4, 1.4) - 14} text={su.full === 100 ? '100' : su.full.toFixed(1)} size={30} color="#eef2f8" weight={700} opacity={clamp(stag(suites, i, 4, 1.4) * 3) * (1 - clamp(lid * 2))} />
                <Label x={x} y={B_BASE + 34} text={su.name} size={26} color={SOFT} opacity={clamp(stag(suites, i, 4, 1.4) * 3)} />
              </g>
            );
          })}
          {/* the average: 97.6 until the bars have dropped, then 68.5 */}
          {avgOn > 0.001 && (
            <g opacity={avgOn}>
              <line x1={B_X(0) - 80} y1={B_BASE - avg * B_PX} x2={B_X(3) + 80} y2={B_BASE - avg * B_PX} stroke={avgDrop > 0 ? RED : GREEN_HI} strokeWidth={2.5} strokeDasharray="10 6" />
              <Label x={B_X(3) + 90} y={B_BASE - avg * B_PX + 8} anchor="start" text="average 97.6" size={26} color={GREEN_HI} weight={700} opacity={1 - clamp(avgDrop * 5)} />
              <Label x={B_X(3) + 90} y={B_BASE - avg * B_PX + 8} anchor="start" text="average 68.5" size={26} color={RED} weight={700} opacity={clamp((avgDrop - 0.8) * 5)} />
            </g>
          )}
          <Label x={B_X(0) - B_W / 2 - 10} y={B_BASE - SUITES[0].full * B_PX + 8} anchor="end" text="with language" size={22} color={SOFT} italic weight={500} opacity={clamp(slump * 2)} />
          <g opacity={goalTag}>
            <Label x={B_X(2)} y={B_BASE - 8.6 * B_PX - 16} text="8.6" size={34} color={RED} weight={700} />
            <Label x={B_X(2)} y={B_BASE - 8.6 * B_PX - 84} text="same scene," size={22} color={SOFT} />
            <Label x={B_X(2)} y={B_BASE - 8.6 * B_PX - 58} text="different goal" size={22} color={SOFT} />
          </g>
        </g>
      )}

      {/* the instruction, and the lid that takes it away */}
      {instr > 0.001 && barsOp > 0.001 && (
        <g opacity={instr * barsOp}>
          {INSTR.map((w, i) => (
            <WordPill key={i} x={INSTR_X[i]} y={62} text={w} size={22} opacity={1 - clamp(lid * 1.5)} />
          ))}
          {lid > 0 && (
            <g transform={`translate(0, ${(1 - lid) * -60})`} opacity={clamp(lid * 2)}>
              <rect x={INSTR_X[0] - 60} y={40} width={INSTR_X[INSTR.length - 1] - INSTR_X[0] + 120} height={46} rx={12} fill="#1a1f2b" stroke={RED} strokeWidth={2.5} />
              <Label x={640} y={72} text="no language" size={26} color={RED} weight={700} />
            </g>
          )}
        </g>
      )}

      {/* the dot itself, once it leaves the plot */}
      {open > 0.001 && (
        <g opacity={clamp(1 - barsOp * 1.2 + fold)}>
          <circle cx={ex} cy={ey} r={dotR + 18 + 4 * Math.sin(life * 2)} fill={GREEN} opacity={0.14} />
          <circle cx={ex} cy={ey} r={dotR} fill={GREEN} stroke={GREEN_HI} strokeWidth={3} />
          <Label x={ex} y={ey + 9} text="TurboVLA" size={dotR > 64 ? 26 : 22} color="#0b2a1e" weight={800} opacity={fold > 0.5 && dotR > 40 ? 1 : 0} />
        </g>
      )}

      {/* the orbit the recipe rides on */}
      {ring > 0.001 && (
        <g opacity={ring}>
          <ellipse cx={DOT_C.x} cy={DOT_C.y} rx={190 * ring} ry={118 * ring} fill="none" stroke={GREEN} strokeOpacity={0.35} strokeWidth={2.5} strokeDasharray="4 14" strokeDashoffset={-orbit * 300} />
          <ellipse cx={DOT_C.x} cy={DOT_C.y} rx={110 * ring} ry={86 * ring} fill={GREEN} opacity={0.05} />
        </g>
      )}

      {/* the recipe */}
      {RECIPE.map((r, i) => {
        const o = recipe[i];
        if (o <= 0.001) return null;
        const wob = Math.sin(orbit * Math.PI * 2 + i * 1.57) * 4;
        const lx = r.anchor === 'start' ? r.x - 14 : r.anchor === 'end' ? r.x + 14 : r.x;
        const ly = r.anchor === 'middle' ? (r.y < DOT_C.y ? r.y + 14 : r.y - 30) : r.y - 8;
        return (
          <g key={i} opacity={o}>
            <line x1={DOT_C.x} y1={DOT_C.y} x2={lerp(DOT_C.x, lx, 0.8)} y2={lerp(DOT_C.y, ly, 0.8)} stroke={GREEN} strokeOpacity={0.45} strokeWidth={2} />
            <Label x={r.x} y={r.y + wob} anchor={r.anchor} text={r.text} size={30} color={i === 0 ? AMBER_HI : SOFT} />
          </g>
        );
      })}

      <Label x={RECIPE[3].x} y={RECIPE[3].y + 34} anchor="end" text="skips padded steps" size={24} color={SOFT} opacity={skips} />

      {/* the end: three words, and the fenced-off gap */}
      <Label x={END_C.x} y={END_C.y - 166} text="fast" size={44} color={GREEN_HI} weight={700} opacity={words[0]} />
      <Label x={END_C.x} y={END_C.y + 196} text="compact" size={44} color={GREEN_HI} weight={700} opacity={words[1]} />
      <Label x={END_C.x - 154} y={END_C.y - 2} anchor="end" text="follows the" size={34} color={AMBER} weight={700} opacity={words[2]} />
      <Label x={END_C.x - 154} y={END_C.y + 38} anchor="end" text="instruction" size={34} color={AMBER} weight={700} opacity={words[2]} />
      {fence > 0.001 && (
        <g>
          <rect x={780} y={150} width={420} height={240} rx={22} fill="none" stroke={SOFT} strokeOpacity={0.75} strokeWidth={3} strokeDasharray="12 9" opacity={fence} />
          <Label x={990} y={262} text="open-ended" size={36} color={SOFT} opacity={fence} />
          <Label x={990} y={306} text="planning" size={36} color={SOFT} opacity={fence} />
          <Label x={990} y={432} text="not part of the claim" size={30} color={SOFT} opacity={notClaim} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
