// The Harness Handbook, chapter 1: a field of file tiles grows around a tiny model; a planner lens wanders it,
// misses scattered amber sites of one behavior; an amber thread joins them and a sky-blue Handbook page rises.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER, AMBER_LIT, COLS, DIM, Field, FieldDefs, GREY, Label, Lens, MODEL, PITCH, Page, ROSE, ROWS, SITES, SKY,
  SKY_LIT, SOFT, Request, TILE, Tag, Thread, VIEW_HOME, WHITE, bump, clamp01, hash, lensAt, lerp, mix, pageBands,
  projector, smooth, stag, tileAt, tileFill, tileXY,
} from './cast';
import type { Pt, TileLook, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'dp-harness-handbook-1';
const D = voice.duration;

// ── the field's regions, each a soft blob of tiles ──────────────────────────
const REGIONS: { c: number; r: number; rad: number; name: string }[] = [
  { c: 5, r: 4, rad: 3.4, name: 'prompts' },
  { c: 24, r: 4.5, rad: 3.4, name: 'state' },
  { c: 15, r: 12, rad: 3.2, name: 'tools' },
];
const inRegion = REGIONS.map((g, gi) => {
  const m = new Float32Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const d = Math.hypot(c - g.c, (r - g.r) * 1.15) + (hash(r * 61 + c * 7 + gi * 101) - 0.5) * 1.6;
      m[r * COLS + c] = clamp01((g.rad - d) * 1.2);
    }
  return m;
});
const CENTER: Pt = [(COLS - 1) / 2, (ROWS - 1) / 2];
const MAXD = Math.hypot(CENTER[0], CENTER[1] * 1.2);

// ── the planner's winding walk; it passes four sites and never comes near the last two ──
const TRAIL: Pt[] = [
  [1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [5, 4], [6, 5], [6, 6], [7, 7], [7, 8], [8, 9], [8, 10], [7, 11], [7, 12],
  [8, 12], [9, 11], [10, 10], [10, 9], [11, 8], [11, 7], [12, 6], [12, 5], [13, 6], [14, 7], [15, 8], [16, 9],
  [17, 10], [18, 11], [18, 12], [19, 13],
];
const trailIndex = new Map<number, number>();
TRAIL.forEach(([c, r], i) => {
  if (!trailIndex.has(r * COLS + c)) trailIndex.set(r * COLS + c, i);
});
const siteFoundAt = SITES.map(([c, r]) => trailIndex.get(r * COLS + c) ?? -1);
const MISSED = [4, 5];
const siteOf = new Map<number, number>(SITES.map(([c, r], i) => [r * COLS + c, i]));

const WALK_FROM = voice.on(2, 'explores');
const WALK_TO = voice.on(2, 'miss') - 0.15;
const stepAtTime = (t: number) => 1 + ((t - WALK_FROM) / (WALK_TO - WALK_FROM)) * (TRAIL.length - 2);
const SEARCH_ROW = TRAIL[Math.floor(stepAtTime(voice.on(2, 'searching')))][1];
const SEARCH_COL = TRAIL[Math.floor(stepAtTime(voice.on(2, 'searching')))][0];
const READ_STEP = Math.floor(stepAtTime(voice.on(2, 'reading')));

const SHIFTED: View = { cx: 458, cy: 352, s: 0.76, elev: 52, yaw: 0 };
const PAGE = { x: 908, y: 112, w: 300, h: 380 };

// the ring of the loop, around the field
const RING: Pt[] = (() => {
  const hx = ((COLS - 1) / 2) * PITCH + TILE / 2 + 22;
  const hy = ((ROWS - 1) / 2) * PITCH + TILE / 2 + 22;
  const rr = 36;
  const out: Pt[] = [];
  const corners: [number, number, number][] = [
    [hx - rr, -hy + rr, -Math.PI / 2],
    [hx - rr, hy - rr, 0],
    [-hx + rr, hy - rr, Math.PI / 2],
    [-hx + rr, -hy + rr, Math.PI],
  ];
  for (const [cx, cy, a0] of corners) for (let k = 0; k <= 8; k++) out.push([cx + Math.cos(a0 + (k / 8) * (Math.PI / 2)) * rr, cy + Math.sin(a0 + (k / 8) * (Math.PI / 2)) * rr]);
  out.push(out[0]);
  return out;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const vis = (name: string, at: number, out?: number, dIn = 0.5, dOut = 0.5, e = ease.enter): ChannelRef<number> => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur: dIn, ease: e });
    if (out !== undefined) tl.tween(c, 0, { at: out, dur: dOut, ease: ease.move });
    return c;
  };

  // 0 — a tiny model; the harness spreads out around it; prompts, state, tools, and the loop around it all
  const L0END = voice.end(0) + 0.25;
  const model = vis('model', 0.05, voice.on(2, 'planner') - 0.2, 0.5, 0.6);
  const modelLabel = vis('modelLabel', 0.3, voice.on(1, 'Someone'), 0.5, 0.5);
  const modelBig = tl.channel('modelBig', 1);
  tl.tween(modelBig, 0, { at: voice.on(0, 'Around') - 0.1, dur: 1.6, ease: ease.move });
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.on(0, 'Around') - 0.1, dur: 1.9, ease: ease.move });
  const harness = vis('harness', voice.on(0, 'harness'), voice.end(1) + 0.2, 0.6, 0.5);
  const reg = [vis('regP', voice.on(0, 'builds'), L0END, 0.6, 0.7), vis('regS', voice.on(0, 'holds'), L0END, 0.6, 0.7), vis('regT', voice.on(0, 'calls'), L0END, 0.6, 0.7)];
  const ring = vis('ring', voice.on(0, 'keeps') - 0.05, L0END, 1.1, 0.7, ease.draw);

  // 1 — the harness keeps changing; a request arrives; where does it live?
  const wave = tl.channel('wave', 0);
  tl.tween(wave, 1, { at: voice.on(1, 'keeps'), dur: 2.0, ease: ease.linear });
  const card = vis('card', voice.on(1, 'files') - 0.05, voice.at(3) - 0.1, 0.8, 0.5, ease.pop);
  const q = vis('q', voice.on(1, 'where') - 0.05, voice.end(1) + 0.25, 0.6, 0.5, ease.pop);
  const flick = vis('flick', voice.on(1, 'where'), voice.end(1) + 0.25, 0.8, 0.6);

  // 2 — the planner searches step by step, and still misses two
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.on(2, 'planner') - 0.1, dur: 0.9, ease: ease.move });
  const lens = vis('lens', voice.on(2, 'planner') - 0.1, voice.at(4) + 0.1, 0.6, 0.6);
  const lensName = vis('lensName', voice.on(2, 'planner'), voice.at(3) + 0.6, 0.5, 0.5);
  const step = tl.channel('step', 0);
  tl.tween(step, 1, { at: voice.on(2, 'search'), dur: 0.4, ease: ease.move });
  tl.tween(step, TRAIL.length - 1, { at: WALK_FROM, dur: WALK_TO - WALK_FROM, ease: ease.linear });
  const read = vis('read', voice.on(2, 'reading') - 0.05, voice.end(2) + 0.25, 0.4, 0.5);
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(2, 'searching') - 0.05, dur: 1.0, ease: ease.move });
  const searchTag = vis('searchTag', voice.on(2, 'searching'), voice.end(2) + 0.25, 0.4, 0.5);
  const miss = vis('miss', voice.on(2, 'miss') - 0.05, voice.end(2) + 0.3, 0.6, 0.7, ease.pop);

  // 3 — behavior localization: a narrow spot, then a spot so wide it lights nothing; tokens burn; files missed
  const shift = tl.channel('shift', 0);
  tl.tween(shift, 1, { at: voice.at(3), dur: 1.3, ease: ease.move });
  const spotR = tl.channel('spotR', 50);
  tl.tween(spotR, 22, { at: voice.on(3, 'bottleneck'), dur: 0.8, ease: ease.move });
  const lensC = tl.channel('lensC', 0);
  tl.tween(lensC, 1, { at: voice.on(3, 'behavior') - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(spotR, 560, { at: voice.on(3, 'Attention'), dur: 1.9, ease: ease.move });
  tl.tween(spotR, 50, { at: voice.on(3, 'Tokens') - 0.1, dur: 0.8, ease: ease.move });
  const title = vis('title', voice.on(3, 'behavior'), voice.at(4) + 0.1, 0.6, 0.5);
  const tokens = vis('tokens', voice.on(3, 'Tokens') - 0.05, voice.end(3) + 0.3, 0.5, 0.6);
  const meters = vis('meters', voice.on(3, 'often') - 0.1, voice.end(4) + 0.1, 0.4, 0.5);
  const fillA = tl.channel('fillA', 0);
  tl.tween(fillA, 1, { at: voice.on(3, 'misses') - 0.05, dur: 1.1, ease: ease.move });
  const fillB = tl.channel('fillB', 0);
  tl.tween(fillB, 1, { at: voice.on(3, 'misses') + 0.2, dur: 1.1, ease: ease.move });

  // 4 — the edit is small; one behavior is scattered; no map; every spot
  tl.tween(dim, 0.25, { at: voice.at(4) + 0.1, dur: 0.8, ease: ease.move });
  const edit = vis('edit', voice.on(4, 'trouble') - 0.1, voice.end(4) + 0.25, 0.5, 0.5, ease.pop);
  const rise = vis('rise', voice.on(4, 'One') - 0.05, undefined, 0.8, 0.5, ease.pop);
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(4, 'behavior'), dur: 2.2, ease: ease.draw });
  const threadOp = tl.channel('threadOp', 1);
  tl.tween(threadOp, 0, { at: voice.on(4, 'no map') - 0.05, dur: 1.1, ease: ease.move });
  tl.set(thread, 0, voice.on(4, 'no map') + 1.2);
  const sev = vis('sev', voice.on(4, 'One') - 0.05, voice.end(4) + 0.25, 0.5, 0.5);
  const noMap = vis('noMap', voice.on(4, 'no map') - 0.05, voice.end(4) + 0.25, 0.5, 0.5);
  const every = tl.channel('every', 0);
  tl.tween(every, 1, { at: voice.on(4, 'Finding') - 0.05, dur: 1.9, ease: ease.linear });
  const everyTag = vis('everyTag', voice.on(4, 'every') - 0.05, voice.end(4) + 0.25, 0.5, 0.5, ease.pop);

  // 5 — the Handbook gives it that map: the page rises, the thread returns, anchors reach down, three levels
  tl.tween(dim, 0, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const page = tl.channel('page', 0);
  tl.tween(page, 1, { at: voice.on(5, 'Harness') - 0.1, dur: 1.3, ease: ease.move });
  tl.set(threadOp, 1, voice.on(5, 'gives') - 0.05);
  tl.tween(thread, 1, { at: voice.on(5, 'gives') - 0.05, dur: 1.5, ease: ease.draw });
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: voice.on(5, 'map') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(glow, 0.45, { at: voice.on(5, 'map') + 0.8, dur: 1.0, ease: ease.move });
  const anchors = tl.channel('anchors', 0);
  tl.tween(anchors, 1, { at: voice.on(5, 'readable') - 0.1, dur: 1.4, ease: ease.draw });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(5, 'three') - 0.05, dur: 0.9, ease: ease.move });

  return {
    tl, life, model, modelLabel, modelBig, grow, harness, reg, ring, wave, card, q, flick, dim, lens, lensName, step, read,
    sweep, searchTag, miss, shift, spotR, lensC, title, tokens, meters, fillA, fillB, edit, rise, thread, threadOp,
    sev, noMap, every, everyTag, page, glow, anchors, split,
  };
}
const scene = buildScene();

const hop = (s: number) => {
  const i = Math.floor(s);
  const f = s - i;
  return i + smooth(f * 1.7);
};
const lerpView = (a: View, b: View, u: number): View => ({
  cx: lerp(a.cx, b.cx, u),
  cy: lerp(a.cy, b.cy, u),
  s: lerp(a.s, b.s, u),
  elev: lerp(a.elev, b.elev, u),
  yaw: lerp(a.yaw, b.yaw, u),
});

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const shift = g(scene.shift);
  const view: View = { ...lerpView(VIEW_HOME, SHIFTED, shift), yaw: -6 + (12 * life) / D };
  const P = projector(view);

  const grow = g(scene.grow);
  const reg = scene.reg.map(g);
  const wave = g(scene.wave);
  const flick = g(scene.flick);
  const dim = g(scene.dim);
  const lensOp = g(scene.lens);
  const stepRaw = g(scene.step);
  const st = hop(stepRaw);
  const read = g(scene.read);
  const sweep = g(scene.sweep);
  const miss = g(scene.miss);
  const spotR = g(scene.spotR);
  const lensC = g(scene.lensC);
  const rise = g(scene.rise);
  const every = g(scene.every);

  // where the lens is, in world units
  const i0 = Math.min(TRAIL.length - 1, Math.floor(st));
  const i1 = Math.min(TRAIL.length - 1, i0 + 1);
  const f = st - i0;
  const [ax, ay] = tileXY(...TRAIL[i0]);
  const [bx, by] = tileXY(...TRAIL[i1]);
  const LX = lerp(lerp(ax, bx, f), 0, lensC);
  const LY = lerp(lerp(ay, by, f), 0, lensC);
  const spotK = Math.min(1, 60 / spotR);
  const wash = clamp01((spotR - 60) / 300);

  const look = (c: number, r: number): TileLook | null => {
    const k = r * COLS + c;
    // grows out from the model
    const d = Math.hypot(c - CENTER[0], (r - CENTER[1]) * 1.2) / MAXD;
    const appear = clamp01((grow * 1.3 - d) * 4);
    if (appear <= 0) return { op: 0 };
    // the harness at work: a few tiles always quietly lit
    let light = 0.22 * Math.pow(0.5 + 0.5 * Math.sin(life * 1.1 + hash(k + 7) * 60), 16);
    for (let gi = 0; gi < 3; gi++) light = Math.max(light, inRegion[gi][k] * reg[gi] * 0.5);
    // the wave of change
    const front = lerp(-0.15, 1.15, wave);
    const w = wave > 0 && wave < 1 ? Math.exp(-(((c / (COLS - 1) - front) / 0.06) ** 2)) : 0;
    light = Math.max(light, w * 0.55);
    // flicker
    if (flick > 0) {
      const fl = Math.pow(0.5 + 0.5 * Math.sin(life * 4.2 + hash(k) * 40), 8);
      light = Math.max(light, flick * fl * 0.5);
    }
    let lift = w * 10;
    let fill = tileFill(r, light);
    // the planner's spot and trail
    let spotIn = 0;
    if (lensOp > 0) {
      const [X, Y] = tileXY(c, r);
      const dd = Math.hypot(X - LX, Y - LY);
      spotIn = clamp01((spotR + 12 - dd) / 18) * lensOp;
    }
    const ti = trailIndex.get(k);
    const trailed = ti !== undefined && ti <= stepRaw + 0.5 && lensOp > 0.01 ? clamp01(stepRaw + 0.5 - ti) : 0;
    const darkness = dim * (1 - spotIn * Math.max(spotK, 0.25));
    fill = mix(fill, '#0b1222', darkness * 0.62);
    if (spotIn > 0) fill = mix(fill, '#cbd5e1', spotIn * Math.max(spotK * 0.5, wash * 0.2));
    if (trailed > 0) fill = mix(fill, '#cbd5e1', 0.36 * trailed * lensOp);
    // read flash and search sweep
    if (read > 0 && ti === READ_STEP) fill = mix(fill, WHITE, bump(read) * 0.6);
    if (sweep > 0 && sweep < 1 && r === SEARCH_ROW && c >= SEARCH_COL) {
      const head = lerp(SEARCH_COL, COLS - 1, sweep);
      const near = Math.exp(-(((c - head) / 1.6) ** 2));
      fill = mix(fill, WHITE, near * 0.55);
      lift = Math.max(lift, near * 6);
    }
    // the behavior's own sites
    const si = siteOf.get(k);
    let glow = 0;
    if (si !== undefined) {
      const found = siteFoundAt[si] >= 0 ? clamp01(stepRaw + 0.5 - siteFoundAt[si]) * clamp01(lensOp * 3 + rise) : 0;
      const shown = Math.max(found * 0.85 * (1 - wash * 0.8), MISSED.includes(si) ? miss : 0, rise);
      if (shown > 0) {
        fill = mix(fill, AMBER, shown);
        lift = Math.max(lift, 6 * shown + 10 * rise);
        glow = shown * (0.6 + 0.4 * rise) * (0.85 + 0.15 * Math.sin(life * 2.4 + si));
      }
    }
    return { fill, lift, glow, glowColor: 'amber', op: appear, scale: lerp(0.3, 1, appear) };
  };

  // the site lifts, for threads and anchors
  const siteLift = SITES.map(() => 16 * rise + 1);

  // pieces placed over the field
  const [mx, my] = (() => {
    const [x, y] = P(0, 0, 26);
    return [x, y];
  })();
  const modelOp = g(scene.model);
  const mb = g(scene.modelBig);
  const mr = lerp(11, 70, mb);
  const ringP = g(scene.ring);
  const ringPts = RING.map(([X, Y]) => {
    const [x, y] = P(X, Y, 0);
    return [x, y] as Pt;
  });
  const ringD = 'M' + ringPts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L');
  const cometU = (life * 0.16) % 1;
  const ringAt = (u: number): Pt => {
    const n = RING.length - 1;
    const x = ((u % 1) + 1) % 1 * n;
    const i = Math.floor(x);
    const fr = x - i;
    const [X, Y] = [lerp(RING[i][0], RING[i + 1][0], fr), lerp(RING[i][1], RING[i + 1][1], fr)];
    const [sx, sy] = P(X, Y, 0);
    return [sx, sy];
  };
  const regTag = REGIONS.map((rg) => {
    const [X, Y] = tileXY(rg.c, rg.r);
    const [x, y] = P(X, Y, 0);
    return [x, y - 46] as Pt;
  });
  const ringRight = ringAt(0.125);

  const [lx, ly] = lensAt(view, LX, LY);
  const page = g(scene.page);
  const pageY = lerp(760, PAGE.y, page);
  const split = g(scene.split);
  const bands = pageBands(PAGE.x, pageY, PAGE.w, PAGE.h, split);
  const l3 = bands[2];
  const anchors = g(scene.anchors);
  const sitePt = SITES.map(([c, r], i) => tileAt(P, c, r, siteLift[i]));
  const editPt = sitePt[2];

  const qOp = g(scene.q);
  const meters = g(scene.meters);
  const tokens = g(scene.tokens);

  return (
    <g>
      <FieldDefs id={ID} />
      <defs>
        <radialGradient id={`${ID}-model`} cx="38%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ede9fe" />
          <stop offset="60%" stopColor={MODEL} />
          <stop offset="100%" stopColor="#7c6bd6" />
        </radialGradient>
      </defs>
      <Field id={ID} view={view} look={look} />

      {/* the loop, a ring around the whole field */}
      {ringP > 0.003 && (
        <g>
          <path d={ringD} pathLength={1} strokeDasharray={`${clamp01(ringP * 1.05)} 1`} fill="none" stroke={SOFT} strokeOpacity={0.65 * Math.min(1, ringP * 3)} strokeWidth={3} />
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const [x, y] = ringAt(cometU - k * 0.007);
            return <circle key={k} cx={x} cy={y} r={7 - k} fill={WHITE} opacity={Math.min(1, ringP * 2) * (1 - k / 6)} />;
          })}
          <Label x={ringRight[0] + 14} y={ringRight[1] + 10} text="the loop" anchor="start" size={30} color={SOFT} opacity={Math.min(1, ringP * 2)} />
        </g>
      )}
      {REGIONS.map((rg, i) => (
        <Label key={rg.name} x={regTag[i][0]} y={regTag[i][1]} text={rg.name} size={32} weight={700} color={WHITE} opacity={reg[i]} />
      ))}

      {/* the model: tiny, at the heart of it */}
      {modelOp > 0.003 && (
        <g opacity={modelOp}>
          <circle cx={mx} cy={my} r={mr * 3.1} fill={MODEL} opacity={0.07} />
          <circle cx={mx} cy={my} r={mr * 3.0} fill="none" stroke={MODEL} strokeWidth={1.5} opacity={0.3 * mb} />
          <circle cx={mx} cy={my} r={mr * 1.8} fill={MODEL} opacity={0.14} />
          {[0, 1].map((k) => (
            <ellipse key={k} cx={mx} cy={my} rx={mr * (2.1 + k * 0.7)} ry={mr * (0.7 + k * 0.25)} fill="none" stroke={MODEL} strokeWidth={2} strokeOpacity={0.5 - k * 0.15} strokeDasharray="6 10" strokeDashoffset={-life * (30 - k * 12)} transform={`rotate(${-14 + k * 26} ${mx} ${my})`} />
          ))}
          <circle cx={mx} cy={my} r={mr} fill={`url(#${ID}-model)`} />
          <circle cx={mx - mr * 0.32} cy={my - mr * 0.32} r={mr * 0.3} fill="#ffffff" opacity={0.75} />
        </g>
      )}
      <Label x={mx} y={my - mr * 1.25 - 16} text="model" size={lerp(28, 36, mb)} weight={700} color={MODEL} opacity={g(scene.modelLabel) * modelOp} />
      {g(scene.harness) > 0.003 && (
        <Label
          x={60}
          y={98}
          anchor="start"
          opacity={g(scene.harness)}
          text={
            <>
              <tspan fontSize={36} fontWeight={700} fill={WHITE}>harness</tspan>
              <tspan fontSize={28} fill={DIM} dx={14}>2,267 files</tspan>
            </>
          }
        />
      )}

      {/* the request, and the question */}
      {g(scene.card) > 0.003 && (
        <g>
          <Request x={640} y={lerp(-90, 78, g(scene.card))} w={520} text="remember past tool results" opacity={Math.min(1, g(scene.card) * 2)} />
          <Label x={918} y={lerp(-90, 78, g(scene.card)) + 8} text="an example" anchor="start" size={22} color={DIM} opacity={Math.min(1, g(scene.card) * 2)} />
        </g>
      )}
      {qOp > 0.003 && (
        <g opacity={Math.min(1, qOp)}>
          <circle cx={640} cy={300} r={90 + 8 * Math.sin(life * 3)} fill={WHITE} opacity={0.06} />
          <text x={640} y={348} textAnchor="middle" fontSize={140 * (0.92 + 0.08 * qOp) * (1 + 0.04 * Math.sin(life * 3))} fontWeight={800} fontFamily="inherit" fill={WHITE} style={{ paintOrder: 'stroke', stroke: '#0b1222', strokeWidth: 10 }}>
            ?
          </text>
          <Label x={640} y={420} text="where does it live?" size={32} weight={700} color={WHITE} />
        </g>
      )}

      {/* the behavior's thread, its pings and labels */}
      <Thread view={view} sites={SITES} lifts={siteLift} p={g(scene.thread)} op={g(scene.threadOp)} />
      {every > 0 &&
        every < 1 &&
        sitePt.map(([x, y], i) => {
          const u = stag(every, i, SITES.length, 1.4);
          if (u <= 0 || u >= 1) return null;
          return <ellipse key={i} cx={x} cy={y} rx={12 + 40 * u} ry={(12 + 40 * u) * 0.6} fill="none" stroke={AMBER_LIT} strokeWidth={3} opacity={1 - u} />;
        })}
      {miss > 0.003 && (() => {
        const [ex, ey] = sitePt[MISSED[0]];
        const [fx, fy] = sitePt[MISSED[1]];
        const tx = Math.max(ex, fx) + 70;
        const ty = (ey + fy) / 2 + 10;
        return (
          <g opacity={miss}>
            {[[ex, ey], [fx, fy]].map(([x, y], k) => (
              <g key={k}>
                <ellipse cx={x} cy={y} rx={28} ry={18} fill="none" stroke={ROSE} strokeWidth={3.5} />
                <line x1={x + 26} y1={y + (ty - 10 - y) * 0.2} x2={tx - 8} y2={ty - 10} stroke={ROSE} strokeWidth={2} />
              </g>
            ))}
            <Label x={tx} y={ty} text="missed" anchor="start" size={30} weight={700} color={ROSE} />
          </g>
        );
      })()}

      {/* the edit itself: one small pencil on one tile */}
      {g(scene.edit) > 0.003 && (
        <g opacity={g(scene.edit)} transform={`translate(${editPt[0] + 4}, ${editPt[1] - 8}) rotate(40)`}>
          <rect x={-4} y={-34} width={9} height={28} rx={2} fill="#e2e8f0" />
          <polygon points="-4,-6 5,-6 0.5,3" fill={AMBER_LIT} />
          <rect x={-4} y={-38} width={9} height={5} rx={1.5} fill={ROSE} />
        </g>
      )}
      <Label x={editPt[0] - 22} y={editPt[1] - 34} text="the edit" size={24} anchor="end" color={SOFT} opacity={g(scene.edit)} />
      <Label x={470} y={142} text="one behavior, several files" size={32} weight={700} color={AMBER} opacity={g(scene.sev)} />
      <Label x={470} y={190} text="no map" size={30} weight={700} color={ROSE} opacity={g(scene.noMap)} />
      <Label x={sitePt[5][0]} y={sitePt[5][1] - 52} text="every spot" size={30} weight={700} color={AMBER_LIT} opacity={g(scene.everyTag)} />

      {/* the planner */}
      <Lens id={ID} view={view} X={LX} Y={LY} R={Math.min(spotR, 90)} op={lensOp} spot={1 - clamp01((spotR - 60) / 60)} />
      <Label x={lx - 46} y={ly + 10} text="planner" anchor="end" size={28} weight={700} color={WHITE} opacity={g(scene.lensName) * lensOp} />
      <Tag x={lx + 50} y={ly - 4} text="read" anchor="start" color={WHITE} opacity={read * lensOp} />
      {(() => {
        const [ex, ey] = tileAt(P, 20, SEARCH_ROW, 0);
        const sOp = g(scene.searchTag);
        return <Tag x={ex} y={ey - 32} text="search" color={WHITE} opacity={sOp} />;
      })()}
      {tokens > 0.003 && (
        <g opacity={tokens}>
          {Array.from({ length: 40 }, (_, i) => {
            const age = (life * 0.9 + hash(i + 3)) % 1;
            const x = lx + (hash(i + 50) - 0.5) * 40 + (hash(i + 9) - 0.5) * 90 * age;
            const y = ly - 34 - age * 105;
            return <rect key={i} x={x - 6} y={y - 3.5} width={12} height={7} rx={2} fill={mix(AMBER, ROSE, age)} opacity={(1 - age) * 0.95} />;
          })}
          <Label x={lx + 62} y={ly - 58} text="tokens" anchor="start" size={30} weight={700} color={AMBER} />
        </g>
      )}

      <Label x={470} y={118} text="behavior localization" size={46} weight={800} color={WHITE} opacity={g(scene.title)} />

      {/* how many of the reference files the planner found */}
      {meters > 0.003 && (
        <g opacity={meters}>
          <Label x={880} y={192} text="reference files found" anchor="start" size={28} weight={700} color={WHITE} />
          <Label x={880} y={226} text="vs. a stronger model’s plan" anchor="start" size={22} color={DIM} />
          {[
            { name: 'Codex', v: 55.4, p: g(scene.fillA), y: 300 },
            { name: 'Terminus-2', v: 74.7, p: g(scene.fillB), y: 420 },
          ].map((m) => {
            const W = 344;
            const fw = (W * m.v * m.p) / 100;
            return (
              <g key={m.name}>
                <Label x={880} y={m.y} text={m.name} anchor="start" size={30} weight={700} color={SOFT} />
                <Label x={1224} y={m.y + 2} text={`${m.v}%`} anchor="end" size={54} weight={800} color={WHITE} opacity={clamp01(m.p * 2.5)} />
                <rect x={880} y={m.y + 18} width={W} height={30} rx={6} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="7 5" opacity={0.9} />
                <rect x={880} y={m.y + 18} width={fw} height={30} rx={6} fill={GREY} />
              </g>
            );
          })}
        </g>
      )}

      {/* the Handbook */}
      {page > 0.003 && (
        <g>
          {SITES.map((_, i) => {
            const u = stag(anchors, i, SITES.length, 2);
            if (u <= 0) return null;
            const [tx, ty] = sitePt[i];
            const ox = l3.x + 4;
            const oy = l3.y + l3.h * (0.25 + 0.1 * i);
            const d = `M${ox},${oy} C${ox - 120},${oy} ${tx + 60},${ty - 90} ${tx},${ty - 6}`;
            return (
              <g key={i}>
                <path d={d} pathLength={1} strokeDasharray={`${u} 1`} fill="none" stroke={SKY} strokeWidth={2} strokeOpacity={0.85} />
                <circle cx={ox} cy={oy} r={4} fill={SKY_LIT} opacity={u} />
                <circle cx={tx} cy={ty - 6} r={5} fill={SKY_LIT} opacity={clamp01(u * 3 - 2)} />
              </g>
            );
          })}
          <Page id={ID} x={PAGE.x} y={pageY} w={PAGE.w} h={PAGE.h} split={split} op={Math.min(1, page * 2)} glow={g(scene.glow)} titleSize={27} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
