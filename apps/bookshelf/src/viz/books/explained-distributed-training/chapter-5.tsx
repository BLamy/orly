// Distributed Training, chapter 5: eight experts on eight devices; tokens cross between them, and one favoured expert makes everyone wait.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CEIL,
  CEIL_LIT,
  CHUNK,
  DIM,
  EXPERT,
  GRADS,
  INK,
  MOMENTS_LIT,
  PANEL_FILL,
  PANEL_LINE,
  RIGHT,
  SOFT,
  TOKEN,
  Txt,
  WEIGHTS,
  WEIGHTS_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-training-5';

// ── the numbers ──────────────────────────────────────────────────────────
const D = 4096;
const EMBED = 32000 * D;
const ATTN = 4 * D * D;
const FFN = 8 * D * D;
const LAYERS = 32;
const DENSE = EMBED + LAYERS * (ATTN + FFN); // 6.57 B
const MOE_TOTAL = EMBED + LAYERS * (ATTN + 8 * FFN); // 36.6 B
const MOE_ACTIVE = EMBED + LAYERS * (ATTN + 2 * FFN); // 10.9 B
const RATIO = MOE_ACTIVE / DENSE; // 1.65
if ((MOE_TOTAL / 1e9).toFixed(1) !== '36.6' || (MOE_ACTIVE / 1e9).toFixed(1) !== '10.9' || RATIO.toFixed(2) !== '1.65') throw new Error('expert sizes drifted');
const TOKENS = 4096;
const EACH_WAY = TOKENS * 2 * D * 2; // bytes: 67 MB
const PER_STEP = EACH_WAY * 2 * LAYERS * 2; // 8.6 GB
if (Math.round(EACH_WAY / 1e6) !== 67 || (PER_STEP / 1e9).toFixed(1) !== '8.6') throw new Error('all-to-all bill drifted');
const ASSIGN = TOKENS * 2; // 8,192
const FAIR = ASSIGN / 8; // 1,024
// the toy's load per expert: expert 2 favoured; the other seven are a sketch that sums to the rest
const LOAD_FAV = [830, 790, 2723, 760, 740, 810, 800, 739];
// favouritism turned down: the worst expert at 1.21 × the mean; again a sketch for the others
const LOAD_FIX = [1010, 980, 1240, 990, 970, 1000, 1005, 997];
if (LOAD_FAV.reduce((a, b) => a + b, 0) !== ASSIGN || LOAD_FIX.reduce((a, b) => a + b, 0) !== ASSIGN) throw new Error('loads must add to 8,192');
if ((2723 / FAIR).toFixed(1) !== '2.7' || (1240 / FAIR).toFixed(1) !== '1.2') throw new Error('load ratios drifted');

// ── layout ───────────────────────────────────────────────────────────────
const DX = (i: number) => 125 + i * 147;
const DEV_Y = 432;
const DEV_W = 128;
const DEV_H = 150;
const BOX_Y = 408; // expert box centre
const HOME_Y = 484; // where a device's tokens sit
const BAR_BASE = DEV_Y - DEV_H / 2 - 4; // 353
const BAR_PX = 250 / 2723;
const ROUTER = { x: 640, y: 236 };

// tokens: two per device, each routed to two experts (made-up routing for the picture)
const rand = mulberry32(5);
const TOK = Array.from({ length: 16 }, (_, t) => {
  const home = t % 8;
  let a = Math.floor(rand() * 8);
  while (a === home) a = Math.floor(rand() * 8);
  let b = Math.floor(rand() * 8);
  while (b === home || b === a) b = Math.floor(rand() * 8);
  return { home, to: [a, b], phase: rand() };
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const turn = tl.channel('turn', 0);
  const ff = tl.channel('ff', 0);
  const ffLbl = tl.channel('ffLbl', 0);
  const split = tl.channel('split', 0);
  const router = tl.channel('router', 0);
  const routerDef = tl.channel('routerDef', 0);
  const one = tl.channel('one', 0);
  const twoLbl = tl.channel('twoLbl', 0);
  const devices = tl.channel('devices', 0);
  const title = tl.channel('title', 0);
  const pbars = tl.channel('pbars', [0, 0, 0]);
  const ratio = tl.channel('ratio', 0);
  const home = tl.channel('home', 0);
  const burst = tl.channel('burst', 0);
  const a2a = tl.channel('a2a', 0);
  const a2aLbl = tl.channel('a2aLbl', 0);
  const stream = tl.channel('stream', 0);
  const streamOn = tl.channel('streamOn', 0);
  const chain = tl.channel('chain', [0, 0, 0, 0]);
  const perLayer = tl.channel('perLayer', 0);
  const cols = tl.channel('cols', [0, 0]);
  const load = tl.channel('load', 0);
  const toy = tl.channel('toy', 0);
  const fav = tl.channel('fav', 0);
  const wait = tl.channel('wait', 0);
  const ruler = tl.channel('ruler', 0);
  const cap = tl.channel('cap', 0);
  const drops = tl.channel('drops', 0);
  const dropLbl = tl.channel('dropLbl', 0);
  const homeDots = tl.channel('homeDots', 0);
  const assignLbl = tl.channel('assignLbl', 0);
  const waitLbl = tl.channel('waitLbl', 0);
  const aux = tl.channel('aux', 0);
  const fix = tl.channel('fix', 0);
  const worst = tl.channel('worst', 0);
  const bills = tl.channel('bills', [0, 0, 0, 0, 0]);

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: one feed-forward block becomes eight experts; a router sends each token to two
  tl.tween(ff, 1, { at: 0.05, dur: 0.8, ease: ease.enter });
  tl.tween(ffLbl, 1, { at: voice.on(0, 'feed-forward'), dur: 0.5, ease: ease.enter });
  tl.tween(ffLbl, 0, { at: voice.on(0, 'replace'), dur: 0.4, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(0, 'eight experts') - 0.3, dur: 1.3, ease: ease.move });
  tl.tween(router, 1, { at: voice.on(0, 'router'), dur: 0.5, ease: ease.pop });
  tl.tween(routerDef, 1, { at: voice.on(0, 'router'), dur: 0.5, ease: ease.enter });
  tl.tween(one, 1, { at: voice.on(0, 'send each token'), dur: voice.after(0, 'two of them') - voice.on(0, 'send each token') + 0.4, ease: ease.linear });
  tl.tween(twoLbl, 1, { at: voice.on(0, 'two of them'), dur: 0.5, ease: ease.enter });
  tl.tween(devices, 1, { at: voice.on(0, 'eight devices') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(title, 1, { at: voice.on(0, 'expert parallelism'), dur: 0.5, ease: ease.enter });

  // line 1: 36.6 B in total, 10.9 B touched, 1.65 × the dense compute
  const l1 = voice.at(1);
  tl.tween(routerDef, 0, { at: l1, dur: 0.4, ease: ease.move });
  tl.tween(twoLbl, 0, { at: l1, dur: 0.4, ease: ease.move });
  tl.tween(title, 0, { at: l1, dur: 0.4, ease: ease.move });
  tl.tween(one, 2, { at: l1, dur: 0.4, ease: ease.move });
  tl.tween(router, 0, { at: l1, dur: 0.4, ease: ease.move });
  tl.tween(pbars, [1, 0, 0], { at: l1, dur: 0.8, ease: ease.move });
  tl.tween(pbars, [1, 1, 0], { at: voice.on(1, 'thirty six'), dur: 1.0, ease: ease.move });
  tl.tween(pbars, [1, 1, 1], { at: voice.on(1, 'eleven'), dur: 0.8, ease: ease.move });
  tl.tween(ratio, 1, { at: voice.on(1, 'one and two-thirds'), dur: 0.8, ease: ease.draw });

  // line 2: the batch travels; attention at home; out to two experts and back; all-to-all twice
  const l2 = voice.at(2);
  tl.tween(pbars, [0, 0, 0], { at: l2 + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(ratio, 0, { at: l2 + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(router, 1, { at: l2 + 0.9, dur: 0.6, ease: ease.enter });
  tl.tween(home, 1, { at: voice.on(2, 'Each token'), dur: 0.5, ease: ease.enter });
  tl.tween(homeDots, 1, { at: voice.on(2, 'Each token'), dur: 0.5, ease: ease.enter });
  tl.tween(burst, 1, { at: voice.on(2, 'attention'), dur: 0.9, ease: ease.linear });
  tl.tween(home, 2, { at: voice.on(2, 'ships its'), dur: 1.4, ease: ease.move });
  tl.tween(home, 3, { at: voice.on(2, 'ships the result'), dur: 1.2, ease: ease.move });
  tl.tween(a2a, 1, { at: voice.on(2, 'all-to-all') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(a2a, 2, { at: voice.on(2, 'twice'), dur: 1.0, ease: ease.linear });
  tl.tween(a2aLbl, 1, { at: voice.on(2, 'all-to-all') - 0.1, dur: 0.5, ease: ease.enter });

  // line 3: the bill, term by term; the stream keeps flowing
  const l3 = voice.at(3);
  tl.tween(router, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(a2aLbl, 0, { at: l3 + 0.5, dur: 0.5, ease: ease.move });
  tl.tween(streamOn, 1, { at: l3, dur: 0.8, ease: ease.enter });
  tl.tween(homeDots, 0, { at: l3, dur: 0.8, ease: ease.move });
  tl.tween(stream, 7, { at: l3, dur: voice.at(4) - l3 + 0.6, ease: ease.linear });
  tl.tween(chain, [1, 0, 0, 0], { at: voice.on(3, 'four thousand'), dur: 0.5, ease: ease.enter });
  tl.tween(chain, [1, 1, 0, 0], { at: voice.on(3, 'times two'), dur: 0.5, ease: ease.enter });
  tl.tween(chain, [1, 1, 1, 0], { at: voice.on(3, 'hidden size'), dur: 0.5, ease: ease.enter });
  tl.tween(chain, [1, 1, 1, 1], { at: voice.on(3, 'sixty seven'), dur: 0.5, ease: ease.pop });
  tl.tween(perLayer, 1, { at: voice.on(3, 'same back'), dur: 0.5, ease: ease.enter });
  tl.tween(cols, [1, 0], { at: voice.on(3, 'per layer'), dur: 1.0, ease: ease.move });
  tl.tween(cols, [1, 1], { at: voice.on(3, 'backward pass'), dur: 1.2, ease: ease.move });

  // line 4: one expert is favoured: 2,723 against a fair 1,024
  const l4 = voice.at(4);
  tl.tween(streamOn, 0, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(chain, [0, 0, 0, 0], { at: l4 + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(perLayer, 0, { at: l4 + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(cols, [0, 0], { at: l4 + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(load, 1, { at: voice.on(4, 'favor'), dur: 1.0, ease: ease.move });
  tl.tween(toy, 1, { at: voice.on(4, 'head start') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(assignLbl, 1, { at: voice.on(4, 'assignments'), dur: 0.5, ease: ease.enter });
  tl.tween(assignLbl, 0, { at: voice.at(5) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(fav, 1, { at: voice.on(4, 'twenty seven'), dur: 1.2, ease: ease.move });

  // line 5: everyone waits 2.7 ×; a full expert drops tokens
  tl.tween(wait, 1, { at: voice.on(5, 'Everyone waits'), dur: 1.0, ease: ease.move });
  tl.tween(waitLbl, 1, { at: voice.on(5, 'Everyone waits'), dur: 0.5, ease: ease.enter });
  tl.tween(waitLbl, 0, { at: voice.on(6, 'turning'), dur: 0.5, ease: ease.move });
  tl.tween(ruler, 1, { at: voice.on(5, 'two point seven'), dur: 0.6, ease: ease.enter });
  tl.tween(cap, 1, { at: voice.on(5, 'full expert') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(drops, 1, { at: voice.on(5, 'drops'), dur: 1.8, ease: ease.linear });
  tl.tween(dropLbl, 1, { at: voice.on(5, 'drops'), dur: 0.5, ease: ease.enter });
  tl.tween(dropLbl, 0, { at: voice.on(6, 'auxiliary loss') - 0.2, dur: 0.4, ease: ease.move });

  // line 6: the auxiliary loss; favouritism turned down; worst at 1.2 ×
  tl.tween(ruler, 0, { at: voice.on(6, 'turning'), dur: 0.5, ease: ease.move });
  tl.tween(cap, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(aux, 1, { at: voice.on(6, 'auxiliary loss'), dur: 0.6, ease: ease.enter });
  tl.tween(fix, 1, { at: voice.on(6, 'turning'), dur: 2.0, ease: ease.move });
  tl.tween(worst, 1, { at: voice.on(6, 'one point two'), dur: 0.5, ease: ease.pop });

  // line 7: the five bills
  const l7 = voice.at(7);
  tl.tween(load, 0, { at: l7, dur: 0.8, ease: ease.move });
  tl.tween(aux, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(worst, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(toy, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(bills, [1, 0, 0, 0, 0], { at: voice.on(7, 'data parallelism'), dur: 0.6, ease: ease.enter });
  tl.tween(bills, [1, 1, 0, 0, 0], { at: voice.on(7, 'tensor'), dur: 0.6, ease: ease.enter });
  tl.tween(bills, [1, 1, 1, 0, 0], { at: voice.on(7, 'pipeline'), dur: 0.6, ease: ease.enter });
  tl.tween(bills, [1, 1, 1, 1, 0], { at: voice.on(7, 'zero redundancy'), dur: 0.6, ease: ease.enter });
  tl.tween(bills, [1, 1, 1, 1, 1], { at: voice.on(7, 'experts ship'), dur: 0.6, ease: ease.enter });
  tl.tween(streamOn, 0.3, { at: l7 + 0.4, dur: 0.8, ease: ease.enter });
  tl.tween(streamOn, 0.8, { at: voice.on(7, 'experts ship'), dur: 0.6, ease: ease.enter });
  tl.tween(stream, 14, { at: l7, dur: voice.duration - l7, ease: ease.linear });

  return {
    tl, turn, ff, ffLbl, split, router, routerDef, one, twoLbl, devices, title, pbars, ratio, home, burst, a2a, a2aLbl,
    stream, streamOn, dropLbl, homeDots, assignLbl, waitLbl, chain, perLayer, cols, load, toy, fav, wait, ruler, cap, drops, aux, fix, worst, bills,
  };
}
const scene = buildScene();

// ── drawing ───────────────────────────────────────────────────────────────

/** a token's flight from its home device to an expert's box, as an arc over the row */
function flight(home: number, to: number, u: number, side = -14) {
  const a = { x: DX(home) + side, y: HOME_Y };
  const b = { x: DX(to), y: BOX_Y - 34 };
  const c = { x: (a.x + b.x) / 2, y: 330 - Math.abs(a.x - b.x) * 0.1 };
  const v = 1 - u;
  return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y };
}

function Dot({ home, to, u, op = 1, side = -14 }: { home: number; to: number; u: number; op?: number; side?: number }) {
  if (op <= 0.01) return null;
  const p = flight(home, to, u, side);
  const q = flight(home, to, Math.max(0, u - 0.06), side);
  const r = flight(home, to, Math.max(0, u - 0.12), side);
  return (
    <g opacity={op}>
      <polyline points={`${r.x},${r.y} ${q.x},${q.y} ${p.x},${p.y}`} fill="none" stroke={TOKEN} strokeOpacity={0.45} strokeWidth={2} />
      <circle cx={p.x} cy={p.y} r={6} fill={TOKEN} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const turn = s.get(scene.turn);
  const ff = s.get(scene.ff);
  const split = smooth(s.get(scene.split));
  const routerU = s.get(scene.router);
  const one = s.get(scene.one);
  const devices = s.get(scene.devices);
  const pbars = s.get(scene.pbars);
  const ratio = s.get(scene.ratio);
  const home = s.get(scene.home);
  const burst = s.get(scene.burst);
  const a2a = s.get(scene.a2a);
  const stream = s.get(scene.stream);
  const streamOn = s.get(scene.streamOn);
  const chain = s.get(scene.chain);
  const cols = s.get(scene.cols);
  const load = s.get(scene.load);
  const fav = smooth(s.get(scene.fav));
  const wait = s.get(scene.wait);
  const ruler = s.get(scene.ruler);
  const cap = s.get(scene.cap);
  const drops = s.get(scene.drops);
  const fix = smooth(s.get(scene.fix));
  const bills = s.get(scene.bills);

  // the load on each expert: starts level at the fair share, expert 2 rises, then all sink back
  const loads = LOAD_FAV.map((v, i) => lerp(lerp(FAIR, v, fav), LOAD_FIX[i], fix));
  const maxLoad = Math.max(...loads);

  // a gentle pulse along the row, always
  const glowAt = (i: number) => 0.5 + 0.5 * Math.sin(turn * Math.PI * 2 * 18 - i * 0.8);

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#5a3d9a" stopOpacity={0.24} />
          <stop offset="100%" stopColor="#5a3d9a" stopOpacity={0} />
        </radialGradient>
        <pattern id={`${ID}-hatch`} width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={10} height={10} fill="#1b2230" />
          <line x1={0} y1={0} x2={0} y2={10} stroke={CEIL_LIT} strokeWidth={3} strokeOpacity={0.7} />
        </pattern>
      </defs>
      <ellipse cx={640} cy={360} rx={640} ry={300} fill={`url(#${ID}-glow)`} />

      {/* the devices */}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} opacity={devices}>
          <rect x={DX(i) - DEV_W / 2} y={DEV_Y - DEV_H / 2} width={DEV_W} height={DEV_H} rx={14} fill={PANEL_FILL} stroke={PANEL_LINE} strokeWidth={2} />
        </g>
      ))}
      <Txt x={DX(0) - DEV_W / 2} y={DEV_Y + DEV_H / 2 + 34} size={24} color={DIM} opacity={devices * (1 - clamp01(bills[0] * 2))}>
        one device each
      </Txt>

      {/* one feed-forward block, splitting into eight experts */}
      {ff > 0.01 &&
        Array.from({ length: 8 }, (_, i) => {
          const fw = 600 / 8;
          const fx = 640 - 300 + i * fw;
          const x = lerp(fx, DX(i) - 50, split);
          const w = lerp(fw, 100, split);
          const h = lerp(70, 64, split);
          const color = mix(WEIGHTS, EXPERT, split);
          const lit = (0.1 + 0.15 * split) * glowAt(i);
          const hit = one > 0 && one < 2 && (i === 1 || i === 6) ? clamp01((one - 0.55) * 4) * (1 - clamp01(one - 1)) : 0;
          return (
            <g key={i} opacity={ff}>
              <rect
                x={x + (split > 0.01 ? 0 : 0.5)}
                y={BOX_Y - h / 2}
                width={w - (split > 0.01 ? 0 : 1)}
                height={h}
                rx={lerp(4, 12, split)}
                fill={mix(color, '#ffffff', lit + hit * 0.35)}
                fillOpacity={lerp(0.9, 0.35, split)}
                stroke={mix(color, '#d9c8ff', split)}
                strokeWidth={lerp(1, 3, split)}
              />
            </g>
          );
        })}
      {/* expert numbers as one row of text */}
      <text fontSize={36} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={INK} opacity={split}>
        {Array.from({ length: 8 }, (_, i) => (
          <tspan key={i} x={DX(i)} y={BOX_Y + 13}>
            {i}
          </tspan>
        ))}
      </text>
      <Txt x={640} y={BOX_Y - 56} size={30} weight={700} anchor="middle" color={INK} opacity={s.get(scene.ffLbl)}>
        one feed-forward block
      </Txt>
      <Txt x={DX(0) - DEV_W / 2} y={DEV_Y - DEV_H / 2 - 16} size={26} weight={700} color={MOMENTS_LIT} opacity={split * (1 - load) * (1 - clamp01(pbars[0] * 3)) * (1 - clamp01(chain[0] * 3)) * (1 - clamp01(bills[0] * 3))}>
        8 experts
      </Txt>
      <Txt x={640} y={96} size={36} weight={800} anchor="middle" color={INK} opacity={s.get(scene.title)}>
        8 experts, 8 devices: expert parallelism
      </Txt>

      {/* the router and one token */}
      {routerU > 0.01 && (
        <g opacity={Math.min(1, routerU)}>
          <circle cx={ROUTER.x} cy={ROUTER.y} r={34} fill="#2a2140" stroke={MOMENTS_LIT} strokeWidth={3} />
          <circle cx={ROUTER.x} cy={ROUTER.y} r={44 + 6 * Math.sin(turn * Math.PI * 2 * 20)} fill="none" stroke={MOMENTS_LIT} strokeOpacity={0.25} strokeWidth={2} />
          <Txt x={ROUTER.x + 56} y={ROUTER.y + 9} size={28} weight={700} color={MOMENTS_LIT}>
            router
          </Txt>
          <Txt x={ROUTER.x + 56} y={ROUTER.y + 40} size={22} color={DIM} opacity={s.get(scene.routerDef)}>
            picks the experts for each token
          </Txt>
        </g>
      )}
      {one > 0.01 &&
        one < 2 &&
        (() => {
          const into = clamp01(one / 0.5);
          const out = clamp01((one - 0.5) / 0.5);
          const fade = 1 - clamp01(one - 1);
          const start = { x: 240, y: 150 };
          const tx = lerp(start.x, ROUTER.x, smooth(into));
          const ty = lerp(start.y, ROUTER.y, smooth(into));
          return (
            <g opacity={fade}>
              {into < 1 && <circle cx={tx} cy={ty} r={8} fill={TOKEN} />}
              {[1, 6].map((e) => {
                if (out <= 0) return null;
                const ex = DX(e);
                const ey = BOX_Y - 34;
                const px = lerp(ROUTER.x, ex, smooth(out));
                const py = lerp(ROUTER.y, ey, smooth(out));
                return (
                  <g key={e}>
                    <line x1={ROUTER.x} y1={ROUTER.y} x2={px} y2={py} stroke={TOKEN} strokeWidth={3} strokeOpacity={0.8} />
                    <circle cx={px} cy={py} r={8} fill={TOKEN} />
                  </g>
                );
              })}
              <Txt x={start.x - 12} y={start.y - 18} size={24} color={SOFT} opacity={1 - out}>
                a token
              </Txt>
            </g>
          );
        })()}
      <Txt x={640} y={150} size={28} weight={700} anchor="middle" color={INK} opacity={s.get(scene.twoLbl)}>
        each token goes to 2 of the 8
      </Txt>

      {/* line 1: parameters, to scale */}
      {(pbars[0] > 0.01 || pbars[1] > 0.01) &&
        (() => {
          const x0 = 250;
          const px = 900 / (MOE_TOTAL / 1e9);
          const rows = [
            { y: 118, label: 'before', value: '6.6 B', len: (DENSE / 1e9) * px, color: WEIGHTS, u: pbars[0] },
            { y: 186, label: '8 experts', value: '36.6 B in all', len: (MOE_TOTAL / 1e9) * px, color: mix(EXPERT, '#1b2230', 0.45), u: pbars[1] },
          ];
          const act = (MOE_ACTIVE / 1e9) * px;
          return (
            <g>
              {rows.map((r, i) =>
                r.u > 0.01 ? (
                  <g key={i} opacity={Math.min(1, r.u * 2)}>
                    <rect x={x0} y={r.y - 22} width={r.len * smooth(r.u)} height={44} rx={8} fill={r.color} />
                    <Txt x={x0 - 14} y={r.y + 9} size={26} anchor="end" color={i === 0 ? WEIGHTS_LIT : MOMENTS_LIT}>
                      {r.label}
                    </Txt>
                    <Txt x={x0 + r.len * smooth(r.u) - 12} y={r.y + 10} size={28} weight={800} anchor="end" color={INK} opacity={clamp01(r.u * 2 - 1)}>
                      {r.value}
                    </Txt>
                  </g>
                ) : null,
              )}
              {pbars[2] > 0.01 && (
                <g opacity={Math.min(1, pbars[2] * 2)}>
                  <rect x={x0} y={186 - 22} width={act * smooth(pbars[2])} height={44} rx={8} fill={MOMENTS_LIT} />
                  <Txt x={x0} y={240} size={26} weight={800} color={MOMENTS_LIT} opacity={clamp01(pbars[2] * 2 - 1)}>
                    one token: 10.9 B
                  </Txt>
                </g>
              )}
              {ratio > 0.01 && (
                <g opacity={Math.min(1, ratio * 2)}>
                  {/* the dense length laid over the lit part, to compare */}
                  <line x1={x0} x2={x0 + (DENSE / 1e9) * px} y1={150} y2={150} stroke={WEIGHTS_LIT} strokeWidth={3} />
                  <line x1={x0 + (DENSE / 1e9) * px} x2={x0 + (DENSE / 1e9) * px} y1={140} y2={160} stroke={WEIGHTS_LIT} strokeWidth={3} />
                  <line x1={x0 + act} x2={x0 + act} y1={210} y2={232} stroke={INK} strokeWidth={3} />
                  <Txt x={x0 + act + 16} y={262} size={28} weight={800} color={INK}>
                    10.9 ÷ 6.6 ≈ 1.65 × the compute
                  </Txt>
                </g>
              )}
            </g>
          );
        })()}

      {/* line 2: one token's trip, then everyone's */}
      {home > 0.01 && home < 3 && (
        <g>
          {(() => {
            const h = TOK[3].home;
            const atHome = { x: DX(h) - 14, y: HOME_Y };
            const goU = home <= 1 ? 0 : home <= 2 ? smooth(home - 1) : 1 - smooth(home - 2);
            const op = home < 1 ? home : home > 2.8 ? (3 - home) * 5 : 1;
            return (
              <g opacity={op}>
                                {burst > 0 && burst < 1 &&
                  TOK.map((t, j) => (
                    <circle key={j} cx={DX(t.home) + (j < 8 ? -14 : 14)} cy={HOME_Y} r={8 + 22 * burst} fill="none" stroke={WEIGHTS_LIT} strokeWidth={2.5} opacity={1 - burst} />
                  ))}
                {goU >= 0.02 && TOK[3].to.map((e) => <Dot key={e} home={h} to={e} u={goU} />)}
                <Txt x={atHome.x} y={HOME_Y + 70} size={24} anchor="middle" color={WEIGHTS_LIT} opacity={burst > 0 ? 1 - clamp01(a2a * 3) : 0}>
                  attention at home
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
      {s.get(scene.homeDots) > 0.01 &&
        TOK.map((t, j) => {
          const inFlight = (a2a > 0.01 && a2a < 1.99) || (j === 3 && home > 0.99 && home < 3);
          if (inFlight) return null;
          return <circle key={j} cx={DX(t.home) + (j < 8 ? -14 : 14)} cy={HOME_Y} r={6} fill={TOKEN} opacity={s.get(scene.homeDots) * (j === 3 ? 1 : 0.75)} />;
        })}
      {a2a > 0.01 &&
        a2a < 2 &&
        TOK.map((t, j) =>
          t.to.map((e, k) => {
            const u = a2a < 1 ? smooth(a2a) : 1 - smooth(a2a - 1);
            const op = a2a < 1 ? clamp01(a2a * 4) : clamp01((2 - a2a) * 4);
            return <Dot key={`${j}-${k}`} home={t.home} to={e} u={u} op={op} side={j < 8 ? -14 : 14} />;
          }),
        )}
      <Txt x={640} y={130} size={30} weight={700} anchor="middle" color={INK} opacity={s.get(scene.a2aLbl)}>
        all-to-all: everyone sends to everyone
      </Txt>
      <Txt x={640} y={170} size={26} anchor="middle" color={SOFT} opacity={s.get(scene.a2aLbl) * clamp01(a2a - 0.8)}>
        out and back: 2 per expert layer
      </Txt>

      {/* line 3: the stream keeps flowing while the bill is worked out */}
      {streamOn > 0.01 &&
        TOK.map((t, j) =>
          t.to.map((e, k) => {
            const ph = (stream + t.phase + k * 0.5) % 1;
            const u = ph < 0.5 ? smooth(ph * 2) : 1 - smooth((ph - 0.5) * 2);
            return <Dot key={`${j}-${k}`} home={t.home} to={e} u={u} op={streamOn * 0.8} side={j < 8 ? -14 : 14} />;
          }),
        )}
      {chain[0] > 0.01 && (
        <g>
          <text y={116} fontSize={30} fontWeight={700} fontFamily={mono} fill={INK}>
            {['4,096 tokens', ' × 2 experts', ' × 4,096 × 2 bytes', ' = 67 MB'].map((t, i) => (
              <tspan key={i} opacity={chain[i]} x={i === 0 ? 70 : undefined} fill={i === 3 ? RIGHT : INK}>
                {t}
              </tspan>
            ))}
          </text>
          <Txt x={70} y={158} size={26} color={SOFT} opacity={s.get(scene.perLayer)} family={mono}>
            each way · out + back = 134 MB per layer
          </Txt>
        </g>
      )}
      {(cols[0] > 0.01 || cols[1] > 0.01) &&
        [0, 1].map((c) => {
          const u = cols[c];
          if (u <= 0.01) return null;
          const x = 1010 + c * 110;
          return (
            <g key={c} opacity={Math.min(1, u * 2)}>
              {Array.from({ length: 32 }, (_, i) => {
                const v = stag(u, i, 32, 6);
                return <rect key={i} x={x} y={300 - i * 5.6 - 4.4} width={84 * v} height={4.4} rx={1.5} fill={c === 0 ? RIGHT : mix(RIGHT, '#ffffff', 0.35)} />;
              })}
              <Txt x={x + 42} y={330} size={22} anchor="middle" color={SOFT}>
                {c === 0 ? 'forward' : 'backward'}
              </Txt>
            </g>
          );
        })}
      <Txt x={996} y={200} size={22} anchor="end" color={DIM} opacity={cols[0]}>
        32 layers
      </Txt>
      <Txt x={760} y={258} size={34} weight={800} anchor="middle" color={INK} opacity={cols[0] * (1 - cols[1])} family={mono}>
        4.3 GB
      </Txt>
      <Txt x={760} y={248} size={84} weight={800} anchor="middle" color={INK} opacity={cols[1]} family={mono}>
        8.6 GB
      </Txt>
      <Txt x={760} y={288} size={24} anchor="middle" color={SOFT} opacity={cols[1]}>
        per training step
      </Txt>

      {/* lines 4–6: the load on each expert */}
      {load > 0.01 && (
        <g opacity={load}>
          {loads.map((v, i) => {
            const h = v * BAR_PX * smooth(load);
            const waitH = (maxLoad - v) * BAR_PX * wait * smooth(load);
            const isTwo = i === 2;
            return (
              <g key={i}>
                {waitH > 1 && <rect x={DX(i) - 40} y={BAR_BASE - h - waitH} width={80} height={waitH} rx={4} fill={`url(#${ID}-hatch)`} opacity={0.85} />}
                <rect x={DX(i) - 40} y={BAR_BASE - h} width={80} height={h} rx={6} fill={isTwo ? mix(EXPERT, CEIL, fav * (1 - fix) * 0.6) : EXPERT} fillOpacity={0.9} />
              </g>
            );
          })}
          {/* the fair share */}
          <line x1={DX(0) - 60} x2={DX(7) + 60} y1={BAR_BASE - FAIR * BAR_PX} y2={BAR_BASE - FAIR * BAR_PX} stroke={INK} strokeWidth={2.5} strokeDasharray="10 7" />
          <Txt x={DX(0) - 60} y={BAR_BASE - FAIR * BAR_PX - 12} size={24} color={INK}>
            fair share: 1,024
          </Txt>
          <Txt x={DX(2) + 52} y={fix > 0.5 ? BAR_BASE - loads[2] * BAR_PX - 12 : BAR_BASE - loads[2] * BAR_PX + 26} size={30} weight={800} color={fix > 0.5 ? INK : CEIL_LIT} opacity={fav}>
            {fix > 0.5 ? `expert 2: ${Math.round(loads[2]).toLocaleString('en-US')}` : 'expert 2: 2,723'}
          </Txt>
          <Txt x={DX(7) + 64} y={DEV_Y + DEV_H / 2 + 34} size={22} anchor="end" color={DIM} opacity={fav}>
            the other seven: a sketch
          </Txt>
        </g>
      )}
      <Txt x={640} y={62} size={22} anchor="middle" color={DIM} opacity={s.get(scene.toy)}>
        {s.get(scene.fix) > 0.01 ? 'a toy: favoritism turned down, not a trained result' : 'a toy: expert 2 is given a head start'}
      </Txt>
      <Txt x={DX(5)} y={200} size={26} anchor="middle" color={SOFT} opacity={s.get(scene.assignLbl)} family={mono}>
        8,192 assignments = 4,096 tokens × 2
      </Txt>
      {wait > 0.01 && load > 0.01 && (
        <Txt x={DX(6)} y={206} size={28} weight={700} anchor="middle" color={CEIL_LIT} opacity={s.get(scene.waitLbl)}>
          everyone waits
        </Txt>
      )}
      {ruler > 0.01 && (
        <g opacity={ruler}>
          <line x1={DX(2) - 56} x2={DX(2) - 56} y1={BAR_BASE} y2={BAR_BASE - 2723 * BAR_PX} stroke={INK} strokeWidth={2.5} />
          <line x1={DX(2) - 64} x2={DX(2) - 48} y1={BAR_BASE - 2723 * BAR_PX} y2={BAR_BASE - 2723 * BAR_PX} stroke={INK} strokeWidth={2.5} />
          <Txt x={DX(2) + 52} y={BAR_BASE - 2723 * BAR_PX + 64} size={26} color={SOFT} family={mono}>
            2,723 ÷ 1,024 ≈ 2.7 × longer
          </Txt>
        </g>
      )}
      {/* capacity, and the tokens that do not fit */}
      {cap > 0.01 && (
        <g opacity={cap}>
          <line x1={DX(2) - 50} x2={DX(2) + 50} y1={BAR_BASE - 1.25 * FAIR * BAR_PX} y2={BAR_BASE - 1.25 * FAIR * BAR_PX} stroke={TOKEN} strokeWidth={4} />
          <Txt x={DX(2) - 56} y={BAR_BASE - 1.25 * FAIR * BAR_PX + 8} size={22} anchor="end" color={INK}>
            capacity
          </Txt>
        </g>
      )}
      {drops > 0.01 && drops < 1 &&
        Array.from({ length: 6 }, (_, j) => {
          const u = clamp01(drops * 1.6 - j * 0.12);
          if (u <= 0 || u >= 1) return null;
          // over the top, off the expert, along the shortcut to the next layer
          const x0 = DX(2) - 20 + (j % 3) * 20;
          const y0 = BAR_BASE - 1.25 * FAIR * BAR_PX - 20 - (j % 2) * 18;
          const x1 = DX(3) + 44;
          const y1 = 262;
          const c = { x: x0 + 60, y: y0 - 40 };
          const v = 1 - u;
          const x = v * v * x0 + 2 * v * u * c.x + u * u * x1;
          const y = v * v * y0 + 2 * v * u * c.y + u * u * y1;
          return <circle key={j} cx={x} cy={y} r={6} fill={TOKEN} opacity={1 - u * 0.4} />;
        })}
      {drops > 0.01 && (
        <g opacity={s.get(scene.dropLbl)}>
          <path d={`M ${DX(2)} ${BAR_BASE - 1.25 * FAIR * BAR_PX - 30} Q ${DX(2) + 60} ${BAR_BASE - 1.25 * FAIR * BAR_PX - 60} ${DX(3) + 44} 262`} fill="none" stroke={TOKEN} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="6 6" />
          <Txt x={DX(3) + 56} y={262} size={24} weight={700} color={INK}>
            over capacity: skips the expert
          </Txt>
          <Txt x={DX(3) + 56} y={292} size={22} color={SOFT}>
            residual = shortcut past the layer
          </Txt>
        </g>
      )}
      {/* the auxiliary loss pulls the bars toward the fair line */}
      {s.get(scene.aux) > 0.01 && (
        <g opacity={s.get(scene.aux)}>
          <Txt x={DX(5) - 20} y={116} size={28} weight={700} color={INK}>
            auxiliary loss
          </Txt>
          <Txt x={DX(5) - 20} y={148} size={22} color={SOFT}>
            a penalty for uneven load
          </Txt>
          {[0, 1].map((j) => {
            const y = BAR_BASE - loads[2] * BAR_PX + 34 + 8 * bump((turn * 30 + j * 0.5) % 1);
            return <polygon key={j} points={`${DX(2) - 14 + j * 28 - 14},${y - 14} ${DX(2) + j * 28 - 14},${y + 4} ${DX(2) + 14 + j * 28 - 14},${y - 14}`} fill={RIGHT} opacity={0.9} />;
          })}
        </g>
      )}
      <Txt x={DX(2) + 52} y={BAR_BASE - loads[2] * BAR_PX - 50} size={28} weight={800} color={RIGHT} opacity={s.get(scene.worst)}>
        worst: 1.2 × the mean
      </Txt>

      {/* line 7: the five bills */}
      {bills.some((b) => b > 0.01) &&
        (() => {
          const items = [
            { name: 'data', bill: 'ships gradients', color: GRADS },
            { name: 'tensor', bill: 'ships activations at every seam', color: WEIGHTS_LIT },
            { name: 'pipeline', bill: 'pays in bubbles', color: CHUNK[3] },
            { name: 'ZeRO', bill: 'trades memory for bandwidth', color: MOMENTS_LIT },
            { name: 'experts', bill: 'ship the batch itself', color: '#c4a8ff' },
          ];
          return items.map((it, i) => {
            const u = bills[i];
            if (u <= 0.01) return null;
            const y = 96 + i * 48;
            return (
              <g key={i} opacity={u} transform={`translate(${(1 - smooth(u)) * -24},0)`}>
                <rect x={300} y={y - 30} width={680} height={42} rx={10} fill="#141b29" stroke={mix('#3a4660', it.color, 0.6)} strokeWidth={2} />
                <circle cx={326} cy={y - 9} r={7} fill={it.color} />
                <Txt x={346} y={y} size={28} weight={800} color={it.color}>
                  {it.name}
                </Txt>
                <Txt x={500} y={y} size={28} color={INK}>
                  {it.bill}
                </Txt>
              </g>
            );
          });
        })()}
    </g>
  );
}

export const vizScene = () => scene;
