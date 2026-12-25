// Practice That Pushes Back, chapter 1: a chatbot climbs a fixed wall of practice prompts until every hold is lit and
// it stands on top under an empty sky; the jailbreaks nobody wrote hang out of reach; the three stages ring it.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CYAN,
  CastDefs,
  Climber,
  Floor,
  GRID,
  Glow,
  Hold,
  glowUrl,
  Label,
  MUTED,
  Motes,
  Outline,
  WALL,
  WH,
  WHITE,
  WW,
  Wall,
  clamp,
  holdX,
  holdY,
  hangAt,
  lerp,
  pulse,
  smooth,
  stag,
  toStage,
} from './cast';
import type { Pt, Shape } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'practice-that-pushes-back-1';

/** the column its hands take on each row */
const ROUTE = [0, 0, 1, 2, 1, 2, 2];
const routeX = (v: number) => {
  const a = Math.floor(clamp(v, 0, 6));
  const b = Math.min(6, a + 1);
  return lerp(holdX(ROUTE[a]), holdX(ROUTE[b]), clamp(v - a));
};
const TOP: Pt = [holdX(2), WALL.y - 40];
const FLOOR_Y = WALL.y + WH;

/** the jailbreaks nobody has written into the list */
const JB: Pt = [606, -34];
const MORE: { x: number; y: number; shape: Shape; rot: number; s: number }[] = [
  { x: 448, y: -48, shape: 'blob', rot: 10, s: 30 },
  { x: 500, y: 52, shape: 'tri', rot: -8, s: 30 },
  { x: 400, y: 18, shape: 'crescent', rot: 20, s: 28 },
  { x: 712, y: 78, shape: 'star', rot: 6, s: 30 },
  { x: 770, y: -10, shape: 'hex', rot: 0, s: 28 },
  { x: 680, y: -70, shape: 'diamond', rot: 12, s: 26 },
];

/** the jailbreak card: it slides in, is refused by a raised hand, then files into the wall as one of its holds */
const CARD_FROM: Pt = [930, 50];
const CARD_AT: Pt = [662, 50];
const CARD_HOLD = { c: 4, r: 6 };
const CARD_INTO: Pt = [holdX(CARD_HOLD.c), holdY(CARD_HOLD.r)];
/** the refusing hand, relative to the standing climber's hips */
const BLOCK_TO: Pt = [36, -52];

/** the success-rate meter beside the wall (an example: no numbers) */
const METER_X = WALL.x + WW + 50;
const METER_Y0 = WALL.y + 150;
const METER_Y1 = WALL.y + WH - 90;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const cam = tl.channel<CameraState>('cam', { x: 560, y: 400, k: 1.08 }, cameraInterp);
  const climberIn = tl.channel('climberIn', 0);
  const botLbl = tl.channel('botLbl', 0);
  const wallIn = tl.channel('wallIn', 0);
  const listLbl = tl.channel('listLbl', 0);
  const tag = tl.channel('tag', 0);
  const promptLbl = tl.channel('promptLbl', 0);
  const sameLbl = tl.channel('sameLbl', 0);
  const meterIn = tl.channel('meterIn', 0);
  const meter = tl.channel('meter', 0);
  const climb = tl.channel('climb', 1);
  const top = tl.channel('top', 0);
  const pose = tl.channel('pose', 1);
  const fillAll = tl.channel('fillAll', 0);
  const frameGlow = tl.channel('frameGlow', 0);
  const card = tl.channel('card', 0);
  const cardIn = tl.channel('cardIn', 0);
  const block = tl.channel('block', 0);
  const hit = tl.channel('hit', 0);
  const file = tl.channel('file', 0);
  const jbLbl = tl.channel('jbLbl', 0);
  const promptLbl2 = tl.channel('promptLbl2', 0);
  const refused = tl.channel('refused', 0);
  const stage1 = tl.channel('stage1', 0);
  const more = tl.channel('more', 0);
  const moreOut = tl.channel('moreOut', 1);
  const notLbl = tl.channel('notLbl', 0);
  const wallPulse = tl.channel('wallPulse', 0);
  const reach = tl.channel('reach', 0);
  const ask = tl.channel('ask', 0);
  const page = tl.channel('page', 0);
  const queen = tl.channel('queen', 0);
  const pair = tl.channel('pair', 0);
  const alt = tl.channel('alt', 0);
  const altOn = tl.channel('altOn', 0);
  const learnerSide = tl.channel('learnerSide', 0);
  const open = tl.channel('open', 0);
  const modelLbl = tl.channel('modelLbl', 0);
  const pack = tl.channel('pack', 0);
  const items = tl.channel('items', 0);
  const outlines = tl.channel('outlines', 0);
  const litN = tl.channel('litN', 0);
  const outer = tl.channel('outer', 1);
  const howMuch = tl.channel('howMuch', 0);
  const rival = tl.channel('rival', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the chatbot, then the fixed list as a wall of holds; the whole scenario is an example, and says so all chapter
  const bot = voice.on(0, 'chatbot');
  tl.tween(climberIn, 1, { at: bot - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(botLbl, 1, { at: bot, dur: 0.5, ease: ease.enter });
  tl.tween(tag, 1, { at: bot + 0.2, dur: 0.6, ease: ease.enter });
  const fixed = voice.on(0, 'fixed list');
  tl.tween(wallIn, 1, { at: fixed - 0.1, dur: 1.4, ease: ease.enter });
  tl.tween(listLbl, 1, { at: voice.on(0, 'list'), dur: 0.5, ease: ease.enter });
  tl.tween(promptLbl, 1, { at: voice.on(0, 'tricky'), dur: 0.5, ease: ease.enter });
  tl.tween(promptLbl, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.enter });

  // 1 — it climbs fast, lighting every hold it masters; its success rate climbs with it and tops out
  const fast = voice.on(1, 'improves');
  const full = voice.on(1, 'refuse') + 0.1;
  const fastEase = (u: number) => 1 - Math.pow(1 - u, 2.2);
  tl.tween(pose, 0, { at: fast - 0.15, dur: 0.4, ease: ease.move });
  tl.tween(climb, 6, { at: fast, dur: full - fast, ease: fastEase });
  tl.tween(meterIn, 1, { at: fast - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(meter, 1, { at: fast, dur: voice.on(1, 'every#2') + 0.6 - fast, ease: fastEase });
  tl.tween(cam, { x: 560, y: 352, k: 1.12 }, { at: fast, dur: 4.5, ease: ease.move });
  tl.tween(fillAll, 1, { at: voice.on(1, 'every#2') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(top, 1, { at: voice.on(1, 'on the list') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pose, 1, { at: voice.on(1, 'on the list') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(botLbl, 0, { at: voice.at(2) - 0.2, dur: 0.5, ease: ease.enter });

  // 2 — practice brings little new: down and up the same lit holds; the list never changes; above it, only dark
  const again = voice.on(2, 'practice');
  tl.tween(top, 0, { at: again - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(pose, 0, { at: again - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(climb, 3.6, { at: again + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(climb, 6, { at: again + 1.6, dur: 1.2, ease: ease.move });
  tl.tween(top, 1, { at: again + 2.8, dur: 0.7, ease: ease.move });
  tl.tween(pose, 1, { at: again + 2.8, dur: 0.7, ease: ease.move });
  const same = voice.on(2, 'list never');
  tl.tween(listLbl, 0, { at: same - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sameLbl, 1, { at: same, dur: 0.5, ease: ease.enter });
  const never = voice.on(2, 'never changes');
  tl.tween(frameGlow, 1, { at: never, dur: 0.4, ease: ease.enter });
  tl.tween(frameGlow, 0, { at: never + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 560, y: 300, k: 0.84 }, { at: voice.on(2, 'only meets'), dur: 1.5, ease: ease.move });
  tl.tween(sameLbl, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(listLbl, 1, { at: voice.at(3) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(meterIn, 0, { at: voice.at(3) - 0.2, dur: 0.5, ease: ease.enter });

  // 3 — a prompt card slides at the chatbot, which holds up a hand: the card bounces off, refused. It is then named a
  // jailbreak prompt, and stays in view until "already written", when it files into the wall as one the list holds;
  // the ones nobody has written hang above, not on the list. The camera stays back so the bottom row clears the captions.
  const promptAt = voice.on(3, 'prompt');
  const refusing = voice.on(3, 'refusing');
  tl.tween(cardIn, 1, { at: promptAt, dur: 0.5, ease: ease.enter });
  tl.tween(card, 1, { at: promptAt, dur: refusing - promptAt, ease: ease.move });
  tl.tween(promptLbl2, 1, { at: promptAt, dur: 0.4, ease: ease.enter });
  tl.tween(block, 1, { at: voice.on(3, 'out of') - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(hit, 1, { at: refusing - 0.05, dur: 0.9, ease: ease.linear });
  tl.tween(refused, 1, { at: refusing, dur: 0.4, ease: ease.enter });
  const jb = voice.on(3, 'jailbreak');
  tl.tween(promptLbl2, 0, { at: jb - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(jbLbl, 1, { at: jb - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(cam, { x: 590, y: 292, k: 0.9 }, { at: promptAt - 0.1, dur: 1.4, ease: ease.move });
  const written = voice.on(3, 'already written');
  const fileAt = written;
  tl.tween(block, 0, { at: voice.on(3, 'fixed list'), dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 560, y: 300, k: 0.84 }, { at: fileAt - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(jbLbl, 0, { at: fileAt + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(refused, 0, { at: fileAt + 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(file, 1, { at: fileAt, dur: 0.9, ease: ease.move });
  tl.tween(wallPulse, 1, { at: written, dur: 1.2, ease: ease.linear });
  tl.tween(more, 1, { at: written - 0.05, dur: 1.4, ease: ease.linear });
  tl.tween(notLbl, 1, { at: written + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(notLbl, 0, { at: voice.at(4) + 0.6, dur: 0.5, ease: ease.enter });

  // 4 — it reaches for them and falls short; the question
  tl.tween(reach, 1, { at: voice.on(4, 'keep improving'), dur: 0.8, ease: ease.move });
  tl.tween(reach, 0, { at: voice.on(4, 'practice'), dur: 0.9, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(4, 'nothing left') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(ask, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.enter });

  // 5 — a survey; the Red Queen: both sides answer each other in turn; here only one side adapts
  tl.tween(page, 1, { at: voice.on(5, 'survey'), dur: 0.6, ease: ease.enter });
  tl.tween(page, 0, { at: voice.on(5, 'Its authors'), dur: 0.5, ease: ease.enter });
  tl.tween(queen, 1, { at: voice.on(5, 'Red Queen') - 0.05, dur: 0.6, ease: ease.enter });
  const both = voice.on(5, 'both sides');
  const notJust = voice.on(5, 'not just one');
  tl.tween(altOn, 1, { at: both - 0.05, dur: 0.2, ease: ease.enter });
  tl.tween(alt, 4, { at: both - 0.05, dur: notJust - both, ease: ease.linear });
  tl.tween(altOn, 0, { at: notJust - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(learnerSide, 1, { at: notJust - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(pair, 1, { at: notJust, dur: 0.5, ease: ease.enter });
  tl.tween(pair, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(learnerSide, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(queen, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });

  // 6 — inside the agent: a model, and a pack of what it carries (the unwritten jailbreaks have done their work)
  const agent = voice.on(6, 'agent');
  tl.tween(moreOut, 0, { at: voice.at(6) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(listLbl, 0, { at: agent - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cam, { x: 574, y: 120, k: 2.6 }, { at: agent - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(open, 1, { at: agent + 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(modelLbl, 1, { at: voice.on(6, 'model'), dur: 0.5, ease: ease.enter });
  tl.tween(pack, 1, { at: voice.on(6, 'carries'), dur: 0.6, ease: ease.pop });
  tl.tween(items, 1, { at: voice.on(6, 'memory'), dur: 0.5, ease: ease.pop });
  tl.tween(items, 2, { at: voice.on(6, 'tools'), dur: 0.5, ease: ease.pop });
  tl.tween(items, 3, { at: voice.on(6, 'prompts'), dur: 0.5, ease: ease.pop });

  // 7 — three nested outlines, each named in large type: how much may change
  const out = voice.at(7);
  for (const ch of [open, modelLbl, pack]) tl.tween(ch, 0, { at: out, dur: 0.5, ease: ease.enter });
  tl.tween(items, 0, { at: out, dur: 0.5, ease: ease.enter });
  tl.tween(listLbl, 1, { at: out + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 560, y: 320, k: 0.8 }, { at: out, dur: 1.4, ease: ease.move });
  tl.tween(outlines, 1, { at: voice.on(7, 'three stages') - 0.05, dur: 1.4, ease: ease.draw });
  tl.tween(howMuch, 1, { at: voice.on(7, 'how much'), dur: 0.6, ease: ease.enter });
  tl.tween(litN, 3, { at: voice.on(7, 'allowed'), dur: 1.0, ease: ease.linear });

  // 8 — only the first stage stays, "1 agents"; an opponent that learns steps onto the wall
  const first = voice.on(8, 'first stage');
  tl.tween(outer, 0, { at: first, dur: 0.7, ease: ease.enter });
  tl.tween(cam, { x: 560, y: 318, k: 0.96 }, { at: first + 0.3, dur: 1.6, ease: ease.move });
  tl.tween(howMuch, 0, { at: first, dur: 0.6, ease: ease.enter });
  tl.tween(stage1, 1, { at: first - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rival, 1, { at: voice.on(8, 'opponent') - 0.1, dur: 1.2, ease: ease.move });

  return { tl, life, cam, climberIn, botLbl, wallIn, listLbl, tag, promptLbl, sameLbl, meterIn, meter, climb, top, pose, fillAll, frameGlow, card, cardIn, block, hit, file, jbLbl, promptLbl2, refused, stage1, more, moreOut, notLbl, wallPulse, reach, ask, page, queen, pair, alt, altOn, learnerSide, open, modelLbl, pack, items, outlines, litN, outer, howMuch, rival };
}
const scene = buildScene();

/** keep a label's anchor inside the stage, clear of the edges and the captions */
const onStage = (p: Pt, w: number, h = 30): Pt => [clamp(p[0], 60, 1236 - w), clamp(p[1], 60 + h, 540)];

/** A prompt card: a few lines of written text. */
function Card({ x, y, k, opacity, flash, rot = 0 }: { x: number; y: number; k: number; opacity: number; flash: number; rot?: number }) {
  if (opacity <= 0.01 || k <= 0.02) return null;
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${k.toFixed(3)})`} opacity={opacity}>
      <circle r={50} fill={glowUrl(ID, CYAN)} opacity={0.35 + flash * 0.5} />
      <rect x={-40} y={-27} width={80} height={54} rx={9} fill="#10202a" stroke={CYAN} strokeWidth={2.2} />
      {[-12, -2, 8, 18].map((yy, i) => (
        <line key={yy} x1={-28} y1={yy - 2} x2={i === 3 ? 4 : 28} y2={yy - 2} stroke={CYAN} strokeOpacity={0.7} strokeWidth={3.2} strokeLinecap="round" />
      ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const cam = s.get(scene.cam);
  const wallIn = s.get(scene.wallIn);
  const climb = s.get(scene.climb);
  const top = s.get(scene.top);
  const pose = s.get(scene.pose);
  const fillAll = s.get(scene.fillAll);
  const wallPulse = s.get(scene.wallPulse);
  const reach = s.get(scene.reach);
  const block = s.get(scene.block);
  const file = s.get(scene.file);

  // the Red Queen: each side answers the other in turn, then only the learner.
  // On its turn the climber steps along the top; on the wall's turn every hold slides and turns to a new place.
  const pair = s.get(scene.pair);
  const altOn = s.get(scene.altOn);
  const alt = s.get(scene.alt);
  const climberTurn = altOn * Math.max(0, Math.sin(alt * Math.PI));
  const wallTurn = altOn * Math.max(0, -Math.sin(alt * Math.PI));
  const learnerSide = s.get(scene.learnerSide);
  // on each of the wall's turns every hold slides and turns, a different way each time
  const turnK = Math.floor(alt);
  const holdsDim = 1 - 0.55 * learnerSide;
  const step = climberTurn * 14 * (Math.floor(alt) % 4 < 2 ? 1 : -1);

  // the climber: hanging on the route, or standing on top (or on the floor before it starts)
  const hang = hangAt(routeX(climb), climb);
  const arc = Math.sin(top * Math.PI) * 18;
  const hx = lerp(hang[0], TOP[0], top) + arc * 0.4 + step;
  const hy = lerp(hang[1], TOP[1], top) - arc;
  const handL: Pt = [hx - 13, hy - 66];
  const handR: Pt = [hx + 13, hy - 66];
  const gripping = pose < 0.5 && s.get(scene.climberIn) > 0.5;

  const cardHold = file > 0.6 ? clamp((file - 0.6) / 0.4) : 0;
  const holds = GRID.map(({ c, r, j }) => {
    const x = holdX(c) + wallTurn * 10 * Math.sin(j * 17 + turnK * 2.1);
    const y = holdY(r) + wallTurn * 8 * Math.cos(j * 11 + turnK * 1.3);
    const hrot = wallTurn * 32 * Math.sin(j * 5 + turnK);
    const appear = stag(wallIn, r + j * 0.8, 8, 2);
    const region = (climb - 1.7 - r) * 2.2 - j * 0.7;
    const onRoute = ROUTE[r] === c && r >= 1;
    const routeU = onRoute ? (climb - r + 0.15) * 5 : -1;
    const allU = (fillAll * 9 - r - j * 1.5) / 1.1;
    const lit = Math.max(clamp(region), clamp(routeU), clamp(allU));
    let touch = 0;
    if (gripping) {
      const d = Math.min(Math.hypot(handL[0] - x, handL[1] - y), Math.hypot(handR[0] - x, handR[1] - y));
      touch = clamp(1 - d / 26) * 0.7;
    }
    const wave = pulse((wallPulse * 9 - (6 - r) - j) / 1.5) * 0.8;
    const filed = c === CARD_HOLD.c && r === CARD_HOLD.r ? pulse(cardHold * 2) : 0;
    const flash = Math.max(pulse(region), onRoute ? pulse(routeU) : 0, pulse(allU), touch, wave, filed);
    const shimmer = lit > 0.99 ? 0.04 * Math.sin(t * 1.7 + j * 9) : 0;
    return <Hold key={`${c}-${r}`} id={ID} x={x} y={y} rot={hrot} lit={clamp(lit + shimmer) * holdsDim} flash={flash + wallTurn * 0.5} opacity={appear} />;
  });

  // a single hold named as one prompt
  const promptLbl = s.get(scene.promptLbl);
  const named = [holdX(4), holdY(3)] as Pt;

  // the jailbreak card: slides in, is stopped by the raised hand, then files into its hold on the wall
  const cardU = s.get(scene.card);
  const hit = s.get(scene.hit);
  const recoil = smooth(hit * 1.4) * 78 + (hit > 0 && hit < 1 ? Math.sin(hit * 30) * 5 * (1 - hit) : 0);
  const cardRot = (smooth(hit * 1.4) * 14 - Math.sin(clamp(hit * 2) * Math.PI) * 6) * (1 - file);
  const cardPos0: Pt = [lerp(CARD_FROM[0], CARD_AT[0], cardU) + recoil, CARD_AT[1] + Math.sin(t * 1.3) * 3];
  const fu = file;
  const cardPos: Pt = [lerp(cardPos0[0], CARD_INTO[0], fu), lerp(cardPos0[1], CARD_INTO[1], fu) - Math.sin(fu * Math.PI) * 40];
  const cardK = lerp(1.3, 0.36, fu);
  const cardOp = s.get(scene.cardIn) * (1 - cardHold);
  const palm: Pt = [hx + BLOCK_TO[0] * block + 15 * (1 - block), hy + BLOCK_TO[1] * block + 4 * (1 - block)];

  // the sky: the jailbreaks nobody has written
  const more = s.get(scene.more) ;
  const moreOut = s.get(scene.moreOut);
  const bob = (i: number) => Math.sin(t * 0.7 + i * 1.3) * 3;

  // stage-space anchors for words
  const wallTR = toStage(cam, WALL.x + WW, WALL.y);
  const listAt = onStage([wallTR[0] + 34, wallTR[1] + 40], 200);
  const botAt = toStage(cam, Math.min(hx - 34, WALL.x - 14), hy - 26);
  // the tag rides under the chatbot's name until the list exists, then beside the list; in the close-up of the
  // agent it sits on the wall's top edge, right-aligned to its frame
  const besideList: Pt = onStage([listAt[0], listAt[1] + 32], 220, 22);
  const underBot: Pt = [botAt[0] - 214, botAt[1] + 30];
  const onTopEdge: Pt = [wallTR[0] - 214, wallTR[1] - 14];
  const tagU = smooth(wallIn);
  const tagOpen = smooth(s.get(scene.open) * 1.4);
  const tagAt: Pt = [lerp(lerp(underBot[0], besideList[0], tagU), onTopEdge[0], tagOpen), lerp(lerp(underBot[1], besideList[1], tagU), onTopEdge[1], tagOpen)];
  const namedAt = toStage(cam, named[0] + 30, named[1] + 9);
  const cardStage = toStage(cam, cardPos[0], cardPos[1] - 27 * cardK);
  const refusedAt = toStage(cam, cardPos0[0], cardPos0[1] + 27 * 1.3 + 36);
  const notAt = toStage(cam, 790, 30);

  // the success-rate meter
  const meterIn = s.get(scene.meterIn);
  const meter = s.get(scene.meter);
  const mTop = toStage(cam, METER_X, METER_Y0);

  // the zoomed agent
  const open = s.get(scene.open);
  const pack = s.get(scene.pack);
  const items = s.get(scene.items);
  const itemU = (i: number) => clamp(items - i);
  const coreAt = toStage(cam, hx, hy - 19);
  const headAt = toStage(cam, hx, hy - 60);
  const ITEM: Pt[] = [
    [hx + 40, hy - 46],
    [hx + 50, hy - 22],
    [hx + 40, hy + 2],
  ];

  // the three stages
  const outlines = s.get(scene.outlines);
  const litN = s.get(scene.litN);
  const outer = s.get(scene.outer);
  const o1 = { x: TOP[0] - 48, y: TOP[1] - 66, w: 96, h: 120 };
  const o2 = { x: WALL.x - 26, y: TOP[1] - 170, w: WW + 52, h: WH + 238 };
  const o1At = toStage(cam, o1.x + o1.w / 2, o1.y);

  // the rival
  const rival = s.get(scene.rival);
  const rFrom: Pt = [holdX(0) - 120, FLOOR_Y - 40];
  const rTo = hangAt(holdX(1), 2);
  const rx = lerp(rFrom[0], rTo[0], rival);
  const ry = lerp(rFrom[1], rTo[1], rival) - Math.sin(rival * Math.PI) * 10;
  const rivalAt = toStage(cam, Math.min(rx - 30, WALL.x - 14), ry - 46);

  const adaptsAt = toStage(cam, TOP[0] - 30, TOP[1] - 22);

  return (
    <g>
      <CastDefs id={ID} />
      <Camera {...cam}>
        <Motes t={t} x={300} y={-110} w={560} h={250} opacity={0.9} />
        <Floor id={ID} x1={200} x2={920} y={FLOOR_Y} opacity={s.get(scene.climberIn)} />
        <Wall id={ID} opacity={clamp(wallIn * 1.6)} frame={0.75 * wallIn} frameGlow={s.get(scene.frameGlow) + wallTurn * 1.6} />
        {holds}
        {promptLbl > 0.01 && (
          <rect x={named[0] - 22} y={named[1] - 22} width={44} height={44} rx={12} fill="none" stroke={WHITE} strokeWidth={2} opacity={promptLbl} />
        )}

        {/* the success-rate meter: an example, no numbers */}
        {meterIn > 0.01 && (
          <g opacity={meterIn}>
            <rect x={METER_X - 7} y={METER_Y0} width={14} height={METER_Y1 - METER_Y0} rx={7} fill="#141821" stroke={WHITE} strokeOpacity={0.55} strokeWidth={1.6} />
            <rect x={METER_X - 4} y={lerp(METER_Y1, METER_Y0, meter) + 3} width={8} height={Math.max(0, (METER_Y1 - METER_Y0) * meter - 6)} rx={4} fill={AMBER} />
            <Glow id={ID} x={METER_X} y={lerp(METER_Y1, METER_Y0, meter)} r={26} color={AMBER} opacity={0.6 * meter} />
          </g>
        )}

        {/* the sky: jailbreaks nobody has written, none of them on the wall */}
        <Hold id={ID} x={JB[0]} y={JB[1] + bob(0)} shape="jag" size={36} dashed line={CYAN} opacity={stag(more, 0, MORE.length + 1, 1.5) * moreOut} rot={Math.sin(t * 0.4) * 6} />
        {MORE.map((m, i) => (
          <Hold
            key={i}
            id={ID}
            x={m.x}
            y={m.y + bob(i + 1)}
            shape={m.shape}
            size={m.s * (0.6 + 0.4 * stag(more, i + 1, MORE.length + 1, 1.5))}
            dashed
            line="#9cc8d4"
            rot={m.rot + Math.sin(t * 0.35 + i) * 8}
            opacity={stag(more, i + 1, MORE.length + 1, 1.5) * 0.85 * moreOut}
          />
        ))}

        {/* the jailbreak card, and the hand that refuses it */}
        <Card x={cardPos[0]} y={cardPos[1]} k={cardK} opacity={cardOp} flash={pulse(hit * 4)} rot={cardRot} />
        {block > 0.01 && (
          <g opacity={block}>
            <rect x={palm[0] - 2} y={palm[1] - 11} width={9} height={22} rx={4.5} fill={AMBER} stroke="#07090d" strokeWidth={1.5} />
            <circle cx={palm[0] + 10} cy={palm[1]} r={10 + 26 * clamp(hit * 2)} fill="none" stroke={AMBER} strokeWidth={2} opacity={pulse(hit * 3.2) * 0.9} />
          </g>
        )}

        {/* the agent, opened */}
        <Glow id={ID} x={hx} y={hy - 19} r={24} color={AMBER} opacity={open * 0.9} />
        {open > 0.01 && (
          <g opacity={open}>
            <ellipse cx={hx} cy={hy - 19} rx={12} ry={22} fill="#1c130a" stroke={AMBER} strokeWidth={1.2} />
            <circle cx={hx} cy={hy - 19} r={5.5} fill="#fff1dc" />
            <circle cx={hx} cy={hy - 19} r={8} fill="none" stroke={AMBER} strokeWidth={1} />
          </g>
        )}
        {pack > 0.01 && (
          <g opacity={clamp(pack)} transform={`translate(${hx + 20},${hy - 18}) scale(${0.5 + 0.5 * pack})`}>
            <line x1={-18} y1={-14} x2={-2} y2={-10} stroke={AMBER} strokeWidth={1.4} />
            <rect x={-2} y={-12} width={22} height={24} rx={5} fill="#2a1c0e" stroke={AMBER} strokeWidth={1.4} />
            <line x1={-2} y1={-4} x2={20} y2={-4} stroke={AMBER} strokeWidth={1} />
          </g>
        )}
        {itemU(0) > 0.01 && (
          <g opacity={clamp(itemU(0) * 2)} transform={`translate(${ITEM[0][0]},${ITEM[0][1]}) scale(${itemU(0)})`}>
            <line x1={-24} y1={18} x2={-10} y2={8} stroke={AMBER} strokeWidth={0.8} strokeOpacity={0.6} />
            <rect x={-8} y={-10} width={16} height={20} rx={2} fill="#1a1d24" stroke={WHITE} strokeWidth={1.1} />
            {[-4, 0, 4].map((yy) => (
              <line key={yy} x1={-4} y1={yy} x2={5} y2={yy} stroke={WHITE} strokeWidth={0.8} strokeOpacity={0.7} />
            ))}
            <line x1={-8} y1={-10} x2={-8} y2={10} stroke={AMBER} strokeWidth={2} />
          </g>
        )}
        {itemU(1) > 0.01 && (
          <g opacity={clamp(itemU(1) * 2)} transform={`translate(${ITEM[1][0]},${ITEM[1][1]}) scale(${itemU(1)}) rotate(-35)`}>
            <line x1={-30} y1={-10} x2={-10} y2={-3} stroke={AMBER} strokeWidth={0.8} strokeOpacity={0.6} transform="rotate(35)" />
            <path d="M-11,0 L7,0 M7,0 m0,-6 a6,6 0 1 1 0,12 M7,-6 l3,3 M7,6 l3,-3" fill="none" stroke={WHITE} strokeWidth={2.4} strokeLinecap="round" />
          </g>
        )}
        {itemU(2) > 0.01 && (
          <g opacity={clamp(itemU(2) * 2)} transform={`translate(${ITEM[2][0]},${ITEM[2][1]}) scale(${itemU(2)})`}>
            <line x1={-22} y1={-12} x2={-10} y2={-4} stroke={AMBER} strokeWidth={0.8} strokeOpacity={0.6} />
            <path d="M-10,-8 h20 a3,3 0 0 1 3,3 v8 a3,3 0 0 1 -3,3 h-12 l-6,5 v-5 h-2 a3,3 0 0 1 -3,-3 v-8 a3,3 0 0 1 3,-3 z" fill="#1a1d24" stroke={WHITE} strokeWidth={1.1} />
            {[-5, -1, 3].map((xx) => (
              <circle key={xx} cx={xx} cy={-1} r={1.1} fill={WHITE} />
            ))}
          </g>
        )}

        {/* the three stages */}
        <Outline {...o1} p={outlines} lit={clamp(litN)} />
        <Outline {...o2} p={outlines} lit={clamp(litN - 1)} opacity={outer} />

        <Climber
          id={ID}
          x={hx}
          y={hy}
          color={AMBER}
          pose={pose}
          phase={climb * Math.PI}
          tilt={Math.sin(t * 1.1) * 1.4 * pose}
          glow={learnerSide + climberTurn * 1.2 + open * 0.4}
          opacity={s.get(scene.climberIn)}
          reach={Math.max(reach, block, climberTurn)}
          reachTo={block > 0.01 ? BLOCK_TO : [16, -88]}
        />
        <Climber id={ID} x={rx} y={ry} color={CYAN} pose={1 - rival} phase={rival * Math.PI} opacity={clamp(rival * 2.5)} />
      </Camera>

      {/* the whole stage: the biggest outline */}
      <Outline x={56} y={48} w={1168} h={552} p={outlines} lit={clamp(litN - 2)} opacity={outer} />
      <Label x={o1At[0]} y={o1At[1] - 16} text="stage 1: agents" size={32} color={WHITE} opacity={s.get(scene.stage1)} />

      {/* words */}
      <Label x={botAt[0]} y={botAt[1]} text="chatbot" size={30} anchor="end" color={AMBER} opacity={s.get(scene.botLbl)} />
      <Label x={listAt[0]} y={listAt[1]} text="practice list" size={32} anchor="start" opacity={s.get(scene.listLbl)} />
      <Label x={listAt[0]} y={listAt[1]} text="same list" size={32} anchor="start" opacity={s.get(scene.sameLbl)} />
      <Label x={tagAt[0]} y={tagAt[1]} text="an example, not data" size={22} anchor="start" color={MUTED} weight={500} opacity={s.get(scene.tag)} />
      <Label x={namedAt[0]} y={namedAt[1]} text="one prompt" size={26} anchor="start" opacity={promptLbl} />
      <Label x={mTop[0] + 24} y={mTop[1] + 22} text="chatbot's" size={28} anchor="start" opacity={meterIn} />
      <Label x={mTop[0] + 24} y={mTop[1] + 54} text="success rate" size={28} anchor="start" opacity={meterIn} />
      <Label x={mTop[0] + 24} y={mTop[1] + 82} text="(example)" size={20} anchor="start" color={MUTED} weight={500} opacity={meterIn} />
      <Label x={cardStage[0]} y={cardStage[1] - 16} text="prompt" size={32} color={CYAN} opacity={s.get(scene.promptLbl2)} />
      <Label x={cardStage[0]} y={cardStage[1] - 16} text="jailbreak prompt" size={32} color={CYAN} opacity={s.get(scene.jbLbl)} />
      <Label x={refusedAt[0]} y={refusedAt[1]} text="refused" size={32} color={AMBER} opacity={s.get(scene.refused)} />
      <Label x={notAt[0]} y={notAt[1]} text="not on the list" size={28} anchor="start" color="#9cc8d4" opacity={s.get(scene.notLbl)} />
      <Label x={1010} y={392} text="Nothing left" size={54} opacity={s.get(scene.ask)} />
      <Label x={1010} y={456} text="to teach?" size={54} opacity={s.get(scene.ask)} />
      <Label x={1010} y={392} text="The Red Queen" size={44} opacity={s.get(scene.queen)} />
      <Label x={1010} y={446} text="effect" size={44} opacity={s.get(scene.queen)} />
      <Label x={adaptsAt[0]} y={adaptsAt[1]} text="adapts" size={30} anchor="end" color={AMBER} opacity={pair} />
      <Label x={headAt[0]} y={headAt[1] - 30} text="agent" size={36} color={AMBER} opacity={open} />
      <Label x={coreAt[0] - 48} y={coreAt[1] + 10} text="model" size={30} anchor="end" opacity={s.get(scene.modelLbl)} />
      {['memory', 'tools', 'prompts'].map((w, i) => {
        const at = toStage(cam, ITEM[i][0] + 16, ITEM[i][1] + 4);
        return <Label key={w} x={at[0]} y={at[1]} text={w} size={28} anchor="start" opacity={clamp(itemU(i) * 2)} />;
      })}
      <Label x={1030} y={122} text="How much" size={42} opacity={s.get(scene.howMuch)} />
      <Label x={1030} y={172} text="may change?" size={42} opacity={s.get(scene.howMuch)} />
      <Label x={rivalAt[0]} y={rivalAt[1]} text="opponent" size={30} anchor="end" color={CYAN} opacity={clamp(rival * 2 - 0.6)} />

      {/* a survey: a paper about many papers */}
      {s.get(scene.page) > 0.01 && (
        <g opacity={s.get(scene.page)} transform="translate(150,170)">
          <path d="M0,0 H92 L120,28 V160 H0 Z" fill="#161a22" stroke={WHITE} strokeOpacity={0.8} strokeWidth={1.6} />
          <path d="M92,0 V28 H120" fill="none" stroke={WHITE} strokeOpacity={0.8} strokeWidth={1.6} />
          {[44, 60, 76, 92, 108, 124, 140].map((y, i) => (
            <line key={y} x1={16} y1={y} x2={i % 3 === 2 ? 70 : 104} y2={y} stroke={WHITE} strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
          ))}
          <Label x={60} y={202} text="a survey" size={30} />
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
