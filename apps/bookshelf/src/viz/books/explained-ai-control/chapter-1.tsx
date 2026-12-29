// AI Control, chapter 1: a belt of tasks pours out of the untrusted model U past T and H, one task carries a
// backdoor, and the belt swings up into the plane every protocol is scored on: safety against usefulness.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  BLUE,
  CastDefs,
  DIM,
  GREEN_LIT,
  INK,
  MONO,
  ORANGE,
  Orb,
  RED,
  RED_LIT,
  Ring,
  Tag,
  Tick,
  Tile,
  Txt,
  UI,
  bump,
  clamp,
  lerp,
  smooth,
  span,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ai-control-1';

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const U = { x: 196, y: 372, r: 124 };
const T = { x: 590, y: 196, r: 60 };
const H = { x: 1080, y: 206, r: 22 };
const BELT = { x0: 310, x1: 1150, y: 372, h: 72 };
const GAP = 84; // between tiles on the belt
const TILE = 52;
const FADE_X = 1190;
// the plane the belt becomes
const PL = { x0: 330, x1: 1010, y0: 470, y1: 120 };
const px = (useful: number) => lerp(PL.x0, PL.x1, useful / 100);
const py = (safe: number) => lerp(PL.y0, PL.y1, safe / 100);
// bars under the belt (line 2): 100% = 700px
const BAR = { x: 340, w100: 700, yU: 440, yT: 488, h: 30 };
// H's share of the work: 100 cells, 2 lit
const WAF = { x: 720, y: 422, cols: 25, rows: 4, cell: 14, gap: 3 };

// ---------------------------------------------------------------------------
// The flow of tasks along the belt: tile k has left U when flow > k.
// Piecewise-steady speeds, in tiles per second.
// ---------------------------------------------------------------------------
const SPEEDS: [number, number][] = [
  [voice.on(0, 'capable'), 0.9],
  [voice.on(2, 'pour'), 2.3],
  [voice.at(3), 0.65],
  [voice.on(6, 'build'), 0.9],
  [voice.duration, 0.9],
];
function flowAt(t: number): number {
  let f = 0;
  for (let i = 0; i < SPEEDS.length - 1; i++) {
    const [a, v] = SPEEDS[i];
    const b = SPEEDS[i + 1][0];
    if (t <= a) break;
    f += (Math.min(t, b) - a) * v;
  }
  return f;
}
const tileX = (f: number, k: number) => BELT.x0 + (f - k) * GAP;
// the tile that quietly turns red in line 0, and the one U picks in line 3
const SLIP = 1;
const PICK_T = voice.on(3, 'task');
const PICK = Math.floor(flowAt(PICK_T) - (700 - BELT.x0) / GAP);
const PICK_FROM = tileX(flowAt(PICK_T), PICK);
// example attacks in line 5 (a sketch): resulting safety for each
const GHOSTS = [78, 66, 58, 44, 22];
const GHOST_AVG = GHOSTS.reduce((a, b) => a + b, 0) / GHOSTS.length;
const PROTO = { x: px(64), y: py(86) };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);

  const flow = c('flow');
  const turn = c('turn');
  const uIn = c('uIn');
  const uOut = c('uOutline');
  const uBig = c('uBig');
  const uLabel = c('uLabel');
  const uLabel2 = c('uLabel2');
  const beltIn = c('beltIn');
  const slipBad = c('slipBad');
  const quest = c('quest');
  const tIn = c('tIn');
  const tLabel = c('tLabel');
  const hIn = c('hIn');
  const hLabel = c('hLabel');
  const waf = c('waffle');
  const wafLit = c('waffleLit');
  const hAudit = c('hAudit');
  const hTag = c('hTag');
  const probs = c('probs');
  const barU = c('barU');
  const barT = c('barT');
  const bars = c('bars', 1);
  const lift = c('lift');
  const pass = c('pass');
  const flaw = c('flaw');
  const drop = c('drop');
  const loss = c('loss');
  const players = c('players', 1);
  const morph = c('morph');
  const safeAx = c('safeAx');
  const useAx = c('useAx');
  const redDot = c('redDot');
  const greenDot = c('greenDot');
  const corners = c('corners', 1);
  const arrow = c('arrow');
  const target = c('target');
  const redTeam = c('redTeam');
  const blueTeam = c('blueTeam');
  const fire = c('fire');
  const avgX = c('avgX');
  const best = c('best');
  const settle = c('settle');
  const rule = c('rule');
  const game = c('game', 1);
  const ring = c('ring');
  const goal = c('goal');
  const axisTiles = c('axisTiles', 1);
  const axesIn = c('axesIn');

  // the slow life underneath: the belt's flow and a turning dash
  const pts = SPEEDS.map(([t]) => t);
  for (let i = 0; i < pts.length - 1; i++) {
    tl.tween(flow, flowAt(pts[i + 1]), { at: pts[i], dur: pts[i + 1] - pts[i], ease: ease.linear });
  }
  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // ---- line 0: U, its belt, a task that quietly turns, the question
  tl.tween(uIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(uLabel, 1, { at: 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(beltIn, 1, { at: voice.on(0, 'capable') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(uOut, 0.9, { at: voice.on(0, 'adversarial'), dur: 0.5, ease: ease.enter });
  tl.tween(uOut, 0.2, { at: voice.after(0, 'adversarial') + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(slipBad, 1, { at: voice.on(0, 'quietly'), dur: 1.4, ease: ease.move });
  tl.tween(quest, 1, { at: voice.on(0, 'without') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(quest, 0, { at: voice.on(1, 'players'), dur: 0.6, ease: ease.move });

  // ---- line 1: three players
  tl.tween(uLabel, 0, { at: voice.on(1, 'capable') - 0.4, dur: 0.35, ease: ease.move });
  tl.tween(uLabel2, 1, { at: voice.on(1, 'capable'), dur: 0.5, ease: ease.enter });
  tl.tween(uBig, 1, { at: voice.on(1, 'capable'), dur: 1.2, ease: ease.move });
  tl.tween(uBig, 0, { at: voice.on(1, 'capable') + 1.2, dur: 1.0, ease: ease.move });
  tl.tween(tIn, 1, { at: voice.on(1, 'weaker'), dur: 0.7, ease: ease.pop });
  tl.tween(tLabel, 1, { at: voice.on(1, 'weaker') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(hIn, 1, { at: voice.on(1, 'sliver'), dur: 0.6, ease: ease.pop });
  tl.tween(hLabel, 1, { at: voice.on(1, 'human'), dur: 0.5, ease: ease.enter });
  tl.tween(waf, 1, { at: voice.on(1, 'scarce'), dur: 0.8, ease: ease.enter });
  tl.tween(wafLit, 1, { at: voice.on(1, 'two'), dur: 0.5, ease: ease.pop });
  tl.tween(hAudit, 1, { at: voice.on(1, 'two'), dur: 0.5, ease: ease.enter });
  tl.tween(hAudit, 0, { at: voice.end(1) + 0.5, dur: 0.5, ease: ease.move });

  // ---- line 2: pour work; 54% and 22%
  tl.tween(tLabel, 0, { at: voice.on(2, 'pour'), dur: 0.5, ease: ease.move });
  tl.tween(uLabel2, 0, { at: voice.on(2, 'pour'), dur: 0.5, ease: ease.move });
  tl.tween(hLabel, 0, { at: voice.on(2, 'pour'), dur: 0.5, ease: ease.move });
  tl.tween(waf, 0, { at: voice.on(2, 'pour'), dur: 0.7, ease: ease.move });
  tl.tween(hTag, 1, { at: voice.on(2, 'pour'), dur: 0.7, ease: ease.move });
  tl.tween(probs, 1, { at: voice.on(2, 'programming'), dur: 0.5, ease: ease.enter });
  tl.tween(barU, 0.54, { at: voice.on(2, 'solves'), dur: 0.9, ease: ease.move });
  tl.tween(barT, 0.22, { at: voice.on(2, 'trusted') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(probs, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(bars, 0, { at: voice.after(3, 'choosing'), dur: 0.6, ease: ease.move });
  tl.tween(hTag, 0, { at: voice.after(3, 'choosing'), dur: 0.6, ease: ease.move });

  // ---- line 3: U picks a task, it passes the tests, it carries a backdoor, it slips through
  tl.tween(uOut, 1, { at: PICK_T, dur: 0.6, ease: ease.enter });
  tl.tween(lift, 1, { at: PICK_T + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(pass, 1, { at: voice.on(3, 'passes'), dur: 0.5, ease: ease.pop });
  tl.tween(flaw, 1, { at: voice.on(3, 'subtle'), dur: 0.8, ease: ease.move });
  tl.tween(drop, 1, { at: voice.on(3, 'submission'), dur: 1.1, ease: ease.move });
  tl.tween(loss, 1, { at: voice.on(3, 'loss') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(uBig, 1, { at: voice.on(3, 'smartest'), dur: 0.9, ease: ease.move });
  tl.tween(uOut, 0.2, { at: voice.end(3), dur: 0.8, ease: ease.move });

  // ---- line 4: the belt swings into the plane
  tl.tween(loss, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(uBig, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(players, 0, { at: voice.on(4, 'axes'), dur: 1.4, ease: ease.move });
  tl.tween(morph, 1, { at: voice.on(4, 'two'), dur: 1.4, ease: ease.move });
  tl.tween(axesIn, 1, { at: voice.on(4, 'two') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(axesIn, 0, { at: voice.on(6, 'chapters'), dur: 0.7, ease: ease.move });
  tl.tween(safeAx, 1, { at: voice.on(4, 'safety') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(useAx, 1, { at: voice.on(4, 'usefulness') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(redDot, 1, { at: voice.on(4, 'refuse'), dur: 0.5, ease: ease.pop });
  tl.tween(greenDot, 1, { at: voice.on(4, 'untrusted'), dur: 1.5, ease: ease.move });
  tl.tween(target, 1, { at: voice.on(4, 'art'), dur: 0.6, ease: ease.enter });
  tl.tween(arrow, 1, { at: voice.on(4, 'buying'), dur: 1.4, ease: ease.draw });

  // ---- line 5: the game, scored against the best attack
  tl.tween(corners, 0, { at: voice.on(5, 'evaluate'), dur: 0.7, ease: ease.move });
  tl.tween(target, 0, { at: voice.on(5, 'evaluate'), dur: 0.7, ease: ease.move });
  tl.tween(axisTiles, 0, { at: voice.on(5, 'evaluate'), dur: 0.7, ease: ease.move });
  tl.tween(redTeam, 1, { at: voice.on(5, 'red'), dur: 0.6, ease: ease.pop });
  tl.tween(blueTeam, 1, { at: voice.on(5, 'blue'), dur: 0.6, ease: ease.pop });
  tl.tween(fire, 1, { at: voice.on(5, 'safety'), dur: 1.8, ease: ease.linear });
  tl.tween(rule, 1, { at: voice.on(5, 'best') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(avgX, 1, { at: voice.on(5, 'not'), dur: 0.5, ease: ease.enter });
  tl.tween(best, 1, { at: voice.on(5, 'adversarial'), dur: 0.5, ease: ease.pop });
  tl.tween(settle, 1, { at: voice.on(5, 'that'), dur: 1.0, ease: ease.move });

  // ---- line 6: back to the belt; T reads everything; H's 2%; the goal
  tl.tween(game, 0, { at: voice.on(6, 'chapters'), dur: 0.7, ease: ease.move });
  tl.tween(safeAx, 0, { at: voice.on(6, 'chapters'), dur: 0.7, ease: ease.move });
  tl.tween(useAx, 0, { at: voice.on(6, 'chapters'), dur: 0.7, ease: ease.move });
  tl.tween(morph, 0, { at: voice.on(6, 'build') - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(players, 1, { at: voice.on(6, 'build'), dur: 0.9, ease: ease.enter });
  tl.tween(axisTiles, 1, { at: voice.on(6, 'build') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(6, 'trusted#2') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(goal, 1, { at: voice.on(6, 'works'), dur: 0.7, ease: ease.enter });
  tl.tween(hTag, 1, { at: voice.on(6, 'budget'), dur: 0.6, ease: ease.pop });

  return {
    tl,
    flow, turn, uIn, uOut, uBig, uLabel, uLabel2, beltIn, slipBad, quest, tIn, tLabel, hIn, hLabel, waf, wafLit,
    hAudit, hTag, probs, barU, barT, bars, lift, pass, flaw, drop, loss, players, morph, safeAx, useAx, redDot,
    greenDot, corners, arrow, target, redTeam, blueTeam, fire, avgX, best, settle, rule, game, ring, goal, axisTiles, axesIn,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
function Belt({ f, m, grow }: { f: number; m: number; grow: number }) {
  const y = lerp(BELT.y, PL.y0, m);
  const x0 = lerp(BELT.x0, PL.x0, m);
  const x1f = lerp(BELT.x1, PL.x1, m);
  const x1 = lerp(x0, x1f, grow);
  const h = lerp(BELT.h, 4, m);
  const band = 1 - smooth(m * 1.4);
  const marks: number[] = [];
  const off = ((f * GAP) % 32 + 32) % 32;
  for (let x = x0 + off; x < x1 - 4; x += 32) marks.push(x);
  if (grow <= 0.01) return null;
  return (
    <g>
      {band > 0.01 && (
        <g opacity={band}>
          <rect x={x0} y={y - h / 2} width={x1 - x0} height={h} rx={10} fill="#141b29" />
          <rect x={x0} y={y - h / 2} width={x1 - x0} height={h * 0.45} rx={10} fill="#ffffff" opacity={0.04} />
          {marks.map((x, i) => (
            <line key={i} x1={x} x2={x} y1={y + h / 2 - 9} y2={y + h / 2 - 3} stroke="#3a4560" strokeWidth={2} />
          ))}
          <line x1={x0} x2={x1} y1={y - h / 2} y2={y - h / 2} stroke="#46546f" strokeWidth={2} />
          <line x1={x0} x2={x1} y1={y + h / 2} y2={y + h / 2} stroke="#2a3346" strokeWidth={2} />
        </g>
      )}
      {m > 0.01 && (
        <line x1={x0} x2={x1} y1={y} y2={y} stroke={ORANGE} strokeWidth={lerp(1, 4, m)} opacity={smooth(m)} strokeLinecap="round" />
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(ch: ChannelRef<T>): T => s.get(ch);
  const sc = scene;
  const f = g(sc.flow);
  const turn = g(sc.turn);
  const m = g(sc.morph);
  const players = g(sc.players);
  const uIn = g(sc.uIn) * players;
  const uBig = g(sc.uBig);
  const lift = g(sc.lift);
  const drop = g(sc.drop);
  const flaw = g(sc.flaw);
  const ring = g(sc.ring);
  const tilesOn = g(sc.axisTiles);
  const mm = smooth(m);
  const breathe = Math.sin(turn * Math.PI * 2 * 40) * 0.5 + 0.5; // a slow breath for glows

  // tiles on the belt
  const tiles: JSX.Element[] = [];
  if (tilesOn > 0.01) {
    const kMax = Math.floor(f);
    for (let k = kMax; k >= 0; k--) {
      const x = tileX(f, k);
      if (x > FADE_X + 10) break;
      if (k === PICK && lift > 0) continue;
      const u = clamp((f - k) * 2.2); // emerging from U
      const fade = 1 - span(x, FADE_X - 90, FADE_X);
      const bad = k === SLIP ? g(sc.slipBad) : 0;
      const under = ring > 0.5 && Math.abs(x - T.x) < 34 ? 1 - Math.abs(x - T.x) / 34 : 0;
      // on the plane the same tasks run along the usefulness axis: work getting done
      const xa = PL.x0 + ((x - BELT.x0) / (BELT.x1 - BELT.x0)) * (PL.x1 - PL.x0);
      const tx = lerp(x, xa, mm);
      const ty = lerp(BELT.y, PL.y0 - 18, mm);
      const ts = TILE * (0.6 + 0.4 * u) * lerp(1, 0.42, mm);
      tiles.push(
        <g key={k}>
          {under > 0 && <circle cx={x} cy={BELT.y} r={34} fill={GREEN_LIT} opacity={0.25 * under} />}
          <Tile id={ID} x={tx} y={ty} s={ts} bad={bad} notch={bad} opacity={u * fade * tilesOn * lerp(1, 0.8, mm)} lines={mm < 0.5} />
        </g>,
      );
    }
  }

  // the picked tile (line 3)
  const zoom = { x: 790, y: 190, s: 132 };
  const pickX = drop > 0 ? lerp(zoom.x, FADE_X - 20, drop) : lerp(PICK_FROM + (f - flowAt(PICK_T)) * GAP * (1 - lift), zoom.x, smooth(lift));
  const pickY = drop > 0 ? lerp(zoom.y, BELT.y, smooth(drop)) - bump(drop) * 40 : lerp(BELT.y, zoom.y, smooth(lift)) - bump(lift) * 30;
  const pickS = drop > 0 ? lerp(zoom.s, TILE, smooth(drop)) : lerp(TILE, zoom.s, smooth(lift));
  const pickO = lift > 0 ? 1 - span(drop, 0.75, 1) : 0;
  const detail = clamp(1 - drop * 3);

  const loss = g(sc.loss);
  const uOutline = g(sc.uOut);

  // plane
  const safeAx = g(sc.safeAx);
  const useAx = g(sc.useAx);
  const corners = g(sc.corners);
  const redDot = g(sc.redDot) * corners;
  const gd = g(sc.greenDot);
  const greenO = (gd > 0 ? 1 : 0) * corners;
  const gdx = lerp(px(100), px(2), smooth(gd));
  const gdy = lerp(py(0), py(100), smooth(gd)) - bump(gd) * 60;
  const arrow = g(sc.arrow) * corners;
  const target = g(sc.target);
  const game = g(sc.game);
  const redTeam = g(sc.redTeam) * game;
  const blueTeam = g(sc.blueTeam) * game;
  const fire = g(sc.fire);
  const avgX = g(sc.avgX) * game;
  const best = g(sc.best) * game;
  const settle = g(sc.settle);
  const rule = g(sc.rule) * game;
  const RT = { x: 1150, y: 270 };

  const wafO = g(sc.waf);
  const wafLit = g(sc.wafLit);
  const hTag = g(sc.hTag);
  const barsO = g(sc.bars);
  const barU = g(sc.barU);
  const barT = g(sc.barT);
  const goal = g(sc.goal);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ---------------- the belt, then the axes it becomes ---------------- */}
      <Belt f={f} m={m} grow={g(sc.beltIn)} />
      {tiles}

      {/* the bare axes, before they light up */}
      {g(sc.axesIn) > 0.01 && (
        <g opacity={g(sc.axesIn)}>
          <line x1={PL.x0} x2={PL.x0} y1={PL.y0} y2={lerp(PL.y0, PL.y1 - 10, g(sc.axesIn))} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <line x1={PL.x0} x2={lerp(PL.x0, PL.x1, g(sc.axesIn))} y1={PL.y0} y2={PL.y0} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <Txt x={(PL.x0 + PL.x1) / 2} y={(PL.y0 + PL.y1) / 2} size={34} color={INK} opacity={span(g(sc.axesIn), 0, 0.4) * (1 - safeAx)}>
            two axes at once
          </Txt>
        </g>
      )}
      {/* safety axis */}
      {safeAx > 0.01 && (
        <g>
          <line x1={PL.x0} x2={PL.x0} y1={PL.y0} y2={lerp(PL.y0, PL.y1 - 10, safeAx)} stroke={GREEN_LIT} strokeWidth={4} strokeLinecap="round" />
          <Txt x={PL.x0} y={PL.y1 - 34} size={32} color={GREEN_LIT} opacity={span(safeAx, 0.5, 1)}>
            safety ↑
          </Txt>
          <Txt x={PL.x0 + 80} y={PL.y1 - 34} size={24} color={INK} anchor="start" opacity={span(safeAx, 0.5, 1) * (1 - g(sc.redDot))}>
            defections caught or blocked
          </Txt>
        </g>
      )}
      {useAx > 0.01 && (
        <g>
          <line x1={PL.x0} x2={lerp(PL.x0, PL.x1, useAx)} y1={PL.y0} y2={PL.y0} stroke={ORANGE} strokeWidth={4} strokeLinecap="round" />
          <Txt x={PL.x1 + 18} y={PL.y0 + 10} size={32} color={ORANGE} anchor="start" opacity={span(useAx, 0.5, 1)}>
            usefulness →
          </Txt>
          <Txt x={PL.x1 + 18} y={PL.y0 - 30} size={24} color={INK} anchor="start" opacity={span(useAx, 0.5, 1) * corners}>
            work that gets done
          </Txt>
          <Txt x={px(0)} y={PL.y0 + 36} size={22} color={INK} anchor="start" opacity={span(gd, 0.85, 1) * corners}>
            0 = T alone
          </Txt>
          <Txt x={px(100)} y={PL.y0 + 36} size={22} color={INK} anchor="end" opacity={span(gd, 0.85, 1) * corners}>
            100 = U alone
          </Txt>
        </g>
      )}
      {/* the two corners */}
      {redDot > 0.01 && (
        <g opacity={redDot}>
          <circle cx={px(100)} cy={py(0)} r={16 * redDot} fill={RED} stroke={RED_LIT} strokeWidth={3} />
          <Txt x={px(100) - 8} y={py(0) - 96} size={28} color={RED_LIT} anchor="end">
            trust U blindly
          </Txt>
          <Txt x={px(100) - 8} y={py(0) - 62} size={24} color={INK} anchor="end">
            useful, unsafe
          </Txt>
        </g>
      )}
      {target > 0.01 && (
        <g opacity={target}>
          <circle
            cx={px(100)}
            cy={py(100)}
            r={30}
            fill="none"
            stroke={INK}
            strokeWidth={2.5}
            strokeDasharray="7 7"
            transform={`rotate(${turn * 2400} ${px(100)} ${py(100)})`}
          />
          <Txt x={px(100)} y={py(100) + 72} size={28} color={INK}>
            safe AND useful
          </Txt>
        </g>
      )}
      {arrow > 0.01 && (
        <path
          d={`M${px(2) + 30} ${py(100) + 6} Q ${px(50)} ${py(100) - 26} ${px(100) - 40} ${py(100) - 4}`}
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${arrow} 1`}
          opacity={0.85}
        />
      )}
      {greenO > 0.01 && (
        <g opacity={greenO}>
          <circle cx={gdx} cy={gdy} r={16} fill="#16a34a" stroke={GREEN_LIT} strokeWidth={3} />
          <g opacity={span(gd, 0.85, 1)}>
            <Txt x={px(2) + 30} y={py(100) + 58} size={28} color={GREEN_LIT} anchor="start">
              don't use U
            </Txt>
            <Txt x={px(2) + 30} y={py(100) + 92} size={24} color={INK} anchor="start">
              safety 100% · usefulness 2%
            </Txt>
          </g>
        </g>
      )}

      {/* the game (line 5) */}
      {blueTeam > 0.01 && (
        <g opacity={blueTeam}>
          {GHOSTS.map((v, i) => {
            const u = clamp(fire * (GHOSTS.length + 1) - i);
            if (u <= 0) return null;
            const y = py(v);
            const shot = clamp(u * 1.6);
            const isBest = i === GHOSTS.length - 1;
            return (
              <g key={i}>
                {shot < 1 && (
                  <line x1={RT.x - 40} y1={RT.y} x2={lerp(RT.x - 40, PROTO.x + 20, shot)} y2={lerp(RT.y, y, shot)} stroke={RED_LIT} strokeWidth={3} opacity={0.8} />
                )}
                <circle cx={PROTO.x} cy={y} r={11} fill="none" stroke={RED_LIT} strokeWidth={3} opacity={span(u, 0.5, 1) * (isBest ? 1 : 1 - 0.4 * settle)} />
              </g>
            );
          })}
          {avgX > 0.01 && (
            <g opacity={avgX * (1 - settle * 0.5)}>
              <line x1={PROTO.x - 40} x2={PROTO.x + 40} y1={py(GHOST_AVG)} y2={py(GHOST_AVG)} stroke={DIM} strokeWidth={3} strokeDasharray="6 5" />
              <path
                d={`M${PROTO.x + 56} ${py(GHOST_AVG) - 12} l24 24 M${PROTO.x + 80} ${py(GHOST_AVG) - 12} l-24 24`}
                stroke={RED_LIT}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <Txt x={PROTO.x + 92} y={py(GHOST_AVG) + 9} size={24} color={DIM} anchor="start">
                average attack
              </Txt>
            </g>
          )}
          {best > 0.01 && (
            <g opacity={best}>
              <circle cx={PROTO.x} cy={py(GHOSTS[4])} r={26 * (0.6 + 0.4 * best)} fill="none" stroke={AMBER} strokeWidth={4} />
              <Txt x={PROTO.x + 40} y={py(GHOSTS[4]) + 9} size={26} color={AMBER} anchor="start">
                strongest attack
              </Txt>
            </g>
          )}
          {/* the protocol, which ends up scored at the best attack */}
          <circle cx={PROTO.x} cy={lerp(PROTO.y, py(GHOSTS[4]), smooth(settle))} r={17} fill={BLUE} stroke="#bfdbfe" strokeWidth={3} />
          <Txt x={PROTO.x} y={PROTO.y - 66} size={28} color={BLUE}>
            blue team
          </Txt>
          <Txt x={PROTO.x} y={PROTO.y - 34} size={24} color={INK}>
            designs the protocol
          </Txt>
          <Tag x={PROTO.x - 300} y={PL.y0 - 24} opacity={span(fire, 0, 0.2)}>
            made-up attacks, a sketch
          </Tag>
        </g>
      )}
      {rule > 0.01 && (
        <g opacity={rule}>
          <Txt x={PROTO.x - 46} y={py(40)} size={30} color={INK} anchor="end">
            safety = vs the best
          </Txt>
          <Txt x={PROTO.x - 46} y={py(40) + 36} size={30} color={INK} anchor="end">
            attack found
          </Txt>
        </g>
      )}
      {redTeam > 0.01 && (
        <g opacity={redTeam}>
          <Orb id={ID} who="u" x={RT.x} y={RT.y + Math.sin(turn * 300) * 4} r={44 * redTeam} outline={0.6} />
          <Txt x={RT.x} y={RT.y + 92} size={28} color={RED_LIT}>
            red team
          </Txt>
          <Txt x={RT.x} y={RT.y + 124} size={24} color={INK}>
            attacks its hardest
          </Txt>
        </g>
      )}

      {/* ---------------- H's share of the work (line 1) ---------------- */}
      {wafO > 0.01 && (
        <g opacity={wafO}>
          {Array.from({ length: WAF.cols * WAF.rows }, (_, i) => {
            const col = i % WAF.cols;
            const row = Math.floor(i / WAF.cols);
            const lit = i < 2;
            const appear = clamp(wafO * 1.6 - col / WAF.cols * 0.6);
            return (
              <rect
                key={i}
                x={WAF.x + col * (WAF.cell + WAF.gap)}
                y={WAF.y + row * (WAF.cell + WAF.gap)}
                width={WAF.cell}
                height={WAF.cell}
                rx={3}
                fill={lit ? (wafLit > 0.5 ? AMBER : '#56688a') : '#56688a'}
                opacity={(lit ? 0.6 + 0.4 * wafLit : 0.55) * appear}
              />
            );
          })}
          <Txt x={WAF.x - 18} y={WAF.y + 52} size={60} color={AMBER} anchor="end" mono weight={700} opacity={wafLit}>
            2%
          </Txt>
          <Txt x={WAF.x + 212} y={WAF.y + 100} size={24} color={INK} opacity={wafLit}>
            2 of every 100 tasks
          </Txt>
        </g>
      )}
      {g(sc.hAudit) > 0.01 && (
        <g opacity={g(sc.hAudit) * players}>
          <line x1={H.x} x2={H.x} y1={H.y + 28} y2={BELT.y - 40} stroke={AMBER} strokeWidth={2} strokeDasharray="5 6" />
          <Ring x={H.x} y={BELT.y} r={34} color={AMBER} handle={false} />
        </g>
      )}

      {/* ---------------- the bars (line 2) ---------------- */}
      {barsO > 0.01 && barU > 0.001 && (
        <g opacity={barsO}>
          <rect x={BAR.x} y={BAR.yU - BAR.h / 2} width={BAR.w100 * barU} height={BAR.h} rx={6} fill={RED} />
          <text x={BAR.x + BAR.w100 * barU + 16} y={BAR.yU + 12} fontFamily={UI} fontSize={26} fontWeight={600} fill={INK}>
            U solves{' '}
            <tspan fontFamily={MONO} fontSize={40} fontWeight={700} fill={RED_LIT}>
              {Math.round(barU * 100)}%
            </tspan>
          </text>
          {barT > 0.001 && (
            <g>
              <rect x={BAR.x} y={BAR.yT - BAR.h / 2} width={BAR.w100 * barT} height={BAR.h} rx={6} fill="#16a34a" />
              <text x={BAR.x + BAR.w100 * barT + 16} y={BAR.yT + 12} fontFamily={UI} fontSize={26} fontWeight={600} fill={INK}>
                T solves{' '}
                <tspan fontFamily={MONO} fontSize={40} fontWeight={700} fill={GREEN_LIT}>
                  {Math.round(barT * 100)}%
                </tspan>
              </text>
            </g>
          )}
        </g>
      )}
      <Txt x={760} y={300} size={26} color={DIM} opacity={g(sc.probs)}>
        programming problems
      </Txt>

      {/* ---------------- the picked task (line 3) ---------------- */}
      {pickO > 0.01 && (
        <g>
          {lift < 1 && (
            <path
              d={`M${U.x + U.r * 0.7} ${U.y - U.r * 0.7} Q ${(U.x + pickX) / 2} ${pickY - 160} ${pickX - pickS * 0.5} ${pickY}`}
              fill="none"
              stroke={RED_LIT}
              strokeWidth={3}
              strokeDasharray="6 8"
              opacity={bump(lift)}
            />
          )}
          <Tile id={ID} x={pickX} y={pickY} s={pickS} bad={flaw} notch={flaw} opacity={pickO} />
          {flaw > 0.01 && detail > 0.01 && (
            <g opacity={detail}>
              <circle cx={pickX + pickS * 0.42} cy={pickY - pickS * 0.42} r={22 + 6 * flaw} fill="none" stroke={RED_LIT} strokeWidth={3} opacity={flaw} />
            </g>
          )}
          <Tick x={pickX + 106} y={pickY - 30} s={1.3} opacity={g(sc.pass) * detail} />
          <Txt x={pickX + 138} y={pickY - 20} size={30} color={GREEN_LIT} anchor="start" opacity={g(sc.pass) * detail}>
            tests pass
          </Txt>
          <Txt x={pickX + 92} y={pickY + 34} size={30} color={RED_LIT} anchor="start" opacity={flaw * detail}>
            hidden flaw
          </Txt>
          <Txt x={pickX + 92} y={pickY + 66} size={24} color={INK} anchor="start" opacity={flaw * detail}>
            a backdoor
          </Txt>
        </g>
      )}
      {loss > 0.01 && (
        <g opacity={loss}>
          <circle cx={FADE_X - 20} cy={BELT.y} r={40 + 30 * loss} fill={RED} opacity={0.18} />
          <circle cx={FADE_X - 20} cy={BELT.y} r={36} fill="none" stroke={RED_LIT} strokeWidth={4} />
          <Txt x={FADE_X - 20} y={BELT.y + 92} size={30} color={RED_LIT} anchor="end">
            one slips through = loss
          </Txt>
        </g>
      )}

      {/* ---------------- the players ---------------- */}
      <Orb id={ID} who="u" x={U.x} y={U.y} r={U.r * (0.4 + 0.6 * uIn) * (1 + 0.08 * uBig)} opacity={uIn} outline={uOutline} glow={0.8 + 0.4 * uBig + 0.15 * breathe} />
      <Txt x={70} y={190} size={28} color={INK} anchor="start" opacity={g(sc.uLabel) * players}>
        a model that might be scheming
      </Txt>
      <g opacity={g(sc.uLabel2) * players}>
        <Txt x={70} y={170} size={30} color={RED_LIT} anchor="start">
          U: capable, untrusted
        </Txt>
        <Txt x={70} y={206} size={24} color={INK} anchor="start">
          does most of the work
        </Txt>
      </g>

      <Orb id={ID} who="t" x={T.x} y={T.y} r={T.r * (0.3 + 0.7 * g(sc.tIn))} opacity={g(sc.tIn) * players} />
      <g opacity={g(sc.tLabel) * players}>
        <Txt x={T.x + 80} y={T.y - 4} size={30} color={GREEN_LIT} anchor="start">
          T: weaker, trusted
        </Txt>
        <Txt x={T.x + 80} y={T.y + 30} size={24} color={INK} anchor="start">
          safe, cheap, weaker
        </Txt>
      </g>
      {ring > 0.01 && (
        <g opacity={ring * players}>
          <line x1={T.x} x2={T.x} y1={T.y + T.r} y2={lerp(T.y + T.r, BELT.y - 44, ring)} stroke={GREEN_LIT} strokeWidth={2} strokeDasharray="5 6" />
          <Ring x={T.x} y={lerp(T.y, BELT.y, ring)} r={40} />
          <Txt x={T.x} y={BELT.y + 100} size={30} color={GREEN_LIT} opacity={span(ring, 0.6, 1)}>
            next: trusted monitoring
          </Txt>
        </g>
      )}

      <Orb id={ID} who="h" x={H.x} y={H.y} r={H.r * (0.3 + 0.7 * g(sc.hIn))} opacity={g(sc.hIn) * players} />
      <Txt x={H.x} y={H.y - 40} size={28} color={AMBER} opacity={g(sc.hLabel) * players}>
        H: a human
      </Txt>
      {hTag > 0.01 && (
        <g opacity={hTag * (m > 0.5 ? 0 : 1)}>
          <Txt x={H.x + 34} y={H.y + 12} size={34} color={AMBER} anchor="start" mono weight={700}>
            2%
          </Txt>
        </g>
      )}

      {/* ---------------- the question, and the goal ---------------- */}
      {g(sc.quest) > 0.01 && (
        <g opacity={clamp(g(sc.quest))}>
          <Txt x={910} y={210} size={150} color={INK} weight={800} opacity={1}>
            ?
          </Txt>
          <Txt x={910} y={270} size={30} color={INK}>
            useful work, never trusted?
          </Txt>
        </g>
      )}
      {goal > 0.01 && (
        <text x={880} y={95} fontFamily={UI} fontSize={46} fontWeight={800} textAnchor="middle" opacity={goal}>
          <tspan fill={ORANGE}>useful</tspan>
          <tspan fill={INK}> AND </tspan>
          <tspan fill={GREEN_LIT}>safe</tspan>
        </text>
      )}
    </g>
  );
}

export const vizScene = () => scene;
