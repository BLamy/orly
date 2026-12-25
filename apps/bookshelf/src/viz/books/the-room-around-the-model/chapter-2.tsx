// The Room Around the Model, chapter 2: the builder writes a lattice of code around the target, tests it, and hands it in.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BAD,
  BLUE,
  Builder,
  Card,
  Cube,
  FONT,
  GEMINI,
  GOOD,
  INKD,
  KeysFace,
  Lattice,
  Lock,
  MUTED,
  MiniCard,
  PAPER,
  T,
  bump,
  clamp,
  f2,
  lerp,
  mix,
  smooth,
} from './cast';
import type { View } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'the-room-around-the-model-2';

// ── layout ───────────────────────────────────────────────────────────────────
const LC = { x: 660, y: 318 }; // the room's centre, and the target's
const S = 140; // the room's half size
const BUILDER = { x: 176, y: 122, h: 320 };
const ITEMS_X = 352;
/** the hidden test: about 20 times the practice stack's area, as 3,900 is 20 times 195 */
const BOX = { x: 1085, y: 172, w: 290, h: 206 };
const PRACTICE = { x: ITEMS_X, y: 418 };
/** a practice card, small */
const PC = { w: 56, h: 38 };
/** the row the practice cards land in, under the hidden box */
const RESULT_Y = 336;
const resultX = (k: number) => BOX.x + (k - 2) * 62;
/** the five practice questions; two come back wrong */
const MISSES = new Set([1, 3]);

// the 72 builds: two blocks drawn to scale, 57 for the small model and 15 for Gemini-3.5-flash,
// each cut into slabs of three (every setup was built three times)
const PER = 5; // px per build
const BLOCK_BASE = 470;
const BLOCKS = [
  { n: 57, x: 380, color: AMBER, name: 'small model' },
  { n: 15, x: 820, color: '#a78bfa', name: GEMINI },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: builder, workspace, target
  const outline = tl.channel('outline', 0);
  tl.tween(outline, 1, { at: 0.2, dur: 2.2, ease: ease.draw });
  const builder = tl.channel('builder', 0);
  tl.tween(builder, 1, { at: voice.on(0, 'strong'), dur: 0.8, ease: ease.enter });
  const builderName = tl.channel('builderName', 0);
  tl.tween(builderName, 1, { at: voice.on(0, 'builder') - 0.1, dur: 0.5, ease: ease.enter });
  const work = tl.channel('work', 0);
  tl.tween(work, 1, { at: voice.on(0, 'workspace'), dur: 1.4, ease: ease.linear });
  const target = tl.channel('target', 0);
  tl.tween(target, 1, { at: voice.on(0, 'target'), dur: 0.8, ease: ease.enter });
  // "target = the small model" on the first lines, then just "target"
  const targetShort = tl.channel('targetShort', 0);
  tl.tween(targetShort, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });

  // line 1: rulebook, example, practice set, answers
  const rules = tl.channel('rules', 0);
  tl.tween(rules, 1, { at: voice.on(1, 'rulebook'), dur: 0.6, ease: ease.pop });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: voice.on(1, 'example'), dur: 0.6, ease: ease.pop });
  const practice = tl.channel('practice', 0);
  tl.tween(practice, 1, { at: voice.on(1, '195') - 0.1, dur: 0.6, ease: ease.pop });
  const answers = tl.channel('answers', 0);
  tl.tween(answers, 1, { at: voice.on(1, 'with answers'), dur: 0.6, ease: ease.enter });

  // line 2: the hidden box, and the line to it cut
  const box = tl.channel('box', 0);
  tl.tween(box, 1, { at: voice.on(2, 'hidden'), dur: 0.9, ease: ease.move });
  const reach = tl.channel('reach', 0);
  tl.tween(reach, 1, { at: voice.on(2, 'builder'), dur: 0.5, ease: ease.draw });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(2, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(reach, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });

  // line 3: write, run, read the misses, revise
  const build = tl.channel('build', 0);
  const step = tl.channel('step', 0); // 1 write, 2 run, 3 read, 4 revise
  tl.set(step, 1, voice.on(3, 'writes'));
  tl.tween(build, 0.3, { at: voice.on(3, 'writes'), dur: 1.0, ease: ease.draw });
  const run = tl.channel('run', 0);
  tl.set(step, 2, voice.on(3, 'runs'));
  tl.tween(run, 1, { at: voice.on(3, 'runs'), dur: 2.0, ease: ease.linear });
  const judge = tl.channel('judge', 0);
  tl.set(step, 3, voice.on(3, 'reads'));
  tl.tween(judge, 1, { at: voice.on(3, 'got wrong'), dur: 0.5, ease: ease.enter });
  const bend = tl.channel('bend', 0);
  tl.set(step, 4, voice.on(3, 'tries'));
  tl.tween(bend, 1, { at: voice.on(3, 'tries'), dur: 1.6, ease: ease.linear });
  tl.tween(build, 0.62, { at: voice.on(3, 'tries') + 0.3, dur: 1.2, ease: ease.draw });
  const results = tl.channel('results', 1);
  tl.tween(results, 0, { at: voice.end(3) - 0.2, dur: 0.6, ease: ease.enter });
  tl.set(step, 0, voice.end(3) + 0.3);

  // line 4: a question goes through it; the code is called a harness
  const items = tl.channel('items', 1);
  tl.tween(items, 0, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(build, 0.85, { at: voice.at(4), dur: 1.2, ease: ease.draw });
  const q1 = tl.channel('q1', 0); // 0 off left → 1 at the door → 2 over the target → 3 out right
  tl.tween(q1, 1, { at: voice.on(4, 'takes') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(q1, 2, { at: voice.on(4, 'call') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(q1, 3, { at: voice.on(4, 'returns'), dur: 0.9, ease: ease.move });
  const callPulse = tl.channel('callPulse', 0);
  tl.tween(callPulse, 1, { at: voice.on(4, 'call'), dur: 1.2, ease: ease.linear });
  const harness = tl.channel('harness', 0);
  tl.tween(harness, 1, { at: voice.on(4, 'harness'), dur: 0.8, ease: ease.enter });
  tl.tween(build, 1, { at: voice.on(4, 'harness') - 0.6, dur: 0.8, ease: ease.draw });
  tl.tween(q1, 4, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.enter });

  // line 5: how it's asked, how the answer is read; the model untouched
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(5, 'how a question') - 0.1, dur: 1.0, ease: ease.move });
  const readOut = tl.channel('readOut', 0); // ribbon leaves the target
  tl.tween(readOut, 1, { at: voice.on(5, 'how the answer') - 0.4, dur: 0.6, ease: ease.move });
  const trim = tl.channel('trim', 0);
  tl.tween(trim, 1, { at: voice.on(5, 'read'), dur: 0.7, ease: ease.move });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(5, 'never'), dur: 0.6, ease: ease.move });
  const l5out = tl.channel('l5out', 0);
  tl.tween(l5out, 1, { at: voice.at(6) - 0.4, dur: 0.6, ease: ease.enter });

  // line 6: a person runs it on the hidden questions; the builder is gone
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(6, 'hidden'), dur: 0.8, ease: ease.move });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(6, 'hidden') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(builder, 0, { at: voice.on(6, 'no second'), dur: 0.8, ease: ease.enter });
  const oneShot = tl.channel('oneShot', 0);
  tl.tween(oneShot, 1, { at: voice.on(6, 'no second'), dur: 0.6, ease: ease.enter });

  // line 7: 72 builds, 57 for this model, each three times
  const tile = tl.channel('tile', 0);
  tl.tween(tile, 1, { at: voice.on(7, '72') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(stream, 0, { at: voice.on(7, '72') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(box, 0, { at: voice.on(7, '72') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(oneShot, 0, { at: voice.on(7, '72') - 0.3, dur: 0.5, ease: ease.enter });
  const ours = tl.channel('ours', 0); // the small model's block rises to 57
  tl.tween(ours, 1, { at: voice.on(7, '57') - 0.1, dur: 0.9, ease: ease.move });
  const rest = tl.channel('rest', 0); // and Gemini's to 15
  tl.tween(rest, 1, { at: voice.on(7, '57') + 0.7, dur: 0.6, ease: ease.move });
  const triple = tl.channel('triple', 0);
  tl.tween(triple, 1, { at: voice.on(7, 'three'), dur: 0.8, ease: ease.move });

  // line 8: not memorised answers; the shape of the questions. The hidden box comes back, open.
  tl.tween(tile, 0, { at: voice.at(8), dur: 1.1, ease: ease.move });
  tl.tween(box, 1, { at: voice.at(8) + 0.2, dur: 0.7, ease: ease.enter });
  const hidden = tl.channel('hidden', 0);
  tl.tween(hidden, 1, { at: voice.on(8, 'rely') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(hidden, 0, { at: voice.on(8, 'capture'), dur: 0.6, ease: ease.enter });
  const general = tl.channel('general', 0);
  tl.tween(general, 1, { at: voice.on(8, 'how these'), dur: 1.2, ease: ease.move });

  return {
    tl, life, outline, builder, builderName, work, target, targetShort, rest, rules, example, practice, answers, box, reach, cut, build, step, run,
    judge, bend, results, items, q1, callPulse, harness, ask, readOut, trim, lock, l5out, open, stream, oneShot, tile,
    ours, triple, hidden, general,
  };
}
const scene = buildScene();

// a practice card's path: the stack → the room's left side → over the target → the results column
function practicePath(u: number, k: number) {
  const pts = [
    { x: PRACTICE.x, y: PRACTICE.y },
    { x: LC.x - S * 1.5, y: LC.y - 30 },
    { x: LC.x, y: LC.y - 70 },
    { x: LC.x + S * 1.5, y: LC.y - 30 },
    { x: resultX(k), y: RESULT_Y },
  ];
  const seg = clamp(u) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(seg));
  const f = smooth(seg - i);
  return { x: lerp(pts[i].x, pts[i + 1].x, f), y: lerp(pts[i].y, pts[i + 1].y, f) };
}

const RAW = 'Probably the drawer, because…';

/** a pill of dark backing behind a label that sits over the lattice */
function Backed({ x, y, w, o, children }: { x: number; y: number; w: number; o: number; children: ReactNode }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp(o)}>
      <rect x={f2(x - w / 2)} y={f2(y - 28)} width={f2(w)} height={38} rx={19} fill="#0b0f19" opacity={0.82} />
      {children}
    </g>
  );
}

/** a block of builds, drawn as a solid with a top and a side, cut into slabs of three */
function Block({ x, n, fill, color, cut, o }: { x: number; n: number; fill: number; color: string; cut: number; o: number }) {
  if (o <= 0.01) return null;
  const W = 140;
  const DX = 24;
  const DY = -14;
  const H = n * PER;
  const h = H * fill;
  const top = BLOCK_BASE - h;
  const x0 = x - W / 2;
  const slabs = Math.round(n / 3);
  return (
    <g opacity={clamp(o)}>
      {/* the empty outline it fills */}
      <rect x={f2(x0)} y={f2(BLOCK_BASE - H)} width={W} height={H} rx={4} fill="none" stroke={color} strokeWidth={1.5} strokeDasharray="5 6" opacity={0.45} />
      {h > 0.5 && (
        <g>
          <path d={`M${f2(x0 + W)},${f2(top)} l${DX},${DY} v${f2(h)} l${-DX},${-DY} Z`} fill={mix(color, '#000000', 0.45)} />
          <path d={`M${f2(x0)},${f2(top)} l${DX},${DY} h${W} l${-DX},${-DY} Z`} fill={mix(color, '#ffffff', 0.3)} />
          <rect x={f2(x0)} y={f2(top)} width={W} height={f2(h)} fill={color} opacity={0.92} />
          {/* one slab = one setup, built three times */}
          {cut > 0.01 &&
            Array.from({ length: slabs - 1 }, (_, k) => {
              const yy = BLOCK_BASE - (k + 1) * 3 * PER;
              if (yy < top + 1) return null;
              return <line key={k} x1={f2(x0)} x2={f2(x0 + W + DX)} y1={f2(yy)} y2={f2(yy + 0)} stroke="#0b0f19" strokeWidth={f2(2.6 * cut)} />;
            })}
        </g>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const outline = s.get(scene.outline);
  const builder = s.get(scene.builder);
  const builderName = s.get(scene.builderName);
  const work = s.get(scene.work);
  const target = s.get(scene.target);
  const targetShort = s.get(scene.targetShort);
  const rules = s.get(scene.rules);
  const example = s.get(scene.example);
  const practice = s.get(scene.practice);
  const answers = s.get(scene.answers);
  const box = s.get(scene.box);
  const reach = s.get(scene.reach);
  const cut = s.get(scene.cut);
  const build = s.get(scene.build);
  const step = s.get(scene.step);
  const run = s.get(scene.run);
  const judge = s.get(scene.judge);
  const bend = s.get(scene.bend);
  const results = s.get(scene.results);
  const items = s.get(scene.items);
  const q1 = s.get(scene.q1);
  const callPulse = s.get(scene.callPulse);
  const harness = s.get(scene.harness);
  const ask = s.get(scene.ask);
  const readOut = s.get(scene.readOut);
  const trim = s.get(scene.trim);
  const lock = s.get(scene.lock);
  const l5out = s.get(scene.l5out);
  const open = s.get(scene.open);
  const stream = s.get(scene.stream);
  const oneShot = s.get(scene.oneShot);
  const tile = s.get(scene.tile);
  const ours = s.get(scene.ours);
  const rest = s.get(scene.rest);
  const triple = s.get(scene.triple);
  const hidden = s.get(scene.hidden);
  const general = s.get(scene.general);

  const t = s.t;
  const tl = smooth(tile);
  const yaw = 0.62 + 0.2 * Math.sin(life * Math.PI * 2 * 1.3);
  // when the 72 builds are counted, the room shrinks into the small model's block and goes
  const view: View = {
    cx: lerp(LC.x, BLOCKS[0].x + 12, tl),
    cy: lerp(LC.y, BLOCK_BASE - 57 * PER - 40, tl),
    s: lerp(S, 26, tl),
    yaw,
    pitch: 0.36,
  };
  const roomO = 1 - smooth((tile - 0.35) / 0.45);
  const glow = clamp(harness * 0.6 + bump(callPulse, 0, 1) * 0.4 + general * 0.5 + bump(work, 0, 1) * 0.5);
  const lat = {
    view,
    build,
    outline: outline * (1 - clamp(build * 3)),
    glow,
    gates: harness,
    rings: general,
    bend: { rail: 9, amt: bump(bend, 0, 1) * 0.32 },
    o: roomO,
  };

  // ── the target's place ──
  const cubeO = target * roomO;
  const cubeY = lerp(LC.y - 140, LC.y, smooth(target));
  const nameY = LC.y + 112; // under the cube, clear of it

  // ── practice cards through the room (line 3) ──
  const practiceCards: ReactNode[] = [];
  if (run > 0 && results > 0.01) {
    for (let k = 0; k < 5; k++) {
      const u = clamp(run * 1.8 - k * 0.2);
      if (u <= 0) continue;
      const p = practicePath(u, k);
      const miss = MISSES.has(k);
      const done = u >= 1 ? judge : 0;
      practiceCards.push(
        <MiniCard key={k} x={p.x} y={p.y} w={PC.w} h={PC.h} o={results} fill={done > 0 ? mix(PAPER, miss ? BAD : GOOD, 0.75 * done) : PAPER} />,
      );
    }
  }

  // ── the question passing through (line 4): in at the left, past the target, out low on the right ──
  const qPts = [
    { x: 330, y: LC.y - 70, s: 1 },
    { x: LC.x - S * 1.7, y: LC.y - 70, s: 1 },
    { x: LC.x, y: LC.y - 112, s: 0.78 },
    { x: LC.x + S * 1.75, y: LC.y + 56, s: 0.9 },
  ];
  const qi = Math.min(2, Math.floor(q1));
  const qf = q1 - qi;
  const qp = q1 >= 3 ? { ...qPts[3], y: qPts[3].y + (q1 - 3) * 30 } : { x: lerp(qPts[qi].x, qPts[qi + 1].x, qf), y: lerp(qPts[qi].y, qPts[qi + 1].y, qf), s: lerp(qPts[qi].s, qPts[qi + 1].s, qf) };
  const qO = clamp(q1 * 2) * (1 - clamp(q1 - 3));

  // ── line 5: asked, read ──
  const askX = LC.x - S * 1.62;
  const readX = LC.x + S * 1.6;
  const READ_Y = LC.y + 100; // the read port's middle: the answer leaves here
  const l5 = 1 - l5out;

  // the hidden cards streaming from the box to the target (line 6)
  const streamCards: ReactNode[] = [];
  if (stream > 0.01) {
    for (let i = 0; i < 7; i++) {
      const u = (life * 26 + i / 7) % 1;
      const x = lerp(BOX.x - BOX.w / 2 + 10, LC.x + 40, u);
      const y = lerp(BOX.y + 10, LC.y - 10, u) - Math.sin(u * Math.PI) * 24;
      streamCards.push(<MiniCard key={i} x={x} y={y} w={56} h={38} o={stream * Math.sin(u * Math.PI) * roomO} fill={'#d9d3c4'} />);
    }
  }

  const stepWord = ['', 'write', 'run', 'read the misses', 'revise'][Math.round(step)] ?? '';

  return (
    <g>
      {/* the workspace: the builder and what it was given */}
      <Builder id={ID} x={BUILDER.x} y={BUILDER.y} h={BUILDER.h} o={builder} glow={step === 3 ? 0.8 : bump(work, 0, 1) * 0.5} />
      <T x={BUILDER.x} y={BUILDER.y + BUILDER.h + 40} size={30} color={AMBER} o={builder * builderName}>
        builder
      </T>

      {/* the rulebook */}
      {rules > 0.01 && (
        <g opacity={clamp(rules) * items} transform={`translate(${ITEMS_X},176) scale(${f2(0.6 + 0.4 * rules)})`}>
          <rect x={-36} y={-44} width={72} height={88} rx={6} fill={PAPER} />
          <rect x={-36} y={-44} width={12} height={88} rx={4} fill="#c9bfa8" />
          {[0, 1, 2, 3, 4].map((r) => (
            <rect key={r} x={-16} y={-28 + r * 14} width={r === 4 ? 26 : 42} height={4} rx={2} fill="#9a9384" />
          ))}
        </g>
      )}
      <T x={ITEMS_X} y={250} size={26} o={clamp(rules) * items} color={'#f2efe6'}>
        rules
      </T>
      {/* the example of calling the target */}
      {example > 0.01 && (
        <g opacity={clamp(example) * items} transform={`translate(${ITEMS_X},300) scale(${f2(0.6 + 0.4 * example)})`}>
          <rect x={-62} y={-24} width={124} height={48} rx={8} fill="#141a26" stroke={MUTED} strokeWidth={1.5} />
          <rect x={-48} y={-10} width={26} height={6} rx={3} fill={AMBER} />
          <rect x={-18} y={-10} width={50} height={6} rx={3} fill={BLUE} />
          <rect x={-48} y={4} width={64} height={6} rx={3} fill={MUTED} />
        </g>
      )}
      <T x={ITEMS_X} y={356} size={26} o={clamp(example) * items} color={'#f2efe6'}>
        example
      </T>
      {/* the practice set, each with its answer: a small stack */}
      {practice > 0.01 && (
        <g opacity={clamp(practice) * items}>
          {[2, 1, 0].map((k) => (
            <MiniCard key={k} x={PRACTICE.x + k * 5} y={PRACTICE.y - k * 5} w={PC.w} h={PC.h}>
              <g>
                <rect x={-20} y={-8} width={24} height={4} rx={2} fill="#9a9384" opacity={0.6} />
                <rect x={-20} y={2} width={16} height={4} rx={2} fill="#9a9384" opacity={0.6} />
                {k === 0 && answers > 0.01 && (
                  <path d="M7,-2 l5,6 l10,-12" fill="none" stroke="#0f9d6b" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={answers} />
                )}
              </g>
            </MiniCard>
          ))}
        </g>
      )}
      <T x={ITEMS_X + 5} y={470} size={34} weight={800} o={clamp(practice) * items} color={'#f2efe6'}>
        195
      </T>
      <T x={ITEMS_X + 5} y={498} size={22} o={clamp(practice) * items} color={'#f2efe6'} weight={600}>
        practice questions
      </T>

      {/* the hidden test: a big sealed box, up at the right */}
      {box > 0.01 && (
        <g opacity={box} transform={`translate(${f2(BOX.x + (1 - box) * 60)},${BOX.y})`}>
          <rect x={-BOX.w / 2} y={-BOX.h / 2 + 22} width={BOX.w} height={BOX.h - 22} rx={12} fill="#141823" stroke="#525c70" strokeWidth={2} />
          {/* cards inside, seen once it opens */}
          {open > 0.01 &&
            [0, 1, 2, 3, 4].map((k) => <MiniCard key={k} x={-96 + k * 48} y={-BOX.h / 2 + 30 - open * 20} w={50} h={34} o={open} fill="#d9d3c4" />)}
          {/* the lid */}
          <g transform={`translate(${f2(open * 50)},${f2(-open * 18)}) rotate(${f2(open * 7)},${BOX.w / 2},${-BOX.h / 2 + 22})`} opacity={1 - open}>
            <rect x={-BOX.w / 2 - 6} y={-BOX.h / 2} width={BOX.w + 12} height={26} rx={7} fill="#1c2230" stroke="#525c70" strokeWidth={2} />
          </g>
          <Lock x={0} y={-12} s={0.9} closed={1 - open} o={1 - open} color="#8792a8" />
          <text x={0} y={open > 0.5 ? 22 : 44} fontSize={30} fontWeight={700} fill="#c4ccda" textAnchor="middle" fontFamily={FONT}>
            hidden test
          </text>
          <text x={0} y={open > 0.5 ? 56 : 78} fontSize={24} fontWeight={600} fill="#8792a8" textAnchor="middle" fontFamily={FONT}>
            3,900 questions
          </text>
        </g>
      )}
      {/* the builder's line to it, cut */}
      {reach > 0.01 && (
        <g opacity={clamp(reach * 2)}>
          {(() => {
            const a = { x: BUILDER.x, y: BUILDER.y - 6 };
            const b = { x: BOX.x - BOX.w / 2 - 16, y: BOX.y - 40 };
            const c = { x: (a.x + b.x) / 2, y: 34 };
            const mid = { x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y };
            const gap = cut * 34;
            return (
              <g>
                <path d={`M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}`} fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray={`${f2(470 - gap)} ${f2(gap * 2)} 2000`} pathLength={1000} opacity={0.8} />
                {cut > 0.01 && (
                  <g opacity={cut} transform={`translate(${f2(mid.x)},${f2(mid.y)})`}>
                    <line x1={-14} y1={-14} x2={14} y2={14} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
                    <line x1={14} y1={-14} x2={-14} y2={14} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* the 72 builds: two blocks to scale */}
      {tl > 0.01 && (
        <g>
          <Block x={BLOCKS[0].x} n={57} fill={ours} color={AMBER} cut={triple} o={tl} />
          <Block x={BLOCKS[1].x} n={15} fill={rest} color={BLOCKS[1].color} cut={triple} o={tl} />
          <T x={600} y={118} size={96} weight={800} anchor="end" o={tl}>
            72
          </T>
          <T x={614} y={118} size={34} anchor="start" o={tl} color={'#f2efe6'}>
            builds
          </T>
          <T x={600} y={162} size={26} o={tl * triple} color={'#f2efe6'} weight={600}>
            each setup built 3 times
          </T>
          <T x={BLOCKS[0].x + 100} y={BLOCK_BASE - 120} size={84} weight={800} anchor="start" o={tl * clamp(ours * 3)} color={AMBER}>
            57
          </T>
          <T x={BLOCKS[0].x + 104} y={BLOCK_BASE - 78} size={30} anchor="start" o={tl * clamp(ours * 3)} color={AMBER}>
            small model
          </T>
          <T x={BLOCKS[1].x + 100} y={BLOCK_BASE - 62} size={64} weight={800} anchor="start" o={tl * clamp(rest * 3)} color={BLOCKS[1].color}>
            15
          </T>
          <T x={BLOCKS[1].x + 104} y={BLOCK_BASE - 26} size={26} anchor="start" o={tl * clamp(rest * 3)} color={BLOCKS[1].color}>
            second target:
          </T>
          <T x={BLOCKS[1].x + 104} y={BLOCK_BASE + 4} size={26} anchor="start" o={tl * clamp(rest * 3)} color={BLOCKS[1].color}>
            {GEMINI}
          </T>
          {/* what a setup is, under the slabs (the paper's own definition, Section 5.2) */}
          <T x={600} y={BLOCK_BASE + 46} size={26} o={tl * triple} color={'#f2efe6'}>
            setup = builder + platform + target
          </T>
        </g>
      )}

      {/* the room, back half */}
      <Lattice {...lat} layer="back" />

      {/* practice cards behind or before the target, by where they are */}
      {practiceCards}

      {/* the target */}
      <Cube id={ID} x={LC.x} y={cubeY} size={40} yaw={0.6 + life * 9} o={cubeO} glow={bump(callPulse, 0, 0.6) + lock * bump(t, voice.on(5, 'never'), voice.on(5, 'never') + 2) * 0.6} />
      <Lock x={LC.x} y={cubeY + 6 + (1 - lock) * -24} closed={lock} o={lock * roomO} />

      {/* the room, front half */}
      <Lattice {...lat} layer="front" />

      {/* the target's name, under it on a dark backing so the rails don't cross it */}
      <Backed x={LC.x} y={nameY} w={lerp(330, 130, targetShort)} o={cubeO * (1 - lock) * (1 - smooth(readOut * 3))}>
        <T x={LC.x} y={nameY} size={28} color={BLUE} o={1 - targetShort}>
          target = the small model
        </T>
        <T x={LC.x} y={nameY} size={30} color={BLUE} o={targetShort}>
          target
        </T>
      </Backed>
      <Backed x={LC.x} y={nameY} w={250} o={lock * roomO}>
        <T x={LC.x} y={nameY} size={28} color={BLUE}>
          model: unchanged
        </T>
      </Backed>

      {/* the hidden cards heading for the target */}
      {streamCards}

      {/* a pulse when the target is called */}
      {callPulse > 0.01 && callPulse < 1 && (
        <circle cx={LC.x} cy={LC.y} r={f2(40 + callPulse * 120)} fill="none" stroke={BLUE} strokeWidth={3} opacity={(1 - callPulse) * 0.8} />
      )}

      {/* the question card (line 4) */}
      {qO > 0.01 && (
        <Card x={qp.x} y={qp.y} w={170} h={110} s={qp.s} o={qO} right={clamp(q1 - 2.6) * 1.2}>
          <KeysFace answer={clamp((q1 - 2.3) * 2)} />
        </Card>
      )}
      <T x={330} y={LC.y + 14} size={22} color={MUTED} weight={500} o={clamp(q1 * 2) * (1 - clamp(q1 - 0.6) * 1.5)}>
        an example
      </T>

      {/* line 5: the question reshaped at the door; the answer cut down at the other */}
      {ask > 0.01 && l5 > 0.01 && (
        <g opacity={l5}>
          {(() => {
            const x = lerp(askX - 260, askX - 90, smooth(ask));
            const rot = lerp(-14, 0, smooth((ask - 0.45) / 0.4));
            const w = lerp(210, 150, smooth((ask - 0.45) / 0.4));
            return (
              <Card x={x} y={LC.y - 70} w={w} h={92} rot={rot} s={0.95}>
                <KeysFace />
              </Card>
            );
          })()}
          <line x1={askX} y1={LC.y - 132} x2={askX} y2={LC.y - 8} stroke={AMBER} strokeWidth={5} strokeLinecap="round" opacity={0.95} />
          <T x={askX - 90} y={LC.y + 28} size={30} color={AMBER}>
            ask
          </T>
        </g>
      )}
      {readOut > 0.01 && l5 > 0.01 && (
        <g opacity={l5}>
          <line x1={readX} y1={READ_Y - 34} x2={readX} y2={READ_Y + 34} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
          {/* the raw answer: a long run of words on a dark pill; past the gate only one word is kept */}
          {(() => {
            const right = lerp(LC.x + 40, readX - 12, smooth(readOut));
            const W = 318;
            const o = (1 - trim) * smooth(readOut * 2);
            if (o <= 0.01) return null;
            return (
              <g opacity={o} transform={`translate(0,${f2(trim * 30)})`}>
                <rect x={f2(right - W)} y={READ_Y - 22} width={W} height={40} rx={20} fill="#0d1a2c" stroke={BLUE} strokeWidth={1.5} />
                <text x={f2(right - 14)} y={READ_Y + 6} fontSize={22} fontFamily={FONT} fontWeight={600} fill={BLUE} textAnchor="end">
                  {RAW}
                </text>
              </g>
            );
          })()}
          <T x={lerp(LC.x + 40, readX - 12, smooth(readOut)) - 159} y={READ_Y + 50} size={22} color={MUTED} weight={500} o={smooth(readOut) * (1 - trim)}>
            an example
          </T>
          <text x={f2(readX + 20 + trim * 24)} y={READ_Y + 12} fontSize={36} fontFamily={FONT} fontWeight={800} fill={'#f2efe6'} opacity={trim}>
            drawer
          </text>
          <T x={readX + 2} y={READ_Y + 74} size={30} color={AMBER} o={trim}>
            read
          </T>
        </g>
      )}

      {/* the hidden card whose answer nobody can see (line 8), lifted out of the box */}
      {hidden > 0.01 && (
        <g opacity={hidden}>
          <Card x={1060} y={lerp(300, 380, smooth(hidden))} w={230} h={150} rot={4}>
            <g>
              <rect x={-80} y={-44} width={150} height={7} rx={3.5} fill="#9a9384" />
              <rect x={-80} y={-26} width={110} height={7} rx={3.5} fill="#9a9384" />
              <text x={-80} y={34} fontSize={24} fontWeight={700} fill={INKD} fontFamily={FONT}>
                answer:
              </text>
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <rect key={k} x={14 + k * 12} y={14} width={9} height={28} rx={3} fill="#3a3a3a" opacity={0.75} />
              ))}
            </g>
          </Card>
          <T x={1060} y={500} size={26} color={'#c4ccda'}>
            answer hidden
          </T>
        </g>
      )}

      {/* words over the room */}
      <T x={LC.x} y={84} size={34} color={AMBER} o={step > 0 ? 1 : 0} key={stepWord}>
        {stepWord}
      </T>
      <T x={LC.x} y={84} size={38} color={AMBER} weight={700} o={harness * (1 - clamp(tile * 3)) * (1 - general)}>
        harness
      </T>
      <T x={BOX.x} y={BOX.y + BOX.h / 2 + 44} size={32} color={'#f2efe6'} o={oneShot}>
        one shot
      </T>
      <T x={LC.x} y={84} size={36} color={'#f2efe6'} o={general}>
        <tspan fill={AMBER}>harness:</tspan> rules, not answers
      </T>

      {/* the results row under the box (line 3) */}
      <T x={BOX.x} y={RESULT_Y + 58} size={24} color={MUTED} weight={500} o={clamp(run * 3) * results * (1 - judge)}>
        results
      </T>
      <T x={BOX.x} y={RESULT_Y + 58} size={26} color={BAD} o={judge * results}>
        wrong
      </T>
    </g>
  );
}
export const vizScene = () => scene;
