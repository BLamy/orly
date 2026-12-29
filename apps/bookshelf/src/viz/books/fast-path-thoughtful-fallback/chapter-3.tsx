// A Fast Path with a Thoughtful Fallback, chapter 3: the whole trip as one ribbon that becomes a race, a scoreboard, a film strip, a live board and a gated road
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import { C, CheckMark, ExampleTag, FONT, Glow, Label, Padlock, TaskCard, clamp, lerp, mix, span } from './cast';

const voice = voiceTrack(recording);
const ID = 'fast-path-thoughtful-fallback-3';

// ---------------------------------------------------------------- geometry
interface Band {
  x0: number;
  x1: number;
  y: number;
  h: number;
}
const RIBBON: Band = { x0: 160, x1: 1100, y: 290, h: 104 };
const TRACK: Band = { x0: 150, x1: 1110, y: 300, h: 262 };
const BOARD5: Band = { x0: 250, x1: 1030, y: 300, h: 384 };
const TRAY: Band = { x0: 250, x1: 1050, y: 300, h: 290 };
const STRIP: Band = { x0: 60, x1: 1220, y: 300, h: 150 };
const LIVE: Band = { x0: 430, x1: 850, y: 290, h: 250 };
const ROAD: Band = { x0: 150, x1: 1080, y: 316, h: 100 };

const STAGES = ['observation', 'input processing', 'network travel', 'inference', 'execution', 'recovery'];
const SEG_W = (RIBBON.x1 - RIBBON.x0) / 6;
const ROAD_SEG = (ROAD.x1 - ROAD.x0) / 6;
const STAGE_COLORS = ['#7dd3fc', '#93c5fd', '#a5b4fc', C.big, '#c4b5fd', '#f0abfc'];
const CALL = { x0: RIBBON.x0 + 3 * SEG_W + 52, x1: RIBBON.x0 + 3 * SEG_W + 104 };

// the race (line 1): A is faster but takes three dead ends; B is slower and straight
const LANE_A = 248;
const LANE_B = 352;
const START = 150;
const FINISH = 1110;
const TURNS = [470, 680, 890];
const DETOUR = 100; // each dead end goes out 100 px and comes back
const HOLD = 175; // and the time spent at its end, looking around, as the path it could have run
const RACE_T0 = 19.3;
const V_B = (FINISH - START) / (23.7 - RACE_T0);
const V_A = V_B * 1.35;
const LEN_A = FINISH - START + TURNS.length * (2 * DETOUR + HOLD);
/** where runner A is after travelling d px along its path */
function runnerA(d: number): { x: number; y: number } {
  let left = Math.max(0, Math.min(d, LEN_A));
  let x = START;
  for (const t of TURNS) {
    const run = t - x;
    if (left <= run) return { x: x + left, y: LANE_A };
    left -= run;
    x = t;
    if (left <= 2 * DETOUR + HOLD) {
      const k = left <= DETOUR ? left / DETOUR : left <= DETOUR + HOLD ? 1 : 2 - (left - HOLD) / DETOUR;
      return { x: x + 40 * k, y: LANE_A - 92 * k };
    }
    left -= 2 * DETOUR + HOLD;
  }
  return { x: Math.min(FINISH, x + left), y: LANE_A };
}

// scoreboard (line 2)
const ROWS = ['task success', 'wrong actions', 'fallback frequency', 'typical wait', 'slower-end wait'];
const ROW_WORDS = ['success', 'wrong', 'fallback', 'typical', 'slowerend'];
const ROW_Y = (i: number) => 218 + i * 50;

// candidate cards (line 3): six made-up actions, as shapes
const CARD_X = (i: number) => 360 + i * 116;
const ORDER_A = [2, 0, 4, 1, 5, 3];
const ORDER_B = [0, 3, 1, 5, 2, 4];
const CARD_COLORS = ['#7dd3fc', '#fda4af', '#fcd34d', '#86efac', '#c4b5fd', '#f9a8d4'];
const CLOUD = (() => {
  const r = mulberry32(91);
  const out: { x: number; y: number; d: number }[] = [];
  while (out.length < 64) {
    const a = r() * Math.PI * 2;
    const rr = 0.55 + r() * 0.5;
    const x = 650 + Math.cos(a) * 520 * rr;
    const y = 300 + Math.sin(a) * 190 * rr;
    if (y < 90 || y > 480 || x < 70 || x > 1210) continue;
    if (y > 190 && y < 420 && x > 280 && x < 1020) continue;
    out.push({ x, y, d: r() });
  }
  return out;
})();
const MISSED = { x: 1105, y: 150 };

// film strip (line 4)
const FRAMES = 6;
const FRAME_X = (i: number) => STRIP.x0 + 40 + i * ((STRIP.x1 - STRIP.x0 - 80) / FRAMES);
const FRAME_W = (STRIP.x1 - STRIP.x0 - 80) / FRAMES - 16;
const BRANCH_FROM = { x: FRAME_X(3) + FRAME_W / 2, y: 300 };

// gates and data (lines 6, 7)
const GATES = [
  { x: 880, name: 'quality' },
  { x: 1010, name: 'speed' },
];
const DATA = [
  { x: 250, name: 'development', role: 'choose' },
  { x: 470, name: 'calibration', role: 'tune scores' },
  { x: 690, name: 'test', role: 'sealed until the end' },
];

// ---------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, init = 0) => tl.channel<number>(name, init);
  const go = (c: ChannelRef<number>, v: number, t: number, dur = 0.6, e = ease.enter) => tl.tween(c, v, { at: t, dur, ease: e });
  const on = voice.on;

  const life = n('life');
  go(life, voice.duration, 0, voice.duration, ease.linear);
  const intro = n('intro');
  go(intro, 1, 0, 0.5);
  const band = tl.channel<Band>('band', RIBBON);
  const morph = (to: Band, t: number, dur = 1.0) => tl.tween(band, to, { at: t, dur, ease: ease.move });

  // line 0 ------------------------------------------------------------
  const call = n('call');
  go(call, 1, on(0, 'fast') - 0.1, 0.6, ease.pop);
  const callLabel = n('callLabel');
  go(callLabel, 1, on(0, 'encouraging'), 0.5);
  const trip = n('trip');
  go(trip, 1, on(0, 'entire'), 0.8);
  const person = n('person');
  go(person, 1, on(0, 'person'), 0.5);
  const stages = n('stages'); // 0..6, each lights on its word
  const stageWords = ['observation', 'input', 'network', 'inference', 'execution', 'recovery'];
  stageWords.forEach((w, i) => go(stages, i + 1, on(0, w) - 0.05, 0.45, ease.enter));
  const clock = n('clock');
  go(clock, 1, on(0, 'entire'), 0.5, ease.pop);
  const waits = n('waits');
  go(waits, 1, on(0, 'contribute'), 0.6, ease.draw);
  const sketch0 = n('sketch0');
  go(sketch0, 1, on(0, 'observation'), 0.4);
  const l0out = voice.at(1) + 0.3;
  [callLabel, trip, waits, sketch0].forEach((c) => go(c, 0, l0out, 0.5));
  go(stages, 0, l0out, 0.6);
  go(call, 0, l0out, 0.5);
  go(clock, 0, l0out, 0.4);
  go(person, 0, l0out, 0.4);

  // line 1 ------------------------------------------------------------
  morph(TRACK, l0out + 0.1);
  const lanes = n('lanes');
  go(lanes, 1, l0out + 0.4, 0.6);
  const tasks = n('tasks');
  go(tasks, 1, on(1, 'tasks'), 0.5, ease.pop);
  const dots = n('dots');
  go(dots, 1, on(1, 'individual'), 0.8, ease.linear);
  const race = n('race');
  go(race, 8, RACE_T0, 8, ease.linear); // seconds since the start
  const second = n('second');
  go(second, 1, RACE_T0 + LEN_A / V_A + 0.05, 0.4, ease.pop);
  const labelA = n('labelA');
  go(labelA, 1, on(1, 'clicks'), 0.4);
  const turns = n('turns');
  go(turns, 1, on(1, 'three') - 0.1, 0.7, ease.linear);
  const labelB = n('labelB');
  go(labelB, 1, on(1, 'slower'), 0.4);
  const first = n('first');
  go(first, 1, 23.75, 0.4, ease.pop);
  const tag1 = n('tag1');
  go(tag1, 1, on(1, 'system'), 0.4);

  // line 2 ------------------------------------------------------------
  const flows = n('flows');
  go(flows, 1, on(2, 'declared'), 0.8, ease.move);
  const same = n('same');
  go(same, 1, on(2, 'consistent'), 0.6, ease.pop);
  const l1out = on(2, 'report') - 0.3;
  [lanes, tasks, dots, labelA, labelB, first, second, flows, same].forEach((c) => go(c, 0, l1out, 0.5));
  go(race, 9, l1out, 0.5);
  go(tag1, 0, l1out, 0.5);
  morph(BOARD5, l1out + 0.1, 0.9);
  const heads = n('heads');
  go(heads, 1, on(2, 'report'), 0.5);
  const rows = ROW_WORDS.map((w, i) => {
    const c = n(`row${i}`);
    go(c, 1, on(2, w) - 0.05, 0.45);
    return c;
  });
  const noRes = n('noRes');
  go(noRes, 1, on(2, 'success') + 0.4, 0.5);

  // line 3 ------------------------------------------------------------
  const l2out = voice.at(3) - 0.1;
  [heads, noRes, ...rows].forEach((c) => go(c, 0, l2out, 0.5));
  morph(TRAY, l2out + 0.1, 0.9);
  const cards = n('cards');
  go(cards, 1, on(3, 'same') - 0.1, 0.8, ease.linear);
  const sameC = n('sameC');
  go(sameC, 1, on(3, 'candidate'), 0.5);
  const rank = n('rank');
  go(rank, 1, on(3, 'controlled'), 1.2, ease.move);
  const cloud = n('cloud');
  go(cloud, 1, on(3, 'broader'), 1.2, ease.enter);
  const missed = n('missed');
  go(missed, 1, on(3, 'misses'), 0.5, ease.pop);
  go(sameC, 0, on(3, 'misses') - 0.3, 0.4);

  // line 4 ------------------------------------------------------------
  const l3out = voice.at(4);
  [cards, sameC, cloud, missed].forEach((c) => go(c, 0, l3out, 0.5));
  go(rank, 0, l3out, 0.3);
  morph(STRIP, l3out + 0.1, 1.0);
  const frames = n('frames');
  go(frames, 1, l3out + 0.4, 0.9, ease.linear);
  const route = n('route');
  go(route, 1, on(4, 'what'), 1.5, ease.draw);
  const routeLabel = n('routeLabel');
  go(routeLabel, 1, on(4, 'actually'), 0.5);
  const alt = n('alt');
  go(alt, 1, on(4, 'outcome'), 0.8, ease.draw);
  const unknown = n('unknown');
  go(unknown, 1, on(4, 'outcome') + 0.4, 0.5, ease.pop);

  // line 5 ------------------------------------------------------------
  const l4out = voice.at(5) + 0.2;
  [frames, route, routeLabel, alt, unknown].forEach((c) => go(c, 0, l4out, 0.5));
  morph(LIVE, l4out + 0.1, 1.0);
  const live = n('live');
  go(live, 1, on(5, 'live'), 0.5, ease.pop);
  const resetBtn = n('resetBtn');
  go(resetBtn, 1, on(5, 'resettable'), 0.5, ease.pop);
  const loop = n('loop'); // 0..3 arrows
  go(loop, 1, on(5, 'act'), 0.6, ease.draw);
  go(loop, 2, on(5, 'observe'), 0.6, ease.draw);
  go(loop, 3, on(5, 'finish'), 0.6, ease.draw);
  const page = n('page'); // what the board shows: 0 start .. 3 done
  go(page, 1, on(5, 'act') + 0.2, 0.5, ease.move);
  go(page, 2, on(5, 'observe') + 0.2, 0.5, ease.move);
  go(page, 3, on(5, 'finish') + 0.2, 0.5, ease.move);
  const press = n('press');
  go(press, 1, on(5, 'controlled') - 0.1, 0.15);
  go(press, 0, on(5, 'controlled') + 0.15, 0.25);
  go(page, 0, on(5, 'controlled'), 0.35, ease.move);
  const sameStart = n('sameStart');
  go(sameStart, 1, on(5, 'controlled') + 0.1, 0.5);

  // line 6 ------------------------------------------------------------
  const l5out = voice.at(6);
  [live, resetBtn, loop, sameStart].forEach((c) => go(c, 0, l5out, 0.5));
  const boardOut = n('boardOut');
  go(boardOut, 1, l5out, 0.4);
  morph(ROAD, l5out + 0.05, 1.0);
  const road = n('road');
  go(road, 1, l5out + 0.4, 0.8);
  const gate0 = n('gate0');
  go(gate0, 1, on(6, 'quality'), 0.5, ease.pop);
  const gate1 = n('gate1');
  go(gate1, 1, on(6, 'speed'), 0.5, ease.pop);
  const lock = n('lock');
  go(lock, 1, on(6, 'before'), 0.5, ease.pop);
  const gloss = n('gloss');
  go(gloss, 1, on(6, 'selection'), 0.5);
  const data = DATA.map((d, i) => {
    const c = n(`data${i}`);
    go(c, 1, on(6, ['development', 'calibrate', 'untouched'][i]) - 0.1, 0.5, ease.pop);
    return c;
  });
  const seal = n('seal');
  go(seal, 1, on(6, 'test') - 0.05, 0.4, ease.pop);

  // line 7 ------------------------------------------------------------
  const l6out = voice.at(7) + 0.3;
  [gloss, ...data, seal].forEach((c) => go(c, 0, l6out, 0.5));
  const illus = n('illus');
  go(illus, 1, on(7, 'charts'), 0.5, ease.pop);
  const stamp = n('stamp');
  go(stamp, 1, on(7, 'speed') - 0.05, 0.6, ease.pop);
  const roll = n('roll');
  go(roll, 1, on(7, 'measured'), 2.0, ease.move);
  const notYet = n('notYet');
  go(notYet, 1, on(7, 'only'), 0.5);

  return {
    tl, life, intro, band,
    call, callLabel, trip, person, stages, clock, waits, sketch0,
    lanes, tasks, dots, race, labelA, turns, labelB, first, second, tag1,
    flows, same, heads, rows, noRes,
    cards, sameC, rank, cloud, missed,
    frames, route, routeLabel, alt, unknown,
    live, resetBtn, loop, page, press, sameStart, boardOut,
    road, gate0, gate1, lock, gloss, data, seal,
    illus, stamp, roll, notYet,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------- render
export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const b = g(scene.band);
  const intro = g(scene.intro);
  const top = b.y - b.h / 2;
  const frames = g(scene.frames);

  return (
    <g>
      {/* ---------------- the band: one object, many shapes */}
      <defs>
        <linearGradient id={`${ID}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e293b" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <g opacity={intro}>
        <rect x={b.x0} y={top + 6} width={b.x1 - b.x0} height={b.h} rx={Math.min(30, b.h / 2)} fill="#000" opacity={0.35} />
        <rect x={b.x0} y={top} width={b.x1 - b.x0} height={b.h} rx={Math.min(30, b.h / 2)} fill={`url(#${ID}-band)`} stroke="#475569" strokeWidth={3} />
        <rect x={b.x0 + 16} y={top + 3} width={Math.max(0, b.x1 - b.x0 - 32)} height={3} rx={1.5} fill="#fff" opacity={0.12} />
        {/* sprocket holes for the film strip */}
        {frames > 0.004 &&
          Array.from({ length: 28 }, (_, i) => {
            const x = STRIP.x0 + 22 + i * 41.5;
            return (
              <g key={i} opacity={frames}>
                <rect x={x} y={top + 9} width={20} height={14} rx={3} fill="#020617" />
                <rect x={x} y={top + b.h - 23} width={20} height={14} rx={3} fill="#020617" />
              </g>
            );
          })}
      </g>

      <Line0 s={s} />
      <Line1 s={s} />
      <Line2 s={s} />
      <Line3 s={s} />
      <Line4 s={s} />
      <Line5 s={s} b={b} />
      <Line67 s={s} />
    </g>
  );
}

// ---------------------------------------------------------------- line 0: the whole trip
function Line0({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const stages = g(scene.stages);
  const call = g(scene.call);
  const trip = g(scene.trip);
  const clock = g(scene.clock);
  const y = RIBBON.y;
  const h = RIBBON.h;
  return (
    <g>
      {/* the six stages */}
      {STAGES.map((name, i) => {
        const u = clamp(stages - i);
        if (u <= 0.004) return null;
        const x = RIBBON.x0 + i * SEG_W;
        const above = i % 2 === 0;
        return (
          <g key={name}>
            <rect x={x + 3} y={y - h / 2 + 6} width={(SEG_W - 6) * u} height={h - 12} rx={i === 0 ? 26 : 8} fill={STAGE_COLORS[i]} opacity={0.85} />
            <Label x={x + SEG_W / 2} y={above ? y - h / 2 - 18 : y + h / 2 + 40} size={27} color={STAGE_COLORS[i]} o={u}>
              {name}
            </Label>
          </g>
        );
      })}
      {/* the model call: one small lit piece */}
      {call > 0.004 && (
        <g opacity={clamp(call)}>
          <Glow x={(CALL.x0 + CALL.x1) / 2} y={y} r={70} color={C.big} o={call * (1 - clamp(stages - 3))} />
          <rect x={CALL.x0} y={y - h / 2 + 2} width={CALL.x1 - CALL.x0} height={h - 4} rx={8} fill="#e0e7ff" stroke={C.big} strokeWidth={4} />
          <path d={`M${(CALL.x0 + CALL.x1) / 2},${y - h / 2 - 6} V${148}`} stroke="#e0e7ff" strokeWidth={3} opacity={g(scene.callLabel)} />
        </g>
      )}
      <Label x={(CALL.x0 + CALL.x1) / 2} y={138} size={30} weight={700} color="#e0e7ff" o={g(scene.callLabel)}>
        model call: encouraging
      </Label>
      {/* the outline of the entire trip */}
      {trip > 0.004 && (
        <rect x={RIBBON.x0 - 6} y={y - h / 2 - 6} width={RIBBON.x1 - RIBBON.x0 + 12} height={h + 12} rx={34} fill="none" stroke="#e2e8f0" strokeWidth={4} opacity={trip * (0.6 + 0.4 * Math.sin(life * 3))} pathLength={1} strokeDasharray={`${trip} 1`} />
      )}
      {/* the person at the start, the clock at the end */}
      <Person x={92} y={y} o={g(scene.person)} />
      {clock > 0.004 && (
        <g transform={`translate(${1172},${y}) scale(${clock * 1.2})`}>
          <circle r={40} fill="#0f172a" stroke="#e2e8f0" strokeWidth={6} />
          <rect x={-8} y={-54} width={16} height={10} rx={3} fill="#e2e8f0" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={0} y1={-30} x2={0} y2={-35} stroke="#94a3b8" strokeWidth={3} transform={`rotate(${i * 30})`} />
          ))}
          <line x1={0} y1={0} x2={0} y2={-30} stroke={C.unsure} strokeWidth={5} strokeLinecap="round" transform={`rotate(${life * 90})`} />
          <circle r={5} fill={C.unsure} />
        </g>
      )}
      {/* what the person waits for: a brace under the whole ribbon */}
      {g(scene.waits) > 0.004 && (
        <g opacity={clamp(g(scene.waits) * 2)}>
          <path d={`M${RIBBON.x0},${y + h / 2 + 56} q0,18 20,18 H${615} q15,0 15,14 q0,-14 15,-14 H${RIBBON.x1 - 20} q20,0 20,-18`} fill="none" stroke={C.unsure} strokeWidth={5} pathLength={1} strokeDasharray={`${g(scene.waits)} 1`} strokeLinejoin="round" />
          <Label x={630} y={y + h / 2 + 130} size={34} weight={800} color={C.unsure} o={span(g(scene.waits), 0.15, 0.55)}>
            what the person waits for
          </Label>
        </g>
      )}
      <ExampleTag x={RIBBON.x0} y={96} text="a sketch, not measured" o={g(scene.sketch0)} />
    </g>
  );
}

function Person({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.004) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y - 40} r={24} fill="#e2e8f0" />
      <path d={`M${x - 42},${y + 48} Q${x - 42},${y - 10} ${x},${y - 10} Q${x + 42},${y - 10} ${x + 42},${y + 48} Z`} fill="#e2e8f0" />
    </g>
  );
}

// ---------------------------------------------------------------- line 1: a race of complete tasks
function Line1({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const lanes = g(scene.lanes);
  if (lanes <= 0.004) return null;
  const race = g(scene.race);
  const tA = Math.min(race, 8);
  const dA = Math.max(0, tA) * V_A;
  const dB = Math.max(0, tA) * V_B;
  const a = runnerA(dA);
  const bx = Math.min(FINISH, START + dB);
  const dots = g(scene.dots);
  return (
    <g opacity={lanes}>
      {/* lanes */}
      <path d={`M${START},${LANE_A} H${FINISH}`} stroke="#334155" strokeWidth={30} strokeLinecap="round" />
      <path d={`M${START},${LANE_B} H${FINISH}`} stroke="#334155" strokeWidth={30} strokeLinecap="round" />
      {/* decision dots */}
      {dots > 0.004 &&
        Array.from({ length: 16 }, (_, i) => {
          const x = START + 30 + i * 60;
          const u = clamp(dots * 18 - i);
          return (
            <g key={i} opacity={u}>
              <circle cx={x} cy={LANE_A} r={5} fill="#94a3b8" />
              <circle cx={x} cy={LANE_B} r={5} fill="#94a3b8" />
            </g>
          );
        })}
      {/* start and finish */}
      <rect x={START - 4} y={LANE_A - 40} width={8} height={LANE_B - LANE_A + 80} rx={4} fill="#e2e8f0" opacity={0.7} />
      <g>
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={FINISH - 8 + (i % 2) * 8} y={LANE_A - 40 + i * 18.4} width={8} height={18.4} fill={i % 2 ? '#e2e8f0' : '#0f172a'} />
        ))}
      </g>
      <Label x={FINISH} y={LANE_A - 58} size={30} weight={800} color={C.text} o={g(scene.tasks)}>
        tasks
      </Label>
      <Label x={640} y={112} size={30} weight={700} color={C.text} o={g(scene.tasks)}>
        count tasks, not clicks
      </Label>
      {/* dead ends taken by A */}
      {TURNS.map((t, i) => {
        const k = clamp(g(scene.turns) * 1.6 - i * 0.3);
        if (k <= 0) return null;
        return (
          <g key={i}>
            <path d={`M${t},${LANE_A} L${t + 40 * k},${LANE_A - 92 * k}`} stroke={C.bad} strokeWidth={8} strokeLinecap="round" strokeDasharray="12 8" />
            {k >= 1 && <path d={`M${t + 30},${LANE_A - 100} l20,16 M${t + 50},${LANE_A - 100} l-20,16`} stroke={C.bad} strokeWidth={5} strokeLinecap="round" />}
          </g>
        );
      })}
      {/* runners */}
      <Glow x={a.x} y={a.y} r={36} color="#fb923c" o={race > 0 ? 1 : 0.4} />
      <circle cx={a.x} cy={a.y} r={15} fill="#fb923c" stroke="#fff7ed" strokeWidth={3} />
      <Glow x={bx} y={LANE_B} r={36} color={C.ok} o={race > 0 ? 1 : 0.4} />
      <circle cx={bx} cy={LANE_B} r={15} fill={C.ok} stroke="#ecfdf5" strokeWidth={3} />
      {/* names */}
      <Label x={START + 10} y={LANE_A - 32} anchor="start" size={28} color="#fdba74" o={g(scene.labelA)}>
        {g(scene.turns) > 0.5 ? 'fast, 3 wrong turns' : 'fast'}
      </Label>
      <Label x={START + 10} y={LANE_B + 52} anchor="start" size={28} color={C.ok} o={g(scene.labelB)}>
        slower, reliable
      </Label>
      <Label x={FINISH - 20} y={LANE_B + 52} anchor="end" size={28} weight={800} color={C.ok} o={g(scene.first)}>
        first to finish
      </Label>
      <Label x={FINISH - 20} y={LANE_A + 50} anchor="end" size={28} weight={800} color="#fdba74" o={g(scene.second)}>
        arrives later
      </Label>
      <ExampleTag x={FINISH + 30} y={112} anchor="end" o={g(scene.tag1)} />
      {/* line 2: declared workflows and the same check for everyone */}
      {g(scene.flows) > 0.004 &&
        [0, 1, 2, 3].map((i) => {
          const u = clamp(g(scene.flows) * 1.6 - i * 0.2);
          return <TaskCard key={i} x={lerp(-40, 82, ease.move(u))} y={LANE_A - 30 + i * 46} s={0.5} o={u} />;
        })}
      <Label x={60} y={LANE_A - 82} anchor="start" size={26} color={C.text} o={g(scene.flows)}>
        declared in advance
      </Label>
      {g(scene.same) > 0.004 && (
        <g>
          <CheckMark x={FINISH} y={LANE_A} s={1.3 * g(scene.same)} o={g(scene.same)} />
          <CheckMark x={FINISH} y={LANE_B} s={1.3 * g(scene.same)} o={g(scene.same)} />
          <Label x={FINISH - 30} y={LANE_B + 96} anchor="end" size={28} weight={800} color={C.ok} o={g(scene.same)}>
            same check for everyone
          </Label>
        </g>
      )}
    </g>
  );
}


// ---------------------------------------------------------------- line 2: an empty scoreboard
function Line2({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const heads = g(scene.heads);
  const rows = scene.rows.map((c) => g(c));
  if (heads <= 0.004 && rows.every((r) => r <= 0.004)) return null;
  const COLS = [760, 930];
  return (
    <g>
      {[0, 1].map((j) => (
        <g key={j} opacity={heads}>
          <circle cx={COLS[j]} cy={164} r={14} fill={j === 0 ? '#fb923c' : C.ok} />
          <Label x={COLS[j]} y={206 - 82 + 6} size={24} color={j === 0 ? '#fdba74' : C.ok} weight={700}>
            {j === 0 ? 'method A' : 'method B'}
          </Label>
        </g>
      ))}
      {ROWS.map((r, i) => {
        const u = rows[i];
        if (u <= 0.004) return null;
        const y = ROW_Y(i);
        return (
          <g key={r} opacity={u} transform={`translate(${(1 - u) * -20},0)`}>
            <rect x={290} y={y - 22} width={700} height={42} rx={10} fill="#1e293b" opacity={0.7} />
            <Label x={660} y={y + 9} anchor="end" size={28} color={C.text}>
              {r}
            </Label>
            {COLS.map((x) => (
              <text key={x} x={x} y={y + 11} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={32} fill="#64748b">
                —
              </text>
            ))}
          </g>
        );
      })}
      <Label x={845} y={ROW_Y(4) + 58} size={28} weight={800} color={C.unsure} o={g(scene.noRes)}>
        no results yet
      </Label>
    </g>
  );
}

// ---------------------------------------------------------------- line 3: same candidates, a wider cloud
function ActionCard({ x, y, k, o = 1 }: { x: number; y: number; k: number; o?: number }) {
  if (o <= 0.004) return null;
  const col = CARD_COLORS[k];
  const shape = [
    <circle key="c" r={17} fill={col} />,
    <rect key="r" x={-16} y={-16} width={32} height={32} rx={5} fill={col} />,
    <path key="t" d="M0,-19 L18,14 H-18 Z" fill={col} />,
    <path key="d" d="M0,-20 L18,0 L0,20 L-18,0 Z" fill={col} />,
    <path key="p" d="M-18,-10 H18 M-18,0 H18 M-18,10 H18" stroke={col} strokeWidth={6} strokeLinecap="round" />,
    <path key="a" d="M10,-16 L-10,0 L10,16" fill="none" stroke={col} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />,
  ][k];
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      <rect x={-40} y={-50} width={80} height={100} rx={12} fill="#0b1220" stroke={col} strokeWidth={4} />
      {shape}
    </g>
  );
}

function Line3({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const cards = g(scene.cards);
  const cloud = g(scene.cloud);
  if (cards <= 0.004 && cloud <= 0.004) return null;
  const rank = g(scene.rank);
  const life = g(scene.life);
  return (
    <g>
      {cloud > 0.004 &&
        CLOUD.map((p, i) => {
          const u = clamp(cloud * 1.5 - p.d * 0.5);
          const x = lerp(650, p.x, ease.enter(u));
          const y = lerp(300, p.y, ease.enter(u));
          return <rect key={i} x={x - 9} y={y - 11} width={18} height={22} rx={4} fill="#94a3b8" opacity={0.55 * u * (0.8 + 0.2 * Math.sin(life * 2 + i))} />;
        })}
      {/* the six candidates, then two rankings of them */}
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const u = clamp(cards * 7 - k);
        const posA = ORDER_A.indexOf(k);
        const posB = ORDER_B.indexOf(k);
        const x0 = CARD_X(k);
        const e = rank;
        return (
          <g key={k}>
            <ActionCard x={lerp(x0, CARD_X(posA), e)} y={lerp(300, 236, e)} k={k} o={u} />
            {e > 0.004 && <ActionCard x={lerp(x0, CARD_X(posB), e)} y={lerp(300, 364, e)} k={k} o={u * clamp(e * 3)} />}
          </g>
        );
      })}
      <Label x={300} y={244} anchor="end" size={26} weight={700} color="#fdba74" o={rank * cards}>
        method A
      </Label>
      <Label x={300} y={372} anchor="end" size={26} weight={700} color={C.ok} o={rank * cards}>
        method B
      </Label>
      <Label x={650} y={126} size={30} weight={700} color={C.text} o={g(scene.sameC)}>
        same candidates for every method
      </Label>
      <ExampleTag x={1050} y={474} anchor="end" o={g(scene.sameC)} />
      <Label x={160} y={110} anchor="start" size={28} color="#cbd5e1" o={cloud}>
        the wider cloud
      </Label>
      {g(scene.missed) > 0.004 && (
        <g>
          <Glow x={MISSED.x} y={MISSED.y} r={60} color={C.ok} o={g(scene.missed)} />
          <rect x={MISSED.x - 18} y={MISSED.y - 22} width={36} height={44} rx={6} fill={C.ok} transform={`translate(${MISSED.x},${MISSED.y}) scale(${g(scene.missed)}) translate(${-MISSED.x},${-MISSED.y})`} />
          <Label x={MISSED.x - 36} y={MISSED.y - 34} anchor="end" size={28} weight={800} color={C.ok} o={g(scene.missed)}>
            a move our menu misses
          </Label>
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- line 4: a recording
function Line4({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const frames = g(scene.frames);
  if (frames <= 0.004) return null;
  const route = g(scene.route);
  const alt = g(scene.alt);
  const unknown = g(scene.unknown);
  const pts = Array.from({ length: FRAMES }, (_, i) => ({ x: FRAME_X(i) + FRAME_W / 2, y: 300 + (i % 2 ? -14 : 14) }));
  const d = `M${STRIP.x0 + 30},300 ` + pts.map((p) => `L${p.x},${p.y}`).join(' ') + ` L${STRIP.x1 - 30},300`;
  const tip = { x: 760, y: 120 };
  return (
    <g>
      {Array.from({ length: FRAMES }, (_, i) => {
        const u = clamp(frames * (FRAMES + 2) - i);
        return (
          <g key={i} opacity={u}>
            <rect x={FRAME_X(i) + 4} y={300 - 46} width={FRAME_W} height={92} rx={6} fill="#334155" />
            <rect x={FRAME_X(i) + 14} y={300 - 36} width={FRAME_W * 0.5} height={10} rx={3} fill="#64748b" />
            <rect x={FRAME_X(i) + 14} y={300 + 20} width={FRAME_W * 0.7} height={10} rx={3} fill="#475569" />
          </g>
        );
      })}
      <path d={d} fill="none" stroke={C.unsure} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${route} 1`} />
      {pts.map((p, i) => (route * (FRAMES + 1) > i + 0.6 ? <circle key={i} cx={p.x} cy={p.y} r={9} fill={C.unsure} /> : null))}
      {route > 0.99 && (() => {
        const life = g(scene.life);
        const u = (life * 0.25) % 1;
        const x = lerp(STRIP.x0 + 30, STRIP.x1 - 30, u);
        return (
          <g opacity={frames}>
            <rect x={x - 3} y={300 - 70} width={6} height={140} rx={3} fill="#fff" opacity={0.55} />
            <Glow x={x} y={300} r={40} color={C.unsure} o={0.8} />
          </g>
        );
      })()}
      <Label x={STRIP.x0 + 10} y={420} anchor="start" size={30} weight={700} color={C.unsure} o={g(scene.routeLabel)}>
        recording: only the taken route
      </Label>
      {alt > 0.004 && (
        <g>
          <path d={`M${pts[3].x},${pts[3].y} Q${pts[3].x + 10},${180} ${tip.x},${tip.y + 30}`} fill="none" stroke="#e2e8f0" strokeWidth={6} strokeDasharray="12 10" pathLength={1} opacity={0.9} />
          <path d={`M${pts[3].x},${pts[3].y} Q${pts[3].x + 10},${180} ${tip.x},${tip.y + 30}`} fill="none" stroke="#0a0e1a" strokeWidth={8} pathLength={1} strokeDasharray={`0 ${alt} 1`} />
        </g>
      )}
      {unknown > 0.004 && (
        <g opacity={unknown}>
          <circle cx={tip.x + 4} cy={tip.y} r={38 * unknown} fill="#1e293b" stroke="#e2e8f0" strokeWidth={4} strokeDasharray="8 6" />
          <text x={tip.x + 4} y={tip.y + 20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={56} fill="#e2e8f0">
            ?
          </text>
          <Label x={tip.x + 60} y={tip.y + 12} anchor="start" size={30} weight={700} color="#e2e8f0">
            outcome unknown
          </Label>
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- line 5: a live board you can reset
function Line5({ s, b }: { s: SceneState; b: Band }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const live = g(scene.live);
  const loop = g(scene.loop);
  const page = g(scene.page);
  if (live <= 0.004 && loop <= 0.004 && page <= 0.004) return null;
  const life = g(scene.life);
  const cx = 640;
  const cy = LIVE.y;
  const RX = 340;
  const RY = 205;
  const arcs = [
    { a0: -150, a1: -30, name: 'act', lx: cx, ly: cy - RY - 20 },
    { a0: -10, a1: 110, name: 'observe', lx: cx + RX + 18, ly: cy + 10 },
    { a0: 130, a1: 250, name: 'finish', lx: cx - RX - 18, ly: cy + 10 },
  ];
  const rad = (d: number) => (d * Math.PI) / 180;
  const pt = (d: number) => ({ x: cx + RX * Math.cos(rad(d)), y: cy + RY * Math.sin(rad(d)) });
  const pg = page;
  const top = b.y - b.h / 2;
  const fade = 1 - g(scene.boardOut);
  return (
    <g>
      {/* what the board shows: a page that moves on as the system acts */}
      <g opacity={live * fade}>
        <rect x={LIVE.x0 + 24} y={top + 62} width={LIVE.x1 - LIVE.x0 - 48} height={28} rx={8} fill="#64748b" />
        <circle cx={LIVE.x0 + 44 + (LIVE.x1 - LIVE.x0 - 110) * clamp(pg / 3)} cy={top + 118 + 42 * Math.min(2, Math.floor(pg))} r={9} fill="#f8fafc" opacity={0.9} />
        {[0, 1, 2].map((i) => {
          const on = clamp(pg - i);
          return <rect key={i} x={LIVE.x0 + 24} y={top + 104 + i * 42} width={(LIVE.x1 - LIVE.x0 - 48) * (0.4 + 0.6 * on)} height={28} rx={8} fill={mix('#475569', C.ok, on)} opacity={0.9} />;
        })}
        <CheckMark x={LIVE.x1 - 50} y={top + 76} s={clamp(pg - 2.5) * 2 * 0.8} o={clamp(pg - 2.5) * 2} />
        {/* live light */}
        <circle cx={LIVE.x0 + 34} cy={top + 30} r={11} fill={C.ok} opacity={0.7 + 0.3 * Math.sin(life * 5)} />
        <Label x={LIVE.x0 + 54} y={top + 40} anchor="start" size={28} weight={800} color={C.ok}>
          live, resettable
        </Label>
      </g>
      {/* reset button */}
      {g(scene.resetBtn) > 0.004 && (
        <g opacity={g(scene.resetBtn) * fade} transform={`translate(${LIVE.x1 - 40},${LIVE.y + LIVE.h / 2 - 38}) scale(${1 - 0.2 * g(scene.press)})`}>
          <circle r={30} fill={C.bad} stroke="#fecaca" strokeWidth={4} />
          <path d="M-12,-4 A13,13 0 1 0 0,-13" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
          <path d="M-4,-20 L2,-13 L-6,-8" fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      )}
      <Label x={640} y={LIVE.y + LIVE.h / 2 + 48} size={30} weight={800} color={C.text} o={g(scene.sameStart) * fade}>
        reset → same start
      </Label>
      {/* act → observe → finish */}
      <ellipse cx={cx} cy={cy} rx={RX} ry={RY} fill="none" stroke={C.ok} strokeOpacity={0.16 * live * fade} strokeWidth={10} strokeDasharray="4 16" strokeDashoffset={-life * 20} />
      {arcs.map((a, i) => {
        const u = clamp(loop - i);
        if (u <= 0.004) return null;
        const p0 = pt(a.a0);
        const p1 = pt(a.a0 + (a.a1 - a.a0) * u);
        const head = a.a0 + (a.a1 - a.a0) * u;
        const hp = pt(head);
        const hd = Math.atan2(RY * Math.cos(rad(head)), -RX * Math.sin(rad(head)));
        return (
          <g key={a.name} opacity={fade * (g(scene.live) > 0 ? 1 : 0)}>
            <path d={`M${p0.x},${p0.y} A${RX},${RY} 0 0 1 ${p1.x},${p1.y}`} fill="none" stroke={C.ok} strokeWidth={10} strokeLinecap="round" />
            <path d={`M${hp.x + 18 * Math.cos(hd)},${hp.y + 18 * Math.sin(hd)} L${hp.x + 16 * Math.cos(hd + 2.4)},${hp.y + 16 * Math.sin(hd + 2.4)} L${hp.x + 16 * Math.cos(hd - 2.4)},${hp.y + 16 * Math.sin(hd - 2.4)} Z`} fill={C.ok} />
            <Label x={a.lx} y={a.ly} anchor={i === 0 ? 'middle' : i === 1 ? 'start' : 'end'} size={32} weight={800} color={C.ok} o={u}>
              {a.name}
            </Label>
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------- lines 6 and 7: frozen gates, sealed data, an unearned claim
function Line67({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const road = g(scene.road);
  if (road <= 0.004) return null;
  const y = ROAD.y;
  const h = ROAD.h;
  const lock = g(scene.lock);
  const roll = g(scene.roll);
  const stamp = g(scene.stamp);
  const life = g(scene.life);
  const flow = (life * 40) % 60;
  return (
    <g>
      {/* the road: the whole trip again */}
      <g opacity={road}>
        {STAGES.map((_, i) => (
          <rect key={i} x={ROAD.x0 + i * ROAD_SEG + 3} y={y - h / 2 + 6} width={ROAD_SEG - 6} height={h - 12} rx={i === 0 ? 26 : 8} fill={STAGE_COLORS[i]} opacity={0.5} />
        ))}
        <path d={`M${ROAD.x0 + 30},${y} H${ROAD.x1 - 30}`} stroke="#fff" strokeWidth={4} strokeDasharray="20 40" strokeDashoffset={-flow} opacity={0.5} />
      </g>
      {/* gates */}
      {GATES.map((gt, i) => {
        const u = i === 0 ? g(scene.gate0) : g(scene.gate1);
        if (u <= 0.004) return null;
        return (
          <g key={gt.name} opacity={clamp(u * 1.5)}>
            <rect x={gt.x - 11} y={y - h / 2 - 50} width={22} height={(h + 100) * clamp(u)} rx={9} fill={C.ok} />
            <rect x={gt.x - 11} y={y - h / 2 - 50} width={7} height={(h + 100) * clamp(u)} rx={3} fill="#fff" opacity={0.3} />
            <Padlock x={gt.x} y={y - h / 2 - 84} s={1.1} closed={lock} />
            <Label x={gt.x} y={y - h / 2 - 150} size={32} weight={800} color={C.ok}>
              {gt.name}
            </Label>
          </g>
        );
      })}
      <Label x={945} y={y + h / 2 + 96} size={28} color={C.ok} weight={700} o={g(scene.gloss)}>
        gate = a pass mark
      </Label>
      <Label x={945} y={y + h / 2 + 130} size={28} color={C.ok} weight={700} o={g(scene.gloss)}>
        set in advance
      </Label>
      {/* three kinds of data */}
      {DATA.map((d, i) => {
        const u = g(scene.data[i]);
        if (u <= 0.004) return null;
        const cy = y - h / 2 - 82;
        const col = ['#93c5fd', '#c4b5fd', '#e2e8f0'][i];
        return (
          <g key={d.name} opacity={clamp(u)} transform={`translate(${d.x},${cy}) scale(${0.6 + 0.4 * u})`}>
            <path d="M-44,-30 V30 A44,14 0 0 0 44,30 V-30" fill="#1e293b" stroke={col} strokeWidth={4} />
            <ellipse cx={0} cy={-30} rx={44} ry={14} fill="#334155" stroke={col} strokeWidth={4} />
            <path d="M-44,0 A44,14 0 0 0 44,0" fill="none" stroke={col} strokeWidth={3} opacity={0.6} />
            <text x={0} y={-88} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={col}>
              {d.name}
            </text>
            <text x={0} y={-58} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={24} fill={col}>
              {d.role}
            </text>
          </g>
        );
      })}
      {g(scene.seal) > 0.004 && (
        <g transform={`translate(${DATA[2].x + 44},${y - h / 2 - 106}) scale(${g(scene.seal)})`} opacity={g(scene.data[2])}>
          <circle r={24} fill={C.bad} />
          <circle r={17} fill="none" stroke="#fecaca" strokeWidth={3} />
          <path d="M-7,-2 h14 v11 h-14 z M-4,-2 v-5 a4,4 0 0 1 8,0 v5" fill="#fecaca" />
        </g>
      )}
      {/* line 7: illustration, completed tasks, the speed claim */}
      {g(scene.illus) > 0.004 && (
        <g transform={`translate(${470},${ROAD.y + 112}) rotate(-3) scale(${1.4 - 0.4 * g(scene.illus)})`} opacity={clamp(g(scene.illus) * 1.5)}>
          <rect x={-200} y={-34} width={400} height={68} rx={12} fill={C.tag} />
          <text y={11} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill="#422006">
            illustration, not a result
          </text>
        </g>
      )}
      {roll > 0.004 &&
        [0, 1, 2].map((i) => {
          const u = clamp(roll * 1.5 - i * 0.25);
          const x = lerp(ROAD.x0 - 60, GATES[0].x - 60 - i * 70, ease.move(u));
          return <TaskCard key={i} x={x} y={y} s={0.7} o={clamp(u * 4)} ok={1} />;
        })}
      {stamp > 0.004 && (
        <g transform={`translate(${1158},${y}) scale(${0.7 + 0.3 * stamp})`} opacity={clamp(stamp * 1.5)}>
          <circle r={68} fill="#1e293b" stroke="#64748b" strokeWidth={6} strokeDasharray="14 9" />
          <text y={-6} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={24} fill="#94a3b8">
            speed
          </text>
          <text y={22} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={24} fill="#94a3b8">
            claim
          </text>
        </g>
      )}
      <Label x={1220} y={y + 116} anchor="end" size={30} weight={800} color="#cbd5e1" o={g(scene.notYet)}>
        not earned yet
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
