// Search the Claim, Keep the Source, chapter 3: one big tree standing on a claim store. The same claim sits at the
// end of five view branches; one branch's drifting names are funnelled into one; the branch settles into broad,
// middle and specific levels; a violet living taxonomy grows beside it on the same store.
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { cameraInterp } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  BLUE,
  BLUE_LIT,
  Card,
  CastDefs,
  Cross,
  GOOD,
  GREY,
  MUTED,
  Magnifier,
  Padlock,
  Page,
  TEXT,
  Tag,
  Tether,
  Tick,
  Txt,
  VIOLET,
  beats,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  textW,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'askchem-3';

// ───────────────────────── the main tree (stage units) ─────────────────────────
const ROOT = { x: 640, y: 520 };
const FORK = { x: 640, y: 400 };
const VIEWS = ['reaction type', 'substance class', 'application', 'technique', 'mechanism'];
const TIPS = [
  { x: 300, y: 270 },
  { x: 470, y: 215 },
  { x: 640, y: 190 },
  { x: 810, y: 215 },
  { x: 980, y: 270 },
];
const APP = 2;
const REACT = 0;
const CARD_W = 84;
const CARD_H = 52;
const SIGN_Y = [470, 425, 380, 335, 290];
const LONE_TOP = { x: 640, y: 200 }; // the single trunk's end in line 0
const PAGE = { x: 58, y: 396, w: 84 };
const SLAB = { y: 524, h: 22, depth: 24 };

// ───────────────────────── the living taxonomy ─────────────────────────
const LROOT = { x: 990, y: 520 };
const LFORK = { x: 990, y: 420 };
const LIMBS = ['principles', 'theories', 'models', 'mechanisms', 'phenomena'];
const LTIPS = [
  { x: 800, y: 360 },
  { x: 890, y: 274 },
  { x: 990, y: 238 },
  { x: 1088, y: 274 },
  { x: 1175, y: 360 },
];
const LIMB_SIZE = 24;
/** the last label is right-aligned to the safe margin so the mechanisms limb clears it */
const limbLabel = (i: number, p: { x: number; y: number }) =>
  i === LTIPS.length - 1 ? { x: 1236, anchor: 'end' as const } : { x: p.x, anchor: 'middle' as const };
const SHRINK_K = 0.74;
const SHRINK_X = 380;

// ───────────────────────── cameras ─────────────────────────
const HOME: CameraState = { x: 640, y: 352, k: 1 };
const ZK = 2.4;
/** a camera that puts a stage point at a chosen spot on the screen */
const focusOn = (p: { x: number; y: number }, sx: number, sy: number, k: number): CameraState => ({
  x: p.x + (640 - sx) / k,
  y: p.y + (360 - sy) / k,
  k,
});
const T_SCREEN = { x: 200, y: 176 };
const CAM_APP = focusOn(TIPS[APP], T_SCREEN.x, T_SCREEN.y, ZK);
const CAM_REACT = focusOn(TIPS[REACT], T_SCREEN.x, T_SCREEN.y, ZK);

// ───────────────────────── the zoomed-in branch (screen units) ─────────────────────────
const TWIG_NAMES = ['biomedicine/antibacterials', 'biomedicine/antimicrobial_therapy', 'biomedicine/antibacterial_therapy', 'biomedicine/antimicrobial/other'];
const TWIG_Y = [176, 258, 340, 422];
const TWIG_END_X = 330;
const LABEL_X = 348;
const CARDS_X = 900;
const LEVEL_Y = [176, 300, 424]; // broad, middle, specific
const LEVEL_NAMES = ['broad', 'middle', 'specific'];
const APP_NODES = [
  { x: T_SCREEN.x, y: LEVEL_Y[0], name: 'application' },
  { x: 360, y: LEVEL_Y[1], name: 'biomedicine' },
  { x: 520, y: LEVEL_Y[2], name: 'antibacterials' },
];
const REACT_NODES = [
  { x: T_SCREEN.x, y: LEVEL_Y[0], name: 'by_reaction_type' },
  { x: 360, y: LEVEL_Y[1], name: 'coupling' },
  { x: 520, y: LEVEL_Y[2], name: 'cross_coupling' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const b = beats(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', HOME, cameraInterp);
  tl.tween(cam, CAM_APP, { at: voice.at(2) - 0.3, dur: 1.5, ease: ease.move });
  tl.tween(cam, CAM_REACT, { at: voice.at(5) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(cam, HOME, { at: voice.at(6) - 0.2, dur: 1.5, ease: ease.move });
  const shrink = b.up('shrink', voice.at(6) - 0.2, 1.5, ease.move);

  // line 0: the lone trunk, five signposts, the wobble
  const trunk = b.up('trunk', 0, 0.8, ease.draw);
  const signs = ['reaction', 'substance', 'application', 'technique', 'mechanism'].map((w, i) => b.up(`sign${i}`, voice.on(0, w), 0.45, ease.pop));
  const wobble = b.up('wobble', voice.on(0, 'One'), voice.end(0) - voice.on(0, 'One'), ease.linear);
  const question = b.life('question', voice.on(0, 'cannot'), voice.on(1, 'places'), 0.5, 0.5);

  // line 1: five branches, the same card at each tip, the store and the source
  const branch = b.up('branch', voice.on(1, 'places'), 1.2, ease.move);
  const copies = b.up('copies', voice.on(1, 'same'), 1.2, ease.linear);
  const store = b.up('store', voice.on(1, 'claim'), 0.7);
  const sameLbl = b.life('sameLbl', voice.on(1, 'several'), voice.at(2) - 0.1, 0.5, 0.4);
  const hop = b.up('hop', voice.on(1, 'finding'), voice.end(1) - voice.on(1, 'finding') + 0.3, ease.linear);
  const source = b.up('source', voice.on(1, 'underlying'), 0.8, ease.draw);

  // zoom: everything but the branch in focus steps back
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.at(2) - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(focus, 0, { at: voice.at(6) - 0.2, dur: 1.0, ease: ease.move });

  // line 2: drifting twigs
  const twigs = b.up('twigs', voice.on(2, 'extracted'), 1.6, ease.linear);
  const pulse = b.up('pulse', voice.on(2, 'Several'), 1.4, ease.linear);
  const drift = b.up('drift', voice.on(2, 'paths'), voice.end(2) - voice.on(2, 'paths') + 0.4, ease.linear);

  // line 3: the alias map
  const alias = b.life('alias', voice.on(3, 'alias'), voice.at(4) + 0.4, 0.5, 0.5);
  const arrows = b.up('arrows', voice.on(3, 'catches'), 1.0, ease.draw);
  const funnel = b.up('funnel', voice.on(3, 'canonical'), 1.2, ease.move);
  const settle = b.up('settle', voice.on(3, 'instead'), 0.8, ease.move);
  const stdName = b.life('stdName', voice.on(3, 'canonical') + 0.6, voice.on(4, 'fixes'), 0.5, 0.4);

  // line 4: levels, latch, magnifier, the two faults
  const ladder = b.up('ladder', voice.on(4, 'stabilized'), 1.2, ease.move);
  const lvl = ['broad', 'middle', 'specific'].map((w, i) => b.up(`lvl${i}`, voice.on(4, w), 0.45, ease.enter));
  const latch = b.up('latch', voice.on(4, 'levels'), 0.4, ease.pop);
  const browse = b.up('browse', voice.on(4, 'for'), 1.1, ease.move);
  const merge = b.up('merge', voice.on(4, 'merge'), 0.9, ease.move);
  const dupes = b.up('dupes', voice.on(4, 'keep'), 0.6, ease.pop);
  const faultsOut = b.up('faultsOut', voice.at(5) - 0.1, 0.5, ease.move);

  // line 5: down the reaction path
  const swapNames = b.up('swapNames', voice.at(5), 0.8, ease.move);
  const path = ['reaction#2', 'coupling', 'cross'].map((w, i) => b.up(`path${i}`, voice.on(5, w), 0.5, ease.enter));
  const cursor = tl.channel('cursor', 0);
  tl.tween(cursor, 0, { at: voice.on(5, 'reaction#2'), dur: 0.01 });
  tl.tween(cursor, 1, { at: voice.on(5, 'coupling') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cursor, 2, { at: voice.on(5, 'cross') - 0.1, dur: 0.6, ease: ease.move });
  const cursorOn = b.life('cursorOn', voice.on(5, 'reaction#2'), voice.at(6), 0.4, 0.5);
  const crumbs = b.life('crumbs', voice.on(5, 'reaction#2'), voice.at(6) + 1.4, 0.4, 0.5);

  // line 6: the living taxonomy
  const living = b.up('living', voice.on(6, 'living'), 1.4, ease.draw);
  const limbs = ['principles', 'theories', 'models', 'mechanisms', 'phenomena'].map((w, i) => b.up(`limb${i}`, voice.on(6, w), 0.5, ease.enter));
  const slabWide = b.up('slabWide', voice.on(6, 'living'), 1.4, ease.move);
  const misplaced = b.up('misplaced', voice.on(6, 'mechanisms') + 0.2, 0.6, ease.pop);
  const ties = b.up('ties', voice.on(6, 'over'), 0.9, ease.draw);

  // line 7: many maps, one store, one tether
  const maps = b.up('maps', voice.on(7, 'Many'), 0.6);
  const oneStore = b.up('oneStore', voice.on(7, 'one'), 0.6);
  const glow = b.life('glow', voice.on(7, 'one'), voice.on(7, 'Organizing') + 0.4, 0.5, 0.8);
  const route = b.up('route', voice.on(7, 'never'), 1.4, ease.linear);

  return {
    tl,
    clock,
    cam,
    shrink,
    trunk,
    signs,
    wobble,
    question,
    branch,
    copies,
    store,
    sameLbl,
    hop,
    source,
    focus,
    twigs,
    pulse,
    drift,
    alias,
    arrows,
    funnel,
    settle,
    stdName,
    ladder,
    lvl,
    latch,
    browse,
    merge,
    dupes,
    faultsOut,
    swapNames,
    path,
    cursor,
    cursorOn,
    crumbs,
    living,
    limbs,
    slabWide,
    misplaced,
    ties,
    maps,
    oneStore,
    glow,
    route,
  };
}
const scene = buildScene();
type G = (c: { key: string }) => number;

// ───────────────────────── drawing helpers ─────────────────────────
function branchPath(a: { x: number; y: number }, t: { x: number; y: number }) {
  return `M${a.x},${a.y} C${a.x},${a.y - 90} ${t.x},${t.y + 110} ${t.x},${t.y}`;
}

function Limb({ d, w, p = 1, color = '#7f9fd8', opacity = 1, dashed = false }: { d: string; w: number; p?: number; color?: string; opacity?: number; dashed?: boolean }) {
  if (p <= 0.001 || opacity <= 0.01) return null;
  if (dashed) {
    return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray="14 10" opacity={opacity * clamp01(p * 3)} />;
  }
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke="#1b2a4a" strokeWidth={w + 6} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} />
      <path d={d} fill="none" stroke="#dbe7ff" strokeWidth={w * 0.22} strokeOpacity={0.45} strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} transform={`translate(${-w * 0.2},0)`} />
    </g>
  );
}

function LeafCard({ x, y, w = CARD_W, h = CARD_H, opacity = 1, glow = 0 }: { x: number; y: number; w?: number; h?: number; opacity?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - w / 2 - 8} y={y - h - 8} width={w + 16} height={h + 16} rx={16} fill="none" stroke={AMBER_LIT} strokeWidth={4} opacity={glow} />}
      <Card uid={UID} x={x - w / 2} y={y - h} w={w} h={h}>
        <rect x={x - w / 2 + 12} y={y - h + 22} width={w - 24} height={6} rx={3} fill="#9fbcf0" />
        <rect x={x - w / 2 + 12} y={y - h + 34} width={(w - 24) * 0.6} height={6} rx={3} fill="#5b7fc0" />
      </Card>
    </g>
  );
}

function MiniCard({ x, y, opacity = 1, grey = 0 }: { x: number; y: number; opacity?: number; grey?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 18} y={y - 12} width={36} height={24} rx={5} fill="#132a55" stroke={mix(BLUE, '#5b6576', grey)} strokeWidth={1.5} />
      <rect x={x - 18} y={y - 12} width={36} height={6} rx={3} fill={mix(BLUE, '#5b6576', grey)} />
    </g>
  );
}

function Slab({ x0, x1, glow, uid }: { x0: number; x1: number; glow: number; uid: string }) {
  const y = SLAB.y;
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-slabTop`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b5b9a" />
          <stop offset="1" stopColor="#24406f" />
        </linearGradient>
        <linearGradient id={`${uid}-slabFront`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2f57" />
          <stop offset="1" stopColor="#0d1a33" />
        </linearGradient>
      </defs>
      {glow > 0.01 && <ellipse cx={(x0 + x1) / 2} cy={y + 10} rx={(x1 - x0) * 0.6} ry={60} fill={`url(#${uid}-blueGlow)`} opacity={glow} />}
      <path d={`M${x0 + 18},${y - SLAB.h / 2} H${x1 - 18} L${x1},${y + SLAB.h / 2} H${x0} Z`} fill={`url(#${uid}-slabTop)`} stroke={mix('#5f86d1', '#bcd4ff', glow)} strokeWidth={1.5} />
      <rect x={x0} y={y + SLAB.h / 2} width={x1 - x0} height={SLAB.depth} fill={`url(#${uid}-slabFront)`} stroke="#3a5a99" strokeWidth={1.2} />
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g: G = (c) => s.get(c as never) as number;
  const S = scene;
  const cam = s.get(S.cam);
  const t = g(S.clock);
  const focus = g(S.focus);
  const branch = g(S.branch);
  const copies = g(S.copies);
  const wob = g(S.wobble);
  const wobble = wob > 0 && wob < 1 ? Math.sin(wob * Math.PI * 6) * 9 * Math.sin(wob * Math.PI) : 0;
  const living = g(S.living);
  const slabWide = smooth(g(S.slabWide));
  const glow = g(S.glow);
  const route = g(S.route);
  const sway = Math.sin(t * 0.7) * 3; // the slow life of the tips

  // which branches stay while zoomed: the application branch in lines 2-4, the reaction branch in line 5
  const inReact = g(S.swapNames);
  const branchOp = (i: number) => 1 - focus + 0 * i * inReact;
  const tip = (i: number) => ({ x: TIPS[i].x + sway * (i - 2) * 0.4, y: TIPS[i].y });
  const lone = { x: LONE_TOP.x + wobble, y: LONE_TOP.y };
  const leafOp = (1 - focus) * 1;

  const st = smooth(g(S.store));
  const slabX0 = lerp(lerp(430, 250, st), 170, slabWide);
  const slabX1 = lerp(lerp(850, 1030, st), 1220, slabWide);
  // the main tree shrinks to the left to make room for the living one
  const sh = smooth(g(S.shrink));
  const mk = lerp(1, SHRINK_K, sh);
  const mx = lerp(ROOT.x, SHRINK_X, sh);
  const mainT = `translate(${mx - ROOT.x * mk},${ROOT.y * (1 - mk) + 4 * mk - 4 * mk}) scale(${mk})`;
  const storeLocal = { x: 640, y: SLAB.y - SLAB.h / 2 + 2 };
  const storeCard = { x: mx, y: ROOT.y + (storeLocal.y - ROOT.y) * mk };
  const pageMid = { x: PAGE.x + PAGE.w, y: PAGE.y + PAGE.w * 0.65 };

  return (
    <g>
      <CastDefs uid={UID} />
      <Camera {...cam}>
        {/* the claim store */}
        <Slab x0={slabX0} x1={slabX1} uid={UID} glow={glow} />

        {/* the source paper and the tether from the store's card */}
        <g opacity={g(S.source) * (1 - focus)}>
          <Page uid={UID} x={PAGE.x} y={PAGE.y} w={PAGE.w} lines={7} amberRow={3} amber={1} />
        </g>
        <Tether x1={pageMid.x + 4} y1={pageMid.y} x2={storeCard.x - (CARD_W / 2) * mk} y2={storeCard.y - (CARD_H / 2) * mk} p={g(S.source)} opacity={1 - focus} flow={t * 0.05} pulse={route > 0 && route < 1 ? 1 - route : -1} width={lerp(3, 4, route)} bend={0.5} />

        <g transform={mainT}>
        {/* the lone trunk of line 0, which becomes the real trunk */}
        <Limb d={`M${ROOT.x},${ROOT.y} L${FORK.x},${FORK.y}`} w={18} p={clamp01(g(S.trunk) * 1.6)} opacity={1 - focus} />
        {branch < 0.999 && <Limb d={`M${FORK.x},${FORK.y} Q${FORK.x},${(FORK.y + lone.y) / 2} ${lone.x},${lone.y}`} w={12} p={clamp01(g(S.trunk) * 1.6 - 0.6) / 1} opacity={1 - clamp01(branch * 1.4)} />}

        {/* five view branches */}
        {VIEWS.map((_, i) => (
          <Limb key={i} d={branchPath(FORK, tip(i))} w={i === APP ? 11 : 9} p={smooth(clamp01(branch * 1.3 - Math.abs(i - 2) * 0.08))} opacity={branchOp(i)} />
        ))}

        {/* the card: alone at the top in line 0, then one copy at every tip */}
        {copies < 0.01 && <LeafCard x={lone.x} y={lone.y} opacity={g(S.trunk)} />}
        {copies >= 0.01 &&
          VIEWS.map((_, i) => {
            const u = smooth(stag(copies, Math.abs(i - 2), 3, 1.2));
            const p = tip(i);
            const x = lerp(LONE_TOP.x, p.x, u);
            const y = lerp(LONE_TOP.y, p.y, u);
            const hop = g(S.hop);
            const at = hop * 5 - 0.5;
            const lit = hop > 0 && hop < 1 ? Math.max(0, 1 - Math.abs(at - i) * 1.4) : 0;
            return <LeafCard key={i} x={x} y={y} opacity={leafOp * (i === 2 ? 1 : u)} glow={lit} />;
          })}
        {/* the card in the store */}
        <g opacity={smooth(g(S.store)) * (1 - focus)}>
          <LeafCard x={storeLocal.x} y={storeLocal.y} />
        </g>

        {/* signposts in line 0, which fly to the tips as view names */}
        {VIEWS.map((name, i) => {
          const u = g(S.signs[i]);
          if (u <= 0.01) return null;
          const left = i % 2 === 0;
          const sx = left ? FORK.x - 40 + wobble * 0.3 : FORK.x + 40 + wobble * 0.3;
          const sy = SIGN_Y[i];
          const fly = smooth(branch);
          const p = tip(i);
          const tx = p.x;
          const ty = p.y - CARD_H - 18;
          const x = lerp(sx, tx, fly);
          const y = lerp(sy, ty, fly);
          const anchor = fly > 0.5 ? 'middle' : left ? 'end' : 'start';
          const hide = i === APP ? 1 - focus : branchOp(i) * (1 - focus);
          return (
            <g key={i} opacity={Math.min(1, u) * hide}>
              {fly < 0.5 && <line x1={FORK.x + wobble * 0.3} y1={sy - 9} x2={left ? sx - 4 : sx + 4} y2={sy - 9} stroke={BLUE_LIT} strokeWidth={3} opacity={1 - fly * 2} />}
              <Txt x={x} y={y} size={28} anchor={anchor} color={i === APP || fly < 0.5 ? BLUE_LIT : BLUE_LIT} weight={700}>
                {name}
              </Txt>
            </g>
          );
        })}
        <Txt x={lone.x} y={lone.y - CARD_H - 18} size={64} color={AMBER_LIT} weight={800} opacity={g(S.question)}>
          ?
        </Txt>
        </g>

        {/* the living taxonomy */}
        <LivingTree g={g} />

        {/* the store's name */}
        <g opacity={smooth(g(S.store)) * (1 - focus)}>
          <Txt x={lerp(810, 680, sh)} y={SLAB.y + SLAB.h / 2 + SLAB.depth - 1} size={24} color={mix('#bcd2f7', '#ffffff', glow)} weight={800} halo={false}>
            {g(S.oneStore) > 0.5 ? 'one claim store' : 'claim store'}
          </Txt>
          {/* above the page while the tree is big; below it once the shrunk tree's branch sits there */}
          <Txt
            x={lerp(PAGE.x + PAGE.w / 2 - textW('source', 26) / 2, 44, sh)}
            y={lerp(PAGE.y - 16, PAGE.y + PAGE.w * 1.3 + 34, sh)}
            size={lerp(26, 22, sh)}
            anchor="start"
            color={TEXT}
            weight={600}
          >
            {g(S.oneStore) > 0.5 ? 'one source' : 'source'}
          </Txt>
        </g>
      </Camera>

      {/* screen-space labels for the wide views */}
      <Txt x={640} y={70} size={32} color={TEXT} weight={700} opacity={g(S.sameLbl)}>
        same claim, five views
      </Txt>
      <Txt x={SHRINK_X} y={92} size={34} color={TEXT} weight={700} opacity={g(S.maps)}>
        many maps
      </Txt>

      {/* the zoomed-in branch */}
      <Detail g={g} t={t} />
    </g>
  );
}

function LivingTree({ g }: { g: G }) {
  const S = scene;
  const living = g(S.living);
  if (living <= 0.001) return null;
  const limbs = S.limbs.map(g);
  const mis = g(S.misplaced);
  const ties = g(S.ties);
  const mech = LTIPS[3];
  const sn2 = { x: 1200, y: 202 };
  const ann = { x: 1236, y: 118 };
  return (
    <g>
      <Limb d={`M${LROOT.x},${LROOT.y} L${LFORK.x},${LFORK.y}`} w={10} p={living} color={VIOLET} dashed />
      {LTIPS.map((p, i) => (
        <g key={i}>
          <Limb d={branchPath(LFORK, p)} w={6} p={clamp01(living * 1.5 - 0.4)} color={VIOLET} dashed />
          <circle cx={p.x} cy={p.y} r={9} fill={VIOLET} opacity={clamp01(limbs[i] * 2)} />
          <Txt x={limbLabel(i, p).x} anchor={limbLabel(i, p).anchor} y={p.y - 22} size={LIMB_SIZE} color={VIOLET} weight={700} opacity={limbs[i]}>
            {LIMBS[i]}
          </Txt>
          {ties > 0.01 && (
            <line x1={p.x} y1={p.y + 12} x2={p.x + (LROOT.x - p.x) * 0.2} y2={lerp(p.y + 12, SLAB.y - SLAB.h / 2, ties)} stroke={VIOLET} strokeWidth={2.5} strokeDasharray="4 7" opacity={0.85} />
          )}
        </g>
      ))}
      <Txt x={900} y={72} size={34} color={VIOLET} weight={800} opacity={clamp01(living * 2)}>
        living taxonomy
      </Txt>
      {mis > 0.01 && (
        <g opacity={clamp01(mis)}>
          {/* SN2 hangs off "mechanisms", routed round the right of its label */}
          <path d={`M${mech.x},${mech.y} C${mech.x + 105},${mech.y + 4} ${sn2.x + 6},${sn2.y + 48} ${sn2.x},${sn2.y}`} fill="none" stroke={VIOLET} strokeWidth={4} strokeDasharray="10 8" />
          <circle cx={sn2.x} cy={sn2.y} r={9} fill={VIOLET} />
          <Txt x={sn2.x - 18} y={sn2.y + 9} size={26} anchor="end" color={VIOLET} weight={700}>
            SN2
          </Txt>
          {/* the leaf wrongly filed under SN2 */}
          <path d={`M${sn2.x},${sn2.y - 10} L${sn2.x},${ann.y + 14}`} fill="none" stroke={BAD} strokeWidth={4} strokeDasharray="8 6" />
          <Cross x={ann.x - 268} y={ann.y - 9} r={15} p={mis} />
          <Txt x={ann.x} y={ann.y} size={28} anchor="end" color={BAD} weight={700}>
            [3+3] annulation
          </Txt>
          <Txt x={sn2.x - 18} y={ann.y + 34} size={22} anchor="end" color={MUTED} weight={500}>
            pilot: mis-placed
          </Txt>
        </g>
      )}
    </g>
  );
}

// ───────────────────────── the zoomed-in detail, in screen units ─────────────────────────
function Detail({ g, t }: { g: G; t: number }) {
  const S = scene;
  const focus = g(S.focus);
  if (focus <= 0.01) return null;
  const twigs = g(S.twigs);
  const pulse = g(S.pulse);
  const drift = g(S.drift);
  const alias = g(S.alias);
  const arrows = g(S.arrows);
  const funnel = smooth(g(S.funnel));
  const settle = smooth(g(S.settle));
  const ladder = smooth(g(S.ladder));
  const lvl = S.lvl.map(g);
  const latch = g(S.latch);
  const browse = g(S.browse);
  const merge = smooth(g(S.merge));
  const dupes = g(S.dupes);
  const faultsOut = g(S.faultsOut);
  const swapNames = smooth(g(S.swapNames));
  const path = S.path.map(g);
  const cursor = g(S.cursor);
  const cursorOn = g(S.cursorOn);
  const crumbs = g(S.crumbs);
  const T = T_SCREEN;

  // line 2-3: twigs (they leave as the ladder forms)
  const twigOp = (i: number) => (i === 0 ? 1 - ladder : 1 - funnel) * focus;
  // the claims on the twigs: two per twig; in the drift they hop to a neighbour; then all go to the standard name
  const cards: { x: number; y: number }[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const k = i * 2 + j;
      const hopTo = (i + 1 + j) % 4;
      const h = drift > 0 && drift < 1 ? Math.sin(clamp01(drift * 2.2 - (k % 4) * 0.25) * Math.PI) : 0;
      let x = CARDS_X + j * 46;
      let y = lerp(TWIG_Y[i], TWIG_Y[hopTo], h * 0.5);
      // funnelled: the eight cards sit in two rows on the standard name
      const fx = CARDS_X + (k % 4) * 46;
      const fy = TWIG_Y[0] - 14 + Math.floor(k / 4) * 30;
      x = lerp(x, fx, funnel);
      y = lerp(y, fy, funnel);
      cards.push({ x, y });
    }
  }
  const cardsOp = focus * (1 - ladder);

  const nodes = (i: number) => {
    const a = APP_NODES[i];
    const r = REACT_NODES[i];
    return { x: lerp(a.x, r.x, swapNames), y: a.y };
  };
  // the canonical label splits into the middle and specific nodes as the ladder forms
  const midStart = { x: LABEL_X + 80, y: TWIG_Y[0] };
  const nodePos = (i: number) => {
    if (i === 0) return nodes(0);
    const n = nodes(i);
    return { x: lerp(midStart.x, n.x, ladder), y: lerp(midStart.y, n.y, ladder) };
  };
  const curY = lerp(LEVEL_Y[Math.floor(Math.min(cursor, 1.999))], LEVEL_Y[Math.floor(Math.min(cursor, 1.999)) + 1], cursor - Math.floor(Math.min(cursor, 1.999)));
  const curX = lerp(nodes(Math.floor(Math.min(cursor, 1.999))).x, nodes(Math.floor(Math.min(cursor, 1.999)) + 1).x, cursor - Math.floor(Math.min(cursor, 1.999)));

  return (
    <g opacity={focus}>
      {/* the branch's own name */}
      <Txt x={T.x} y={T.y - 34} size={30} color={BLUE_LIT} weight={700} opacity={(1 - ladder) * focus}>
        application
      </Txt>
      <path d={`M${T.x},${T.y} L${T.x},560`} stroke="#7f9fd8" strokeWidth={10} strokeLinecap="round" opacity={0.9} />
      <circle cx={T.x} cy={T.y} r={12} fill={BLUE_LIT} />

      {/* the four drifting twigs */}
      {TWIG_NAMES.map((name, i) => {
        const u = smooth(stag(twigs, i, 4, 1.5));
        const op = twigOp(i);
        if (u <= 0.01 || op <= 0.01) return null;
        const shrink = i === 0 ? 1 : 1 - funnel;
        const wob = drift > 0 && drift < 1 ? Math.sin(drift * Math.PI * 5 + i) * 7 * Math.sin(drift * Math.PI) : 0;
        const ey = lerp(T.y, TWIG_Y[i] + wob, u * shrink);
        const ex = lerp(T.x, TWIG_END_X, u * shrink);
        const p = Math.max(0, Math.sin(clamp01(pulse * 1.0) * Math.PI * 2 - i * 0.2));
        return (
          <g key={i} opacity={op}>
            <path d={`M${T.x},${T.y} C${T.x + 40},${T.y} ${ex - 70},${ey} ${ex},${ey}`} fill="none" stroke="#7f9fd8" strokeWidth={6} strokeLinecap="round" />
            <circle cx={ex} cy={ey} r={7} fill="#9fbcf0" />
            <Txt x={LABEL_X + wob * 0.5} y={ey + 9} size={26} anchor="start" font={mono} color={mix(i === 0 && funnel > 0.5 ? GOOD : TEXT, AMBER_LIT, p * (1 - funnel))} weight={600} opacity={u}>
              {name}
            </Txt>
          </g>
        );
      })}
      <Tag x={LABEL_X} y={490} text="made-up names, an example" opacity={smooth(twigs) * (1 - ladder) * focus} />
      {cardsOp > 0.01 && cards.map((c, k) => <MiniCard key={k} x={c.x} y={c.y} opacity={cardsOp * smooth(stag(twigs, Math.floor(k / 2), 4, 1.5))} />)}

      {/* the alias map */}
      <g opacity={alias}>
        <Txt x={700} y={104} size={30} color={TEXT} weight={700}>
          alias map = old name → one standard name
        </Txt>
      </g>
      {arrows > 0.01 &&
        [1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M${LABEL_X - 8},${TWIG_Y[i] + 2} C${LABEL_X - 80 - i * 20},${TWIG_Y[i]} ${LABEL_X - 80 - i * 20},${TWIG_Y[0] + 20} ${LABEL_X - 14},${TWIG_Y[0] + 14}`}
            fill="none"
            stroke={AMBER}
            strokeWidth={3.5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${arrows} 2`}
            opacity={(1 - funnel) * focus}
          />
        ))}
      <g opacity={g(S.stdName) * (1 - ladder)}>
        <Tick x={LABEL_X + 12} y={TWIG_Y[0] + 44} r={13} />
        <Txt x={LABEL_X + 34} y={TWIG_Y[0] + 52} size={26} anchor="start" color={GOOD} weight={700}>
          one standard name
        </Txt>
      </g>

      {/* line 4-5: the ladder of levels */}
      {ladder > 0.01 && (
        <g>
          {LEVEL_Y.map((y, i) => (
            <g key={i} opacity={ladder}>
              <line x1={150} y1={y} x2={1150} y2={y} stroke={mix('#3a4a6a', BLUE_LIT, lvl[i] * 0.6)} strokeWidth={2} strokeDasharray="6 10" />
              <Txt x={1180} y={y + 9} size={28} anchor="end" color={mix(MUTED, BLUE_LIT, lvl[i])} weight={700} opacity={0.4 + 0.6 * lvl[i]}>
                {LEVEL_NAMES[i]}
              </Txt>
            </g>
          ))}
          <Padlock x={110} y={LEVEL_Y[1]} s={1.4} closed={latch} opacity={latch * (1 - swapNames)} />
          {/* the path through the levels */}
          {[1, 2].map((i) => {
            const a = nodePos(i - 1);
            const z = nodePos(i);
            return <path key={i} d={`M${a.x},${a.y} C${a.x},${(a.y + z.y) / 2} ${z.x},${(a.y + z.y) / 2} ${z.x},${z.y}`} fill="none" stroke="#7f9fd8" strokeWidth={6} strokeLinecap="round" opacity={ladder} />;
          })}
          {[0, 1, 2].map((i) => {
            const p = nodePos(i);
            const lit = swapNames > 0.5 ? path[i] : 1;
            const name = swapNames > 0.5 ? REACT_NODES[i].name : APP_NODES[i].name;
            const nameOp = swapNames > 0.5 ? clamp01((swapNames - 0.5) * 2) * (0.35 + 0.65 * lit) : 1 - clamp01(swapNames * 2);
            return (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={12} fill={mix('#4b5f86', BLUE_LIT, lit)} opacity={ladder} />
                <Txt x={p.x + 22} y={p.y - 14} size={28} anchor="start" font={mono} color={mix(MUTED, TEXT, lit)} weight={700} opacity={ladder * nameOp}>
                  {name}
                </Txt>
              </g>
            );
          })}
          {/* browsing: a magnifier steps down the levels */}
          {browse > 0.01 && browse < 0.999 && <Magnifier x={nodes(0).x - 50} y={lerp(LEVEL_Y[0], LEVEL_Y[2], smooth(browse))} r={16} />}
          {/* fault one: two distinct middle branches squeezed into one */}
          <g opacity={ladder * (1 - faultsOut)}>
            <circle cx={lerp(640, 680, merge)} cy={LEVEL_Y[1]} r={12} fill={mix('#6b7fa8', BAD, merge)} />
            <circle cx={lerp(720, 680, merge)} cy={LEVEL_Y[1]} r={12} fill={mix('#6b7fa8', BAD, merge)} />
            <path d={`M${nodes(0).x},${LEVEL_Y[0]} C${nodes(0).x + 200},${LEVEL_Y[0]} ${lerp(640, 680, merge)},${LEVEL_Y[0] + 40} ${lerp(640, 680, merge)},${LEVEL_Y[1] - 12}`} fill="none" stroke="#56688f" strokeWidth={3} />
            <path d={`M${nodes(0).x},${LEVEL_Y[0]} C${nodes(0).x + 260},${LEVEL_Y[0]} ${lerp(720, 680, merge)},${LEVEL_Y[0] + 40} ${lerp(720, 680, merge)},${LEVEL_Y[1] - 12}`} fill="none" stroke="#56688f" strokeWidth={3} />
            <Txt x={680} y={LEVEL_Y[1] + 48} size={26} color={BAD} weight={700} opacity={merge}>
              can merge distinct branches
            </Txt>
            {/* fault two: two near-identical specific branches kept side by side */}
            <circle cx={880} cy={LEVEL_Y[2]} r={12} fill={mix('#6b7fa8', BAD, dupes)} opacity={clamp01(dupes * 3)} />
            <circle cx={912} cy={LEVEL_Y[2]} r={12} fill={mix('#6b7fa8', BAD, dupes)} opacity={clamp01(dupes * 3)} />
            <Txt x={896} y={LEVEL_Y[2] + 48} size={26} color={BAD} weight={700} opacity={clamp01(dupes)}>
              can keep near-duplicates
            </Txt>
          </g>
          {/* line 5: the cursor goes down the path and keeps its place */}
          {cursorOn > 0.01 && (
            <g opacity={cursorOn}>
              <circle cx={curX} cy={curY} r={22} fill="none" stroke={AMBER_LIT} strokeWidth={4} />
              <circle cx={curX} cy={curY} r={30 + Math.sin(t * 4) * 3} fill="none" stroke={AMBER_LIT} strokeWidth={2} opacity={0.4} />
            </g>
          )}
        </g>
      )}
      {crumbs > 0.01 && (
        <g opacity={crumbs}>
          <rect x={640 - 380} y={74} width={760} height={50} rx={14} fill="#0f1a33" stroke="#3a5a99" strokeWidth={1.5} />
          <text x={640} y={108} fontSize={26} fontFamily={mono} fontWeight={700} textAnchor="middle" fill={TEXT}>
            <tspan opacity={0.35 + 0.65 * path[0]}>by_reaction_type</tspan>
            <tspan fill={MUTED} opacity={path[1]}> › </tspan>
            <tspan opacity={0.35 + 0.65 * path[1]}>coupling</tspan>
            <tspan fill={MUTED} opacity={path[2]}> › </tspan>
            <tspan opacity={0.35 + 0.65 * path[2]} fill={AMBER_LIT}>
              cross_coupling
            </tspan>
          </text>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
