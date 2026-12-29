// Skills From Their Own Runs, chapter 4: a short Baseline bar and a long skill-workflow bar. The runtime frames
// them; the skill block swells into the memorized card and runs into walls; stacks of skills grow while scores
// stay under 20; the workflow stretches to 2.5×–4.8× the tokens; and two gates rise in front of the skill.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  DIM,
  GREEN,
  GREY_M,
  INK,
  ModeBar,
  Mark,
  PURPLE_LIT,
  RED,
  SkillCard,
  TEAL_M,
  Tag,
  Txt,
  bump,
  clamp,
  count,
  lerp,
  mixHex,
  smooth,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-evoclaw-4';

// ---------------------------------------------------------------------------
// Geometry and data
// ---------------------------------------------------------------------------
const X0 = 250;
const U = 180; // one Baseline run's tokens
const LOW = 2.5; // 1 ÷ 0.40
const HIGH = 1 / 0.21; // ≈ 4.76
const FRAME = { x: 64, y: 175, w: 800, h: 250 };
const RUNTIME = '#7fa7d9';
// OpenClaw Pre skill rows: skills written, score with them, and the Baseline score without skills
const ROWS = [
  { skills: 22, score: 18.07, base: 18.63 },
  { skills: 21, score: 17.38, base: 19.16 },
  { skills: 21, score: 15.06, base: 19.99 },
  { skills: 26, score: 17.0, base: 18.88 },
  { skills: 22, score: 19.42, base: 19.11 },
];
const STACK_X = [300, 440, 580, 720, 860];
const STACK_BASE = 440;
const CARD_T = 7;
const SCORE_PX = 3; // px per point, 100 → 300
const WALLS = [
  { x: 740, label: 'semicolons', ly: 200 },
  { x: 910, label: 'header line 3', ly: 166 },
  { x: 1080, label: '14 columns', ly: 200 },
];
const GATES = [
  { x: 600, label: 'quality' },
  { x: 830, label: 'cost repaid' },
  { x: 1060, label: 'unseen tasks' },
];

type Pose = { y0: number; y1: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });

  // bars: y of Baseline, y of workflow
  const bars = tl.channel<Pose>('bars', { y0: 245, y1: 335, k: 1 });
  const barsIn = tl.channel('barsIn', 0);
  const up = tl.channel('up', 0);
  const down = tl.channel('down', 0);
  const head = tl.channel('head', 0); // which mechanism: 1, 2, 3, then 4 = the bill
  const frame = tl.channel('frame', 0);
  const tags = tl.channel('tags', 0);
  const stamp = tl.channel('stamp', 0);
  tl.tween(barsIn, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(up, 1, { at: voice.on(0, 'help') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(down, 1, { at: voice.on(0, 'wreck') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(head, 1, { at: voice.on(0, 'first'), dur: 0.5, ease: ease.enter });
  tl.tween(frame, 1, { at: voice.on(0, 'runtime') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(0, 'prompt'), dur: 0.4, ease: ease.enter });
  tl.tween(tags, 2, { at: voice.on(0, 'workspace'), dur: 0.4, ease: ease.enter });
  tl.tween(tags, 3, { at: voice.on(0, 'tool'), dur: 0.4, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(0, 'strongly'), dur: 0.5, ease: ease.pop });

  // line 1 — over-specification: the skill block becomes the memorized card; the re-run hits walls
  const l0out = tl.channel('l0out', 0);
  const swell = tl.channel('swell', 0);
  const walls = tl.channel('walls', 0);
  const rerun = tl.channel('rerun', 0);
  const mislead = tl.channel('mislead', 0);
  tl.tween(l0out, 1, { at: voice.at(1), dur: 0.7, ease: ease.move });
  tl.tween(head, 2, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(swell, 1, { at: voice.on(1, 'over'), dur: 1.2, ease: ease.move });
  tl.tween(walls, 1, { at: voice.on(1, 'incidental') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(rerun, 1, { at: voice.on(1, 'memorizes'), dur: voice.after(1, 'fresh run') - voice.on(1, 'memorizes'), ease: ease.linear });
  tl.tween(mislead, 1, { at: voice.on(1, 'mislead'), dur: 0.6, ease: ease.enter });

  // line 2 — volume is a decoy
  const l1out = tl.channel('l1out', 0);
  const stacks = tl.channel('stacks', 0);
  const scores = tl.channel('scores', 0);
  const decoy = tl.channel('decoy', 0);
  tl.tween(l1out, 1, { at: voice.at(2) - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(head, 3, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(stacks, 1, { at: voice.on(2, 'volume'), dur: voice.after(2, 'skills') - voice.on(2, 'volume'), ease: ease.linear });
  const big = tl.channel('big', 0);
  tl.tween(big, 1, { at: voice.on(2, 'twenty something'), dur: 0.6, ease: ease.enter });
  tl.tween(scores, 1, { at: voice.on(2, 'scored'), dur: 0.9, ease: ease.move });
  const without = tl.channel('without', 0);
  tl.tween(without, 1, { at: voice.on(2, 'without'), dur: 0.9, ease: ease.move });
  tl.tween(decoy, 1, { at: voice.on(2, 'skill counts'), dur: 0.6, ease: ease.enter });

  // line 3 — the bill
  const l2out = tl.channel('l2out', 0);
  const bill = tl.channel('bill', 0);
  const stretch = tl.channel('stretch', 0);
  const blocks = tl.channel('blocks', 0);
  const sums = tl.channel('sums', 0);
  tl.tween(l2out, 1, { at: voice.at(3) - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(head, 4, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(bars, { y0: 200, y1: 280, k: 1 }, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.tween(bill, 1, { at: voice.on(3, 'two and a half'), dur: 0.5, ease: ease.enter });
  tl.tween(stretch, 1, { at: voice.on(3, 'five'), dur: 1.0, ease: ease.move });
  tl.tween(sums, 1, { at: voice.on(3, 'tokens'), dur: 0.6, ease: ease.enter });
  tl.tween(blocks, 1, { at: voice.on(3, 'authoring'), dur: 0.4, ease: ease.enter });
  tl.tween(blocks, 2, { at: voice.on(3, 'evidence'), dur: 0.4, ease: ease.enter });
  tl.tween(blocks, 3, { at: voice.on(3, 're-execution'), dur: 0.4, ease: ease.enter });

  // line 4 — the twelve-task subset: never on tokens or cost; time after 9 to 14 repeats
  const subset = tl.channel('subset', 0);
  const blkOut = tl.channel('blkOut', 0);
  tl.tween(blkOut, 1, { at: voice.at(4) - 0.1, dur: 0.5, ease: ease.move });
  const never = tl.channel('never', 0);
  const reps = tl.channel('reps', 0);
  tl.tween(subset, 1, { at: voice.on(4, 'twelve'), dur: 0.4, ease: ease.enter });
  tl.tween(subset, 2, { at: voice.on(4, 'one model'), dur: 0.4, ease: ease.enter });
  tl.tween(subset, 3, { at: voice.on(4, 'one runtime'), dur: 0.4, ease: ease.enter });
  tl.tween(never, 1, { at: voice.on(4, 'tokens'), dur: 0.4, ease: ease.enter });
  tl.tween(never, 2, { at: voice.on(4, 'cost'), dur: 0.4, ease: ease.enter });
  tl.tween(reps, 1, { at: voice.on(4, 'time'), dur: voice.after(4, 'fourteen') - voice.on(4, 'time'), ease: ease.linear });

  // line 5 — two bars a skill must clear, and the untested third
  const l4out = tl.channel('l4out', 0);
  const card = tl.channel('card', 0);
  const gates = tl.channel('gates', 0);
  const g1 = tl.channel('g1', 0);
  const g2 = tl.channel('g2', 0);
  const g3 = tl.channel('g3', 0);
  const untested = tl.channel('untested', 0);
  const note = tl.channel('note', 0);
  tl.tween(l4out, 1, { at: voice.at(5) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(card, 1, { at: voice.at(5) - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(gates, 1, { at: voice.on(5, 'two bars') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(g1, 1, { at: voice.on(5, 'quality'), dur: 0.5, ease: ease.pop });
  tl.tween(g2, 1, { at: voice.on(5, 'cost'), dur: 0.9, ease: ease.move });
  tl.tween(g3, 1, { at: voice.on(5, 'transfer'), dur: 0.8, ease: ease.move });
  tl.tween(untested, 1, { at: voice.on(5, 'never'), dur: 0.5, ease: ease.pop });
  tl.tween(note, 1, { at: voice.on(5, 'paper'), dur: 0.5, ease: ease.enter });

  return {
    tl, drift, bars, barsIn, up, down, head, frame, tags, stamp,
    l0out, swell, walls, rerun, mislead,
    l1out, stacks, big, scores, without, decoy,
    l2out, bill, stretch, blocks, sums,
    subset, blkOut, never, reps,
    l4out, card, gates, g1, g2, g3, untested, note,
  };
}
const scene = buildScene();
const T_L1 = voice.at(1);
const T_L3 = voice.at(3);
const T_L5 = voice.at(5);

const HEADS = ['', '1 · the runtime', '2 · over-specification', '3 · volume is a decoy', 'the bill'];

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.t;
  const D = voice.duration;
  const g = (ch: (typeof c)['drift']) => s.get(ch);
  const drift = g(c.drift);
  const glint = drift * D * 0.15;

  const bp = s.get(c.bars);
  const barsIn = g(c.barsIn);
  const l0out = g(c.l0out);
  const swell = smooth(g(c.swell));
  const l1out = g(c.l1out);
  const l2out = g(c.l2out);
  const l4out = g(c.l4out);
  const stretch = smooth(g(c.stretch));
  const blocks = g(c.blocks);
  const cardU = smooth(g(c.card));

  // the bars are on stage in lines 0 and 3–4; in lines 1–2 they step aside
  const barsOp = barsIn * (t < T_L3 - 0.2 ? 1 - l0out : clamp((t - (T_L3 - 0.2)) / 0.6)) * (1 - g(c.blkOut));
  const wfLen = lerp(LOW, lerp(LOW, HIGH, stretch), 1) * U;
  const solidLen = LOW * U;
  const headI = Math.round(g(c.head));
  const headU = clamp(1 - Math.abs(g(c.head) - headI) * 2);

  // line 1: the card swells out of the skill block
  const l1Op = (t >= T_L1 - 0.2 && t < voice.at(2) + 0.6 ? 1 : 0) * (1 - l1out);
  const cardX = lerp(X0 + (LOW * U * 2) / 3, 380, swell);
  const cardY = lerp(335, 300, swell);
  const cardK = lerp(0.12, 0.8, swell);
  const mis = g(c.mislead);
  const rr = g(c.rerun);
  // the re-run block travels from the card to the first wall, then is crumpled against it
  const hit = clamp((rr - 0.55) / 0.15);
  const runX = lerp(520, WALLS[0].x - 52, smooth(clamp(rr / 0.6)));
  const runSquash = 1 - 0.35 * smooth(hit);

  // line 2
  const l2Op = (t >= voice.at(2) - 0.3 && t < T_L3 + 0.6 ? 1 : 0) * (1 - l2out);
  const stacks = g(c.stacks);
  const scores = g(c.scores);
  const without = g(c.without);

  // line 5
  const gates = smooth(g(c.gates));

  return (
    <g>
      <CastDefs id={ID} />
      {headI > 0 && t < T_L5 && (
        <Txt x={52} y={64} size={32} weight={800} anchor="start" color={headI === 4 ? AMBER : INK} opacity={headU * (1 - l4out)}>
          {HEADS[headI]}
        </Txt>
      )}

      {/* ================= line 0: the runtime frame ================= */}
      {g(c.frame) > 0.01 && l0out < 0.99 && (
        <g opacity={g(c.frame) * (1 - l0out)}>
          <rect x={FRAME.x - 20 * (1 - g(c.frame))} y={FRAME.y - 20 * (1 - g(c.frame))} width={FRAME.w + 40 * (1 - g(c.frame))} height={FRAME.h + 40 * (1 - g(c.frame))} rx={26} fill={RUNTIME} fillOpacity={0.06} stroke={RUNTIME} strokeWidth={3} />
          <Txt x={FRAME.x + 24} y={FRAME.y + FRAME.h - 22} size={28} weight={800} anchor="start" color={RUNTIME}>
            runtime
          </Txt>
          {['prompt wrapping', 'workspace setup', 'tool plumbing'].map((w, i) => (
            <Tag key={w} x={FRAME.x + 190 + i * 250} y={FRAME.y} color={RUNTIME} size={22} opacity={clamp(g(c.tags) - i)}>
              {w}
            </Tag>
          ))}
        </g>
      )}
      {g(c.stamp) > 0.01 && l0out < 0.99 && (
        <g transform={`translate(${FRAME.x + FRAME.w / 2} 482) rotate(-3) scale(${lerp(1.3, 1, clamp(g(c.stamp)))})`} opacity={clamp(g(c.stamp) * 2) * (1 - l0out)}>
          <Txt x={0} y={12} size={36} weight={850} color={AMBER}>
            strongly changes the regime
          </Txt>
        </g>
      )}
      {/* one agent compounds, another detonates */}
      {g(c.up) > 0.01 && l0out < 0.99 && (
        <g opacity={1 - l0out}>
          <path d={`M960 420 Q1000 380 ${lerp(960, 1040, g(c.up))} ${lerp(420, 220, g(c.up))}`} fill="none" stroke={GREEN} strokeWidth={6} strokeLinecap="round" />
          <circle cx={lerp(960, 1040, g(c.up))} cy={lerp(420, 220, g(c.up))} r={12} fill={GREEN} />
          <Txt x={1010} y={196} size={26} weight={750} color={GREEN} opacity={g(c.up)}>
            helps one run
          </Txt>
          {g(c.down) > 0.01 && (
            <g>
              <path d={`M1110 220 Q1150 260 ${lerp(1110, 1180, g(c.down))} ${lerp(220, 420, g(c.down) * g(c.down))}`} fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" />
              <circle cx={lerp(1110, 1180, g(c.down))} cy={lerp(220, 420, g(c.down) * g(c.down))} r={12} fill={RED} />
              <Txt x={1150} y={460} size={26} weight={750} color={RED} opacity={g(c.down)}>
                wrecks another
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ================= the two bars ================= */}
      {barsOp > 0.01 && (
        <g opacity={barsOp}>
          <Txt x={X0 - 16} y={bp.y0 + 9} size={26} weight={700} anchor="end" color={GREY_M}>
            Baseline
          </Txt>
          <ModeBar id={ID} mode="base" x={X0} y={bp.y0} len={U * stag(barsIn, 0, 2, 0.5)} h={40} glint={glint} />
          <Txt x={X0 - 16} y={bp.y1 + 9} size={26} weight={700} anchor="end" color={PURPLE_LIT}>
            workflow
          </Txt>
          <ModeBar id={ID} mode="post" x={X0} y={bp.y1} len={solidLen * stag(barsIn, 1, 2, 0.5)} h={56} glint={glint - 0.3} />
          {/* the three parts you pay for, and the skill in between */}
          {[1, 2].map((i) => (
            <line key={i} x1={X0 + (solidLen * i) / 3} x2={X0 + (solidLen * i) / 3} y1={bp.y1 - 28} y2={bp.y1 + 28} stroke="#1a1030" strokeWidth={3} />
          ))}
          <SkillCard id={ID} x={X0 + (solidLen * 2) / 3} y={bp.y1} k={0.12} />
          {/* stretch to ≈4.8×, dashed: the high end of the range */}
          {stretch > 0.01 && (
            <rect x={X0 + solidLen} y={bp.y1 - 28} width={wfLen - solidLen} height={56} rx={8} fill={PURPLE_LIT} fillOpacity={0.14} stroke={PURPLE_LIT} strokeWidth={2.5} strokeDasharray="9 6" />
          )}
          {g(c.bill) > 0.01 && (
            <g opacity={g(c.bill)}>
              <Txt x={X0 + U + 12} y={bp.y0 + 10} size={30} weight={800} anchor="start" color={GREY_M}>
                1×
              </Txt>
              <Txt x={X0 + solidLen} y={bp.y1 - 40} size={30} weight={800} color={PURPLE_LIT}>
                2.5×
              </Txt>
              <Txt x={640} y={138} size={56} weight={850} color={AMBER}>
                2.5× to 5× the tokens
              </Txt>
            </g>
          )}
          {stretch > 0.5 && (
            <Txt x={X0 + HIGH * U} y={bp.y1 - 40} size={30} weight={800} color={PURPLE_LIT} opacity={clamp(stretch * 2 - 1)}>
              ≈4.8×
            </Txt>
          )}
          {g(c.sums) > 0.01 && (
            <g opacity={g(c.sums)}>
              <Txt x={X0} y={412} size={26} weight={650} anchor="start" color={DIM}>
                DeepSeek-V4-Pro: 1 ÷ 0.40 = 2.5
              </Txt>
              <Txt x={X0} y={452} size={26} weight={650} anchor="start" color={DIM}>
                MiniMax-M2.7: 1 ÷ 0.21 ≈ 4.8
              </Txt>
            </g>
          )}
          {blocks > 0.01 &&
            ['authoring run', 'evidence digest', 're-execution'].map((w, i) => (
              <Txt key={w} x={X0 + (solidLen * (i + 0.5)) / 3} y={bp.y1 + (i === 1 ? 82 : 54)} size={21} weight={700} color={PURPLE_LIT} opacity={clamp(blocks - i) * (1 - g(c.blkOut))}>
                {w}
              </Txt>
            ))}
        </g>
      )}

      {/* line 4: the twelve-task subset */}
      {g(c.subset) > 0.01 && l4out < 0.99 && (
        <g opacity={1 - l4out}>
          <Tag x={1228} y={56} anchor="end" color={INK} size={22} opacity={clamp(g(c.subset))}>
            {['12 tasks', '12 tasks · GPT-5.4 mini', '12 tasks · GPT-5.4 mini · OpenClaw'][Math.max(0, Math.ceil(g(c.subset)) - 1)]}
          </Tag>
          {/* the three things a repeat could pay back: their names and tracks stand first, the answers come with the voice */}
          <g transform="translate(0 28)" opacity={smooth(clamp((t - voice.at(4) - 0.3) / 0.6))}>
            {['tokens', 'cost', 'time'].map((w, i) => (
              <g key={w}>
                <Txt x={X0} y={209 + i * 92} size={26} weight={750} anchor="start" color={INK}>
                  {w}
                </Txt>
                <line x1={X0 + 104} x2={X0 + 590} y1={200 + i * 92} y2={200 + i * 92} stroke="#8da2be" strokeWidth={5} strokeLinecap="round" strokeDasharray="14 14" strokeDashoffset={-drift * D * 22} opacity={0.35 * (1 - clamp(i < 2 ? g(c.never) - i : g(c.reps) * 8))} />
              </g>
            ))}
          </g>
          {g(c.never) > 0.01 && (
            <g transform="translate(0 28)">
              {['tokens', 'cost'].map((w, i) => (
                <g key={w} opacity={clamp(g(c.never) - i)}>
                  <line x1={X0 + 104} x2={X0 + 590} y1={200 + i * 92} y2={200 + i * 92} stroke={RED} strokeWidth={5} strokeLinecap="round" strokeDasharray="14 14" strokeDashoffset={-drift * D * 22} opacity={0.75} />
                  <Txt x={X0 + 612} y={210 + i * 92} size={30} weight={800} anchor="start" color={RED}>
                    never breaks even
                  </Txt>
                </g>
              ))}
            </g>
          )}
          {g(c.reps) > 0.01 && (
            <g transform="translate(0 -68)">
              {Array.from({ length: 14 }, (_, i) => {
                const n = count(g(c.reps), 14);
                const x = X0 + 90 + i * 36;
                const on = i < n;
                const tone = i === 8 ? PURPLE_LIT : i === 13 ? TEAL_M : '#8da2be';
                return <rect key={i} x={x} y={468} width={28} height={24} rx={5} fill={on ? tone : '#2a3140'} />;
              })}
              {count(g(c.reps), 14) >= 9 && (
                <Txt x={X0 + 90 + 8 * 36 + 14} y={456} size={24} weight={800} color={PURPLE_LIT}>
                  Post 9
                </Txt>
              )}
              {count(g(c.reps), 14) >= 14 && (
                <Txt x={X0 + 90 + 13 * 36 + 14} y={456} size={24} weight={800} color={TEAL_M}>
                  Pre 14
                </Txt>
              )}
              <Txt x={X0 + 90 + 14 * 36 + 16} y={489} size={22} weight={650} anchor="start" color={DIM} opacity={clamp(g(c.reps) * 3)}>
                repeats
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ================= line 1: over-specification ================= */}
      {l1Op > 0.01 && (
        <g opacity={l1Op}>
          <SkillCard
            id={ID}
            x={cardX}
            y={cardY + Math.sin(drift * D) * 3 * swell}
            k={cardK}
            fs={1.3}
            title="parse-fixture-a"
            steps={['14 columns', 'semicolons', 'header line 3']}
            show={{ title: 1, steps: 1 }}
            bad={mis}
          />
          <Tag x={380} y={490} dashed opacity={swell}>
            toy example from chapter 2
          </Tag>
          {WALLS.map((w, i) => {
            const u = stag(g(c.walls), i, 3, 1);
            if (u <= 0.01) return null;
            const dent = i === 0 ? smooth(hit) : 0;
            return (
              <g key={w.label} opacity={u}>
                <rect x={w.x - 14} y={lerp(440, 220, smooth(u))} width={28} height={220 * smooth(u)} rx={6} fill={mixHex('#5b4a3a', RED, mis * 0.4)} stroke="#a58a6a" strokeWidth={2} />
                {[0, 1, 2, 3, 4, 5].map((b) => (
                  <line key={b} x1={w.x - 14} x2={w.x + 14} y1={440 - b * 37 * smooth(u)} y2={440 - b * 37 * smooth(u)} stroke="#2a2018" strokeWidth={2} opacity={0.6} />
                ))}
                {dent > 0.01 && <circle cx={w.x - 14} cy={335} r={18 * dent} fill={RED} opacity={0.35 * bump(dent) + 0.15} />}
                <Txt x={w.x} y={w.ly} size={24} weight={750} color={AMBER}>
                  {w.label}
                </Txt>
              </g>
            );
          })}
          {g(c.walls) > 0.5 && (
            <Txt x={910} y={118} size={28} weight={750} color={DIM} opacity={clamp(g(c.walls) * 2 - 1)}>
              incidental truths
            </Txt>
          )}
          {rr > 0.01 && (
            <g>
              <path d={`M520 335 H${runX}`} stroke={PURPLE_LIT} strokeWidth={3} strokeDasharray="4 7" opacity={0.7} />
              <g transform={`translate(${runX} 335) scale(${runSquash} ${2 - runSquash})`}>
                <rect x={-46} y={-26} width={92} height={52} rx={10} fill={mixHex('#3a4759', RED, smooth(hit) * 0.7)} stroke={mixHex('#9fb3d1', RED, smooth(hit))} strokeWidth={2.5} />
              </g>
              <Txt x={runX - 20} y={294} size={22} weight={700} color={DIM} opacity={clamp((runX - 560) / 60)}>
                fresh run
              </Txt>
            </g>
          )}
          {mis > 0.01 && (
            <Txt x={380} y={128} size={32} weight={800} color={RED} opacity={mis}>
              can mislead
            </Txt>
          )}
        </g>
      )}

      {/* ================= line 2: volume is a decoy ================= */}
      {l2Op > 0.01 && (
        <g opacity={l2Op}>
          <Tag x={52} y={110} anchor="start" size={22}>
            OpenClaw · Pre skill · one column per model
          </Tag>
          {ROWS.map((r, i) => {
            const n = count(stag(stacks, i, 5, 2), r.skills);
            const x = STACK_X[i];
            const sh = r.score * SCORE_PX * stag(scores, i, 5, 1.5);
            return (
              <g key={i}>
                {Array.from({ length: n }, (_, j) => (
                  <g key={j}>
                    <rect x={x - 34 + ((j * 13) % 5) - 2 + Math.sin(drift * D * 0.9 + i + j * 0.4) * 1.6 * (j / r.skills)} y={STACK_BASE - (j + 1) * CARD_T} width={68} height={CARD_T - 1} rx={2} fill={j % 2 ? '#ece4d4' : '#f7f2e8'} />
                    <rect x={x - 34 + ((j * 13) % 5) - 2 + Math.sin(drift * D * 0.9 + i + j * 0.4) * 1.6 * (j / r.skills)} y={STACK_BASE - (j + 1) * CARD_T} width={68} height={2} fill="#8d5fc9" />
                  </g>
                ))}
                {n > 0 && (
                  <Txt x={x} y={STACK_BASE - n * CARD_T - 12} size={26} weight={800} color={PURPLE_LIT}>
                    {n}
                  </Txt>
                )}
                {sh > 0.3 && <rect x={x + 42} y={STACK_BASE - sh} width={20} height={sh} rx={4} fill={TEAL_M} />}
                {without > 0.02 && <rect x={x + 65} y={STACK_BASE - r.base * SCORE_PX * stag(without, i, 5, 1.5)} width={20} height={r.base * SCORE_PX * stag(without, i, 5, 1.5)} rx={4} fill={GREY_M} />}
              </g>
            );
          })}
          <line x1={250} x2={950} y1={STACK_BASE} y2={STACK_BASE} stroke={INK} strokeWidth={2} opacity={0.5} />
          {scores > 0.01 && (
            <g opacity={clamp(scores * 2)}>
              <line x1={250} x2={950} y1={STACK_BASE - 20 * SCORE_PX} y2={STACK_BASE - 20 * SCORE_PX} stroke={RED} strokeWidth={2.5} strokeDasharray="8 6" strokeDashoffset={-drift * D * 12} />
              <Txt x={244} y={STACK_BASE - 20 * SCORE_PX + 8} size={22} weight={750} anchor="end" color={RED}>
                20%
              </Txt>
            </g>
          )}
          <Txt x={1110} y={222} size={52} weight={850} color={PURPLE_LIT} opacity={g(c.big)}>
            21–26
          </Txt>
          <Txt x={1110} y={258} size={24} weight={650} color={PURPLE_LIT} opacity={g(c.big)}>
            skills written
          </Txt>
          <Txt x={1110} y={332} size={42} weight={850} color={TEAL_M} opacity={scores}>
            15.06–19.42
          </Txt>
          <Txt x={1110} y={366} size={24} weight={650} color={TEAL_M} opacity={scores}>
            score with skills, %
          </Txt>
          <Txt x={1110} y={436} size={42} weight={850} color={GREY_M} opacity={without}>
            18.63–19.99
          </Txt>
          <Txt x={1110} y={470} size={24} weight={650} color={GREY_M} opacity={without}>
            without skills, %
          </Txt>
          {g(c.decoy) > 0.01 && (
            <Txt x={585} y={172} size={30} weight={800} color={AMBER} opacity={g(c.decoy)}>
              skill counts: not sufficient to predict gains
            </Txt>
          )}
        </g>
      )}

      {/* ================= line 5: the gates ================= */}
      {cardU > 0.01 && (
        <g>
          <SkillCard
            id={ID}
            x={lerp(X0 + (solidLen * 2) / 3, 290, cardU)}
            y={lerp(280, 310, cardU) + Math.sin(drift * D) * 3}
            k={lerp(0.12, 0.72, cardU)}
            fs={1.2}
            title="a skill"
            steps={['', '', '']}
            show={{ title: 1, steps: 0 }}
            ruled
          />
          {/* the road from the card through the gates */}
          <line x1={420} x2={1200} y1={420} y2={420} stroke={INK} strokeWidth={2} opacity={0.35 * gates} />
          {Array.from({ length: 14 }, (_, i) => {
            const x = 420 + (((drift * D * 40 + i * 56) % 784) + 784) % 784;
            return <circle key={i} cx={x} cy={420} r={4} fill={PURPLE_LIT} opacity={0.7 * gates} />;
          })}
          {GATES.map((gt, i) => {
            const u = i < 2 ? stag(gates, i, 2, 0.6) : smooth(g(c.g3));
            if (u <= 0.01) return null;
            const h = 250 * u;
            const dashed = i === 2;
            const color = i === 0 ? GREEN : i === 1 ? AMBER : GREY_M;
            return (
              <g key={gt.label}>
                <path
                  d={`M${gt.x - 80} 420 V${420 - h + 80} A80 80 0 0 1 ${gt.x + 80} ${420 - h + 80} V420`}
                  fill={dashed ? 'none' : color}
                  fillOpacity={0.08}
                  stroke={color}
                  strokeWidth={5}
                  strokeDasharray={dashed ? '12 9' : undefined}
                />
                <Txt x={gt.x} y={455} size={28} weight={800} color={color} opacity={i === 0 ? clamp(g(c.g1)) : i === 1 ? clamp(g(c.g2) * 2) : u}>
                  {gt.label}
                </Txt>
              </g>
            );
          })}
          <Mark x={GATES[0].x} y={300} r={34} ok u={g(c.g1)} />
          {g(c.g2) > 0.01 && (
            <g>
              {Array.from({ length: 6 }, (_, i) => (
                <rect key={i} x={GATES[1].x - 54 + i * 18} y={294} width={14} height={22} rx={3} fill={i < count(g(c.g2), 6) ? AMBER : '#2a3140'} />
              ))}
              <Txt x={GATES[1].x} y={350} size={22} weight={650} color={AMBER} opacity={g(c.g2)}>
                by reuse
              </Txt>
            </g>
          )}
          {g(c.untested) > 0.01 && (
            <g transform={`translate(${GATES[2].x} 300) rotate(-8) scale(${lerp(1.3, 1, clamp(g(c.untested)))})`} opacity={clamp(g(c.untested) * 2)}>
              <rect x={-92} y={-26} width={184} height={48} rx={8} fill="none" stroke={RED} strokeWidth={3.5} />
              <Txt x={0} y={9} size={26} weight={850} color={RED}>
                never tested
              </Txt>
            </g>
          )}
          {g(c.note) > 0.01 && (
            <Txt x={GATES[2].x} y={150} size={22} weight={650} color={DIM} opacity={g(c.note)}>
              paper: same task rerun
            </Txt>
          )}
          <Txt x={GATES[0].x + 115} y={130} size={30} weight={800} color={INK} opacity={gates}>
            two bars to clear
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
