// Teach Without the Robot, chapter 4: a training stack loses its slate teleoperation anchor; three pairs of bars
// (UMI violet, teleop slate) land within a few points either way; 4,000 hours of UMI pre-training cut action error and
// lift real-robot success on one model; and the whole result ends fenced inside its four limits.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  Bracket,
  DIM,
  GOOD,
  INK,
  Label,
  SLATE,
  SLATE_LIT,
  SOFT,
  Strike,
  VIOLET,
  VIOLET_LIT,
  clamp01,
  lerp,
  steps,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);

// ── the three within-backbone comparisons (aggregate real-robot success, 160 rollouts each) ──
const PAIRS = [
  { name: 'StarVLA-QwenPI', umi: 51.3, tele: 53.8, gap: '−2.5 points', d: -2.5 },
  { name: 'OpenPI-π0.5', umi: 77.5, tele: 74.4, gap: '+3.1 points', d: 3.1 },
  { name: 'LingBot-VA', umi: 56.9, tele: 57.5, gap: '−0.6 points', d: -0.6 },
];
const BASE_Y = 450;
const PER = 3.5; // px per percentage point, from zero
const BW = 96;
const GAPX = 12;

// the stack
const SX = 150;
const SW = 300;
const S_TOP = 96;
const S_SPLIT = 398;
const S_BOT = 478;

const LOCKS = ['architecture', 'initialization', 'optimization', 'action representation', 'deployment'];
const GREYSTART = '#9096a8';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // line 0: the stack and its anchor
  const stack = steps(tl, 'stack', 0, [
    [0.05, 1, 1.2],
    [voice.on(3, 'Qwen') - 0.1, 0, 0.8],
    [voice.at(7) - 0.1, 1, 1.0],
    [voice.end(8) + 0.4, 0, 0.7],
  ]);
  const preLbl = vis(tl, 'preLbl', voice.on(0, 'seed') - 0.1, voice.at(1) + 0.4);
  const anchor = steps(tl, 'anchor', 0, [
    [voice.on(0, 'small') - 0.1, 1, 0.8],
    [voice.on(1, 'removes') - 0.05, 2, 1.3],
  ]);
  const ancLbl = vis(tl, 'ancLbl', voice.on(0, 'real-robot') - 0.1, voice.on(1, 'removes') - 0.1, 0.5, 0.4);

  // line 1: UMI-only post-training, can fidelity replace the anchor?
  const umiPost = vis(tl, 'umiPost', voice.on(1, 'post-training') - 0.1, voice.on(3, 'Qwen') - 0.1, 0.9, 0.8);
  const postLbl = vis(tl, 'postLbl', voice.on(1, 'post-training') - 0.1, voice.at(2) - 0.1);
  const question = vis(tl, 'question', voice.on(1, 'asks') - 0.1, voice.at(2) - 0.1);
  const fid = tl.channel('fid', 0);
  tl.tween(fid, 1, { at: voice.on(1, 'fidelity#2') - 0.05, dur: 1.4, ease: ease.move });
  const fidVis = vis(tl, 'fidVis', voice.on(1, 'fidelity#2') - 0.1, voice.at(2) - 0.1);

  // line 2: five things fixed, one changes
  const locks = LOCKS.map((w, i) => vis(tl, `lock${i}`, voice.on(2, w) - 0.1, voice.at(3) - 0.2, 0.5, 0.6));
  const fixed = vis(tl, 'fixed', voice.on(2, 'stay fixed') - 0.1, voice.at(3) - 0.2);
  const swapVis = vis(tl, 'swapVis', voice.on(2, 'Only') - 0.1, voice.at(3) - 0.2);
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 3, { at: voice.on(2, 'Only') - 0.1, dur: voice.end(2) - voice.on(2, 'Only') + 0.3, ease: ease.linear });

  // lines 3 to 5: three pairs of bars
  const pairName = [voice.on(3, 'Star'), voice.on(4, 'Open'), voice.on(5, 'Ling')].map((at, i) => vis(tl, `pn${i}`, at - 0.1, voice.end(6) + 0.4));
  const rise = [voice.on(3, 'U M I') - 0.1, voice.on(4, 'is') - 0.3, voice.on(5, 'is') - 0.3].map((at, i) => {
    const ch = tl.channel(`rise${i}`, 0);
    tl.tween(ch, 1, { at, dur: 1.1, ease: ease.move });
    tl.tween(ch, 0, { at: voice.end(6) + 0.4, dur: 0.7, ease: ease.move });
    return ch;
  });
  const gapVis = [voice.on(3, 'two point five'), voice.on(4, 'three point one'), voice.on(5, 'zero point six')].map((at, i) =>
    vis(tl, `gap${i}`, at - 0.05, voice.end(6) + 0.4),
  );
  const slide = steps(tl, 'slide', 0, [[voice.at(6) - 0.2, 1, 1.0]]);
  const npairs = steps(tl, 'npairs', 1, [
    [voice.on(4, 'Open') - 0.2, 2, 0.9],
    [voice.on(5, 'Ling') - 0.2, 3, 0.9],
  ]);
  const center7 = steps(tl, 'center7', 1, [[voice.on(7, 'reduce') - 0.3, 0, 1.0]]);

  // line 6: parity, not superiority, not pooled
  const dir = vis(tl, 'dir', voice.on(6, 'direction') - 0.05, voice.end(6) + 0.4);
  const stamp = steps(tl, 'stamp', 0, [
    [voice.on(6, 'approximate') - 0.05, 1, 0.5],
    [voice.end(6) + 0.4, 0, 0.6],
    [voice.at(9) - 0.1, 1, 0.8],
  ]);
  const notSup = vis(tl, 'notSup', voice.on(6, 'not superiority') - 0.05, voice.end(6) + 0.4);
  const notSupX = vis(tl, 'notSupX', voice.on(6, 'superiority'), undefined, 0.45);
  const notPool = vis(tl, 'notPool', voice.on(6, 'pooled') - 0.1, voice.end(6) + 0.4);
  const notPoolX = vis(tl, 'notPoolX', voice.on(6, 'architecture'), undefined, 0.45);

  // line 7: 4,000 hours, −41% action error on StarVLA-QwenPI
  const tag = vis(tl, 'tag', voice.on(7, 'Star') - 0.1, voice.end(8) + 0.4);
  const hours = vis(tl, 'hours', voice.on(7, 'four thousand') - 0.1, voice.end(8) + 0.4);
  const err = vis(tl, 'err', voice.on(7, 'reduce') - 0.1, voice.end(8) + 0.4);
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: voice.on(7, 'error') - 0.1, dur: 1.8, ease: ease.move });
  const pct = vis(tl, 'pct', voice.on(7, 'forty-one') - 0.05, voice.end(8) + 0.4);
  const preT = vis(tl, 'preT', voice.on(7, 'pre-training') - 0.1, undefined, 0.5);
  const tuck = steps(tl, 'tuck', 0, [[voice.at(8) - 0.1, 1, 1.0]]);

  // line 8: +18.1 points from the UMI-pretrained start
  const recipe = vis(tl, 'recipe', voice.on(8, 'recipe') - 0.1, voice.end(8) + 0.4);
  const ckpt = vis(tl, 'ckpt', voice.on(8, 'checkpoint') - 0.1, voice.end(8) + 0.4);
  const qwen = vis(tl, 'qwen', voice.on(8, 'Qwen') - 0.1, voice.end(8) + 0.4);
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(8, 'adds') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(lift, 0, { at: voice.end(8) + 0.4, dur: 0.6, ease: ease.move });
  const plus = vis(tl, 'plus', voice.on(8, 'eighteen') - 0.05, voice.end(8) + 0.4);

  // line 9: the fence
  const mini = vis(tl, 'mini', voice.at(9) - 0.1, undefined, 0.9);
  const fence = tl.channel('fence', 0);
  tl.tween(fence, 1, { at: voice.on(9, 'boundary') - 0.1, dur: 1.2, ease: ease.draw });
  const posts = ['four tabletop', 'forty', 'unequal', 'no ablation'].map((w, i) => vis(tl, `post${i}`, voice.on(9, w) - 0.1, undefined, 0.6));
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(9, 'forty'), dur: 1.4, ease: ease.linear });

  return {
    tl, life, stack, preLbl, anchor, ancLbl, umiPost, postLbl, question, fid, fidVis, locks, fixed, swapVis, swap, pairName,
    rise, gapVis, slide, npairs, center7, dir, stamp, notSup, notSupX, notPool, notPoolX, tag, hours, err, fall, pct, preT, tuck, recipe, ckpt,
    qwen, lift, plus, mini, fence, posts, ticks,
  };
}
const scene = buildScene();

/** A block of data: a filled slab with rows of small marks, a rim of light and a shine. */
function DataBlock({ x, y, w, h, fill, rim, t, opacity = 1, marks = true }: { x: number; y: number; w: number; h: number; fill: string; rim: string; t: number; opacity?: number; marks?: boolean }) {
  if (opacity <= 0.01 || h <= 0.5) return null;
  const rows = Math.max(1, Math.floor((h - 14) / 16));
  const cols = Math.max(1, Math.floor((w - 20) / 22));
  const els = [];
  if (marks) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = r * cols + c;
        const tw = 0.18 + 0.22 * Math.max(0, Math.sin(t * 1.4 - c * 0.45 - r * 0.7));
        els.push(<rect key={k} x={x + 12 + c * 22} y={y + 10 + r * 16} width={14 - ((k * 7) % 5)} height={6} rx={3} fill="#ffffff" opacity={tw} />);
      }
    }
  }
  return (
    <g opacity={opacity}>
      <rect x={x + 8} y={y + 8} width={w} height={h} rx={14} fill="#000" opacity={0.3} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill={fill} stroke={rim} strokeWidth={2.5} />
      <rect x={x + 4} y={y + 4} width={w - 8} height={Math.min(18, h / 3)} rx={8} fill="#ffffff" opacity={0.1} />
      {els}
    </g>
  );
}

function Padlock({ x, y, s = 1, open = 0, color = SOFT }: { x: number; y: number; s?: number; open?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M-9,-2 v-8 a9,9 0 0 1 18,0 v${8 - open * 10}`} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <rect x={-13} y={-3} width={26} height={20} rx={4} fill={color} />
      <circle cx={0} cy={6} r={3} fill="#1a1d2a" />
    </g>
  );
}

function AnchorGlyph({ x, y, s = 1, color }: { x: number; y: number; s?: number; color: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round">
      <circle cx={0} cy={-14} r={5} />
      <line x1={0} y1={-9} x2={0} y2={14} />
      <line x1={-9} y1={-3} x2={9} y2={-3} />
      <path d="M-14,4 q2,12 14,12 q12,0 14,-12" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const stack = s.get(S.stack);
  const anchor = s.get(S.anchor);
  const umiPost = s.get(S.umiPost);
  const slide = s.get(S.slide);
  const tuck = s.get(S.tuck);
  const inL7 = t >= voice.at(7) - 0.2;

  // group centres for the bars
  const np = s.get(S.npairs);
  const gx = (i: number) => lerp(640 + (i - (np - 1) / 2) * 330, 175 + i * 255, slide);
  const z = 1 + 0.55 * clamp01((3 - np) / 2);
  const per = PER * z;
  const bw = BW * z;
  const ty = (v: number) => BASE_Y - v * per;

  // the anchor block: slides in, then out to the right
  const ancIn = clamp01(anchor);
  const ancOut = clamp01(anchor - 1);
  const ancX = SX + 340 * ancOut - 60 * (1 - ancIn);
  const ancO = ancIn * (1 - ancOut);

  // the post-training slot in line 2 swaps between UMI and teleop
  const swap = s.get(S.swap);
  const swapVis = s.get(S.swapVis);
  const swapPhase = (Math.sin(swap * Math.PI * 2 - Math.PI / 2) + 1) / 2; // 0 = UMI, 1 = teleop

  // line 7 stack: a tall pre-training layer
  const fall = s.get(S.fall);
  const ERR_B = 450;
  const EPX = 2.3;
  const afterV = lerp(100, 59, fall);
  const lift = s.get(S.lift);
  const k7 = s.get(S.center7);
  const c7 = (a: number, b: number) => lerp(a, b, k7);

  return (
    <g>
      {/* ── the training stack (lines 0 to 2) ── */}
      {stack > 0.01 && !inL7 && (
        <g>
          <DataBlock x={SX} y={lerp(S_SPLIT, S_TOP, stack)} w={SW} h={(S_SPLIT - S_TOP) * stack} fill={VIOLET} rim={VIOLET_LIT} t={t} />
          {ancO > 0.01 && (
            <g>
              <DataBlock x={ancX} y={S_SPLIT + 8} w={SW} h={S_BOT - S_SPLIT - 8} fill={SLATE} rim={SLATE_LIT} t={t} opacity={ancO} marks={false} />
              <g opacity={ancO}>
                <AnchorGlyph x={ancX + SW / 2} y={S_SPLIT + 44} s={1.3} color="#1b2130" />
              </g>
            </g>
          )}
          {umiPost > 0.01 && (
            <g transform={`translate(${-80 * (1 - umiPost)},0)`}>
              <DataBlock
                x={SX}
                y={S_SPLIT + 8}
                w={SW}
                h={S_BOT - S_SPLIT - 8}
                fill={swapVis > 0.01 ? mixHex(VIOLET, SLATE, swapPhase * swapVis) : VIOLET}
                rim={swapVis > 0.01 ? mixHex(VIOLET_LIT, SLATE_LIT, swapPhase * swapVis) : VIOLET_LIT}
                t={t}
                opacity={umiPost}
              />
              {swapVis > 0.01 && <rect x={SX - 8} y={S_SPLIT} width={SW + 16} height={S_BOT - S_SPLIT + 8} rx={18} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="10 7" opacity={swapVis} />}
            </g>
          )}
        </g>
      )}
      {/* stack labels */}
      <g opacity={s.get(S.preLbl)}>
        <Label x={SX + SW + 34} y={230} size={34} anchor="start" color={VIOLET_LIT}>
          robot-free UMI data
        </Label>
        <Label x={SX + SW + 34} y={270} size={28} anchor="start" color={SOFT}>
          pre-training: seeds the policy
        </Label>
      </g>
      <g opacity={s.get(S.ancLbl)}>
        <Label x={SX + SW + 34} y={432} size={34} anchor="start" color={SLATE_LIT}>
          real-robot teleoperation
        </Label>
        <Label x={SX + SW + 34} y={470} size={28} anchor="start" color={SOFT}>
          the anchor, at the end
        </Label>
      </g>
      <Label x={SX + SW + 34} y={448} size={32} anchor="start" color={VIOLET_LIT} opacity={s.get(S.postLbl)}>
        post-training on UMI only
      </Label>
      <Label x={640} y={86} size={40} weight={700} color={INK} opacity={s.get(S.question)}>
        can fidelity replace the anchor?
      </Label>
      {s.get(S.fidVis) > 0.01 && (
        <g opacity={s.get(S.fidVis)}>
          <rect x={1000} y={170} width={44} height={260} rx={22} fill="#141826" stroke="#4a5370" strokeWidth={2} />
          <rect x={1006} y={424 - 248 * (0.15 + 0.85 * s.get(S.fid))} width={32} height={248 * (0.15 + 0.85 * s.get(S.fid))} rx={16} fill={VIOLET_LIT} />
          <Label x={1022} y={470} size={30} color={INK}>
            fidelity
          </Label>
          <Label x={1060} y={190} size={24} anchor="start" color={DIM}>
            high
          </Label>
          <Label x={1060} y={428} size={24} anchor="start" color={DIM}>
            low
          </Label>
        </g>
      )}
      {/* line 2: locks */}
      {S.locks.map((ch, i) => {
        const o = s.get(ch);
        if (o <= 0.01) return null;
        const y = 150 + i * 58;
        return (
          <g key={i} opacity={o} transform={`translate(${(1 - o) * 30},0)`}>
            <rect x={700} y={y - 26} width={420} height={50} rx={25} fill="#151a29" stroke="#4a5370" strokeWidth={2} />
            <Padlock x={730} y={y - 4} s={1} />
            <Label x={760} y={y + 9} size={28} anchor="start" color={INK}>
              {LOCKS[i]}
            </Label>
          </g>
        );
      })}
      <Label x={910} y={98} size={30} color={SOFT} opacity={s.get(S.fixed)}>
        five things held fixed
      </Label>
      {swapVis > 0.01 && (
        <g opacity={swapVis}>
          <Padlock x={SX + SW + 40} y={S_SPLIT + 36} s={1.2} open={1} color={INK} />
          <Label x={SX + SW + 70} y={S_SPLIT + 46} size={28} anchor="start" color={INK}>
            one thing changes: the data
          </Label>
        </g>
      )}

      {/* ── lines 3 to 6: three pairs of bars ── */}
      {s.get(S.rise[0]) > 0.001 &&
        (() => {
          const o = clamp01(s.get(S.rise[0]) * 2);
          const x0 = lerp(110, 70, slide);
          const x1 = lerp(1170, 830, slide);
          return (
            <g opacity={o}>
              {[25, 50, 75, 100].map((v) => (
                <g key={v}>
                  <line x1={x0} y1={ty(v)} x2={x1} y2={ty(v)} stroke="#39415a" strokeWidth={1.5} strokeDasharray={v === 50 || v === 100 ? undefined : '4 8'} />
                  {(v === 50 || v === 100) && ty(v) > 60 && slide < 0.99 && (
                    <Label x={x0 - 8} y={ty(v) + 8} size={22} anchor="end" color={DIM} opacity={1 - slide}>
                      {`${v}%`}
                    </Label>
                  )}
                </g>
              ))}
            </g>
          );
        })()}
      {PAIRS.map((p, i) => {
        const r = s.get(S.rise[i]);
        const nm = s.get(S.pairName[i]);
        if (r <= 0.001 && nm <= 0.01) return null;
        const cx = gx(i);
        const BW = bw;
        const xu = cx - BW - GAPX / 2;
        const xt = cx + GAPX / 2;
        const hu = p.umi * per * r;
        const ht = p.tele * per * r;
        const g = s.get(S.gapVis[i]);
        const topU = BASE_Y - hu;
        const topT = BASE_Y - ht;
        const by = Math.min(ty(p.umi), ty(p.tele)) - 62;
        return (
          <g key={i}>
            <line x1={cx - BW - 30} y1={BASE_Y} x2={cx + BW + 30} y2={BASE_Y} stroke={SOFT} strokeWidth={2.5} opacity={Math.max(nm, r)} />
            {r > 0.001 && (
              <g>
                <rect x={xu} y={topU} width={BW} height={hu} rx={6} fill={VIOLET} stroke={VIOLET_LIT} strokeWidth={2} />
                <rect x={xu + 4} y={topU + 4} width={BW - 8} height={Math.min(14, hu / 3)} rx={5} fill="#fff" opacity={0.12} />
                <rect x={xt} y={topT} width={BW} height={ht} rx={6} fill={SLATE} stroke={SLATE_LIT} strokeWidth={2} />
                <rect x={xt + 4} y={topT + 4} width={BW - 8} height={Math.min(14, ht / 3)} rx={5} fill="#fff" opacity={0.15} />
                {i === 0 && (
                  <g>
                    <Label x={xu + BW / 2} y={BASE_Y - 16} size={26} color="#fff" opacity={clamp01(r * 3 - 1.5)}>
                      UMI
                    </Label>
                    <Label x={xt + BW / 2} y={BASE_Y - 16} size={24} color="#fff" opacity={clamp01(r * 3 - 1.5)}>
                      teleop
                    </Label>
                  </g>
                )}
                {[xu, xt].map((bx, j) => {
                  const hh = j ? ht : hu;
                  const sx = ((t * 40 + i * 37 + j * 19) % (BW + 60)) - 30;
                  return sx > 0 && sx < BW - 8 ? <rect key={j} x={bx + sx} y={BASE_Y - hh + 6} width={8} height={Math.max(0, hh - 12)} rx={4} fill="#fff" opacity={0.08} /> : null;
                })}
                <Label x={xu + BW / 2} y={topU - 12} size={30} color={VIOLET_LIT} opacity={clamp01(r * 4 - 3)}>
                  {`${p.umi}%`}
                </Label>
                <Label x={xt + BW / 2} y={topT - 12} size={30} color={SLATE_LIT} opacity={clamp01(r * 4 - 3)}>
                  {`${p.tele}%`}
                </Label>
              </g>
            )}
            {g > 0.01 && (
              <g opacity={g}>
                <Bracket x1={xu + 10} x2={xt + BW - 10} y={by + 16} color={INK} tick={12} down />
                <Label x={cx} y={by} size={32} weight={700} color={INK}>
                  {p.gap}
                </Label>
                {s.get(S.dir) > 0.01 && (
                  <path
                    d={p.d > 0 ? `M${cx + 100},${by - 2} l12,-18 l12,18 Z` : `M${cx + 100},${by - 20} l12,18 l12,-18 Z`}
                    fill={p.d > 0 ? GOOD : BAD}
                    opacity={s.get(S.dir)}
                  />
                )}
              </g>
            )}
            <Label x={cx} y={BASE_Y + 40} size={28} color={INK} opacity={nm}>
              {p.name}
            </Label>
          </g>
        );
      })}
      {s.get(S.dir) > 0.01 && (
        <Label x={1045} y={120} size={30} color={SOFT} opacity={s.get(S.dir)}>
          no consistent direction
        </Label>
      )}
      {s.get(S.stamp) > 0.01 && t < voice.at(9) - 0.2 && (
        <g opacity={s.get(S.stamp)} transform={`rotate(-3,1045,230) translate(1045,230) scale(${lerp(1.3, 1, s.get(S.stamp))}) translate(-1045,-230)`}>
          <rect x={880} y={160} width={330} height={130} rx={18} fill="#0f1a16" stroke={GOOD} strokeWidth={4} />
          <text x={1045} y={216} fontSize={40} fontWeight={800} fill={GOOD} textAnchor="middle" fontFamily="inherit">
            approximate
            <tspan x={1045} dy={50}>
              parity
            </tspan>
          </text>
        </g>
      )}
      {s.get(S.notSup) > 0.01 && (
        <g opacity={s.get(S.notSup)}>
          <Label x={1045} y={360} size={30} color={SOFT}>
            not ‘UMI wins’
          </Label>
          <Strike x1={945} x2={1145} y={350} u={s.get(S.notSupX)} />
        </g>
      )}
      {s.get(S.notPool) > 0.01 && (
        <g opacity={s.get(S.notPool)}>
          <Label x={1045} y={428} size={30} color={SOFT}>
            no pooled score
          </Label>
          <Strike x1={945} x2={1145} y={418} u={s.get(S.notPoolX)} />
        </g>
      )}

      {/* ── lines 7 and 8: pre-training ── */}
      {stack > 0.01 && inL7 && (
        <g>
          <DataBlock x={c7(90, 455)} y={lerp(450, 150, stack)} w={c7(250, 370)} h={300 * stack} fill={VIOLET} rim={VIOLET_LIT} t={t} />
          <g opacity={s.get(S.hours)}>
            <Label x={c7(215, 640)} y={c7(305, 300)} size={c7(50, 80)} weight={800} color="#fff">
              4,000
            </Label>
            <Label x={c7(215, 640)} y={c7(345, 352)} size={c7(30, 40)} color="#fff">
              hours
            </Label>
          </g>
          <Label x={c7(215, 640)} y={488} size={c7(26, 30)} color={VIOLET_LIT} opacity={1 - s.get(S.preT)}>
            robot-free UMI data
          </Label>
          <Label x={c7(215, 640)} y={488} size={c7(26, 30)} color={VIOLET_LIT} opacity={s.get(S.preT)}>
            UMI pre-training
          </Label>
        </g>
      )}
      {s.get(S.tag) > 0.01 && (
        <g opacity={s.get(S.tag)}>
          <rect x={c7(78, 503)} y={84} width={274} height={44} rx={22} fill="#1d1830" stroke={INK} strokeWidth={2} />
          <circle cx={c7(100, 525)} cy={106} r={6} fill={INK} />
          <Label x={c7(224, 649)} y={116} size={26} color={INK}>
            StarVLA-QwenPI only
          </Label>
        </g>
      )}
      {s.get(S.err) > 0.01 && (
        <g opacity={s.get(S.err)}>
          <Label x={640} y={112} size={26} color={INK}>
            action error, 10 unseen tasks
          </Label>
          <line x1={520} y1={ERR_B} x2={770} y2={ERR_B} stroke={SOFT} strokeWidth={2.5} />
          <rect x={540} y={ERR_B - 100 * EPX} width={86} height={100 * EPX} rx={6} fill={GREYSTART} stroke="#c3c7d3" strokeWidth={2} />
          <rect x={656} y={ERR_B - afterV * EPX} width={86} height={afterV * EPX} rx={6} fill={VIOLET} stroke={VIOLET_LIT} strokeWidth={2} />
          {fall > 0.01 && fall < 0.999 && <rect x={656} y={ERR_B - 100 * EPX} width={86} height={(100 - afterV) * EPX} rx={6} fill="none" stroke={VIOLET_LIT} strokeWidth={2} strokeDasharray="6 5" />}
          <Label x={583} y={ERR_B - 16} size={22} color="#fff">
            before
          </Label>
          <Label x={699} y={ERR_B - 16} size={22} color="#fff">
            after
          </Label>
        </g>
      )}
      {s.get(S.pct) > 0.01 && (
        <g opacity={s.get(S.pct)}>
          <path d={`M752,${ERR_B - 100 * EPX} h18 v${41 * EPX} h-18`} fill="none" stroke={INK} strokeWidth={3} />
          <Label x={lerp(1010, 699, tuck)} y={lerp(340, ERR_B - 59 * EPX - 22, tuck)} size={lerp(120, 46, tuck)} weight={800} color={INK}>
            −41%
          </Label>
        </g>
      )}
      {/* line 8: two starts, one fixed recipe */}
      {s.get(S.recipe) > 0.01 && (
        <g opacity={s.get(S.recipe)}>
          <Label x={1050} y={112} size={24} color={SOFT}>
            same recipe
          </Label>
          <Label x={1050} y={142} size={24} color={SOFT}>
            same 3,200 task trajectories
          </Label>
        </g>
      )}
      {s.get(S.qwen) > 0.01 && (
        <g opacity={s.get(S.qwen)}>
          <rect x={860} y={400} width={180} height={64} rx={16} fill="#2a2e3c" stroke={GREYSTART} strokeWidth={2.5} />
          <Label x={950} y={426} size={22} color={INK}>
            Qwen-VL
          </Label>
          <Label x={950} y={454} size={22} color={INK}>
            start
          </Label>
        </g>
      )}
      {s.get(S.ckpt) > 0.01 &&
        (() => {
          const rise = 18.1 * 8 * lift;
          return (
            <g opacity={s.get(S.ckpt)}>
              {lift > 0.01 && <rect x={1056} y={400} width={184} height={64} rx={16} fill="none" stroke={VIOLET_LIT} strokeWidth={2} strokeDasharray="6 6" />}
              <rect x={1056} y={400 - rise} width={184} height={64} rx={16} fill={VIOLET} stroke={VIOLET_LIT} strokeWidth={2.5} />
              <Label x={1148} y={426 - rise} size={22} color="#fff">
                UMI-pretrained
              </Label>
              <Label x={1148} y={454 - rise} size={22} color="#fff">
                start
              </Label>
            </g>
          );
        })()}
      {s.get(S.plus) > 0.01 && (
        <g opacity={s.get(S.plus)}>
          <line x1={1048} y1={432} x2={1048} y2={432 - 18.1 * 8 + 10} stroke={GOOD} strokeWidth={4} />
          <path d={`M1048,${432 - 18.1 * 8} l-10,16 l20,0 Z`} fill={GOOD} />
          <Label x={1032} y={350} size={52} weight={800} color={GOOD} anchor="end">
            +18.1
          </Label>
          <Label x={1032} y={384} size={26} color={GOOD} anchor="end">
            points
          </Label>
        </g>
      )}

      {/* ── line 9: the fence ── */}
      {s.get(S.mini) > 0.01 &&
        (() => {
          const o = s.get(S.mini);
          const fence = s.get(S.fence);
          const FX0 = 360;
          const FX1 = 920;
          const FY0 = 110;
          const FY1 = 470;
          const per = (FX1 - FX0) * 2 + (FY1 - FY0) * 2;
          const k = 0.55;
          const mb = 440;
          return (
            <g>
              <g opacity={o}>
                {PAIRS.map((p, i) => {
                  const cx = 500 + i * 140;
                  return (
                    <g key={i}>
                      <rect x={cx - 34} y={mb - p.umi * PER * k} width={32} height={p.umi * PER * k} rx={4} fill={VIOLET} stroke={VIOLET_LIT} strokeWidth={1.5} />
                      <rect x={cx + 2} y={mb - p.tele * PER * k} width={32} height={p.tele * PER * k} rx={4} fill={SLATE} stroke={SLATE_LIT} strokeWidth={1.5} />
                      {(() => {
                        const sx = ((t * 30 + i * 23) % 100) - 34;
                        return sx > -34 && sx < 30 ? <rect x={cx + sx} y={mb - 40} width={4} height={36} rx={2} fill="#fff" opacity={0.1} /> : null;
                      })()}
                    </g>
                  );
                })}
                <line x1={420} y1={mb} x2={860} y2={mb} stroke={SOFT} strokeWidth={2} />
              </g>
              {s.get(S.stamp) > 0.01 && t >= voice.at(9) - 0.2 && (
                <g opacity={s.get(S.stamp)} transform={`rotate(-3,640,200) translate(640,200) scale(${1 + 0.015 * Math.sin(t * 1.5)}) translate(-640,-200)`}>
                  <rect x={430} y={136} width={420} height={128} rx={18} fill="#0f1a16" stroke={GOOD} strokeWidth={4} />
                  <Label x={640} y={192} size={40} weight={800} color={GOOD}>
                    approximate parity
                  </Label>
                  <Label x={640} y={238} size={28} color={GOOD}>
                    inside these limits
                  </Label>
                </g>
              )}
              {fence > 0.001 && (
                <g>
                  <rect x={FX0} y={FY0} width={FX1 - FX0} height={FY1 - FY0} rx={8} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray={`${fence * per} ${per}`} />
                  <rect x={FX0 + 10} y={FY0 + 10} width={FX1 - FX0 - 20} height={FY1 - FY0 - 20} rx={6} fill="none" stroke={SOFT} strokeWidth={1.5} opacity={0.5 * fence} />
                  {[
                    [FX0, FY0],
                    [FX1, FY0],
                    [FX0, FY1],
                    [FX1, FY1],
                  ].map(([x, y], i) => (
                    <rect key={i} x={x - 9} y={y - 22} width={18} height={44} rx={4} fill={SOFT} opacity={clamp01(fence * 4 - i)} />
                  ))}
                </g>
              )}
            </g>
          );
        })()}
      {(() => {
        const p = S.posts.map((c) => s.get(c));
        const tk = s.get(S.ticks);
        return (
          <g>
            {p[0] > 0.01 && (
              <g opacity={p[0]}>
                {[0, 1, 2, 3].map((k) => (
                  <g key={k} transform={`translate(${110 + k * 56},160)`}>
                    <rect x={-20} y={0} width={40} height={8} rx={3} fill={SOFT} />
                    <line x1={-14} y1={8} x2={-14} y2={30} stroke={SOFT} strokeWidth={4} />
                    <line x1={14} y1={8} x2={14} y2={30} stroke={SOFT} strokeWidth={4} />
                  </g>
                ))}
                <Label x={194} y={236} size={30} color={INK}>
                  4 tabletop tasks
                </Label>
              </g>
            )}
            {p[1] > 0.01 && (
              <g opacity={p[1]}>
                {Array.from({ length: 40 }, (_, k) => (
                  <line key={k} x1={985 + (k % 20) * 11} y1={150 + Math.floor(k / 20) * 30} x2={985 + (k % 20) * 11} y2={172 + Math.floor(k / 20) * 30} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={k < tk * 40 ? 1 : 0} />
                ))}
                <Label x={1090} y={236} size={30} color={INK}>
                  40 rollouts per pair
                </Label>
              </g>
            )}
            {p[2] > 0.01 && (
              <g opacity={p[2]}>
                <rect x={130} y={348} width={34} height={44} rx={4} fill={VIOLET} stroke={VIOLET_LIT} strokeWidth={2} />
                <Label x={194} y={384} size={44} weight={700} color={INK}>
                  ≠
                </Label>
                <rect x={224} y={348} width={34} height={44} rx={4} fill={SLATE} stroke={SLATE_LIT} strokeWidth={2} />
                <Label x={194} y={432} size={30} color={INK}>
                  not sample matched
                </Label>
              </g>
            )}
            {p[3] > 0.01 && (
              <g opacity={p[3]}>
                {[0, 1, 2].map((k) => (
                  <g key={k}>
                    <circle cx={1030 + k * 60} cy={368} r={22} fill="#1a1f2e" stroke={SOFT} strokeWidth={2.5} />
                    <Label x={1030 + k * 60} y={378} size={26} weight={700} color={SOFT}>
                      ?
                    </Label>
                  </g>
                ))}
                <Label x={1090} y={432} size={30} color={INK}>
                  no per-part ablation
                </Label>
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}

function mixHex(a: string, b: string, u: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const k = clamp01(u);
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',')})`;
}

export const vizScene = () => scene;
