// The Sealed Exam, chapter 2: a thick wall rises between the agent's bench and a sealed box; only the final method
// crosses, hidden cases of the same kind are run once, the score never comes back, cheats and a rule-breaker score
// zero, and the power-line run was not flagged by the audit.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Agent,
  BIG,
  BLUE,
  Card,
  DIM,
  Dot,
  Glow,
  INK,
  Label,
  ROSE,
  SealedBox,
  ScoreLine,
  ScoreToken,
  Wall,
  clamp,
  geminiTraces,
  lerp,
  smooth,
  typed,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'sealed-exam-2';

const G = geminiTraces(BIG);
const GROUND = 450;
const WALL = { x: 640, w: 88, top: 112, floor: 474, slotY: 310, slotH: 34 };
const BOX = { x: 965, floor: GROUND, w: 250, h: 200 };
const BOX_TOP = BOX.floor - BOX.h;
const METHOD = { x: 300, y: 262 };
const STACK = { x: 505, base: GROUND - 46 };
const AGENT = { x: 100, y: GROUND };
const RING = { x: 300, y: 258, r: 150 };
const FAR = { x: 752, y: WALL.slotY };
const TOP = { x: 640, y: 76 };
const AMBER_DOT = '#ffd79a';
const PRACTICE_X = [240, 302, 364];
const PRACTICE_Y = 364;
const HIDDEN_X = [872, 918, 964, 1010, 1056];
const HIDDEN_Y = 196;

// where the power-line chart returns on the bench at the end
const BACK = { tx: 104 - BIG.x0 * 0.46, ty: 150 - BIG.yt * 0.46, k: 0.46 };

// a few runs' saved versions, laid out for the audit: an example, not a count
const GRID_COLS = 6;
const GRID_ROWS = 3;
const gridPos = (i: number): Pt => [150 + (i % GRID_COLS) * 66, 252 + Math.floor(i / GRID_COLS) * 76];
const FLAGGED = 9;

// cheats, and the places on the wall they hit
const CHEATS = [
  { from: [150, 200] as Pt, hit: [WALL.x - WALL.w / 2 - 30, 160] as Pt, rest: 470 },
  { from: [210, 310] as Pt, hit: [WALL.x - WALL.w / 2 - 30, WALL.slotY] as Pt, rest: 330 },
  { from: [150, 400] as Pt, hit: [WALL.x - WALL.w / 2 - 30, 410] as Pt, rest: 190 },
];

// RSI-Exam's title block, over the far side before the verifier is named
const TITLE = { x: 900, y: 120 };
const DECK = { x: 1140, y: 150 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const shrink = ch('shrink');
  // the wall and the box are on stage from the chapter's first frame; nothing from chapter one carries over
  const wall = ch('wall', 1);
  const box = ch('box', 1);
  const title = ch('title');
  const deck = ch('deck');
  const rsi = ch('rsi');
  const titleOut = ch('titleOut');
  const top = ch('top');
  const method = ch('method');
  const agent = ch('agent');
  const stopped = ch('stopped');
  const ring = ch('ring');
  const sweep = ch('sweep');
  const ringOut = ch('ringOut');
  const practice = ch('practice');
  const pracLbl = ch('pracLbl');
  const ticks = ch('ticks');
  const saved = ch('saved');
  const savedLbl = ch('savedLbl');
  const pass = ch('pass');
  const slotGlow = ch('slotGlow');
  const verifier = ch('verifier');
  const lid = ch('lid');
  const cases = ch('cases');
  const hidLbl = ch('hidLbl');
  const same = ch('same');
  const run = ch('run');
  const farOut = ch('farOut');
  const token = ch('token');
  const tokenFly = ch('tokenFly');
  const stamp = ch('stamp');
  const tokenHome = ch('tokenHome');
  const note = ch('note');
  const notePass = ch('notePass');
  const noteOut = ch('noteOut');
  const cheats = ch('cheats');
  const cheatFly = ch('cheatFly');
  const zeros = ch('zeros');
  const cheatsOut = ch('cheatsOut');
  const benchOut = ch('benchOut');
  const grid = ch('grid');
  const lens = ch('lens');
  const flag = ch('flag');
  const flagLbl = ch('flagLbl');
  const zero = ch('zero');
  const auditOut = ch('auditOut');
  const back = ch('back');
  const lines = ch('lines');
  const others = ch('others');
  const notFlagged = ch('notFlagged');
  const split = ch('split');

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the wall and the sealed box; the bench line draws in; RSI-Exam, 80 tasks, what RSI means
  tl.tween(shrink, 1, { at: 0.1, dur: 1.4, ease: ease.move });
  tl.tween(title, 1, { at: voice.on(0, 'RSI-Exam'), dur: 0.8, ease: ease.linear });
  tl.tween(deck, 1, { at: voice.on(0, '80') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(rsi, 1, { at: voice.on(0, 'recursive'), dur: 0.6, ease: ease.enter });

  // 1 — a working method; up to 12 hours on a clock that may not run out
  tl.tween(method, 1, { at: voice.on(1, 'method') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(titleOut, 1, { at: voice.on(1, 'agent') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(1, 'agent'), dur: 0.6, ease: ease.pop });
  tl.tween(ring, 1, { at: voice.on(1, '12') - 0.15, dur: 0.6, ease: ease.enter });
  const stops = voice.on(3, 'stops');
  tl.tween(sweep, 0.72, { at: voice.on(1, '12'), dur: stops - voice.on(1, '12'), ease: ease.linear });

  // 2 — test each idea on practice cases; save each version
  tl.tween(practice, 1, { at: voice.on(2, 'test') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(pracLbl, 1, { at: voice.on(2, 'practice'), dur: 0.5, ease: ease.enter });
  tl.tween(ticks, 1, { at: voice.on(2, 'every'), dur: 1.6, ease: ease.linear });
  tl.tween(saved, 4, { at: voice.on(2, 'saves'), dur: 1.0, ease: ease.linear });
  tl.tween(savedLbl, 1, { at: voice.on(2, 'saves'), dur: 0.5, ease: ease.enter });
  tl.tween(saved, 7, { at: voice.on(2, 'saves') + 1.0, dur: stops - voice.on(2, 'saves') - 1.0, ease: ease.linear });

  // 3 — the agent stops (time left on the clock); one card crosses; the verifier
  tl.tween(stopped, 1, { at: stops, dur: 0.4, ease: ease.enter });
  const hand = voice.on(3, 'hands');
  tl.tween(pass, 1, { at: hand, dur: 1.9, ease: ease.move });
  tl.tween(slotGlow, 1, { at: hand + 0.7, dur: 0.4, ease: ease.enter });
  tl.tween(slotGlow, 0, { at: hand + 1.4, dur: 0.6, ease: ease.enter });
  tl.tween(top, 1, { at: voice.on(3, 'final'), dur: 0.45, ease: ease.move });
  tl.tween(verifier, 1, { at: voice.on(3, 'verifier') - 0.1, dur: 0.5, ease: ease.enter });

  // 4 — it runs the method once on hidden cases: the same kind of card as the practice cases, none shared
  const runs = voice.on(4, 'runs');
  tl.tween(ringOut, 1, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(savedLbl, 0, { at: voice.at(4), dur: 0.5, ease: ease.enter });
  tl.tween(lid, 1, { at: runs - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(cases, 1, { at: runs + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(top, 2, { at: voice.on(4, 'once'), dur: 0.45, ease: ease.move });
  tl.tween(run, 1, { at: voice.on(4, 'once') - 0.1, dur: 1.9, ease: ease.move });
  tl.tween(hidLbl, 1, { at: voice.on(4, 'hidden'), dur: 0.5, ease: ease.enter });
  tl.tween(top, 3, { at: voice.on(4, 'new'), dur: 0.45, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(4, 'overlap') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(same, 0, { at: voice.end(4) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(cases, 0, { at: voice.end(4) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(hidLbl, 0, { at: voice.end(4) - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(token, 1, { at: voice.end(4) + 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lid, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(farOut, 1, { at: voice.end(4) - 0.2, dur: 0.5, ease: ease.enter });

  // 5 — the score never goes back
  const nev = voice.on(5, 'never');
  tl.tween(practice, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(pracLbl, 0, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(tokenFly, 1, { at: nev - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(stamp, 1, { at: nev + 0.45, dur: 0.35, ease: ease.pop });
  tl.tween(top, 4, { at: nev + 0.45, dur: 0.45, ease: ease.move });
  tl.tween(tokenHome, 1, { at: nev + 0.6, dur: 1.4, ease: ease.move });

  // 6 — it can't carry answers in
  tl.tween(stamp, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(top, 5, { at: voice.at(6), dur: 0.45, ease: ease.move });
  tl.tween(note, 1, { at: voice.at(6), dur: 0.6, ease: ease.enter });
  tl.tween(notePass, 1, { at: voice.on(6, 'answers') - 0.5, dur: 1.8, ease: ease.move });
  tl.tween(noteOut, 1, { at: voice.end(6) - 0.4, dur: 0.6, ease: ease.enter });

  // 7 — cheats hit the wall, each takes a 0 as it hits; on "zero" the zeros pulse and the rule is written under them
  tl.tween(benchOut, 1, { at: voice.at(7), dur: 0.5, ease: ease.enter });
  tl.tween(cheats, 1, { at: voice.on(7, 'reviewers'), dur: 0.7, ease: ease.enter });
  tl.tween(cheatFly, 1, { at: voice.on(7, 'cheated') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(zeros, 1, { at: voice.on(7, 'zero') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(top, 6, { at: voice.on(7, 'zero') - 0.05, dur: 0.45, ease: ease.move });

  // 8 — the audit reads the runs; one broke a rule; it scored zero
  tl.tween(cheatsOut, 1, { at: voice.on(7, 'zero') + 2.0, dur: 0.5, ease: ease.enter });
  tl.tween(top, 6.5, { at: voice.at(8), dur: 0.4, ease: ease.enter });
  tl.tween(grid, 1, { at: voice.on(8, 'audit') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(8, 'audit') + 0.3, dur: 2.2, ease: ease.move });
  tl.tween(flag, 1, { at: voice.on(8, 'broke') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(top, 7, { at: voice.on(8, 'broke') + 0.3, dur: 0.45, ease: ease.move });
  tl.tween(flagLbl, 1, { at: voice.on(8, 'written'), dur: 0.5, ease: ease.enter });
  tl.tween(zero, 1, { at: voice.on(8, 'zero') - 0.1, dur: 0.6, ease: ease.pop });

  // 9 — only the flagged run stays in the audit; the power-line agent returns and takes a grey "not flagged" stamp;
  // then its lines return and split as it still tunes to what it sees
  tl.tween(others, 1, { at: voice.at(9) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(back, 1, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  tl.tween(notFlagged, 1, { at: voice.on(9, 'that') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(top, 8, { at: voice.on(9, 'that'), dur: 0.45, ease: ease.move });
  tl.tween(auditOut, 1, { at: voice.on(9, 'power-line') - 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(lines, 1, { at: voice.on(9, 'power-line'), dur: voice.on(9, 'agent') - voice.on(9, 'power-line'), ease: ease.linear });
  tl.tween(split, 1, { at: voice.on(9, 'still') - 0.05, dur: 1.1, ease: ease.move });

  return {
    tl, D, life, shrink, wall, box, title, deck, rsi, titleOut, top, method, agent, stopped, ring, sweep,
    ringOut, practice, pracLbl, ticks, saved, savedLbl, pass, slotGlow, verifier, lid, cases, hidLbl, same, run, farOut,
    token, tokenFly, stamp, tokenHome, note, notePass, noteOut, cheats, cheatFly, zeros, cheatsOut, benchOut, grid, lens,
    flag, flagLbl, zero, auditOut, back, lines, others, notFlagged, split,
  };
}
const scene = buildScene();

const TOP_LABELS = [
  '',
  'only the final method',
  'runs it once',
  'new cases, same kind',
  'score never returned',
  'no precomputed answers',
  'cheats score 0',
  '1 rule-breaker',
  'not flagged by the audit',
];

/** A path through a few points, by one progress value. */
function along(pts: Pt[], u: number): Pt {
  const n = pts.length - 1;
  const f = clamp(u) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const k = f - i;
  return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)];
}

/** The folded answer note a card tries to carry. */
function Note({ x, y, rot, opacity }: { x: number; y: number; rot: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      <path d="M-20,-15 L14,-15 L20,-9 L20,15 L-20,15 Z" fill="#2a1a22" stroke={ROSE} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M14,-15 L14,-9 L20,-9" fill="none" stroke={ROSE} strokeWidth={2} />
      <path d="M-12,-3 l4,4 l7,-8" fill="none" stroke={ROSE} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-12,8 l4,4 l7,-8" fill="none" stroke={ROSE} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Zero({ x, y, u, size = 52 }: { x: number; y: number; u: number; size?: number }) {
  if (u <= 0.01) return null;
  return (
    <g opacity={clamp(u)} transform={`translate(${x},${y}) scale(${0.6 + 0.4 * u})`}>
      <circle r={size * 0.66} fill={ROSE} opacity={0.16} />
      <Label x={0} y={size * 0.35} size={size} anchor="middle" weight={800} color={INK}>
        0
      </Label>
    </g>
  );
}

/** RSI-Exam's 80 tasks: one blank deck, no titles on the cards. */
function TaskDeck({ x, y, u }: { x: number; y: number; u: number }) {
  if (u <= 0.01) return null;
  const n = 20;
  const els: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const v = clamp(u * (n + 4) - i, 0, 1);
    if (v <= 0.01) continue;
    const yy = y + 30 - i * 3.2 - (1 - v) * 40;
    els.push(<rect key={i} x={x - 30} y={yy - 38} width={60} height={76} rx={6} fill="#151c2e" stroke={INK} strokeWidth={1.4} opacity={v * (0.35 + 0.65 * (i / n))} />);
  }
  return <g>{els}</g>;
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const g = (c: (typeof S)['life']) => s.get(c);
  const lifeT = g(S.life) * S.D;
  const shrink = g(S.shrink);
  const benchOp = 1 - g(S.benchOut);
  const topIdx = g(S.top);

  // ── the bench ──
  const methodU = g(S.method);
  const agentU = g(S.agent);
  const ringU = g(S.ring) * (1 - g(S.ringOut));
  const sweep = g(S.sweep);
  const practice = g(S.practice);
  const ticks = g(S.ticks);
  const saved = g(S.saved);
  const pass = g(S.pass);
  const stopped = g(S.stopped);
  const benchLine = clamp(shrink * 1.5 - 0.3);

  const stackN = Math.floor(saved + 0.001);
  const stackFrac = saved - stackN;
  const stackEls: ReactNode[] = [];
  const nStackCards = Math.min(7, Math.ceil(saved));
  for (let i = 0; i < nStackCards; i++) {
    const arriving = i === stackN ? stackFrac : 1;
    if (arriving <= 0.01) continue;
    const isTop = i === nStackCards - 1;
    const x = lerp(METHOD.x, STACK.x, smooth(arriving));
    const y = lerp(METHOD.y, STACK.base - i * 9, smooth(arriving)) - Math.sin(Math.PI * arriving) * 50;
    if (isTop && pass > 0.001) continue;
    stackEls.push(<Card key={`st${i}`} x={x} y={y} w={70} h={90} color={INK} opacity={benchOp} marks={4} />);
  }

  // ── the audit: 18 cards, all there from the first frame of the grid ──
  const gridU = g(S.grid);
  const auditOut = g(S.auditOut);
  const auditOp = gridU * (1 - auditOut);
  // the unflagged runs, the lens and the grid's labels leave first, so only the flagged run is left beside the agent
  const othersOp = auditOp * (1 - g(S.others));
  const flag = g(S.flag);
  const zero = g(S.zero);
  const auditEls: ReactNode[] = [];
  if (auditOp > 0.01) {
    for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
      if (i === FLAGGED) continue;
      const [gx, gy] = gridPos(i);
      auditEls.push(<Card key={`au${i}`} x={gx} y={gy + (1 - gridU) * 16} w={46} h={60} color={INK} opacity={othersOp * (1 - 0.45 * flag)} marks={3} />);
    }
    const [fx, fy] = gridPos(FLAGGED);
    auditEls.push(
      <g key="flagged">
        <Card x={fx} y={fy + (1 - gridU) * 16} w={46} h={60} s={1 + 0.25 * flag} color={flag > 0.5 ? ROSE : INK} fill={flag > 0.5 ? '#2a1620' : '#151c2e'} glow={flag} opacity={auditOp} marks={3} />
        <Zero x={fx} y={fy} u={zero * (1 - auditOut)} size={56} />
      </g>,
    );
  }
  const lensU = g(S.lens);
  const lensPath: Pt[] = [[80, 170], gridPos(2), gridPos(5), gridPos(6), gridPos(FLAGGED)];
  const lensAt = along(lensPath, lensU);

  // ── the card that crosses ──
  const topCardY = STACK.base - (nStackCards - 1) * 9;
  const passPath: Pt[] = [
    [STACK.x, topCardY],
    [STACK.x + 40, WALL.slotY - 50],
    [WALL.x - 70, WALL.slotY],
    [WALL.x + 70, WALL.slotY],
    [FAR.x, FAR.y],
  ];
  const run = g(S.run);
  const farOut = g(S.farOut);
  const runPath: Pt[] = [
    [FAR.x, FAR.y],
    [HIDDEN_X[0] - 10, HIDDEN_Y + 60],
    [HIDDEN_X[4] + 10, HIDDEN_Y + 60],
    [FAR.x, FAR.y],
  ];
  let card: Pt = along(passPath, pass);
  if (run > 0) card = along(runPath, run);
  const nearSlot = Math.abs(card[0] - WALL.x) < 80 ? 1 - Math.abs(card[0] - WALL.x) / 80 : 0;
  const squash = 1 - 0.78 * smooth(nearSlot);
  const cardOp = pass > 0.001 ? 1 - farOut : 0;

  // ── the box and the hidden cases that come out of it ──
  const lid = g(S.lid);
  const cases = g(S.cases);
  const same = g(S.same);
  const sameGlow = same * (0.5 + 0.5 * Math.sin(lifeT * 5));
  const caseEls: ReactNode[] = [];
  if (cases > 0.01) {
    HIDDEN_X.forEach((cx, i) => {
      const u = clamp(cases * 2 - i * 0.25);
      const lit = run > 0 ? clamp((run * 3 - 1) * 5 - i) : 0;
      caseEls.push(
        <Card key={`c${i}`} x={cx} y={lerp(BOX_TOP + 20, HIDDEN_Y, u)} w={52} h={64} rot={(i - 2) * 3} color={BLUE} fill={lit > 0.5 ? '#16263f' : '#0f1626'} glow={Math.max(lit, sameGlow)} opacity={u} marks={3} pattern="dots" />,
      );
    });
  }
  const tokenU = g(S.token);
  const tokenFly = g(S.tokenFly);
  const tokenHome = g(S.tokenHome);
  const stamp = g(S.stamp);
  const hitX = WALL.x + WALL.w / 2 + 26;
  let tk: Pt = [BOX.x, lerp(BOX_TOP - 10, BOX_TOP - 70, tokenU)];
  if (tokenFly > 0) tk = [lerp(BOX.x, hitX, tokenFly), lerp(BOX_TOP - 70, WALL.slotY, tokenFly) - Math.sin(Math.PI * tokenFly) * 60];
  if (tokenHome > 0) tk = [lerp(hitX, BOX.x, tokenHome), lerp(WALL.slotY, BOX_TOP - 4, tokenHome) - Math.sin(Math.PI * tokenHome) * 90];
  const tokenOp = tokenU * (1 - clamp((tokenHome - 0.75) * 4));

  // ── the note that is stripped off at the slot ──
  const note = g(S.note);
  const notePass = g(S.notePass);
  const noteOut = g(S.noteOut);
  const n2Path: Pt[] = [
    [WALL.x - 150, WALL.slotY],
    [WALL.x - 60, WALL.slotY],
    [WALL.x + 70, WALL.slotY],
    [FAR.x, FAR.y],
  ];
  const c2 = along(n2Path, notePass);
  const c2Near = Math.abs(c2[0] - WALL.x) < 80 ? 1 - Math.abs(c2[0] - WALL.x) / 80 : 0;
  const stripAt = 0.36;
  const fall = clamp((notePass - stripAt) / 0.5);
  const noteX = notePass < stripAt ? c2[0] + 24 : lerp(WALL.x - 66, WALL.x - 120, fall);
  const noteY = notePass < stripAt ? c2[1] - 44 : lerp(WALL.slotY - 44, GROUND - 16, fall * fall);

  // ── cheats ──
  const cheats = g(S.cheats);
  const cheatFly = g(S.cheatFly);
  const zeros = g(S.zeros);
  const cheatsOut = g(S.cheatsOut);
  const cheatEls: ReactNode[] = [];
  if (cheats > 0.01 && cheatsOut < 0.999) {
    CHEATS.forEach((c, i) => {
      const u = clamp(cheatFly * 1.6 - i * 0.3);
      const go = clamp(u / 0.4);
      const bk = clamp((u - 0.4) / 0.6);
      let x: number;
      let y: number;
      let rot = 0;
      if (u < 0.4) {
        x = lerp(c.from[0], c.hit[0], go * go);
        y = lerp(c.from[1], c.hit[1], go * go);
        rot = go * 8;
      } else {
        x = lerp(c.hit[0], c.rest, bk);
        y = lerp(c.hit[1], GROUND - 26, bk * bk) - Math.sin(Math.PI * bk) * 30;
        rot = 8 + bk * 82;
      }
      const flash = u > 0.36 && u < 0.6 ? 1 - Math.abs(u - 0.42) / 0.18 : 0;
      // its 0 lands as it hits, rides the card down, and settles just above it; it pulses on "zero"
      const hitU = clamp((u - 0.38) / 0.08);
      const zx = u < 0.4 ? c.hit[0] : x;
      const zy = u < 0.4 ? c.hit[1] : y - 66 * bk;
      cheatEls.push(
        <g key={`ch${i}`} opacity={cheats * (1 - cheatsOut)}>
          {flash > 0 && <Glow x={c.hit[0] + 24} y={c.hit[1]} r={70} color={ROSE} opacity={flash} />}
          <Card x={x} y={y} w={56} h={72} rot={rot} color={ROSE} fill="#26141c" marks={3} />
          <Zero x={zx} y={zy} u={hitU} size={46 + 10 * zeros * (1 - cheatsOut)} />
        </g>,
      );
    });
  }

  // ── not flagged: the agent returns with a grey audit stamp; its lines return on the bench, and split ──
  const backU = g(S.back);
  const linesU = g(S.lines);
  const split = g(S.split);
  const notFlagged = g(S.notFlagged);

  const breath = 0.5 + 0.5 * Math.sin(lifeT * 1.4);
  const methodBob = Math.sin(lifeT * 1.8) * 3;
  const agentTap = methodU > 0.5 ? 6 * (0.5 - 0.5 * Math.cos(lifeT * 7)) * (1 - stopped) + 2 * stopped * (0.5 - 0.5 * Math.cos(lifeT * 1.6)) : 0;
  const agentOp = Math.max(agentU * benchOp, backU);

  // the ring: twelve ticks and a sweep that stops where the agent stops
  const ringEls: ReactNode[] = [];
  if (ringU > 0.01) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const on = sweep >= i / 12 + 0.001 || i === 0 ? 1 : 0;
      ringEls.push(
        <line
          key={`t${i}`}
          x1={RING.x + Math.cos(a) * (RING.r - 12)}
          y1={RING.y + Math.sin(a) * (RING.r - 12)}
          x2={RING.x + Math.cos(a) * (RING.r + 6)}
          y2={RING.y + Math.sin(a) * (RING.r + 6)}
          stroke={on ? AMBER : DIM}
          strokeWidth={on ? 4 : 2.5}
          strokeLinecap="round"
        />,
      );
    }
  }
  const sweepA = sweep * Math.PI * 2 - Math.PI / 2;
  const arcD =
    sweep > 0.001
      ? `M${RING.x},${RING.y - RING.r} A${RING.r},${RING.r} 0 ${sweep > 0.5 ? 1 : 0} 1 ${RING.x + Math.cos(sweepA) * RING.r},${RING.y + Math.sin(sweepA) * RING.r}`
      : '';
  const titleOp = 1 - g(S.titleOut);

  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-lens`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0.02} />
        </radialGradient>
      </defs>

      {/* ground */}
      <line x1={80} x2={1200} y1={GROUND} y2={GROUND} stroke={INK} strokeWidth={2} opacity={0.35 * benchLine} />

      {/* RSI-Exam: the title, its 80 blank tasks, and what RSI stands for */}
      {titleOp > 0.01 && (
        <g opacity={titleOp}>
          <Label x={TITLE.x} y={TITLE.y} size={50} anchor="middle" color={INK} weight={700} spacing={1} opacity={g(S.title) > 0 ? 1 : 0}>
            {typed('RSI-Exam', g(S.title))}
          </Label>
          <Label x={TITLE.x} y={TITLE.y + 38} size={23} anchor="middle" color={DIM} opacity={g(S.rsi)}>
            RSI = recursive self-improvement
          </Label>
          <TaskDeck x={DECK.x} y={DECK.y - 30} u={g(S.deck)} />
          <Label x={DECK.x} y={DECK.y + 54} size={26} anchor="middle" color={INK} opacity={clamp(g(S.deck) * 2 - 1)}>
            80 tasks
          </Label>
        </g>
      )}

      {/* the clock ring */}
      {ringU > 0.01 && (
        <g opacity={ringU * benchOp}>
          <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke={DIM} strokeWidth={1.5} opacity={0.35} />
          {ringEls}
          {arcD && <path d={arcD} fill="none" stroke={AMBER} strokeWidth={5} strokeLinecap="round" opacity={0.9} />}
          {sweep > 0.001 && <circle cx={RING.x + Math.cos(sweepA) * RING.r} cy={RING.y + Math.sin(sweepA) * RING.r} r={8} fill={AMBER_DOT} />}
          <Label x={RING.x} y={RING.y - RING.r - 22} size={30} anchor="middle" color={INK}>
            12 hours
          </Label>
        </g>
      )}

      {/* the method */}
      {methodU > 0.01 && (
        <Card x={METHOD.x} y={METHOD.y + methodBob} w={84} h={108} color={AMBER} fill="#2a2214" glow={0.6 + 0.4 * breath} s={0.5 + 0.5 * methodU} opacity={methodU * benchOp} marks={5} />
      )}
      <Label x={METHOD.x} y={METHOD.y - 70} size={28} anchor="middle" color={AMBER} opacity={methodU * benchOp}>
        method
      </Label>

      {/* practice cases, with ticks */}
      {practice > 0.01 &&
        PRACTICE_X.map((px, i) => {
          const x = lerp(px - 200, px, practice);
          const tick = clamp(ticks * 3 - i);
          return (
            <g key={`p${i}`} opacity={practice * benchOp}>
              <Card x={x} y={PRACTICE_Y} w={52} h={64} color={INK} marks={3} glow={sameGlow} />
              {tick > 0.01 && (
                <g transform={`translate(${x + 18},${PRACTICE_Y - 32}) scale(${0.6 + 0.4 * tick})`} opacity={tick}>
                  <circle r={12} fill={AMBER} />
                  <path d="M-5,0 L-1.5,4 L5.5,-4" fill="none" stroke="#2a1d08" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              )}
            </g>
          );
        })}
      <Label x={PRACTICE_X[1]} y={PRACTICE_Y + 66} size={26} anchor="middle" color={INK} opacity={g(S.pracLbl) * benchOp}>
        practice cases
      </Label>

      {/* saved versions */}
      {stackEls}
      <Label x={STACK.x} y={GROUND + 30} size={24} anchor="middle" color={INK} opacity={g(S.savedLbl) * benchOp}>
        saved versions
      </Label>

      {/* the audit */}
      {auditEls}
      <Label x={127} y={198} size={28} color={INK} opacity={othersOp}>
        runs
      </Label>
      <Label x={200} y={198} size={22} color={DIM} opacity={othersOp}>
        an example
      </Label>
      <Label x={127} y={158} size={25} color={ROSE} opacity={g(S.flagLbl) * (1 - auditOut)}>
        hand-written, by task name
      </Label>
      {lensU > 0.01 && (
        <g opacity={clamp(lensU * 4) * (1 - auditOut) * (1 - g(S.others))}>
          <circle cx={lensAt[0]} cy={lensAt[1]} r={52} fill={`url(#${ID}-lens)`} stroke={INK} strokeWidth={5} />
          <line x1={lensAt[0] + 37} y1={lensAt[1] + 37} x2={lensAt[0] + 72} y2={lensAt[1] + 72} stroke={INK} strokeWidth={10} strokeLinecap="round" />
          <Label x={520} y={lensAt[1] + 9} size={26} color={INK}>
            audit
          </Label>
        </g>
      )}

      {/* the agent, and the audit's grey stamp: its run was not flagged */}
      <Agent id={`${ID}-agent`} x={AGENT.x} y={AGENT.y - 2} s={1.25 * (0.4 + 0.6 * Math.max(agentU * benchOp, backU))} rot={24} lift={agentTap} gaze={-20} opacity={agentOp} />
      {notFlagged > 0.01 && (
        <g transform={`translate(${AGENT.x + 40},${AGENT.y - 128}) scale(${notFlagged}) rotate(-6)`} opacity={clamp(notFlagged)}>
          <rect x={-22} y={-22} width={188} height={44} rx={8} fill="#141a28" stroke={DIM} strokeWidth={2.5} />
          <circle cx={0} cy={-3} r={10} fill="none" stroke={DIM} strokeWidth={3} />
          <line x1={7} y1={4} x2={14} y2={11} stroke={DIM} strokeWidth={4} strokeLinecap="round" />
          <Label x={24} y={8} size={22} color={DIM} weight={700}>
            not flagged
          </Label>
        </g>
      )}

      {/* cheats */}
      {cheatEls}
      <Label x={330} y={GROUND + 34} size={22} anchor="middle" color={DIM} opacity={g(S.zeros) * (1 - g(S.cheatsOut))}>
        a task is kept only if every cheat scores 0
      </Label>

      {/* the power-line lines, inside the rules */}
      {linesU > 0.01 && (
        <g transform={`translate(${BACK.tx},${BACK.ty}) scale(${BACK.k})`} opacity={backU}>
          <ScoreLine tr={G.blueEarly} u={linesU} kind="unseen" width={5} />
          <ScoreLine tr={G.amberEarly} u={linesU} kind="practice" width={5} />
          <ScoreLine tr={G.blueLate} u={split} kind="unseen" width={5} />
          <ScoreLine tr={G.amberLate} u={split} kind="practice" width={5} />
          {split > 0.98 && <Dot x={G.aEnd[0]} y={G.aEnd[1]} r={12} kind="practice" halo={0.6 + 0.4 * breath} />}
          {split > 0.98 && <Dot x={G.bEnd[0]} y={G.bEnd[1]} r={12} kind="unseen" halo={0.6 + 0.4 * breath} />}
        </g>
      )}
      <Label x={BACK.tx + G.aEnd[0] * BACK.k + 22} y={BACK.ty + G.aEnd[1] * BACK.k + 9} size={24} color={AMBER} opacity={clamp(split * 3 - 2)}>
        practice
      </Label>
      <Label x={BACK.tx + G.bEnd[0] * BACK.k + 22} y={BACK.ty + G.bEnd[1] * BACK.k + 9} size={24} color={BLUE} opacity={clamp(split * 3 - 2)}>
        unseen
      </Label>

      {/* the wall */}
      <Wall id={`${ID}-w`} x={WALL.x} top={WALL.top} floor={WALL.floor} w={WALL.w} slotY={WALL.slotY} slotH={WALL.slotH} rise={g(S.wall)} glow={g(S.slotGlow)} />

      {/* the sealed box */}
      <SealedBox id={`${ID}-box`} x={BOX.x} floor={BOX.floor} w={BOX.w} h={BOX.h} open={lid} glow={0.6 + 0.4 * breath} opacity={g(S.box)} s={0.85 + 0.15 * g(S.box)} />
      <Label x={BOX.x + 20} y={BOX_TOP - 46} size={32} anchor="middle" color={INK} opacity={g(S.verifier) * (1 - clamp(lid * 3)) * (1 - clamp(g(S.token) * 3) + clamp(g(S.tokenHome) * 3 - 2))}>
        verifier
      </Label>
      {caseEls}
      <Label x={HIDDEN_X[2]} y={HIDDEN_Y - 52} size={26} anchor="middle" color={BLUE} opacity={g(S.hidLbl)}>
        hidden cases
      </Label>

      {/* the crossing card */}
      {cardOp > 0.01 && (
        <g transform={`translate(${card[0]},${card[1]}) scale(1,${squash})`}>
          <Card x={0} y={0} w={70} h={90} color={AMBER} fill="#2a2214" glow={0.8} marks={5} opacity={cardOp} />
        </g>
      )}

      {/* the score that can't go back */}
      <ScoreToken x={tk[0]} y={tk[1]} r={20} opacity={tokenOp} />
      {stamp > 0.01 && (
        <g opacity={clamp(stamp)}>
          <path d={`M${WALL.x + 150},${WALL.slotY} L${WALL.x + 62},${WALL.slotY}`} stroke={BLUE} strokeWidth={4} strokeDasharray="8 8" opacity={0.6} />
          <path d={`M${WALL.x + 76},${WALL.slotY - 12} L${WALL.x + 58},${WALL.slotY} L${WALL.x + 76},${WALL.slotY + 12}`} fill="none" stroke={BLUE} strokeWidth={4} opacity={0.6} strokeLinecap="round" />
          <g transform={`translate(${WALL.x + 104},${WALL.slotY}) scale(${stamp})`}>
            <circle r={36} fill={ROSE} opacity={0.15} />
            <path d="M-20,-20 L20,20 M20,-20 L-20,20" stroke={ROSE} strokeWidth={8} strokeLinecap="round" />
          </g>
        </g>
      )}

      {/* a second card, carrying answers */}
      {note > 0.01 && noteOut < 0.999 && (
        <g opacity={note * (1 - noteOut)}>
          <g transform={`translate(${c2[0]},${c2[1]}) scale(1,${1 - 0.78 * smooth(c2Near)})`}>
            <Card x={0} y={0} w={70} h={90} color={AMBER} fill="#2a2214" glow={0.6} marks={5} />
          </g>
          <Note x={noteX} y={noteY} rot={notePass < stripAt ? 12 : 12 + fall * 160} opacity={1 - clamp((fall - 0.7) * 3.3)} />
        </g>
      )}

      {/* the top label */}
      {TOP_LABELS.map((t, i) =>
        i === 0 ? null : (
          <Label key={t} x={TOP.x} y={TOP.y} size={34} anchor="middle" opacity={clamp(1 - Math.abs(topIdx - i) * 2)}>
            {t}
          </Label>
        ),
      )}
    </g>
  );
}
export const vizScene = () => scene;
