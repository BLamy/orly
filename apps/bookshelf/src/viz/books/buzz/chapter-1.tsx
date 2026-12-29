// Buzz, chapter 1: one slab of team work, cracked into tools; what falls into the seams; then the seams close.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Avatar,
  AvatarDefs,
  BAD,
  CRIMSON,
  CRIMSON_HI,
  CRIMSON_LIT,
  DIM,
  GOOSE,
  KeyGlyph,
  Label,
  MAYA,
  Motes,
  NameTag,
  SOFT,
  bump,
  clamp01,
  lerp,
  mix,
  moteTable,
  smooth,
  stag,
  textWidth,
  ui,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const P = 'buzz-1';

// ── the slab, in real perspective ──────────────────────────────────────────
// A ground point (u, w): u across in stage units at the near edge, w depth from 0 (near) to 1 (far).
const HZ = -205;
const NY = 470;
const TH = 44;
const sc = (w: number) => 1 / (1 + w * 0.667);
const PX = (u: number, w: number) => 640 + u * sc(w);
const PY = (w: number, drop = 0) => HZ + (NY + drop - HZ) * sc(w);
const pt = (u: number, w: number, drop = 0) => `${PX(u, w).toFixed(1)},${PY(w, drop).toFixed(1)}`;

type Chunk = { id: string; u0: number; u1: number; label: string };
const CHUNKS: Chunk[] = [
  { id: 'chat', u0: -500, u1: -195, label: 'chat' },
  { id: 'code', u0: -195, u1: 95, label: 'code host' },
  { id: 'build', u0: 95, u1: 360, label: 'build & test' },
];
const CHUNK_MID = CHUNKS.map((c) => (c.u0 + c.u1) / 2);
const AG_U0 = 360;
const AG_U1 = 500;
const AG_W: [number, number][] = [
  [0, 0.27],
  [0.27, 0.52],
  [0.52, 0.78],
  [0.78, 1],
];
const AG_DU = [16, 40, 8, 30];
const AG_DW = [0.0, 0.01, -0.01, 0.0];

const rand = mulberry32(1107);
// ragged outlines for the agent pieces: 10 points round each rectangle, jittered
const AG_RAG = AG_W.map(() =>
  Array.from({ length: 10 }, () => ({ du: (rand() - 0.5) * 30, dw: (rand() - 0.5) * 0.05 })),
);
function agentPoly(k: number, shift: number, rag: number): [number, number][] {
  const [w0, w1] = AG_W[k];
  const u0 = AG_U0;
  const u1 = AG_U1;
  const base: [number, number][] = [
    [u0, w0],
    [(u0 + u1) / 2, w0],
    [u1, w0],
    [u1, (w0 + w1) / 2],
    [u1, w1],
    [(u0 + u1) / 2, w1],
    [u0, w1],
    [u0, (w0 + w1) / 2],
    [u0 + 20, w0 + 0.02],
    [u1 - 20, w1 - 0.02],
  ];
  return base.slice(0, 8).map(([u, w], i) => [u + shift + AG_RAG[k][i].du * rag, clamp01(w + AG_RAG[k][i].dw * rag)]);
}

// texture marks on each chunk: chat bubbles, code lines, check tiles, agent sparks
type Mark = { u: number; w: number; len: number; on: boolean };
function marks(u0: number, u1: number, n: number, rows: number): Mark[] {
  const out: Mark[] = [];
  // rows skip the band round w = 0.25, where the chunk's name sits
  const ws = Array.from({ length: rows }, (_, r) => 0.36 + (r / (rows - 1)) * 0.56).concat([0.08]);
  for (const w0 of ws) {
    const w = w0;
    for (let i = 0; i < n; i++) {
      const u = u0 + 30 + ((u1 - u0 - 60) * (i + 0.5 + (rand() - 0.5) * 0.4)) / n;
      out.push({ u, w: w + (rand() - 0.5) * 0.03, len: 0.4 + rand() * 0.6, on: rand() > 0.3 });
    }
  }
  return out;
}
const MARKS = [marks(-500, -195, 4, 5), marks(-195, 95, 3, 6), marks(95, 360, 5, 4)];
const AG_MARKS = AG_W.map(([w0, w1]) => ({ u: (AG_U0 + AG_U1) / 2, w: (w0 + w1) / 2 }));
const MOTES = moteTable(mulberry32(42), 34);

// evaporation dots for "the reason"
const VAPOR = Array.from({ length: 16 }, () => ({ dx: (rand() - 0.5) * 60, up: 60 + rand() * 110, r: 2 + rand() * 3, d: rand() * 0.4 }));

const SLAB_BASE = '#26314a';
const SLAB_LIT = '#3d5078';
const SLAB_DARK = '#10151f';
const HEALED = '#34405e';

// ── timing ─────────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', { ...CAMERA_HOME, x: 575 }, cameraInterp);
  const life = tl.channel('life', 0);
  const show = tl.channel('show', 0);
  const g1 = tl.channel('g1', 0);
  const g2 = tl.channel('g2', 0);
  const g3 = tl.channel('g3', 36);
  const lit = [tl.channel('lit0', 0), tl.channel('lit1', 0), tl.channel('lit2', 0), tl.channel('lit3', 0)];
  const pile = tl.channel('pile', 0);
  const rag = tl.channel('rag', 1);
  const glow = tl.channel('glow', 0);
  const lossLabel = tl.channel('lossLabel', 0);
  const decIn = tl.channel('decIn', 0);
  const decSlide = tl.channel('decSlide', 0);
  const decSink = tl.channel('decSink', 0);
  const rsnIn = tl.channel('rsnIn', 0);
  const rsnSlide = tl.channel('rsnSlide', 0);
  const rsnVap = tl.channel('rsnVap', 0);
  const maya = tl.channel('maya', 0);
  const mayaU = tl.channel('mayaU', -440);
  const mayaW = tl.channel('mayaW', 0.6);
  const arcs = tl.channel('arcs', 0);
  const goose = tl.channel('goose', 0);
  const gooseU = tl.channel('gooseU', 228);
  const dim = tl.channel('dim', 0);
  const spotU = tl.channel('spotU', 228);
  const sliceLabel = tl.channel('sliceLabel', 0);
  const quest = tl.channel('quest', 0);
  const chunkLabels = tl.channel('chunkLabels', 1);
  const bubble = tl.channel('bubble', 0);
  const code = tl.channel('code', 0);
  const surface = tl.channel('surface', 0);
  const key = tl.channel('key', 0);
  const ribbon = tl.channel('ribbon', 0);
  const whole = tl.channel('whole', 0);
  const title1 = tl.channel('title1', 0);
  const title2 = tl.channel('title2', 0);
  const quote = tl.channel('quote', 0);
  const wide = tl.channel('wide', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  tl.tween(show, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 600, y: 360, k: 1.0 }, { at: 0, dur: 12.5, ease: ease.linear });

  // line 0: the slab cracks into tools
  tl.tween(g1, 36, { at: voice.on(0, 'today') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(g2, 36, { at: voice.on(0, 'today') - 0.1, dur: 1.0, ease: ease.move });
  const named = [voice.on(0, 'Conversations'), voice.on(0, 'Code'), voice.on(0, 'builds'), voice.on(0, 'agent')];
  named.forEach((t, i) => tl.tween(lit[i], 1, { at: t - 0.1, dur: 0.5, ease: ease.enter }));
  tl.tween(pile, 1, { at: voice.on(0, 'agent') - 0.15, dur: 1.9, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 360, k: 1.0 }, { at: voice.on(0, 'agent') - 0.15, dur: 1.6, ease: ease.move });

  // line 1: seams lose things
  tl.tween(glow, 1, { at: voice.on(1, 'seam') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lossLabel, 1, { at: voice.on(1, 'every seam') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(decIn, 1, { at: voice.on(1, 'decision') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(decSlide, 1, { at: voice.on(1, 'never'), dur: 0.8, ease: ease.move });
  tl.tween(decSink, 1, { at: voice.on(1, 'code review'), dur: 0.9, ease: ease.move });
  tl.tween(rsnIn, 1, { at: voice.on(1, 'reason') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(rsnSlide, 1, { at: voice.on(1, 'change'), dur: 0.85, ease: ease.move });
  tl.tween(rsnVap, 1, { at: voice.on(1, 'evaporates'), dur: 1.4, ease: ease.linear });
  tl.tween(lossLabel, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(glow, 0.35, { at: voice.end(1) + 0.3, dur: 0.8, ease: ease.move });

  // line 2: a person remembers; an agent sees one slice
  tl.tween(maya, 1, { at: voice.at(2) - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(mayaU, -330, { at: voice.at(2), dur: 2.0, ease: ease.move });
  tl.tween(arcs, 1, { at: voice.on(2, 'memory') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(goose, 1, { at: voice.on(2, 'Agents') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(arcs, 0, { at: voice.on(2, 'An agent') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(dim, 1, { at: voice.on(2, 'only help'), dur: 0.8, ease: ease.move });
  tl.tween(glow, 0, { at: voice.on(2, 'only help'), dur: 0.8, ease: ease.move });
  tl.tween(sliceLabel, 1, { at: voice.on(2, 'actually see') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(spotU, CHUNK_MID[1], { at: voice.on(2, 'one tool'), dur: 0.55, ease: ease.move });
  tl.tween(spotU, CHUNK_MID[0], { at: voice.on(2, 'time'), dur: 0.55, ease: ease.move });
  tl.tween(quest, 1, { at: voice.on(2, 'connections') - 0.1, dur: 0.5, ease: ease.pop });

  // line 3: everything on one surface; the seams close
  const l3 = voice.at(3);
  tl.tween(dim, 0, { at: l3, dur: 0.7, ease: ease.move });
  tl.tween(sliceLabel, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(quest, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(chunkLabels, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(lit[0], 0.5, { at: l3, dur: 0.7, ease: ease.move });
  tl.tween(lit[1], 0.5, { at: l3, dur: 0.7, ease: ease.move });
  tl.tween(lit[2], 0.5, { at: l3, dur: 0.7, ease: ease.move });
  tl.tween(lit[3], 0.5, { at: l3, dur: 0.7, ease: ease.move });
  tl.tween(g2, 0, { at: l3 + 0.3, dur: 1.6, ease: ease.move });
  tl.tween(g1, 12, { at: l3 + 1.1, dur: 1.4, ease: ease.move });
  tl.tween(g3, 12, { at: l3 + 1.1, dur: 1.4, ease: ease.move });
  tl.tween(mayaU, -210, { at: voice.on(3, 'people') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(mayaW, 0.66, { at: voice.on(3, 'people') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(gooseU, 190, { at: voice.on(3, 'agents') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bubble, 1, { at: voice.on(3, 'conversations') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(code, 1, { at: voice.on(3, 'code') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(surface, 1, { at: voice.on(3, 'single surface') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(key, 1, { at: voice.on(3, 'one identity') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(ribbon, 1, { at: voice.on(3, 'one shared') - 0.1, dur: 1.3, ease: ease.draw });
  const seal = voice.on(3, 'Collapse') - 0.1;
  tl.tween(g1, 0, { at: seal, dur: 1.0, ease: ease.move });
  tl.tween(g3, 0, { at: seal, dur: 1.0, ease: ease.move });
  tl.tween(rag, 0, { at: seal, dur: 1.0, ease: ease.move });
  tl.tween(whole, 1, { at: seal + 0.3, dur: 1.0, ease: ease.move });

  // line 4: one workspace, one context; the agent's light covers the whole slab
  const l4 = voice.at(4);
  tl.tween(surface, 0, { at: l4 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(key, 0, { at: l4 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(bubble, 0, { at: l4 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(code, 0, { at: l4 - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(title1, 1, { at: voice.on(4, 'One workspace') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(title2, 1, { at: voice.on(4, 'One context') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(quote, 1, { at: voice.on(4, 'reduce') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(wide, 1, { at: voice.on(4, 'whole picture') - 0.15, dur: 1.5, ease: ease.move });
  tl.tween(cam, { x: 640, y: 340, k: 1.04 }, { at: l4, dur: 9, ease: ease.move });

  return {
    tl, cam, life, show, g1, g2, g3, lit, pile, rag, glow, lossLabel, decIn, decSlide, decSink, rsnIn, rsnSlide, rsnVap,
    maya, mayaU, mayaW, arcs, goose, gooseU, dim, spotU, sliceLabel, quest, chunkLabels, bubble, code, surface, key,
    ribbon, whole, title1, title2, quote, wide,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────
function quad(u0: number, u1: number, w0: number, w1: number) {
  return `M${pt(u0, w0)}L${pt(u1, w0)}L${pt(u1, w1)}L${pt(u0, w1)}Z`;
}
function poly(points: [number, number][], drop = 0) {
  return `M${points.map(([u, w]) => pt(u, w, drop)).join('L')}Z`;
}
function wall(u: number, w0: number, w1: number) {
  return `M${pt(u, w0)}L${pt(u, w1)}L${pt(u, w1, TH)}L${pt(u, w0, TH)}Z`;
}
function front(u0: number, u1: number) {
  return `M${pt(u0, 0)}L${pt(u1, 0)}L${pt(u1, 0, TH)}L${pt(u0, 0, TH)}Z`;
}

/** an avatar standing at ground point (u, w), drawn upright */
// A soft dark plate under a name tag, so the slab's texture never runs through the name.
function TagPlate({ x, y, text, op }: { x: number; y: number; text: string; op: number }) {
  if (op <= 0.004) return null;
  const w = textWidth(text, 26, 700) + 26;
  return <rect x={x - w / 2} y={y - 25} width={w} height={34} rx={17} fill="#0b1020" opacity={op * 0.72} />;
}

function Stand({ who, u, w, op, keyGlow = 0 }: { who: 'maya' | 'goose'; u: number; w: number; op: number; keyGlow?: number }) {
  if (op <= 0.004) return null;
  const s = sc(w);
  const r = 62 * s;
  const gx = PX(u, w);
  const gy = PY(w);
  return (
    <g opacity={op}>
      <ellipse cx={gx} cy={gy} rx={r * 1.1} ry={r * 0.28} fill="#000" opacity={0.45} />
      <Avatar p={P} who={who} x={gx} y={gy - r - 6 * s} r={r} keyGlow={keyGlow} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const show = s.get(S.show);
  const g1 = s.get(S.g1);
  const g2 = s.get(S.g2);
  const g3 = s.get(S.g3);
  const lit = S.lit.map((c) => s.get(c));
  const pile = s.get(S.pile);
  const rag = s.get(S.rag);
  const glow = s.get(S.glow);
  const dim = s.get(S.dim);
  const spotU = s.get(S.spotU);
  const whole = s.get(S.whole);
  const wide = s.get(S.wide);
  const chunkLabels = s.get(S.chunkLabels);

  // chunk offsets: the middle crack is centred; g1 and g3 push the outer pieces
  const off = [-g2 / 2 - g1, -g2 / 2, g2 / 2, g2 / 2 + g3];
  const hit = CHUNK_MID.map((m) => clamp01(1 - Math.abs(spotU - m) / 140));
  const agHit = clamp01(1 - Math.abs(spotU - 430) / 140);
  const topFill = (i: number, h: number) => {
    const base = mix(mix(SLAB_BASE, SLAB_LIT, lit[i] * 0.75), HEALED, whole);
    return mix(base, SLAB_DARK, dim * (1 - h) * 0.85);
  };

  // agent pieces
  const pieces = AG_W.map((_, k) => {
    const u = stag(pile, k, 4, 0.8);
    const arrive = smooth(u);
    const shift = off[3] + AG_DU[k] * rag + (1 - arrive) * 320;
    return { k, arrive, shift, pts: agentPoly(k, shift, rag).map(([uu, ww]) => [uu, clamp01(ww + AG_DW[k] * rag)] as [number, number]) };
  });

  // decision card
  const decIn = s.get(S.decIn);
  const decSlide = s.get(S.decSlide);
  const decSink = s.get(S.decSink);
  const crack1U = (CHUNKS[0].u1 + off[0] + CHUNKS[1].u0 + off[1]) / 2;
  const crack2U = (CHUNKS[1].u1 + off[1] + CHUNKS[2].u0 + off[2]) / 2;
  const crack3U = (CHUNKS[2].u1 + off[2] + AG_U0 + off[3] + AG_DU[0] * rag) / 2;
  const decU = lerp(-330 + off[0], crack1U, smooth(decSlide));
  const decW = 0.42;
  const rsnIn = s.get(S.rsnIn);
  const rsnSlide = s.get(S.rsnSlide);
  const rsnVap = s.get(S.rsnVap);
  const rsnU = lerp(-30 + off[1], crack2U, smooth(rsnSlide));
  const rsnW = 0.55;

  const maya = s.get(S.maya);
  const mayaU = s.get(S.mayaU);
  const mayaW = s.get(S.mayaW);
  const goose = s.get(S.goose);
  const gooseU = s.get(S.gooseU);
  const gooseW = 0.62;
  const arcs = s.get(S.arcs);
  const quest = s.get(S.quest);
  const bubble = s.get(S.bubble);
  const code = s.get(S.code);
  const keyU = s.get(S.key);
  const ribbon = s.get(S.ribbon);
  const title1 = s.get(S.title1);
  const title2 = s.get(S.title2);
  const quote = s.get(S.quote);

  const bob = (ph: number) => Math.sin(t * 1.3 + ph) * 2.5;
  const mayaHit = clamp01(1 - Math.abs(spotU - (mayaU + off[0])) / 160);

  // the light Goose carries: a spot on the ground, later the whole slab
  const spotOn = dim;
  const spotX = PX(spotU + (spotU > 300 ? off[3] : spotU > 0 ? off[2] : spotU > -195 ? off[1] : off[0]), 0.5);
  const spotY = PY(0.5);

  const tops: string[] = [];
  CHUNKS.forEach((c, i) => tops.push(quad(c.u0 + off[i], c.u1 + off[i], 0, 1)));
  pieces.forEach((pc) => pc.arrive > 0.02 && tops.push(poly(pc.pts)));

  const gooseX = PX(gooseU + off[2], gooseW);
  const gooseHeadY = PY(gooseW) - 62 * sc(gooseW) * 1.6;

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <AvatarDefs p={P} />
        <linearGradient id={`${P}-shade`} gradientUnits="userSpaceOnUse" x1="0" y1={PY(1)} x2="0" y2={NY}>
          <stop offset="0" stopColor="#000" stopOpacity="0.38" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${P}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2335" />
          <stop offset="1" stopColor="#0a0d15" />
        </linearGradient>
        <linearGradient id={`${P}-ribbon`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c7304f" />
          <stop offset="1" stopColor="#5a0f22" />
        </linearGradient>
        <linearGradient id={`${P}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.07" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${P}-spot`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e6fffb" stopOpacity="0.32" />
          <stop offset="0.7" stopColor={GOOSE} stopOpacity="0.1" />
          <stop offset="1" stopColor={GOOSE} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${P}-wide`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e6fffb" stopOpacity="0.3" />
          <stop offset="0.8" stopColor={GOOSE} stopOpacity="0.14" />
          <stop offset="1" stopColor={GOOSE} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${P}-crack`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={BAD} stopOpacity="0.5" />
          <stop offset="1" stopColor={BAD} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${P}-floor`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={CRIMSON} stopOpacity="0.28" />
          <stop offset="1" stopColor={CRIMSON} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${P}-tops`}>
          {tops.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </clipPath>
      </defs>

      <Motes table={MOTES} t={t} />

      <g opacity={show}>
        {/* floor glow under the slab */}
        <ellipse cx={640} cy={PY(0.45) + 40} rx={660} ry={230} fill={`url(#${P}-floor)`} opacity={0.5 + 0.5 * whole} />

        {/* walls and front faces first, so a closed seam hides them */}
        {CHUNKS.map((c, i) => (
          <g key={`w${c.id}`}>
            <path d={wall(c.u0 + off[i], 0, 1)} fill="#0c1019" />
            <path d={wall(c.u1 + off[i], 0, 1)} fill="#0c1019" />
            <path d={front(c.u0 + off[i], c.u1 + off[i])} fill={`url(#${P}-front)`} />
          </g>
        ))}
        {pieces.map(
          (pc) =>
            pc.arrive > 0.02 && (
              <g key={`pw${pc.k}`} opacity={clamp01(pc.arrive * 1.5)}>
                <path d={poly(pc.pts, TH)} fill="#0a0d15" />
                {pc.k === 0 && <path d={front(AG_U0 + pc.shift, AG_U1 + pc.shift)} fill={`url(#${P}-front)`} />}
              </g>
            ),
        )}

        {/* the record ribbon runs along the front face */}
        {ribbon > 0 && (
          <g>
            <path
              d={front(-500 + off[0], lerp(-500 + off[0], AG_U1 + off[3], ribbon))}
              fill={`url(#${P}-ribbon)`}
              opacity={0.95}
            />
            {Array.from({ length: 22 }, (_, i) => {
              const u = -480 + ((i * 46 + t * 30) % 980);
              if (u > lerp(-500, 500, ribbon) - 20) return null;
              return <rect key={i} x={PX(u, 0)} y={NY + 16} width={14} height={12} rx={3} fill={CRIMSON_HI} opacity={0.5} />;
            })}
            <Label x={640} y={NY + 32} text="one shared record" size={24} color="#fff1f4" opacity={clamp01(ribbon * 2 - 0.8)} />
          </g>
        )}

        {/* top faces */}
        {CHUNKS.map((c, i) => (
          <path key={`t${c.id}`} d={quad(c.u0 + off[i], c.u1 + off[i], 0, 1)} fill={topFill(i, hit[i])} />
        ))}
        {pieces.map(
          (pc) =>
            pc.arrive > 0.02 && (
              <path
                key={`pt${pc.k}`}
                d={poly(pc.pts)}
                fill={mix(mix(mix('#24303f', '#33506a', lit[3] * 0.75), HEALED, whole), SLAB_DARK, dim * (1 - agHit) * 0.85)}
                opacity={clamp01(pc.arrive * 1.5)}
              />
            ),
        )}

        {/* once healed: one unbroken top face over the pieces */}
        {whole > 0.004 && <path d={quad(-500 + off[0], AG_U1 + off[3], 0, 1)} fill={HEALED} opacity={whole} />}

        {/* shading, sheen, texture, all inside the top faces */}
        <g clipPath={`url(#${P}-tops)`}>
          <rect x={0} y={PY(1) - 2} width={1280} height={NY - PY(1) + 4} fill={`url(#${P}-shade)`} />
          <rect x={((t * 40) % 1800) - 400} y={PY(1)} width={260} height={NY - PY(1)} fill={`url(#${P}-sheen)`} transform={`skewX(-28)`} />
          {MARKS.map((ms, i) => {
            const h = hit[i];
            const markOp = (0.35 + 0.45 * lit[i]) * (1 - 0.55 * whole) * (1 - dim * (1 - h) * 0.8);
            return (
              <g key={`m${i}`} opacity={markOp}>
                {ms.map((m, j) => {
                  const k = sc(m.w);
                  const x = PX(m.u + off[i], m.w);
                  const y = PY(m.w);
                  const col = mix(i === 0 ? '#93c5fd' : i === 1 ? '#c4b5fd' : m.on ? '#6ee7b7' : '#94a3b8', '#8fa3c7', whole);
                  if (i === 0) return <rect key={j} x={x - 16 * k} y={y - 6 * k} width={(22 + 16 * m.len) * k} height={12 * k} rx={6 * k} fill={col} />;
                  if (i === 1) return <rect key={j} x={x - 40 * k} y={y - 2.5 * k} width={(30 + 60 * m.len) * k} height={5 * k} rx={2.5 * k} fill={col} />;
                  return <rect key={j} x={x - 6 * k} y={y - 6 * k} width={12 * k} height={12 * k} rx={3 * k} fill={col} />;
                })}
              </g>
            );
          })}
          {pieces.map(
            (pc) =>
              pc.arrive > 0.02 && (
                <g key={`am${pc.k}`} opacity={0.55 * (1 - 0.55 * whole) * (1 - dim * (1 - agHit) * 0.8)}>
                  {[-30, 0, 30].map((du) => {
                    const m = AG_MARKS[pc.k];
                    const k = sc(m.w);
                    const x = PX(m.u + du + pc.shift, m.w);
                    const y = PY(m.w);
                    return <path key={du} d={`M${x} ${y - 9 * k}L${x + 6 * k} ${y}L${x} ${y + 9 * k}L${x - 6 * k} ${y}Z`} fill={mix('#5eead4', '#8fa3c7', whole)} />;
                  })}
                </g>
              ),
          )}
          {/* the light the agent carries */}
          {spotOn > 0.01 && <ellipse cx={spotX} cy={spotY} rx={150} ry={110} fill={`url(#${P}-spot)`} opacity={spotOn} />}
          {wide > 0.01 && wide < 0.995 && (
            <ellipse
              cx={lerp(gooseX, 640, wide)}
              cy={lerp(PY(gooseW), PY(0.5), wide)}
              rx={lerp(150, 700, wide)}
              ry={lerp(110, 300, wide)}
              fill="none"
              stroke={GOOSE}
              strokeWidth={3}
              opacity={0.6 * bump(wide)}
            />
          )}
          {wide > 0.01 && (
            <ellipse cx={lerp(gooseX, 640, wide)} cy={lerp(PY(gooseW), PY(0.5), wide)} rx={lerp(150, 760, wide)} ry={lerp(110, 330, wide)} fill={`url(#${P}-wide)`} opacity={smooth(wide * 3)} />
          )}
        </g>

        {/* near rim light */}
        <line x1={PX(-500 + off[0], 0)} y1={NY} x2={PX(AG_U1 + off[3], 0)} y2={NY} stroke={whole > 0.5 ? CRIMSON_HI : '#8fa3c7'} strokeOpacity={0.25 + 0.25 * whole} strokeWidth={1.5} />

        {/* the seams: red glow in each crack */}
        {glow > 0.01 &&
          [crack1U, crack2U, crack3U].map((u, i) => {
            const gap = [g1, g2, g3][i];
            if (gap < 2) return null;
            const a = glow * clamp01(gap / 20);
            return (
              <g key={`c${i}`} opacity={a}>
                <line x1={PX(u, 0)} y1={PY(0) + 8} x2={PX(u, 1)} y2={PY(1) + 4} stroke={BAD} strokeWidth={10} strokeOpacity={0.25} strokeLinecap="round" />
                <line x1={PX(u, 0)} y1={PY(0) + 8} x2={PX(u, 1)} y2={PY(1) + 4} stroke="#ff8a8a" strokeWidth={2.5} strokeLinecap="round" />
              </g>
            );
          })}

        {/* chunk names */}
        {CHUNKS.map((c, i) => (
          <Label
            key={`l${c.id}`}
            x={PX(CHUNK_MID[i] + off[i], 0.25)}
            y={PY(0.25) + 10}
            text={c.label}
            size={30}
            color={SOFT}
            opacity={smooth(lit[i] * 2) * chunkLabels * (1 - smooth(dim * (1 - hit[i]) * 1.3))}
          />
        ))}
        <Label
          x={PX(430 + off[3] + AG_DU[0], 0.25)}
          y={PY(0.25) + 10}
          text="agent tools"
          size={30}
          color={SOFT}
          opacity={smooth(lit[3] * 2) * chunkLabels * (1 - smooth(dim * (1 - agHit) * 1.3))}
        />

        {/* question marks: the connections are missing */}
        {quest > 0.01 &&
          [crack1U, crack2U, crack3U].map((u, i) => (
            <Label key={`q${i}`} x={PX(u, 0.38)} y={PY(0.38) + 14} text="?" size={44} weight={800} color="#ff8a8a" opacity={clamp01(quest * 1.5)} />
          ))}

        {/* lost cards */}
        {decIn > 0.01 && decSink < 1 && (
          <LostCard
            x={PX(decU, decW)}
            y={PY(decW)}
            text="decision"
            appear={decIn}
            sink={decSink}
            tilt={smooth(decSlide) * 0}
          />
        )}
        {rsnIn > 0.01 && rsnVap < 1 && (
          <LostCard x={PX(rsnU, rsnW)} y={PY(rsnW)} text="the reason" appear={rsnIn} sink={0} vapor={rsnVap} />
        )}
        {rsnVap > 0 && rsnVap < 1 &&
          VAPOR.map((v, i) => {
            const u = clamp01((rsnVap - v.d) / 0.6);
            if (u <= 0 || u >= 1) return null;
            return <circle key={i} cx={PX(crack2U, rsnW) + v.dx * u} cy={PY(rsnW) - 30 - v.up * u} r={v.r * 1.6 * (1 - u * 0.5)} fill="#fde2c4" opacity={(1 - u) * 0.95} />;
          })}

        {/* Maya's memory reaches across the cracks */}
        {arcs > 0.01 &&
          [CHUNK_MID[1] + off[1], CHUNK_MID[2] + off[2], 430 + off[3]].map((u, i) => {
            const x0 = PX(mayaU + off[0], mayaW);
            const y0 = PY(mayaW) - 62 * sc(mayaW) * 2 - 6;
            const x1 = PX(u, 0.45);
            const y1 = PY(0.45) - 6;
            const cx = (x0 + x1) / 2;
            const cy = Math.min(y0, y1) - 70 - i * 22;
            const len = Math.hypot(x1 - x0, y1 - y0) * 1.25;
            const u2 = stag(arcs, i, 3, 1.2);
            return (
              <g key={`a${i}`} opacity={clamp01(arcs * 2)}>
                <path
                  d={`M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`}
                  fill="none"
                  stroke={MAYA}
                  strokeWidth={3}
                  strokeDasharray={`2 9`}
                  strokeLinecap="round"
                  pathLength={len}
                  strokeDashoffset={0}
                  opacity={u2}
                />
                <circle cx={x1} cy={y1} r={6 * u2} fill={MAYA} />
              </g>
            );
          })}

        {/* Goose's beam to the one thing it can see */}
        {spotOn > 0.01 && (
          <path
            d={`M${gooseX} ${gooseHeadY + 30}L${spotX - 90} ${spotY + 10}L${spotX + 90} ${spotY + 10}Z`}
            fill={GOOSE}
            opacity={0.06 * spotOn}
          />
        )}

        {/* people and things on the surface */}
        <Stand who="maya" u={mayaU + off[0]} w={mayaW} op={maya * (1 - dim * (1 - mayaHit) * 0.6)} />
        <TagPlate x={PX(mayaU + off[0], mayaW)} y={PY(mayaW) + 30} text="Maya · person" op={maya * (1 - dim * (1 - mayaHit) * 0.6)} />
        <NameTag who="maya" role="person" x={PX(mayaU + off[0], mayaW)} y={PY(mayaW) + 30 + bob(0) * 0} size={26} opacity={maya * (1 - dim * (1 - mayaHit) * 0.6)} />
        <Stand who="goose" u={gooseU + off[2]} w={gooseW} op={goose} />
        <TagPlate x={gooseX} y={PY(gooseW) + 30} text="Goose · agent" op={goose} />
        <NameTag who="goose" role="agent" x={gooseX} y={PY(gooseW) + 30} size={26} opacity={goose} />

        {bubble > 0.01 && <Bubble x={PX(-40, 0.86)} y={PY(0.86) - 34 - (1 - smooth(bubble)) * 60} k={sc(0.86)} op={clamp01(bubble * 2)} />}
        {code > 0.01 && <CodeTile x={PX(70, 0.86)} y={PY(0.86) - 34 - (1 - smooth(code)) * 60} k={sc(0.86)} op={clamp01(code * 2)} />}
      </g>

      {/* words above the slab */}
      <Label x={640} y={118} text="every seam loses something" size={34} color="#ffb4b4" opacity={s.get(S.lossLabel)} />
      <Label x={PX(mayaU + off[0], mayaW)} y={PY(mayaW) - 62 * sc(mayaW) * 2 - 34} text="a person remembers" size={28} color={MAYA} opacity={arcs} />
      <Label x={gooseX + 10} y={gooseHeadY - 22} text="an agent sees one slice" size={28} color={GOOSE} opacity={s.get(S.sliceLabel)} />
      <Label x={640} y={PY(0.25) + 10} text="one surface" size={30} color={SOFT} opacity={s.get(S.surface)} />
      {keyU > 0.01 && (
        <g opacity={clamp01(keyU * 1.5)}>
          <circle cx={600} cy={142} r={46 * smooth(keyU)} fill={CRIMSON_LIT} opacity={0.14} />
          <KeyGlyph x={580} y={142} s={70 * lerp(0.6, 1, smooth(keyU))} color={CRIMSON_HI} hole="#0b0f18" />
          <Label x={680} y={153} text="one identity" size={30} color={SOFT} anchor="start" />
        </g>
      )}
      {title1 > 0.004 && (
      <text x={640} y={98} textAnchor="middle" fontFamily={ui} fontSize={46} fontWeight={800} stroke="#05070c" strokeWidth={6} strokeOpacity={0.8} paintOrder="stroke">
        <tspan fill={SOFT} opacity={title1}>One workspace.</tspan>
        <tspan fill={CRIMSON_HI} opacity={title2}> One context.</tspan>
      </text>
      )}
      <Label x={640} y={150} text="“reduce our dependency on slack and github”" size={28} italic weight={500} color={DIM} opacity={quote} />
    </Camera>
  );
}

function LostCard({ x, y, text, appear, sink, tilt = 0, vapor = 0 }: { x: number; y: number; text: string; appear: number; sink: number; tilt?: number; vapor?: number }) {
  const w = text.length * 15 + 40;
  const h = 50;
  const s2 = smooth(sink);
  const rot = 70 * s2 + tilt;
  const drop = 150 * s2 * s2;
  const k = lerp(0.6, 1, smooth(appear)) * (1 - 0.4 * s2);
  const op = clamp01(appear * 2) * (1 - smooth(clamp01(sink * 1.6 - 0.6))) * (1 - smooth(vapor * 1.6));
  return (
    <g opacity={op} transform={`translate(${x},${y - 34 + drop}) rotate(${rot}) scale(${k})`}>
      <rect x={-w / 2} y={-h / 2 + 4} width={w} height={h} rx={8} fill="#000" opacity={0.4} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#f3ead8" />
      <rect x={-w / 2} y={-h / 2} width={w} height={6} rx={3} fill="#d9c9a6" />
      <text x={0} y={9} textAnchor="middle" fontFamily={ui} fontSize={26} fontWeight={700} fill="#2a2116">
        {text}
      </text>
    </g>
  );
}

function Bubble({ x, y, k, op }: { x: number; y: number; k: number; op: number }) {
  const w = 74 * k;
  const h = 52 * k;
  return (
    <g opacity={op}>
      <ellipse cx={x} cy={y + 34 * k + 8} rx={w * 0.5} ry={8 * k} fill="#000" opacity={0.4} />
      <path
        d={`M${x - w / 2} ${y - h / 2 + 12 * k}Q${x - w / 2} ${y - h / 2} ${x - w / 2 + 12 * k} ${y - h / 2}H${x + w / 2 - 12 * k}Q${x + w / 2} ${y - h / 2} ${x + w / 2} ${y - h / 2 + 12 * k}V${y + h / 2 - 12 * k}Q${x + w / 2} ${y + h / 2} ${x + w / 2 - 12 * k} ${y + h / 2}H${x - 6 * k}L${x - 20 * k} ${y + h / 2 + 14 * k}L${x - 18 * k} ${y + h / 2}H${x - w / 2 + 12 * k}Q${x - w / 2} ${y + h / 2} ${x - w / 2} ${y + h / 2 - 12 * k}Z`}
        fill="#93c5fd"
      />
      {[-1, 0, 1].map((i) => (
        <circle key={i} cx={x + i * 16 * k} cy={y} r={5 * k} fill="#1e3a6e" />
      ))}
    </g>
  );
}

function CodeTile({ x, y, k, op }: { x: number; y: number; k: number; op: number }) {
  const w = 104 * k;
  const h = 62 * k;
  return (
    <g opacity={op}>
      <ellipse cx={x} cy={y + 34 * k + 8} rx={w * 0.5} ry={8 * k} fill="#000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={9 * k} fill="#c4b5fd" />
      <text x={x} y={y + 12 * k} textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontWeight={800} fontSize={36 * k} fill="#2e1f66">
        {'</>'}
      </text>
    </g>
  );
}

export const vizScene = () => scene;
