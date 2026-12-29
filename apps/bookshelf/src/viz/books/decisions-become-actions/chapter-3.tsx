// Decisions Become Actions, chapter 3: the chosen To field, enlarged. A text helper writes "London", the page is
// checked against the page that was decided on, a click aims at a box read just now, London is typed, and the loop
// closes into a four-step ring holding the measured times.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Backlight,
  C,
  Check,
  Cross,
  FlightPage,
  MONO,
  MenuRow,
  Pill,
  T,
  UI,
  clamp01,
  ctlBox,
  lerp,
  pillW,
  popS,
  seg,
  smooth,
  stag,
  tw,
} from './cast';
import type { Ctl } from './cast';

const voice = voiceTrack(recording);
const ID = 'decisions-become-actions-3';

type Cam = { x: number; y: number; k: number };
// the page's place and size: zoomed on To, settled, whole, on Search, on To again, into the ring
const P0: Cam = { x: 100, y: -232, k: 2 };
const P1: Cam = { x: 208, y: -196.4, k: 1.6 };
const P3: Cam = { x: 150, y: 96, k: 0.92 };
const P5: Cam = { x: 705, y: -315, k: 1.5 };
const P6: Cam = { x: 208, y: -295.6, k: 1.6 };
const P7: Cam = { x: 559, y: 224, k: 0.3 };

// lines 0–2
const TILE_X = 60;
const TILE_Y = [300, 384, 462];
const TILES = ['TYPE_TEXT', 'CLICK', 'SELECT'];
const HELP = { x: 290, y: 255, w: 280, h: 90 };
const CARD = { x: 620, y: 300, w: 270, h: 52 };
const GATE_X = 925;
const INPUTS = ['goal', 'field: To', 'page text', 'recent actions (last 6)'];

// line 3–4: the comparison cells
const CELL_X = 800;
const CELL_Y = [236, 292, 348];
const CELLS = ['document', 'form values', 'target'];
const WAIT = { x: 860, y: 66, w: 300, h: 50 };

// line 7–8: the ring
const RC = { x: 640, y: 300 };
const RR = 210;
const STEPS = [
  { name: 'observe', color: C.page },
  { name: 'choose', color: C.req },
  { name: 'validate', color: C.menu },
  { name: 'act', color: C.handle },
];
const BAR = { x: 482, w: 300 };
const BEFORE = 9.45;
const AFTER = 7.092;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<Cam>('cam', P0);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const fieldIn = ch('fieldIn');
  tl.tween(fieldIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const ask = ch('ask');
  tl.tween(ask, 1, { at: voice.on(0, 'what should'), dur: 0.5, ease: ease.linear });
  const tiles = ch('tiles');
  tl.tween(tiles, 1, { at: voice.on(0, 'Only'), dur: 0.9, ease: ease.linear });
  const help = ch('help');
  tl.tween(help, 1, { at: voice.on(0, 'separate'), dur: 0.5, ease: ease.enter });
  const call = ch('call');
  tl.tween(call, 1, { at: voice.on(0, 'calls'), dur: 0.8, ease: ease.draw });
  const bypass = ch('bypass');
  tl.tween(bypass, 1, { at: voice.on(0, 'separate') + 0.3, dur: 0.9, ease: ease.draw });
  tl.tween(bypass, 0, { at: voice.at(1) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(ask, 2, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.move });

  // line 1 — the helper's inputs and its one-key answer
  tl.tween(cam, P1, { at: voice.at(1), dur: 1.0, ease: ease.move });
  const grow = ch('grow');
  tl.tween(grow, 1, { at: voice.on(1, 'receives'), dur: 0.6, ease: ease.move });
  const inputs = ch('inputs');
  [voice.on(1, 'goal'), voice.on(1, 'selected field'), voice.on(1, 'page context'), voice.on(1, 'recent actions')].forEach((at, i) =>
    tl.tween(inputs, i + 1, { at, dur: 0.6, ease: ease.linear }),
  );
  const card = ch('card');
  tl.tween(card, 1, { at: voice.on(1, 'returns'), dur: 0.9, ease: ease.move });
  const london = ch('london');
  tl.tween(london, 1, { at: voice.on(1, 'London'), dur: 0.4, ease: ease.linear });

  // line 2 — the shape check, and no helper for click or select
  const a2 = voice.at(2);
  tl.tween(grow, 0, { at: a2, dur: 0.6, ease: ease.move });
  const gate = ch('gate');
  tl.tween(gate, 1, { at: a2, dur: 0.5, ease: ease.enter });
  const ticks = ch('ticks');
  [voice.on(2, 'parse'), voice.on(2, 'contain'), voice.on(2, 'nonempty'), voice.on(2, 'bounded')].forEach((at, i) =>
    tl.tween(ticks, i + 1, { at, dur: 0.4, ease: ease.linear }),
  );
  const pass = ch('pass');
  tl.tween(pass, 1, { at: voice.on(2, 'string'), dur: 0.9, ease: ease.move });
  const nul = ch('nul');
  tl.tween(nul, 1, { at: voice.on(2, 'string') + 0.6, dur: 0.8, ease: ease.move });
  const nulStop = ch('nulStop');
  tl.tween(nulStop, 1, { at: voice.on(2, 'Clicking') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(bypass, 1, { at: voice.on(2, 'Clicking'), dur: 0.9, ease: ease.draw });
  const skip = ch('skip');
  tl.tween(skip, 1, { at: voice.on(2, 'skip'), dur: 0.5, ease: ease.enter });
  const off2 = voice.end(2) + 0.2;
  const clear2 = ch('clear2');
  tl.tween(clear2, 1, { at: off2, dur: 0.6, ease: ease.move });

  // line 3 — then against now
  const a3 = voice.at(3);
  tl.tween(cam, P3, { at: a3 - 0.2, dur: 1.4, ease: ease.move });
  const whole = ch('whole');
  tl.tween(whole, 1, { at: a3, dur: 1.0, ease: ease.move });
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(3, 'checks'), dur: 1.0, ease: ease.move });
  const cells = ch('cells');
  tl.tween(cells, 1, { at: voice.on(3, 'decision'), dur: 0.6, ease: ease.enter });
  const ban = ch('ban');
  tl.tween(ban, 1, { at: voice.on(3, 'changed'), dur: 0.8, ease: ease.move });
  const docRed = ch('docRed');
  tl.tween(docRed, 1, { at: voice.on(3, 'document'), dur: 0.4, ease: ease.move });
  const stale = ch('stale');
  tl.tween(stale, 1, { at: voice.on(3, 'invalidate'), dur: 0.45, ease: ease.linear });

  // line 4 — look again, choose again; reuse only if the input is the same
  const sweep = ch('sweep', -1);
  const sweepO = ch('sweepO');
  const obs = voice.on(4, 'observes');
  tl.set(sweep, 0, obs);
  tl.tween(sweepO, 1, { at: obs, dur: 0.2, ease: ease.enter });
  tl.tween(sweep, 1, { at: obs, dur: 1.3, ease: ease.linear });
  tl.tween(sweepO, 0, { at: obs + 1.3, dur: 0.3, ease: ease.move });
  const loopBack = ch('loopBack');
  tl.tween(loopBack, 1, { at: voice.on(4, 'stale'), dur: 1.0, ease: ease.move });
  tl.tween(ghost, 2, { at: obs, dur: 0.6, ease: ease.move });
  tl.tween(cells, 2, { at: obs + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(stale, 2, { at: obs + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(loopBack, 2, { at: obs + 0.6, dur: 0.5, ease: ease.move });
  const chosen = ch('chosen');
  tl.tween(chosen, 1, { at: voice.on(4, 'chooses again'), dur: 0.5, ease: ease.enter });
  const reuse = ch('reuse');
  tl.tween(reuse, 1, { at: voice.on(4, 'reuses'), dur: 0.5, ease: ease.linear });
  const discard = ch('discard');
  tl.tween(discard, 1, { at: voice.on(4, 'complete'), dur: 0.5, ease: ease.linear });
  const off4 = voice.end(4) + 0.3;
  tl.tween(reuse, 2, { at: off4, dur: 0.5, ease: ease.move });
  tl.tween(discard, 2, { at: off4, dur: 0.5, ease: ease.move });
  tl.tween(chosen, 0, { at: off4, dur: 0.5, ease: ease.move });
  const away = ch('away');
  tl.tween(away, 1, { at: off4, dur: 0.5, ease: ease.move });

  // line 5 — a click: the box read now, its centre, nothing on top
  const a5 = voice.at(5);
  tl.tween(cam, P5, { at: voice.on(5, 'click') - 0.1, dur: 1.4, ease: ease.move });
  const pin = ch('pin');
  tl.tween(pin, 1, { at: voice.on(5, 'executor'), dur: 0.8, ease: ease.draw });
  const fresh = ch('fresh');
  tl.tween(fresh, 1, { at: voice.on(5, 'current geometry'), dur: 0.9, ease: ease.draw });
  const centre = ch('centre');
  tl.tween(centre, 1, { at: voice.on(5, 'geometry') + 0.3, dur: 0.45, ease: ease.linear });
  const dot = ch('dot');
  tl.tween(dot, 1, { at: voice.on(5, 'checks'), dur: 0.4, ease: ease.linear });
  const popup = ch('popup');
  tl.tween(popup, 1, { at: voice.on(5, 'another element'), dur: 0.6, ease: ease.move });
  const covered = ch('covered');
  tl.tween(covered, 1, { at: voice.on(5, 'cover'), dur: 0.4, ease: ease.linear });
  const old = ch('old');
  tl.tween(old, 1, { at: voice.on(5, 'Old screen'), dur: 0.5, ease: ease.linear });
  const off5 = voice.end(5) + 0.3;
  const clear5 = ch('clear5');
  tl.tween(clear5, 1, { at: off5, dur: 0.5, ease: ease.move });

  // line 6 — London typed, logged, a short wait, the suggestion, a new row
  const a6 = voice.at(6);
  tl.tween(cam, P6, { at: a6 - 0.6, dur: 1.2, ease: ease.move });
  const focusTo = ch('focusTo');
  tl.tween(focusTo, 1, { at: a6 - 0.6, dur: 0.8, ease: ease.move });
  const typed = ch('typed');
  tl.tween(typed, 6, { at: voice.on(6, 'typing London'), dur: 0.9, ease: ease.linear });
  const cardIn = ch('cardIn');
  tl.tween(cardIn, 1, { at: voice.on(6, 'typing London') - 0.5, dur: 0.6, ease: ease.move });
  const log = ch('log');
  tl.tween(log, 1, { at: voice.on(6, 'records'), dur: 0.5, ease: ease.enter });
  // the wait is shown at its real length: 184 ms of a 200 ms cap, ending as the suggestion appears
  const waitIn = ch('waitIn');
  tl.tween(waitIn, 1, { at: voice.on(6, 'briefly waits'), dur: 0.4, ease: ease.enter });
  const wait = ch('wait');
  tl.tween(wait, 1, { at: voice.on(6, 'useful suggestions') - 0.184, dur: 0.184, ease: ease.linear });
  const sug = ch('sug');
  tl.tween(sug, 1, { at: voice.on(6, 'useful suggestions'), dur: 0.6, ease: ease.move });
  const sweep2 = ch('sweep2', -1);
  const sweep2O = ch('sweep2O');
  const oa = voice.on(6, 'observing again');
  tl.set(sweep2, 0, oa);
  tl.tween(sweep2O, 1, { at: oa, dur: 0.2, ease: ease.enter });
  tl.tween(sweep2, 1, { at: oa, dur: 1.1, ease: ease.linear });
  tl.tween(sweep2O, 0, { at: oa + 1.1, dur: 0.3, ease: ease.move });
  const row = ch('row');
  tl.tween(row, 1, { at: voice.on(6, 'enter'), dur: 1.0, ease: ease.move });

  // line 7 — the loop, DONE, and a check from outside
  const a7 = voice.at(7);
  tl.tween(cam, P7, { at: a7 - 0.4, dur: 1.2, ease: ease.move });
  const ring = ch('ring');
  tl.tween(ring, 1, { at: a7 - 0.2, dur: 1.3, ease: ease.draw });
  const orbit = ch('orbit');
  tl.tween(orbit, 1, { at: voice.on(7, 'choose'), dur: 0.8, ease: ease.move });
  tl.tween(orbit, 2, { at: voice.on(7, 'suggestion') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(orbit, 3, { at: voice.on(7, 'continue'), dur: 0.8, ease: ease.move });
  tl.tween(orbit, 4, { at: voice.on(7, 'goal') + 0.1, dur: 0.8, ease: ease.move });
  const steps = ch('steps');
  [voice.on(7, 'choose'), voice.on(7, 'suggestion') + 0.2, voice.on(7, 'continue'), voice.on(7, 'done')].forEach((at, i) =>
    tl.tween(steps, i + 1, { at, dur: 0.5, ease: ease.linear }),
  );
  const halt = ch('halt');
  tl.tween(halt, 1, { at: voice.on(7, 'stops'), dur: 0.5, ease: ease.enter });
  const outcome = ch('outcome');
  tl.tween(outcome, 1, { at: voice.on(7, 'separate'), dur: 0.5, ease: ease.enter });
  const tick = ch('tick');
  tl.tween(tick, 1, { at: voice.on(7, 'establish'), dur: 0.9, ease: ease.move });
  const clear6 = ch('clear6');
  tl.tween(clear6, 1, { at: a7 - 0.45, dur: 0.5, ease: ease.move });
  const off7 = voice.end(7) + 0.4;
  const clear7 = ch('clear7');
  tl.tween(clear7, 1, { at: off7, dur: 0.6, ease: ease.move });

  // line 8 — the measured runs
  const runs = ch('runs');
  tl.tween(runs, 1, { at: voice.on(8, 'three paired runs'), dur: 0.5, ease: ease.enter });
  const bB = ch('bB');
  tl.tween(bB, 1, { at: voice.on(8, '9.45'), dur: 0.9, ease: ease.move });
  const bA = ch('bA');
  tl.tween(bA, 1, { at: voice.on(8, '7.09'), dur: 0.9, ease: ease.move });
  const calls = ch('calls');
  tl.tween(calls, 1, { at: voice.on(8, 'fewer browser calls'), dur: 0.5, ease: ease.enter });
  const reqs = ch('reqs');
  tl.tween(reqs, 1, { at: voice.on(8, 'fewer model requests'), dur: 0.5, ease: ease.enter });
  const pval = ch('pval');
  tl.tween(pval, 1, { at: voice.on(8, 'Three pairs'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    cam,
    c: {
      life, fieldIn, ask, tiles, help, call, bypass, grow, inputs, card, london, gate, ticks, pass, nul, nulStop, skip,
      clear2, whole, ghost, cells, ban, docRed, stale, sweep, sweepO, loopBack, chosen, reuse, discard, away, pin, fresh,
      centre, dot, popup, covered, old, clear5, focusTo, typed, cardIn, log, waitIn, wait, sug, sweep2, sweep2O, row, ring, orbit,
      steps, halt, outcome, tick, clear6, clear7, runs, bB, bA, calls, reqs, pval,
    },
  };
}
const scene = buildScene();

type Ch = typeof scene.c;
type Vals = { [K in keyof Ch]: number };
function sample(s: SceneState): Vals {
  const out = {} as Vals;
  (Object.keys(scene.c) as (keyof Ch)[]).forEach((k) => {
    out[k] = s.get(scene.c[k]) as number;
  });
  return out;
}

/** fade in over 0..1, out over 1..2 */
const io = (u: number): number => clamp01(u) * (1 - clamp01(u - 1));

function JsonCard({ x, y, w, h, value, o = 1, color = C.req, bad = false }: { x: number; y: number; w: number; h: number; value: string; o?: number; color?: string; bad?: boolean }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x - 5} y={y - h / 2 - 5} width={w + 10} height={h + 10} rx={14} fill={color} opacity={0.1} />
      <rect x={x} y={y - h / 2} width={w} height={h} rx={11} fill={bad ? '#2a1418' : '#2a1f0a'} stroke={color} strokeWidth={2} />
      <text x={x + w / 2} y={y + 9} textAnchor="middle" fontFamily={MONO} fontSize={25} fontWeight={700}>
        <tspan fill={C.muted}>{'{ "text": '}</tspan>
        <tspan fill={color}>{value}</tspan>
        <tspan fill={C.muted}>{' }'}</tspan>
      </text>
    </g>
  );
}

const arcPath = (a0: number, a1: number, r: number): string => {
  const p = (a: number) => [RC.x + r * Math.cos(a), RC.y + r * Math.sin(a)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
};

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const P = s.get(scene.cam);
  const life = v.life;
  const flow = life * 0.35;

  const ban = v.ban;
  const sugV = v.sug;
  const others = Math.max(v.whole * (1 - v.focusTo), 0) * (1 - seg(v.ring, 0, 0.3));
  const toBox = ctlBox('to', P.x, P.y, P.k, sugV, ban);
  const pageO = v.fieldIn * (1 - seg(v.ring, 0.1, 0.6));
  const show: Partial<Record<Ctl, number>> = { from: others, ticket: others, search: others, sug: 1 };
  const caret = v.typed < 0.01 && v.ring < 0.01 ? (Math.sin(life * Math.PI * 2 * 0.9) > -0.2 ? 1 : 0) : v.typed > 0 && v.typed < 6.4 ? 1 : 0;
  const toText = 'London'.slice(0, Math.round(v.typed));

  const clear2 = 1 - v.clear2;
  const tilesO = clear2;
  const tileU = (i: number) => stag(v.tiles, i, 3, 1.2);
  const growU = smooth(clamp01(v.grow));
  const helpH = lerp(HELP.h, 220, growU);
  const passU = smooth(v.pass);
  const cardU = smooth(v.card);
  const cardX = lerp(lerp(HELP.x + HELP.w - CARD.w, CARD.x, cardU), GATE_X + 40, passU);

  // line 3: the field's place now and in the decided page
  const ghostIn = smooth(clamp01(v.ghost));
  const ghostO = io(v.ghost);
  const searchBox = ctlBox('search', P.x, P.y, P.k, sugV, ban);
  const oldSearch = ctlBox('search', P.x, P.y, P.k, sugV, 0);
  const sc = [searchBox.x + searchBox.w / 2, searchBox.y + searchBox.h / 2];
  const oc = [oldSearch.x + oldSearch.w / 2, oldSearch.y + oldSearch.h / 2];
  const clear5 = 1 - v.clear5;
  const clear7 = 1 - v.clear7;
  const clear6 = 1 - v.clear6;

  // the "London" card waits at the side through lines 3–5
  const waitO = cardU;
  const waitU = smooth(v.clear2);
  const cardInU = smooth(v.cardIn);
  const typing = v.cardIn > 0.001;
  const jx = typing ? lerp(1250, toBox.x + toBox.w * 0.3, cardInU) : lerp(cardX, WAIT.x, waitU);
  const jy = typing ? lerp(toBox.y + toBox.h / 2 + 60, toBox.y + toBox.h / 2, cardInU) : lerp(CARD.y, WAIT.y + WAIT.h / 2, waitU);
  const jo = typing ? clamp01(v.cardIn * 4) * (1 - seg(cardInU, 0.6, 1)) : waitO * (1 - v.away);

  return (
    <g>
      <Backlight id={`${ID}-a`} x={640 + 40 * Math.sin(life * 0.2)} y={300} r={560} />
      <T x={44} y={50} size={20} color={C.muted} o={v.fieldIn * (1 - v.clear7)}>
        an example
      </T>

      {/* the page — at first only its To field, enlarged */}
      <FlightPage
        id={`${ID}-page`}
        x={P.x}
        y={P.y}
        k={P.k}
        o={pageO}
        to={toText}
        caret={caret}
        sug={sugV}
        ban={ban}
        show={show}
        chrome={others}
        toGlow={Math.max(1 - v.whole, v.chosen, v.focusTo * (1 - seg(v.ring, 0, 0.3)))}
        sweep={v.sweep2 >= 0 ? v.sweep2 : v.sweep}
        sweepO={v.sweep2 >= 0 ? v.sweep2O : v.sweepO}
        lit={{ search: v.fresh * clear5 }}
        life={life}
      />
      {/* the question */}
      {v.ask > 0.01 && (
        <g opacity={io(v.ask) * (1 - seg(v.typed, 0, 0.5))}>
          <T x={toBox.x + 150 * P.k + 10} y={toBox.y + toBox.h / 2 + 30 * (P.k / 2)} size={Math.round(84 * (P.k / 2))} weight={800} color={C.gold} anchor="middle">
            ?
          </T>
          <T x={toBox.x + 150 * P.k + 60 * (P.k / 2)} y={toBox.y + toBox.h / 2 + 12 * (P.k / 2)} size={Math.round(34 * (P.k / 2))} weight={600} color={C.text}>
            what should we type?
          </T>
        </g>
      )}

      {/* lines 0–2: tiles, the helper, the card, the gate */}
      {TILES.map((t, i) => {
        const u = tileU(i);
        if (u <= 0.01 || tilesO <= 0.01) return null;
        return <Pill key={t} x={TILE_X} y={TILE_Y[i] - (1 - u) * 20} text={t} size={24} color={i === 0 ? C.req : C.text} stroke={i === 0 ? C.req : '#94a3b8'} o={u * tilesO} />;
      })}
      {v.call > 0.01 && tilesO > 0.01 && (
        <path d={`M${TILE_X + pillW('TYPE_TEXT', 24) + 4} ${TILE_Y[0]}H${HELP.x - 4}`} stroke={C.req} strokeWidth={3} pathLength={1} strokeDasharray={`${v.call} 2`} opacity={tilesO} />
      )}
      {v.bypass > 0.01 && tilesO > 0.01 && (
        <g opacity={tilesO}>
          {[1, 2].map((i) => (
            <path key={i} d={`M${TILE_X + pillW(TILES[i], 24) + 4} ${TILE_Y[i]}H1040`} stroke="#94a3b8" strokeWidth={2.4} pathLength={1} strokeDasharray={`${clamp01(v.bypass)} 2`} />
          ))}
          {[1, 2].map((i) => (
            <path key={`a${i}`} d={`M1028 ${TILE_Y[i] - 9}L1042 ${TILE_Y[i]}L1028 ${TILE_Y[i] + 9}`} fill="none" stroke="#94a3b8" strokeWidth={2.4} opacity={seg(v.bypass, 0.9, 1)} />
          ))}
          <T x={1060} y={(TILE_Y[1] + TILE_Y[2]) / 2 + 9} size={26} weight={650} color="#cbd5e1" o={seg(v.bypass, 0.6, 1) * (1 - v.skip)}>
            no helper
          </T>
        </g>
      )}
      {v.help > 0.01 && tilesO > 0.01 && (
        <g opacity={v.help * tilesO}>
          <rect x={HELP.x - 6} y={HELP.y - 6} width={HELP.w + 12} height={helpH + 12} rx={20} fill={C.req} opacity={0.06} />
          <rect x={HELP.x} y={HELP.y} width={HELP.w} height={helpH} rx={16} fill="#1c1a14" stroke={C.req} strokeOpacity={0.8} strokeWidth={2} />
          <T x={HELP.x + HELP.w / 2} y={HELP.y + 38} size={30} weight={750} anchor="middle" color={C.text}>
            text helper
          </T>
          <T x={HELP.x + HELP.w / 2} y={HELP.y + 68} size={20} anchor="middle" color={C.muted} o={1 - growU}>
            a model that writes the text
          </T>
          {INPUTS.map((t, i) => {
            const u = clamp01(v.inputs - i);
            if (u <= 0.01) return null;
            const su = smooth(u);
            const x = lerp(1240, HELP.x + 24, su);
            const y = lerp(HELP.y + 84 + i * 36 - 30, HELP.y + 84 + i * 36, su);
            return (
              <g key={t} opacity={clamp01(u * 3) * growU}>
                <circle cx={x + 6} cy={y - 7} r={4} fill={C.req} />
                <T x={x + 20} y={y} size={22} weight={600} color={C.text}>
                  {t}
                </T>
              </g>
            );
          })}
        </g>
      )}
      {v.gate > 0.01 && clear2 > 0.01 && (
        <g opacity={v.gate * clear2}>
          <rect x={GATE_X - 9} y={CARD.y - 60} width={18} height={120} rx={7} fill="#334155" stroke={v.nulStop > 0.05 ? C.stop : v.ticks >= 4 ? C.menu : '#64748b'} strokeWidth={1.6} />
          {[0, 1].map((r) => {
            const u = [clamp01(v.ticks), clamp01(v.ticks - 2)];
            const u2 = [clamp01(v.ticks - 1), clamp01(v.ticks - 3)];
            const y = 198 + r * 40;
            const words = r === 0 ? ['JSON parses', 'only key: text'] : ['not empty', '≤ 2000 characters'];
            const x0 = CARD.x;
            const w0 = tw(words[0], 24) + 24;
            return (
              <g key={r}>
                <Check x={x0 + 12} y={y - 8} s={popS(u[r])} o={clamp01(u[r] * 2)} />
                <T x={x0 + 34} y={y} size={24} weight={650} o={clamp01(u[r] * 2)}>
                  {words[0]}
                </T>
                <Check x={x0 + 34 + w0 + 14} y={y - 8} s={popS(u2[r])} o={clamp01(u2[r] * 2)} />
                <T x={x0 + 34 + w0 + 36} y={y} size={24} weight={650} o={clamp01(u2[r] * 2)}>
                  {words[1]}
                </T>
              </g>
            );
          })}
        </g>
      )}
      {/* the null answer stopped at the gate */}
      {v.nul > 0.01 && clear2 > 0.01 && (
        <g opacity={clear2}>
          <JsonCard x={lerp(HELP.x + 40, CARD.x, smooth(v.nul))} y={CARD.y} w={CARD.w} h={CARD.h} value="null" o={clamp01(v.nul * 2)} color={C.stop} bad />
          {v.nulStop > 0.01 && (
            <g opacity={v.nulStop}>
              <rect x={GATE_X - 13} y={CARD.y - 64} width={26} height={128} rx={9} fill={C.stop} opacity={0.35} />
              <T x={CARD.x + CARD.w / 2} y={CARD.y + 58} size={26} weight={750} anchor="middle" color={C.stop}>
                nothing typed
              </T>
            </g>
          )}
        </g>
      )}
      {/* "click · select: no helper step" */}
      <T x={(TILE_X + 1040) / 2} y={(TILE_Y[1] + TILE_Y[2]) / 2 + 9} size={24} weight={650} anchor="middle" color="#cbd5e1" o={v.skip * clear2}>
        click · select: no helper step
      </T>

      {/* the London card: made, checked, waiting, typed */}
      {jo > 0.01 && (
        <JsonCard x={jx} y={jy} w={CARD.w} h={CARD.h} value={v.london > 0.01 ? `"${'London'.slice(0, Math.round(6 * v.london))}"` : '""'} o={jo * clamp01(v.card * 2)} />
      )}

      {/* line 3: the decided page over the page now */}
      {ghostO > 0.01 && (
        <g opacity={ghostO}>
          <FlightPage id={`${ID}-ghost`} x={P3.x + (1 - ghostIn) * 260} y={P3.y} k={P3.k} ghost life={life} show={{ sug: 0 }} />
          <T x={P3.x + PWk(P3.k) - 8} y={P3.y - 14} size={22} weight={700} anchor="end" color={C.pageHi}>
            then
          </T>
          <T x={P3.x + 8} y={P3.y - 14} size={22} weight={700} color={C.text}>
            now
          </T>
        </g>
      )}
      {ban > 0.01 && v.cells > 0.01 && io(v.cells) > 0.01 && (
        <T x={P3.x + PWk(P3.k) / 2} y={P3.y + 70 * P3.k + 6} size={21} weight={700} anchor="middle" color={C.req} o={ban * io(v.cells)}>
          an example change
        </T>
      )}
      {v.cells > 0.01 && (
        <g opacity={io(v.cells)}>
          <T x={CELL_X} y={CELL_Y[0] - 58} size={30} weight={750} color={C.text}>
            then ≟ now
          </T>
          {CELLS.map((c, i) => {
            const red = i === 0 ? v.docRed : 0;
            const col = red > 0.5 ? C.stop : C.menu;
            return (
              <g key={c}>
                <rect x={CELL_X} y={CELL_Y[i] - 25} width={340} height={50} rx={12} fill={red > 0.5 ? '#2a1418' : '#0f2c25'} stroke={col} strokeWidth={1.8} />
                <text x={CELL_X + 20} y={CELL_Y[i] + 9} fontSize={26} fontFamily={UI} fontWeight={650}>
                  <tspan fill={C.text}>{c}</tspan>
                  <tspan x={CELL_X + 316} y={CELL_Y[i] + 11} textAnchor="end" fontFamily={MONO} fontSize={32} fontWeight={800} fill={col}>
                    {red > 0.5 ? '≠' : '='}
                  </tspan>
                </text>
              </g>
            );
          })}
        </g>
      )}
      {v.stale > 0.01 && (
        <g opacity={io(v.stale)} transform={`translate(${CELL_X + 170} 440) scale(${popS(clamp01(v.stale))})`}>
          <T x={0} y={0} size={64} weight={850} anchor="middle" color={C.stop}>
            stale
          </T>
        </g>
      )}
      {v.loopBack > 0.01 && (
        <g opacity={io(v.loopBack)}>
          <path d={`M${CELL_X + 300} 436 A 30 30 0 1 0 ${CELL_X + 330} 406`} fill="none" stroke={C.stop} strokeWidth={4} pathLength={1} strokeDasharray={`${clamp01(v.loopBack)} 2`} strokeLinecap="round" />
          <T x={CELL_X + 170} y={492} size={24} weight={650} anchor="middle" color={C.text}>
            look again, choose again
          </T>
        </g>
      )}
      {/* line 4: reuse rule beside the waiting card */}
      {(v.reuse > 0.01 || v.discard > 0.01) && (
        <g>
          <g opacity={io(v.reuse)}>
            <Check x={WAIT.x + 14} y={WAIT.y + 88} s={popS(clamp01(v.reuse))} />
            <T x={WAIT.x + 38} y={WAIT.y + 97} size={24} weight={650}>
              same helper input → reuse
            </T>
          </g>
          <g opacity={io(v.discard)}>
            <Cross x={WAIT.x + 14} y={WAIT.y + 130} s={popS(clamp01(v.discard))} color="#94a3b8" />
            <T x={WAIT.x + 38} y={WAIT.y + 139} size={24} weight={650} color="#cbd5e1">
              any change → discard
            </T>
          </g>
        </g>
      )}

      {/* line 5: the click */}
      {v.pin > 0.01 && clear5 > 0.01 && (
        <g opacity={clear5}>
          <path d={`M${searchBox.x + searchBox.w} ${sc[1]}C${searchBox.x + searchBox.w + 120} ${sc[1]} 1100 ${sc[1] - 120} 1236 ${sc[1] - 120}`} fill="none" stroke={C.handle} strokeWidth={3} pathLength={1} strokeDasharray={`${v.pin} 2`} />
          <circle cx={searchBox.x + searchBox.w} cy={sc[1]} r={6} fill={C.handle} />
        </g>
      )}
      {v.fresh > 0.01 && clear5 > 0.01 && (
        <g opacity={clear5}>
          <rect x={searchBox.x - 10} y={searchBox.y - 10} width={searchBox.w + 20} height={searchBox.h + 20} rx={8} fill="none" stroke={C.pageHi} strokeWidth={2.6} strokeDasharray="10 7" pathLength={undefined} opacity={v.fresh} />
          <T x={80} y={250} size={26} weight={650} color={C.pageHi} o={v.fresh}>
            box read again, just before input
          </T>
        </g>
      )}
      {v.centre > 0.01 && clear5 > 0.01 && (
        <g opacity={clear5 * v.centre}>
          <path d={`M${sc[0] - 22} ${sc[1]}H${sc[0] + 22}M${sc[0]} ${sc[1] - 22}V${sc[1] + 22}`} stroke={C.pageHi} strokeWidth={3} />
          <T x={80} y={298} size={26} weight={600} color="#cbd5e1">
            centre = middle of the box
          </T>
        </g>
      )}
      {v.popup > 0.01 && clear5 > 0.01 && (
        <g opacity={clear5 * clamp01(v.popup * 2)} transform={`translate(0 ${(1 - smooth(v.popup)) * -40})`}>
          <rect x={sc[0] - 140} y={sc[1] - 70} width={300} height={130} rx={16} fill="#1e2433" stroke="#cbd5e1" strokeWidth={1.6} />
          <rect x={sc[0] - 120} y={sc[1] - 46} width={160} height={12} rx={6} fill="#94a3b8" opacity={0.5} />
          <rect x={sc[0] - 120} y={sc[1] - 22} width={220} height={10} rx={5} fill="#94a3b8" opacity={0.35} />
          <T x={sc[0] + 10} y={sc[1] + 40} size={22} weight={650} anchor="middle" color="#e2e8f0">
            an example pop-up
          </T>
        </g>
      )}
      {v.dot > 0.01 && clear5 > 0.01 && (
        <g opacity={clear5}>
          <circle cx={sc[0]} cy={sc[1]} r={16 * popS(clamp01(v.dot))} fill={v.covered > 0.5 ? C.stop : C.menu} opacity={0.3} />
          <circle cx={sc[0]} cy={sc[1]} r={8 * popS(clamp01(v.dot))} fill={v.covered > 0.5 ? C.stop : C.menu} />
        </g>
      )}
      <T x={80} y={372} size={30} weight={750} color={C.stop} o={v.covered * clear5}>
        covered → no click
      </T>
      {v.old > 0.01 && clear5 > 0.01 && (
        <g opacity={clear5 * clamp01(v.old * 2)}>
          <path d={`M${oc[0] - 20} ${oc[1]}H${oc[0] + 20}M${oc[0]} ${oc[1] - 20}V${oc[1] + 20}`} stroke={C.pageHi} strokeWidth={2.4} strokeDasharray="4 4" opacity={0.8} />
          <Cross x={oc[0]} y={oc[1]} s={0.9 * popS(clamp01(v.old))} />
          <path d={`M${oc[0] - 24} ${oc[1]}C${oc[0] - 140} ${oc[1]} 420 ${434} 330 ${434}`} fill="none" stroke={C.stop} strokeWidth={1.8} strokeDasharray="5 5" opacity={0.8} />
          <T x={80} y={442} size={28} weight={700} color={C.stop}>
            old coordinates ✕
          </T>
        </g>
      )}

      {/* line 6: logged, the wait, the new row */}
      {v.log > 0.01 && clear6 > 0.01 && (
        <g opacity={v.log * clear6}>
          <rect x={256} y={262} width={420} height={46} rx={10} fill="#141b27" stroke={C.muted} strokeOpacity={0.6} />
          <text x={274} y={293} fontSize={24} fontFamily={UI} fontWeight={600}>
            <tspan fill={C.text}>typed: London</tspan>
            <tspan dx={16} fill={C.menu}>
              · logged first
            </tspan>
          </text>
        </g>
      )}
      {v.waitIn > 0.01 && clear6 > 0.01 && (
        <g opacity={clear6 * v.waitIn}>
          <rect x={256} y={336} width={420} height={14} rx={7} fill="rgba(148,163,184,0.18)" />
          <rect x={256} y={336} width={420 * clamp01(v.wait) * 0.92} height={14} rx={7} fill={C.page} />
          <path d={`M676 326V360`} stroke={C.req} strokeWidth={3} />
          <T x={256} y={384} size={24} weight={600} color="#cbd5e1">
            wait for options · at most 200 ms
          </T>
        </g>
      )}
      {v.row > 0.01 && clear6 > 0.01 && (() => {
        const sb = ctlBox('sug', P.x, P.y, P.k, sugV, ban);
        const u = smooth(v.row);
        return (
          <g opacity={clear6}>
            <T x={760} y={300} size={24} weight={700} color={C.menu} o={seg(v.row, 0.6, 1)}>
              new row in the next menu
            </T>
            <MenuRow
              id={`${ID}-row`}
              x={lerp(sb.x, 720, u)}
              y={lerp(sb.y + sb.h / 2, 352, u)}
              w={lerp(sb.w, 500, u)}
              h={lerp(sb.h, 64, u)}
              num="3"
              numO={seg(v.row, 0.5, 1)}
              name="London, United Kingdom"
              glow={u}
              o={clamp01(v.row * 3)}
            />
          </g>
        );
      })()}

      {/* lines 7–8: the ring */}
      {v.ring > 0.01 && <Ring v={v} />}
    </g>
  );
}

const PWk = (k: number): number => 540 * k;

function Ring({ v }: { v: Vals }) {
  const id = ID;
  const draw = clamp01(v.ring);
  const gap = 0.16;
  const base = -Math.PI / 2; // observe starts at the top
  const clear7 = 1 - v.clear7;
  const halted = v.halt > 0.5;
  // marker: one lap per step; after DONE it stays
  const lap = v.orbit;
  const mAng = base + (lap % 1) * Math.PI * 2;
  const sheen = base + v.life * 0.6;
  const chips = ['CLICK suggestion', 'SELECT One way', 'CLICK Search', 'DONE'];
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-hub`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#1a2440" stopOpacity="0.9" />
          <stop offset="1" stopColor="#0b1220" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={RC.x} cy={RC.y} r={RR - 24} fill={`url(#${id}-hub)`} opacity={draw} />
      {STEPS.map((st, i) => {
        const a0 = base + i * (Math.PI / 2) + gap / 2;
        const a1 = base + (i + 1) * (Math.PI / 2) - gap / 2;
        const u = clamp01(draw * 4 - i);
        if (u <= 0.01) return null;
        const aEnd = a0 + (a1 - a0) * u;
        const mid = (a0 + a1) / 2;
        const lx = RC.x + (RR + 52) * Math.cos(mid);
        const ly = RC.y + (RR + 52) * Math.sin(mid);
        return (
          <g key={st.name}>
            <path d={arcPath(a0, aEnd, RR)} fill="none" stroke={st.color} strokeWidth={30} opacity={0.18} strokeLinecap="round" />
            <path d={arcPath(a0, aEnd, RR)} fill="none" stroke={st.color} strokeWidth={14} strokeLinecap="round" />
            <path d={arcPath(a0, aEnd, RR - 4)} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={2} />
            <T x={lx} y={ly + 10} size={30} weight={750} anchor={Math.cos(mid) > 0.2 ? 'start' : Math.cos(mid) < -0.2 ? 'end' : 'middle'} color={st.color} o={seg(u, 0.5, 1)}>
              {st.name}
            </T>
          </g>
        );
      })}
      {/* a soft light travelling round, the life of the ring */}
      {draw > 0.99 && <circle cx={RC.x + RR * Math.cos(sheen)} cy={RC.y + RR * Math.sin(sheen)} r={10} fill="#ffffff" opacity={0.35} />}
      {/* the marker that walks one lap per step */}
      {v.orbit > 0.001 && clear7 > 0.01 && (
        <g opacity={clear7}>
          <circle cx={RC.x + RR * Math.cos(mAng)} cy={RC.y + RR * Math.sin(mAng)} r={17} fill="#0b1220" stroke="#ffffff" strokeWidth={3} />
          <circle cx={RC.x + RR * Math.cos(mAng)} cy={RC.y + RR * Math.sin(mAng)} r={7} fill={halted ? C.stop : '#ffffff'} />
        </g>
      )}
      {/* the steps taken, on the left */}
      {chips.map((c, i) => {
        const u = clamp01(v.steps - i);
        if (u <= 0.01) return null;
        return (
          <Pill key={c} x={60} y={196 + i * 62} text={c} size={24} color={i === 3 ? C.stop : C.text} stroke={i === 3 ? C.stop : '#94a3b8'} o={clamp01(u * 2) * clear7} />
        );
      })}
      <T x={60} y={196 + 3 * 62 + 62} size={26} weight={700} color={C.stop} o={v.halt * clear7}>
        DONE = the loop stops
      </T>
      {/* the separate outcome check */}
      {v.outcome > 0.01 && clear7 > 0.01 && (
        <g opacity={v.outcome * clear7}>
          <rect x={950} y={232} width={270} height={150} rx={18} fill="#141b27" stroke="#e2e8f0" strokeOpacity={0.6} strokeWidth={1.8} />
          <text x={1085} y={276} textAnchor="middle" fontFamily={UI} fontSize={26} fontWeight={700} fill={C.text}>
            <tspan>separate check:</tspan>
            <tspan x={1085} dy={32}>
              did the trip match?
            </tspan>
          </text>
          {v.tick < 0.5 ? (
            <T x={1085} y={364} size={40} weight={800} anchor="middle" color={C.gold}>
              ?
            </T>
          ) : null}
          {v.tick > 0.01 && (
            <g>
              <path d={`M1240 470C1180 470 1120 420 1098 366`} fill="none" stroke={C.menu} strokeWidth={2.4} strokeDasharray="6 5" pathLength={1} strokeDashoffset={0} opacity={clamp01(v.tick * 2)} />
              <Check x={1085} y={350} s={1.3 * popS(seg(v.tick, 0.5, 1))} o={seg(v.tick, 0.5, 0.7)} />
            </g>
          )}
        </g>
      )}
      {/* line 8: the measured runs, inside the ring */}
      {v.bB > 0.01 && (
        <g>
          <text x={BAR.x} y={RC.y - 46} fontFamily={MONO} fontSize={40} fontWeight={800}>
            <tspan fill={C.text}>9.450 s</tspan>
            <tspan dx={12} fontFamily={UI} fontSize={24} fontWeight={600} fill={C.muted}>
              before
            </tspan>
          </text>
          <rect x={BAR.x} y={RC.y - 32} width={BAR.w} height={22} rx={11} fill="rgba(148,163,184,0.14)" opacity={0} />
          <rect x={BAR.x} y={RC.y - 32} width={BAR.w * smooth(v.bB)} height={22} rx={11} fill="#94a3b8" />
        </g>
      )}
      {v.bA > 0.01 && (
        <g>
          <text x={BAR.x} y={RC.y + 46} fontFamily={MONO} fontSize={40} fontWeight={800}>
            <tspan fill={C.menu}>7.092 s</tspan>
            <tspan dx={12} fontFamily={UI} fontSize={24} fontWeight={600} fill={C.muted}>
              after
            </tspan>
          </text>
          <rect x={BAR.x} y={RC.y + 60} width={BAR.w * (AFTER / BEFORE) * smooth(v.bA)} height={22} rx={11} fill={C.menu} />
        </g>
      )}
      {v.runs > 0.01 && (
        <text x={60} y={250} fontFamily={UI} fontSize={28} fontWeight={700} fill={C.text} opacity={v.runs}>
          <tspan>median of</tspan>
          <tspan x={60} dy={34}>
            3 paired runs
          </tspan>
          <tspan x={60} dy={34} fill={C.muted} fontSize={24}>
            one task
          </tspan>
        </text>
      )}
      {v.pval > 0.01 && (
        <text x={60} y={420} fontFamily={UI} fontSize={30} fontWeight={750} fill={C.req} opacity={v.pval}>
          <tspan fontFamily={MONO}>p = 0.25</tspan>
          <tspan x={60} dy={32} fontSize={22} fontWeight={600} fill="#cbd5e1">
            could happen by chance
          </tspan>
        </text>
      )}
      {v.calls > 0.01 && (
        <text x={930} y={250} fontFamily={UI} fontSize={24} fontWeight={600} fill={C.muted} opacity={v.calls}>
          <tspan>browser calls</tspan>
          <tspan x={930} dy={40} fontFamily={MONO} fontSize={34} fontWeight={800} fill={C.text}>
            1,092 → 101
          </tspan>
        </text>
      )}
      {v.reqs > 0.01 && (
        <text x={930} y={370} fontFamily={UI} fontSize={24} fontWeight={600} fill={C.muted} opacity={v.reqs}>
          <tspan>model requests</tspan>
          <tspan x={930} dy={40} fontFamily={MONO} fontSize={34} fontWeight={800} fill={C.text}>
            22 → 17
          </tspan>
        </text>
      )}
    </g>
  );
}

export const vizScene = () => scene;
