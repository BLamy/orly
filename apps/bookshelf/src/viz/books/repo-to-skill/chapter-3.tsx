// The Missing Layer, chapter 3: the whole library as a field of 5,353 skill dots, sorted into 20 areas and 178
// families; a request narrows it to one lit branch while everything else stays dark.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { C, FONT, Glow, Label, Padlock, Pill, SkillCard, clamp, lerp, mix, smooth, stag } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'repo-to-skill-3';

// ── the library: 20 areas, 178 families, 1,000 repositories, 5,353 skills ──
const N_AREAS = 20;
const N_REPOS = 1000;
const TILE = { x0: 420, y0: 62, pw: 160, ph: 120, w: 148, h: 108 };
const tileRect = (a: number) => ({ x: TILE.x0 + (a % 5) * TILE.pw + 6, y: TILE.y0 + Math.floor(a / 5) * TILE.ph + 6, w: TILE.w, h: TILE.h });
const famCount = Array.from({ length: N_AREAS }, (_, a) => (a === 4 || a === 13 ? 8 : 9)); // 18 × 9 + 2 × 8 = 178
const famStart: number[] = [];
famCount.reduce((acc, n, a) => ((famStart[a] = acc), acc + n), 0);
const N_FAMS = famCount.reduce((a, b) => a + b, 0);
type Repo = { area: number; fam: number; local: number; x: number; y: number; bx: number; by: number; n: number };
const REPOS: Repo[] = [];
for (let a = 0; a < N_AREAS; a++) {
  const t = tileRect(a);
  const nf = famCount[a];
  const bandW = (t.w - 8) / nf;
  for (let f = 0; f < nf; f++) {
    const m = Math.floor(50 / nf) + (f < 50 % nf ? 1 : 0);
    const pitch = (t.h - 12) / m;
    for (let j = 0; j < m; j++) {
      const r = REPOS.length;
      const th = r * 2.399963;
      const rr = 232 * Math.sqrt((r + 0.5) / N_REPOS);
      REPOS.push({
        area: a,
        fam: famStart[a] + f,
        local: f,
        x: t.x + 4 + (f + 0.5) * bandW + (j % 2 ? 1 : -1) * bandW * 0.16,
        y: t.y + 6 + (j + 0.5) * pitch,
        bx: 820 + rr * Math.cos(th),
        by: 300 + rr * Math.sin(th),
        n: (r * 37) % 1000 < 353 ? 6 : 5, // 1,000 × 5 + 353 = 5,353
      });
    }
  }
}
const rand = mulberry32(7);
const DOTS = (() => {
  const total = REPOS.reduce((a, r) => a + r.n, 0);
  const ax = new Float32Array(total);
  const ay = new Float32Array(total);
  const bx = new Float32Array(total);
  const by = new Float32Array(total);
  const cx = new Float32Array(total);
  const cy = new Float32Array(total);
  const rep = new Uint16Array(total);
  const appear = new Float32Array(total);
  let i = 0;
  REPOS.forEach((r, ri) => {
    for (let k = 0; k < r.n; k++) {
      const ang = (k / r.n) * Math.PI * 2 + ri;
      ax[i] = 500 + rand() * 720;
      ay[i] = 70 + rand() * 460;
      bx[i] = r.bx + Math.cos(ang) * 2.6;
      by[i] = r.by + Math.sin(ang) * 2.6;
      cx[i] = r.x + Math.cos(ang) * 3.4;
      cy[i] = r.y + Math.sin(ang) * 3.4;
      rep[i] = ri;
      appear[i] = rand();
      i++;
    }
  });
  return { total, ax, ay, bx, by, cx, cy, rep, appear };
})();

// the two likely areas, and the families the request compares in them
const PAIR = [7, 8];
const PAIR_FAMS = [...Array.from({ length: 9 }, (_, f) => famStart[7] + f), ...Array.from({ length: 9 }, (_, f) => famStart[8] + f)];
/** at which tag each pair family is ruled out (1..4); 5 = it survives */
const KNOCK = [2, 1, 3, 1, 5, 1, 1, 2, 1, 1, 2, 1, 1, 4, 1, 3, 2, 1];
const ONE_FAM = PAIR_FAMS[4];
const repoIn = (fam: number, which: 'mid') => {
  const rs = REPOS.map((r, i) => ({ r, i })).filter(({ r }) => r.fam === fam);
  return which === 'mid' ? rs[Math.floor(rs.length / 2)].i : rs[0].i;
};
const R_STAR = repoIn(ONE_FAM, 'mid');
const EXACT = [4, 8, 13].map((k) => PAIR_FAMS[k]);
const REJECT = [
  { fam: PAIR_FAMS[1], text: 'keyword-only', top: true },
  { fam: PAIR_FAMS[6], text: 'dependency-only', top: false },
  { fam: PAIR_FAMS[11], text: 'optional', top: true },
  { fam: PAIR_FAMS[16], text: 'example-only', top: false },
];
const R_TWO = repoIn(famStart[12] + 3, 'mid');
const famCenter = (fam: number) => {
  const a = REPOS.find((r) => r.fam === fam)!.area;
  const t = tileRect(a);
  const f = fam - famStart[a];
  const bandW = (t.w - 8) / famCount[a];
  return { x: t.x + 4 + (f + 0.5) * bandW, y0: t.y, y1: t.y + t.h };
};

// the view: world point (x, y) is drawn at ANCHOR, scaled by k
const ANCHOR = { x: 820, y: 300 };
type View = { x: number; y: number; k: number };
const HOME: View = { x: 820, y: 300, k: 1 };
const pairRect = { x: tileRect(7).x, y: tileRect(7).y, w: tileRect(8).x + TILE.w - tileRect(7).x, h: TILE.h };
const ZOOM: View = { x: pairRect.x + pairRect.w / 2, y: pairRect.y + pairRect.h / 2, k: 760 / pairRect.w };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // L0: the dots arrive and count; then they gather into repositories
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: 0, dur: voice.on(0, 'verified'), ease: (u) => u * (2 - u) });
  const n5000 = tl.channel('n5000', 0);
  tl.tween(n5000, 1, { at: 0.1, dur: 0.4, ease: ease.enter });
  const gather = tl.channel('gather', 0);
  tl.tween(gather, 1, { at: voice.on(0, 'one'), dur: 1.6, ease: ease.move });
  const vname = tl.channel('vname', 0);
  tl.tween(vname, 1, { at: voice.on(0, 'verified'), dur: 0.5, ease: ease.enter });
  const n1000 = tl.channel('n1000', 0);
  tl.tween(n1000, 1, { at: voice.on(0, 'one'), dur: 0.5, ease: ease.enter });

  // L1: the taxonomy
  const shrink = tl.channel('shrink', 0); // the first two numbers step aside
  tl.tween(shrink, 1, { at: voice.at(1), dur: 0.8, ease: ease.move });
  const fixed = tl.channel('fixed', 0);
  tl.tween(fixed, 1, { at: voice.on(1, 'taxonomy'), dur: 0.5, ease: ease.enter });
  const sort = tl.channel('sort', 0);
  tl.tween(sort, 1, { at: voice.on(1, 'organizes'), dur: 1.8, ease: ease.move });
  const tiles = tl.channel('tiles', 0);
  tl.tween(tiles, 1, { at: voice.on(1, 'twenty'), dur: 0.6, ease: ease.enter });
  const fams = tl.channel('fams', 0);
  tl.tween(fams, 1, { at: voice.on(1, 'one'), dur: voice.after(1, 'seventy-eight') - voice.on(1, 'one'), ease: ease.linear });

  // L2: never the whole library; a request becomes a beam
  const l2 = voice.at(2);
  const step2 = tl.channel('step2', 0); // the first numbers leave; the taxonomy numbers move up
  tl.tween(step2, 1, { at: l2, dur: 0.8, ease: ease.move });
  const ctx = tl.channel('ctx', 0);
  tl.tween(ctx, 1, { at: voice.on(2, 'does'), dur: 0.5, ease: ease.enter });
  const pour = tl.channel('pour', 0);
  tl.tween(pour, 1, { at: voice.on(2, 'pour'), dur: 0.9, ease: ease.move });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(2, 'context'), dur: 0.4, ease: ease.enter });
  const chip = tl.channel('chip', 0);
  tl.tween(chip, 1, { at: voice.on(2, 'concrete'), dur: 0.5, ease: ease.enter });
  const beam = tl.channel('beam', 0);
  tl.tween(beam, 1, { at: voice.on(2, 'beam'), dur: 0.5, ease: ease.enter });
  const narrow = tl.channel('narrow', 0);
  tl.tween(narrow, 1, { at: voice.on(2, 'narrows'), dur: 1.0, ease: ease.move });
  const base = tl.channel('base', 1);
  tl.tween(base, 0.14, { at: voice.on(2, 'narrows'), dur: 1.0, ease: ease.move });

  // L3: two areas; families compared tag by tag
  const l3 = voice.at(3);
  tl.tween(ctx, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(step2, 2, { at: l3, dur: 0.6, ease: ease.move });
  const view = tl.channel<View>('view', HOME);
  tl.tween(view, ZOOM, { at: voice.on(3, 'one'), dur: 1.4, ease: ease.move });
  tl.tween(beam, 0, { at: voice.on(3, 'one'), dur: 0.8, ease: ease.move });
  const areaTag = tl.channel('areaTag', 0);
  tl.tween(areaTag, 1, { at: voice.on(3, 'one'), dur: 0.5, ease: ease.enter });
  const knock = tl.channel('knock', 0);
  const tag = tl.channel('tag', 0);
  ['capability', 'task', 'format', 'runtime'].forEach((w, i) => {
    tl.tween(tag, i + 1, { at: voice.on(3, w), dur: 0.4, ease: ease.enter });
    tl.tween(knock, i + 1, { at: voice.on(3, w) + 0.2, dur: 0.7, ease: ease.move });
  });

  // L4: verified first, then classified
  const l4 = voice.at(4);
  tl.tween(chip, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(tag, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(areaTag, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(knock, 0, { at: l4, dur: 0.8, ease: ease.move });
  tl.tween(base, 0.55, { at: l4, dur: 0.8, ease: ease.move });
  const star = tl.channel('star', 0);
  tl.tween(star, 1, { at: l4 + 0.2, dur: 0.5, ease: ease.enter });
  const vcheck = tl.channel('vcheck', 0);
  tl.tween(vcheck, 1, { at: voice.on(4, 'after'), dur: 0.6, ease: ease.enter });
  const assign = tl.channel('assign', 0);
  tl.tween(assign, 1, { at: voice.on(4, 'verification'), dur: 0.7, ease: ease.move });
  const field = tl.channel('field', 0);
  ['repository', 'rationale', 'confidence'].forEach((w, i) => tl.tween(field, i + 1, { at: voice.on(4, w), dur: 0.5, ease: ease.enter }));

  // L5: several exact routes; four kinds rejected
  const l5 = voice.at(5);
  tl.tween(assign, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(vcheck, 0, { at: l5, dur: 0.5, ease: ease.move });
  const exact = tl.channel('exact', 0);
  tl.tween(exact, 1, { at: voice.on(5, 'several'), dur: 1.0, ease: ease.draw });
  const rej = tl.channel('rej', 0);
  ['keyword-only', 'dependency-only', 'optional', 'example-only'].forEach((w, i) => tl.tween(rej, i + 1, { at: voice.on(5, w), dur: 0.5, ease: ease.enter }));

  // L6: one family, one entry skill, one component
  const l6 = voice.at(6);
  tl.tween(exact, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(rej, 0, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(base, 0.12, { at: l6, dur: 0.7, ease: ease.move });
  const oneFam = tl.channel('oneFam', 0);
  tl.tween(oneFam, 1, { at: l6, dur: 0.6, ease: ease.enter });
  const entry = tl.channel('entry', 0);
  tl.tween(entry, 1, { at: voice.on(6, 'opens'), dur: 0.9, ease: ease.move });
  const comp = tl.channel('comp', 0);
  tl.tween(comp, 1, { at: voice.on(6, 'only'), dur: 0.5, ease: ease.enter });

  // L7: the updater
  const l7 = voice.at(7);
  tl.tween(entry, 0, { at: l7, dur: 0.6, ease: ease.move });
  tl.tween(comp, 0, { at: l7, dur: 0.6, ease: ease.move });
  tl.tween(oneFam, 0, { at: l7, dur: 0.6, ease: ease.move });
  tl.tween(star, 0, { at: l7, dur: 0.6, ease: ease.move });
  tl.tween(view, HOME, { at: l7, dur: 1.3, ease: ease.move });
  tl.tween(base, 1, { at: l7, dur: 1.0, ease: ease.move });
  tl.tween(narrow, 0, { at: l7, dur: 1.0, ease: ease.move });
  const machine = tl.channel('machine', 0);
  tl.tween(machine, 1, { at: voice.on(7, 'rebuilds'), dur: 0.6, ease: ease.enter });
  const idx = tl.channel('idx', 0);
  ['taxonomy', 'repository', 'assignment'].forEach((w, i) => tl.tween(idx, i + 1, { at: voice.on(7, w), dur: 0.6, ease: ease.move }));
  const print = tl.channel('print', 0);
  tl.tween(print, 1, { at: voice.on(7, 'indexes'), dur: 1.4, ease: ease.linear });
  const pen = tl.channel('pen', 0);
  tl.tween(pen, 1, { at: voice.on(7, 'hand-edited'), dur: 0.5, ease: ease.enter });

  // L8: stage, swap under a lock, restore
  const l8 = voice.at(8);
  tl.tween(machine, 0, { at: l8, dur: 0.6, ease: ease.move });
  tl.tween(pen, 0, { at: l8, dur: 0.6, ease: ease.move });
  const staged = tl.channel('staged', 0);
  tl.tween(staged, 1, { at: voice.on(8, 'stages'), dur: 0.7, ease: ease.enter });
  const routerIn = tl.channel('routerIn', 0);
  tl.tween(routerIn, 1, { at: voice.on(8, 'router'), dur: 0.5, ease: ease.pop });
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(8, 'swaps'), dur: 1.0, ease: ease.move });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(8, 'swaps'), dur: 0.4, ease: ease.enter });
  const shut = tl.channel('shut', 0);
  tl.tween(shut, 1, { at: voice.on(8, 'lock'), dur: 0.3, ease: ease.pop });
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: voice.on(8, 'restores'), dur: 0.3, ease: ease.enter });
  tl.tween(swap, 0, { at: voice.on(8, 'restores') + 0.4, dur: 1.1, ease: ease.move });
  tl.tween(shut, 0, { at: voice.on(8, 'fails'), dur: 0.3, ease: ease.move });
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: voice.on(8, 'stages'), dur: 0.5, ease: ease.enter });
  tl.tween(steps, 2, { at: voice.on(8, 'swaps'), dur: 0.5, ease: ease.enter });
  tl.tween(steps, 3, { at: voice.on(8, 'restores'), dur: 0.5, ease: ease.enter });

  // L9: progressive disclosure
  const l9 = voice.at(9);
  tl.tween(staged, 0, { at: l9, dur: 0.5, ease: ease.move });
  tl.tween(lock, 0, { at: l9, dur: 0.5, ease: ease.move });
  tl.tween(steps, 0, { at: l9, dur: 0.5, ease: ease.move });
  tl.tween(base, 0.1, { at: l9, dur: 1.0, ease: ease.move });
  const chip2 = tl.channel('chip2', 0);
  tl.tween(chip2, 1, { at: voice.on(9, 'request'), dur: 0.5, ease: ease.enter });
  const br1 = tl.channel('br1', 0);
  const br2 = tl.channel('br2', 0);
  tl.tween(br1, 1, { at: voice.on(9, 'routed'), dur: 1.0, ease: ease.draw });
  tl.tween(br2, 1, { at: voice.on(9, 'needs'), dur: 1.0, ease: ease.draw });
  const rest = tl.channel('rest', 0);
  tl.tween(rest, 1, { at: voice.on(9, 'rest'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, count, n5000, vname, gather, n1000, shrink, fixed, sort, tiles, fams, step2, ctx, pour, cross, chip, beam, narrow,
    base, view, areaTag, knock, tag, star, vcheck, assign, field, exact, rej, oneFam, entry, comp, machine, idx, print,
    pen, staged, routerIn, swap, lock, shut, fail, steps, chip2, br1, br2, rest,
  };
}
const scene = buildScene();

const toScreen = (v: View, x: number, y: number, shift = 0): [number, number] => [ANCHOR.x + (x - v.x) * v.k + shift, ANCHOR.y + (y - v.y) * v.k];
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

// per-frame brightness of each repository (0..1), from the scene's state
function repoLevels(s: SceneState): Float32Array {
  const lv = new Float32Array(N_REPOS);
  const base = s.get(scene.base);
  const narrow = s.get(scene.narrow);
  const knock = s.get(scene.knock);
  const oneFam = s.get(scene.oneFam);
  const star = s.get(scene.star);
  const exact = s.get(scene.exact);
  const br1 = s.get(scene.br1);
  const br2 = s.get(scene.br2);
  const print = s.get(scene.print);
  const famLv = new Float32Array(N_FAMS);
  famLv.fill(base);
  for (const a of PAIR) for (let f = 0; f < famCount[a]; f++) famLv[famStart[a] + f] = Math.max(base, narrow);
  PAIR_FAMS.forEach((fam, i) => {
    const out = clamp(knock - (KNOCK[i] - 1));
    famLv[fam] = lerp(famLv[fam], 0.14, out);
  });
  if (oneFam > 0) famLv[ONE_FAM] = Math.max(famLv[ONE_FAM], oneFam);
  if (exact > 0) for (const f of EXACT) famLv[f] = Math.max(famLv[f], lerp(famLv[f], 1, exact));
  for (let r = 0; r < N_REPOS; r++) {
    let v = famLv[REPOS[r].fam];
    if (print > 0 && print < 1) {
      const sweep = (REPOS[r].x - 420) / 800;
      const d = Math.abs(print * 1.2 - 0.1 - sweep);
      v = Math.min(1, v + Math.max(0, 0.9 - d * 8));
    }
    lv[r] = v;
  }
  if (star > 0) lv[R_STAR] = Math.max(lv[R_STAR], star);
  if (br1 > 0.5) lv[R_STAR] = 1;
  if (br2 > 0.5) lv[R_TWO] = 1;
  return lv;
}

function drawField(ctx: CanvasRenderingContext2D, s: SceneState) {
  const count = s.get(scene.count);
  const gather = s.get(scene.gather);
  const sort = s.get(scene.sort);
  const v = s.get(scene.view);
  const swap = smooth(s.get(scene.swap));
  const shift = swap * 520;
  const fieldO = 1 - swap * 0.8;
  const lv = repoLevels(s);
  const life = s.get(scene.life);
  const r0 = 1.55 * Math.sqrt(v.k);
  const buckets: number[][] = Array.from({ length: 10 }, () => []);
  const pos = new Float32Array(DOTS.total * 2);
  for (let i = 0; i < DOTS.total; i++) {
    const vis = clamp((count * 1.08 - DOTS.appear[i]) * 12);
    if (vis <= 0) continue;
    const ri = DOTS.rep[i];
    const repo = REPOS[ri];
    const g = smooth(clamp(gather * 1.5 - (Math.hypot(repo.bx - 820, repo.by - 300) / 232) * 0.5));
    const so = smooth(stag(sort, repo.area, N_AREAS, 6));
    let x = lerp(DOTS.ax[i], DOTS.bx[i], g);
    let y = lerp(DOTS.ay[i], DOTS.by[i], g);
    // a slow drift while the dots are loose
    const loose = 1 - g;
    x += loose * Math.sin(life * 0.6 + i) * 3;
    y += loose * Math.cos(life * 0.5 + i * 1.7) * 3;
    x = lerp(x, DOTS.cx[i], so);
    y = lerp(y, DOTS.cy[i], so);
    const [sx, sy] = toScreen(v, x, y, shift);
    if (sx < -10 || sx > 1290 || sy < -10 || sy > 730) continue;
    pos[i * 2] = sx;
    pos[i * 2 + 1] = sy;
    const b = Math.min(9, Math.floor(lv[ri] * vis * 9.99));
    buckets[b].push(i);
  }
  for (let b = 0; b < 10; b++) {
    if (!buckets[b].length) continue;
    const u = b / 9;
    ctx.fillStyle = u < 0.6 ? mix('#16302f', C.teal, u / 0.6) : mix(C.teal, '#a6fff4', (u - 0.6) / 0.4);
    ctx.globalAlpha = fieldO * (0.35 + 0.65 * u);
    ctx.beginPath();
    for (const i of buckets[b]) {
      ctx.moveTo(pos[i * 2] + r0, pos[i * 2 + 1]);
      ctx.arc(pos[i * 2], pos[i * 2 + 1], r0 * (u > 0.9 ? 1.25 : 1), 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function Stat({ x, y, num, name, size, o, name2, below = 0, nameO = 1 }: { x: number; y: number; num: string; name: string; size: number; o: number; name2?: string; below?: number; nameO?: number }) {
  if (o <= 0.001) return null;
  const w = num.length * size * 0.58;
  const ns = Math.max(22, size * 0.32);
  return (
    <g opacity={o}>
      <Label x={x} y={y} size={size} anchor="start" weight={800} color={C.tealHi}>
        {num}
      </Label>
      <Label x={lerp(x + w + 14, x + 4, below)} y={lerp(name2 ? y - ns * 0.6 : y + size * 0.05, y + size * 0.72, below)} size={ns} anchor="start" weight={600} color={C.text} opacity={nameO}>
        {name}
      </Label>
      {name2 && (
        <Label x={x + w + 14} y={y + ns * 0.65} size={ns} anchor="start" weight={600} color={C.text}>
          {name2}
        </Label>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const v = s.get(scene.view);
  const swap = smooth(s.get(scene.swap));
  const shift = swap * 520;
  const shrink = smooth(s.get(scene.shrink));
  const step2 = s.get(scene.step2);
  const st2 = smooth(clamp(step2));
  const st3 = smooth(clamp(step2 - 1));
  const tilesO = s.get(scene.tiles) * (1 - swap * 0.8);
  const famsU = s.get(scene.fams);
  const tf = `translate(${ANCHOR.x + shift},${ANCHOR.y}) scale(${v.k}) translate(${-v.x},${-v.y})`;
  const count = s.get(scene.count);
  const n5000 = s.get(scene.n5000);

  // L2 geometry
  const chipO = s.get(scene.chip);
  const CHIP = { x: 60, y: 250, w: 320 };
  const narrow = smooth(s.get(scene.narrow));
  const pr0 = toScreen(v, pairRect.x, pairRect.y);
  const pr1 = toScreen(v, pairRect.x + pairRect.w, pairRect.y + pairRect.h);

  // L4-L6: the chosen repository on screen
  const [rx, ry] = toScreen(v, REPOS[R_STAR].x, REPOS[R_STAR].y);
  const star = s.get(scene.star);

  return (
    <g fontFamily={FONT}>
      {/* the field's frame: area tiles and family bands */}
      {tilesO > 0.001 && (
        <g transform={tf} opacity={tilesO}>
          {Array.from({ length: N_AREAS }, (_, a) => {
            const t = tileRect(a);
            const brLit = (a === REPOS[R_STAR].area ? s.get(scene.br1) : 0) + (a === REPOS[R_TWO].area ? s.get(scene.br2) : 0);
            const lit = Math.max(PAIR.includes(a) ? narrow * (1 - s.get(scene.oneFam)) : 0, clamp(brLit));
            const printed = (() => {
              const p = s.get(scene.print);
              if (p <= 0 || p >= 1) return 0;
              const d = Math.abs(p * 1.2 - 0.1 - (t.x + t.w / 2 - 420) / 800);
              return Math.max(0, 1 - d * 6);
            })();
            const dimO = Math.max(lit, 1 - (1 - s.get(scene.base)) * (PAIR.includes(a) ? 1 - narrow : 1) * 0.7);
            return (
              <g key={a}>
                <rect x={t.x} y={t.y} width={t.w} height={t.h} rx={8} fill={C.teal} fillOpacity={0.04 + 0.08 * lit + 0.15 * printed} stroke={mix('#2f5b5a', C.tealHi, Math.max(lit, printed))} strokeWidth={Math.max(lit, printed) > 0.5 ? 2.5 : 1.4} vectorEffect="non-scaling-stroke" opacity={dimO} />
                {Array.from({ length: famCount[a] - 1 }, (_, f) => {
                  const g = famStart[a] + f + 1;
                  const u = clamp(famsU * (N_FAMS + 20) - g);
                  if (u <= 0) return null;
                  const bandW = (t.w - 8) / famCount[a];
                  const x = t.x + 4 + (f + 1) * bandW;
                  return <line key={f} x1={x} y1={t.y + 8} x2={x} y2={t.y + 8 + (t.h - 16) * u} stroke="#3c6e6b" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={dimO * 0.8} />;
                })}
              </g>
            );
          })}
        </g>
      )}
      {(() => {
        const o = 1 - s.get(scene.tiles);
        if (o <= 0.001) return null;
        const g = smooth(s.get(scene.gather));
        return (
          <g opacity={o}>
            <defs>
              <radialGradient id={`${ID}-neb`}>
                <stop offset="0" stopColor={C.teal} stopOpacity="0.32" />
                <stop offset="0.6" stopColor={C.teal} stopOpacity="0.1" />
                <stop offset="1" stopColor={C.teal} stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx={lerp(860, 820, g)} cy={300} rx={lerp(440, 300, g) * (1 + 0.03 * Math.sin(life))} ry={lerp(300, 300, g)} fill={`url(#${ID}-neb)`} opacity={clamp(s.get(scene.count) * 3)} />
          </g>
        );
      })()}
      <CanvasLayer state={s} draw={drawField} />

      {/* L0-L2: the numbers */}
      <Stat
        x={60}
        y={lerp(150, 92, shrink)}
        num={count >= 0.999 ? '5,000+' : fmt(Math.min(5000, count * 5353))}
        name="verified skills"
        size={lerp(96, 50, shrink)}
        o={n5000 * (1 - st2)}
        below={1 - shrink}
        nameO={s.get(scene.vname)}
      />
      <Stat x={60} y={lerp(350, 168, shrink)} num="1,000" name="ML repositories" size={lerp(96, 50, shrink)} o={s.get(scene.n1000) * (1 - st2)} below={1 - shrink} />
      <Label x={60} y={lerp(250, 60, st2)} size={22} anchor="start" weight={600} color={C.muted} opacity={s.get(scene.fixed) * (1 - st2)}>
        taxonomy fixed first
      </Label>
      <Stat x={60} y={lerp(320, 80, st2)} num="20" name="areas" size={lerp(84, 44, st2)} o={s.get(scene.tiles) * (1 - st3)} />
      <Stat
        x={60}
        y={lerp(440, 146, st2)}
        num={fmt(Math.min(178, famsU * 178))}
        name="capability"
        name2="families"
        size={lerp(84, 44, st2)}
        o={(famsU > 0 ? 1 : 0) * clamp(famsU * 8) * (1 - st3)}
      />

      {/* L2: the agent's context stays small; the request becomes a beam */}
      {s.get(scene.ctx) > 0.001 && (
        <g opacity={s.get(scene.ctx)}>
          <rect x={60} y={360} width={320} height={120} rx={18} fill="#141b24" stroke={C.slateRim} strokeWidth={2.5} strokeOpacity={0.7} />
          <Label x={220} y={390} size={26} weight={700} color={C.slateRim}>
            the agent's context
          </Label>
          {(() => {
            const p = s.get(scene.pour);
            const c = s.get(scene.cross);
            const path = `M 440 300 C 410 330 400 380 386 410`;
            return (
              <g>
                <path d={path} fill="none" stroke={C.muted} strokeWidth={4} strokeDasharray={`${110 * p} 200`} strokeLinecap="round" />
                {[0, 1, 2, 3, 4].map((k) => {
                  const u = clamp(p * 1.4 - k * 0.1) * (1 - c);
                  if (u <= 0 || u >= 1) return null;
                  return <circle key={k} cx={lerp(440, 390, u)} cy={lerp(300, 405, u)} r={4} fill={C.teal} />;
                })}
                <g opacity={c} stroke={C.red} strokeWidth={7} strokeLinecap="round">
                  <line x1={398} y1={330} x2={438} y2={370} />
                  <line x1={438} y1={330} x2={398} y2={370} />
                </g>
                <Label x={220} y={442} size={24} weight={700} color={C.redHi} opacity={c}>
                  never the whole library
                </Label>
              </g>
            );
          })()}
        </g>
      )}
      {chipO > 0.001 && (
        <g opacity={chipO}>
          {s.get(scene.beam) > 0.001 &&
            (() => {
              const b = s.get(scene.beam);
              const farX = lerp(1220, pr0[0], narrow);
              const y0 = lerp(70, pr0[1], narrow);
              const y1 = lerp(540, pr1[1], narrow);
              return (
                <g opacity={b}>
                  <defs>
                    <linearGradient id={`${ID}-beam`} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor={C.run} stopOpacity="0.55" />
                      <stop offset="1" stopColor={C.run} stopOpacity="0.06" />
                    </linearGradient>
                  </defs>
                  <path d={`M ${CHIP.x + CHIP.w} ${CHIP.y - 6} L ${farX} ${y0} L ${farX} ${y1} L ${CHIP.x + CHIP.w} ${CHIP.y + 6} Z`} fill={`url(#${ID}-beam)`} />
                </g>
              );
            })()}
          <rect x={CHIP.x} y={CHIP.y - 30} width={CHIP.w} height={60} rx={30} fill="#1d2430" stroke={C.run} strokeWidth={2.5} />
          <circle cx={CHIP.x + 34} cy={CHIP.y - 3} r={11} fill="none" stroke={C.run} strokeWidth={3.5} />
          <line x1={CHIP.x + 42} y1={CHIP.y + 5} x2={CHIP.x + 50} y2={CHIP.y + 13} stroke={C.run} strokeWidth={4} strokeLinecap="round" />
          <Label x={CHIP.x + 64} y={CHIP.y + 1} size={26} anchor="start" weight={600}>
            an example request
          </Label>
          {/* L3: the four things it compares */}
          {['capability', 'task surface', 'data format', 'runtime intent'].map((t, i) => {
            const a = clamp(s.get(scene.tag) - i);
            if (a <= 0.001) return null;
            return (
              <g key={i} opacity={a}>
                <path d={`M ${CHIP.x + 34} ${CHIP.y + 30} V ${CHIP.y + 74 + i * 48} h 26`} fill="none" stroke="#5d6b7d" strokeWidth={2} />
                <Pill x={CHIP.x + 64} y={CHIP.y + 74 + i * 48} text={t} size={24} anchor="start" stroke={C.tealHi} color={C.text} fill="#14252a" />
              </g>
            );
          })}
        </g>
      )}
      <Label x={(pr0[0] + pr1[0]) / 2} y={pr0[1] - 34} size={30} weight={700} color={C.tealHi} opacity={s.get(scene.areaTag)}>
        1–2 likely areas
      </Label>

      {/* L4: verified first, then classified */}
      {star > 0.001 && (
        <g opacity={star}>
          <circle cx={rx} cy={ry} r={14 + 2 * Math.sin(life * 4)} fill="none" stroke={C.run} strokeWidth={3} />
        </g>
      )}
      {s.get(scene.vcheck) > 0.001 && (
        <g>
          <circle cx={rx + 24} cy={ry - 24} r={16} fill={C.green} opacity={s.get(scene.vcheck)} />
          <path d={`M ${rx + 16} ${ry - 24} l 6 6 l 10 -11`} fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={s.get(scene.vcheck)} />
        </g>
      )}
      {s.get(scene.assign) > 0.001 &&
        (() => {
          const u = smooth(s.get(scene.assign));
          const f = s.get(scene.field);
          const CARD = { x: 50, y: 150, w: 340, h: 290 };
          const rows = ['repository evidence', 'rationale', 'confidence'];
          return (
            <g opacity={clamp(u * 2)}>
              <path d={`M ${rx - 14} ${ry} C ${rx - 120} ${ry} ${CARD.x + CARD.w + 80} ${CARD.y + 60} ${CARD.x + CARD.w} ${CARD.y + 60}`} fill="none" stroke={C.run} strokeWidth={2.5} strokeDasharray={`${400 * u} 600`} />
              <Label x={CARD.x} y={CARD.y - 40} size={26} anchor="start" weight={700} color={C.greenHi}>
                verified first, then classified
              </Label>
              <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={18} fill="#161e28" stroke="#6b7a8e" strokeWidth={2} />
              <Label x={CARD.x + 24} y={CARD.y + 40} size={28} anchor="start" weight={800}>
                assignment
              </Label>
              {rows.map((t, j) => {
                const a = clamp(f - j);
                const y = CARD.y + 100 + j * 64;
                return (
                  <g key={j} opacity={a}>
                    <rect x={CARD.x + 20} y={y - 24} width={CARD.w - 40} height={48} rx={10} fill="#1f2a37" />
                    <path d={`M ${CARD.x + 34} ${y} l 6 6 l 11 -12`} fill="none" stroke={C.tealHi} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={a} />
                    <Label x={CARD.x + 62} y={y} size={24} anchor="start" weight={600}>
                      {t}
                    </Label>
                    {j === 2 && <rect x={CARD.x + 200} y={y - 6} width={100 * a} height={12} rx={6} fill={C.tealHi} opacity={0.8} />}
                  </g>
                );
              })}
            </g>
          );
        })()}

      {/* L5: exact routes and rejected ones */}
      {s.get(scene.exact) > 0.001 && (
        <g>
          {EXACT.map((fam, i) => {
            const c = famCenter(fam);
            const [ex, ey] = toScreen(v, c.x, c.y0);
            const u = clamp(s.get(scene.exact) * 1.5 - i * 0.25);
            const mx = (rx + ex) / 2;
            const my = Math.min(ry, ey) - 60;
            return <path key={i} d={`M ${rx} ${ry} Q ${mx} ${my} ${ex} ${ey + 4}`} fill="none" stroke={C.greenHi} strokeWidth={4} pathLength={100} strokeDasharray={`${100 * u} 100`} strokeLinecap="round" />;
          })}
          <Label x={rx + 60} y={pr0[1] - 104} size={28} weight={700} color={C.greenHi} opacity={s.get(scene.exact)}>
            several exact routes
          </Label>
        </g>
      )}
      {s.get(scene.rej) > 0.001 &&
        REJECT.map((r, i) => {
          const a = clamp(s.get(scene.rej) - i);
          if (a <= 0.001) return null;
          const c = famCenter(r.fam);
          const [ex, ey] = toScreen(v, c.x, r.top ? c.y0 : c.y1);
          const py = r.top ? ey - 40 : ey + 40;
          const px = clamp(ex, 160, 1130);
          return (
            <g key={i} opacity={a}>
              <path d={`M ${rx} ${ry} L ${ex} ${ey}`} stroke={C.red} strokeWidth={3} strokeDasharray="7 7" />
              <Pill x={px} y={py} text={r.text} size={24} color={C.redHi} stroke={C.red} fill="#2a1612" />
            </g>
          );
        })}

      {/* L6: one family opens one entry skill, which opens one component */}
      {s.get(scene.entry) > 0.001 &&
        (() => {
          const u = smooth(s.get(scene.entry));
          const comp = s.get(scene.comp);
          const R = { cx: 220, cy: 200, w: 260, h: 150 };
          const comps = [0, 1, 2, 3].map((i) => ({ cx: 85 + i * 90, cy: 400 }));
          return (
            <g opacity={clamp(u * 1.5)}>
              <path d={`M ${rx - 14} ${ry} C ${rx - 160} ${ry} ${R.cx + R.w / 2 + 120} ${R.cy} ${R.cx + R.w / 2 + 8} ${R.cy}`} fill="none" stroke={C.tealHi} strokeWidth={3} strokeDasharray={`${420 * u} 600`} />
              {comps.map((c, i) => (
                <path key={i} d={`M ${R.cx} ${R.cy + R.h / 2} C ${R.cx} ${R.cy + 110} ${c.cx} ${c.cy - 80} ${c.cx} ${c.cy - 38}`} fill="none" stroke={i === 2 ? mix('#4f7f7b', C.tealHi, comp) : '#3e5f5c'} strokeWidth={i === 2 ? 2 + 2 * comp : 2} />
              ))}
              <SkillCard id={`${ID}-entry`} cx={R.cx} cy={R.cy} w={R.w} h={R.h} lit={[1, 0.15, 0.15]} names={1} nameSize={20} />
              {comps.map((c, i) => (
                <g key={i}>
                  {i === 2 && <Glow x={c.cx} y={c.cy} r={70} color={C.tealHi} opacity={comp} />}
                  <SkillCard id={`${ID}-c${i}`} cx={c.cx} cy={c.cy} w={70} h={70} lit={i === 2 ? [lerp(0.2, 1, comp), lerp(0.1, 1, comp), lerp(0.1, 1, comp)] : [0.2, 0.08, 0.08]} names={0} />
                </g>
              ))}
              <Label x={R.cx + R.w / 2 - 20} y={R.cy - R.h / 2 - 36} size={28} anchor="end" weight={700}>
                entry skill
              </Label>
              <Label x={comps[2].cx} y={470} size={26} weight={700} color={C.tealHi} opacity={comp}>
                one component skill
              </Label>
            </g>
          );
        })()}
      {s.get(scene.oneFam) > 0.001 &&
        (() => {
          const c = famCenter(ONE_FAM);
          const [fx, fy] = toScreen(v, c.x, c.y0);
          return (
            <Label x={fx} y={fy - 34} size={28} weight={700} color={C.tealHi} opacity={s.get(scene.oneFam)}>
              one family
            </Label>
          );
        })()}

      {/* L7: the updater */}
      {s.get(scene.machine) > 0.001 &&
        (() => {
          const m = s.get(scene.machine);
          const idx = s.get(scene.idx);
          const MB = { x: 80, y: 260, w: 280, h: 120 };
          const names = ['taxonomy', 'repository', 'assignment'];
          return (
            <g opacity={m}>
              {names.map((t, i) => {
                const a = clamp(idx - i);
                if (a <= 0.001) return null;
                const y = lerp(60 + i * 0, 96 + i * 50, smooth(a));
                const x = lerp(-100, 100 + i * 14, smooth(a));
                return (
                  <g key={i}>
                    <rect x={x} y={y - 20} width={200} height={40} rx={8} fill="#1f2a37" stroke={C.muted} strokeWidth={1.8} />
                    <Label x={x + 100} y={y} size={22} weight={600}>
                      {t}
                    </Label>
                  </g>
                );
              })}
              <rect x={MB.x} y={MB.y} width={MB.w} height={MB.h} rx={20} fill="#1a2533" stroke={C.slateRim} strokeWidth={2.5} />
              {[0, 1, 2].map((g) => {
                const cx = MB.x + 60 + g * 80;
                const a = life * (g % 2 ? -1.5 : 1.5);
                return (
                  <g key={g} transform={`translate(${cx},${MB.y + 60}) rotate(${(a * 180) / Math.PI})`}>
                    <circle r={20} fill="none" stroke={C.slateRim} strokeWidth={5} strokeDasharray="7 5" />
                    <circle r={6} fill={C.slateRim} />
                  </g>
                );
              })}
              <Label x={MB.x + MB.w / 2} y={MB.y + MB.h + 34} size={26} weight={700} color={C.slateRim}>
                updater
              </Label>
              <path d={`M ${MB.x + MB.w + 8} ${MB.y + 60} h 36 m -12 -12 l 12 12 l -12 12`} fill="none" stroke={C.tealHi} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(s.get(scene.print) * 4)} />
              <Label x={MB.x + MB.w / 2} y={MB.y + MB.h + 74} size={24} weight={600} color={C.tealHi} opacity={clamp(s.get(scene.print) * 4)}>
                pages are generated
              </Label>
              {s.get(scene.pen) > 0.001 && (
                <g opacity={s.get(scene.pen)}>
                  <g transform={`translate(${MB.x + 30},${MB.y + MB.h + 120}) rotate(-35)`}>
                    <rect x={-6} y={-24} width={12} height={40} rx={3} fill={C.muted} />
                    <path d="M -6 16 L 0 28 L 6 16 Z" fill={C.muted} />
                  </g>
                  <line x1={MB.x + 8} y1={MB.y + MB.h + 98} x2={MB.x + 52} y2={MB.y + MB.h + 142} stroke={C.red} strokeWidth={5} strokeLinecap="round" />
                  <Label x={MB.x + 66} y={MB.y + MB.h + 120} size={26} anchor="start" weight={700} color={C.redHi}>
                    never hand-edited
                  </Label>
                </g>
              )}
            </g>
          );
        })()}

      {/* L8: stage, swap under a lock, restore */}
      {s.get(scene.staged) > 0.001 &&
        (() => {
          const o = s.get(scene.staged);
          const sw = swap;
          const fail = s.get(scene.fail);
          const red = fail * (sw > 0.05 || s.get(scene.swap) > 0 ? 1 : 0);
          const x = lerp(70, 470, sw);
          const k = lerp(1, 2.2, sw);
          const tint = mix(C.teal, C.red, red);
          return (
            <g opacity={o}>
              <g transform={`translate(${x},250) scale(${k}) translate(-70,-250)`}>
                <rect x={70} y={240} width={300} height={170} rx={16} fill="#12201f" stroke={tint} strokeWidth={2.5 / k} />
                {Array.from({ length: 60 }, (_, i) => (
                  <circle key={i} cx={92 + (i % 12) * 23} cy={262 + Math.floor(i / 12) * 30} r={3} fill={tint} opacity={0.75} />
                ))}
                <g opacity={s.get(scene.routerIn)}>
                  <rect x={70} y={168} width={300} height={56} rx={14} fill={tint} />
                  <Label x={220} y={197} size={24 / Math.max(1, k * 0.8)} weight={800} color="#04201d">
                    router
                  </Label>
                </g>
              </g>
              <Label x={220} y={445} size={24} weight={700} color={C.tealHi} opacity={1 - clamp(s.get(scene.steps) - 1)}>
                skill tree
              </Label>
            </g>
          );
        })()}
      {s.get(scene.lock) > 0.001 && (
        <g opacity={s.get(scene.lock)}>
          <Padlock x={820} y={56} s={1.1} closed={0.34 + 0.66 * s.get(scene.shut)} color={s.get(scene.shut) > 0.5 ? C.text : C.muted} />
        </g>
      )}
      {s.get(scene.steps) > 0.001 &&
        ['1. stage tree + router', '2. swap under a lock', 'if it fails: restore'].map((t, i) => {
          const a = clamp(s.get(scene.steps) - i);
          const active = Math.round(s.get(scene.steps)) - 1 === i;
          return (
            <Label key={i} x={60} y={60 + i * 40} size={26} anchor="start" weight={700} color={i === 2 ? C.redHi : active ? C.text : C.muted} opacity={a}>
              {t}
            </Label>
          );
        })}

      {/* L9: one request, two thin branches */}
      {s.get(scene.chip2) > 0.001 &&
        (() => {
          const o = s.get(scene.chip2);
          const CH = { x: 60, y: 300, w: 300 };
          const branch = (u: number, ri: number, key: number) => {
            if (u <= 0.001) return null;
            const r = REPOS[ri];
            const [tx, ty] = toScreen(v, r.x, r.y);
            const t = tileRect(r.area);
            const [ax, ay] = toScreen(v, t.x, t.y + t.h / 2);
            const d = `M ${CH.x + CH.w} ${CH.y} C ${CH.x + CH.w + 60} ${CH.y} ${ax - 60} ${ay} ${ax} ${ay} L ${tx} ${ty}`;
            return (
              <g key={key}>
                <path d={d} fill="none" stroke={C.tealHi} strokeWidth={3.5} pathLength={100} strokeDasharray={`${100 * u} 100`} strokeLinecap="round" />
                <g opacity={clamp(u * 3 - 2)}>
                  <Glow x={tx + 18} y={ty - 22} r={40} color={C.tealHi} />
                  <SkillCard id={`${ID}-leaf${key}`} cx={tx + 18} cy={ty - 22} w={30} h={30} lit={[1, 1, 1]} names={0} />
                </g>
              </g>
            );
          };
          return (
            <g opacity={o}>
              {branch(s.get(scene.br1), R_STAR, 1)}
              {branch(s.get(scene.br2), R_TWO, 2)}
              <rect x={CH.x} y={CH.y - 30} width={CH.w} height={60} rx={30} fill="#1d2430" stroke={C.run} strokeWidth={2.5} />
              <circle cx={CH.x + 34} cy={CH.y - 3} r={11} fill="none" stroke={C.run} strokeWidth={3.5} />
              <line x1={CH.x + 42} y1={CH.y + 5} x2={CH.x + 50} y2={CH.y + 13} stroke={C.run} strokeWidth={4} strokeLinecap="round" />
              <Label x={CH.x + 64} y={CH.y + 1} size={26} anchor="start" weight={600}>
                one request
              </Label>
              <Label x={CH.x + 20} y={CH.y + 52} size={22} anchor="start" weight={500} color={C.muted}>
                an example
              </Label>
              <Label x={60} y={170} size={28} anchor="start" weight={700} color={C.tealHi} opacity={s.get(scene.br1)}>
                only the branches
              </Label>
              <Label x={60} y={206} size={28} anchor="start" weight={700} color={C.tealHi} opacity={s.get(scene.br1)}>
                it needs
              </Label>
              <Label x={60} y={430} size={28} anchor="start" weight={700} color={C.muted} opacity={s.get(scene.rest)}>
                the rest stays closed
              </Label>
            </g>
          );
        })()}
    </g>
  );
}

export const vizScene = () => scene;
