// Effect, chapter 4: the run loop. The frozen pipeline turns upright into a tree of op-tagged nodes; the gold fiber
// walks down it pushing continuations onto a stack, then pops them as 100 climbs back as 200 and 190 into an Exit.
// Then three doors: runSync (and its AsyncFiberException), runPromise, and runFork with a 0–500 ms timeline.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BLUE_LIT,
  CARD_INK,
  Card,
  CastDefs,
  DIM,
  Dust,
  FROST,
  Fiber,
  GOLD_LIT,
  GREEN,
  GREEN_LIT,
  INK,
  RED,
  RED_LIT,
  SOFT,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  num,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'effect-type-4';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const w0 = { cook: voice.on(0, 'cook'), someone: voice.on(0, 'someone'), inEffect: voice.on(0, 'In Effect'), called: voice.on(0, 'called') };
const w1 = {
  at: voice.at(1),
  runtime: voice.on(1, 'runtime'),
  tree: voice.on(1, 'tree'),
  op: voice.on(1, 'op tag'),
  on1: voice.on(1, 'On success'),
  on2: voice.on(1, 'on success#2'),
  leaf: voice.on(1, 'leaf'),
  hundred: voice.on(1, 'one hundred'),
};
const w2 = {
  at: voice.at(2),
  machine: voice.on(2, 'stack machine'),
  current: voice.on(2, 'current pointer'),
  stackOf: voice.on(2, 'stack of'),
  loop: voice.on(2, 'one loop'),
  evaluate: voice.on(2, 'evaluate'),
  over: voice.on(2, 'over and over'),
};
const w3 = { at: voice.at(3), push: voice.on(3, 'push'), hand: voice.on(3, 'hand'), descends: voice.on(3, 'descends'), remembering: voice.on(3, 'remembering') };
const w4 = {
  at: voice.at(4),
  leaf: voice.on(4, 'leaf'),
  hundred: voice.on(4, 'one hundred'),
  pays: voice.on(4, 'stack pays'),
  pop: voice.on(4, 'Pop'),
  feed: voice.on(4, 'feed'),
  climbs: voice.on(4, 'climbs'),
  transformed: voice.on(4, 'transformed'),
};
const w5 = { at: voice.at(5), exit: voice.on(5, 'an exit'), success: voice.on(5, 'Success'), failure: voice.on(5, 'Failure'), inspect: voice.on(5, 'value you can') };
const w6 = { at: voice.at(6), three: voice.on(6, 'Three doorways'), run: voice.on(6, 'Run sync'), crank: voice.on(6, 'turns the crank'), answer: voice.on(6, 'hands you') };
const w7 = { at: voice.at(7), temper: voice.on(7, 'temper'), async: voice.on(7, 'async'), fiber: voice.on(7, 'the fiber'), throws: voice.on(7, 'so it throws'), names: voice.on(7, 'names') };
const w8 = { at: voice.at(8), start: voice.on(8, 'start a fiber'), promise: voice.on(8, 'get back'), awaitIt: voice.on(8, 'await') };
const w9 = {
  at: voice.at(9),
  gives: voice.on(9, 'gives'),
  live: voice.on(9, 'live process'),
  repeats: voice.on(9, 'repeats'),
  interrupt: voice.on(9, 'interrupt#2'),
};
const w10 = { at: voice.at(10), fibers: voice.on(10, 'Fibers'), walk: voice.on(10, 'A walk'), exit: voice.on(10, 'exit') };

// ── layout ─────────────────────────────────────────────────────────────────
const TREE_X = 470;
const NY = [138, 272, 406]; // root, middle, leaf
const NODE_W = 340;
const NODE_H = 104;
const ROWY = 250;
const ROWX = [710, 455, 200]; // flatMap, map, fetch in the pipeline (root, middle, leaf)
const ROW_W = 230;
const ROW_H = 150;
const BEAD_X = TREE_X - NODE_W / 2 - 100;
const STACK = { x: 1000, top: 200, bot: 440, w: 230 };
const slotY = (i: number) => STACK.bot - 44 - i * 82;
const TOKEN_X = 680;
const EXIT = { x: 1000, y: 290, w: 350, h: 260 };
const DOORS = [250, 640, 1030];
const DOOR = { y: 270, w: 220, h: 300 };
// runFork's timeline: 0..500 ms
const TL_X0 = 420;
const TL_X1 = 1140;
const TL_Y = 330;
const msX = (ms: number) => TL_X0 + ((TL_X1 - TL_X0) * ms) / 500;

const BODIES = ['discount', '× 2', 'fetch amount'];
const ROW_TITLES = ['flatMap', 'map', 'Effect<number>'];
const TAGS = ['OnSuccess', 'OnSuccess', 'Success'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Door({ x, open, lit, label, num: n, opacity }: { x: number; open: number; lit: number; label: string; num: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  const L = x - DOOR.w / 2;
  const Tp = DOOR.y - DOOR.h / 2;
  const panelW = DOOR.w * (1 - 0.72 * open);
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <ellipse cx={x} cy={DOOR.y} rx={DOOR.w * 0.9} ry={DOOR.h * 0.7} fill={`url(#${UID}-halo)`} opacity={lit * 0.8} />}
      <rect x={L - 14} y={Tp - 14} width={DOOR.w + 28} height={DOOR.h + 14} rx={14} fill="#2a3446" stroke={mix('#6b7a92', GOLD_LIT, lit)} strokeWidth={4} />
      <rect x={L} y={Tp} width={DOOR.w} height={DOOR.h} rx={6} fill="#0b1018" />
      <rect x={L} y={Tp} width={DOOR.w} height={DOOR.h} rx={6} fill={GOLD_LIT} opacity={open * 0.12} />
      <path d={`M ${L} ${Tp} L ${L + panelW} ${Tp + open * 18} L ${L + panelW} ${Tp + DOOR.h - open * 18} L ${L} ${Tp + DOOR.h} Z`} fill={mix('#41607f', '#5a7fa6', lit)} stroke="#9db7d4" strokeWidth={2} />
      <circle cx={L + panelW - 22} cy={DOOR.y} r={7} fill={GOLD_LIT} opacity={1 - open * 0.7} />
      <Txt x={x} y={DOOR.y + DOOR.h / 2 + 34} size={32} color={mix('#d6deea', GOLD_LIT, lit)} font={mono} weight={700}>
        {`${n}  ${label}`}
      </Txt>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── which part: tree (0–5), doors (6–9), summary (10) ──
  const treeOut = win(T, w6.at, 0.7, ease.move);
  const treeBack = win(T, w10.at, 1.0, ease.move);
  const treeOp = Math.max(1 - treeOut, treeBack);
  const doorsIn = win(T, w6.three - 0.2, 0.7, ease.pop);
  const doorsOut = win(T, w10.at, 0.6, ease.move);

  // pipeline → tree
  const upright = win(T, w1.runtime - 0.4, 1.6, ease.move);
  const links = win(T, w1.tree, 0.6);
  const tagged = win(T, w1.op, 0.6);
  const frost = 1 - win(T, w2.machine, 1.0);
  // final summary: tree shrinks to the left
  const fin = treeBack;
  const treeX = lerp(TREE_X, 230, fin);
  const nodeW = lerp(NODE_W, 270, fin);
  const nodeY = (i: number) => lerp(NY[i], [150, 270, 390][i], fin);

  // line 0
  const cantLabel = span(T, w0.cook, w1.runtime, 0.5, 0.5);
  const beadIn = win(T, w0.someone, 2.2, ease.move);
  const fiberLabel = win(T, w0.called, 0.5);
  const qMark = span(T, w0.someone + 0.6, w0.called, 0.5, 0.3);

  // fiber position through the tree walk
  const bx0 = lerp(1280 + 40, 1060, beadIn);
  const atRoot = win(T, w2.machine, 1.0, ease.move);
  const toMid = win(T, w3.hand, 0.9, ease.move);
  const toLeaf = win(T, w3.descends + 0.4, 0.9, ease.move);
  const upMid = win(T, w4.climbs, 0.8, ease.move);
  const upRoot = win(T, w4.transformed, 0.8, ease.move);
  const level = toMid + toLeaf - upMid - upRoot; // 0 root, 1 mid, 2 leaf
  const levelY = (l: number) => (l <= 1 ? lerp(NY[0], NY[1], l) : lerp(NY[1], NY[2], l - 1));
  const beadX = lerp(bx0, BEAD_X, atRoot);
  const beadY = lerp(220, levelY(level), atRoot);
  const beadOp = (1 - treeOut) + treeBack * 0;
  const currentOp = span(T, w2.current, w5.exit, 0.5, 0.5);
  const loopOp = span(T, w2.loop, w5.exit, 0.5, 0.5);
  const evalGlow = (i: number) => {
    const at = [w2.evaluate, w3.hand + 0.5, w3.descends + 0.9][i];
    const base = i === 0 ? Math.max(blip(T, w2.evaluate, 1.0), blip(T, w2.over, 0.8), blip(T, w2.over + 0.8, 0.8)) : 0;
    return Math.max(base, blip(T, at, 1.2));
  };
  const opGlow = [Math.max(blip(T, w1.on1, 1.2), evalGlow(0)), Math.max(blip(T, w1.on2, 1.2), evalGlow(1)), Math.max(blip(T, w1.leaf, 1.4), blip(T, w4.leaf, 1.4), evalGlow(2))];
  const leafValue = win(T, w1.hundred, 0.4);

  // stack
  const stackOp = span(T, w2.stackOf, w5.exit, 0.6, 0.6);
  const stackLit = blip(T, w4.pays, 1.2);
  // pushes: flights from node to slot
  const push1 = win(T, w3.push, 1.1, ease.move);
  const push2 = win(T, w3.descends, 1.0, ease.move);
  const pop1 = win(T, w4.pop, 0.9, ease.move);
  const pop2 = win(T, w4.transformed - 0.7, 0.8, ease.move);
  const deep = span(T, w3.descends + 1.0, w4.pop, 0.4, 0.4);
  // the stack's walls hold what is in it: a floor at first, two slots after two pushes
  const filled = win(T, w3.push + 0.6, 0.6, ease.move) + win(T, w3.descends + 0.5, 0.6, ease.move) - win(T, w4.pop, 0.6, ease.move) - win(T, w4.transformed - 0.7, 0.6, ease.move);
  const stackTop = STACK.bot - 26 - 82 * Math.max(0, filled) - 18 * clamp01(filled);
  const emptyLabel = span(T, w4.transformed + 0.3, w5.exit, 0.4, 0.4);
  const trail = span(T, w3.remembering, w4.climbs, 0.6, 0.5);
  const pushWord = span(T, w3.push, w3.hand, 0.3, 0.3);
  const innerWord = span(T, w3.hand, w3.descends, 0.3, 0.3);

  // value token
  const tokenOp = span(T, w4.hundred, w5.success + 0.6, 0.4, 0.3);
  const tokenLevel = 2 - upMid - upRoot;
  const tokenY = levelY(tokenLevel);
  const tokenText = T < w4.feed + 0.5 ? '100' : T < w4.transformed + 0.4 ? '200' : '190';
  const tokenFlash = Math.max(blip(T, w4.feed + 0.4, 0.7), blip(T, w4.transformed + 0.3, 0.7));

  // exit
  const exitIn = win(T, w5.exit, 0.6, ease.pop);
  const exitOp = Math.max(span(T, w5.exit, w6.at, 0.6, 0.6), win(T, w10.walk, 0.6, ease.pop));
  const successOp = Math.max(win(T, w5.success, 0.5), win(T, w10.walk, 0.6));
  const failureOp = Math.max(win(T, w5.failure, 0.5), win(T, w10.walk + 0.3, 0.6));
  const tokenToExit = win(T, w5.success, 0.8, ease.move);
  const lens = span(T, w5.inspect, w6.at, 0.5, 0.5);
  const exitX = lerp(EXIT.x, 1030, fin);

  // doors
  const d1Lit = Math.max(span(T, w6.run, w8.at, 0.4, 0.5), 0);
  const d2Lit = span(T, w8.at, w9.at, 0.4, 0.5);
  const d3Lit = span(T, w9.at, w10.at, 0.4, 0.5);
  const d1Open = span(T, w6.crank - 0.3, w8.at, 0.6, 0.6);
  const d2Open = span(T, w8.start - 0.3, w9.at, 0.6, 0.6);
  const d3Open = span(T, w9.gives - 0.3, w10.at, 0.6, 0.6);
  // line 9: doors 1 and 2 leave, door 3 slides left
  const forkShift = win(T, w9.at, 1.0, ease.move);
  const door3X = lerp(DOORS[2], 180, forkShift);
  const d12Op = doorsIn * (1 - forkShift);
  const syncAnswer = span(T, w6.answer, w7.at, 0.4, 0.5);
  const syncLabel = span(T, w6.crank, w7.at, 0.5, 0.5);
  // line 7
  const asyncNode = span(T, w7.async - 0.1, w8.at, 0.5, 0.5);
  const jolt = blip(T, w7.fiber + 0.2, 0.5);
  const banner = span(T, w7.throws, w8.at, 0.4, 0.5);
  const bannerName = span(T, w7.names - 0.1, w8.at, 0.4, 0.5);
  // line 8
  const bubble = span(T, w8.promise, w9.at, 0.5, 0.5);
  const bubbleRise = win(T, w8.promise, 1.0, ease.move);
  const popped = win(T, w8.awaitIt, 0.4);
  const promiseLabel = span(T, w8.promise, w9.at, 0.4, 0.5);
  // line 9
  const forkFiberOut = win(T, w9.gives, 1.0, ease.move);
  const tlOp = span(T, w9.repeats - 0.4, w10.at, 0.5, 0.5);
  const playMs = clamp01((T - w9.repeats) / (w9.interrupt - w9.repeats)) * 500;
  const cut = win(T, w9.interrupt, 0.4);
  const liveLabel = span(T, w9.live, w10.at, 0.4, 0.5);

  // fiber for the doors
  let dfx = 0;
  let dfy = 0;
  let dfOp = 0;
  if (T >= w6.at && T < w10.at) {
    if (T < w8.at) {
      dfx = num(T, 60, [
        { at: w6.run, dur: 0.8, to: DOORS[0] - 160 },
        { at: w6.crank, dur: 1.2, to: DOORS[0] },
      ]);
      dfy = DOOR.y + 60 + jolt * -12;
      dfOp = win(T, w6.run - 0.2, 0.5);
    } else if (T < w9.at) {
      dfx = num(T, DOORS[0], [{ at: w8.at, dur: 1.2, to: DOORS[1] - 160 }, { at: w8.start, dur: 0.8, to: DOORS[1] }]);
      dfy = DOOR.y + 60;
      dfOp = 1;
    } else {
      // out of door 3 onto the timeline
      const sx = lerp(door3X, msX(0), forkFiberOut);
      dfx = T < w9.repeats ? sx : msX(Math.min(500, playMs));
      dfy = lerp(DOOR.y + 60, TL_Y, forkFiberOut);
      dfOp = win(T, w9.gives - 0.2, 0.4);
    }
  }

  const nodeTitle = (i: number) => (tagged > 0.5 ? TAGS[i] : ROW_TITLES[i]);
  const nodeBody = (i: number) => (i === 2 && leafValue > 0.5 ? '100' : BODIES[i]);

  return (
    <g>
      <CastDefs uid={UID} />
      <Dust T={T} />

      {/* ── the tree ── */}
      {treeOp > 0.01 && (
        <g opacity={treeOp}>
          {/* links */}
          {[0, 1].map((i) => (
            <line key={i} x1={treeX} y1={nodeY(i) + NODE_H / 2 + 4} x2={treeX} y2={nodeY(i + 1) - NODE_H / 2} stroke={BLUE_LIT} strokeWidth={5} opacity={links * (fin > 0 ? 1 : 1)} />
          ))}
          {[0, 1, 2].map((i) => {
            const x = lerp(ROWX[i], treeX, upright);
            const y = lerp(ROWY, nodeY(i), upright);
            const w = lerp(ROW_W, nodeW, upright);
            const h = lerp(ROW_H, NODE_H, upright);
            const stampScale = 1 + 0.4 * blip(T, w1.op + i * 0.15, 0.5);
            return (
              <g key={i}>
                <Card uid={UID} x={x} y={y} w={w} h={h} title={nodeTitle(i)} titleSize={26} frost={frost} T={T} glow={opGlow[i]} ruled={false} />
                <Txt x={x} y={y + h * 0.22} size={i === 2 && leafValue > 0.5 ? 40 : 30} color={CARD_INK} weight={700} font={i === 2 && leafValue > 0.5 ? mono : undefined}>
                  {nodeBody(i)}
                </Txt>
                {tagged > 0.01 && tagged < 1 && (
                  <rect x={x - w / 2 + 6} y={y - h / 2 + 4} width={w - 12} height={38} rx={8} fill="none" stroke="#ffffff" strokeWidth={3} opacity={1 - tagged} transform={`scale(1)`} />
                )}
                {stampScale > 1.01 && <rect x={x - (w / 2) * stampScale} y={y - h / 2 - 4} width={w * stampScale} height={50} rx={10} fill="none" stroke={BLUE_LIT} strokeWidth={3} opacity={(stampScale - 1) * 2} />}
              </g>
            );
          })}
          <Txt x={treeX + nodeW / 2 + 24} y={NY[0] - 28} size={26} color={SOFT} anchor="start" opacity={span(T, w1.op + 0.3, w2.at, 0.5, 0.5)}>
            op tag on every node
          </Txt>
          <Txt x={455} y={360} size={30} color={FROST} opacity={cantLabel}>
            a description can't run itself
          </Txt>
          {/* trail of dots back up */}
          {trail > 0.01 &&
            Array.from({ length: 9 }, (_, k) => (
              <circle key={k} cx={BEAD_X - 34} cy={lerp(NY[2], NY[0], k / 8)} r={4} fill={GOLD_LIT} opacity={trail * clamp01((T - w3.remembering) * 6 - k * 0.6)} />
            ))}
          {/* current pointer and loop */}
          {currentOp > 0.01 && (
            <g opacity={currentOp}>
              <line x1={beadX + 30} y1={beadY} x2={treeX - NODE_W / 2 - 10} y2={beadY} stroke={GOLD_LIT} strokeWidth={4} />
              <path d={`M ${treeX - NODE_W / 2 - 22} ${beadY - 9} L ${treeX - NODE_W / 2 - 6} ${beadY} L ${treeX - NODE_W / 2 - 22} ${beadY + 9}`} fill="none" stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" />
              <Txt x={beadX - 50} y={beadY + 2} size={26} color={GOLD_LIT} anchor="end">
                current
              </Txt>
            </g>
          )}
          {loopOp > 0.01 && (
            <g opacity={loopOp} transform={`rotate(${T * 140},${beadX},${beadY})`}>
              <path d={`M ${beadX + 40} ${beadY} A 40 40 0 1 1 ${beadX} ${beadY - 40}`} fill="none" stroke={GOLD_LIT} strokeWidth={3.5} />
              <path d={`M ${beadX - 9} ${beadY - 48} L ${beadX + 2} ${beadY - 40} L ${beadX - 9} ${beadY - 31}`} fill="none" stroke={GOLD_LIT} strokeWidth={3.5} strokeLinecap="round" />
            </g>
          )}
          <Txt x={beadX} y={beadY + 68} size={24} color={GOLD_LIT} opacity={span(T, w2.loop, w3.at, 0.4, 0.5)}>
            loop: evaluate
          </Txt>
          <Txt x={(BEAD_X + STACK.x) / 2 + 120} y={NY[0] - 6} size={24} color={GOLD_LIT} opacity={pushWord}>
            push
          </Txt>
          <Txt x={BEAD_X} y={(NY[0] + NY[1]) / 2 + 4} size={22} color={GOLD_LIT} opacity={innerWord}>
            inner ↓
          </Txt>
        </g>
      )}
      {/* the fiber during the tree walk */}
      <Fiber uid={UID} x={beadX} y={beadY} opacity={beadIn * beadOp} T={T} glow={atRoot} />
      <Txt x={1200} y={288} size={25} color={GOLD_LIT} anchor="end" opacity={fiberLabel * (1 - atRoot) * beadOp}>
        fiber = one running program
      </Txt>
      <Txt x={1060} y={290} size={40} color={GOLD_LIT} weight={800} opacity={qMark}>
        ?
      </Txt>
      <Txt x={BEAD_X} y={NY[2] + 72} size={24} color={GOLD_LIT} opacity={atRoot * (1 - treeOut) * (1 - fin) * (1 - span(T, w2.loop, w3.at, 0.3, 0.3))}>
        fiber
      </Txt>

      {/* stack */}
      {stackOp > 0.01 && (
        <g opacity={stackOp}>
          <Txt x={STACK.x} y={STACK.top - 64} size={32} color={INK} weight={700}>
            stack: continuations
          </Txt>
          <Txt x={STACK.x} y={STACK.top - 28} size={22} color={SOFT}>
            = what to do with the value
          </Txt>
          <path d={`M ${STACK.x - STACK.w / 2} ${stackTop} L ${STACK.x - STACK.w / 2} ${STACK.bot} L ${STACK.x + STACK.w / 2} ${STACK.bot} L ${STACK.x + STACK.w / 2} ${stackTop}`} fill="rgba(111,147,184,0.08)" stroke={mix(BLUE_LIT, GOLD_LIT, stackLit)} strokeWidth={4} strokeLinejoin="round" />
          <Txt x={STACK.x} y={STACK.bot + 34} size={24} color={SOFT} opacity={deep}>
            stack: 2 deep
          </Txt>
          <Txt x={STACK.x} y={STACK.bot + 34} size={24} color={SOFT} opacity={emptyLabel}>
            stack: empty
          </Txt>
        </g>
      )}
      {/* pushed / popped continuation cards */}
      {[0, 1].map((k) => {
        const push = k === 0 ? push1 : push2;
        const pop = k === 0 ? pop2 : pop1; // the last pushed pops first
        if (push <= 0.01 || pop >= 0.99) return null;
        const fromX = TREE_X + 40;
        const fromY = NY[k] + 20;
        const sx = lerp(fromX, STACK.x, push);
        const sy = lerp(fromY, slotY(k), push) - Math.sin(Math.PI * push) * 60;
        // popped: fly to beside the node the value is climbing to
        const tx = TOKEN_X + 150;
        const ty = NY[k];
        const x = lerp(sx, tx, pop);
        const y = lerp(sy, ty, pop) - Math.sin(Math.PI * pop) * 40;
        const op = 1 - clamp01((pop - 0.75) * 4);
        return (
          <g key={k} opacity={op * (1 - treeOut)}>
            <rect x={x - 95} y={y - 32} width={190} height={64} rx={12} fill="#f3ebd8" stroke={mix('#ffffff', GOLD_LIT, pop)} strokeWidth={3} />
            <Txt x={x} y={y + 2} size={30} color={CARD_INK} weight={700}>
              {BODIES[k]}
            </Txt>
          </g>
        );
      })}

      {/* the value token */}
      {tokenOp > 0.01 && (
        <g opacity={tokenOp}>
          {(() => {
            const x = lerp(TOKEN_X, EXIT.x - 70, tokenToExit);
            const y = lerp(tokenY, EXIT.y - 50, tokenToExit);
            return (
              <g>
                <circle cx={x} cy={y} r={58} fill={`url(#${UID}-halo)`} />
                <circle cx={x} cy={y} r={42} fill="#2a2210" stroke={mix(GOLD_LIT, '#ffffff', tokenFlash)} strokeWidth={4} />
                <Txt x={x} y={y + 2} size={36} color={mix(GOLD_LIT, '#ffffff', tokenFlash)} font={mono} weight={800}>
                  {tokenText}
                </Txt>
              </g>
            );
          })()}
        </g>
      )}

      {/* exit */}
      {exitOp > 0.01 && (
        <g opacity={exitOp} transform={`translate(${exitX},${EXIT.y}) scale(${0.85 + 0.15 * exitIn})`}>
          <rect x={-EXIT.w / 2} y={-EXIT.h / 2} width={EXIT.w} height={EXIT.h} rx={20} fill="#151b26" stroke="#7b8aa3" strokeWidth={3} />
          <Txt x={0} y={-EXIT.h / 2 + 34} size={34} color={INK} weight={800}>
            Exit
          </Txt>
          <g opacity={successOp}>
            <rect x={-EXIT.w / 2 + 18} y={-EXIT.h / 2 + 64} width={EXIT.w - 36} height={80} rx={14} fill={mix(GREEN, '#000000', 0.35)} stroke={GREEN_LIT} strokeWidth={3} />
            <Txt x={0} y={-EXIT.h / 2 + 105} size={30} color="#ffffff" font={mono} weight={700}>
              {T > w10.at ? 'Success' : 'Success(190)'}
            </Txt>
          </g>
          <g opacity={failureOp}>
            <rect x={-EXIT.w / 2 + 18} y={-EXIT.h / 2 + 158} width={EXIT.w - 36} height={80} rx={14} fill={mix(RED, '#000000', 0.35)} stroke={RED_LIT} strokeWidth={3} />
            <Txt x={0} y={-EXIT.h / 2 + 199} size={30} color="#ffffff" font={mono} weight={700}>
              {T > w10.at ? 'Failure' : 'Failure(Cause)'}
            </Txt>
          </g>
        </g>
      )}
      {lens > 0.01 && (
        <g opacity={lens} transform={`translate(${EXIT.x - 230 + 10 * Math.sin(T * 1.6)},${EXIT.y - 10})`}>
          <circle r={46} fill="rgba(191,226,255,0.12)" stroke="#e6f0fa" strokeWidth={6} />
          <line x1={-32} y1={32} x2={-66} y2={66} stroke="#e6f0fa" strokeWidth={10} strokeLinecap="round" />
        </g>
      )}
      <Txt x={EXIT.x} y={EXIT.y + EXIT.h / 2 + 36} size={26} color={SOFT} opacity={lens}>
        a value you can inspect
      </Txt>

      {/* ── doors ── */}
      <Door x={DOORS[0]} open={d1Open} lit={d1Lit} label="runSync" num="1" opacity={d12Op} />
      <Door x={DOORS[1]} open={d2Open} lit={d2Lit} label="runPromise" num="2" opacity={d12Op} />
      <Door x={door3X} open={d3Open} lit={d3Lit} label="runFork" num="3" opacity={doorsIn * (1 - doorsOut)} />
      <Fiber uid={UID} x={dfx} y={dfy} opacity={dfOp} T={T} glow={1 - cut} />
      <Txt x={DOORS[0] + 150} y={64} size={30} color={SOFT} opacity={syncLabel}>
        runs here, returns the value now
      </Txt>
      {syncAnswer > 0.01 && (
        <g opacity={syncAnswer} transform={`translate(${DOORS[0]},${DOOR.y - 20}) scale(${0.6 + 0.4 * win(T, w6.answer, 0.4, ease.pop)})`}>
          <rect x={-80} y={-36} width={160} height={72} rx={14} fill={mix(GREEN, '#000000', 0.3)} stroke={GREEN_LIT} strokeWidth={3} />
          <Txt x={0} y={2} size={40} color="#ffffff" font={mono} weight={800}>
            190
          </Txt>
        </g>
      )}
      {asyncNode > 0.01 && (
        <g opacity={asyncNode} transform={`translate(${DOORS[0]},${DOOR.y - 70})`}>
          <circle r={34} fill="#1c2433" stroke={SOFT} strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-20} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <line x1={0} y1={0} x2={14 * Math.cos(T * 2)} y2={14 * Math.sin(T * 2)} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <Txt x={0} y={56} size={26} color={SOFT}>
            async
          </Txt>
        </g>
      )}
      {banner > 0.01 && (
        <g opacity={banner} transform={`translate(${(1 - banner) * -40},0)`}>
          <rect x={120} y={208} width={1040} height={150} rx={18} fill="#3a1412" stroke={RED_LIT} strokeWidth={4} />
          <Txt x={640} y={256} size={44} color="#ffd9d4" font={mono} weight={800}>
            AsyncFiberException
          </Txt>
          <Txt x={640} y={314} size={30} color="#ffb4aa" font={mono} weight={600} opacity={bannerName / Math.max(0.01, banner)}>
            Fiber #0 cannot be resolved synchronously
          </Txt>
        </g>
      )}
      {bubble > 0.01 && (
        <g opacity={bubble}>
          {(() => {
            const bx = DOORS[1];
            const by = DOOR.y + 60 - 70 * bubbleRise;
            return (
              <g>
                <circle cx={bx} cy={by} r={lerp(72, 30, popped)} fill="rgba(167,139,250,0.12)" stroke={mix('#c4b5fd', GREEN_LIT, popped)} strokeWidth={3} opacity={1 - popped} />
                <Txt x={bx} y={by + 2} size={30} color="#e2dafc" font={mono} weight={700} opacity={1 - popped}>
                  Promise
                </Txt>
                <g opacity={popped}>
                  <rect x={bx - 80} y={by - 36} width={160} height={72} rx={14} fill={mix(GREEN, '#000000', 0.3)} stroke={GREEN_LIT} strokeWidth={3} />
                  <Txt x={bx} y={by + 2} size={40} color="#ffffff" font={mono} weight={800}>
                    190
                  </Txt>
                </g>
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={DOORS[1]} y={64} size={30} color={SOFT} opacity={promiseLabel * (1 - popped)}>
        returns a Promise
      </Txt>
      <Txt x={DOORS[1]} y={64} size={34} color={GOLD_LIT} weight={800} font={mono} opacity={promiseLabel * popped}>
        await it
      </Txt>

      {/* runFork timeline */}
      {tlOp > 0.01 && (
        <g opacity={tlOp}>
          <line x1={TL_X0} x2={TL_X1} y1={TL_Y} y2={TL_Y} stroke="#56627a" strokeWidth={4} strokeLinecap="round" />
          <line x1={TL_X0} x2={msX(Math.min(playMs, 500))} y1={TL_Y} y2={TL_Y} stroke={GOLD_LIT} strokeWidth={4} strokeLinecap="round" opacity={0.7} />
          {[0, 100, 200, 300, 400, 500].map((ms) => (
            <g key={ms}>
              <line x1={msX(ms)} x2={msX(ms)} y1={TL_Y + 10} y2={TL_Y + 22} stroke={DIM} strokeWidth={3} />
              {ms % 200 === 0 || ms === 500 ? (
                <Txt x={msX(ms)} y={TL_Y + 48} size={24} color={DIM} font={mono}>
                  {ms === 500 ? '500 ms' : `${ms}`}
                </Txt>
              ) : null}
            </g>
          ))}
          {[0, 200, 400].map((ms) => {
            const op = clamp01((playMs - ms) / 40 + (playMs >= ms ? 0.3 : 0));
            return (
              <g key={ms} opacity={T >= w9.repeats ? op : 0}>
                <line x1={msX(ms)} x2={msX(ms)} y1={TL_Y - 22} y2={TL_Y - 52} stroke={SOFT} strokeWidth={2} />
                <Txt x={msX(ms)} y={TL_Y - 76} size={26} color={INK} font={mono} weight={600}>
                  running…
                </Txt>
              </g>
            );
          })}
          <Txt x={(TL_X0 + TL_X1) / 2} y={TL_Y - 140} size={30} color={SOFT} opacity={win(T, w9.repeats, 0.5)}>
            log every 200 ms
          </Txt>
          {cut > 0.01 && (
            <g opacity={cut}>
              <g transform={`translate(${msX(500)},${TL_Y}) rotate(${-30 + 30 * cut})`}>
                <circle cx={-14} cy={22} r={10} fill="none" stroke={RED_LIT} strokeWidth={4} />
                <circle cx={14} cy={22} r={10} fill="none" stroke={RED_LIT} strokeWidth={4} />
                <line x1={-8} y1={14} x2={18} y2={-30} stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
                <line x1={8} y1={14} x2={-18} y2={-30} stroke={RED_LIT} strokeWidth={4} strokeLinecap="round" />
              </g>
              <Txt x={msX(500) - 10} y={TL_Y + 92} size={28} color={RED_LIT} weight={700}>
                interrupt at 500 ms
              </Txt>
            </g>
          )}
        </g>
      )}
      <Txt x={msX(0) + 160} y={TL_Y + 100} size={28} color={GOLD_LIT} opacity={liveLabel * (1 - cut)}>
        a live fiber
      </Txt>

      {/* ── summary ── */}
      {treeBack > 0.01 && (
        <g>
          <Txt x={230} y={66} size={34} color={INK} weight={700} opacity={win(T, w10.at, 0.5)}>
            tree
          </Txt>
          <Txt x={640} y={66} size={34} color={GOLD_LIT} weight={700} opacity={win(T, w10.fibers, 0.5)}>
            fiber + stack
          </Txt>
          <Txt x={1030} y={66} size={34} color={INK} weight={700} opacity={win(T, w10.walk, 0.5)}>
            Exit: Success | Failure
          </Txt>
          {(() => {
            const op = win(T, w10.fibers, 0.6, ease.pop);
            if (op <= 0.01) return null;
            return (
              <g opacity={op}>
                <path d={`M 560 160 L 560 430 L 720 430 L 720 160`} fill="rgba(111,147,184,0.08)" stroke={BLUE_LIT} strokeWidth={4} strokeLinejoin="round" />
                {[0, 1].map((k) => (
                  <g key={k}>
                    <rect x={570} y={360 - k * 80} width={140} height={60} rx={10} fill="#f3ebd8" />
                    <Txt x={640} y={391 - k * 80} size={26} color={CARD_INK} weight={700}>
                      {BODIES[k]}
                    </Txt>
                  </g>
                ))}
                <Fiber uid={UID} x={640} y={200} opacity={1} T={T} />
                <g transform={`rotate(${T * 140},640,200)`}>
                  <path d="M 680 200 A 40 40 0 1 1 640 160" fill="none" stroke={GOLD_LIT} strokeWidth={3.5} />
                </g>
              </g>
            );
          })()}
          {(() => {
            const op = win(T, w10.walk + 0.4, 0.5);
            if (op <= 0.01) return null;
            const ph = (T * 0.25) % 1;
            return (
              <g opacity={op}>
                <path d={`M 470 ${470} q 40 -30 80 0 t 80 0 t 80 0 t 80 0 t 80 0`} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="4 10" strokeDashoffset={-ph * 56} />
                <Txt x={1030} y={470} size={26} color={DIM} anchor="middle">
                  Effect.never: no exit
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
