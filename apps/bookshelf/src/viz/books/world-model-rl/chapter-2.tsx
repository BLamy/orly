// The Imagined Experiment, chapter 2: the eight groups stream through a violet lens (the world model)
// instead of the amber sandbox; two rows are anchored and also run for real, and each anchored
// trajectory leaves a pair of beads whose gaps are the anchor signal.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  BLUE,
  Bead,
  CastDefs,
  DIM,
  Dot,
  INK,
  Label,
  Lens,
  MONO,
  Pair,
  RED,
  ROW_TINTS,
  Sandbox,
  VIOLET,
  clamp,
  easeOut,
  hash,
  lensPath,
  lerp,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'world-model-rl-2';

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const colX = (c: number) => 166 + c * 35;
const rowY = (r: number) => 150 + r * 45;
const LANE_END = colX(7) + 22;
const LX = 600;
const LY = 310;
const LW = 150;
const LH = 360;
const BAR_X = 722;
const BAR_LEN = 440;
// Predicted scores for the eight groups (an example, from the plan)
const SCORES = [0.18, 0.42, 0.31, 0.67, 0.56, 0.74, 0.49, 0.86];
const ANCHORS = [2, 6];
const SBX = 1160; // the real sandbox, top right
const SBY = 150;
// the pair chart (line 7)
const CH_X = 850;
const chY = (v: number) => 470 - v * 330;
// the pool (line 8): 6 × 6 slots, an example size
const poolX = (k: number) => 840 + (k % 6) * 54;
const poolY = (k: number) => 176 + Math.floor(k / 6) * 54;
const CAP_Y = 176 + 3 * 54 + 27;
// the row of pairs (lines 9 and 10)
const PAIR_N = 10;
const pairX = (k: number) => 260 + k * 92;
const TRUTH_Y = 180;

function arcPath(endY: number, endX = LANE_END + 6): string {
  return `M${SBX - 44} ${SBY} C ${SBX - 250} ${20}, ${560} ${20}, ${endX} ${endY}`;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (ref: ChannelRef<number>, to: number, at: number, dur = 0.5, e = ease.enter) => tl.tween(ref, to, { at, dur, ease: e });

  // line 0
  const field = ch('field');
  const pulse0 = ch('pulse');
  const wallGo = ch('wall away');
  const lensIn = ch('lens in');
  const predicts = ch('predicts label');
  on(field, 1, 0, 0.5);
  on(pulse0, 1, voice.on(0, 'same') - 0.1, 1.2, ease.linear);
  on(wallGo, 1, voice.on(0, 'replace') - 0.1, 1.2, ease.move);
  on(lensIn, 1, voice.on(0, 'model') - 0.1, 0.9, ease.move);
  on(predicts, 1, voice.on(0, 'predicts') - 0.1, 0.5);

  // line 1: same contract
  const plugs = ch('plugs');
  const match = ch('match');
  const dropIn = ch('drop in');
  const l1out = ch('line 1 out');
  on(plugs, 1, voice.on(1, 'service') - 0.1, 0.6);
  on(match, 1, voice.on(1, 'same') - 0.1, 1.0, ease.move);
  on(dropIn, 1, voice.on(1, 'real') - 0.1, 0.5);
  on(l1out, 1, voice.end(1) + 0.1, 0.6);

  // line 2: read, don't run
  const one = ch('one dot');
  const stop = ch('clock stops');
  const cards = ch('cards');
  const blink = ch('blink');
  const record = ch('record');
  const recOut = ch('record out');
  on(one, 1, voice.at(2) - 0.4, 0.6, ease.move);
  on(stop, 1, voice.on(2, 'running') - 0.1, 0.6);
  on(cards, 1, voice.on(2, 'reads') - 0.1, 2.4, ease.linear);
  tl.set(blink, 1, voice.on(2, 'predicts'));
  on(blink, 0, voice.on(2, 'predicts'), 0.7);
  on(record, 1, voice.on(2, 'predicts') - 0.1, 1.8, ease.linear);
  on(recOut, 1, voice.end(2) + 0.2, 0.5);

  // line 3: one engine, one batch
  const streams = ch('streams');
  const merge = ch('merge');
  const batch = ch('batch');
  const bars = ch('bars');
  const queue = ch('queue ghost');
  on(streams, 1, voice.at(3) - 0.1, 0.6);
  on(merge, 1, voice.on(3, 'one') - 0.1, 0.9, ease.move);
  on(batch, 1, voice.on(3, 'batches') - 0.1, 1.4, ease.move);
  on(bars, 1, voice.on(3, 'all') - 0.1, 1.2, ease.move);
  on(queue, 1, voice.on(3, 'none') - 0.1, 0.4);
  on(queue, 2, voice.on(3, 'single') - 0.1, 1.2, ease.linear);

  // line 4: same frozen backbone, no teacher
  const barsHide = ch('bars hide');
  const tags = ch('tags');
  const agent = ch('agent');
  const frozen = ch('frozen');
  const teacher = ch('teacher');
  const teacherX = ch('teacher crossed');
  const teacherDrop = ch('teacher drop');
  const l4out = ch('line 4 out');
  on(barsHide, 1, voice.at(4) - 0.2, 0.5);
  on(tags, 1, voice.on(4, 'each') - 0.1, 0.5, ease.pop);
  on(agent, 1, voice.on(4, 'same') - 0.1, 1.0, ease.move);
  on(frozen, 1, voice.on(4, 'frozen') - 0.1, 0.5, ease.pop);
  on(teacher, 1, voice.on(4, 'No') - 0.1, 0.5);
  on(teacherX, 1, voice.on(4, 'teacher') - 0.1, 0.4, ease.pop);
  on(teacherDrop, 1, voice.on(4, 'supplies'), 1.0, ease.move);
  on(l4out, 1, voice.end(4) + 0.1, 0.5);
  on(barsHide, 0, voice.at(5) - 0.1, 0.6);

  // line 5: a guess; buy a thin stream of truth
  const wobble = ch('wobble');
  const guess = ch('guess');
  const sandbox = ch('sandbox');
  const stream = ch('real stream');
  on(wobble, 1, voice.at(5), 0.6);
  on(guess, 1, voice.on(5, 'not') - 0.1, 0.5);
  on(sandbox, 1, voice.on(5, 'scheduler') - 0.1, 0.6, ease.pop);
  on(stream, 1, voice.on(5, 'small') - 0.1, 1.2, ease.draw);

  // line 6: two anchor groups
  const anchors = ch('anchors');
  const both = ch('both graders');
  on(anchors, 1, voice.on(6, 'anchors') - 0.1, 0.7, ease.move);
  on(both, 1, voice.on(6, 'visit') - 0.1, 0.6);

  // line 7: a pair
  const barsOut = ch('bars out');
  const chart = ch('chart');
  const vBead = ch('violet bead');
  const aBead = ch('amber bead');
  const join = ch('join');
  on(barsOut, 1, voice.end(6) + 0.1, 0.6);
  on(chart, 1, voice.at(7) - 0.1, 0.6);
  on(vBead, 1, voice.on(7, 'world') - 0.1, 0.9, ease.move);
  on(aBead, 1, voice.on(7, 'sandbox') - 0.1, 0.9, ease.move);
  on(join, 1, voice.on(7, 'measured') - 0.1, 0.4);
  const chartOut = ch('chart out');
  on(chartOut, 1, voice.end(7) + 0.1, 0.5);

  // line 8: the cap of 24
  const pool = ch('pool');
  const cap = ch('cap');
  const fill = ch('fill');
  const push = ch('push');
  on(pool, 1, voice.at(8) - 0.1, 0.8, ease.move);
  on(cap, 1, voice.on(8, 'cap') - 0.1, 0.6, ease.draw);
  on(fill, 1, voice.on(8, 'prevents') - 0.1, 1.8, ease.linear);
  on(push, 1, voice.on(8, 'swallowing') - 0.1, 3.0, ease.linear);
  const poolOut = ch('pool out');
  on(poolOut, 1, voice.end(8) + 0.1, 0.5);

  // line 9: plenty and scarce, offset and jitter
  const plenty = ch('plenty');
  const scarce = ch('scarce');
  const fieldOut = ch('field out');
  const row = ch('pairs row');
  const offset = ch('offset');
  const jitter = ch('jitter');
  on(plenty, 1, voice.on(9, 'cheap') - 0.1, 0.5);
  on(scarce, 1, voice.on(9, 'real') - 0.1, 0.5);
  on(fieldOut, 1, voice.on(9, 'But') - 0.2, 0.4);
  on(row, 1, voice.on(9, 'pairs'), 0.8, ease.move);
  on(offset, 1, voice.on(9, 'systematic') - 0.1, 1.8, ease.move);
  on(jitter, 1, voice.on(9, 'random') - 0.1, 0.5);

  // line 10: the anchor signal
  const thread = ch('thread');
  const sig = ch('signal');
  const tagsBN = ch('bias noise tags');
  const every = ch('every correction');
  on(thread, 1, voice.at(10) - 0.2, 1.0, ease.move);
  on(sig, 1, voice.on(10, 'anchor') - 0.1, 1.2, ease.linear);
  on(tagsBN, 1, voice.on(10, 'correction') - 0.1, 0.6, ease.pop);
  on(every, 1, voice.on(10, 'learned') - 0.1, 0.5);

  return {
    tl, life, field, pulse0, wallGo, lensIn, predicts, plugs, match, dropIn, l1out, one, stop, cards, blink, record, recOut,
    streams, merge, batch, bars, queue, barsHide, tags, agent, frozen, teacher, teacherX, teacherDrop, l4out, wobble, guess,
    sandbox, stream, anchors, both, barsOut, chart, vBead, aBead, join, chartOut, pool, cap, fill, push, poolOut, plenty,
    scarce, fieldOut, row, offset, jitter, thread, sig, tagsBN, every,
  };
}
const scene = buildScene();

/** point on a cubic bezier */
function bez(p0: number[], p1: number[], p2: number[], p3: number[], t: number): [number, number] {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const fieldOut = g(scene.fieldOut);
  const field = g(scene.field) * (1 - fieldOut);
  const lensIn = g(scene.lensIn);
  const wallGo = g(scene.wallGo);
  const l1out = g(scene.l1out);
  const pulse0 = g(scene.pulse0);
  const streams = g(scene.streams) * (1 - fieldOut);
  const merge = g(scene.merge);
  const batch = g(scene.batch);
  const anchors = g(scene.anchors) * (1 - fieldOut);
  const both = g(scene.both);
  const barsVis = g(scene.bars) * (1 - g(scene.barsHide)) * (1 - g(scene.barsOut));
  const wobble = g(scene.wobble);
  const blink = g(scene.blink);

  const out: ReactNode[] = [];

  // ---- the field of 64 trajectories, 8 lanes
  if (field > 0.01) {
    for (let r = 0; r < 8; r++) {
      const isA = ANCHORS.includes(r);
      for (let c = 0; c < 8; c++) {
        const p = pulse0 > 0 && pulse0 < 1 ? Math.exp(-(((c / 7 - (pulse0 * 1.4 - 0.2)) / 0.12) ** 2)) : 0;
        out.push(<Dot key={`d${r}-${c}`} id={ID} x={colX(c)} y={rowY(r)} r={10 * (1 + 0.05 * Math.sin(life * 2 + r + c))} lit={p} tint={ROW_TINTS[r]} opacity={field} />);
      }
      if (isA && anchors > 0.01) {
        out.push(
          <rect key={`ar${r}`} x={colX(0) - 22} y={rowY(r) - 19} width={colX(7) - colX(0) + 44} height={38} rx={19} fill="none" stroke={AMBER} strokeWidth={3} opacity={anchors} />,
        );
      }
    }
  }

  // ---- line 0: the real sandbox wall, then the lens in its place
  const wallX = lerp(LX, 1130, smooth(wallGo));
  const wallOp = (1 - l1out) * field;
  const wall: ReactNode[] = [];
  if (wallOp > 0.01) {
    for (let r = 0; r < 8; r++) {
      wall.push(<Sandbox key={`w${r}`} id={ID} x={wallX} y={rowY(r)} s={38} hand={hash(r, 2) + life * (0.2 + hash(r, 5) * 0.4)} grey={wallGo > 0.5 ? 1 : 0} opacity={wallOp * lerp(1, 0.75, wallGo)} />);
    }
  }
  const lensY = lerp(-260, LY, smooth(lensIn));

  // ---- line 1: plugs
  const plugs = g(scene.plugs) * (1 - l1out);
  const match = g(scene.match);
  const plugYs = [230, 370];
  const plugNames = ['GET /health', 'POST /grade'];

  // ---- line 2: one trajectory, read not run
  const one = g(scene.one) * (1 - g(scene.recOut));
  const stop = g(scene.stop);
  const cards = g(scene.cards);
  const record = g(scene.record) * (1 - g(scene.recOut));
  const oneU = smooth(g(scene.one));
  const oneX = lerp(colX(7), 470, oneU);
  const oneY = lerp(rowY(0), 96, oneU);
  const recRows = ['status: valid', 'quality: mid', 'feedback: …', 'confidence: …'];

  // ---- line 3: streams into one engine
  const flow: ReactNode[] = [];
  if (streams > 0.01) {
    let d = '';
    for (let r = 0; r < 8; r++) {
      for (let k = 0; k < 4; k++) {
        const p = (life * 0.45 + k / 4 + r * 0.11) % 1;
        const x = lerp(LANE_END + 8, LX - 20, p);
        const yEnd = lerp(rowY(r), LY + (rowY(r) - LY) * 0.25, merge);
        const y = lerp(rowY(r), yEnd, smooth(p));
        const rr = 3.5 + 1.5 * Math.sin(p * Math.PI);
        d += `M${(x - rr).toFixed(1)} ${y.toFixed(1)}a${rr} ${rr} 0 1 0 ${2 * rr} 0a${rr} ${rr} 0 1 0 ${-2 * rr} 0`;
      }
    }
    flow.push(<path key="flow" d={d} fill="#d9ccff" opacity={0.75 * streams} />);
  }
  const queue = g(scene.queue);
  const queueOp = queue <= 1 ? queue : 1 - (queue - 1);

  // ---- line 4
  const l4out = g(scene.l4out);
  const tags = g(scene.tags) * (1 - l4out);
  const agent = g(scene.agent) * (1 - l4out);
  const agentX = lerp(LX, 930, smooth(g(scene.agent)));
  const frozen = g(scene.frozen) * (1 - l4out);
  const teacher = g(scene.teacher) * (1 - g(scene.teacherDrop));
  const teacherY = 270 + smooth(g(scene.teacherDrop)) * 220;

  // ---- line 5 & 6: the real stream
  const sandbox = g(scene.sandbox) * (1 - g(scene.pool));
  const stream = g(scene.stream) * (1 - fieldOut);
  const sbHand = 0.1 + life * 0.35;

  // ---- line 7: the pair chart
  const chartOp = g(scene.chart) * (1 - g(scene.chartOut));
  const vB = smooth(g(scene.vBead));
  const aB = smooth(g(scene.aBead));
  const vbx = lerp(LX, CH_X + 80, vB);
  const vby = lerp(LY, chY(0.42), vB) - Math.sin(vB * Math.PI) * 60;
  const abx = lerp(SBX, CH_X + 230, aB);
  const aby = lerp(SBY, chY(0.5), aB) - Math.sin(aB * Math.PI) * 30;
  const join = g(scene.join);
  const trajU = smooth(g(scene.chart));
  const trX = lerp(LANE_END, CH_X + 155, trajU);
  const trY = lerp(rowY(ANCHORS[0]), chY(0.46), trajU) - Math.sin(trajU * Math.PI) * 80;

  // ---- line 8: the pool and its cap
  const poolOp = g(scene.pool) * (1 - g(scene.poolOut));
  const cap = g(scene.cap);
  const fill = g(scene.fill);
  const push = g(scene.push);
  const filled = Math.floor(fill * 24 + 0.0001);

  // ---- line 9: plenty, scarce, then the pairs row
  const plenty = g(scene.plenty) * (1 - fieldOut);
  const scarce = g(scene.scarce) * (1 - fieldOut);
  const rowU = g(scene.row);
  const offset = g(scene.offset);
  const jitter = g(scene.jitter);
  const thread = g(scene.thread);
  const sig = g(scene.sig);
  const tagsBN = g(scene.tagsBN);
  const every = g(scene.every);

  const pairs: ReactNode[] = [];
  if (rowU > 0.01) {
    for (let k = 0; k < PAIR_N; k++) {
      const u = easeOut(stag(rowU, k, PAIR_N, 4));
      if (u <= 0.01) continue;
      const x = pairX(k);
      const off = lerp(80, 220, k / (PAIR_N - 1)) * offset + 80 * (1 - offset);
      const jit = (Math.sin(life * 4.2 + k * 2.3) * 18 + (hash(k, 4) - 0.5) * 30) * jitter * (1 - thread * 0.6);
      const ay = lerp(TRUTH_Y, 300, thread);
      const vy = lerp(TRUTH_Y + off + jit, 300 + 20 + off * 0.3 + jit, thread);
      pairs.push(<Pair key={`p${k}`} x1={x} y1={vy} x2={x} y2={ay} r={lerp(19, 12, thread)} opacity={u} />);
    }
  }
  const sketchOp = clamp(offset * 3) * (1 - thread);
  const namesOp = clamp(rowU * 2 - 1) * (1 - thread);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the real stream (lines 5–8) */}
      {stream > 0.01 && (
        <g opacity={stream}>
          {[0, 1].map((k) => {
            const endY = lerp(135, rowY(ANCHORS[k]), smooth(anchors > 0 ? g(scene.anchors) : 0));
            return (
              <path key={k} d={arcPath(endY)} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray="8 10" strokeDashoffset={-life * 40} opacity={0.85} pathLength={undefined} />
            );
          })}
          {both > 0.01 &&
            [0, 1].map((k) =>
              [0, 1, 2].map((j) => {
                const p = (life * 0.35 + j / 3 + k * 0.17) % 1;
                const [x, y] = bez([LANE_END + 6, rowY(ANCHORS[k])], [560, 20], [SBX - 250, 20], [SBX - 44, SBY], p);
                return <Bead key={`${k}-${j}`} x={x} y={y} r={6} color={AMBER} opacity={both} />;
              }),
            )}
        </g>
      )}

      {out}
      {flow}

      {/* the single-file queue, a ghost from chapter 1 */}
      {queueOp > 0.01 && (
        <g opacity={queueOp * 0.9}>
          {Array.from({ length: 11 }, (_, k) => (
            <rect key={k} x={170 + k * 30} y={86} width={24} height={24} rx={5} fill="none" stroke="#7b8599" strokeWidth={2} />
          ))}
          <line x1={160} y1={98} x2={lerp(160, 510, clamp((queue - 1) * 2))} y2={98} stroke={RED} strokeWidth={3} opacity={queue > 1 ? 1 : 0} />
          <Label x={340} y={70} size={26} anchor="middle" color={INK}>
            no single-file queue
          </Label>
        </g>
      )}

      {wall}
      <Label x={wallX} y={96} size={28} anchor="middle" color={wallGo > 0.5 ? DIM : AMBER} weight={600} opacity={wallOp}>
        real sandbox
      </Label>

      {/* the world model */}
      {lensIn > 0.01 && <Lens id={ID} cx={LX} cy={lensY} w={LW} h={LH} glow={blink + clamp(batch * (1 - batch) * 4) * 0.6} phase={life} opacity={1 - fieldOut} />}
      <Label x={LX} y={lensY - LH / 2 - 16} size={32} anchor="middle" color={VIOLET} weight={700} opacity={lensIn * (1 - fieldOut) * (1 - g(scene.queue) * 0 )}>
        world model
      </Label>
      <Label x={LX + 90} y={LY + 172} size={26} color={INK} opacity={g(scene.predicts) * (1 - g(scene.plugs))}>
        predicts the result
      </Label>

      {/* line 1: the same two sockets */}
      {plugs > 0.01 &&
        plugYs.map((y, k) => {
          const mx = lerp(LX + 70, wallX - 30, match);
          return (
            <g key={k} opacity={plugs}>
              <rect x={LX + 62} y={y - 14} width={26} height={28} rx={5} fill={VIOLET} />
              <rect x={wallX - 46} y={y - 14} width={26} height={28} rx={5} fill="#9ca3af" opacity={0.9} />
              <line x1={LX + 88} y1={y} x2={mx} y2={y} stroke={INK} strokeWidth={2} strokeDasharray="6 6" opacity={0.7 * match} />
              <Label x={(LX + 88 + wallX - 46) / 2} y={y - 24} size={28} anchor="middle" font={MONO}>
                {plugNames[k]}
              </Label>
            </g>
          );
        })}
      <Label x={(LX + 88 + wallX - 46) / 2} y={470} size={28} anchor="middle" color={VIOLET} weight={600} opacity={g(scene.dropIn) * (1 - l1out)}>
        drop-in replacement
      </Label>

      {/* line 2: one trajectory is read, not run */}
      {one > 0.01 && (
        <g opacity={one}>
          <Sandbox id={ID} x={oneX} y={oneY} s={46} hand={0.15 + Math.min(life, voice.on(2, 'running') + 0.3) * 0.5} opacity={1 - stop} />
          <Dot id={ID} x={oneX} y={oneY} r={12} tint={ROW_TINTS[1]} lit={0.3} />
          <Label x={oneX - 40} y={oneY + 9} size={26} anchor="end" color={INK} opacity={stop * (1 - cards)}>
            no code is run
          </Label>
          {cards > 0.01 &&
            ['task', 'solution'].map((t, k) => {
              const u = smooth(clamp(cards * 1.6 - k * 0.6));
              const x = lerp(oneX - 110, LX - 20, u);
              const y = lerp(oneY + 64 + k * 56, LY - 40 + k * 60, u);
              return (
                <g key={t} opacity={1 - clamp((u - 0.8) * 5)}>
                  <rect x={x - 62} y={y - 22} width={124} height={44} rx={10} fill="#1b1730" stroke={VIOLET} strokeWidth={2} />
                  <Label x={x} y={y + 9} size={26} anchor="middle">
                    {t}
                  </Label>
                </g>
              );
            })}
        </g>
      )}
      {record > 0.01 && (
        <g opacity={clamp(record * 4)}>
          <rect x={LX + 110} y={170} width={330} height={200} rx={16} fill="#17132a" stroke={VIOLET} strokeWidth={2.5} />
          <Label x={LX + 275} y={156} size={22} anchor="middle" color={DIM}>
            an example record
          </Label>
          {recRows.map((t, k) => (
            <Label key={t} x={LX + 132} y={214 + k * 44} size={26} font={MONO} opacity={clamp(record * 5 - k)}>
              {t}
            </Label>
          ))}
        </g>
      )}

      {/* line 3: the batch rides through */}
      {batch > 0.01 && batch < 0.999 && (
        <g>
          {Array.from({ length: 8 }, (_, r) => (
            <circle key={r} cx={lerp(LX - 40, LX + 40, smooth(batch))} cy={LY + (r - 3.5) * 32} r={8} fill="#ffffff" opacity={Math.sin(batch * Math.PI)} />
          ))}
        </g>
      )}
      {barsVis > 0.01 && (
        <g opacity={barsVis}>
          <line x1={BAR_X} y1={rowY(0) - 22} x2={BAR_X} y2={rowY(7) + 22} stroke={DIM} strokeWidth={2} />
          {SCORES.map((v, r) => {
            const w = BAR_LEN * v * easeOut(stag(g(scene.bars), 0, 1, 0)) * (1 + 0.05 * wobble * Math.sin(life * 3.1 + r * 1.7));
            return (
              <g key={r}>
                <rect x={BAR_X} y={rowY(r) - 10} width={Math.max(0, w)} height={20} rx={10} fill={VIOLET} opacity={0.9} />
                <rect x={BAR_X + 6} y={rowY(r) - 7} width={Math.max(0, w - 12)} height={4} rx={2} fill="#ffffff" opacity={0.3} />
              </g>
            );
          })}
          <Label x={BAR_X} y={rowY(0) - 34} size={28} color={VIOLET} weight={600}>
            predicted score
          </Label>
          <Label x={BAR_X + BAR_LEN} y={rowY(7) + 48} size={22} anchor="end" color={DIM}>
            example values
          </Label>
          <Label x={BAR_X + 270} y={rowY(0) + 9} size={28} color={INK} opacity={g(scene.guess)}>
            a guess
          </Label>
        </g>
      )}

      {/* line 4: the same backbone, frozen; no teacher */}
      {tags > 0.01 &&
        ['4B', '9B'].map((t, k) => (
          <g key={t} opacity={tags}>
            <rect x={LX - 34} y={170 + k * 50 - 20} width={68} height={38} rx={19} fill="#140f26" stroke="#efe8ff" strokeWidth={2} />
            <Label x={LX} y={170 + k * 50 + 9} size={26} anchor="middle" weight={700}>
              {t}
            </Label>
          </g>
        ))}
      {agent > 0.01 && (
        <g opacity={agent}>
          <path d={lensPath(agentX, LY, LW * 0.8, LH * 0.8)} fill={BLUE} fillOpacity={0.25} stroke={BLUE} strokeWidth={3} />
          <Label x={agentX} y={LY + LH * 0.4 + 40} size={30} anchor="middle" color={BLUE} weight={600}>
            agent
          </Label>
          <Label x={(LX + agentX) / 2 + 6} y={LY - 30} size={26} anchor="middle" opacity={clamp(g(scene.agent) * 3 - 2)}>
            same
          </Label>
          <Label x={(LX + agentX) / 2 + 6} y={LY + 4} size={26} anchor="middle" opacity={clamp(g(scene.agent) * 3 - 2)}>
            backbone
          </Label>
        </g>
      )}
      {frozen > 0.01 && (
        <g opacity={frozen}>
          <path d={`M${LX - 14} ${LY + 92}v-12a14 14 0 0 1 28 0v12`} fill="none" stroke="#efe8ff" strokeWidth={4} />
          <rect x={LX - 22} y={LY + 90} width={44} height={34} rx={6} fill="#efe8ff" />
          <Label x={LX + 60} y={LY + 118} size={28} color={INK} weight={600}>
            frozen
          </Label>
        </g>
      )}
      {teacher > 0.01 && (
        <g opacity={teacher}>
          <path d={lensPath(1140, teacherY, 120, 330)} fill="#6b7280" fillOpacity={0.18} stroke="#9ca3af" strokeWidth={3} strokeDasharray="10 8" />
          <Label x={1140} y={teacherY - 190} size={28} anchor="middle" color={DIM}>
            stronger teacher
          </Label>
          {g(scene.teacherX) > 0.01 && (
            <path d={`M${1090} ${teacherY - 60}L${1190} ${teacherY + 60}M${1190} ${teacherY - 60}L${1090} ${teacherY + 60}`} stroke={RED} strokeWidth={8} strokeLinecap="round" opacity={g(scene.teacherX)} />
          )}
        </g>
      )}

      {/* the real sandbox (lines 5–7) */}
      {sandbox > 0.01 && (
        <g>
          <Sandbox id={ID} x={SBX} y={SBY} s={lerp(40, 84, g(scene.sandbox))} hand={sbHand} opacity={sandbox} />
          <Label x={SBX} y={SBY + 72} size={26} anchor="middle" color={AMBER} weight={600} opacity={sandbox}>
            real sandbox
          </Label>
          <Label x={SBX} y={SBY + 106} size={24} anchor="middle" color={INK} opacity={stream * (1 - anchors) * (1 - g(scene.pool))}>
            a thin stream
          </Label>
        </g>
      )}

      {/* line 6 labels */}
      {anchors > 0.01 && (
        <g opacity={anchors}>
          {ANCHORS.map((r) => (
            <Label key={r} x={colX(0) - 30} y={rowY(r) + 9} size={26} anchor="end" color={AMBER} weight={600}>
              anchor
            </Label>
          ))}
          <Label x={(colX(0) + colX(7)) / 2} y={104} size={30} anchor="middle" opacity={1 - g(scene.chart)}>
            2 anchor groups per step
          </Label>
        </g>
      )}

      {/* line 7: one pair */}
      {chartOp > 0.01 && (
        <g opacity={chartOp}>
          <line x1={CH_X} y1={chY(0)} x2={CH_X} y2={chY(1)} stroke={DIM} strokeWidth={2} />
          <Label x={CH_X - 12} y={chY(0) + 8} size={22} anchor="end" color={DIM}>
            0
          </Label>
          <Label x={CH_X - 12} y={chY(1) + 8} size={22} anchor="end" color={DIM}>
            1
          </Label>
          <Label x={CH_X + 330} y={chY(0) + 2} size={22} anchor="end" color={DIM}>
            example values
          </Label>
          {join > 0.01 && <line x1={vbx} y1={vby} x2={abx} y2={aby} stroke="#d8cfe8" strokeWidth={5} strokeLinecap="round" opacity={join * 0.8} />}
          {vB > 0.01 && <Bead x={vbx} y={vby} r={18} color={VIOLET} />}
          {aB > 0.01 && <Bead x={abx} y={aby} r={18} color={AMBER} />}
          <Label x={CH_X + 80} y={chY(0.42) + 56} size={30} anchor="middle" color={VIOLET} weight={700} opacity={clamp(vB * 3 - 2)}>
            0.42
          </Label>
          <Label x={CH_X + 80} y={chY(0.42) + 88} size={24} anchor="middle" color={INK} opacity={clamp(vB * 3 - 2)}>
            predicted
          </Label>
          <Label x={CH_X + 230} y={chY(0.5) + 56} size={30} anchor="middle" color={AMBER} weight={700} opacity={clamp(aB * 3 - 2)}>
            0.50
          </Label>
          <Label x={CH_X + 230} y={chY(0.5) + 88} size={24} anchor="middle" color={INK} opacity={clamp(aB * 3 - 2)}>
            measured
          </Label>
          <Dot id={ID} x={trX} y={trY} r={16} tint={ROW_TINTS[ANCHORS[0]]} />
          <circle cx={trX} cy={trY} r={26} fill="none" stroke={AMBER} strokeWidth={3} />
          <Label x={trX} y={trY - 46} size={30} anchor="middle" weight={600} opacity={clamp(trajU * 3 - 2)}>
            a pair
          </Label>
        </g>
      )}

      {/* line 8: the pool and its cap */}
      {poolOp > 0.01 && (
        <g opacity={poolOp}>
          {Array.from({ length: 36 }, (_, k) => {
            const lit = k < filled;
            const appear = clamp(g(scene.pool) * 36 * 1.5 - k * 0.5);
            return lit ? (
              <Sandbox key={k} id={ID} x={poolX(k)} y={poolY(k)} s={44} hand={hash(k, 7) + life * (0.2 + hash(k, 1) * 0.4)} />
            ) : (
              <rect key={k} x={poolX(k) - 22} y={poolY(k) - 22} width={44} height={44} rx={9} fill="none" stroke="#3d4659" strokeWidth={2} opacity={appear} />
            );
          })}
          {cap > 0.01 && (
            <g>
              <line x1={poolX(0) - 40} y1={CAP_Y} x2={lerp(poolX(0) - 40, poolX(5) + 40, cap)} y2={CAP_Y} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" />
              <Label x={(poolX(0) + poolX(5)) / 2} y={132} size={32} anchor="middle" weight={700}>
                24 at a time
              </Label>
              <Label x={poolX(5) + 30} y={poolY(35) + 62} size={22} anchor="end" color={DIM}>
                pool size: an example
              </Label>
            </g>
          )}
          {push > 0.01 &&
            [0, 1, 2, 3, 4].map((j) => {
              const p = (push * 3 + j / 5) % 1;
              const x = poolX(1 + j);
              const y = CAP_Y - 70 + Math.abs(Math.sin(p * Math.PI)) * 58;
              return <Bead key={j} x={x} y={y} r={8} color={AMBER} opacity={push > 0.98 ? 0 : 0.9} />;
            })}
        </g>
      )}

      {/* line 9: plenty and scarce */}
      {plenty > 0.01 && (
        <g opacity={plenty}>
          {Array.from({ length: 18 }, (_, k) => {
            const p = (life * 0.5 + k / 18) % 1;
            return <Bead key={k} x={lerp(LX + 60, 1180, p)} y={LY + (hash(k, 3) - 0.5) * 300} r={7} color={VIOLET} opacity={Math.sin(p * Math.PI)} />;
          })}
          <Label x={940} y={250} size={36} anchor="middle" color={VIOLET} weight={700}>
            cheap: plenty
          </Label>
        </g>
      )}
      {scarce > 0.01 && (
        <g opacity={scarce}>
          <Sandbox id={ID} x={1120} y={400} s={56} hand={life * 0.35} />
          <Label x={1080} y={412} size={36} anchor="end" color={AMBER} weight={700}>
            real: scarce
          </Label>
        </g>
      )}

      {/* lines 9–10: the pairs */}
      {thread > 0.01 && (
        <g opacity={thread}>
          <line x1={pairX(0) - 80} y1={300} x2={pairX(PAIR_N - 1) + 80} y2={300} stroke={AMBER} strokeWidth={lerp(3, 4, sig)} opacity={0.9} />
          <Bead x={pairX(0) - 110} y={300} r={30} color={VIOLET} />
          <Bead x={pairX(PAIR_N - 1) + 110} y={300} r={30} color={AMBER} />
          <Label x={pairX(0) - 110} y={366} size={28} anchor="middle" color={VIOLET} weight={600}>
            imagined
          </Label>
          <Label x={pairX(PAIR_N - 1) + 110} y={366} size={28} anchor="middle" color={AMBER} weight={600}>
            real
          </Label>
          {sig > 0.01 && sig < 0.999 && <circle cx={lerp(pairX(0) - 60, pairX(PAIR_N - 1) + 60, sig)} cy={300} r={16} fill={AMBER} opacity={0.5} />}
        </g>
      )}
      {pairs}
      <Label x={pairX(0) - 30} y={TRUTH_Y + 9} size={28} anchor="end" color={AMBER} opacity={namesOp}>
        real
      </Label>
      <Label x={pairX(0) - 30} y={TRUTH_Y + 89} size={28} anchor="end" color={VIOLET} opacity={namesOp}>
        predicted
      </Label>
      <Label x={pairX(PAIR_N - 1) + 20} y={TRUTH_Y - 44} size={22} anchor="end" color={DIM} opacity={namesOp}>
        a sketch, not data
      </Label>
      {Math.max(sketchOp, namesOp) > 0.01 && (
        <g opacity={Math.max(sketchOp, namesOp)}>
          <line x1={pairX(0) - 20} y1={TRUTH_Y} x2={pairX(PAIR_N - 1) + 20} y2={TRUTH_Y} stroke={AMBER} strokeWidth={2} strokeDasharray="6 8" opacity={0.6} />
          <path
            d={Array.from({ length: PAIR_N }, (_, k) => `${k ? 'L' : 'M'}${pairX(k)} ${TRUTH_Y + lerp(80, 220, k / (PAIR_N - 1)) * offset + 80 * (1 - offset)}`).join('')}
            fill="none"
            stroke={VIOLET}
            strokeWidth={2}
            strokeDasharray="6 8"
            opacity={0.7}
          />
          <Label x={pairX(5)} y={TRUTH_Y + 270} size={30} anchor="middle" color={VIOLET} weight={600} opacity={sketchOp / Math.max(0.01, Math.max(sketchOp, namesOp))}>
            offset: drifts
          </Label>
        </g>
      )}
      {jitter > 0.01 && (
        <g opacity={jitter * (1 - thread)}>
          <path d={`M${pairX(1) - 40} 440 l10 -14 l10 28 l10 -28 l10 28 l10 -28 l10 28 l10 -14`} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Label x={pairX(1) + 50} y={450} size={30} weight={600}>
            jitter
          </Label>
        </g>
      )}
      <Label x={640} y={200} size={44} anchor="middle" weight={700} color={AMBER} opacity={clamp(sig * 4)}>
        the anchor signal
      </Label>
      {tagsBN > 0.01 &&
        [
          ['bias', pairX(2) + 46],
          ['noise', pairX(6) + 46],
        ].map(([t, x]) => (
          <g key={t as string} opacity={tagsBN}>
            <line x1={x as number} y1={302} x2={x as number} y2={392} stroke={INK} strokeWidth={2} />
            <rect x={(x as number) - 58} y={392} width={116} height={46} rx={10} fill="#1a1f2c" stroke={INK} strokeWidth={2} />
            <Label x={x as number} y={424} size={28} anchor="middle">
              {t as string}
            </Label>
          </g>
        ))}
      <Label x={640} y={490} size={30} anchor="middle" opacity={every}>
        every correction is learned from it
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
