// Long Context, chapter 5: one right triangle of attention, every token looking at every earlier one. Its
// bottom edge is the cache (192 KiB a token, teal). It grows from 8K to 1M tokens: the edge 128 times longer,
// the area 16,384 times bigger; each new token reads the whole edge; a window or a hybrid shortens it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  CastDefs,
  DANGER,
  DANGER_LIT,
  DIM,
  Dial,
  HAND,
  HAND_LIT,
  HAND_PALE,
  K,
  K_LIT,
  Label,
  RIGHT,
  RIGHT_LIT,
  SINK,
  SINK_LIT,
  SOFT,
  TILE_LIT,
  clamp01,
  lerp,
  linePath,
  mono,
  smooth,
  stag,
  wedgePath,
  Block,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'explained-long-context-5';

// ── the arithmetic ─────────────────────────────────────────────────────────
const KIB_PER_TOKEN = (2 * 8 * 128 * 2 * 48) / 1024; // 192
const N8K = 8192;
const N128K = 131072;
const N1M = 1048576;
const GIB = (n: number) => (n * KIB_PER_TOKEN) / (1024 * 1024); // 1.5, 24, 192
const GB_1M = (GIB(N1M) * 1073741824) / 1e9; // 206.2
const MI355X_GB = 288;

// ── layout: the triangle grows down and right from its top vertex ──────────
const TX = 110;
const TY = 120;
const W = 640;
const H = 330;
const BOT = TY + H;
const CONTAINER_W = (W * MI355X_GB) / GB_1M; // 894: 288 GB on the scale where 206 GB is the full edge

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const triIn = tl.channel('triIn', 0);
  const model = tl.channel('model', 0);
  const slab = tl.channel('slab', 0);
  const kib = tl.channel('kib', 0);
  const ctxOn = tl.channel('ctxOn', 0);
  const ctx = tl.channel('ctx', 13); // log2 of the context length
  const rows = tl.channel('rows', 0);
  const chip = tl.channel('chip', 0);
  const memTxt = tl.channel('memTxt', 0);
  const sweep = tl.channel('sweep', 0);
  const workTxt = tl.channel('workTxt', 0);
  const sq = tl.channel('sq', 0);
  const x128 = tl.channel('x128', 0);
  const area = tl.channel('area', 0);
  const dollars = tl.channel('dollars', 0);
  const reads = tl.channel('reads', 0);
  const gpu = tl.channel('gpu', 0);
  const perSecond = tl.channel('perSecond', 0);
  const win = tl.channel('win', 0);
  const sinks = tl.channel('sinks', 0);
  const dropped = tl.channel('dropped', 0);
  const hyb = tl.channel('hyb', 0);
  const state = tl.channel('state', 0);
  const fin = tl.channel('fin', 0);
  const icons = tl.channel('icons', 0);
  const roads = tl.channel('roads', 0);
  const sub = tl.channel('sub', 0);
  const hdr = tl.channel('hdr', 0);
  const workOn = tl.channel('workOn', 0);
  const c128 = tl.channel('c128', 0);
  const gib4 = tl.channel('gib4', 0);
  const full = tl.channel('full', 0);
  const awTxt = tl.channel('awTxt', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the triangle at 8K; one slab is one token's cache: 48 layers, 192 KiB
  tl.tween(triIn, 1, { at: 0, dur: 1.2, ease: ease.move });
  tl.tween(model, 1, { at: voice.on(0, 'reference') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(slab, 1, { at: voice.on(0, 'forty') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(kib, 1, { at: voice.on(0, 'hundred') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ctxOn, 1, { at: voice.on(0, 'eight') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sub, 1, { at: voice.on(0, 'eight') - 0.1, dur: 0.5, ease: ease.enter });

  // line 1: 1.5 GiB, 24 GiB, 192 GiB; one accelerator holds 288 GB
  tl.tween(model, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(slab, 0, { at: voice.at(1), dur: 0.8, ease: ease.move });
  tl.tween(kib, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(sub, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(hdr, 1, { at: voice.at(1) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(memTxt, 1, { at: voice.on(1, '1.5') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ctx, 17, { at: voice.on(1, '24') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(memTxt, 2, { at: voice.on(1, '24') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ctx, 20, { at: voice.on(1, '192') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(memTxt, 3, { at: voice.on(1, '192') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(chip, 1, { at: voice.on(1, 'accelerator') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(chip, 2, { at: voice.on(1, '288') - 0.1, dur: 0.6, ease: ease.enter });

  // line 2: every token attends to every earlier one; work grows with the square
  tl.tween(workTxt, 1, { at: voice.on(2, 'every') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 1, { at: voice.on(2, 'every') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(awTxt, 1, { at: voice.on(2, 'attention') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sq, 1, { at: voice.on(2, 'square') - 0.1, dur: 0.6, ease: ease.pop });

  // line 3: x128 longer, x16,384 more work
  const s3 = voice.at(3);
  tl.tween(memTxt, 0, { at: s3, dur: 0.5, ease: ease.move });
  tl.tween(hdr, 0, { at: s3, dur: 0.5, ease: ease.move });
  tl.tween(chip, 0, { at: s3, dur: 0.5, ease: ease.move });
  tl.tween(workTxt, 0, { at: s3, dur: 0.5, ease: ease.move });
  tl.tween(x128, 1, { at: voice.on(3, 'one') - 0.1, dur: 1.4, ease: ease.draw });
  tl.tween(sq, 0, { at: voice.on(3, 'attention') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(workOn, 1, { at: voice.on(3, 'attention') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(area, 1, { at: voice.on(3, 'sixteen') - 0.1, dur: voice.after(3, 'times#2') - voice.on(3, 'sixteen'), ease: ease.move });
  tl.tween(dollars, 1, { at: voice.on(3, 'minutes') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: decoding reads the whole cache for every token; at the MI355X's 8 TB/s about 39 a second
  const s4 = voice.at(4);
  tl.tween(dollars, 0, { at: s4, dur: 0.5, ease: ease.move });
  tl.tween(c128, 1, { at: s4, dur: 0.9, ease: ease.move });
  tl.tween(gib4, 1, { at: voice.on(4, '192') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sweep, 3, { at: voice.on(4, 'each') - 0.1, dur: 3.6, ease: ease.linear });
  tl.tween(reads, 1, { at: voice.on(4, 'each') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gpu, 1, { at: voice.on(4, "accelerator's") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sweep, 6, { at: voice.on(4, "accelerator's") - 0.1, dur: 3.2, ease: ease.linear });
  tl.tween(perSecond, 1, { at: voice.on(4, 'thirty') - 0.1, dur: 0.6, ease: ease.pop });

  // line 5: a sliding window: the bar goes flat; the rest is dropped
  const s5 = voice.at(5);
  tl.tween(x128, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(area, 0, { at: s5, dur: 0.6, ease: ease.move });
  tl.tween(workOn, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(awTxt, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(reads, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(gib4, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(gpu, 0, { at: s5, dur: 0.5, ease: ease.move });
  tl.tween(full, 1, { at: s5 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(win, 1, { at: voice.on(5, 'sliding') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(sinks, 1, { at: voice.on(5, 'sinks') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dropped, 1, { at: voice.on(5, 'dropped') - 0.1, dur: 0.8, ease: ease.move });

  // line 6: the hybrid divides the line by eight
  const s6 = voice.at(6);
  tl.tween(win, 0, { at: s6, dur: 0.8, ease: ease.move });
  tl.tween(sinks, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(dropped, 0, { at: s6, dur: 0.8, ease: ease.move });
  tl.tween(perSecond, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(full, 0, { at: s6, dur: 0.5, ease: ease.move });
  tl.tween(hyb, 1, { at: voice.on(6, 'divides') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(state, 1, { at: voice.on(6, 'fixed') - 0.1, dur: 0.6, ease: ease.pop });

  // line 7: four small pictures of the story, and two roads
  const s7 = voice.at(7);
  tl.tween(fin, 1, { at: s7, dur: 1.0, ease: ease.move });
  tl.tween(icons, 1, { at: voice.on(7, 'stretched') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(icons, 2, { at: voice.on(7, 'sinks') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(icons, 3, { at: voice.on(7, 'middle') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(icons, 4, { at: voice.on(7, 'bill') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(roads, 1, { at: voice.on(7, 'Hybrids') - 0.1, dur: 1.0, ease: ease.draw });

  return {
    tl, life, triIn, model, slab, kib, ctxOn, ctx, rows, chip, memTxt, sweep, workTxt, sq, x128, area, dollars, reads,
    gpu, perSecond, win, sinks, dropped, hyb, state, fin, icons, roads, sub, hdr, workOn, c128, gib4, full, awTxt,
  };
}
const scene = buildScene();

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

/** a small clock icon, a gold block, a U, a growing bar: the four pieces of the story */
function Icon({ k, x, y, op, lit }: { k: number; x: number; y: number; op: number; lit: number }) {
  if (op <= 0.001) return null;
  const sc = 1.05 + 0.25 * smooth(lit);
  return (
    <g opacity={op * (0.3 + 0.7 * lit)} transform={`translate(${x} ${y}) scale(${sc})`}>
      {k === 0 && (
        <Dial id={ID} cx={0} cy={0} r={62} glow={0.4} ticks={12}>
          <path d={wedgePath(0, 0, 56, 0, 1.14)} fill={RIGHT} opacity={0.35} />
          <line x1={0} y1={0} x2={56 * Math.sin(0.8)} y2={-56 * Math.cos(0.8)} stroke={HAND_PALE} strokeWidth={5} strokeLinecap="round" />
        </Dial>
      )}
      {k === 1 && (
        <g>
          <circle cx={0} cy={0} r={80} fill={`url(#${ID}-goldglow)`} opacity={0.6} />
          <Block id={ID} x={-44} y={-34} w={88} h={68} gold />
        </g>
      )}
      {k === 2 && (
        <g>
          <path d="M-64,-44 C-50,30 50,30 64,-44" fill="none" stroke={HAND_LIT} strokeWidth={6} strokeLinecap="round" />
          <path d="M-30,6 C-14,22 14,22 30,6 L30,-14 L-30,-14 Z" fill={DANGER} opacity={0.45} />
        </g>
      )}
      {k === 3 && (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={-60 + i * 26} y={40 - (i + 1) * 16} width={20} height={(i + 1) * 16} rx={3} fill={K} opacity={0.5 + i * 0.1} />
          ))}
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const triIn = s.get(scene.triIn);
  const model = s.get(scene.model);
  const slab = s.get(scene.slab);
  const kib = s.get(scene.kib);
  const ctxOn = s.get(scene.ctxOn);
  const ctx = s.get(scene.ctx);
  const rows = s.get(scene.rows);
  const chip = s.get(scene.chip);
  const memTxt = s.get(scene.memTxt);
  const sweep = s.get(scene.sweep);
  const workTxt = s.get(scene.workTxt);
  const sq = s.get(scene.sq);
  const x128 = s.get(scene.x128);
  const area = s.get(scene.area);
  const dollars = s.get(scene.dollars);
  const reads = s.get(scene.reads);
  const gpu = s.get(scene.gpu);
  const perSecond = s.get(scene.perSecond);
  const win = s.get(scene.win);
  const sinks = s.get(scene.sinks);
  const dropped = s.get(scene.dropped);
  const hyb = s.get(scene.hyb);
  const state = s.get(scene.state);
  const fin = s.get(scene.fin);
  const icons = s.get(scene.icons);
  const roads = s.get(scene.roads);
  const subOp = s.get(scene.sub);
  const hdr = s.get(scene.hdr);
  const workOn = s.get(scene.workOn);
  const c128 = smooth(s.get(scene.c128));
  const gib4 = s.get(scene.gib4);
  const full = s.get(scene.full);
  const awTxt = s.get(scene.awTxt);
  const time = life * voice.duration;

  const n = Math.pow(2, ctx);
  const fn = smooth(fin);
  const mainOp = (1 - fn) * triIn;
  const grow = smooth(triIn);
  // the triangle always fills its frame; older, shorter contexts show as nested outlines at the top vertex
  const tri = (f: number) => `M${TX},${TY}L${TX},${TY + H * f}L${TX + W * f},${TY + H * f}Z`;
  const ghost8 = N8K / n;
  const ghost128 = N128K / n;
  const slabW = (W * 1) / Math.max(1, n / 256); // one drawn slab stands for 256 tokens
  const wu = smooth(win);
  const hu = smooth(hyb);
  const cacheLen = W * lerp(lerp(1, 6 / W, wu), 1 / 8, hu);
  const cacheX0 = lerp(TX, TX + W - 6, wu * (1 - hu));
  const rowsU = clamp01(rows);
  // area grows from the 8K speck to the whole triangle while the counter runs 1 -> 16,384
  const au = smooth(area);
  const areaF = Math.pow(128, au - 1);
  const counter = Math.round(Math.pow(128, 2 * au));
  const sweepU = sweep % 1;
  const sweeping = sweep > 0.001 && sweep < 5.999;

  // the magnified slab: 48 layers
  const su = smooth(slab);
  const slabFrom = { x: TX + W * 0.5, y: BOT, w: 14, h: 18 };
  const slabTo = { x: 820, y: 160, w: 90, h: 250 };
  const sx = lerp(slabFrom.x, slabTo.x, su);
  const sy = lerp(slabFrom.y, slabTo.y, su);
  const sw = lerp(slabFrom.w, slabTo.w, su);
  const sh = lerp(slabFrom.h, slabTo.h, su);

  const MEM = [
    { text: '8,192 → 1.5 GiB', f: 1 },
    { text: '131,072 → 24 GiB', f: 1 },
    { text: '1,048,576 → 192 GiB', f: 1 },
  ];
  // where each context's cache edge sits now
  const edgeY = (frac: number) => TY + H * frac;

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <pattern id={`${ID}-hatch`} width={12} height={12} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1={0} y1={0} x2={0} y2={12} stroke={DANGER_LIT} strokeWidth={3} opacity={0.55} />
        </pattern>
        <linearGradient id={`${ID}-tri`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#24507e" />
          <stop offset="1" stopColor="#0f2a47" />
        </linearGradient>
        <linearGradient id={`${ID}-teal`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={K_LIT} />
          <stop offset="1" stopColor="#16786d" />
        </linearGradient>
      </defs>

      {mainOp > 0.001 && (
        <g opacity={mainOp}>
          {/* the triangle */}
          <path d={tri(grow)} fill={`url(#${ID}-tri)`} opacity={0.55} />
          {/* rows filled top to bottom as each token attends to all earlier ones */}
          {rowsU > 0.001 && (
            <g>
              <clipPath id={`${ID}-rows`}>
                <rect x={TX} y={TY} width={W} height={H * rowsU} />
              </clipPath>
              <path d={tri(1)} fill={HAND} opacity={0.55} clipPath={`url(#${ID}-rows)`} />
              {rowsU < 0.999 && <line x1={TX} y1={TY + H * rowsU} x2={TX + W * rowsU} y2={TY + H * rowsU} stroke={HAND_PALE} strokeWidth={4} strokeLinecap="round" />}
            </g>
          )}
          {/* faint row texture */}
          {Array.from({ length: 22 }, (_, i) => {
            const f = (i + 1) / 23;
            return <line key={i} x1={TX} y1={TY + H * f} x2={TX + W * f * grow} y2={TY + H * f} stroke={HAND_PALE} strokeOpacity={0.08} strokeWidth={1} />;
          })}
          <path d={tri(grow)} fill="none" stroke={HAND_LIT} strokeWidth={3} strokeLinejoin="round" />
          {/* ghosts of the shorter contexts */}
          {ghost128 < 0.999 && ghost128 > 0.004 && (
            <g opacity={memTxt >= 2 ? clamp01(memTxt - 1) : 0}>
              <path d={tri(ghost128)} fill={K} fillOpacity={0.45} stroke={K_LIT} strokeWidth={2.5} strokeDasharray="7 6" />
              <Label x={TX - 12} y={TY + H * ghost128 + 4} text="128K" size={24} color={K_LIT} anchor="end" family={mono} opacity={clamp01((0.6 - ghost128) * 4)} />
            </g>
          )}
          {ghost8 < 0.999 && (
            <g opacity={clamp01(memTxt)}>
              <path d={tri(Math.max(ghost8, 0.004))} fill={K_LIT} fillOpacity={0.6} stroke={K_LIT} strokeWidth={2.5} strokeDasharray={ghost8 > 0.05 ? '7 6' : undefined} />
              <Label x={TX - 12} y={TY + Math.min(H * ghost8, 26) - 2} text="8K" size={24} color={K_LIT} anchor="end" family={mono} opacity={clamp01((0.6 - ghost8) * 4) * (1 - clamp01(x128 * 2))} />
            </g>
          )}
          {/* the 16,384x area, growing from the 8K speck */}
          {(area > 0.001 || workOn > 0.001) && (
            <g opacity={Math.max(clamp01(area * 4), workOn)}>
              <path d={tri(areaF)} fill={SINK} opacity={0.35} />
              <path d={tri(areaF)} fill="none" stroke={SINK_LIT} strokeWidth={3} />
            </g>
          )}
          {/* sliding window: a thin band along the diagonal; everything left of it dropped */}
          {wu > 0.001 && (
            <g>
              <path d={tri(1)} fill={`url(#${ID}-hatch)`} opacity={smooth(dropped) * (1 - hu)} />
              <line x1={TX} y1={TY} x2={TX + W} y2={BOT} stroke={K_LIT} strokeWidth={6} strokeLinecap="round" opacity={wu} />
            </g>
          )}
          {sinks > 0.001 && <line x1={TX + 2} y1={TY} x2={TX + 2} y2={BOT} stroke={SINK_LIT} strokeWidth={5} opacity={sinks} />}

          {/* the cache: one slab per token along the bottom edge */}
          {(() => {
            const els = [];
            const y = edgeY(1) + 6;
            if (slabW >= 4 && wu < 0.01 && hu < 0.01) {
              const count = Math.ceil(W / slabW);
              for (let i = 0; i < count; i++) {
                const x = TX + i * slabW;
                const op = stag(grow, i, count, 10);
                if (op <= 0.001) continue;
                const lifted = Math.abs(x + slabW / 2 - slabFrom.x) < slabW / 2 && su > 0.001;
                els.push(<rect key={i} x={x + 1} y={y} width={slabW - 2} height={18} rx={3} fill={`url(#${ID}-teal)`} opacity={(lifted ? 0.3 : 1) * op} />);
              }
            } else {
              els.push(<rect key="ghost" x={TX} y={y} width={W} height={18} rx={4} fill="none" stroke={K} strokeOpacity={0.5 * (wu + hu > 0.01 ? 1 : 0)} strokeWidth={2} strokeDasharray="6 6" />);
              els.push(<rect key="bar" x={cacheX0} y={y} width={Math.max(4, cacheLen)} height={18} rx={4} fill={`url(#${ID}-teal)`} />);
              // what the bar was at 128K and at 8K, on the same scale
              const past = clamp01(memTxt) * (1 - Math.max(wu, hu));
              if (past > 0.001 && ghost128 < 0.999) els.push(<rect key="was128" x={TX} y={y} width={W * ghost128} height={18} rx={3} fill={HAND_PALE} opacity={0.55 * past} />);
              if (past > 0.001) els.push(<rect key="was8" x={TX} y={y} width={Math.max(3, W * ghost8)} height={18} rx={2} fill="#ffffff" opacity={0.85 * past} />);
            }
            return els;
          })()}
          {sweeping && (
            <g>
              <rect x={TX + W * sweepU - 30} y={BOT + 2} width={60} height={26} rx={10} fill={K_LIT} opacity={0.55 * Math.sin(Math.PI * sweepU)} />
              <circle cx={TX + W * sweepU} cy={BOT + 15} r={9} fill="#ffffff" opacity={0.9 * Math.sin(Math.PI * sweepU)} />
            </g>
          )}
          <Label x={TX + W + 18} y={BOT + 22} text="cache" size={28} color={K_LIT} anchor="start" opacity={grow * (1 - clamp01(chip)) * (1 - clamp01(x128 * 3)) * (1 - wu) * (1 - hu)} />

          {/* the accelerator's memory, on the same scale as the cache edge */}
          {chip > 0.001 && (
            <g opacity={clamp01(chip)}>
              <rect x={TX - 3} y={BOT + 1} width={CONTAINER_W * smooth(clamp01(chip)) + 6} height={28} rx={7} fill="none" stroke={SOFT} strokeWidth={2.5} />
              <Label x={TX + CONTAINER_W} y={BOT - 16} text="MI355X: 288 GB" size={30} color={SOFT} anchor="end" opacity={clamp01(chip - 1)} />
              <Label x={TX + W - 8} y={BOT + 58} text="cache: 206 GB" size={24} color={K_LIT} anchor="end" family={mono} opacity={clamp01(chip - 1)} />
              <Label x={TX + CONTAINER_W - 6} y={BOT + 58} text="82 GB left" size={24} color={RIGHT_LIT} anchor="end" opacity={clamp01(chip - 1)} />
            </g>
          )}

          {/* inside the triangle */}
          <Label x={TX + 30} y={384} text="grows ∝ length²" size={36} color={SOFT} anchor="start" opacity={sq} />
          {(area > 0.001 || workOn > 0.001) && (
            <g opacity={Math.max(clamp01(area * 4), workOn)}>
              <Label x={TX + 30} y={396} text={`×${fmt(counter)}`} size={64} color={SINK_LIT} anchor="start" family={mono} weight={700} />
              <Label x={TX + 30} y={432} text="128 × 128 = 16,384" size={24} color={DIM} anchor="start" family={mono} opacity={clamp01(area * 2 - 1) * (1 - c128)} />
            </g>
          )}
          {x128 > 0.001 && (
            <g opacity={clamp01(x128 * 2)}>
              <g opacity={1 - c128}>
              <circle cx={TX + 3} cy={TY + 3} r={14} fill="none" stroke={K_LIT} strokeWidth={2.5} />
              <Label x={TX + 24} y={TY + 8} text="8K" size={24} color={K_LIT} anchor="start" family={mono} />
              <line x1={TX + 3} y1={BOT + 38} x2={TX + 3 + (W - 3) * smooth(x128)} y2={BOT + 38} stroke={K_LIT} strokeWidth={3} />
              <path d={`M${TX + 3 + (W - 3) * smooth(x128)},${BOT + 38}l-12,-7v14z`} fill={K_LIT} />
              </g>
              {/* in line 4 the label moves inside the triangle, under the work it caused */}
              <Label x={lerp(TX + W + 18, TX + 30, c128)} y={lerp(BOT + 22, 434, c128)} text="context ×128" size={lerp(32, 26, c128)} color={K_LIT} anchor="start" opacity={clamp01(x128 * 2 - 1)} />
            </g>
          )}
          {wu > 0.001 && (
            <g opacity={wu}>
              <Label x={TX + W * 0.62} y={TY + H * 0.48} text="example window: 8,192 tokens" size={26} color={K_LIT} anchor="start" />
              <Label x={TX + 20} y={BOT - 56} text="dropped: out of reach" size={32} color={DANGER_LIT} anchor="start" opacity={smooth(dropped)} />
              <Label x={TX + 22} y={TY + 70} text="sinks kept" size={26} color={SINK_LIT} anchor="start" opacity={sinks} />
            </g>
          )}
        </g>
      )}

      <Label x={TX + 30} y={330} text="attention work" size={28} color={awTxt > workOn + 0.01 && area < 0.01 ? SOFT : SINK_LIT} anchor="start" opacity={awTxt * (1 - fn)} />

      {/* the magnified slab (line 0) */}
      {su > 0.001 && fn < 0.999 && (
        <g opacity={clamp01(su * 2) * (1 - fn)}>
          <rect x={sx} y={sy} width={sw} height={sh} rx={6} fill={`url(#${ID}-teal)`} />
          {su > 0.5 &&
            Array.from({ length: 48 }, (_, i) => (
              <line key={i} x1={sx + 6} y1={sy + 6 + (i * (sh - 12)) / 47} x2={sx + sw - 6} y2={sy + 6 + (i * (sh - 12)) / 47} stroke="#0b3b35" strokeWidth={1.6} opacity={(su - 0.5) * 2} />
            ))}
          <Label x={sx + sw + 22} y={sy + 40} text="one token's cache" size={28} color={K_LIT} anchor="start" opacity={su} />
          <Label x={sx + sw + 22} y={sy + 82} text="48 layers" size={28} color={SOFT} anchor="start" opacity={su} />
          <Label x={sx + sw + 22} y={sy + 116} text="8 KV heads · 128" size={24} color={DIM} anchor="start" opacity={su} />
          <Label x={sx + sw + 22} y={sy + 196} text="192 KiB" size={48} color={K_LIT} anchor="start" family={mono} weight={700} opacity={kib} />
          <Label x={sx + sw + 22} y={sy + 232} text="2×8×128×2×48 bytes" size={22} color={DIM} anchor="start" family={mono} opacity={kib} />
        </g>
      )}

      {/* screen-space numbers */}
      <Label x={640} y={70} text="example model from the hybrid book" size={28} color={DIM} weight={500} opacity={model * (1 - fn)} />
      {ctxOn > 0.001 && (
        <g opacity={ctxOn * (1 - fn) * (1 - wu * 0) }>
          <Label x={1180} y={132} text={`${fmt(n)} tokens`} size={40} color={SOFT} anchor="end" family={mono} weight={700} opacity={1 - su} />
          <Label x={1180} y={168} text="context, from 8K to 1M" size={24} color={DIM} anchor="end" weight={500} opacity={(1 - su) * subOp} />
        </g>
      )}
      <Label x={1180} y={178} text="192 KiB a token, all 48 layers" size={24} color={DIM} anchor="end" family={mono} weight={600} opacity={hdr * (1 - fn)} />
      {memTxt > 0.001 && (
        <g opacity={1 - fn}>
          {MEM.map((m, i) => (
            <Label key={m.text} x={1180} y={224 + i * 46} text={m.text} size={i === 2 ? 30 : 26} color={i === 2 ? K_LIT : SOFT} anchor="end" family={mono} weight={i === 2 ? 700 : 600} opacity={clamp01(memTxt - i)} />
          ))}
        </g>
      )}
      <Label x={640} y={70} text="every token looks at every earlier token" size={30} color={SOFT} opacity={workTxt} />
      <Label x={640} y={70} text="million-token prompts: minutes and dollars" size={30} color={SINK_LIT} opacity={dollars} />

      {/* decoding (line 4) */}
      {(reads > 0.001 || gpu > 0.001 || perSecond > 0.001) && (
        <g opacity={1 - fn}>
          <Label x={640} y={70} text="each new token reads the whole cache" size={30} color={SOFT} opacity={reads} />
          <Label x={TX + W / 2} y={BOT + 66} text="192 GiB = 206 GB, every token" size={26} color={K_LIT} family={mono} opacity={gib4} />
          {gpu > 0.001 && (
            <g opacity={gpu}>
              <rect x={940} y={190} width={140} height={140} rx={14} fill="#1b2433" stroke={TILE_LIT} strokeWidth={2.5} />
              <rect x={970} y={220} width={80} height={80} rx={8} fill="#2a3a52" stroke={HAND_LIT} strokeWidth={2} opacity={0.6 + 0.4 * Math.sin(time * 6)} />
              {Array.from({ length: 5 }, (_, i) => (
                <g key={i}>
                  <line x1={955 + i * 27} y1={182} x2={955 + i * 27} y2={190} stroke={TILE_LIT} strokeWidth={3} />
                  <line x1={955 + i * 27} y1={330} x2={955 + i * 27} y2={338} stroke={TILE_LIT} strokeWidth={3} />
                </g>
              ))}
              <Label x={1010} y={376} text="MI355X: 8 TB/s at its peak" size={28} color={SOFT} />
            </g>
          )}
          {perSecond > 0.001 && (
            <g opacity={clamp01(perSecond)}>
              <Label x={1010} y={398} text="full attention at 1M: 192 GiB" size={24} color={DIM} family={mono} opacity={full} />
              <Label x={1010} y={512} text="at best: only the cache is counted" size={24} color={DIM} weight={500} />
              <Label x={1010} y={440} text="≈39 tokens a second" size={40} color={SINK_LIT} weight={800} />
            </g>
          )}
          <Label x={885} y={476} text="8 TB/s ÷ 206 GB" size={24} color={DIM} anchor="start" family={mono} opacity={Math.max(gpu, clamp01(perSecond))} />
          <Label x={1078} y={476} text="≈ 39" size={24} color={DIM} anchor="start" family={mono} opacity={clamp01(perSecond)} />
        </g>
      )}

      {/* sliding window numbers (line 5) */}
      {wu > 0.001 && hu < 0.999 && (
        <g opacity={wu * (1 - hu) * (1 - fn)}>
          <Label x={1180} y={200} text="flat at any length" size={28} color={SOFT} anchor="end" />
          <Label x={1180} y={236} text="the cache stops growing" size={26} color={K_LIT} anchor="end" weight={600} />
        </g>
      )}

      {/* hybrid (line 6) */}
      {hu > 0.001 && (
        <g opacity={1 - fn}>
          <Label x={640} y={70} text="hybrid: 1 layer in 8 keeps full attention" size={30} color={SOFT} opacity={hu} />
          <Label x={TX} y={BOT + 60} text="24 GiB" size={30} color={K_LIT} anchor="start" family={mono} weight={700} opacity={hu} />
          <Label x={TX + W + 14} y={BOT + 22} text="192 GiB" size={26} color={DIM} anchor="start" family={mono} opacity={hu} />
          <Label x={1180} y={200} text="192 GiB ÷ 8 = 24 GiB at 1M" size={28} color={K_LIT} anchor="end" family={mono} weight={700} opacity={hu} />
          {state > 0.001 && (
            <g opacity={clamp01(state)}>
              <rect x={960} y={270} width={100} height={100} rx={12} fill={`url(#${ID}-teal)`} opacity={0.8} />
              <rect x={960} y={270} width={100} height={100} rx={12} fill="none" stroke={K_LIT} strokeWidth={3} />
              <Label x={1010} y={410} text="the rest: a fixed-size state" size={26} color={SOFT} />
            </g>
          )}
        </g>
      )}

      {/* line 7: the story in four pictures, then two roads */}
      {fn > 0.001 && (
        <g opacity={fn}>
          {[
            { x: 230, t: 'a stretched ruler' },
            { x: 503, t: 'sinks you keep' },
            { x: 777, t: 'a middle that rots' },
            { x: 1050, t: 'a bill that grows' },
          ].map((ic, k) => {
            const op = clamp01(icons - k);
            return (
              <g key={ic.t}>
                {/* all four wait as faint shapes, and each lights up on its words */}
                <Icon k={k} x={ic.x} y={206} op={1} lit={op} />
                <Label x={ic.x} y={330} text={ic.t} size={28} color={SOFT} opacity={op} />
              </g>
            );
          })}
          {/* the hybrid's numbers from line 6 stay up through the summary */}
          <Label x={640} y={66} text="192 GiB ÷ 8 = 24 GiB at 1M" size={26} color={K_LIT} family={mono} weight={700} opacity={0.85} />
          {roads > 0.001 && (
            <g opacity={clamp01(roads * 2)}>
              <path d={linePath([[640, 352], [640, 384]])} fill="none" stroke={DIM} strokeWidth={3} />
              <path d={`M640,384 C640,412 420,404 380,${lerp(384, 422, smooth(roads))}`} fill="none" stroke={K_LIT} strokeWidth={4} strokeLinecap="round" />
              <path d={`M640,384 C640,412 860,404 900,${lerp(384, 422, smooth(roads))}`} fill="none" stroke={HAND_LIT} strokeWidth={4} strokeLinecap="round" />
              <Label x={370} y={460} text="hybrid: one way out" size={30} color={K_LIT} opacity={smooth(roads)} />
              <Label x={910} y={460} text="Llama 3: dense, 128K, base 500,000" size={26} color={HAND_PALE} opacity={smooth(roads)} />
            </g>
          )}
        </g>
      )}
      {/* a soft breathing rim on the triangle keeps the stage alive */}
      <path d={tri(grow)} fill="none" stroke={HAND_PALE} strokeWidth={8} strokeOpacity={0.08 + 0.06 * Math.sin(time * 1.3)} opacity={mainOp} />
    </g>
  );
}
export const vizScene = () => scene;
