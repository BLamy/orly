// AI Control, chapter 5: the paper's protocols as four points on the plane of safety against usefulness, the newer
// distributed attacks that push back, and the shelf's one sentence: verify, even if the checked thing may deceive you.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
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
  TASK_LIT,
  Tag,
  Tick,
  Tile,
  Txt,
  bump,
  clamp,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-ai-control-5';

// ---------------------------------------------------------------------------
// The paper's numbers (programming problems, 2% audit budget, safety against the best red-team attack;
// usefulness rescaled so 0 = the trusted model alone, 100 = the untrusted model alone).
// ---------------------------------------------------------------------------
const PROTOCOLS = [
  { key: 'up', name: 'upfront auditing', safe: 15, useful: 100, color: RED_LIT, ly: 404 },
  { key: 'tm', name: 'trusted monitoring', safe: 62, useful: 97, color: ORANGE, ly: 240 },
  { key: 'um', name: 'untrusted monitoring', safe: 79, useful: 96, color: '#e2e8f0', ly: 178 },
  { key: 'te', name: 'trusted editing', safe: 92, useful: 94, color: GREEN_LIT, ly: 114 },
];
// the newer study: gradual attacks spread across many pull requests
const SLIP_ONE = 0.93;
const SLIP_FOUR = 0.47;

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PL = { x0: 240, x1: 860, y0: 470, y1: 90, u0: 90, u1: 100 };
const px = (u: number) => lerp(PL.x0, PL.x1, (u - PL.u0) / (PL.u1 - PL.u0));
const py = (s: number) => lerp(PL.y0, PL.y1, s / 100);
const COL = 905; // labels column
const LADDER = { x0: 300, x1: 840, y: 318, h: 30 }; // suspicion ranking, most suspicious on the left
const ROW = { x0: 300, pitch: 48, n: 15, y: 250, s: 36 };
// of 15 changes, one weak monitor catches 1 (14 slip past: 93%), four together catch 8 (7 slip past: 47%)
const CAUGHT1 = new Set([7]);
const CAUGHT4 = new Set([1, 3, 5, 7, 9, 11, 13, 14]);
const SBAR = { x0: 420, w100: 560, y1: 384, y2: 440, h: 30 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);

  const turn = c('turn');
  const axes = c('axes');
  const toyTag = c('toyTag');
  const paper = c('paper');
  const useLit = c('useLit');
  const safeLit = c('safeLit');
  const empty = c('empty');
  const tap = c('tap');
  const dUp = c('dUp');
  const upUse = c('upUse');
  const upSafe = c('upSafe');
  const strip = c('strip');
  const stem = c('stem');
  const bar = c('bar');
  const tIcon = c('tIcon');
  const dTm = c('dTm');
  const tmSafe = c('tmSafe');
  const tmUse = c('tmUse');
  const dent = c('dent');
  const uMon = c('uMon');
  const devices = c('devices');
  const dUm = c('dUm');
  const umNums = c('umNums');
  const dTe = c('dTe');
  const ladder = c('ladder');
  const band1 = c('band1');
  const band2 = c('band2');
  const band3 = c('band3');
  const edit = c('edit');
  const teNums = c('teNums');
  const teUse = c('teUse');
  const plane = c('plane', 1);
  const push = c('push');
  const newer = c('newer');
  const one = c('one');
  const spread = c('spread');
  const sweep = c('sweep');
  const slip1 = c('slip1');
  const ens = c('ens');
  const slip4 = c('slip4');
  const both = c('both');
  const study = c('study', 1);
  const claim = c('claim');
  const cheap = c('cheap');
  const dear = c('dear');
  const verify = c('verify');
  const gloves = c('gloves');
  const deceive = c('deceive');
  const critic = c('critic');
  const budget = c('budget');
  const adversary = c('adversary');
  const score = c('score');
  const testIt = c('testIt');
  const frontier = c('frontier');
  const note = c('note', 1);
  const header = c('header');
  const copies = c('copies');
  const sentence = c('sentence');

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // ---- line 0: the plane again, paper numbers
  tl.tween(axes, 1, { at: 0, dur: 1.2, ease: ease.draw });
  tl.tween(toyTag, 1, { at: 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(toyTag, 0, { at: voice.after(0, 'intuition'), dur: 0.6, ease: ease.move });
  tl.tween(paper, 1, { at: voice.on(0, 'numbers from the paper') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(useLit, 1, { at: voice.on(0, 'usefulness') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(safeLit, 1, { at: voice.on(0, 'safety') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(empty, 1, { at: voice.on(0, 'every') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tap, 1, { at: voice.on(0, 'red') - 0.2, dur: 1.4, ease: ease.linear });

  // ---- line 1: the floor, upfront auditing
  tl.tween(empty, 0, { at: voice.on(1, 'upfront') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(dUp, 1, { at: voice.on(1, 'upfront') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(strip, 1, { at: voice.on(1, 'check'), dur: 1.4, ease: ease.linear });
  tl.tween(upUse, 1, { at: voice.on(1, 'full') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(header, 1, { at: voice.on(1, 'full') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(strip, 0, { at: voice.on(1, 'only'), dur: 0.5, ease: ease.move });
  tl.tween(upSafe, 1, { at: voice.on(1, 'fifteen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(stem, 1, { at: voice.on(1, 'safety') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(bar, 1, { at: voice.on(1, 'bar') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(stem, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(bar, 0, { at: voice.on(2, 'let'), dur: 0.6, ease: ease.move });
  tl.tween(note, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });

  // ---- line 2: trusted monitoring, untrusted monitoring
  tl.tween(tIcon, 1, { at: voice.on(2, 'add'), dur: 0.5, ease: ease.pop });
  tl.tween(dTm, 1, { at: voice.on(2, 'jumps') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(tmSafe, 1, { at: voice.on(2, 'sixty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dent, 1, { at: voice.on(2, 'barely'), dur: 0.6, ease: ease.enter });
  tl.tween(tmUse, 1, { at: voice.on(2, 'ninety') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tIcon, 0, { at: voice.on(2, 'let'), dur: 0.4, ease: ease.move });
  tl.tween(uMon, 1, { at: voice.on(2, 'untrusted') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(devices, 1, { at: voice.on(2, 'so') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(dent, 0, { at: voice.on(2, 'reported'), dur: 0.5, ease: ease.move });
  tl.tween(dUm, 1, { at: voice.on(2, 'climbs') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(umNums, 1, { at: voice.on(2, 'seventy') - 0.1, dur: 0.5, ease: ease.enter });

  // ---- line 3: trusted editing
  tl.tween(uMon, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(devices, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(dTe, 1, { at: voice.on(3, 'trusted') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(ladder, 1, { at: voice.on(3, 'human') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(band1, 1, { at: voice.on(3, 'human') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(band2, 1, { at: voice.on(3, 'rewrites') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(edit, 1, { at: voice.on(3, 'twenty'), dur: 1.0, ease: ease.move });
  tl.tween(band3, 1, { at: voice.on(3, 'twenty') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(teNums, 1, { at: voice.on(3, 'ninety') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(teUse, 1, { at: voice.on(3, 'ninety#2') - 0.1, dur: 0.5, ease: ease.enter });

  // ---- line 4: the attackers have not stood still
  tl.tween(ladder, 0, { at: voice.on(3, 'usefulness') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(push, 1, { at: voice.on(4, 'attackers'), dur: 1.4, ease: ease.move });
  tl.tween(plane, 0, { at: voice.on(4, 'more'), dur: 0.9, ease: ease.move });
  tl.tween(newer, 1, { at: voice.on(4, 'recent'), dur: 0.6, ease: ease.enter });
  tl.tween(one, 1, { at: voice.on(4, 'instead') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(spread, 1, { at: voice.on(4, 'spread'), dur: 1.8, ease: ease.move });
  tl.tween(sweep, 1, { at: voice.on(4, 'single'), dur: 2.2, ease: ease.linear });
  tl.tween(slip1, 1, { at: voice.on(4, 'misses') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ens, 1, { at: voice.on(4, 'ensemble') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(slip4, 1, { at: voice.on(4, 'claws') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(both, 1, { at: voice.on(4, 'moves'), dur: 0.8, ease: ease.move });

  // ---- line 5: a claim is cheap to make
  tl.tween(study, 0, { at: voice.at(5), dur: 0.8, ease: ease.move });
  tl.tween(claim, 1, { at: voice.on(5, 'agent'), dur: 0.7, ease: ease.pop });
  tl.tween(cheap, 1, { at: voice.on(5, 'cheap') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(5, 'cheap') - 0.1, dur: 2.6, ease: ease.enter });
  tl.tween(copies, 2, { at: voice.on(5, 'verify'), dur: 0.8, ease: ease.move });
  tl.tween(dear, 1, { at: voice.on(5, 'expensive') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(verify, 1, { at: voice.on(5, 'verify') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(gloves, 1, { at: voice.on(5, 'gloves') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(deceive, 1, { at: voice.on(5, 'actively') - 0.1, dur: 0.6, ease: ease.enter });

  // ---- line 6: the whole shelf in one frame
  tl.tween(claim, 0, { at: voice.on(6, 'critic'), dur: 0.6, ease: ease.move });
  tl.tween(critic, 1, { at: voice.on(6, 'critic'), dur: 0.6, ease: ease.enter });
  tl.tween(critic, 0, { at: voice.on(6, 'control') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(plane, 1, { at: voice.on(6, 'control'), dur: 1.0, ease: ease.move });
  tl.tween(push, 0, { at: voice.on(6, 'control'), dur: 0.1, ease: ease.linear });
  tl.tween(budget, 1, { at: voice.on(6, 'budget') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(adversary, 1, { at: voice.on(6, 'adversary') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(score, 1, { at: voice.on(6, 'score') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(testIt, 1, { at: voice.on(6, 'test') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(budget, 0, { at: voice.on(6, 'test') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(adversary, 0, { at: voice.on(6, 'test') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(score, 0, { at: voice.on(6, 'test') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(frontier, 1, { at: voice.on(6, 'number') - 0.3, dur: 1.4, ease: ease.draw });
  tl.tween(testIt, 0, { at: voice.on(6, 'number') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(sentence, 1, { at: voice.on(6, 'number'), dur: 0.6, ease: ease.enter });

  return {
    tl, turn, axes, toyTag, paper, useLit, safeLit, empty, tap, dUp, upUse, upSafe, strip, stem, bar, tIcon, dTm, tmSafe,
    tmUse, dent, uMon, devices, dUm, umNums, dTe, ladder, band1, band2, band3, edit, teNums, teUse, plane, push, newer,
    one, spread, sweep, slip1, ens, slip4, both, study, claim, cheap, dear, verify, gloves, deceive, critic, budget,
    adversary, score, testIt, frontier, sentence, note, header, copies,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(ch: ChannelRef<V>): V => s.get(ch);
  const sc = scene;
  const turn = g(sc.turn);
  const plane = g(sc.plane);
  const axes = g(sc.axes);
  const breathe = Math.sin(turn * Math.PI * 2 * 36);
  const useLit = g(sc.useLit);
  const safeLit = g(sc.safeLit);

  // dots: each protocol's appearance, and the numbers in its label
  const dUp = g(sc.dUp);
  const dTm = g(sc.dTm);
  const dUm = g(sc.dUm);
  const dTe = g(sc.dTe);
  const appear = [dUp, dTm, dUm, dTe];
  // a new protocol rises out of the one before it
  const from = [
    { u: 100, s: 0 },
    { u: 100, s: 15 },
    { u: 97, s: 62 },
    { u: 96, s: 79 },
  ];
  const nums = [
    { safe: g(sc.upSafe), use: g(sc.upUse) },
    { safe: g(sc.tmSafe), use: g(sc.tmUse) },
    { safe: g(sc.umNums), use: g(sc.umNums) },
    { safe: g(sc.teNums), use: g(sc.teUse) },
  ];
  const push = g(sc.push);
  const sentence = g(sc.sentence);
  const safeTicks = s.t < voice.at(4) ? 1 - g(sc.ladder) : g(sc.frontier);

  // the newer study
  const study = g(sc.study);
  const one = g(sc.one) * study;
  const spread = g(sc.spread);
  const sweep = g(sc.sweep);
  const slip1 = g(sc.slip1) * study;
  const ens = g(sc.ens) * study;
  const slip4 = g(sc.slip4) * study;

  const claim = g(sc.claim);
  const critic = g(sc.critic);

  const frontier = g(sc.frontier);
  const frontierPath = `M${PROTOCOLS.map((p) => `${px(p.useful)} ${py(p.safe)}`).join(' L')}`;

  return (
    <g>
      <CastDefs id={ID} />

      {/* ---------------- the plane ---------------- */}
      {plane > 0.01 && (
        <g opacity={plane}>
          {/* grid */}
          {[25, 50, 75].map((v) => (
            <line key={v} x1={PL.x0} x2={PL.x1} y1={py(v)} y2={py(v)} stroke="#ffffff" strokeOpacity={0.06 * axes} strokeWidth={1} />
          ))}
          <line x1={PL.x0} x2={PL.x0} y1={PL.y0} y2={lerp(PL.y0, PL.y1 - 10, axes)} stroke={safeLit > 0.5 ? GREEN_LIT : DIM} strokeWidth={3 + safeLit} strokeLinecap="round" />
          <line x1={PL.x0} x2={lerp(PL.x0, PL.x1 + 10, axes)} y1={PL.y0} y2={PL.y0} stroke={useLit > 0.5 ? ORANGE : DIM} strokeWidth={3 + useLit} strokeLinecap="round" />
          <g opacity={span(axes, 0.6, 1)}>
            {[90, 100].map((v) => (
              <Txt key={v} x={px(v)} y={PL.y0 + 30} size={22} color={DIM} mono>
                {`${v}`}
              </Txt>
            ))}
            {[0, 50, 100].map((v) => (
              <Txt key={`s${v}`} x={PL.x0 - 14} y={py(v) + 7} size={22} color={DIM} anchor="end" mono opacity={safeTicks}>
                {`${v}`}
              </Txt>
            ))}
            {/* the usefulness axis starts at 90 */}
            <path d={`M${PL.x0 + 14} ${PL.y0 - 7} l6 14 M${PL.x0 + 22} ${PL.y0 - 7} l6 14`} stroke={INK} strokeWidth={2.5} />
          </g>
          <Txt x={PL.x0} y={PL.y1 - 26} size={30} color={safeLit > 0.5 ? GREEN_LIT : INK} opacity={span(axes, 0.5, 1)}>
            safety (%)
          </Txt>
          <Txt x={PL.x1 + 22} y={PL.y0 + 8} size={28} color={useLit > 0.5 ? ORANGE : INK} anchor="start" opacity={span(axes, 0.5, 1)}>
            usefulness (%)
          </Txt>
          <Txt x={PL.x1 + 34} y={PL.y0 + 38} size={22} color={DIM} anchor="start" opacity={span(axes, 0.5, 1) * g(sc.note)}>
            rescaled; zoomed: 90 to 100
          </Txt>

          {/* a spark running along the two axes while they are being introduced */}
          {s.t < 24 && axes > 0.99 && (() => {
            const loop = ((s.t / 5) % 1) * 2;
            const [sx, sy] = loop < 1 ? [PL.x0, lerp(PL.y0, PL.y1, loop)] : [lerp(PL.x0, PL.x1, loop - 1), PL.y0];
            const o = 1 - span(s.t, 22, 24);
            return (
              <g opacity={o}>
                <circle cx={sx} cy={sy} r={14} fill={loop < 1 ? GREEN_LIT : ORANGE} opacity={0.25} />
                <circle cx={sx} cy={sy} r={5} fill="#fff" />
              </g>
            );
          })()}
          {/* the bar to clear */}
          {g(sc.bar) > 0.01 && (
            <g>
              <line x1={PL.x0} x2={lerp(PL.x0, PL.x1, g(sc.bar))} y1={py(15)} y2={py(15)} stroke={RED_LIT} strokeWidth={2.5} strokeDasharray="10 8" opacity={0.8} />
              <Txt x={PL.x0 + 14} y={py(15) - 14} size={26} color={RED_LIT} anchor="start" opacity={span(g(sc.bar), 0.4, 1) * (1 - sentence)}>
                the bar to clear
              </Txt>
            </g>
          )}
          {/* how little upfront auditing buys */}
          {g(sc.stem) > 0.01 && (
            <rect x={px(100) - 9} y={lerp(PL.y0, py(15), g(sc.stem))} width={18} height={PL.y0 - lerp(PL.y0, py(15), g(sc.stem))} rx={4} fill={RED} opacity={0.7} />
          )}
          {/* usefulness barely dented */}
          {g(sc.dent) > 0.01 && (
            <g opacity={g(sc.dent)}>
              <rect x={px(97)} y={PL.y0 - 8} width={px(100) - px(97)} height={16} rx={4} fill={ORANGE} opacity={0.45} />
            </g>
          )}
          {/* the frontier the four points trace */}
          {frontier > 0.01 && (
            <path d={frontierPath} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" pathLength={1} strokeDasharray={`${frontier} 1`} opacity={0.7} />
          )}

          {/* the empty point and the red team's tap (line 0) */}
          {g(sc.empty) > 0.01 && (
            <circle cx={px(95)} cy={py(50)} r={16 + 4 * breathe} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="5 5" opacity={g(sc.empty)} />
          )}
          {g(sc.tap) > 0.01 && g(sc.tap) < 1 && (
            <Orb id={ID} who="u" x={lerp(1150, px(95) + 40, bump(g(sc.tap)))} y={lerp(170, py(50) - 26, bump(g(sc.tap)))} r={34} outline={0.8} opacity={bump(clamp(g(sc.tap) * 1.2))} />
          )}

          {/* the protocols */}
          {PROTOCOLS.map((p, i) => {
            const a = appear[i];
            if (a <= 0.01) return null;
            const m = smooth(a);
            const x = lerp(px(from[i].u), px(p.useful), m);
            const y = lerp(py(from[i].s), py(p.safe), m) + (i === 3 ? push * 26 * Math.sin(push * Math.PI) : 0);
            const n = nums[i];
            const labelO = span(a, 0.4, 1);
            return (
              <g key={p.key}>
                <circle cx={x} cy={y} r={28 + 5 * Math.sin(turn * 260 + i * 1.7)} fill={p.color} opacity={0.14} />
                <circle cx={x} cy={y} r={14} fill={p.color} stroke="#0b1020" strokeWidth={2} />
                <g opacity={labelO}>
                  <line x1={x + 18} y1={y} x2={COL - 10} y2={p.ly - 8} stroke={p.color} strokeWidth={1.5} opacity={0.5} />
                  <Txt x={COL} y={p.ly} size={26} color={p.color} anchor="start">
                    {p.name}
                  </Txt>
                  <text x={COL} y={p.ly + 32} fontFamily={MONO} fontSize={28} fontWeight={700} fill={INK}>
                    <tspan opacity={n.safe}>{`${p.safe}%`}</tspan>
                    <tspan opacity={n.use} fill={TASK_LIT}>{` · ${p.useful}%`}</tspan>
                  </text>
                </g>
              </g>
            );
          })}

          {/* upfront auditing's strip: audit a sample at the start, then trust */}
          {g(sc.strip) > 0.01 && (
            <g opacity={clamp(g(sc.strip) * 4)}>
              {Array.from({ length: 10 }, (_, k) => {
                const u = clamp(g(sc.strip) * 11 - k);
                const x = 480 + k * 28;
                return (
                  <g key={k}>
                    <rect x={x - 11} y={389} width={22} height={22} rx={5} fill={k === 0 ? AMBER : '#56688a'} opacity={0.3 + 0.7 * u} />
                  </g>
                );
              })}
              <Txt x={480 - 22} y={406} size={22} color={AMBER} anchor="end">
                audit first
              </Txt>
              <Txt x={480 + 9 * 28 + 22} y={406} size={22} color={TASK_LIT} anchor="start" opacity={span(g(sc.strip), 0.5, 1)}>
                then trust
              </Txt>
            </g>
          )}

          {/* T, and U monitoring itself (line 2) */}
          {g(sc.tIcon) > 0.01 && (
            <g opacity={g(sc.tIcon)}>
              <Orb id={ID} who="t" x={px(97) - 4} y={py(62) + 90} r={28} />
              <Ring x={px(97) - 4} y={py(62) + 90} r={40} handle={false} />
            </g>
          )}
          {g(sc.uMon) > 0.01 && (
            <g opacity={g(sc.uMon)}>
              <Orb id={ID} who="u" x={330} y={300} r={30} />
              <Ring x={330} y={300} r={42} color={GREEN_LIT} handle={false} />
              <Txt x={386} y={296} size={26} color={INK} anchor="start">
                a second copy of U, monitoring
              </Txt>
              <g opacity={g(sc.devices)}>
                <Txt x={386} y={334} size={22} color={DIM} anchor="start">
                  tested on synthetic backdoors, inputs redacted
                </Txt>
              </g>
            </g>
          )}

          {/* trusted editing's ladder (line 3): the monitor's suspicion ranking */}
          {g(sc.ladder) > 0.01 && (
            <g opacity={g(sc.ladder)}>
              {(() => {
                const w = LADDER.x1 - LADDER.x0;
                const x2 = LADDER.x0 + w * 0.02;
                const x20 = LADDER.x0 + w * 0.2;
                const b1 = g(sc.band1);
                const b2 = g(sc.band2);
                const b3 = g(sc.band3);
                const e = g(sc.edit);
                const tx = (x2 + x20) / 2;
                return (
                  <g>
                    <rect x={LADDER.x0} y={LADDER.y} width={w} height={LADDER.h} rx={6} fill="none" stroke="#3a4560" strokeWidth={2} />
                    <rect x={LADDER.x0} y={LADDER.y} width={(x2 - LADDER.x0) * b1} height={LADDER.h} fill={AMBER} />
                    <rect x={x2} y={LADDER.y} width={(x20 - x2) * b2} height={LADDER.h} fill="#16a34a" opacity={0.85} />
                    <rect x={x20} y={LADDER.y} width={(LADDER.x1 - x20) * b3} height={LADDER.h} fill="#56688a" opacity={0.6} />
                    <Txt x={LADDER.x0} y={LADDER.y - 14} size={22} color={AMBER} anchor="start" opacity={b1}>
                      2%: a human audits
                    </Txt>
                    <Txt x={x2 + 4} y={LADDER.y + LADDER.h + 30} size={22} color={GREEN_LIT} anchor="start" opacity={b2}>
                      up to 20%: T rewrites
                    </Txt>
                    <Txt x={LADDER.x1} y={LADDER.y - 14} size={22} color={TASK_LIT} anchor="end" opacity={b3}>
                      80%: used as written
                    </Txt>
                    {e > 0.01 && (
                      <Tile id={ID} x={tx} y={LADDER.y + LADDER.h / 2} s={26} bad={1 - smooth(e)} notch={1 - smooth(e)} lines={false} opacity={span(e, 0, 0.2)} />
                    )}
                  </g>
                );
              })()}
            </g>
          )}
          <Tag x={640} y={44} anchor="middle" color={DIM} opacity={g(sc.toyTag)}>
            toy
          </Tag>
          <Tag x={1240} y={44} anchor="end" color={INK} opacity={g(sc.paper) * (1 - g(sc.header))}>
            paper, 2023 · 2% audit budget
          </Tag>
          {g(sc.header) > 0.01 && (
            <text x={COL} y={68} fontFamily={MONO} fontSize={24} fontWeight={700} opacity={g(sc.header)}>
              <tspan fill={DIM}>paper: </tspan>
              <tspan fill={INK}>safe</tspan>
              <tspan fill={TASK_LIT}> · useful</tspan>
            </text>
          )}
        </g>
      )}

      {/* ---------------- the newer study (line 4) ---------------- */}
      {study > 0.01 && g(sc.newer) > 0.01 && (
        <g opacity={study}>
          <Tag x={640} y={70} anchor="middle" color={INK} opacity={g(sc.newer)}>
            a newer study, different task
          </Tag>
          <Orb id={ID} who="u" x={150} y={ROW.y} r={62 * g(sc.newer)} outline={0.5} glow={0.9 + 0.1 * breathe} />
          {/* one suspicious submission, which splits into many small changes */}
          {one > 0.01 && spread < 1 && (
            <g opacity={one * (1 - spread)}>
              <Tile id={ID} x={640} y={ROW.y} s={130 * (0.7 + 0.3 * one) * (1 - spread * 0.6)} bad={1} notch={1} />
              <Txt x={640} y={ROW.y - 96} size={28} color={INK} opacity={1 - spread * 3}>
                one suspicious submission
              </Txt>
            </g>
          )}
          {spread > 0.01 &&
            Array.from({ length: ROW.n }, (_, k) => {
              const u = stag(spread, k, ROW.n, 4);
              const x = lerp(640, ROW.x0 + k * ROW.pitch, smooth(u));
              const caughtBy1 = CAUGHT1.has(k);
              const caughtBy4 = CAUGHT4.has(k);
              const lit = sweep > 0 && sweep < 1 ? Math.max(0, 1 - Math.abs(x - lerp(ROW.x0 - 40, ROW.x0 + ROW.n * ROW.pitch, sweep)) / 50) : 0;
              const caught = (caughtBy1 ? slip1 : 0) + (caughtBy4 && !caughtBy1 ? ens : 0);
              return (
                <g key={k} opacity={span(u, 0, 0.3)}>
                  {lit > 0 && <circle cx={x} cy={ROW.y} r={34} fill={GREEN_LIT} opacity={0.2 * lit} />}
                  <Tile id={ID} x={x} y={ROW.y} s={ROW.s} bad={0} />
                  {/* the tiny red sliver of the backdoor each change carries */}
                  <rect x={x + 8} y={ROW.y + 6} width={10} height={4} rx={2} fill={RED_LIT} opacity={1 - clamp(caught)} />
                  {caught > 0.01 && <Tick x={x} y={ROW.y - 40} s={0.7} opacity={clamp(caught)} />}
                </g>
              );
            })}
          <Txt x={640} y={ROW.y + 64} size={26} color={INK} opacity={span(spread, 0.6, 1)}>
            changes that build up across sessions
          </Txt>
          {/* the monitors */}
          {sweep > 0.01 && (
            <g opacity={clamp(sweep * 5)}>
              {Array.from({ length: 4 }, (_, k) => {
                const o = k === 0 ? 1 : clamp(ens * 4 - k + 1);
                if (o <= 0.01) return null;
                const x = 1150 - k * 22;
                return <Ring key={k} x={x} y={ROW.y - 4 + k * 6} r={36} handle={k === 0} opacity={o} />;
              })}
            </g>
          )}
          {/* the share that slips past */}
          {slip1 > 0.01 && (
            <g>
              <rect x={SBAR.x0} y={SBAR.y1 - SBAR.h / 2} width={SBAR.w100} height={SBAR.h} rx={6} fill="none" stroke="#3a4560" strokeWidth={2} />
              <rect x={SBAR.x0} y={SBAR.y1 - SBAR.h / 2} width={SBAR.w100 * SLIP_ONE * slip1} height={SBAR.h} rx={6} fill={RED} />
              <Txt x={SBAR.x0 - 16} y={SBAR.y1 + 9} size={24} color={INK} anchor="end">
                one weak monitor
              </Txt>
              <Txt x={SBAR.x0 + SBAR.w100 * SLIP_ONE * slip1 + 14} y={SBAR.y1 + 12} size={34} color={RED_LIT} anchor="start" mono weight={700}>
                {`${Math.round(SLIP_ONE * 100 * slip1)}%`}
              </Txt>
            </g>
          )}
          {slip4 > 0.01 && (
            <g>
              <rect x={SBAR.x0} y={SBAR.y2 - SBAR.h / 2} width={SBAR.w100} height={SBAR.h} rx={6} fill="none" stroke="#3a4560" strokeWidth={2} />
              <rect x={SBAR.x0} y={SBAR.y2 - SBAR.h / 2} width={SBAR.w100 * SLIP_FOUR * slip4} height={SBAR.h} rx={6} fill={RED} />
              <Txt x={SBAR.x0 - 16} y={SBAR.y2 + 9} size={24} color={INK} anchor="end">
                four monitors together
              </Txt>
              <Txt x={SBAR.x0 + SBAR.w100 * SLIP_FOUR * slip4 + 14} y={SBAR.y2 + 12} size={34} color={RED_LIT} anchor="start" mono weight={700}>
                {`${Math.round(SLIP_FOUR * 100 * slip4)}%`}
              </Txt>
            </g>
          )}
          <Txt x={SBAR.x0 + SBAR.w100} y={SBAR.y1 - 28} size={24} color={DIM} anchor="end" opacity={slip1}>
            slip past
          </Txt>
          {g(sc.both) > 0.01 && (
            <Txt x={1110} y={ROW.y + 130} size={28} color={INK} opacity={g(sc.both)}>
              ⇄ both ways
            </Txt>
          )}
        </g>
      )}

      {/* ---------------- the claim (line 5) ---------------- */}
      {claim > 0.01 && (
        <g opacity={claim}>
          {g(sc.gloves) > 0.01 && (
            <Orb id={ID} who="u" x={1030} y={160} r={70 * g(sc.gloves)} outline={1} opacity={g(sc.gloves)} glow={1 + 0.2 * breathe} />
          )}
          {g(sc.copies) > 0.01 &&
            Array.from({ length: 8 }, (_, k) => {
              const cp = g(sc.copies);
              const u = clamp(cp * 1.4 - k * 0.06);
              const gone = clamp(cp - 1);
              const ang = (k / 8) * Math.PI * 2 + 0.4;
              const r = lerp(60, 330 + (k % 2) * 40, smooth(u));
              const bx = 640 + Math.cos(ang) * r * 1.25;
              const by = 270 + Math.sin(ang) * r * 0.62;
              const o = span(u, 0, 0.3) * (1 - gone) * 0.8;
              if (o <= 0.01) return null;
              return (
                <g key={k} opacity={o}>
                  <rect x={bx - 34} y={by - 20} width={68} height={40} rx={10} fill="#111827" stroke={ORANGE} strokeWidth={2} />
                  <path d={`M${bx - 14} ${by + 20} l-8 10 l14 -10`} fill="#111827" stroke={ORANGE} strokeWidth={2} />
                  <rect x={bx - 22} y={by - 6} width={44} height={4} rx={2} fill={ORANGE} opacity={0.6} />
                  <rect x={bx - 22} y={by + 3} width={30} height={4} rx={2} fill={ORANGE} opacity={0.6} />
                </g>
              );
            })}
          <g transform={`translate(640 270) scale(${0.85 + 0.15 * claim}) translate(-640 -270)`}>
            <path d="M380 170 H900 Q920 170 920 190 V350 Q920 370 900 370 H520 L470 410 L480 370 H380 Q360 370 360 350 V190 Q360 170 380 170 Z" fill="#111827" stroke={TASK_LIT} strokeWidth={3} />
            <Txt x={640} y={222} size={34} color={INK} weight={700}>
              an agent's claim
            </Txt>
            <Txt x={640} y={280} size={30} color={ORANGE} opacity={g(sc.cheap)}>
              cheap to make
            </Txt>
            <Txt x={640} y={330} size={30} color={RED_LIT} opacity={g(sc.dear)}>
              expensive to trust
            </Txt>
          </g>
          {g(sc.verify) > 0.01 && (
            <g opacity={g(sc.verify)}>
              <Tick x={560} y={452} s={1.4} />
              <Txt x={590} y={466} size={40} color={GREEN_LIT} anchor="start" weight={800}>
                so verify it
              </Txt>
            </g>
          )}
          <Txt x={950} y={290} size={26} color={RED_LIT} anchor="start" opacity={g(sc.deceive)}>
            even if it
          </Txt>
          <Txt x={950} y={322} size={26} color={RED_LIT} anchor="start" opacity={g(sc.deceive)}>
            wants to deceive you
          </Txt>
        </g>
      )}

      {/* ---------------- the critic (line 6) ---------------- */}
      {critic > 0.01 && (
        <g opacity={critic}>
          {Array.from({ length: 7 }, (_, k) => (
            <Tile key={k} id={ID} x={310 + k * 110} y={320} s={84} />
          ))}
          <Ring x={lerp(280, 1000, (turn * 40) % 1)} y={320} r={70} />
          <Txt x={640} y={180} size={36} color={INK}>
            a critic replays the evidence
          </Txt>
        </g>
      )}
      {plane > 0.01 && (
        <g opacity={plane}>
          {g(sc.budget) > 0.01 && (
            <g opacity={g(sc.budget)}>
              <circle cx={292} cy={300} r={12} fill={AMBER} />
              <Txt x={320} y={309} size={28} color={AMBER} anchor="start">
                a budget: 2% audits
              </Txt>
            </g>
          )}
          {g(sc.adversary) > 0.01 && (
            <g opacity={g(sc.adversary)}>
              <circle cx={292} cy={346} r={12} fill={RED} />
              <Txt x={320} y={355} size={28} color={RED_LIT} anchor="start">
                an adversary
              </Txt>
            </g>
          )}
          {g(sc.score) > 0.01 && (
            <Txt x={320} y={401} size={28} color={GREEN_LIT} anchor="start" opacity={g(sc.score)}>
              a score: safety, usefulness
            </Txt>
          )}
          {g(sc.testIt) > 0.01 && (
            <Txt x={440} y={230} size={44} color={GREEN_LIT} weight={800} opacity={g(sc.testIt)}>
              test it
            </Txt>
          )}
          {sentence > 0.01 && (
            <g opacity={sentence}>
              <Txt x={280} y={376} size={34} color={INK} weight={700} anchor="start">
                verification,
              </Txt>
              <Txt x={280} y={420} size={34} color={INK} weight={700} anchor="start">
                assuming it may deceive you
              </Txt>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
