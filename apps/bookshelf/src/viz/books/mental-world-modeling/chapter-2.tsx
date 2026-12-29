// Model the Mind, chapter 2: the omniscient board of eight facts, and Bob's lit slice of it. What he can perceive
// passes into his two observation boxes; what he can't bounces off the edge, until a cue-backed guess slips through.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  DIM,
  Label,
  MIND,
  MIND_FILL,
  MIND_LIT,
  RIGHT,
  SOFT,
  Target,
  WORLD,
  WORLD_FILL,
  WORLD_LIT,
  WRONG,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'mental-world-modeling-2';

// ── geometry ───────────────────────────────────────────────────────────────
const CW = 300;
const CH = 50;
const SHIFT = 300; // the board starts centred, then moves left when Bob arrives
const BOARD = { x: 40, y: 118, w: 636, h: 308 };
const slotX = (col: number) => 52 + col * 312;
const slotY = (row: number) => 168 + row * 62;

interface Fact {
  text: string;
  kind: 'p' | 'm';
  col: number;
  row: number;
  access: boolean;
}
const FACTS: Fact[] = [
  { text: 'Alice at desk', kind: 'p', col: 0, row: 0, access: true },
  { text: 'Bob in hallway', kind: 'p', col: 0, row: 1, access: true },
  { text: 'Alice speaks', kind: 'p', col: 0, row: 2, access: true },
  { text: 'gift in closet', kind: 'p', col: 0, row: 3, access: false },
  { text: 'Bob believes: kitchen', kind: 'm', col: 1, row: 0, access: true },
  { text: 'Bob goal: find gift', kind: 'm', col: 1, row: 1, access: true },
  { text: 'Alice intends: redirect', kind: 'm', col: 1, row: 2, access: false },
  { text: 'Alice knows: closet', kind: 'm', col: 1, row: 3, access: false },
];

type Rect = { x: number; y: number; w: number; h: number };
const PHYS_BOX: Rect = { x: 700, y: 120, w: 320, h: 230 };
const MENT_BOX: Rect = { x: 700, y: 362, w: 320, h: 172 };
const OBS: Rect = { x: 374, y: 108, w: 650, h: 398 };
const PHYS_BAND: Rect = { x: 384, y: 166, w: 630, h: 160 };
const MENT_BAND: Rect = { x: 384, y: 336, w: 630, h: 160 };

// where each passing fact sits in its box, then in the Observation card
const IN_BOX: Record<number, { x: number; y: number }> = {
  0: { x: 710, y: 164 },
  2: { x: 710, y: 222 },
  1: { x: 710, y: 280 },
  4: { x: 710, y: 406 },
  5: { x: 710, y: 464 },
};
const IN_OBS: Record<number, { x: number; y: number }> = {
  0: { x: 392, y: 208 },
  2: { x: 704, y: 208 },
  1: { x: 392, y: 266 },
  4: { x: 392, y: 378 },
  5: { x: 704, y: 378 },
};
const GUESS_FROM = { x: 44, y: 266 };
const GUESS_TO = { x: 392, y: 436 };

const BOB = { x: 1140, y: 446, h: 270 };
const EYE = { x: 1124, y: 228 };
const WINDOW = (bx: number) =>
  `M ${46 + bx} 162 L ${670 + bx} 162 L ${670 + bx} 286 L ${358 + bx} 286 L ${358 + bx} 348 L ${46 + bx} 348 Z`;
const CUES = ['walk', 'speech', 'eye', 'face'] as const;
const cueAtWindow = (i: number) => ({ x: 412 + i * 64, y: 256 });
const cueAtGate = (i: number) => ({ x: 342, y: 230 + i * 62 });

const MOTES = Array.from({ length: 14 }, (_, i) => ({
  u: (i * 0.618) % 1,
  v: ((i * 0.377) % 1) * 2 - 1,
  r: 1.4 + (i % 3) * 0.6,
  sp: 0.05 + (i % 4) * 0.012,
}));

const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const bx = tl.channel('bx', SHIFT);
  const strip = tl.channel('strip', 1);
  const board = tl.channel('board', 0);
  const omni = tl.channel('omni', 0);
  const dropP = tl.channel('dropP', 0);
  const dropM = tl.channel('dropM', 0);
  const parser = tl.channel('parser', 0);
  const slip = tl.channel('slip', 0);
  const bob = tl.channel('bob', 0);
  const lock = tl.channel('lock', 0);
  const lockArrow = tl.channel('lockArrow', 0);
  const win = tl.channel('win', 0);
  const dots = tl.channel('dots', 0);
  const slice = tl.channel('slice', 0);
  const physBox = tl.channel('physBox', 0);
  const mentBox = tl.channel('mentBox', 0);
  const mv = FACTS.map((_, i) => tl.channel(`mv${i}`, 0));
  const wave = tl.channel('wave', 0);
  const shr = tl.channel('shr', 0);
  const see = tl.channel('see', 0);
  const hear = tl.channel('hear', 0);
  const reach = tl.channel('reach', 0);
  const bounceGift = tl.channel('bounceGift', 0);
  const bounceAlice = tl.channel('bounceAlice', 0);
  const cantSee = tl.channel('cantSee', 0);
  const stays = tl.channel('stays', 0);
  const cues = tl.channel('cues', 0);
  const cueLbl = tl.channel('cueLbl', 0);
  const fall = tl.channel('fall', 0);
  const obs = tl.channel('obs', 0);
  const obsTitle = tl.channel('obsTitle', 0);
  const viewLbl = tl.channel('viewLbl', 0);
  const guess = tl.channel('guess', 0);
  const guessIn = tl.channel('guessIn', 0);
  const speechLit = tl.channel('speechLit', 0);
  const solid = tl.channel('solid', 0);
  const flag = tl.channel('flag', 0);
  const ask = tl.channel('ask', 0);
  const stamp = tl.channel('stamp', 0);

  // line 0: the parser fills one omniscient board from the story
  tl.tween(board, 1, { at: voice.on(0, 'omniscient'), dur: 0.6, ease: ease.enter });
  tl.tween(omni, 1, { at: voice.on(0, 'omniscient'), dur: 0.5, ease: ease.enter });
  tl.tween(dropP, 1, { at: voice.on(0, 'physical') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(dropM, 1, { at: voice.on(0, 'mental') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(parser, 1, { at: voice.on(0, 'parser'), dur: 0.5, ease: ease.enter });
  tl.tween(slip, 1, { at: voice.on(0, 'pulls'), dur: 0.5, ease: ease.enter });

  // line 1: Bob never gets the god's-eye view; he gets a slice
  const tTarget = voice.on(1, 'target');
  tl.tween(parser, 0, { at: tTarget - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(slip, 0, { at: tTarget - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(bx, 0, { at: tTarget, dur: 1.1, ease: ease.move });
  tl.tween(bob, 1, { at: tTarget + 0.3, dur: 0.7, ease: ease.enter });
  tl.tween(lockArrow, 1, { at: voice.on(1, 'never'), dur: 0.8, ease: ease.draw });
  tl.tween(lock, 1, { at: voice.on(1, 'god’s-eye'), dur: 0.5, ease: ease.pop });
  tl.tween(lockArrow, 0, { at: voice.on(1, 'renders') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(lock, 0, { at: voice.on(1, 'renders') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(omni, 0, { at: voice.on(1, 'renders') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(win, 1, { at: voice.on(1, 'renders'), dur: 1.0, ease: ease.move });
  tl.tween(slice, 1, { at: voice.on(1, 'first-person'), dur: 0.5, ease: ease.enter });
  tl.tween(dots, 1, { at: voice.on(1, 'slice') - 0.1, dur: 0.8, ease: ease.linear });

  // line 2: what Bob can see and hear passes into the physical observation
  const tVis = voice.on(2, 'Visible');
  tl.tween(physBox, 1, { at: tVis, dur: 0.5, ease: ease.enter });
  tl.tween(shr, 1, { at: tVis, dur: 0.5, ease: ease.enter });
  tl.tween(see, 1, { at: tVis, dur: 0.4, ease: ease.enter });
  tl.tween(mv[0], 1, { at: tVis, dur: 1.0, ease: ease.move });
  // Bob's own place is a visible person too; it goes in with the people, not with the objects
  tl.tween(mv[1], 1, { at: voice.on(2, 'people') + 0.25, dur: 1.0, ease: ease.move });
  tl.tween(hear, 1, { at: voice.on(2, 'audible'), dur: 0.4, ease: ease.enter });
  tl.tween(mv[2], 1, { at: voice.on(2, 'audible'), dur: 1.0, ease: ease.move });
  tl.tween(wave, 1, { at: voice.on(2, 'speech'), dur: 1.6, ease: ease.linear });
  // the example story has nothing within Bob's reach: the channel lights, and the stage says it is empty here
  tl.tween(reach, 1, { at: voice.on(2, 'reachable'), dur: 0.4, ease: ease.enter });

  // line 3: the hidden gift stops at the boundary
  const tStops = voice.on(3, 'stops');
  tl.tween(shr, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(slice, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(bounceGift, 1, { at: tStops - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(cantSee, 1, { at: voice.on(3, 'target'), dur: 0.5, ease: ease.enter });

  // line 4: his own belief and goal pass into the mental observation
  const tBel = voice.on(4, 'belief');
  tl.tween(cantSee, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(mentBox, 1, { at: voice.on(4, 'own'), dur: 0.5, ease: ease.enter });
  tl.tween(mv[4], 1, { at: tBel, dur: 1.0, ease: ease.move });
  tl.tween(mv[5], 1, { at: voice.on(4, 'goal'), dur: 1.0, ease: ease.move });

  // line 5: another person's private intention stays behind, unless a cue shows it
  tl.tween(bounceAlice, 1, { at: voice.on(5, 'stays') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(stays, 1, { at: voice.on(5, 'stays'), dur: 0.5, ease: ease.enter });
  tl.tween(cueLbl, 1, { at: voice.on(5, 'unless'), dur: 0.5, ease: ease.enter });
  tl.set(cues, 0, 0);
  tl.tween(cues, 1, { at: voice.on(5, 'behavior'), dur: 0.4, ease: ease.enter });
  tl.tween(cues, 2, { at: voice.on(5, 'speech'), dur: 0.4, ease: ease.enter });
  tl.tween(cues, 3, { at: voice.on(5, 'gaze'), dur: 0.4, ease: ease.enter });
  tl.tween(cues, 4, { at: voice.on(5, 'expression'), dur: 0.4, ease: ease.enter });

  // line 6: the boundary becomes two typed keys of one Observation
  tl.tween(stays, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(cueLbl, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(fall, 1, { at: voice.on(6, 'repository'), dur: 1.1, ease: ease.move });
  tl.tween(obs, 1, { at: voice.on(6, 'two'), dur: 1.2, ease: ease.move });
  tl.tween(obsTitle, 1, { at: voice.on(6, 'keys'), dur: 0.5, ease: ease.enter });
  tl.tween(viewLbl, 1, { at: voice.on(6, 'mental') - 0.2, dur: 0.5, ease: ease.enter });

  // line 7: a cue-backed guess gets in and is stored like a fact; asking or deferring is not built
  const tG = voice.at(7);
  tl.tween(viewLbl, 0, { at: tG - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(guess, 1, { at: tG, dur: 0.5, ease: ease.enter });
  tl.tween(speechLit, 1, { at: voice.on(7, 'cues'), dur: 0.4, ease: ease.enter });
  tl.tween(guessIn, 1, { at: voice.on(7, 'do'), dur: 1.2, ease: ease.move });
  tl.tween(solid, 1, { at: voice.on(7, 'recorded'), dur: 0.5, ease: ease.move });
  tl.tween(flag, 1, { at: voice.on(7, 'recorded'), dur: 0.5, ease: ease.enter });
  tl.tween(ask, 1, { at: voice.on(7, 'ask'), dur: 0.5, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(7, 'Mentis') - 0.05, dur: 0.45, ease: ease.pop });

  return {
    tl, life, bx, strip, board, omni, dropP, dropM, parser, slip, bob, lock, lockArrow, win, dots, slice, physBox,
    mentBox, mv, wave, shr, see, hear, reach, bounceGift, bounceAlice, cantSee, stays, cues, cueLbl, fall, obs, obsTitle, viewLbl,
    guess, guessIn, speechLit, solid, flag, ask, stamp,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────

function FactCard({ x, y, text, kind, opacity = 1, dot, glow = 0, dashed = false, wave = 0, gift = false }: { x: number; y: number; text: string; kind: 'p' | 'm'; opacity?: number; dot?: 'ok' | 'no'; glow?: number; dashed?: boolean; wave?: number; gift?: boolean }) {
  if (opacity <= 0.004) return null;
  const col = kind === 'p' ? WORLD : MIND;
  const fill = kind === 'p' ? WORLD_FILL : MIND_FILL;
  return (
    <g opacity={opacity}>
      {glow > 0 && <rect x={x - 5} y={y - 5} width={CW + 10} height={CH + 10} rx={14} fill={col} fillOpacity={0.25 * glow} />}
      {!dashed && <rect x={x + 2} y={y + 5} width={CW} height={CH} rx={10} fill="#000" fillOpacity={0.45} />}
      {!dashed && <rect x={x} y={y + 3} width={CW} height={CH} rx={10} fill={kind === 'p' ? '#0a4a5a' : '#5a430c'} />}
      <rect x={x} y={y} width={CW} height={CH} rx={10} fill={fill} stroke={col} strokeWidth={2.5} strokeDasharray={dashed ? '9 6' : undefined} />
      <rect x={x + 3} y={y + 3} width={CW - 6} height={14} rx={7} fill="#ffffff" fillOpacity={0.06} />
      <rect x={x + 6} y={y + 8} width={5} height={CH - 16} rx={2.5} fill={col} />
      <text x={x + 22} y={y + 33} fontSize={23} fontWeight={600} fill={kind === 'p' ? '#dff8fc' : '#fff1cc'} fontFamily={colors.font.ui}>
        {text}
      </text>
      {wave > 0 && (
        <g transform={`translate(${x + CW - 48} ${y + CH / 2})`} stroke={WORLD_LIT} strokeWidth={2.5} fill="none" strokeLinecap="round">
          {[0, 1, 2].map((i) => {
            const u = (wave * 3 + i / 3) % 1;
            return <path key={i} d={`M ${6 + u * 18} -${8 + u * 6} Q ${12 + u * 22} 0 ${6 + u * 18} ${8 + u * 6}`} opacity={1 - u} />;
          })}
        </g>
      )}
      {gift && (
        // the gift itself, a wrapped box on its card, so the thing that stops at the edge is an object
        <g transform={`translate(${x + CW - 68} ${y + CH / 2 + 2})`}>
          <rect x={-17} y={-13} width={34} height={26} rx={3} fill="#8b5cf6" stroke="#c4b5fd" strokeWidth={1.5} />
          <rect x={-19} y={-19} width={38} height={8} rx={2} fill="#a78bfa" stroke="#c4b5fd" strokeWidth={1.5} />
          <rect x={-3} y={-19} width={6} height={32} fill="#f5f3ff" />
          <path d="M 0 -19 Q -11 -30 -13 -22 Q -12 -17 0 -19 Q 11 -30 13 -22 Q 12 -17 0 -19 Z" fill="#f5f3ff" />
        </g>
      )}
      {dot && <circle cx={x + CW - 20} cy={y + CH / 2} r={9} fill={dot === 'ok' ? RIGHT : WRONG} stroke="#0b0f18" strokeWidth={2} />}
    </g>
  );
}

function CueIcon({ kind, x, y, lit, opacity }: { kind: (typeof CUES)[number]; x: number; y: number; lit: number; opacity: number }) {
  if (opacity <= 0.004) return null;
  const c = mix('#5c6880', MIND_LIT, lit);
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      {lit > 0 && <circle r={30} fill={MIND} fillOpacity={0.25 * lit} />}
      <circle r={22} fill="#121827" stroke={c} strokeWidth={2.5} />
      <g stroke={c} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'walk' && (
          <>
            <circle cx={1} cy={-10} r={3.5} fill={c} />
            <path d="M 0 -5 L -2 4 L -8 12 M -2 4 L 5 12 M 0 -3 L 7 2 M 0 -3 L -7 0" />
          </>
        )}
        {kind === 'speech' && <path d="M -11 -9 H 11 Q 13 -9 13 -7 V 4 Q 13 6 11 6 H -2 L -8 12 V 6 H -11 Q -13 6 -13 4 V -7 Q -13 -9 -11 -9 Z" />}
        {kind === 'eye' && (
          <>
            <path d="M -13 0 Q 0 -11 13 0 Q 0 11 -13 0 Z" />
            <circle r={3.5} fill={c} />
          </>
        )}
        {kind === 'face' && (
          <>
            <circle r={11} />
            <circle cx={-4} cy={-3} r={1.4} fill={c} />
            <circle cx={4} cy={-3} r={1.4} fill={c} />
            <path d="M -5 4 Q 0 8 5 4" />
          </>
        )}
      </g>
    </g>
  );
}

function Lock({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.004) return null;
  return (
    <g transform={`translate(${x} ${y - (1 - p) * 30}) scale(${0.8 + 0.2 * p})`} opacity={clamp01(p * 2)}>
      <circle r={34} fill="#2a0f16" stroke={WRONG} strokeWidth={3} />
      <path d="M -10 -4 V -12 Q -10 -22 0 -22 Q 10 -22 10 -12 V -4" fill="none" stroke={WRONG} strokeWidth={4.5} />
      <rect x={-15} y={-5} width={30} height={22} rx={4} fill={WRONG} />
      <circle cx={0} cy={5} r={3} fill="#2a0f16" />
    </g>
  );
}

/** a card's bounce into the window edge: up quickly, a hard stop, and back */
const bounceDy = (u: number) => {
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.3) return -26 * (u / 0.3) ** 2;
  return -26 * Math.exp(-(u - 0.3) * 7) * Math.cos((u - 0.3) * 18);
};

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const bx = s.get(scene.bx);
  const fall = s.get(scene.fall);
  const obs = s.get(scene.obs);
  const boardOp = s.get(scene.board) * (1 - fall);
  const win = s.get(scene.win);
  const dots = s.get(scene.dots);
  const bob = s.get(scene.bob);
  const cues = s.get(scene.cues);
  const bG = s.get(scene.bounceGift);
  const bA = s.get(scene.bounceAlice);
  const guess = s.get(scene.guess);
  const guessIn = s.get(scene.guessIn);
  const solid = s.get(scene.solid);
  const speechLit = s.get(scene.speechLit);
  const dropP = s.get(scene.dropP);
  const dropM = s.get(scene.dropM);
  const physBoxOp = s.get(scene.physBox);
  const mentBoxOp = s.get(scene.mentBox);
  const breathe = Math.sin(life * 1.6);

  const pb = lerpRect(PHYS_BOX, PHYS_BAND, obs);
  const mb = lerpRect(MENT_BOX, MENT_BAND, obs);
  const fallDy = fall * 60;
  const fallK = 1 - 0.08 * fall;

  // the window edge flashes when something hits it
  const hitG = bG > 0.22 && bG < 0.6 ? 1 - Math.abs(bG - 0.32) / 0.28 : 0;
  const hitA = bA > 0.22 && bA < 0.6 ? 1 - Math.abs(bA - 0.32) / 0.28 : 0;

  // fact positions
  const factPos = (i: number) => {
    const f = FACTS[i];
    const home = { x: slotX(f.col) + bx, y: slotY(f.row) };
    const m = s.get(scene.mv[i]);
    if (f.access && IN_BOX[i]) {
      const b = IN_BOX[i];
      const o = IN_OBS[i];
      if (m <= 0) return home;
      if (m < 1) {
        const c = { x: (home.x + b.x) / 2, y: Math.min(home.y, b.y) - 70 };
        const v = 1 - m;
        return { x: v * v * home.x + 2 * v * m * c.x + m * m * b.x, y: v * v * home.y + 2 * v * m * c.y + m * m * b.y };
      }
      return { x: lerp(b.x, o.x, obs), y: lerp(b.y, o.y, obs) };
    }
    let dy = 0;
    if (i === 3) dy = bounceDy(bG);
    if (i === 6 || i === 7) dy = bounceDy(clamp01((bA - (i === 7 ? 0.05 : 0)) / 0.95));
    return { x: home.x, y: home.y + dy };
  };

  const dropOf = (i: number) => {
    const f = FACTS[i];
    const p = f.kind === 'p' ? dropP : dropM;
    return clamp01(stag(p, f.row, 4, 1.2));
  };

  const beamOp = win * (1 - obs) * 0.9;
  const guessPos = (() => {
    if (guessIn <= 0) return GUESS_FROM;
    // glide right past the gate at the guess row, then down into its slot
    const u = guessIn;
    const a = GUESS_FROM;
    const b = GUESS_TO;
    const c = { x: b.x - 20, y: a.y };
    const v = 1 - u;
    return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y };
  })();
  const gateOp = obs;

  return (
    <g transform="translate(0 22)">
      <defs>
        <linearGradient id={`${ID}-beam`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.16} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.04} />
        </linearGradient>
        <linearGradient id={`${ID}-lit`} x1="1" y1="0" x2="0" y2="0.3">
          <stop offset="0" stopColor="#fff6dc" stopOpacity={0.22} />
          <stop offset="1" stopColor="#fff6dc" stopOpacity={0.07} />
        </linearGradient>
        <linearGradient id={`${ID}-board`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2336" />
          <stop offset="1" stopColor="#111827" />
        </linearGradient>
        <clipPath id={`${ID}-wipe`}>
          <rect x={46 + bx + 624 * (1 - win)} y={150} width={640} height={220} />
        </clipPath>
      </defs>

      {/* the story strip */}
      {s.get(scene.strip) * (1 - fall) > 0.004 && (
        <g opacity={1 - fall} transform={`translate(0 ${-fallDy * 0.5})`}>
          <rect x={BOARD.x + bx} y={36} width={BOARD.w} height={56} rx={12} fill="#1b2232" stroke="#4b5873" strokeWidth={2} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={BOARD.x + bx + 400 + i * 44} y={56 + (i % 2) * 14} width={34 - (i % 3) * 6} height={6} rx={3} fill="#4b5873" />
          ))}
          <Label x={BOARD.x + bx + 18} y={72} text="an example story, made-up names" size={22} color={DIM} anchor="start" weight={600} />
        </g>
      )}

      {/* the omniscient board */}
      {boardOp > 0.004 && (
        <g opacity={boardOp} transform={`translate(${(1 - fallK) * 360} ${fallDy}) scale(${fallK})`}>
          <rect x={BOARD.x + bx + 4} y={BOARD.y + 10} width={BOARD.w} height={BOARD.h} rx={18} fill="#000" fillOpacity={0.4} />
          <rect x={BOARD.x + bx} y={BOARD.y + 6} width={BOARD.w} height={BOARD.h} rx={18} fill="#0c1220" stroke="#3a4660" strokeWidth={2} />
          <rect x={BOARD.x + bx} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={18} fill={`url(#${ID}-board)`} stroke="#56647f" strokeWidth={2} />
          <Label x={BOARD.x + bx + 14} y={150} text="world state" size={28} color={SOFT} anchor="start" weight={700} />
          <Label x={BOARD.x + bx + BOARD.w - 14} y={150} text="omniscient = sees everything" size={24} color={DIM} anchor="end" opacity={s.get(scene.omni)} />
          <Label x={BOARD.x + bx + BOARD.w - 14} y={150} text="Bob's slice" size={26} color="#ffffff" anchor="end" weight={700} opacity={s.get(scene.slice)} />
        </g>
      )}

      {/* the parser: story → cards */}
      {s.get(scene.parser) > 0.004 && (
        <g opacity={s.get(scene.parser)}>
          <path d={`M ${BOARD.x + bx - 20} 70 Q ${BOARD.x + bx - 90} 200 ${BOARD.x + bx - 16} 300`} fill="none" stroke={DIM} strokeWidth={3} />
          <path d={`M ${BOARD.x + bx - 16} 300 l -14 -6 M ${BOARD.x + bx - 16} 300 l -4 -15`} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <Label x={BOARD.x + bx - 96} y={196} text="parser" size={30} color={SOFT} anchor="end" weight={700} />
          <Label x={BOARD.x + bx - 96} y={232} text="parsing can slip" size={22} color={WRONG} anchor="end" opacity={s.get(scene.slip)} />
        </g>
      )}

      {/* Bob's slice: a beam from his eyes and a lit window on the board */}
      {win > 0.004 && boardOp > 0.004 && (
        <g opacity={boardOp}>
          <path d={`M ${EYE.x} ${EYE.y} L ${670 + bx} 162 L ${670 + bx} 286 Z`} fill={`url(#${ID}-beam)`} opacity={beamOp} />
          {MOTES.map((m, i) => {
            const u = (m.u + life * m.sp) % 1;
            const x = lerp(EYE.x, 670 + bx, u);
            const half = lerp(0, 62, u);
            const y = lerp(EYE.y, 224, u) + m.v * half;
            return <circle key={i} cx={x} cy={y} r={m.r} fill="#fff6dc" fillOpacity={beamOp * 0.5 * Math.sin(u * Math.PI)} />;
          })}
          <g clipPath={`url(#${ID}-wipe)`}>
            <path d={WINDOW(bx)} fill={`url(#${ID}-lit)`} />
          </g>
        </g>
      )}

      {/* the facts */}
      {FACTS.map((f, i) => {
        const p = factPos(i);
        const moving = f.access && IN_BOX[i] !== undefined && s.get(scene.mv[i]) > 0;
        if (moving) return null;
        const d = dropOf(i);
        const startY = 70;
        const y = moving ? p.y : lerp(startY, p.y, ease.enter(d)) + (moving ? 0 : fallDy);
        const x = moving ? p.x : p.x;
        const op = moving ? 1 : clamp01(d * 3) * (1 - fall);
        const dot = dots > 0 && !moving ? (stag(dots, i, 8, 2) > 0.5 ? (f.access ? 'ok' : 'no') : undefined) : moving && obs < 0.5 ? 'ok' : undefined;
        return (
          <FactCard
            key={i}
            x={x}
            y={y}
            text={f.text}
            kind={f.kind}
            opacity={op}
            dot={dot}
            wave={i === 2 ? s.get(scene.wave) : 0}
            gift={i === 3}
          />
        );
      })}

      {/* the window's edge, drawn over the cards so they visibly stop at it */}
      {win > 0.004 && boardOp > 0.004 && (
        <g opacity={boardOp} clipPath={`url(#${ID}-wipe)`}>
          <path d={WINDOW(bx)} fill="none" stroke="#ffffff" strokeWidth={3} strokeOpacity={0.85} />
          {hitG > 0 && <path d={`M ${46 + bx} 348 L ${358 + bx} 348`} stroke={WRONG} strokeWidth={7} strokeOpacity={hitG} strokeLinecap="round" />}
          {hitA > 0 && <path d={`M ${358 + bx} 286 L ${670 + bx} 286`} stroke={WRONG} strokeWidth={7} strokeOpacity={hitA} strokeLinecap="round" />}
        </g>
      )}

      {/* the observation boxes, then the Observation card */}
      {s.get(scene.obsTitle) > 0.004 && (
        <g opacity={s.get(scene.obsTitle)}>
          <rect x={OBS.x} y={OBS.y} width={OBS.w} height={OBS.h} rx={20} fill="#141b2b" stroke={SOFT} strokeOpacity={0.8} strokeWidth={2.5} />
          <Label x={OBS.x + 18} y={OBS.y + 42} text="Observation" size={34} color={SOFT} anchor="start" weight={800} />
          <Label x={OBS.x + OBS.w - 18} y={OBS.y + 42} text="the view Bob acts from" size={24} color={DIM} anchor="end" opacity={s.get(scene.viewLbl)} />
        </g>
      )}
      {physBoxOp > 0.004 && (
        <g opacity={physBoxOp}>
          <rect x={pb.x} y={pb.y} width={pb.w} height={pb.h} rx={14} fill={WORLD} fillOpacity={0.07} stroke={WORLD} strokeWidth={2.5} />
          <Label x={pb.x + 12} y={pb.y + 30} text="physical_observation" size={22} color={WORLD_LIT} anchor="start" family={mono} weight={600} />
        </g>
      )}
      {mentBoxOp > 0.004 && (
        <g opacity={mentBoxOp}>
          <rect x={mb.x} y={mb.y} width={mb.w} height={mb.h} rx={14} fill={MIND} fillOpacity={0.07} stroke={MIND} strokeWidth={2.5} />
          <Label x={mb.x + 12} y={mb.y + 30} text="mental_observation" size={22} color={MIND_LIT} anchor="start" family={mono} weight={600} />
        </g>
      )}
      {s.get(scene.shr) > 0.004 && (
        <g opacity={s.get(scene.shr)}>
          {(['see', 'hear', 'reach'] as const).map((w, i) => {
            const lit = s.get(scene[w]);
            return <Label key={w} x={[792, 856, 932][i]} y={104} text={w} size={24} color={mix('#56647f', WORLD_LIT, lit)} weight={lit > 0.5 ? 700 : 600} />;
          })}
          <Label x={pb.x + pb.w / 2} y={pb.y + pb.h + 34} text="nothing in reach here" size={22} color={DIM} opacity={s.get(scene.reach)} />
        </g>
      )}

      {/* passing facts drawn again on top of their boxes */}
      {FACTS.map((f, i) => {
        if (!(f.access && IN_BOX[i] !== undefined) || s.get(scene.mv[i]) <= 0) return null;
        const p = factPos(i);
        return <FactCard key={`top${i}`} x={p.x} y={p.y} text={f.text} kind={f.kind} dot={obs < 0.5 ? 'ok' : undefined} wave={i === 2 ? s.get(scene.wave) : 0} />;
      })}

      {/* the gate of cues */}
      {cues > 0.004 &&
        CUES.map((k, i) => {
          const a = cueAtWindow(i);
          const g = cueAtGate(i);
          const x = lerp(a.x + bx, g.x, gateOp);
          const y = lerp(a.y, g.y, gateOp);
          return <CueIcon key={k} kind={k} x={x} y={y} lit={k === 'speech' ? speechLit : 0} opacity={clamp01(cues - i)} />;
        })}
      {gateOp > 0.004 && <line x1={342} y1={196} x2={342} y2={448} stroke={DIM} strokeOpacity={0.45 * gateOp} strokeWidth={3} strokeDasharray="4 8" />}
      <Label x={514} y={216} text="unless a cue shows it" size={26} color={MIND_LIT} weight={700} opacity={s.get(scene.cueLbl)} />

      {/* the labels under the board */}
      <Label x={52} y={466} text="Bob can't see it" size={28} color={WRONG} anchor="start" weight={700} opacity={s.get(scene.cantSee)} />
      {s.get(scene.cantSee) > 0.004 && (
        // the crossed-out eye from chapter 1: what the target cannot see
        <g transform="translate(296 456) scale(1.15)" opacity={s.get(scene.cantSee)}>
          <path d="M -20 0 Q 0 -16 20 0 Q 0 16 -20 0 Z" fill="#0f1520" stroke={SOFT} strokeWidth={2.5} />
          <circle r={6} fill={SOFT} />
          <line x1={-18} y1={14} x2={18} y2={-14} stroke={WRONG} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Label x={52} y={466} text="a private intention stays behind" size={28} color={WRONG} anchor="start" weight={700} opacity={s.get(scene.stays)} />

      {/* Bob, the target */}
      {bob > 0.004 && (
        <g opacity={bob}>
          <Target x={BOB.x + (1 - bob) * 60} y={BOB.y} h={BOB.h} gx={-1} gy={0.15} breathe={breathe} uid={`${ID}-bob`} />
          <Label x={BOB.x} y={150} text="target = Bob" size={30} color={SOFT} weight={700} />
        </g>
      )}

      {/* the god's-eye view, locked away from him */}
      {s.get(scene.lockArrow) > 0.004 && (
        <g opacity={s.get(scene.lockArrow)}>
          <path d={`M ${BOARD.x + bx + BOARD.w} 200 Q 900 60 ${BOB.x - 60} 190`} fill="none" stroke={WRONG} strokeWidth={4} strokeDasharray="12 9" pathLength={1} />
          <path d={`M ${BOB.x - 60} 190 l -16 -10 M ${BOB.x - 60} 190 l -18 4`} stroke={WRONG} strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      <Lock x={900} y={128} p={s.get(scene.lock)} />

      {/* the guess */}
      {guess > 0.004 && (
        <g>
          <FactCard x={guessPos.x} y={guessPos.y} text="Alice intends: redirect" kind="m" opacity={guess} dashed={solid < 0.5} glow={bump(speechLit) * (1 - guessIn)} />
          {guessIn < 0.05 && <Label x={GUESS_FROM.x} y={GUESS_FROM.y - 16} text="a guess from her tone" size={22} color={MIND_LIT} anchor="start" opacity={guess} />}
        </g>
      )}
      {s.get(scene.flag) > 0.004 && (
        <g opacity={s.get(scene.flag)}>
          <path d={`M 702 461 l 16 -10 v 20 z`} fill={MIND_LIT} />
          <Label x={726} y={469} text="a guess, stored like a fact" size={22} color={MIND_LIT} anchor="start" weight={700} />
        </g>
      )}
      <Label x={OBS.x + OBS.w / 2} y={538} text="an example: made-up names, made-up guess" size={22} color={DIM} opacity={s.get(scene.obsTitle)} />

      {/* asking or deferring: not built */}
      {s.get(scene.ask) > 0.004 && (
        <g opacity={s.get(scene.ask)}>
          <rect x={44} y={360} width={256} height={64} rx={32} fill="none" stroke={SOFT} strokeOpacity={0.7} strokeWidth={2.5} strokeDasharray="10 7" />
          <Label x={172} y={386} text="ask or defer" size={24} color={SOFT} weight={700} />
          <Label x={172} y={412} text="when unsure" size={20} color={DIM} />
        </g>
      )}
      {s.get(scene.stamp) > 0.004 && (
        <g transform={`translate(172 ${470}) rotate(-6) scale(${1.4 - 0.4 * s.get(scene.stamp)})`} opacity={clamp01(s.get(scene.stamp) * 1.5)}>
          <rect x={-132} y={-24} width={264} height={46} rx={6} fill="#2a0f16" stroke={WRONG} strokeWidth={3} />
          <Label x={0} y={8} text="not built in Mentis" size={26} color={WRONG} weight={800} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
