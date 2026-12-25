// Inference, chapter 1: the 14 GB wall of weights is swept once per token by the read bar; the 2 TB/s pipe makes that
// 7 ms, the compute bar stays almost dark (the memory wall), prefill reads it once for a whole prompt while decode
// sweeps it 2,000 times, and the chapter ends on the wall, its 7 ms clock and four attack tags docked around it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ATTACKS,
  AttackIcon,
  BAD,
  COMPUTE,
  COMPUTE_LO,
  Chip,
  ClockRing,
  DIM,
  INK,
  Label,
  Pipe,
  READ,
  Token,
  WEIGHT_HI,
  Wall,
  WallDefs,
  clamp,
  fmt,
  lerp,
  mix,
  smooth,
  span,
  wallSize,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-inference-1';

type Lay = { x: number; y: number; p: number };
const S0: Lay = { x: 96, y: 128, p: 44 };
const S1: Lay = { x: 70, y: 172, p: 34 };
const S2: Lay = { x: 70, y: 100, p: 26 };
const S3: Lay = { x: 434, y: 104, p: 30 };
const S5: Lay = { x: 405, y: 112, p: 34 };

// ── prefill and decode ──
const PRE_COLS = 12;
const PRE_ROWS = 5;
const PX_PER_S = 870; // time bars: 0.092 s → 80 px, so 14.3 s runs far off the stage
const PRE_S = (2048 * 14e9) / 312e12; // 0.092 s
const DEC_N = 2000;
const DEC_ROW = 13;
const DEC_SHOWN = 52;

// where the four attack tags dock at the end
const DOCK = [
  { x: 210, y: 190 },
  { x: 210, y: 380 },
  { x: 1070, y: 190 },
  { x: 1070, y: 380 },
];
const DOCK_NAME = ['caching', 'batching', 'speculation', 'compression'];
const DOCK_WORD = ['Caching', 'batching', 'speculation', 'compression'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // the wall and where it stands
  const lay = tl.channel<Lay>('lay', S0);
  tl.tween(lay, S1, { at: voice.at(2) + 0.1, dur: 1.3, ease: ease.move });
  tl.tween(lay, S2, { at: voice.at(3) - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(lay, S3, { at: voice.end(3) + 0.35, dur: 1.2, ease: ease.move });
  tl.tween(lay, S1, { at: voice.end(6) + 0.35, dur: 1.2, ease: ease.move });
  tl.tween(lay, S5, { at: voice.end(7) + 0.3, dur: 1.0, ease: ease.move });
  const wallIn = tl.channel('wallIn', 0);
  tl.tween(wallIn, 1, { at: 0.2, dur: 2.6, ease: ease.enter });

  // one channel for every crossing of the read bar: each whole number is one crossing
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(1, 'touch') - 0.1, dur: 1.9, ease: ease.linear });
  const slowAt = voice.on(2, 'Fourteen');
  const slowEnd = voice.on(2, 'seven milliseconds');
  tl.tween(sweep, 2, { at: slowAt, dur: slowEnd - slowAt + 0.15, ease: ease.linear });
  tl.tween(sweep, 3, { at: voice.on(4, 'in parallel'), dur: 1.4, ease: ease.linear });
  tl.tween(sweep, 4, { at: voice.on(5, 'the weights stream') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(sweep, 5, { at: voice.on(7, 'and much') - 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(sweep, 6, { at: voice.on(7, 'useful tokens') + 0.2, dur: 1.0, ease: ease.linear });

  // line 0
  const question = tl.channel('question', 0);
  tl.tween(question, 1, { at: voice.on(0, 'what does') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(question, 0, { at: voice.end(0) + 0.15, dur: 0.5, ease: ease.enter });
  const name = tl.channel('name', 0);
  tl.tween(name, 1, { at: voice.on(0, 'the object') - 0.05, dur: 0.6, ease: ease.enter });
  const outline = tl.channel('outline', 0);
  tl.tween(outline, 1, { at: voice.on(0, 'the object') - 0.05, dur: 1.0, ease: ease.draw });

  // line 1: 7 billion × 2 bytes = 14 GB
  const count = tl.channel('count', 0);
  // counts the wall's parameters up from the moment the cost is asked, landing on 7 billion as it is said
  const c0 = voice.on(0, 'cost');
  tl.tween(count, 1, { at: c0, dur: voice.on(1, 'Seven') + 0.35 - c0, ease: ease.move });
  const bytes = tl.channel('bytes', 0);
  tl.tween(bytes, 1, { at: voice.on(1, 'sixteen') - 0.05, dur: 0.6, ease: ease.enter });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(1, 'sixteen') - 0.05, dur: 1.0, ease: ease.linear });
  const gb = tl.channel('gb', 0);
  tl.tween(gb, 1, { at: voice.on(1, 'fourteen') - 0.05, dur: 0.6, ease: ease.pop });
  // the big numbers fold into the wall's own badges
  const fold14 = tl.channel('fold14', 0);
  tl.tween(fold14, 1, { at: voice.at(2) + 0.1, dur: 1.3, ease: ease.move });

  // line 2: the pipe, 2 TB/s, 7 ms, 143 tokens per second
  const chip = tl.channel('chip', 0);
  tl.tween(chip, 1, { at: voice.on(2, 'Memory') - 0.1, dur: 0.6, ease: ease.enter });
  const pipe = tl.channel('pipe', 0);
  tl.tween(pipe, 1, { at: voice.on(2, 'Memory') - 0.1, dur: 1.0, ease: ease.draw });
  const tbs = tl.channel('tbs', 0);
  tl.tween(tbs, 1, { at: voice.on(2, 'two terabytes') - 0.05, dur: 0.5, ease: ease.enter });
  const clock = tl.channel('clock', 0);
  tl.tween(clock, 1, { at: slowAt, dur: slowEnd - slowAt + 0.15, ease: ease.linear });
  const ms = tl.channel('ms', 0);
  tl.tween(ms, 1, { at: slowAt, dur: 0.5, ease: ease.enter });
  const fold7 = tl.channel('fold7', 0);
  tl.tween(fold7, 1, { at: voice.at(3) - 0.1, dur: 1.3, ease: ease.move });
  const tps = tl.channel('tps', 0);
  tl.tween(tps, 1, { at: voice.on(2, 'one hundred') - 0.05, dur: 0.6, ease: ease.enter });
  const ceil = tl.channel('ceil', 0);
  tl.tween(ceil, 1, { at: voice.on(2, 'and no more') - 0.05, dur: 0.6, ease: ease.draw });
  const tpsMove = tl.channel('tpsMove', 0);
  tl.tween(tpsMove, 1, { at: voice.on(3, 'over') - 0.1, dur: 1.0, ease: ease.move });

  // line 3: the compute bar, under 1%, the memory wall
  const cbar = tl.channel('cbar', 0);
  tl.tween(cbar, 1, { at: voice.on(3, 'over') - 0.1, dur: 1.4, ease: ease.draw });
  const cwork = tl.channel('cwork', 0);
  tl.tween(cwork, 1, { at: voice.on(3, 'over') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(cwork, 0, { at: voice.on(3, 'Generating') - 0.05, dur: 1.0, ease: ease.move });
  const dark = tl.channel('dark', 0);
  tl.tween(dark, 1, { at: voice.on(3, 'one stream') - 0.05, dur: 0.6, ease: ease.enter });
  const under = tl.channel('under', 0);
  tl.tween(under, 1, { at: voice.on(3, 'less than') - 0.05, dur: 0.6, ease: ease.pop });
  const mwall = tl.channel('mwall', 0);
  tl.tween(mwall, 1, { at: voice.on(3, 'memory wall') - 0.1, dur: 0.8, ease: ease.move });
  const out3 = tl.channel('out3', 0);
  tl.tween(out3, 1, { at: voice.end(3) + 0.15, dur: 0.5, ease: ease.enter });

  // line 4–6: prefill and decode
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(4, 'two phases') - 0.1, dur: 0.7, ease: ease.enter });
  const preIn = tl.channel('preIn', 0);
  tl.tween(preIn, 1, { at: voice.on(4, 'prefill') - 0.1, dur: 0.9, ease: ease.enter });
  const preLit = tl.channel('preLit', 0);
  tl.tween(preLit, 1, { at: voice.on(4, 'in parallel') - 0.05, dur: 0.25, ease: ease.enter });
  const ccomp = tl.channel('ccomp', 0);
  tl.tween(ccomp, 1, { at: voice.on(4, 'in parallel') - 0.05, dur: 0.5, ease: ease.enter });
  const cfull = tl.channel('cfull', 0);
  tl.tween(cfull, 1, { at: voice.on(4, 'in parallel') - 0.05, dur: 0.5, ease: ease.enter });
  const cwork5 = tl.channel('cwork5', 0);
  tl.tween(cwork5, 1, { at: voice.on(5, 'compute does') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(cwork5, 0, { at: voice.after(5, 'work') + 0.6, dur: 0.8, ease: ease.enter });
  tl.tween(cfull, 0, { at: voice.on(6, 'Generating') - 0.05, dur: 0.6, ease: ease.enter });
  const preBar = tl.channel('preBar', 0);
  tl.tween(preBar, 1, { at: voice.on(5, 'nine hundredths') - 0.05, dur: 0.6, ease: ease.draw });
  const bound = tl.channel('bound', 0);
  tl.tween(bound, 1, { at: voice.on(5, 'Prefill') - 0.05, dur: 0.5, ease: ease.pop });
  const decN = tl.channel('decN', 0);
  // one token every 7 ms, steadily: 2,000 tokens take 14 s, from 'Generating' to the end of the line
  const d0 = voice.at(6);
  const d1 = voice.on(6, 'fourteen seconds');
  const decEnd = tl.tween(decN, DEC_N, { at: d0, dur: DEC_N * 0.007, ease: ease.linear });
  const decLabel = tl.channel('decLabel', 0);
  tl.tween(decLabel, 1, { at: d1 - 0.05, dur: 0.5, ease: ease.enter });
  const ratio = tl.channel('ratio', 0);
  tl.tween(ratio, 1, { at: voice.on(6, 'one hundred fifty') - 0.05, dur: 0.6, ease: ease.pop });
  const out6 = tl.channel('out6', 0);
  tl.tween(out6, 1, { at: Math.max(voice.end(6) + 0.1, decEnd + 0.35), dur: 0.5, ease: ease.enter });

  // line 7: a bandwidth bill
  const bill = tl.channel('bill', 0);
  tl.tween(bill, 1, { at: voice.on(7, 'So') + 0.3, dur: 0.9, ease: ease.draw });
  const billGlow = tl.channel('billGlow', 0);
  tl.tween(billGlow, 1, { at: voice.on(7, 'bandwidth') - 0.05, dur: 0.6, ease: ease.enter });
  const tag = tl.channel('tag', 0);
  tl.tween(tag, 1, { at: voice.on(7, 'bandwidth') - 0.05, dur: 0.8, ease: ease.pop });
  const one = tl.channel('one', 0);
  tl.tween(one, 1, { at: voice.on(7, 'and much') + 1.0, dur: 1.4, ease: ease.move });
  const many = tl.channel('many', 0);
  tl.tween(many, 1, { at: voice.on(7, 'every byte') - 0.1, dur: 1.2, ease: ease.move });
  const out7 = tl.channel('out7', 0);
  tl.tween(out7, 1, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.enter });

  // line 8: four tags dock
  const docks = DOCK_WORD.map((w, i) => {
    const c = tl.channel(`dock${i}`, 0);
    tl.tween(c, 1, { at: voice.on(8, w) - 0.1, dur: 0.9, ease: ease.move });
    return c;
  });
  const finalMove = tl.channel('finalMove', 0);
  tl.tween(finalMove, 1, { at: voice.end(7) + 0.3, dur: 1.0, ease: ease.move });
  const final7 = tl.channel('final7', 0);
  tl.tween(final7, 1, { at: voice.on(8, 'seven milliseconds') - 0.1, dur: 0.6, ease: ease.pop });

  return {
    tl, life, lay, wallIn, sweep, question, name, outline, count, bytes, pulse, gb, fold14,
    chip, pipe, tbs, clock, ms, fold7, tps, ceil, tpsMove, cbar, cwork, dark, under, mwall, out3,
    split, preIn, preLit, ccomp, cfull, cwork5, preBar, bound, decN, decLabel, ratio, out6,
    bill, billGlow, tag, one, many, out7, docks, final7, finalMove,
  };
}
const scene = buildScene();

/** the read bar's position for a crossing channel: hidden on whole numbers, entering from the left, leaving right */
const barAt = (v: number) => {
  const f = v - Math.floor(v);
  if (f <= 0.0001) return null;
  return lerp(-0.04, 1.2, f);
};

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const L = s.get(scene.lay);
  const { w, h } = wallSize(L.p);
  const d = Math.max(6, L.p * 0.36);
  const wallIn = s.get(scene.wallIn);

  // ── which phase are we in ──
  const out3 = s.get(scene.out3);
  const out6 = s.get(scene.out6);
  const out7 = s.get(scene.out7);
  const decN = s.get(scene.decN);
  const decFast = span(decN, 14, 40);
  const sw = s.get(scene.sweep);
  // decode crossings: one per token while they're slow enough to see
  const bar = barAt(sw);
  const pulse = s.get(scene.pulse);
  const lit = Math.max(Math.sin(Math.PI * pulse) * 0.55, decFast * (1 - out6) * 0.85);

  // ── badges above the wall: its size in GB on the left, its clock on the right ──
  const gb = s.get(scene.gb);
  const fold14 = s.get(scene.fold14);
  const fold7 = s.get(scene.fold7);
  const badgeY = L.y - d - 18;
  const name = s.get(scene.name);

  // line 2+: chip and pipe
  const chipIn = s.get(scene.chip) * (1 - out3);
  const pipeIn = s.get(scene.pipe);
  const chipX = lerp(830, 770, smooth(fold7));
  const chipY = L.y + h / 2;
  const chipS = lerp(112, 96, smooth(fold7));
  const pipeX1 = L.x + w + d + 10;
  const pipeX2 = chipX - chipS / 2 - 14;

  // line 3 geometry
  const CB = { x: 70, y: 420, w: 1140, h: 44 };
  const chipCan = 312e12 / 14e9; // 22,286
  const slv = Math.max(6, (143 / chipCan) * CB.w);
  const cbar = s.get(scene.cbar) * (1 - out3);
  const mwall = s.get(scene.mwall) * (1 - out3);
  const mwX = pipeX2 - 34;

  // line 4–6 geometry
  const split = s.get(scene.split) * (1 - out6);
  const preIn = s.get(scene.preIn) * (1 - out6);
  const preLit = s.get(scene.preLit);
  const PRE = { x: 108, y: 186, p: 22 };
  const DEC = { x: 884, y: 186, p: 24 };
  const ccomp = s.get(scene.ccomp) * (1 - out6);
  const cfull = s.get(scene.cfull);
  const CC = { x: S3.x, y: S3.y + 233 + 34, w: 413, h: 18 };

  // line 7
  const bill = s.get(scene.bill) * (1 - out7);
  const billGlow = s.get(scene.billGlow);
  const tagIn = s.get(scene.tag) * (1 - out7);
  const one = s.get(scene.one);
  const many = s.get(scene.many);
  const bChipX = 990;
  const bPipeX2 = bChipX - 60;

  const docks = scene.docks.map((c) => s.get(c));
  const final7 = s.get(scene.final7);
  const tps = s.get(scene.tps) * (1 - out3);
  const tpsMove = smooth(s.get(scene.tpsMove));
  const ms = s.get(scene.ms);
  const clockFill = s.get(scene.clock);

  // big 7 ms → badge → big again under the wall at the end
  const fm = smooth(s.get(scene.finalMove));
  const f7 = smooth(fold7) * (1 - fm);
  const msX = lerp(lerp(1090, L.x + w, f7), 690, fm);
  const msY = lerp(lerp(330, badgeY, f7), L.y + h + 96, fm);
  const msSize = lerp(lerp(100, 30, f7), 84, fm);
  const ringX = lerp(lerp(1090, L.x + w - 104, f7), 446, fm);
  const ringY = lerp(lerp(196, badgeY - 10, f7), L.y + h + 68, fm);
  const ringR = lerp(lerp(46, 14, f7), 34, fm);
  const msVal = clockFill >= 0.999 ? '7 ms' : `${(clockFill * 7).toFixed(1)} ms`;

  // big 14 GB → badge
  const gbX = lerp(960, L.x, smooth(fold14));
  const gbY = lerp(390, badgeY, smooth(fold14));
  const gbSize = lerp(124, 30, smooth(fold14));


  return (
    <g>
      <defs>
        <WallDefs id={ID} />
        <pattern id={`${ID}-brick`} width={28} height={18} patternUnits="userSpaceOnUse">
          <rect width={28} height={18} fill="#3a1820" />
          <rect x={1} y={1} width={26} height={7} rx={1} fill={BAD} opacity={0.55} />
          <rect x={-13} y={10} width={26} height={7} rx={1} fill={BAD} opacity={0.45} />
          <rect x={15} y={10} width={26} height={7} rx={1} fill={BAD} opacity={0.45} />
        </pattern>
      </defs>

      {/* line 0: the question, while it's asked */}
      <Label x={640} y={72} size={38} text="What does it cost to answer you?" opacity={s.get(scene.question)} weight={600} />

      {/* the wall */}
      <Wall id={ID} x={L.x} y={L.y} pitch={L.p} appear={wallIn} sweep={bar} lit={lit} shimmer={life} />
      {s.get(scene.outline) > 0.01 && fold14 < 1 && (
        <rect
          x={L.x - 10}
          y={L.y - 10}
          width={w + 20}
          height={h + 20}
          rx={8}
          fill="none"
          stroke={WEIGHT_HI}
          strokeWidth={2}
          pathLength={1}
          strokeDasharray={`${s.get(scene.outline)} 1`}
          opacity={0.8 * (1 - fold14)}
        />
      )}
      {/* name, then the GB badge */}
      <Label x={L.x} y={L.y + h + 52} size={30} anchor="start" text="a 7-billion-parameter model" opacity={name * (1 - fold14)} />
      {gb > 0.01 && (
        <Label x={gbX} y={gbY} size={gbSize} anchor={fold14 > 0.5 ? 'start' : 'middle'} weight={700} color={fold14 > 0.5 ? WEIGHT_HI : INK} opacity={clamp(gb)}>
          {fold14 > 0.5 ? (
            <>
              <tspan fill={DIM} fontWeight={500}>weights </tspan>14 GB
            </>
          ) : (
            '14 GB'
          )}
        </Label>
      )}
      <Label x={960} y={445} size={30} text="of weights" color={DIM} opacity={clamp(gb) * (1 - fold14)} weight={500} />

      {/* line 1: 7 billion × 2 bytes */}
      {s.get(scene.count) > 0.01 && fold14 < 1 && (
        <g opacity={(1 - fold14) * clamp(s.get(scene.count) * 3)}>
          <Label x={960} y={208} size={50} weight={700} text={s.get(scene.bytes) > 0.02 ? '7 billion' : fmt(7e9 * s.get(scene.count))} />
          <Label x={960} y={250} size={28} color={DIM} weight={500} text="parameters" opacity={1 - clamp(s.get(scene.bytes) * 2)} />
          <Label x={960} y={266} size={44} weight={600} color={WEIGHT_HI} text="× 2 bytes each" opacity={clamp(s.get(scene.bytes) * 2 - 1)} />
        </g>
      )}

      {/* line 2: pipe into the chip */}
      {pipeIn > 0 && out3 < 1 && (
        <g opacity={1 - out3}>
          <Pipe x1={pipeX1} x2={pipeX2} y={chipY} flow={life} draw={pipeIn} />
          <Label x={(pipeX1 + pipeX2) / 2 - 16} y={chipY - 40} size={34} weight={700} color={READ} text="2 TB/s" opacity={s.get(scene.tbs)} />
          <Label x={(pipeX1 + pipeX2) / 2} y={chipY + 58} size={24} weight={500} color={DIM} text="memory" opacity={s.get(scene.tbs) * (1 - fold7)} />
        </g>
      )}
      <Chip x={chipX} y={chipY} size={chipS} opacity={chipIn} work={s.get(scene.cwork) * 0.9 + 0.1} />
      <Label x={chipX} y={chipY + chipS / 2 + 44} size={26} weight={600} color={COMPUTE} text="A100 80 GB" opacity={chipIn} />

      {/* the clock: big while it fills, then the wall's badge */}
      {ms > 0.01 && (
        <g opacity={ms}>
          <ClockRing x={ringX} y={ringY} r={ringR} fill={clockFill} />
          <Label x={msX} y={msY} size={msSize} weight={700} anchor={f7 > 0.5 ? 'end' : 'middle'} color={f7 > 0.5 || fm > 0.5 ? READ : INK}>
            {msVal}
            {fm > 0.01 && <tspan fill={DIM} fontWeight={500} fontSize={34} opacity={fm}> per token</tspan>}
          </Label>
          <Label x={1090} y={376} size={26} weight={500} color={DIM} text="per token, weights only" opacity={1 - smooth(fold7)} />
        </g>
      )}

      {/* 143 tokens per second, and its ceiling */}
      {tps > 0.01 && (
        <g opacity={tps}>
          <Label x={lerp(1080, CB.x, tpsMove)} y={lerp(492, CB.y - 18, tpsMove)} size={lerp(56, 28, tpsMove)} anchor={tpsMove > 0.5 ? 'start' : 'middle'} weight={700} color={READ}>
            {tpsMove > 0.5 ? (
              <>
                <tspan fill={INK} fontWeight={500}>one stream gets: </tspan>143
              </>
            ) : (
              <>
                143 <tspan fontSize={28} fill={DIM} fontWeight={500}>tokens per second</tspan>
              </>
            )}
          </Label>
          {s.get(scene.ceil) > 0.01 && (
            <line x1={1080 - 190 * s.get(scene.ceil)} x2={1080 + 190 * s.get(scene.ceil)} y1={430} y2={430} stroke={BAD} strokeWidth={4} strokeLinecap="round" opacity={1 - tpsMove} />
          )}
        </g>
      )}

      {/* line 3: the compute bar, mostly dark */}
      {cbar > 0.01 && (
        <g opacity={1 - out3}>
          <rect x={CB.x} y={CB.y} width={CB.w * cbar} height={CB.h} rx={8} fill={mix(COMPUTE, COMPUTE_LO, s.get(scene.dark))} stroke={COMPUTE} strokeOpacity={0.6} strokeWidth={2} />
          <rect x={CB.x} y={CB.y} width={slv} height={CB.h} rx={4} fill={READ} opacity={s.get(scene.dark)} />
          <Label x={CB.x + CB.w} y={CB.y - 18} size={28} anchor="end" weight={500} opacity={cbar}>
            chip can do: <tspan fontWeight={700} fill={COMPUTE}>22,286</tspan> tokens/s
          </Label>
          <Label x={CB.x + CB.w / 2} y={CB.y + 31} size={24} weight={500} color={DIM} halo={false} text="one stream at a time: dark" opacity={s.get(scene.dark)} />
        </g>
      )}
      {s.get(scene.under) > 0.01 && (
        <g opacity={s.get(scene.under) * (1 - out3)}>
          <Label x={1030} y={225} size={84} weight={800} color={COMPUTE} text="under 1%" />
          <Label x={1030} y={270} size={30} weight={500} color={DIM} text="of the compute used" />
        </g>
      )}
      {mwall > 0.01 && (
        <g opacity={1 - out3}>
          <rect x={mwX - 20} y={chipY + 96 - 192 * mwall} width={40} height={192 * mwall} rx={4} fill={`url(#${ID}-brick)`} stroke={BAD} strokeWidth={2} />
          <Label x={mwX - 30} y={chipY + 146} size={30} weight={700} color={BAD} text="the memory wall" opacity={span(mwall, 0.5, 1)} />
        </g>
      )}

      {/* lines 4–6: prefill on the left, decode on the right */}
      {split > 0.01 && (
        <g opacity={split}>
          <Label x={240} y={132} size={38} weight={700} color={COMPUTE} text="prefill" />
          <Label x={240} y={168} size={24} weight={500} color={DIM} text="the prompt, all at once" />
          <Label x={1040} y={132} size={38} weight={700} color={READ} text="decode" />
          <Label x={1040} y={168} size={24} weight={500} color={DIM} text="one token at a time" />
        </g>
      )}
      {preIn > 0.01 && (
        <g opacity={1 - out6}>
          {Array.from({ length: PRE_COLS * PRE_ROWS }, (_, i) => {
            const c = i % PRE_COLS;
            const r = Math.floor(i / PRE_COLS);
            const a = clamp(preIn * 2 - (i / (PRE_COLS * PRE_ROWS)) * 1);
            return <Token key={i} x={PRE.x + c * PRE.p + 9} y={PRE.y + r * PRE.p + 9} s={17} color={mix('#3b4456', COMPUTE, preLit)} opacity={a} />;
          })}
          <Label x={240} y={PRE.y + PRE_ROWS * PRE.p + 30} size={26} weight={600} text="2,000-token prompt" opacity={s.get(scene.preBar)} />
          {s.get(scene.bound) > 0.01 && (
            <g opacity={s.get(scene.bound)}>
              <rect x={132} y={350} width={216} height={42} rx={21} fill={COMPUTE} />
              <Label x={240} y={379} size={24} weight={700} color="#2a2108" halo={false} text="compute-bound" />
            </g>
          )}
        </g>
      )}
      {ccomp > 0.01 && (
        <g opacity={ccomp}>
          <rect x={CC.x} y={CC.y} width={CC.w} height={CC.h} rx={9} fill={COMPUTE_LO} stroke={COMPUTE} strokeOpacity={0.6} strokeWidth={2} />
          <rect x={CC.x - 8} y={CC.y - 8} width={CC.w + 16} height={CC.h + 16} rx={17} fill={COMPUTE} opacity={0.25 * s.get(scene.cwork5)} />
          <rect x={CC.x} y={CC.y} width={Math.max(8, CC.w * cfull)} height={CC.h} rx={9} fill={COMPUTE} />
          <Label x={640} y={CC.y + 46} size={24} weight={500} color={COMPUTE} text={cfull > 0.5 ? 'compute: busy' : 'compute: waiting'} />
        </g>
      )}
      {/* time bars, one scale */}
      {s.get(scene.preBar) > 0.01 && out6 < 1 && (
        <g opacity={1 - out6}>
          <rect x={PRE.x} y={430} width={PRE_S * PX_PER_S * s.get(scene.preBar)} height={34} rx={6} fill={COMPUTE} />
          <Label x={PRE.x + PRE_S * PX_PER_S + 16} y={458} size={30} anchor="start" weight={700} text="0.09 s" opacity={s.get(scene.preBar)}>
            <tspan fill={DIM} fontWeight={500} fontSize={24}> in, at peak</tspan>
          </Label>
        </g>
      )}
      {decN > 0 && out6 < 1 && (
        <g opacity={1 - out6}>
          {/* tokens out, one per crossing */}
          {Array.from({ length: Math.min(DEC_SHOWN, Math.ceil((decN / DEC_N) * DEC_SHOWN)) }, (_, i) => (
            <Token key={i} x={DEC.x + (i % DEC_ROW) * DEC.p + 9} y={DEC.y + Math.floor(i / DEC_ROW) * DEC.p + 9} s={18} color={READ} />
          ))}
          <Label x={1040} y={DEC.y + 4 * DEC.p + 34} size={30} weight={700} color={INK}>
            {fmt(Math.floor(decN))} <tspan fill={DIM} fontWeight={500} fontSize={24}>{Math.floor(decN) === 1 ? 'token' : 'tokens'} in </tspan>
            {(Math.floor(decN) * 0.007).toFixed(1)} <tspan fill={DIM} fontWeight={500} fontSize={24}>s</tspan>
          </Label>
          <rect x={PRE.x} y={482} width={Math.min(1300, Math.floor(decN) * 0.007 * PX_PER_S)} height={34} rx={6} fill={READ} />
          {s.get(scene.decLabel) > 0.01 && <Label x={1190} y={509} size={28} anchor="end" weight={800} color="#082010" halo={false} text="14 s out →" opacity={s.get(scene.decLabel)} />}
          {s.get(scene.ratio) > 0.01 && (
            <Label x={1190} y={460} size={44} anchor="end" weight={800} color={INK} opacity={s.get(scene.ratio)}>
              about 150× <tspan fontSize={30} fontWeight={600} fill={DIM}>longer</tspan>
            </Label>
          )}
        </g>
      )}

      {/* line 7: a bandwidth bill */}
      {bill > 0.01 && (
        <g>
          <Pipe x1={pipeX1} x2={bPipeX2} y={chipY} flow={life * 1.4} draw={bill} glow={billGlow} />
          <Chip x={bChipX} y={chipY} size={100} opacity={clamp(bill * 2 - 1) * (1 - out7)} work={0.3} />
          {tagIn > 0.01 && (
            <g opacity={tagIn} transform={`rotate(${(1 - tagIn) * -12 + Math.sin(life * 1.6) * 2} ${(pipeX1 + bPipeX2) / 2} ${chipY + 16})`}>
              <line x1={(pipeX1 + bPipeX2) / 2} x2={(pipeX1 + bPipeX2) / 2} y1={chipY + 16} y2={chipY + 62} stroke={INK} strokeWidth={2} />
              <path
                d={`M ${(pipeX1 + bPipeX2) / 2 - 150} ${chipY + 62} h 270 l 30 30 l -30 30 h -270 z`}
                fill="#1a2a1c"
                stroke={READ}
                strokeWidth={2.5}
              />
              <circle cx={(pipeX1 + bPipeX2) / 2 + 128} cy={chipY + 92} r={6} fill="none" stroke={READ} strokeWidth={2} />
              <Label x={(pipeX1 + bPipeX2) / 2 - 12} y={chipY + 102} size={30} weight={700} halo={false} text="a bandwidth bill" />
            </g>
          )}
          {/* one read → one token; then one read → many */}
          {one > 0.01 && one < 0.999 && many < 0.01 && <Token x={lerp(bChipX + 56, 1180, one)} y={chipY} s={28} opacity={1 - span(one, 0.85, 1)} />}
          {many > 0.01 && (
            <g opacity={1 - out7}>
              {Array.from({ length: 28 }, (_, i) => {
                const a = (((i * 0.618) % 1) - 0.5) * 1.5;
                const r = lerp(30, 120 + ((i * 37) % 5) * 22, many);
                return <Token key={i} x={bChipX + 56 + Math.cos(a) * r} y={chipY + Math.sin(a) * r} s={20} opacity={clamp(many * 3)} />;
              })}
            </g>
          )}
        </g>
      )}

      {/* line 8: four attacks dock around the wall */}
      {docks.map((u, i) => {
        if (u < 0.01) return null;
        const cx = L.x + w / 2;
        const cy = L.y + h / 2;
        const p = DOCK[i];
        const k = smooth(u);
        return (
          <g key={i} opacity={clamp(u * 2.5)}>
            <AttackIcon kind={ATTACKS[i]} x={lerp(cx, p.x, k)} y={lerp(cy, p.y - 20, k)} s={lerp(0.6, 2, k)} />
            <Label x={p.x} y={p.y + 62} size={30} weight={600} text={DOCK_NAME[i]} opacity={span(u, 0.6, 1)} />
          </g>
        );
      })}
      {final7 > 0.01 && <Glow7 x={ringX} y={ringY} u={final7} />}
    </g>
  );
}

function Glow7({ x, y, u }: { x: number; y: number; u: number }) {
  return <circle cx={x} cy={y} r={26 + 30 * u} fill={READ} opacity={0.18 * (1 - u * 0.5)} />;
}

export const vizScene = () => scene;
