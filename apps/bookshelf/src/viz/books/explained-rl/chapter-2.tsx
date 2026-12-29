// Reinforcement Learning, chapter 2: one 6×6 board that fills with crimson value, sweep by sweep, spreading from the
// gold square around the wall, until the map of values is the route.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  Arrow,
  Bonk,
  Card,
  Coin,
  DIM,
  Defs,
  Formula,
  GOAL6,
  GOLD,
  GoldSquare,
  INK,
  Label,
  MOVES,
  RIGHT,
  ROUTE6,
  Rulebook,
  SOFT,
  START6,
  Tile,
  Token,
  VALUE_HOT,
  VALUE_LIT,
  VI6,
  WallBlock,
  bestMove6,
  bump,
  clamp01,
  fmtV,
  isWall6,
  lerp,
  partial,
  smooth,
  stag,
  ui,
} from './cast';
import type { Grid } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-rl-2';

const G: Grid = { x0: 150, y0: 52, cell: 74, cols: 6, rows: 6 };
const X = (c: number) => G.x0 + c * G.cell;
const Yc = (r: number) => G.y0 + r * G.cell;
const CX = (c: number) => X(c) + G.cell / 2;
const CY = (r: number) => Yc(r) + G.cell / 2;
const PX = 940; // the right column

/** the sweep on which each square first gets a value */
const FIRST: number[][] = Array.from({ length: 6 }, (_, r) =>
  Array.from({ length: 6 }, (_, c) => {
    for (let k = 1; k < VI6.length; k++) if (VI6[k][r][c] > 0) return k;
    return 99;
  }),
);
const ROUTE_PX: [number, number][] = ROUTE6.map((p) => [CX(p.c), CY(p.r)]);
const ON_ROUTE = (c: number, r: number) => ROUTE6.some((p, i) => i < 10 && p.c === c && p.r === r);
// the board's top-right corner stays put while the camera leans in
const LEAN: CameraState = (() => {
  const k = 1.3;
  const px = X(6);
  const py = Yc(0);
  return { x: px - (px - 640) / k, y: py - (py - 360) / k, k };
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0 · the world
  const tiles = ch('tiles');
  tl.tween(tiles, 1, { at: 0.02, dur: 1.9, ease: ease.linear });
  const count36 = ch('count36');
  tl.tween(count36, 1, { at: voice.on(0, 'thirty') - 0.1, dur: 0.6, ease: ease.pop });
  const walls = ch('walls');
  tl.tween(walls, 1, { at: voice.on(0, 'few') - 0.1, dur: 0.9, ease: ease.linear });
  const gold = ch('gold');
  tl.tween(gold, 1, { at: voice.on(0, 'one') , dur: 0.6, ease: ease.pop });
  const token = ch('token');
  tl.tween(token, 1, { at: voice.on(0, 'agent') - 0.1, dur: 0.5, ease: ease.pop });
  const startTag = ch('startTag');
  tl.tween(startTag, 1, { at: voice.on(0, 'starts'), dur: 0.5, ease: ease.enter });
  const dirs = ch('dirs');
  tl.tween(dirs, 1, { at: voice.on(0, 'up'), dur: 0.4, ease: ease.enter });
  tl.tween(dirs, 2, { at: voice.on(0, 'down'), dur: 0.4, ease: ease.enter });
  tl.tween(dirs, 3, { at: voice.on(0, 'left'), dur: 0.4, ease: ease.enter });
  tl.tween(dirs, 4, { at: voice.on(0, 'right'), dur: 0.4, ease: ease.enter });
  tl.tween(dirs, 5, { at: voice.at(1) + 0.4, dur: 0.6, ease: ease.move });
  const example = ch('example');
  tl.tween(example, 1, { at: voice.on(0, 'world'), dur: 0.6, ease: ease.enter });
  tl.tween(count36, 0, { at: voice.at(1) + 1.0, dur: 0.5, ease: ease.move });

  // line 1 · every move changes where you stand; how good is it here?
  const hop = ch('hop'); // 0 at start, 1 up a square, 2 back
  tl.tween(hop, 1, { at: voice.on(1, 'move') , dur: 0.45, ease: ease.move });
  tl.tween(hop, 2, { at: voice.on(1, 'stand') - 0.1, dur: 0.45, ease: ease.move });
  const marks = ch('marks');
  tl.tween(marks, 1, { at: voice.on(1, 'move'), dur: 0.3, ease: ease.enter });
  tl.tween(marks, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  const route = ch('route');
  tl.tween(route, 1, { at: voice.on(1, 'reward') - 0.1, dur: 1.2, ease: ease.draw });
  const movesTag = ch('movesTag');
  tl.tween(movesTag, 1, { at: voice.on(1, 'many'), dur: 0.5, ease: ease.enter });
  const quest = ch('quest');
  tl.tween(quest, 1, { at: voice.on(1, 'how') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(quest, 2, { at: voice.on(1, 'be'), dur: 1.0, ease: ease.linear });
  const questTag = ch('questTag');
  tl.tween(questTag, 1, { at: voice.on(1, 'how'), dur: 0.5, ease: ease.enter });
  tl.tween(startTag, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });

  // line 2 · the value of a state
  const l2 = voice.at(2);
  tl.tween(quest, 3, { at: voice.on(2, 'value') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(questTag, 0, { at: voice.on(2, 'value') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(movesTag, 0, { at: l2, dur: 0.4, ease: ease.move });
  const valueTag = ch('valueTag');
  tl.tween(valueTag, 1, { at: voice.on(2, 'value'), dur: 0.6, ease: ease.enter });
  const card1 = ch('card1');
  tl.tween(card1, 1, { at: voice.on(2, 'value'), dur: 0.6, ease: ease.enter });
  const trail = ch('trail');
  tl.tween(trail, 1, { at: voice.on(2, 'total') - 0.1, dur: 1.4, ease: ease.draw });
  const coins = ch('coins');
  tl.tween(coins, 1, { at: voice.on(2, 'faraway'), dur: 0.6, ease: ease.enter });
  tl.tween(coins, 2, { at: voice.on(2, 'reward#2') , dur: 0.6, ease: ease.enter });
  tl.tween(coins, 3, { at: voice.on(2, 'discounted'), dur: 0.6, ease: ease.enter });
  const gammaTag = ch('gammaTag');
  tl.tween(gammaTag, 1, { at: voice.on(2, 'discounted'), dur: 0.6, ease: ease.enter });

  // line 3 · self-referential; start at zero; repeat
  const l3 = voice.at(3);
  tl.tween(card1, 0, { at: voice.on(3, 'equation'), dur: 0.5, ease: ease.move });
  const card2 = ch('card2');
  tl.tween(card2, 1, { at: voice.on(3, 'equation') + 0.25, dur: 0.6, ease: ease.enter });
  const loop = ch('loop');
  tl.tween(loop, 1, { at: voice.on(3, 'self') - 0.1, dur: 1.0, ease: ease.draw });
  const litR = ch('litR');
  tl.tween(litR, 1, { at: voice.on(3, 'reward') - 0.1, dur: 0.4, ease: ease.enter });
  const litV = ch('litV');
  tl.tween(litV, 1, { at: voice.on(3, 'next') - 0.1, dur: 0.4, ease: ease.enter });
  const litG = ch('litG');
  tl.tween(litG, 1, { at: voice.on(3, 'discounted') - 0.1, dur: 0.4, ease: ease.enter });
  for (const c of [litR, litV, litG]) tl.tween(c, 0, { at: voice.on(3, 'So'), dur: 0.6, ease: ease.move });
  tl.tween(loop, 0, { at: voice.on(3, 'So'), dur: 0.5, ease: ease.move });
  for (const c of [trail, coins, gammaTag, valueTag, route]) tl.tween(c, 0, { at: l3, dur: 0.6, ease: ease.move });
  const zeros = ch('zeros');
  tl.tween(zeros, 1, { at: voice.on(3, 'start') - 0.1, dur: 1.0, ease: ease.linear });
  const zeroTag = ch('zeroTag');
  tl.tween(zeroTag, 1, { at: voice.on(3, 'start'), dur: 0.5, ease: ease.enter });
  const repeat = ch('repeat');
  tl.tween(repeat, 1, { at: voice.on(3, 'keep') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(zeroTag, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });

  // the sweeps
  const sweep = ch('sweep');
  const spin = ch('spin');

  // line 4 · sweep one
  const l4 = voice.at(4);
  tl.tween(cam, LEAN, { at: l4, dur: 1.2, ease: ease.move });
  tl.tween(spin, 1, { at: l4, dur: 0.8, ease: ease.move });
  const ringsA = ch('ringsA');
  tl.tween(ringsA, 1, { at: voice.on(4, 'squares') - 0.1, dur: 0.5, ease: ease.enter });
  const fly = ch('fly');
  tl.tween(fly, 1, { at: voice.on(4, 'stepping'), dur: 0.9, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(4, 'stepping') + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(ringsA, 0, { at: voice.on(4, 'light') + 0.4, dur: 0.5, ease: ease.move });
  const nothing = ch('nothing');
  tl.tween(nothing, 1, { at: voice.on(4, 'Everything') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nothing, 0, { at: voice.at(5) + 1.2, dur: 0.5, ease: ease.move });

  // line 5 · sweep two
  tl.tween(spin, 2, { at: voice.at(5), dur: 0.8, ease: ease.move });
  const ringsB = ch('ringsB');
  tl.tween(ringsB, 1, { at: voice.on(5, 'squares') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sweep, 2, { at: voice.on(5, 'see'), dur: 1.4, ease: ease.move });
  tl.tween(ringsB, 0, { at: voice.on(5, 'away') + 0.4, dur: 0.5, ease: ease.move });
  const sum09 = ch('sum09');
  tl.tween(sum09, 1, { at: voice.on(5, 'worth') - 0.1, dur: 0.6, ease: ease.enter });
  const bloom = ch('bloom');
  tl.tween(bloom, 1, { at: voice.on(5, 'spreads') - 0.1, dur: 1.6, ease: ease.linear });

  // line 6 · sweep three
  const l6 = voice.at(6);
  tl.tween(cam, CAMERA_HOME, { at: l6, dur: 1.3, ease: ease.move });
  tl.tween(spin, 3, { at: l6, dur: 0.8, ease: ease.move });
  tl.tween(sweep, 3, { at: voice.on(6, 'wave') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(sum09, 0, { at: l6 + 0.4, dur: 0.5, ease: ease.move });
  const strip = ch('strip');
  tl.tween(strip, 1, { at: voice.on(6, 'Each') - 0.1, dur: 1.2, ease: ease.linear });

  // line 7 · let it run
  const l7 = voice.at(7);
  tl.tween(strip, 0, { at: l7 + 0.2, dur: 0.5, ease: ease.move });
  const runFrom = voice.on(7, 'run');
  const runTo = voice.on(7, 'exactly');
  tl.tween(sweep, 10, { at: runFrom, dur: runTo - runFrom, ease: ease.linear });
  tl.tween(spin, 10, { at: runFrom, dur: runTo - runFrom, ease: ease.linear });
  const blocked = ch('blocked');
  tl.tween(blocked, 1, { at: voice.on(7, 'value') - 0.1, dur: 1.4, ease: ease.linear });
  const longWay = ch('longWay');
  tl.tween(longWay, 1, { at: voice.on(7, 'flow') - 0.1, dur: 0.6, ease: ease.enter });
  const route2 = ch('route2');
  tl.tween(route2, 1, { at: voice.on(7, 'exactly') - 0.1, dur: 1.2, ease: ease.draw });

  // line 8 · the fixed point
  const l8 = voice.at(8);
  tl.tween(longWay, 0, { at: l8 + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(route2, 0, { at: l8 + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(sweep, 11, { at: voice.on(8, 'stops'), dur: 0.8, ease: ease.move });
  tl.tween(spin, 11, { at: voice.on(8, 'stops'), dur: 0.8, ease: ease.move });
  const change0 = ch('change0');
  tl.tween(change0, 1, { at: voice.on(8, 'No') - 0.1, dur: 0.5, ease: ease.enter });
  const fixed = ch('fixed');
  tl.tween(fixed, 1, { at: voice.on(8, 'fixed') - 0.1, dur: 0.6, ease: ease.pop });
  const agree = ch('agree');
  tl.tween(agree, 1, { at: voice.on(8, 'every') - 0.1, dur: 0.7, ease: ease.enter });

  // line 9 · look one step ahead
  const l9 = voice.at(9);
  const card2Out = l9 + 0.2;
  tl.tween(card2, 0, { at: card2Out, dur: 0.6, ease: ease.move });
  tl.tween(repeat, 0, { at: card2Out, dur: 0.6, ease: ease.move });
  tl.tween(change0, 0, { at: card2Out, dur: 0.6, ease: ease.move });
  tl.tween(fixed, 0, { at: card2Out, dur: 0.6, ease: ease.move });
  const look = ch('look');
  tl.tween(look, 1, { at: voice.on(9, 'look') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(agree, 0, { at: voice.on(9, 'look') - 0.1, dur: 0.4, ease: ease.move });
  const firstArrow = ch('firstArrow');
  tl.tween(firstArrow, 1, { at: voice.on(9, 'step#2') - 0.05, dur: 0.6, ease: ease.move });
  const arrows = ch('arrows');
  tl.tween(arrows, 1, { at: voice.on(9, 'valuable') , dur: 1.6, ease: ease.linear });
  const noSearch = ch('noSearch');
  tl.tween(noSearch, 1, { at: voice.on(9, 'No') - 0.1, dur: 0.5, ease: ease.enter });

  // line 10 · follow the arrows
  const l10 = voice.at(10);
  tl.tween(look, 0, { at: l10, dur: 0.4, ease: ease.move });
  tl.tween(noSearch, 0, { at: l10, dur: 0.4, ease: ease.move });
  tl.tween(firstArrow, 0, { at: l10, dur: 0.4, ease: ease.move });
  const walk = ch('walk');
  const walkFrom = voice.on(10, 'arrows');
  const walkTo = voice.on(10, 'reward');
  tl.tween(walk, 10, { at: walkFrom, dur: walkTo - walkFrom, ease: ease.linear });
  const goldFlash = ch('goldFlash');
  tl.tween(goldFlash, 1, { at: walkTo, dur: 0.9, ease: ease.linear });
  const greyNums = ch('greyNums');
  tl.tween(greyNums, 1, { at: voice.on(10, 'map') - 0.1, dur: 0.8, ease: ease.move });
  const strategy = ch('strategy');
  tl.tween(strategy, 1, { at: voice.on(10, 'map') - 0.1, dur: 0.6, ease: ease.enter });

  // line 11 · value iteration, replayed
  const viName = ch('viName');
  tl.tween(viName, 1, { at: voice.on(11, 'value') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(strategy, 0, { at: voice.on(11, 'value') - 0.1, dur: 0.4, ease: ease.move });
  const drain = ch('drain', 1);
  const ignorant = voice.on(11, 'start');
  tl.tween(drain, 0, { at: ignorant, dur: 0.6, ease: ease.move });
  tl.tween(arrows, 0, { at: ignorant, dur: 0.5, ease: ease.move });
  tl.tween(greyNums, 0, { at: ignorant + 0.6, dur: 0.1, ease: ease.move });
  tl.tween(walk, 0, { at: ignorant, dur: 0.9, ease: ease.move });
  tl.set(sweep, 0, ignorant + 0.65);
  tl.set(drain, 1, ignorant + 0.66);
  const askFrom = voice.on(11, 'let');
  const askTo = voice.on(11, 'answers');
  tl.tween(sweep, 10, { at: askFrom, dur: askTo - askFrom, ease: ease.linear });
  tl.tween(spin, 21, { at: askFrom, dur: askTo - askFrom, ease: ease.linear });
  tl.tween(sweep, 11, { at: askTo, dur: 0.6, ease: ease.move });
  const routeEnd = ch('routeEnd');
  tl.tween(routeEnd, 1, { at: voice.on(11, 'converge') - 0.1, dur: 1.2, ease: ease.draw });
  const untilTag = ch('untilTag');
  tl.tween(untilTag, 1, { at: voice.on(11, 'converge') - 0.1, dur: 0.6, ease: ease.enter });

  // line 12 · the catch: we knew the rules
  tl.tween(untilTag, 0, { at: voice.on(12, 'we') - 0.1, dur: 0.4, ease: ease.move });
  const book = ch('book');
  tl.tween(book, 1, { at: voice.on(12, 'we') - 0.05, dur: 0.6, ease: ease.pop });
  const bookGrey = ch('bookGrey');
  tl.tween(bookGrey, 1, { at: voice.on(12, 'agent') - 0.1, dur: 0.8, ease: ease.move });
  const bonk = ch('bonk');
  tl.tween(bonk, 1, { at: voice.on(12, 'bumping') - 0.05, dur: 0.7, ease: ease.linear });

  return {
    tl, marks, life, cam, tiles, count36, walls, gold, token, startTag, dirs, example, hop, route, movesTag, quest, questTag,
    valueTag, card1, trail, coins, gammaTag, card2, loop, litR, litV, litG, zeros, zeroTag, repeat, sweep, spin, ringsA,
    fly, nothing, ringsB, sum09, bloom, strip, blocked, longWay, route2, change0, fixed, agree, look, firstArrow, arrows,
    noSearch, walk, goldFlash, greyNums, strategy, viName, drain, routeEnd, untilTag, book, bookGrey, bonk,
  };
}
const scene = buildScene();

function valuesAt(sweep: number): number[][] {
  const k = Math.max(0, Math.min(VI6.length - 2, Math.floor(sweep)));
  const f = smooth(sweep - k);
  return VI6[k].map((row, r) => row.map((v, c) => lerp(v, VI6[k + 1][r][c], f)));
}

function ArrowGlyph({ x, y, a, len, color, opacity }: { x: number; y: number; a: number; len: number; color: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  const dx = MOVES[a].dc;
  const dy = MOVES[a].dr;
  return <Arrow x1={x - dx * len * 0.5} y1={y - dy * len * 0.5} x2={x + dx * len * 0.5} y2={y + dy * len * 0.5} color={color} width={4} head={13} opacity={opacity} />;
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const sweep = s.get(S.sweep);
  const drain = s.get(S.drain);
  const V = valuesAt(sweep).map((row) => row.map((v) => v * drain));
  const kShown = Math.min(11, Math.round(sweep));
  const zeros = s.get(S.zeros);
  const tilesU = s.get(S.tiles);
  const wallsU = s.get(S.walls);
  const greyNums = s.get(S.greyNums);
  const arrowsU = s.get(S.arrows);
  const bloom = s.get(S.bloom);
  const walk = s.get(S.walk);
  const hop = s.get(S.hop);

  // token position
  let tc = START6.c;
  let tr = START6.r;
  let look: [number, number] = [0.3, -0.4];
  if (hop > 0 && hop < 2) {
    tr = 5 - (hop <= 1 ? smooth(hop) : 1 - smooth(hop - 1));
    look = hop <= 1 ? [0, -1] : [0, 1];
  }
  if (walk > 0) {
    const i = Math.min(9, Math.floor(walk));
    const f = smooth(walk - i);
    const a = ROUTE6[i];
    const b = ROUTE6[Math.min(10, i + 1)];
    tc = lerp(a.c, b.c, f);
    tr = lerp(a.r, b.r, f);
    look = [b.c - a.c, b.r - a.r];
  }
  const bonkU = s.get(S.bonk);
  const bonkPush = bonkU > 0 && bonkU < 1 ? bump(clamp01(bonkU * 2.2)) : 0;
  if (bonkU > 0 && bonkU < 1) look = [-1, 0];
  const bob = Math.sin(life * 520) * 2;

  const tokenHome = walk < 0.01 && (hop <= 0.01 || hop >= 1.99) && s.get(S.zeros) > 0.01;
  const ringA = s.get(S.ringsA);
  const ringB = s.get(S.ringsB);
  const ringOn = (c: number, r: number): number => {
    let o = 0;
    if ((c === 4 && r === 0) || (c === 5 && r === 1)) o = Math.max(o, ringA);
    if ((c === 3 && r === 0) || (c === 4 && r === 1) || (c === 5 && r === 2)) o = Math.max(o, ringB);
    if ((c === 0 && r === 4) || (c === 1 && r === 5)) o = Math.max(o, s.get(S.look));
    if (c === 0 && r === 4) o = Math.max(o, s.get(S.agree));
    return o;
  };

  // tile reveal: a diagonal wave from the top-left
  const reveal = (c: number, r: number) => clamp01(tilesU * 2.2 - (c + r) * 0.11);

  const tiles: ReactElement[] = [];
  const halos: ReactElement[] = [];
  const nums: ReactElement[] = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const rv = reveal(c, r);
      if (isWall6(c, r)) {
        const order = [
          [2, 1],
          [2, 2],
          [2, 3],
          [4, 4],
        ].findIndex(([wc, wr]) => wc === c && wr === r);
        const wu = stag(wallsU, order, 4, 1.5);
        tiles.push(<Tile key={`t${c}${r}`} id={ID} x={X(c)} y={Yc(r)} s={G.cell} opacity={rv * (1 - wu)} />);
        const flash = bump(clamp01(s.get(S.blocked) * 2 - (c + r) * 0.1));
        tiles.push(<WallBlock key={`w${c}${r}`} id={ID} x={X(c)} y={Yc(r)} s={G.cell} opacity={wu} drop={1 - smooth(wu)} />);
        if (flash > 0.01)
          tiles.push(<rect key={`f${c}${r}`} x={X(c) + 4} y={Yc(r) + 4} width={G.cell - 8} height={G.cell - 8} rx={6} fill="none" stroke="#ffd3c4" strokeWidth={3} opacity={flash} />);
        continue;
      }
      if (c === GOAL6.c && r === GOAL6.r) {
        tiles.push(<Tile key={`t${c}${r}`} id={ID} x={X(c)} y={Yc(r)} s={G.cell} opacity={rv * (1 - s.get(S.gold))} />);
        continue;
      }
      const v = V[r][c];
      const bl = 1 + 0.35 * bump(clamp01(bloom * 1.6 - (FIRST[r][c] - 1) * 0.25)) * (FIRST[r][c] <= 2 ? 1 : 0);
      tiles.push(<Tile key={`t${c}${r}`} id={ID} x={X(c)} y={Yc(r)} s={G.cell} glow={v * bl} opacity={rv} />);
      if (v > 0.02) halos.push(<circle key={`h${c}${r}`} cx={CX(c)} cy={CY(r)} r={G.cell * 0.95} fill={VALUE_HOT} opacity={0.13 * v * bl} />);
      // the number on the square
      const target = VI6[Math.min(11, Math.max(0, Math.ceil(sweep - 0.5)))][r][c] * (drain > 0.5 ? 1 : 0);
      const arrowOn = arrowsU > 0 ? clamp01(arrowsU * 2.5 - ((5 - r) + c) * 0.15) : 0;
      const ny = CY(r) + 10 + arrowOn * 18;
      const size = lerp(27, 21, arrowOn);
      const col = greyNums > 0 ? `rgba(220,224,232,${lerp(1, 0.55, greyNums)})` : INK;
      const route = ON_ROUTE(c, r);
      const isStart = c === START6.c && r === START6.r;
      const under = isStart && tokenHome;
      const nx = CX(c) + (under ? 14 : 0);
      const nyy = under ? CY(r) + 30 : ny;
      const nsize = under ? 21 : size;
      // off the route, a number shows only while its ring is being talked about
      const near = clamp01(1 - (sweep - FIRST[r][c] - 1.0) / 0.3) * (sweep < 3.6 ? 1 : 0);
      const spoken = ringOn(c, r);
      const keep = route ? 1 : Math.max(near, spoken);
      if (target > 0.001 && keep > 0.01) {
        const fresh = sweep > 0 ? clamp01((sweep - (FIRST[r][c] - 1) - 0.35) / 0.35) : 1;
        nums.push(
          <text key={`n${c}${r}`} x={nx} y={nyy} fontSize={nsize} fill={col} textAnchor="middle" fontWeight={700} fontFamily={ui} opacity={fresh * keep} stroke="#3a0d18" strokeWidth={4} strokeOpacity={0.8} paintOrder="stroke">
            {fmtV(target)}
          </text>,
        );
      } else if (zeros > 0.01 && route && target <= 0.001) {
        const zu = clamp01(zeros * 2 - (c + r) * 0.09) * clamp01(1 - (sweep - 1.3) / 0.4);
        if (zu > 0.01)
          nums.push(
            <text key={`n${c}${r}`} x={nx} y={nyy} fontSize={nsize} fill={DIM} textAnchor="middle" fontWeight={600} fontFamily={ui} opacity={zu}>
              0
            </text>,
          );
      }
      if (arrowOn > 0.01) {
        const a = bestMove6(c, r);
        nums.push(<ArrowGlyph key={`a${c}${r}`} x={CX(c)} y={CY(r) - 10} a={a} len={34} color={INK} opacity={arrowOn} />);
      }
    }
  }

  // question marks spreading
  const quest = s.get(S.quest);
  const qs: ReactElement[] = [];
  if (quest > 0.01 && quest < 3) {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (isWall6(c, r) || (c === GOAL6.c && r === GOAL6.r)) continue;
        const d = Math.abs(c - START6.c) + Math.abs(r - START6.r);
        const u = d === 0 ? clamp01(quest) : clamp01((quest - 1) * 2.2 - d * 0.12);
        const o = u * (quest > 2 ? 1 - (quest - 2) : 1);
        if (o <= 0.01) continue;
        if (d === 0)
          qs.push(
            <text key={`q${c}${r}`} x={CX(c)} y={CY(r) - 34} fontSize={52} fill={GOLD} textAnchor="middle" fontWeight={800} fontFamily={ui} opacity={o} stroke="#07090d" strokeWidth={6} strokeOpacity={0.7} paintOrder="stroke">
              ?
            </text>,
          );
        else
          qs.push(
            <rect key={`q${c}${r}`} x={X(c) + 5} y={Yc(r) + 5} width={G.cell - 10} height={G.cell - 10} rx={8} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={o * 0.8} />,
          );
      }
    }
  }

  // rings that mark squares being talked about
  const ring = (c: number, r: number, o: number, color = INK, key = '') =>
    o > 0.01 ? <rect key={`r${key}${c}${r}`} x={X(c) + 2} y={Yc(r) + 2} width={G.cell - 4} height={G.cell - 4} rx={10} fill="none" stroke={color} strokeWidth={4} opacity={o} /> : null;
  const ringsA = s.get(S.ringsA);
  const ringsB = s.get(S.ringsB);
  const fly = s.get(S.fly);
  const agree = s.get(S.agree);
  const lookU = s.get(S.look);
  const firstArrow = s.get(S.firstArrow);
  const coinsU = s.get(S.coins);

  const routeU = Math.max(s.get(S.route), s.get(S.route2));
  const walkRoute = walk > 0 ? walk / 10 : 0;

  return (
    <g>
      <Defs id={ID} />
      <Camera {...s.get(S.cam)}>
        {/* the board plate */}
        <g opacity={clamp01(tilesU * 3)}>
          <rect x={G.x0 - 14} y={G.y0 - 14} width={G.cell * 6 + 28} height={G.cell * 6 + 28} rx={22} fill="#0e1117" stroke="#ffffff" strokeOpacity={0.08} strokeWidth={2} />
          <rect x={G.x0 - 14} y={G.y0 - 14} width={G.cell * 6 + 28} height={8} rx={4} fill="#ffffff" opacity={0.04} />
        </g>
        {halos}
        {tiles}
        {/* the dotted route (line 1, line 7) */}
        {routeU > 0.01 && <path d={partial(ROUTE_PX, routeU)} fill="none" stroke={GOLD} strokeWidth={4} strokeDasharray="2 12" strokeLinecap="round" opacity={0.95} />}
        {/* the glowing trail of line 2 */}
        {s.get(S.trail) > 0.01 && (
          <g>
            <path d={partial(ROUTE_PX, s.get(S.trail))} fill="none" stroke={GOLD} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.18} />
            <path d={partial(ROUTE_PX, s.get(S.trail))} fill="none" stroke={GOLD} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {/* the gold route walked in line 10 and settled in line 11 */}
        {walkRoute > 0.001 && <path d={partial(ROUTE_PX, walkRoute)} fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />}
        {s.get(S.routeEnd) > 0.01 && walk <= 0.001 && (
          <path d={partial(ROUTE_PX, s.get(S.routeEnd))} fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
        )}
        <GoldSquare id={ID} x={X(GOAL6.c)} y={Yc(GOAL6.r)} s={G.cell} opacity={s.get(S.gold)} flash={bump(s.get(S.goldFlash))} />
        {nums}
        {qs}
        {/* coins of line 2: reward worth less the further away */}
        {[
          { c: 4, t: '1', r: 26 },
          { c: 3, t: '0.9', r: 23 },
          { c: 2, t: '0.81', r: 20 },
        ].map((k, i) => {
          const o = clamp01(coinsU - i);
          if (o <= 0.01) return null;
          return <Coin key={k.t} id={ID} x={CX(k.c)} y={CY(0) - 2} r={k.r * (0.6 + 0.4 * o)} text="" opacity={o} />;
        })}
        {[
          { c: 4, t: '1' },
          { c: 3, t: '0.9' },
          { c: 2, t: '0.81' },
        ].map((k, i) => {
          const o = clamp01(coinsU - i);
          if (o <= 0.01) return null;
          return (
            <Label key={`l${k.t}`} x={CX(k.c)} y={CY(0) + 8} size={22} weight={800} color="#3b2500" halo={false} opacity={o}>
              {k.t}
            </Label>
          );
        })}
        {/* sweep 1: the two squares beside the gold, and the +1s flying in */}
        {ring(4, 0, ringsA, INK, 'a')}
        {ring(5, 1, ringsA, INK, 'a')}
        {fly > 0.01 && fly < 1 &&
          [
            [4, 0],
            [5, 1],
          ].map(([c, r]) => (
            <Coin key={`fly${c}`} id={ID} x={lerp(CX(5), CX(c), smooth(fly))} y={lerp(CY(0), CY(r), smooth(fly)) - 30 * bump(fly)} r={20} opacity={1 - smooth((fly - 0.8) / 0.2)} />
          ))}
        {ring(3, 0, ringsB, INK, 'b')}
        {ring(4, 1, ringsB, INK, 'b')}
        {ring(5, 2, ringsB, INK, 'b')}
        {ring(3, 0, s.get(S.sum09), GOLD, 's')}
        {/* line 8: the start agrees with its best neighbour */}
        {ring(0, 5, agree, GOLD, 'g')}
        {ring(0, 4, agree, INK, 'g')}
        {/* line 9: one step ahead */}
        {ring(0, 4, lookU, GOLD, 'l')}
        {ring(1, 5, lookU, GOLD, 'l')}
        {firstArrow > 0.01 && <Arrow x1={CX(0)} y1={CY(5) - 26} x2={CX(0)} y2={lerp(CY(5) - 26, CY(4) + 4, firstArrow)} color={GOLD} width={6} head={18} />}
        {/* the four directions */}
        {(() => {
          const d = s.get(S.dirs);
          if (d <= 0.01 || d >= 5) return null;
          const fade = d > 4 ? 1 - (d - 4) : 1;
          return [0, 1, 2, 3].map((a) => {
            const o = clamp01(d - a) * fade;
            const dx = MOVES[a].dc;
            const dy = MOVES[a].dr;
            return <Arrow key={a} x1={CX(0) + dx * 30} y1={CY(5) + dy * 30} x2={CX(0) + dx * 58} y2={CY(5) + dy * 58} color={GOLD} width={5} head={14} opacity={o} />;
          });
        })()}
        {/* a faint ring where the token stood */}
        {s.get(S.marks) > 0.01 && hop > 0.2 && (
          <circle cx={CX(0)} cy={CY(5)} r={G.cell * 0.2} fill="none" stroke={AGENT} strokeOpacity={0.5} strokeWidth={3} opacity={s.get(S.marks) * (hop > 1.8 ? 0 : 1)} />
        )}
        {s.get(S.marks) > 0.01 && hop > 1.2 && <circle cx={CX(0)} cy={CY(4)} r={G.cell * 0.2} fill="none" stroke={AGENT} strokeOpacity={0.5} strokeWidth={3} opacity={s.get(S.marks)} />}
        <Token
          id={ID}
          x={CX(tc) - bonkPush * 14 - (tokenHome ? 10 : 0)}
          y={CY(tr) + bob - (tokenHome ? 8 : 0)}
          r={G.cell * (tokenHome ? 0.27 : 0.31)}
          look={look}
          squash={bonkPush}
          opacity={s.get(S.token)}
        />
        <Bonk x={X(0) + 6} y={CY(5)} u={bonkU > 0 ? clamp01((bonkU - 0.15) * 1.6) : 0} />
        <Label x={86} y={CY(5) + 9} size={26} weight={700} opacity={s.get(S.startTag)}>
          start
        </Label>
      </Camera>

      {/* ── the right column ── */}
      <Label x={PX} y={520} size={22} color={DIM} weight={500} opacity={s.get(S.example)}>
        an example world
      </Label>
      {/* line 0 */}
      <g opacity={s.get(S.count36)}>
        <Label x={PX} y={268} size={64} weight={800}>
          6 × 6 = 36
        </Label>
        <Label x={PX} y={312} size={30} weight={500} color={SOFT}>
          squares
        </Label>
      </g>
      {/* line 1 */}
      <Label x={PX} y={406} size={32} weight={700} color={GOLD} opacity={s.get(S.movesTag)}>
        10 moves to the reward
      </Label>
      <Label x={PX} y={268} size={40} weight={800} opacity={s.get(S.questTag)}>
        How good is it to be here?
      </Label>
      {/* line 2 */}
      <Card x={PX} y={104} w={580} h={92} id={ID} opacity={s.get(S.card1)}>
        <Formula x={PX} y={118} size={36} parts={[{ t: 'value', lit: 1 }, { t: ' = ' }, { t: 'R', italic: true }, { t: '₁ + ' }, { t: 'γ', italic: true }, { t: 'R', italic: true }, { t: '₂ + ' }, { t: 'γ²', italic: true }, { t: 'R', italic: true }, { t: '₃ + …' }]} />
      </Card>
      <g opacity={s.get(S.valueTag)}>
        <Label x={PX} y={262} size={44} weight={800} color={VALUE_LIT}>
          value of a state
        </Label>
        <Label x={PX} y={306} size={30} weight={500} color={SOFT}>
          = reward still to come
        </Label>
      </g>
      <g opacity={s.get(S.gammaTag)}>
        <Label x={PX} y={400} size={34} weight={800} color={GOLD}>
          γ = 0.9
        </Label>
        <Label x={PX} y={440} size={26} weight={500} color={SOFT}>
          each step of delay × 0.9 (discount γ, gamma)
        </Label>
      </g>
      {/* line 3 */}
      <Card x={PX} y={104} w={600} h={92} id={ID} opacity={s.get(S.card2)} glow={Math.max(s.get(S.litR), s.get(S.litV), s.get(S.litG))}>
        <Formula
          x={PX}
          y={116}
          size={29}
          parts={[
            { t: 'value(here)', lit: s.get(S.loop) },
            { t: ' = ' },
            { t: 'reward', lit: s.get(S.litR) },
            { t: ' + ' },
            { t: '0.9 ×', lit: s.get(S.litG) },
            { t: ' value(next)', lit: Math.max(s.get(S.litV), s.get(S.loop)) },
          ]}
        />
      </Card>
      {s.get(S.loop) > 0.01 && (
        <g opacity={s.get(S.card2)}>
          <path
            d={partial(loopPts, s.get(S.loop))}
            fill="none"
            stroke={VALUE_LIT}
            strokeWidth={4}
            strokeLinecap="round"
          />
          {s.get(S.loop) > 0.95 && <Arrow x1={loopPts[loopPts.length - 2][0]} y1={loopPts[loopPts.length - 2][1]} x2={loopPts[loopPts.length - 1][0]} y2={loopPts[loopPts.length - 1][1]} color={VALUE_LIT} width={4} head={16} />}
          <Label x={PX} y={196} size={24} weight={600} color={VALUE_LIT}>
            refers to itself
          </Label>
        </g>
      )}
      <Label x={PX} y={410} size={32} weight={700} opacity={s.get(S.zeroTag)}>
        start: every square 0
      </Label>
      {/* the repeat wheel and the sweep counter */}
      {s.get(S.repeat) > 0.01 && (
        <g opacity={s.get(S.repeat)}>
          <g transform={`translate(${PX - 150},${262}) rotate(${s.get(S.spin) * 360})`}>
            <path d="M 0 -38 A 38 38 0 1 1 -36 -12" fill="none" stroke={VALUE_LIT} strokeWidth={7} strokeLinecap="round" />
            <polygon points="-48,-14 -24,-18 -36,4" fill={VALUE_LIT} transform="rotate(10)" />
          </g>
          {kShown === 0 || sweep < 0.5 ? (
            <Label x={PX - 92} y={282} size={52} weight={800} anchor="start">
              repeat
            </Label>
          ) : (
            <text x={PX - 92} y={292} fontFamily={ui} fill={INK} fontSize={40} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke">
              <tspan fontSize={40} fontWeight={600} fill={SOFT}>
                sweep{' '}
              </tspan>
              <tspan fontSize={92} fontWeight={800}>
                {kShown}
              </tspan>
            </text>
          )}
        </g>
      )}
      <Label x={PX} y={410} size={30} weight={700} opacity={s.get(S.nothing)}>
        0 everywhere else
      </Label>
      {s.get(S.sum09) > 0.01 && (
        <g opacity={s.get(S.sum09)}>
          <Label x={PX} y={410} size={44} weight={800}>
            0 + 0.9 × 1 = 0.9
          </Label>
          <Label x={PX} y={448} size={24} weight={500} color={SOFT}>
            reward + 0.9 × value next door
          </Label>
        </g>
      )}
      {s.get(S.strip) > 0.01 && (
        <g>
          {['1', '0.9', '0.81'].map((t, i) => (
            <Label key={t} x={PX - 190 + i * 190} y={420} size={48} weight={800} color={i === 0 ? INK : i === 1 ? '#f3c7d3' : '#e99ab0'} opacity={clamp01(s.get(S.strip) * 3 - i)}>
              {t}
            </Label>
          ))}
          {[0, 1].map((i) => (
            <g key={i} opacity={clamp01(s.get(S.strip) * 3 - i - 0.5)}>
              <Arrow x1={PX - 150 + i * 190} y1={404} x2={PX - 50 + i * 190} y2={404} color={SOFT} width={3} head={12} />
              <Label x={PX - 100 + i * 190} y={384} size={22} weight={600} color={SOFT}>
                × 0.9
              </Label>
            </g>
          ))}
        </g>
      )}
      <Label x={PX} y={410} size={34} weight={700} color={GOLD} opacity={s.get(S.longWay)}>
        value flows the long way
      </Label>
      <Label x={PX} y={364} size={30} weight={700} opacity={s.get(S.change0)}>
        change: 0
      </Label>
      {s.get(S.fixed) > 0.01 && (
        <g opacity={s.get(S.fixed)}>
          <Label x={PX} y={420} size={44} weight={800} color={GOLD}>
            fixed point
          </Label>
        </g>
      )}
      {agree > 0.01 && (
        <g opacity={agree}>
          <Label x={PX} y={476} size={30} weight={700}>
            start = 0.9 × 0.43 ≈ 0.39
          </Label>
        </g>
      )}
      <g opacity={lookU}>
        <Label x={PX} y={262} size={44} weight={800} color={GOLD}>
          look 1 step ahead
        </Label>
        <Label x={PX} y={306} size={28} weight={500} color={SOFT} opacity={firstArrow}>
          take the highest neighbour
        </Label>
      </g>
      <Label x={PX} y={410} size={30} weight={700} opacity={s.get(S.noSearch)}>
        no search tree
      </Label>
      {walk > 0.01 && walk <= 10 && (
        <text x={PX} y={290} textAnchor="middle" fontFamily={ui} fill={INK} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke" fontSize={40} opacity={clamp01(walk * 3) * (1 - s.get(S.viName))}>
          <tspan fontSize={96} fontWeight={800}>
            {Math.min(10, Math.ceil(walk - 0.4))}
          </tspan>
          <tspan fontSize={40} fontWeight={600} fill={SOFT}>
            {' steps'}
          </tspan>
        </text>
      )}
      <g opacity={s.get(S.strategy)}>
        <Label x={PX} y={410} size={36} weight={800} color={VALUE_LIT}>
          map of values = strategy
        </Label>
      </g>
      <g opacity={s.get(S.viName)}>
        <Label x={PX} y={130} size={48} weight={800} color={VALUE_LIT}>
          value iteration
        </Label>
      </g>
      {s.get(S.viName) > 0.01 && sweep > 0.4 && drain > 0.5 && s.get(S.book) < 0.99 && (
        <text x={PX} y={290} textAnchor="middle" fontFamily={ui} fill={INK} stroke="#07090d" strokeWidth={5} strokeOpacity={0.7} paintOrder="stroke" fontSize={40} opacity={s.get(S.viName) * (1 - s.get(S.book))}>
          <tspan fontSize={40} fontWeight={600} fill={SOFT}>
            {'sweep '}
          </tspan>
          <tspan fontSize={92} fontWeight={800}>
            {kShown}
          </tspan>
        </text>
      )}
      <g opacity={s.get(S.untilTag)}>
        <Label x={PX} y={400} size={32} weight={700}>
          sweep again and again
        </Label>
        <Label x={PX} y={440} size={32} weight={700}>
          until nothing changes
        </Label>
      </g>
      {s.get(S.book) > 0.01 && (
        <g opacity={s.get(S.book)}>
          <Rulebook x={PX - 170} y={330} s={110} grey={s.get(S.bookGrey)} />
          {s.get(S.bookGrey) < 0.5 ? (
            <path d={`M${PX - 200} ${400} l14 14 l28 -30`} fill="none" stroke={RIGHT} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={1 - s.get(S.bookGrey) * 2} />
          ) : (
            <Label x={PX - 170} y={346} size={64} weight={800} color={GOLD} opacity={(s.get(S.bookGrey) - 0.5) * 2}>
              ?
            </Label>
          )}
          <Label x={PX - 90} y={302} size={32} weight={800} anchor="start">
            we needed the rules
          </Label>
          <Label x={PX - 90} y={338} size={22} weight={500} color={SOFT} anchor="start">
            where each move leads,
          </Label>
          <Label x={PX - 90} y={366} size={22} weight={500} color={SOFT} anchor="start">
            what it pays
          </Label>
          <Label x={PX - 90} y={420} size={30} weight={700} color={GOLD} anchor="start" opacity={s.get(S.bookGrey)}>
            next: no rulebook
          </Label>
        </g>
      )}
    </g>
  );
}

// the self-reference loop under the card: from value(next) back to value(here)
const loopPts: [number, number][] = (() => {
  const pts: [number, number][] = [];
  const x0 = PX + 220;
  const x1 = PX - 220;
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    pts.push([lerp(x0, x1, u), 152 + Math.sin(u * Math.PI) * 24]);
  }
  return pts;
})();

export const vizScene = () => scene;
