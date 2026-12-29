// Coherence Theater, chapter 3: one summary travels from the chart to the audit, collecting a stamp at every stop.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  ARROW_HEAD,
  Backdrop,
  CornerTag,
  DIM,
  EMBER,
  GREEN,
  GREEN_DEEP,
  Label,
  Marker,
  Person,
  RED,
  RED_DEEP,
  ReportCard,
  SOFT,
  Stamp,
  SummaryCard,
  WHITE,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  textWidth,
  ui,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'coherence-theater-3';

// ── Table 1 ────────────────────────────────────────────────────────────────
type Fn = 'produce' | 'move' | 'conceal' | 'suppress';
const FN_COL: Record<Fn, string> = { produce: AMBER, move: '#2dd4bf', conceal: '#a78bfa', suppress: RED };
const TABLE: { v: string; parts: [string, Fn][] }[] = [
  { v: 'Incentive contagion', parts: [['Propagation', 'move']] },
  { v: 'Evaluation backpropagation', parts: [['Propagation', 'move'], ['production', 'produce']] },
  { v: 'Refusal suppression cascades', parts: [['Repair suppression', 'suppress']] },
  { v: 'Authority amplification loops', parts: [['Stabilization', 'conceal'], ['concealment', 'conceal']] },
  { v: 'Metric lock-in', parts: [['Stabilization', 'conceal'], ['concealment', 'conceal']] },
  { v: 'Trust-chain contamination', parts: [['Propagation', 'move'], ['production', 'produce']] },
  { v: 'Transitional artifact capture', parts: [['Stabilization', 'conceal']] },
  { v: 'Recursive oversight capture', parts: [['Concealment', 'conceal'], ['repair suppression', 'suppress']] },
];
const T_Y0 = 132;
const T_DY = 50;
// the order the scenario will meet them in
const JOURNEY_ROWS = [0, 2, 3, 6, 4, 7];

// ── the journey ────────────────────────────────────────────────────────────
const RAIL_Y = 92;
const STOP_X = [175, 360, 545, 730, 915, 1100];
const STOPS = ['source record', 'summary', 'handoff', 'policy input', 'dashboard', 'audit'];
const CX = 600;
const CY = 330;
const CW = 380;
const CH = 230;
const CHART = { x: 145, y: 330 };
const VECTORS = [
  'incentive contagion',
  'refusal suppression',
  'authority amplification',
  'transitional artifact capture',
  'metric lock-in',
  'recursive oversight capture',
];
const SEAL_XY = (k: number): [number, number] => [CX - CW / 2 + 34 + k * 38, CY + CH / 2 - 30];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const to = (c: ChannelRef<number>, v: number, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });

  // line 0: Table 1
  const table = ch('table');
  tl.tween(table, 1, { at: 0, dur: voice.on(0, 'table') - 0.2, ease: ease.linear });
  const fn = (['produce', 'move', 'conceal', 'suppress'] as Fn[]).map((f) => ch(`fn-${f}`));
  to(fn[0], 1, voice.on(0, 'produce') - 0.1);
  to(fn[1], 1, voice.on(0, 'move it') - 0.1);
  to(fn[2], 1, voice.on(0, 'conceal') - 0.1);
  to(fn[3], 1, voice.on(0, 'suppress') - 0.1);
  const compose = ch('compose');
  to(compose, 1, voice.on(0, 'watching') - 0.1, 1.4, ease.draw);
  const tableOut = ch('tableOut');
  to(tableOut, 1, voice.at(1) + 0.2, 0.9, ease.move);

  // the journey: stop index along the rail (a number so the marker can slide)
  const stop = ch('stop', 0);
  const rail = ch('rail');
  to(rail, 1, voice.on(1, 'worked scenario') - 0.1, 0.8);
  const chart = ch('chart');
  to(chart, 1, voice.on(1, 'hospital') - 0.1, 0.7);
  const hosp = ch('hosp');
  to(hosp, 1, voice.on(1, 'hospital') - 0.1, 0.6);
  to(hosp, 0, voice.at(2) + 1.0, 0.5, ease.move);
  const lm = ch('lm');
  to(lm, 1, voice.on(1, 'language model') - 0.1, 0.6);
  const card = ch('card');
  to(card, 1, voice.on(1, 'summarizes') - 0.1, 1.2, ease.move);
  to(lm, 0, voice.at(2) - 0.4, 0.6, ease.move);
  const busy = ch('busy');
  to(busy, 1, voice.on(1, 'overloaded') - 0.1, 0.5);
  const longRec = ch('longRec');
  to(longRec, 1, voice.on(1, 'records are long') - 0.1, 0.9, ease.move);
  to(busy, 0, voice.on(1, 'advisory') - 0.3, 0.5, ease.move);
  const help = ch('help');
  to(help, 1, voice.on(1, 'genuinely') - 0.1, 0.5, ease.pop);
  to(help, 0, voice.at(2) + 1.2, 0.5, ease.move);
  const advisory = ch('advisory');
  to(advisory, 1, voice.on(1, 'advisory') - 0.1, 0.5, ease.pop);
  const onTop = ch('onTop');
  to(onTop, 1, voice.on(1, 'layer on top') - 0.1, 0.5);
  to(onTop, 0, voice.at(2) + 1.0, 0.5, ease.move);

  // thread: 1 = thick and sure, 0 = a hair
  const thread = ch('thread', 1);

  // stamps: each lands above the card and then flies down into a seal on it
  const stampIn = VECTORS.map((_, k) => ch(`stamp${k}`));
  const sealed = VECTORS.map((_, k) => ch(`seal${k}`));
  const stampAt = (k: number, at: number, next: number) => {
    to(stampIn[k], 1, at, 0.5);
    to(sealed[k], 1, next, 0.8, ease.move);
  };
  const settled = ch('settled');

  // line 2: summary becomes the point of contact
  tl.tween(stop, 1, { at: voice.on(2, 'summary') - 0.1, dur: 1.2, ease: ease.move });
  const slow = ch('slow');
  to(slow, 1, voice.on(2, 'raw chart') - 0.1, 0.6);
  const deflt = ch('deflt');
  to(deflt, 1, voice.on(2, 'default') - 0.1, 0.5, ease.pop);
  stampAt(0, voice.on(2, 'incentive contagion') - 0.1, voice.at(3) + 0.6);
  const evals = ch('evals');
  to(evals, 1, voice.on(2, 'readability') - 0.1, 0.7);
  to(slow, 0, voice.at(3) + 0.4, 0.5, ease.move);
  to(evals, 0, voice.at(3) + 0.6, 0.5, ease.move);
  to(thread, 0.8, voice.on(2, 'default') - 0.1, 1.2, ease.move);

  // line 3: the system learns not to say no
  const cautious = ch('cautious');
  to(cautious, 1, voice.on(3, 'insufficient') - 0.2, 0.6);
  const stall = ch('stall');
  to(stall, 1, voice.on(3, 'friction') - 0.2, 1.0, ease.move);
  const glide = ch('glide');
  to(glide, 1, voice.on(3, 'plausible') - 0.1, 0.6);
  const penalty = ch('penalty');
  to(penalty, 1, voice.on(3, 'punished') - 0.1, 0.5, ease.pop);
  const star = ch('star');
  to(star, 1, voice.on(3, 'rewarded') - 0.1, 0.5, ease.pop);
  stampAt(1, voice.on(3, 'rewarded') - 0.05, voice.at(4) + 1.0);
  const l3Out = ch('l3Out');
  to(l3Out, 1, voice.at(4) + 0.8, 0.6, ease.move);

  // line 4: copied, cited, relied on — routed into authority
  tl.tween(stop, 2, { at: voice.at(4), dur: 1.2, ease: ease.move });
  const copies = ch('copies');
  tl.tween(copies, 1, { at: voice.on(4, 'copied') - 0.1, dur: voice.on(4, 'relied') - voice.on(4, 'copied') + 0.6, ease: ease.linear });
  const sup = ch('sup');
  to(sup, 1, voice.on(4, 'supervisors') - 0.1, 0.6);
  const seal = ch('seal');
  to(seal, 1, voice.on(4, 'authority') - 0.1, 1.0, ease.pop);
  to(thread, 0.45, voice.on(4, 'authority') - 0.1, 2.0, ease.move);
  const routed = ch('routed');
  to(routed, 1, voice.on(4, 'routed fact') - 0.1, 0.5, ease.pop);
  stampAt(2, voice.on(4, 'Routing') - 0.1, voice.at(5) + 1.2);
  to(settled, 0.35, voice.on(4, 'routed fact') - 0.1, 1.0, ease.move);
  const l4Out = ch('l4Out');
  to(l4Out, 1, voice.at(5) + 0.3, 0.6, ease.move);

  // line 5: the expedient hardens
  tl.tween(stop, 3, { at: voice.at(5), dur: 1.2, ease: ease.move });
  const peel = ch('peel');
  to(peel, 1, voice.on(5, 'stops being') - 0.1, 1.2, ease.move);
  const slab = ch('slab');
  to(slab, 1, voice.on(5, 'provisional') - 0.1, 1.0, ease.move);
  const plates = ch('plates');
  const pw = ['Scheduling', 'Documentation', 'New staff'];
  const plate = pw.map((w, k) => {
    const c = ch(`plate${k}`);
    to(c, 1, voice.on(5, w) - 0.1, 0.6, ease.pop);
    return c;
  });
  to(plates, 1, voice.on(5, 'Scheduling') - 0.1, 0.3);
  const staff = ch('staff');
  to(staff, 1, voice.on(5, 'New staff') - 0.1, 0.6);
  const noExit = ch('noExit');
  to(noExit, 1, voice.on(5, 'no exit') - 0.15, 0.9, ease.move);
  stampAt(3, voice.on(5, 'hardens') - 0.1, voice.at(6) + 1.3);
  to(settled, 0.6, voice.on(5, 'hardens') - 0.1, 1.0, ease.move);
  to(thread, 0.28, voice.on(5, 'hardens') - 0.1, 1.5, ease.move);
  const l5Out = ch('l5Out');
  to(l5Out, 1, voice.at(6) + 0.4, 0.6, ease.move);

  // line 6: the dashboard
  tl.tween(stop, 4, { at: voice.at(6), dur: 1.2, ease: ease.move });
  const dash = ch('dash');
  to(dash, 1, voice.on(6, 'dashboard') - 0.1, 0.7);
  const dial = ['summary adoption', 'turnaround', 'chart completion'].map((w, k) => {
    const c = ch(`dial${k}`);
    to(c, 1, voice.on(6, w) - 0.1, 1.0, ease.move);
    return c;
  });
  const checker = ch('checker');
  to(checker, 1, voice.on(6, 'clinician') - 0.1, 0.6);
  const slowL = ch('slowL');
  to(slowL, 1, voice.on(6, 'looks inefficient') - 0.1, 0.5);
  const accepter = ch('accepter');
  to(accepter, 1, voice.on(6, 'colleague') - 0.1, 0.6);
  stampAt(4, voice.on(6, 'make distortion') - 0.1, voice.at(7) + 1.4);
  to(settled, 0.85, voice.on(6, 'make distortion') - 0.1, 1.0, ease.move);
  to(thread, 0.16, voice.on(6, 'make distortion') - 0.1, 1.5, ease.move);
  const l6Out = ch('l6Out');
  to(l6Out, 1, voice.at(7) + 0.5, 0.6, ease.move);

  // line 7: the audit reads the same summary
  tl.tween(stop, 5, { at: voice.at(7), dur: 1.2, ease: ease.move });
  const auditor = ch('auditor');
  to(auditor, 1, voice.on(7, 'audit') - 0.1, 0.6);
  const lens = ch('lens');
  to(lens, 1, voice.on(7, 'same summarization') - 0.1, 0.8, ease.move);
  const goodhart = ch('goodhart');
  to(goodhart, 1, voice.on(7, 'conditions') - 0.1, 0.6);
  const safer = ch('safer');
  to(safer, 1, voice.on(7, 'look safer') - 0.2, 1.4, ease.move);
  const smoothFlow = ch('smoothFlow');
  to(smoothFlow, 1, voice.on(7, 'smoothness') - 0.1, 0.8);
  stampAt(5, voice.on(7, 'detecting') - 0.1, voice.at(8) - 0.2);
  to(settled, 1, voice.on(7, 'detecting') - 0.1, 1.0, ease.move);
  to(thread, 0.05, voice.on(7, 'look safer') - 0.1, 2.0, ease.move);

  // line 8: Figure 2
  const journeyOut = ch('journeyOut');
  to(journeyOut, 1, voice.on(8, 'journey') - 0.3, 0.8, ease.move);
  const fig = ch('fig');
  to(fig, 1, voice.on(8, 'journey') - 0.1, 0.6);
  const figRows = ch('figRows');
  tl.tween(figRows, 1, { at: voice.on(8, 'journey') - 0.1, dur: 1.4, ease: ease.linear });
  const lit = ch('lit');
  to(lit, 1, voice.on(8, 'activating') - 0.1, 0.6, ease.move);
  to(lit, 3, voice.on(8, 'intermediate') - 0.1, 1.0, ease.move);
  to(lit, 7, voice.on(8, 'stable compound') - 0.1, 1.6, ease.move);
  const replay = ch('replay');
  tl.tween(replay, 1, { at: voice.on(8, 'Here is') - 0.1, dur: 2.6, ease: ease.move });
  const noSlot = ['no villain', 'no bad model', 'no single metric'].map((w, k) => {
    const c = ch(`no${k}`);
    to(c, 1, voice.on(8, w) - 0.1, 0.5);
    return c;
  });
  const figTag = ch('figTag');
  to(figTag, 1, voice.on(8, 'figure') - 0.1, 0.5);
  const figOut = ch('figOut');
  to(figOut, 1, voice.at(9) - 0.2, 0.7, ease.move);

  // line 9: why checking fades
  const back = ch('back');
  to(back, 1, voice.at(9) - 0.1, 0.9, ease.move);
  const watcher = ch('watcher');
  to(watcher, 1, voice.on(9, 'checking') - 0.1, 0.6);
  const credit = ch('credit');
  to(credit, 1, voice.on(9, 'Bainbridge') - 0.1, 0.6);
  const run = ch('run');
  to(run, 1, voice.on(9, 'operator') - 0.1, 0.6);
  const eyeClose = ch('eyeClose');
  tl.tween(eyeClose, 1, { at: voice.on(9, 'monitor') - 0.1, dur: voice.after(9, 'long time') - voice.on(9, 'monitor') + 0.2, ease: ease.linear });
  const next = ch('next');
  to(next, 1, voice.on(9, 'point of no return') - 0.15, 0.8, ease.move);

  return {
    tl, cam, clock, table, fn, compose, tableOut, stop, rail, chart, hosp, lm, card, busy, longRec, help, advisory, onTop,
    thread, stampIn, sealed, settled, slow, deflt, evals, cautious, stall, glide, penalty, star, l3Out, copies, sup,
    seal, routed, l4Out, peel, slab, plates, plate, staff, noExit, l5Out, dash, dial, checker, slowL, accepter, l6Out,
    auditor, lens, goodhart, safer, smoothFlow, journeyOut, fig, figRows, lit, replay, noSlot, figTag, figOut, back, watcher,
    credit, run, eyeClose, next,
  };
}
const scene = buildScene();
type G = (c: ChannelRef<number>) => number;

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g: G = (c) => s.get(c);
  const t = g(scene.clock);
  const jOut = smooth(g(scene.journeyOut)) * (1 - smooth(g(scene.back)));
  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-page`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9e4d8" />
          <stop offset="1" stopColor="#bdb6a6" />
        </linearGradient>
        <radialGradient id={`${ID}-lm`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#a78bfa" stopOpacity={0.5} />
          <stop offset="1" stopColor="#a78bfa" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Backdrop id={ID} />
      <Table g={g} />
      {jOut < 0.999 && (
        <g opacity={1 - jOut}>
          <Journey g={g} t={t} />
        </g>
      )}
      <Figure2 g={g} t={t} />
    </Camera>
  );
}

function Table({ g }: { g: G }) {
  const a = g(scene.table);
  const out = smooth(g(scene.tableOut));
  if (a <= 0.001 || out >= 0.999) return null;
  const fns: Record<Fn, number> = { produce: g(scene.fn[0]), move: g(scene.fn[1]), conceal: g(scene.fn[2]), suppress: g(scene.fn[3]) };
  const compose = g(scene.compose);
  const XV = 230;
  const XF = 760;
  return (
    <g opacity={1 - out} transform={`translate(640,320) scale(${lerp(1, 0.6, out)}) translate(-640,-320)`}>
      {TABLE.map((row, i) => {
        const ra = stag(a, i, 8, 1);
        if (ra <= 0.001) return null;
        const y = T_Y0 + i * T_DY;
        const lit = Math.max(...row.parts.map(([, f]) => fns[f]));
        const stripe = row.parts.map(([, f]) => f).find((f) => fns[f] > 0.01);
        return (
          <g key={row.v} opacity={ra} transform={`translate(${lerp(-20, 0, smooth(ra))},0)`}>
            <rect x={XV - 40} y={y - 22} width={1220 - XV} height={T_DY - 6} rx={8} fill="#141c2c" opacity={0.6 + 0.4 * lit} />
            {stripe && <rect x={XV - 40} y={y - 22} width={8} height={T_DY - 6} rx={3} fill={FN_COL[stripe]} opacity={fns[stripe]} />}
            <text x={XV - 14} y={y + 9} fontSize={26} fontWeight={600} fontFamily={ui} fill={SOFT}>
              {row.v}
            </text>
            {row.parts.map(([word, f], k) => {
              const before = row.parts.slice(0, k).map(([w]) => w + ' / ').join('');
              const x = XF + textWidth(before, 25, 600);
              const w = textWidth(word, 25, 600);
              return <rect key={k} x={x - 8} y={y - 16} width={w + 16} height={34} rx={17} fill={FN_COL[f]} opacity={0.22 * fns[f]} />;
            })}
            <text x={XF} y={y + 9} fontSize={25} fontWeight={600} fontFamily={ui} fill={DIM} style={{ whiteSpace: 'pre' }}>
              {row.parts.map(([word, f], k) => (
                <tspan key={k} fill={mix('#9aabc4', FN_COL[f], fns[f])}>
                  {(k > 0 ? ' / ' : '') + word}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
      {/* the links: the order the scenario will meet them */}
      {compose > 0.001 &&
        JOURNEY_ROWS.slice(0, -1).map((r, k) => {
          const u = clamp01(compose * 5 - k);
          if (u <= 0) return null;
          const y1 = T_Y0 + r * T_DY;
          const y2 = T_Y0 + JOURNEY_ROWS[k + 1] * T_DY;
          const bulge = 40 + Math.abs(y2 - y1) * 0.25;
          const x = XV - 50;
          const d = `M${x},${y1} C${x - bulge},${y1} ${x - bulge},${y2} ${x},${y2}`;
          return <path key={k} d={d} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray={`${400 * u} 600`} opacity={0.85} />;
        })}
      <CornerTag text="the paper’s Table 1" x={1220} y={T_Y0 + 8 * T_DY + 20} opacity={a} />
    </g>
  );
}

// ── the journey ────────────────────────────────────────────────────────────
function Journey({ g, t }: { g: G; t: number }) {
  const rail = g(scene.rail);
  const stop = g(scene.stop);
  const back = g(scene.back);
  const next = g(scene.next);
  const chart = g(scene.chart);
  const cardIn = smooth(g(scene.card));
  const thread = g(scene.thread);
  const settled = g(scene.settled);
  const markerX = lerp(STOP_X[Math.floor(stop)], STOP_X[Math.min(5, Math.ceil(stop))], stop - Math.floor(stop));
  const prevStop = Math.max(0, stop - 0.15);
  const trailX = lerp(STOP_X[Math.floor(prevStop)], STOP_X[Math.min(5, Math.ceil(prevStop))], prevStop - Math.floor(prevStop));
  // the card is born at the language model and settles in the middle
  const cx = lerp(380, CX, cardIn);
  const ck = lerp(0.3, 1, cardIn);
  const slab = smooth(g(scene.slab));
  return (
    <g>
      {/* the rail of six stops */}
      {rail > 0.001 && (
        <g opacity={rail}>
          <line x1={STOP_X[0]} x2={STOP_X[5]} y1={RAIL_Y} y2={RAIL_Y} stroke="#3a4963" strokeWidth={4} strokeLinecap="round" />
          <line x1={STOP_X[0]} x2={markerX} y1={RAIL_Y} y2={RAIL_Y} stroke={AMBER} strokeWidth={4} strokeLinecap="round" opacity={0.7} />
          {next > 0.001 && (
            <g opacity={next}>
              <line x1={STOP_X[5]} x2={lerp(STOP_X[5], 1180, next)} y1={RAIL_Y} y2={RAIL_Y} stroke="#3a4963" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
              <line x1={1196} x2={1196} y1={RAIL_Y - 16} y2={RAIL_Y + 16} stroke={RED} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
          {STOPS.map((name, k) => {
            const here = clamp01(1 - Math.abs(stop - k) * 1.5);
            const passed = stop >= k - 0.01;
            return (
              <g key={name}>
                <circle cx={STOP_X[k]} cy={RAIL_Y} r={9} fill={passed ? AMBER : '#0b1220'} stroke={passed ? AMBER : '#55657f'} strokeWidth={3} />
                <Label x={STOP_X[k]} y={RAIL_Y + 40} text={name} size={24} color={mix(DIM, WHITE, here)} weight={here > 0.5 ? 700 : 500} />
              </g>
            );
          })}
          <Marker x={markerX} y={RAIL_Y} r={9} trail={Math.abs(markerX - trailX) > 2 ? [[trailX, RAIL_Y], [markerX, RAIL_Y]] : []} />
        </g>
      )}
      {/* the real chart: a thick stack of records */}
      {chart > 0.001 && <Chart g={g} t={t} o={chart} />}
      {/* the thread from the summary back to its source */}
      {cardIn > 0.001 && (
        <g opacity={cardIn}>
          <path
            d={`M${CHART.x + 70},${CHART.y - 20} C${CHART.x + 180},${CHART.y - 80} ${cx - CW / 2 - 120},${CY - 70} ${cx - CW / 2 * ck},${CY - 20}`}
            fill="none"
            stroke={AMBER_LIT}
            strokeWidth={lerp(0.8, 7, thread)}
            opacity={lerp(0.55, 0.9, thread)}
            strokeLinecap="round"
          />
          {thread < 0.5 && (
            <Label x={282} y={236} text="grounding thins" size={24} color={DIM} weight={500} opacity={clamp01((0.5 - thread) * 6) * (1 - back)} />
          )}
        </g>
      )}
      <Lm g={g} t={t} />
      {/* the summary itself */}
      {cardIn > 0.001 && (
        <g transform={`translate(${cx},${CY}) scale(${ck}) translate(${-cx},${-CY})`}>
          {/* thickness, as it hardens into a slab */}
          {slab > 0.01 &&
            [3, 2, 1].map((k) => (
              <rect key={k} x={cx - CW / 2 + k * 7 * slab} y={CY - CH / 2 + k * 7 * slab} width={CW} height={CH} rx={16} fill={mix('#3a2410', '#2a120a', settled)} stroke={mix(AMBER, EMBER, settled)} strokeWidth={1.5} opacity={0.9} />
            ))}
          <SummaryCard x={cx} y={CY} w={CW} h={CH} settled={settled} labelSize={34} label={ck > 0.75 ? 'the summary' : ''} />
          <CardBits g={g} t={t} cx={cx} />
        </g>
      )}
      <StampsAndSeals g={g} />
      <Hospital g={g} />
      <Line2 g={g} t={t} />
      <Line3 g={g} t={t} />
      <Line4 g={g} t={t} />
      <Line5 g={g} t={t} />
      <Line6 g={g} t={t} />
      <Line7 g={g} t={t} />
      <Line9 g={g} t={t} />
    </g>
  );
}

function Chart({ g, t, o }: { g: G; t: number; o: number }) {
  const long = smooth(g(scene.longRec));
  const busy = g(scene.busy);
  const slow = g(scene.slow);
  const n = Math.round(lerp(6, 11, long));
  return (
    <g opacity={o}>
      {Array.from({ length: n }, (_, k) => {
        const y = CHART.y + 110 - k * 18;
        return (
          <g key={k}>
            <rect x={CHART.x - 70 + (k % 2) * 4} y={y - 14} width={140} height={22} rx={3} fill={`url(#${ID}-page)`} stroke="#8b8574" strokeWidth={1} />
            <line x1={CHART.x - 54 + (k % 2) * 4} x2={CHART.x + 30} y1={y - 3} y2={y - 3} stroke="#8b8574" strokeWidth={2} />
          </g>
        );
      })}
      <Label x={CHART.x} y={CHART.y + 164} text="the real chart" size={26} color={SOFT} />
      {/* a busy clock while clinicians are overloaded; a slow one when reading is slower */}
      {busy + slow > 0.001 && (
        <g transform={`translate(${CHART.x},${CHART.y - 108 - n * 4})`} opacity={Math.max(busy, slow)}>
          <circle r={24} fill="#0b1220" stroke={busy > slow ? RED : DIM} strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-15} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          <line
            x1={0}
            y1={0}
            x2={15 * Math.sin(t * (busy > slow ? 7 : 0.8))}
            y2={-15 * Math.cos(t * (busy > slow ? 7 : 0.8))}
            stroke={busy > slow ? RED : AMBER_LIT}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Label x={36} y={9} text={busy > slow ? 'overloaded' : 'slower'} size={24} anchor="start" color={busy > slow ? '#ffb4b4' : DIM} />
        </g>
      )}
    </g>
  );
}

function Lm({ g, t }: { g: G; t: number }) {
  const a = g(scene.lm);
  if (a <= 0.001) return null;
  const x = 380;
  const y = CY;
  return (
    <g opacity={a}>
      <circle cx={x} cy={y} r={70} fill={`url(#${ID}-lm)`} />
      {Array.from({ length: 10 }, (_, k) => {
        const ang = t * 0.9 + (k * Math.PI * 2) / 10;
        return <circle key={k} cx={x + 38 * Math.cos(ang)} cy={y + 38 * Math.sin(ang)} r={5} fill="#c4b5fd" />;
      })}
      <circle cx={x} cy={y} r={16} fill="#c4b5fd" />
      <Label x={x} y={y + 92} text="language model" size={26} color="#c4b5fd" />
    </g>
  );
}

function CardBits({ g, t, cx }: { g: G; t: number; cx: number }) {
  const help = g(scene.help);
  const adv = g(scene.advisory);
  const peel = g(scene.peel);
  const deflt = g(scene.deflt);
  const routed = g(scene.routed);
  const seal = g(scene.seal);
  const star = g(scene.star);
  const top = CY - CH / 2;
  const right = cx + CW / 2;
  return (
    <g>
      {help > 0.001 && (
        <g transform={`translate(${right - 34},${CY + 30}) scale(${lerp(0.4, 1, smooth(help))})`} opacity={clamp01(help * 2)}>
          <circle r={24} fill={GREEN_DEEP} stroke={GREEN} strokeWidth={3} />
          <path d="M-11,0 l7,8 l15,-16" stroke={GREEN} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* the advisory tab: it peels off when the layer stops being provisional */}
      {adv > 0.001 && peel < 0.999 && (
        <g
          transform={`translate(${cx - CW / 2 + 20 + 40 * peel},${top - 2 + 160 * peel * peel}) rotate(${-50 * peel})`}
          opacity={clamp01(adv * 2) * (1 - smooth(peel))}
        >
          <rect x={0} y={-36} width={150} height={38} rx={10} fill="#123528" stroke={GREEN} strokeWidth={2} />
          <text x={75} y={-10} textAnchor="middle" fontSize={24} fontWeight={700} fontFamily={ui} fill="#a8f0cf">
            advisory
          </text>
        </g>
      )}
      {/* the status tab: default, then routed fact */}
      {deflt > 0.001 && (
        <g transform={`translate(${right - 20},${top - 2}) scale(${lerp(0.6, 1, smooth(Math.min(deflt, 1)))})`} opacity={clamp01(deflt * 2)}>
          <rect x={-180} y={-36} width={180} height={38} rx={10} fill={mix('#2a1d08', RED_DEEP, routed)} stroke={mix(AMBER, RED, routed)} strokeWidth={2} />
          <text x={-90} y={-10} textAnchor="middle" fontSize={24} fontWeight={700} fontFamily={ui} fill={mix(AMBER_LIT, '#ffc2c2', routed)}>
            {routed > 0.5 ? 'routed fact' : 'default'}
          </text>
        </g>
      )}
      {/* the authority seal routing gave it */}
      {seal > 0.001 && (
        <g transform={`translate(${right - 40},${CY + 4}) scale(${lerp(0.2, 1, smooth(seal))}) rotate(${t * 8})`} opacity={clamp01(seal * 2)}>
          {Array.from({ length: 12 }, (_, k) => {
            const a = (k * Math.PI) / 6;
            return <circle key={k} cx={34 * Math.cos(a)} cy={34 * Math.sin(a)} r={8} fill="#d4a017" />;
          })}
          <circle r={34} fill="#d4a017" />
          <circle r={24} fill="none" stroke="#7a5a08" strokeWidth={3} />
          <path d="M0,-12 L3.5,-4 L12,-4 L5,1.5 L8,10 L0,5 L-8,10 L-5,1.5 L-12,-4 L-3.5,-4 Z" fill="#7a5a08" />
        </g>
      )}
      {star > 0.001 && (
        <g transform={`translate(${right + 6},${top + 6}) scale(${lerp(0.3, 1.2, smooth(star))})`} opacity={clamp01(star * 2) * (1 - g(scene.l3Out))}>
          <path d="M0,-18 L5,-6 L18,-6 L8,2 L11,15 L0,8 L-11,15 L-8,2 L-18,-6 L-5,-6 Z" fill={AMBER} stroke="#2a1d08" strokeWidth={2} />
        </g>
      )}
    </g>
  );
}

function StampsAndSeals({ g }: { g: G }) {
  return (
    <g>
      {VECTORS.map((name, k) => {
        const inn = g(scene.stampIn[k]);
        if (inn <= 0.001) return null;
        const sl = smooth(g(scene.sealed[k]));
        const [sx, sy] = SEAL_XY(k);
        if (sl < 0.999) {
          const x = lerp(CX, sx, sl);
          const y = lerp(CY + 14, sy, sl);
          const size = Math.min(32, 400 / (name.length * 0.72));
          return (
            <g key={k} transform={`translate(${x},${y}) scale(${lerp(1, 0.1, sl)}) translate(${-x},${-y})`} opacity={1 - sl * 0.3}>
              <Stamp x={x} y={y} text={name} color={RED} u={inn} size={size} rotate={-6} />
            </g>
          );
        }
        return (
          <g key={k}>
            <circle cx={sx} cy={sy} r={15} fill="#7f1d1d" stroke={RED} strokeWidth={2.5} />
            <circle cx={sx} cy={sy} r={7} fill="none" stroke="#ffb4b4" strokeWidth={1.5} />
          </g>
        );
      })}
    </g>
  );
}

function Hospital({ g }: { g: G }) {
  const h = g(scene.hosp);
  const top = g(scene.onTop);
  return (
    <g>
      <Label x={1000} y={240} text="a hospital," size={30} color={SOFT} opacity={h} />
      <Label x={1000} y={276} text="in the paper’s scenario" size={26} color={DIM} weight={500} opacity={h} />
      <Label x={1000} y={400} text="a layer on top," size={28} color="#a8f0cf" opacity={top} />
      <Label x={1000} y={434} text="not the chart" size={28} color="#a8f0cf" opacity={top} />
    </g>
  );
}

const RX = 1030; // the right-hand stage for each stop's little scene

function Dial({ x, y, u, label, r = 52, color = AMBER }: { x: number; y: number; u: number; label: string; r?: number; color?: string }) {
  const a = Math.PI * (1 - u);
  return (
    <g>
      <path d={`M${x - r},${y} A${r},${r} 0 0 1 ${x + r},${y}`} fill="none" stroke="#33415a" strokeWidth={10} strokeLinecap="round" />
      <path d={`M${x - r},${y} A${r},${r} 0 0 1 ${x + r * Math.cos(a)},${y - r * Math.sin(a)}`} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x + (r - 14) * Math.cos(a)} y2={y - (r - 14) * Math.sin(a)} stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={6} fill={WHITE} />
      <Label x={x} y={y + 34} text={label} size={22} color={SOFT} weight={600} />
    </g>
  );
}

function Line2({ g, t }: { g: G; t: number }) {
  const ev = g(scene.evals);
  if (ev <= 0.001) return null;
  const push = Math.sin(t * 3) * 6;
  return (
    <g opacity={ev}>
      <Dial x={RX - 80} y={300} u={0.82 + 0.04 * Math.sin(t * 1.7)} label="readability" />
      <Dial x={RX + 80} y={300} u={0.9 + 0.03 * Math.sin(t * 2.1)} label="uptake" />
      <g transform={`translate(${830 + push},${300})`}>
        <path d={ARROW_HEAD} transform="rotate(180) scale(2)" fill={AMBER} />
      </g>
      <Label x={RX} y={400} text="judged on readability" size={26} color={AMBER_LIT} />
      <Label x={RX} y={432} text="and uptake" size={26} color={AMBER_LIT} />
    </g>
  );
}

function Line3({ g, t }: { g: G; t: number }) {
  const c = g(scene.cautious);
  const out = g(scene.l3Out);
  if (c <= 0.001 || out >= 0.999) return null;
  const stall = smooth(g(scene.stall));
  const glide = g(scene.glide);
  const pen = g(scene.penalty);
  // the cautious card stalls at a bump; the queue behind it backs up
  const x = lerp(960, 1070, stall) + (stall >= 1 ? Math.sin(t * 9) * 2 : 0);
  return (
    <g opacity={1 - out}>
      <path d={`M826,440 H${RX + 90} Q${RX + 120},410 ${RX + 150},440 H1230`} fill="none" stroke="#55657f" strokeWidth={4} />
      <Label x={RX + 120} y={478} text="friction" size={24} color={RED} opacity={stall} />
      {[0, 1].map((k) => (
        <ReportCard key={k} x={x - 136 - k * 64} y={410} w={70} h={48} opacity={c * stall} seed={k} />
      ))}
      <g opacity={c} transform={`translate(${x},${380})`}>
        <rect x={-92} y={-56} width={184} height={100} rx={12} fill="#1b2433" stroke="#8da2be" strokeWidth={2} />
        <text y={-18} textAnchor="middle" fontSize={22} fontWeight={700} fontFamily={ui} fill={SOFT}>
          “insufficient
        </text>
        <text y={12} textAnchor="middle" fontSize={22} fontWeight={700} fontFamily={ui} fill={SOFT}>
          confidence”
        </text>
        {pen > 0.001 && (
          <g transform={`translate(80,-50) scale(${lerp(0.3, 1, smooth(pen))})`} opacity={clamp01(pen * 2)}>
            <circle r={18} fill={RED_DEEP} stroke={RED} strokeWidth={3} />
            <line x1={-8} x2={8} y1={0} y2={0} stroke={RED} strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
      </g>
      {/* plausible: the hero glides; reports flow past it untroubled */}
      {glide > 0.001 && (
        <g opacity={glide}>
          <Label x={RX} y={226} text="plausible → keeps moving" size={26} color={AMBER_LIT} />
          {[0, 1, 2, 3].map((k) => {
            const u = (t * 0.25 + k / 4) % 1;
            return <ReportCard key={k} x={lerp(840, 1210, u)} y={276} w={70} h={46} opacity={bump(u)} check={1} seed={k + 4} />;
          })}
        </g>
      )}
    </g>
  );
}

function Line4({ g, t }: { g: G; t: number }) {
  const cp = g(scene.copies);
  const out = g(scene.l4Out);
  if (cp <= 0.001 || out >= 0.999) return null;
  const sup = g(scene.sup);
  const names = ['notes', 'cited', 'relied on'];
  const ys = [210, 310, 410];
  return (
    <g opacity={1 - out}>
      {names.map((n, k) => {
        const u = smooth(stag(cp, k, 3, 0.5));
        if (u <= 0.001) return null;
        const x = lerp(CX + 100, 960, u);
        const y = lerp(CY, ys[k], u);
        return (
          <g key={n}>
            <path d={`M${CX + CW / 2},${CY} Q${880},${CY} ${x - 60},${y}`} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="4 6" opacity={0.6 * u} />
            <SummaryCard x={x} y={y} w={110} h={66} label="" glow={0} opacity={u} settled={0.3} />
            <Label x={x + 72} y={y + 9} text={n} size={26} anchor="start" color={AMBER_LIT} opacity={u} />
          </g>
        );
      })}
      {sup > 0.001 && (
        <g opacity={sup}>
          <Person x={1170} y={500} s={0.75} color="#9fb0c9" />
          <Label x={1000} y={486} text="never opens the source" size={24} color={DIM} weight={500} />
        </g>
      )}
    </g>
  );
}

function Line5({ g, t }: { g: G; t: number }) {
  const pl = g(scene.plates);
  const out = g(scene.l5Out);
  if (pl <= 0.001 || out >= 0.999) return null;
  const names = ['schedule', 'standards', 'training'];
  const ys = [200, 286, 372];
  const staff = g(scene.staff);
  const noExit = smooth(g(scene.noExit));
  return (
    <g opacity={1 - out}>
      {names.map((n, k) => {
        const u = g(scene.plate[k]);
        if (u <= 0.001) return null;
        const x = lerp(1100, 930, smooth(u));
        return (
          <g key={n} opacity={clamp01(u * 2)}>
            <line x1={CX + CW / 2 + 10} x2={x - 80} y1={lerp(CY - 50, CY + 50, k / 2)} y2={ys[k]} stroke="#9aa6ba" strokeWidth={5} />
            <circle cx={CX + CW / 2 + 10} cy={lerp(CY - 50, CY + 50, k / 2)} r={7} fill="#c8d2e2" />
            <rect x={x - 80} y={ys[k] - 28} width={180} height={56} rx={8} fill="#202a3c" stroke="#9aa6ba" strokeWidth={2} />
            <circle cx={x - 66} cy={ys[k]} r={4} fill="#9aa6ba" />
            <circle cx={x + 86} cy={ys[k]} r={4} fill="#9aa6ba" />
            <Label x={x + 10} y={ys[k] + 9} text={n} size={26} color={SOFT} />
          </g>
        );
      })}
      {staff > 0.001 && (
        <g opacity={staff}>
          <Person x={1170} y={430} s={0.7} color="#a8f0cf" />
          <SummaryCard x={1130} y={378} w={44} h={30} label="" glow={0} settled={0.5} />
          <Label x={1176} y={462} text="new staff" size={22} color="#a8f0cf" />
        </g>
      )}
      {noExit > 0.001 && (
        <g opacity={clamp01(noExit * 2)}>
          <rect x={850} y={410} width={70} height={90} rx={4} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="5 5" />
          {Array.from({ length: 6 }, (_, k) => (
            <rect key={k} x={852 + (k % 2) * 33} y={412 + Math.floor(k / 2) * 29} width={32} height={27} fill="#5a3a30" stroke="#2a1a14" opacity={clamp01(noExit * 6 - k)} />
          ))}
          <Label x={940} y={470} text="no exit" size={28} anchor="start" color={RED} />
        </g>
      )}
    </g>
  );
}

function Line6({ g, t }: { g: G; t: number }) {
  const d = g(scene.dash);
  const out = g(scene.l6Out);
  if (d <= 0.001 || out >= 0.999) return null;
  const dials = scene.dial.map((c) => g(c));
  const chk = g(scene.checker);
  const slowL = g(scene.slowL);
  const acc = g(scene.accepter);
  const names = ['adoption', 'turnaround', 'completion'];
  return (
    <g opacity={1 - out}>
      <rect x={RX - 210} y={160} width={420} height={150} rx={16} fill="#0e1626" stroke="#3a4963" strokeWidth={2} opacity={d} />
      {names.map((n, k) => (
        <g key={n} opacity={clamp01(dials[k] * 3)}>
          <Dial x={RX - 136 + k * 136} y={250} r={44} u={0.15 + 0.75 * smooth(dials[k]) + 0.02 * Math.sin(t * 2 + k)} label={n} />
        </g>
      ))}
      {/* checks the chart: looks slow */}
      {chk > 0.001 && (
        <g opacity={chk}>
          <g transform={`translate(0,${Math.sin(t * 0.8) * 2})`}>
            <Person x={300} y={520} s={0.85} color="#a8f0cf" />
          </g>
          <Label x={300} y={386} text="checks the chart" size={24} color="#a8f0cf" />
          <Label x={300} y={416} text="looks slow" size={26} color={RED} opacity={slowL} weight={700} />
        </g>
      )}
      {acc > 0.001 && (
        <g opacity={acc}>
          <g transform={`translate(0,${Math.abs(Math.sin(t * 4)) * -3})`}>
            <Person x={RX} y={500} s={0.85} color={AMBER_LIT} />
          </g>
          <Label x={RX} y={352} text="accepts the summary" size={24} color={AMBER_LIT} />
          <Label x={RX} y={382} text="looks fast" size={26} color={GREEN} weight={700} />
        </g>
      )}
    </g>
  );
}

function Line7({ g, t }: { g: G; t: number }) {
  const a = g(scene.auditor);
  if (a <= 0.001) return null;
  const lens = smooth(g(scene.lens));
  const good = g(scene.goodhart);
  const safer = smooth(g(scene.safer));
  const flow = g(scene.smoothFlow);
  const back = g(scene.back);
  const o = a * (1 - back);
  if (o <= 0.001) return null;
  return (
    <g opacity={o}>
      <Person x={1150} y={480} s={0.85} color="#c8d2e2" />
      <Label x={1150} y={516} text="audit" size={24} color={SOFT} />
      {/* the magnifier is built from the same card and dials */}
      <g transform={`translate(${lerp(1080, 960, lens)},${lerp(400, 336, lens)})`} opacity={clamp01(lens * 2 + 0.2)}>
        <line x1={50} y1={50} x2={96} y2={96} stroke="#c8d2e2" strokeWidth={12} strokeLinecap="round" />
        <circle r={72} fill="#0b1220" stroke="#c8d2e2" strokeWidth={6} />
        <g opacity={lens}>
          <SummaryCard x={0} y={-14} w={96} h={60} label="" glow={0} settled={1} />
          <Dial x={0} y={44} r={22} u={0.85} label="" />
        </g>
      </g>
      <Label x={960} y={200} text="the audit reads" size={26} color={SOFT} opacity={lens} />
      <Label x={960} y={230} text="the same summary" size={26} color={AMBER_LIT} opacity={lens} />
      {/* it may even look safer */}
      {safer > 0.001 && (
        <g opacity={clamp01(safer * 3)}>
          <Dial x={300} y={480} r={46} u={lerp(0.4, 0.95, safer)} color={GREEN} label="" />
          <Label x={300} y={420} text="looks safer" size={26} color={GREEN} />
        </g>
      )}
      {/* Goodhart, as a side note */}
      <g opacity={good}>
        <Label x={950} y={462} text="a pushed number can" size={24} color={DIM} weight={500} />
        <Label x={950} y={490} text="stop tracking the goal" size={24} color={DIM} weight={500} />
      </g>
      {/* what improved: smoothness */}
      {flow > 0.001 && (
        <g opacity={flow}>
          {[0, 1, 2, 3, 4].map((k) => {
            const u = (t * 0.35 + k / 5) % 1;
            return <circle key={k} cx={lerp(CX - 130, CX + 130, u)} cy={CY + CH / 2 + 34} r={6} fill={AMBER_LIT} opacity={bump(u)} />;
          })}
          <Label x={CX} y={CY + CH / 2 + 74} text="smoother, not truer" size={26} color={AMBER_LIT} />
        </g>
      )}
    </g>
  );
}

function Line9({ g, t }: { g: G; t: number }) {
  const w = g(scene.watcher);
  if (w <= 0.001) return null;
  const credit = g(scene.credit);
  const run = g(scene.run);
  const eye = g(scene.eyeClose);
  const next = g(scene.next);
  const open = lerp(1, 0.04, smooth(eye));
  return (
    <g opacity={w}>
      <Person x={1080} y={500} s={1.0} color="#c8d2e2" />
      {/* the watcher's eye gauge */}
      <g transform="translate(1080,320)">
        <path d={`M-58,0 Q0,${-50 * open} 58,0 Q0,${50 * open} -58,0 Z`} fill="#0f1726" stroke={WHITE} strokeWidth={4} />
        {open > 0.15 && <circle r={17 * Math.min(1, open * 1.4)} fill={WHITE} />}
        <Label x={0} y={84} text="the watcher" size={26} color={SOFT} />
      </g>
      <Label x={1080} y={236} text="Bainbridge, 1983" size={30} color={WHITE} weight={700} opacity={credit} />
      {/* a long run of acceptable output streams past */}
      {run > 0.001 && (
        <g opacity={run}>
          {Array.from({ length: 14 }, (_, k) => {
            const u = (t * 0.12 + k / 14) % 1;
            const x = lerp(240, 960, u);
            return (
              <g key={k} transform={`translate(${x},${CY + CH / 2 + 30})`} opacity={bump(u)}>
                <circle r={11} fill={GREEN_DEEP} stroke={GREEN} strokeWidth={2} />
                <path d="M-5,0 l3,4 l7,-8" stroke={GREEN} strokeWidth={2.5} fill="none" strokeLinecap="round" />
              </g>
            );
          })}
          <Label x={CX} y={CY + CH / 2 + 72} text="long acceptable runs" size={26} color="#a8f0cf" />
        </g>
      )}
      <Label x={1196} y={RAIL_Y + 76} text="next: the point of no return" size={24} anchor="end" color="#ffb4b4" opacity={next} />
    </g>
  );
}

// ── Figure 2, box titles ───────────────────────────────────────────────────
const F2 = [
  { title: 'Activating conditions', kind: 'start' },
  { title: 'local adaptation', kind: 'step' },
  { title: 'premature coherence', kind: 'mid' },
  { title: 'artifact gains force', kind: 'step', result: 'Coherence theater' },
  { title: 'expedient hardens', kind: 'step', result: 'Procedural laundering' },
  { title: 'ontology closes', kind: 'step', result: 'Epistemic debt' },
  { title: 'review joins the loop', kind: 'step', result: 'Regime marker' },
];
const F2_Y = (k: number) => 92 + k * 66;

function Figure2({ g, t }: { g: G; t: number }) {
  const fig = g(scene.fig);
  const out = smooth(g(scene.figOut));
  if (fig <= 0.001 || out >= 0.999) return null;
  const rows = g(scene.figRows);
  const litN = g(scene.lit);
  const replay = g(scene.replay);
  const no = scene.noSlot.map((c) => g(c));
  const tag = g(scene.figTag);
  const X = 380;
  const W = 440;
  const RXF = 840;
  return (
    <g opacity={fig * (1 - out)}>
      {F2.map((r, k) => {
        const a = stag(rows, k, 7, 0.8);
        if (a <= 0.001) return null;
        const y = F2_Y(k);
        const on = clamp01(litN - k);
        const lit = Math.max(replay > 0 && replay < 1 ? clamp01(1 - Math.abs(replay * 6.6 - k) * 0.8) : 0, on * 0.35);
        const col = r.kind === 'start' ? '#c8d2e2' : r.kind === 'mid' ? AMBER : '#7d8ba3';
        return (
          <g key={k} opacity={a}>
            {k > 0 && <line x1={X} x2={X} y1={F2_Y(k - 1) + 25} y2={y - 25} stroke="#8da2be" strokeWidth={2.5} />}
            <rect x={X - W / 2} y={y - 25} width={W} height={50} rx={10} fill={mix('#121a2a', '#3a2a10', lit)} stroke={mix(col, AMBER_LIT, lit)} strokeWidth={2.5} />
            <Label x={X} y={y + 9} text={r.title} size={25} color={r.kind === 'mid' ? AMBER_LIT : SOFT} />
            {r.result && on > 0.001 && (
              <g opacity={on}>
                <line x1={X + W / 2} x2={RXF - 150} y1={y} y2={y} stroke="#8da2be" strokeWidth={2.5} />
                <path d={ARROW_HEAD} transform={`translate(${RXF - 150},${y})`} fill="#8da2be" />
                <rect x={RXF - 146} y={y - 25} width={300} height={50} rx={10} fill={r.result === 'Coherence theater' ? '#2a1d08' : RED_DEEP} stroke={r.result === 'Coherence theater' ? AMBER : RED} strokeWidth={2.5} />
                <Label x={RXF + 4} y={y + 9} text={r.result} size={25} color={r.result === 'Coherence theater' ? AMBER_LIT : '#ffc2c2'} weight={700} />
              </g>
            )}
          </g>
        );
      })}
      {replay > 0.001 && replay < 0.999 && <SummaryCard x={X - W / 2 - 46} y={lerp(F2_Y(0), F2_Y(6), replay)} w={56} h={38} label="" glow={0} settled={replay} />}
      {/* what it does not need */}
      {['no villain', 'no bad model', 'no single metric error'].map((n, k) => {
        const u = no[k];
        if (u <= 0.001) return null;
        const y = F2_Y(k);
        return (
          <g key={n} opacity={u}>
            <rect x={RXF - 146} y={y - 25} width={300} height={50} rx={10} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 6" />
            <Label x={RXF + 4} y={y + 9} text={n} size={25} color={SOFT} strike={clamp01(u * 1.5 - 0.3)} />
          </g>
        );
      })}
      <CornerTag text="from the paper’s Figure 2" x={1236} y={560} opacity={tag} />
    </g>
  );
}

export const vizScene = () => scene;
