// Erase, Then Write, chapter 5: the control panel steps back into its lineage, then the authors' numbers, caveats, one limit and the cost.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  DECAY,
  DECAY_LIT,
  DIM,
  Dial,
  ERASE,
  ERASE_LIT,
  ExampleTag,
  FAINT,
  INK,
  Label,
  MEM_A_LIT,
  MEM_B_LIT,
  NAVY,
  PATTERN,
  POS,
  POS_LIT,
  Panel,
  RIGHT,
  SOFT,
  TROUBLE,
  WARM_TAG,
  WRITE_LIT,
  clamp01,
  lerp,
  mix,
  smooth,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-gated-deltanet-2-5';

// ── data from the paper (reported, replotted) ──────────────────────────────
const ROWS = [
  { title: 'perplexity, lower is better', a: 16.4, b: 15.9, max: 20, fmt: (v: number) => v.toFixed(2), delta: '−0.50' },
  { title: 'one number in a long text (4K tokens)', a: 87.2, b: 93.0, max: 100, fmt: (v: number) => v.toFixed(1), delta: '+5.8' },
  { title: 'multi-key retrieval (4K tokens)', a: 27.8, b: 37.8, max: 100, fmt: (v: number) => v.toFixed(1), delta: '+10.0' },
];
const S5 = { chance: 0.8, r1: 0.9, r2: 2.8 };
/** the key both terms use (memory B's key from chapter 3) */
const KEY = [0, 0.5, 0.5, 0.5, 0.5, 0, 0, 0];
// erase gate values under a cap of 1, then a cap of 2 (a sketch, not data)
const CAP1 = [0.9, 1, 0.7, 1, 0.5, 0.8, 1, 0.6];
const CAP2 = [1.6, 1.9, 0.9, 1.4, 0.6, 1.2, 1.8, 0.8];
// card shuffles: a fixed walk through orderings of five cards
const PERMS = [
  [0, 1, 2, 3, 4],
  [2, 0, 4, 1, 3],
  [4, 3, 0, 2, 1],
  [1, 4, 3, 0, 2],
  [3, 2, 1, 4, 0],
  [0, 3, 4, 2, 1],
  [2, 1, 0, 4, 3],
  [4, 0, 2, 3, 1],
  [1, 2, 3, 0, 4],
  [3, 4, 1, 2, 0],
];

// ── layout ─────────────────────────────────────────────────────────────────
const HOME = { cx: 640, cy: 316, k: 1 };
const SLOTS = [180, 480, 780, 1080];
const SLOT_Y = 280;
const SLOT_K = 0.42;
/** the first step back: smaller, still the hero, before the line of four arrives */
const MID = { cx: 640, cy: 290, k: 0.68 };
const CORNER = { cx: 210, cy: 300, k: 0.5 };
const FINAL = { cx: 450, cy: 316, k: 0.95 };
const BAR = { x: 520, w: 470, y0: 128, dy: 116, th: 26 };
const GDN = '#8496b5';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const back = ch('back');
  const name4 = ch('name4');
  const minis = ch('minis');
  const oneCtl = ch('oneCtl');
  const s1 = ch('s1');
  const d1 = ch('d1');
  const s2 = ch('s2');
  const d2 = ch('d2');
  const s3 = ch('s3');
  const strip3 = ch('strip3');
  const d3 = ch('d3');
  const lineOut = ch('lineOut');
  const grow = ch('grow');
  const lD = ch('lD');
  const lE = ch('lE');
  const lW = ch('lW');
  const sep = ch('sep');
  const keyK = ch('keyK');
  const corner = ch('corner');
  const quest = ch('quest');
  const rep = ch('rep');
  const params = ch('params');
  const tokens = ch('tokens');
  const replot = ch('replot');
  const header = ch('header');
  const r0 = ch('r0');
  const r1 = ch('r1');
  const r2 = ch('r2');
  const bands = ch('bands');
  const fell = ch('fell');
  const own = ch('own');
  const pulse13 = ch('pulse13');
  const synth = ch('synth');
  const expect = ch('expect');
  const barsOut = ch('barsOut');
  const headerOut = ch('headerOut');
  const cardsIn = ch('cardsIn');
  const shuffle = ch('shuffle');
  const gauge = ch('gauge');
  const chanceBar = ch('chanceBar');
  const cap = ch('cap', 1);
  const barB = ch('barB');
  const five = ch('five');
  const zoom = ch('zoom');
  const b2num = ch('b2num');
  const s5Out = ch('s5Out');
  const final = ch('final');
  const budget = ch('budget');
  const lightUp = ch('lightUp');
  const best = ch('best');
  const cost = ch('cost');

  tl.tween(life, voice.duration * 0.5, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: step back; the panel is the last of a line that adds one control at a time
  tl.tween(back, 1, { at: voice.on(0, 'Step'), dur: 1.4, ease: ease.move });
  tl.tween(back, 2, { at: voice.on(0, 'line'), dur: 1.4, ease: ease.move });
  tl.tween(name4, 1, { at: voice.on(0, 'paper'), dur: 0.5, ease: ease.enter });
  tl.tween(minis, 3, { at: voice.on(0, 'line') , dur: 2.2, ease: ease.linear });
  tl.tween(oneCtl, 1, { at: voice.on(0, 'adding'), dur: 0.5, ease: ease.enter });

  // line 1: delta net, gated delta net, Kimi delta attention
  tl.tween(oneCtl, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(s1, 1, { at: voice.on(1, 'delta net'), dur: 0.5, ease: ease.enter });
  tl.tween(d1, 1, { at: voice.on(1, 'write only'), dur: 0.5, ease: ease.enter });
  tl.tween(s2, 1, { at: voice.on(1, 'Gating'), dur: 0.5, ease: ease.enter });
  tl.tween(d2, 1, { at: voice.on(1, 'scalar'), dur: 0.5, ease: ease.enter });
  tl.tween(s3, 1, { at: voice.on(1, 'Kimi'), dur: 0.5, ease: ease.enter });
  tl.tween(strip3, 8, { at: voice.on(1, 'made'), dur: 1.0, ease: ease.linear });
  tl.tween(d3, 1, { at: voice.on(1, 'channel-wise') - 0.2, dur: 0.5, ease: ease.enter });

  // line 2: the paper's panel again, large: three gates set separately; erase and write share the key
  tl.tween(lineOut, 1, { at: voice.at(2), dur: 0.7, ease: ease.move });
  tl.tween(grow, 1, { at: voice.at(2), dur: 1.2, ease: ease.move });
  tl.tween(lD, 1, { at: voice.on(2, 'decay'), dur: 1.0, ease: ease.linear });
  tl.tween(lE, 1, { at: voice.on(2, 'erase'), dur: 1.0, ease: ease.linear });
  tl.tween(lW, 1, { at: voice.on(2, 'write'), dur: 1.0, ease: ease.linear });
  tl.tween(sep, 1, { at: voice.on(2, 'separately'), dur: 0.5, ease: ease.enter });
  tl.tween(keyK, 1, { at: voice.on(2, 'Erase'), dur: 0.8, ease: ease.move });

  // line 3: does it pay? the authors' reported numbers
  const l3 = voice.at(3);
  tl.tween(keyK, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(sep, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(corner, 1, { at: l3, dur: 1.2, ease: ease.move });
  tl.tween(quest, 1, { at: l3 + 0.4, dur: 0.5, ease: ease.pop });
  tl.tween(quest, 0, { at: voice.on(3, 'numbers') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(rep, 1, { at: voice.on(3, 'numbers'), dur: 0.5, ease: ease.enter });
  tl.tween(params, 1, { at: voice.on(3, 'one point three'), dur: 0.5, ease: ease.enter });
  tl.tween(tokens, 1, { at: voice.on(3, 'one hundred'), dur: 0.5, ease: ease.enter });
  tl.tween(replot, 1, { at: voice.on(3, 'replotting'), dur: 0.5, ease: ease.enter });

  // line 4: three pairs of bars
  const l4 = voice.at(4);
  tl.tween(header, 1, { at: l4 - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(r0, 1, { at: voice.on(4, 'Perplexity'), dur: 0.8, ease: ease.move });
  tl.tween(r1, 1, { at: voice.on(4, 'Finding'), dur: 0.8, ease: ease.move });
  tl.tween(r2, 1, { at: voice.on(4, 'Multi'), dur: 0.9, ease: ease.move });
  tl.tween(bands, 1, { at: voice.on(4, 'competing'), dur: 0.7, ease: ease.enter });
  tl.tween(fell, 1, { at: voice.on(4, 'falls') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5: the caveats
  tl.tween(own, 1, { at: voice.on(5, 'authors'), dur: 0.5, ease: ease.move });
  tl.tween(pulse13, 1, { at: voice.on(5, '1.3'), dur: 0.3, ease: ease.enter });
  tl.tween(pulse13, 0, { at: voice.on(5, '1.3') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(synth, 1, { at: voice.on(5, 'synthetic'), dur: 0.5, ease: ease.move });
  tl.tween(expect, 1, { at: voice.on(5, 'Gains'), dur: 0.9, ease: ease.draw });

  // line 6: one limit: tracking shuffles of five
  const l6 = voice.at(6);
  tl.tween(barsOut, 1, { at: l6, dur: 0.5, ease: ease.move });
  tl.tween(corner, 2, { at: l6, dur: 0.6, ease: ease.move });
  tl.tween(cardsIn, 1, { at: l6 + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(shuffle, 9, { at: l6 + 0.4, dur: 11.5, ease: ease.linear });
  tl.tween(headerOut, 1, { at: voice.on(6, 'standard') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(gauge, 1, { at: voice.on(6, 'standard'), dur: 0.5, ease: ease.enter });
  tl.tween(chanceBar, 1, { at: voice.on(6, 'stays'), dur: 0.6, ease: ease.move });
  tl.tween(cap, 2, { at: voice.on(6, 'Widened'), dur: 0.9, ease: ease.move });
  tl.tween(barB, 1, { at: voice.on(6, 'Widened') + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(b2num, 1, { at: voice.on(6, '2.8'), dur: 0.4, ease: ease.pop });
  tl.tween(five, 1, { at: voice.on(6, 'shuffles#2'), dur: 0.5, ease: ease.enter });
  tl.tween(zoom, 1, { at: voice.on(6, 'reaches'), dur: 1.4, ease: ease.move });

  // line 7: the budget and its cost
  const l7 = voice.at(7);
  tl.tween(s5Out, 1, { at: l7 + 0.7, dur: 0.5, ease: ease.move });
  tl.tween(final, 1, { at: l7 + 0.7, dur: 1.2, ease: ease.move });
  tl.tween(budget, 1, { at: voice.on(7, 'budget'), dur: 0.5, ease: ease.enter });
  tl.tween(lightUp, 3, { at: voice.on(7, 'separate'), dur: 1.8, ease: ease.linear });
  tl.tween(best, 1, { at: voice.on(7, 'best'), dur: 0.5, ease: ease.enter });
  tl.tween(cost, 1, { at: voice.on(7, '4.3'), dur: 0.7, ease: ease.move });

  return {
    tl, cam, life, back, name4, minis, oneCtl, s1, d1, s2, d2, s3, strip3, d3, lineOut, grow, lD, lE, lW, sep, keyK,
    corner, quest, rep, params, tokens, replot, header, r0, r1, r2, bands, fell, own, pulse13, synth, expect, barsOut,
    headerOut, cardsIn, shuffle, gauge, chanceBar, cap, barB, b2num, five, zoom, s5Out, final, budget, lightUp, best, cost,
  };
}
const scene = buildScene();
const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';

/** a light wave along the 8 cells of a strip, from a channel that runs 0 → 1 */
const waveOf = (u: number) => Array.from({ length: 8 }, (_, i) => (u > 0 && u < 1 ? Math.max(0, Math.sin(Math.PI * clamp01(u * 1.6 - i * 0.07))) : 0));

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const nodes: ReactNode[] = [];
  const backRaw = s.get(scene.back);
  const back1 = smooth(Math.min(1, backRaw));
  const back2 = smooth(clamp01(backRaw - 1));
  const lineOut = smooth(s.get(scene.lineOut));
  const grow = smooth(s.get(scene.grow));
  const cornerRaw = s.get(scene.corner);
  const corner = smooth(Math.min(1, cornerRaw));
  const final = smooth(s.get(scene.final));

  // ── where the paper's panel is ───────────────────────────────────────────
  const slot4 = { cx: SLOTS[3], cy: SLOT_Y, k: SLOT_K };
  let P = { cx: lerp(HOME.cx, MID.cx, back1), cy: lerp(HOME.cy, MID.cy, back1), k: lerp(HOME.k, MID.k, back1) };
  if (back2 > 0) P = { cx: lerp(MID.cx, slot4.cx, back2), cy: lerp(MID.cy, slot4.cy, back2), k: lerp(MID.k, slot4.k, back2) };
  if (grow > 0) P = { cx: lerp(slot4.cx, HOME.cx, grow), cy: lerp(slot4.cy, HOME.cy, grow), k: lerp(slot4.k, HOME.k, grow) };
  if (corner > 0) P = { cx: lerp(HOME.cx, CORNER.cx, corner), cy: lerp(HOME.cy, CORNER.cy, corner), k: lerp(HOME.k, CORNER.k, corner) };
  if (final > 0) P = { cx: lerp(CORNER.cx, FINAL.cx, final), cy: lerp(CORNER.cy, FINAL.cy, final), k: lerp(CORNER.k, FINAL.k, final) };
  const labels = Math.max(1 - back2, grow) * (1 - corner) + final;
  const lu = s.get(scene.lightUp);
  const eGlow = waveOf(Math.max(s.get(scene.lE), clamp01(lu)));
  const wGlow = waveOf(Math.max(s.get(scene.lW), clamp01(lu - 1)));
  const dGlow = waveOf(Math.max(s.get(scene.lD), clamp01(lu - 2)));
  const bands = s.get(scene.bands) * (1 - s.get(scene.barsOut));
  const keyK = s.get(scene.keyK);
  const budget = s.get(scene.budget);
  const panelOp = Math.max(1 - clamp01(cornerRaw - 1), final);
  const panelChildren: ReactNode[] = [];
  // memories A and B overlapping on the state (line 4)
  if (bands > 0.001) {
    panelChildren.push(
      <g key="bands" opacity={bands}>
        <defs>
          <pattern id={`${ID}-stripe`} width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={9} height={18} fill={MEM_A_LIT} />
            <rect x={9} width={9} height={18} fill={MEM_B_LIT} />
          </pattern>
        </defs>
        <rect x={-182} y={-180} width={364} height={180} rx={12} fill="none" stroke={MEM_A_LIT} strokeWidth={5} />
        <rect x={-178} y={-134} width={356} height={176} rx={12} fill="none" stroke={MEM_B_LIT} strokeWidth={5} strokeDasharray="14 8" />
        <rect x={-176} y={-130} width={352} height={126} rx={8} fill={`url(#${ID}-stripe)`} opacity={0.4} />
      </g>,
    );
  }
  // the key that both erase and write use (line 2)
  if (keyK > 0.001) {
    const kx = -390;
    const els: ReactNode[] = [];
    for (let i = 0; i < 8; i++)
      els.push(<rect key={`k${i}`} x={kx} y={-176 + i * 44 + 4} width={28} height={36} rx={6} fill={mix(NAVY, POS, KEY[i] / 0.5)} stroke={POS_LIT} strokeWidth={1.5} />);
    const ky = -176 + 5 * 44 + 22;
    panelChildren.push(
      <g key="key" opacity={keyK}>
        {els}
        <Label x={kx + 14} y={-190} size={26} anchor="middle" weight={700} color={POS_LIT}>k</Label>
        <path d={`M${kx + 34},${ky} L${-246},${ky}`} stroke={ERASE_LIT} strokeWidth={3} strokeDasharray={`${300 * smooth(keyK)} 400`} />
        <path d={`M${-256},${ky - 8} L${-246},${ky} L${-256},${ky + 8}`} fill="none" stroke={ERASE_LIT} strokeWidth={3} opacity={smooth((keyK - 0.6) * 3)} />
        <path d={`M${kx + 14},${-176} L${kx + 14},${-218} L${-186},${-218}`} fill="none" stroke={WRITE_LIT} strokeWidth={3} strokeDasharray={`${400 * smooth(keyK)} 500`} />
        <path d={`M${-196},${-226} L${-186},${-218} L${-196},${-210}`} fill="none" stroke={WRITE_LIT} strokeWidth={3} opacity={smooth((keyK - 0.6) * 3)} />
        <Label x={kx - 20} y={-24} size={24} anchor="end" weight={600} color={INK}>{'erase and write:\nsame key k'}</Label>
      </g>,
    );
  }
  if (s.get(scene.sep) > 0.001)
    panelChildren.push(
      <Label key="sep" x={-250} y={-214} size={24} anchor="end" weight={600} color={INK} opacity={s.get(scene.sep) * (1 - keyK)}>{'decay, erase, write:\nset separately'}</Label>,
    );
  if (budget > 0.001)
    panelChildren.push(
      <Label key="bud" x={-250} y={-214} size={26} anchor="end" weight={600} color={INK} opacity={budget}>{'64 cells,\na fixed budget'}</Label>,
    );
  nodes.push(
    <Panel
      key="panel"
      id={`${ID}-p`}
      cx={P.cx}
      cy={P.cy}
      scale={P.k}
      values={PATTERN}
      life={life}
      opacity={panelOp}
      labels={clamp01(labels)}
      eGlow={eGlow}
      wGlow={wGlow}
      dGlow={dGlow}
    >
      {panelChildren}
    </Panel>,
  );

  // ── line 0 and 1: the line of four ───────────────────────────────────────
  const minis = s.get(scene.minis);
  const lineOp = 1 - lineOut;
  if (minis > 0.001 && lineOp > 0.001) {
    const els: ReactNode[] = [];
    const sv = [s.get(scene.s1), s.get(scene.s2), s.get(scene.s3)];
    const dv = [s.get(scene.d1), s.get(scene.d2), s.get(scene.d3)];
    const strip3 = s.get(scene.strip3);
    const names = ['delta net', 'gated delta net', 'Kimi delta attention'];
    const descs = ['write only the error', '+ scalar decay', 'channel-wise decay (KDA)'];
    for (let i = 0; i < 3; i++) {
      const u = clamp01(minis - i);
      if (u <= 0) continue;
      const dx = -lineOut * 160;
      const dialKids: ReactNode[] = [];
      // every version has the scalar beta of the delta rule on the key side
      dialKids.push(<Dial key="b" id={`${ID}-b${i}`} cx={-218} cy={0} r={40} value={0.55} color="#5a6b8a" lit={INK} opacity={sv[i]} />);
      if (i === 1) dialKids.push(<Dial key="d" id={`${ID}-dd${i}`} cx={218} cy={0} r={40} value={0.8} color={DECAY} lit={DECAY_LIT} opacity={sv[i]} />);
      if (i === 2) dialKids.push(<Dial key="d" id={`${ID}-dd${i}`} cx={218} cy={0} r={40} value={0.8} color={DECAY} lit={DECAY_LIT} opacity={sv[i] * (1 - clamp01(strip3 / 3))} />);
      els.push(
        <Panel
          key={`m${i}`}
          id={`${ID}-m${i}`}
          cx={SLOTS[i] + dx}
          cy={SLOT_Y}
          scale={SLOT_K * lerp(0.85, 1, smooth(u))}
          values={PATTERN}
          life={life + i}
          opacity={smooth(u) * lineOp}
          eShown={0}
          wShown={0}
          dShown={i === 2 ? strip3 : 0}
          labels={0}
        >
          {dialKids}
        </Panel>,
      );
      els.push(
        <g key={`n${i}`} opacity={lineOp} transform={`translate(${dx}, 0)`}>
          <Label x={SLOTS[i]} y={428} size={26} anchor="middle" weight={700} color={INK} opacity={sv[i]}>{names[i]}</Label>
          <Label x={SLOTS[i]} y={460} size={22} anchor="middle" color={SOFT} opacity={dv[i]}>{descs[i]}</Label>
        </g>,
      );
      // arrows between versions
      els.push(
        <path key={`a${i}`} d={`M${SLOTS[i] + 118 + dx},${SLOT_Y} l46,0 m-12,-10 l12,10 l-12,10`} fill="none" stroke={DIM} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={smooth(u) * lineOp} />,
      );
    }
    nodes.push(<g key="line">{els}</g>);
  }
  nodes.push(
    <g key="n4" opacity={s.get(scene.name4) * (1 - lineOut)}>
      <Label x={grow > 0 ? SLOTS[3] : P.cx} y={grow > 0 ? 428 : P.cy + 352 * P.k} size={26} anchor="middle" weight={700} color={RIGHT}>Gated DeltaNet-2</Label>
    </g>,
  );
  nodes.push(
    <Label key="one" x={640} y={110} size={32} anchor="middle" weight={600} color={INK} opacity={s.get(scene.oneCtl) * (1 - lineOut)}>one control at a time</Label>,
  );

  // ── line 3: the question and the setup ───────────────────────────────────
  const quest = s.get(scene.quest);
  const header = smooth(s.get(scene.header));
  const headerOut = s.get(scene.headerOut);
  const rep = s.get(scene.rep);
  const params = s.get(scene.params);
  const tokens = s.get(scene.tokens);
  const replot = s.get(scene.replot);
  const own = smooth(s.get(scene.own));
  const synth = smooth(s.get(scene.synth));
  const pulse13 = s.get(scene.pulse13);
  if (quest > 0.001) nodes.push(<Label key="q" x={820} y={360} size={180} anchor="middle" weight={700} color={INK} opacity={quest}>?</Label>);
  // setup block: big, then it shrinks into a header line over the bars
  const hOp = 1 - headerOut;
  if (rep > 0.001 && hOp > 0.001) {
    const big = 1 - header;
    // big positions
    const bx = 560;
    const hy = 82;
    nodes.push(
      <g key="setup" opacity={hOp}>
        {/* chip 1: reported by the authors → authors' own model */}
        <Label x={lerp(bx, 520, header)} y={lerp(170, hy, header)} size={lerp(32, 22, header)} weight={600} color={INK} opacity={rep * (1 - own)}>reported by the authors</Label>
        <Label x={520} y={hy} size={22} weight={700} color={WARM_TAG} opacity={own}>authors' own model</Label>
        {/* chip 2: 1.3B parameters */}
        <Label x={lerp(bx, 790, header)} y={lerp(282, hy, header)} size={lerp(96, 22 + 4 * pulse13, header)} weight={700} color={header > 0.5 && own > 0 ? WARM_TAG : INK} opacity={params} family={header > 0.5 ? undefined : mono}>
          {header > 0.5 ? (own > 0.5 ? 'mostly 1.3B' : '1.3B parameters') : '1.3B'}
        </Label>
        {big > 0.5 && <Label x={bx + 210} y={282} size={32} color={SOFT} opacity={params * (big - 0.5) * 2}>parameters</Label>}
        {/* chip 3: 100B tokens → synthetic tasks only */}
        <Label x={lerp(bx, 1000, header)} y={lerp(394, hy, header)} size={lerp(96, 22, header)} weight={700} color={INK} opacity={tokens * (1 - synth)} family={header > 0.5 ? undefined : mono}>
          {header > 0.5 ? '100B tokens' : '100B'}
        </Label>
        {big > 0.5 && <Label x={bx + 250} y={394} size={32} color={SOFT} opacity={tokens * (big - 0.5) * 2}>tokens</Label>}
        <Label x={960} y={hy} size={22} weight={700} color={WARM_TAG} opacity={synth}>retrieval tests: synthetic</Label>
        <Label x={bx} y={456} size={26} anchor="start" color={DIM} italic opacity={replot * (1 - header)}>replotted, not re-run</Label>
      </g>,
    );
  }

  // ── line 4 and 5: the bars ───────────────────────────────────────────────
  const rv = [s.get(scene.r0), s.get(scene.r1), s.get(scene.r2)];
  const barsOp = 1 - s.get(scene.barsOut);
  const expect = s.get(scene.expect);
  if (rv[0] > 0.001 && barsOp > 0.001) {
    const els: ReactNode[] = [];
    ROWS.forEach((r, i) => {
      const u = rv[i];
      if (u <= 0) return;
      const y = BAR.y0 + i * BAR.dy;
      const wa = (r.a / r.max) * BAR.w * smooth(u);
      const wb = (r.b / r.max) * BAR.w * smooth(clamp01(u * 1.3 - 0.3));
      const glow = i === 2 ? 0.5 + 0.5 * Math.sin(life * 4) : 0;
      els.push(
        <g key={`r${i}`} opacity={smooth(u * 2)}>
          <Label x={BAR.x} y={y + 22} size={24} weight={600} color={SOFT}>{r.title}</Label>
          <rect x={BAR.x} y={y + 34} width={wa} height={BAR.th} rx={5} fill={GDN} />
          <rect x={BAR.x} y={y + 34 + BAR.th + 6} width={wb} height={BAR.th} rx={5} fill={RIGHT} />
          {i === 2 && <rect x={BAR.x - 4} y={y + 34 + BAR.th + 2} width={wb + 8} height={BAR.th + 8} rx={8} fill={RIGHT} opacity={0.18 * glow} />}
          {i === 0 && (
            <g opacity={smooth(u)}>
              <Label x={BAR.x + 10} y={y + 34 + 19} size={20} weight={700} color="#0b1220">Gated DeltaNet</Label>
              <Label x={BAR.x + 10} y={y + 34 + BAR.th + 6 + 19} size={20} weight={700} color="#0b1220">Gated DeltaNet-2</Label>
            </g>
          )}
          <Label x={BAR.x + wa + 10} y={y + 34 + 20} size={24} weight={700} color={GDN} family={mono} opacity={smooth((u - 0.5) * 2)}>{r.fmt(r.a)}</Label>
          <Label x={BAR.x + wb + 10} y={y + 34 + BAR.th + 6 + 20} size={24} weight={700} color={RIGHT} family={mono} opacity={smooth((u - 0.6) * 2.5)}>{r.fmt(r.b)}</Label>
          <Label x={1222} y={y + 74} size={i === 2 ? 48 : 40} anchor="end" weight={700} color={RIGHT} opacity={smooth((u - 0.7) * 3.3)} family={mono}>{r.delta}</Label>
        </g>,
      );
    });
    // one test of the same table goes the other way
    const fell = s.get(scene.fell) * (1 - smooth(expect * 2));
    if (fell > 0.001) els.push(<Label key="fell" x={BAR.x} y={BAR.y0 + 2 * BAR.dy + 132} size={24} weight={700} color={TROUBLE} opacity={fell}>but S-NIAH-3 at 4K tokens falls: 60.6 → 31.8</Label>);
    // the expectation: more competing memories → bigger gain, not tested
    if (expect > 0.001) {
      const x0 = CORNER.cx + 140;
      const y0 = CORNER.cy - 40;
      const x1 = BAR.x - 12;
      const y1 = BAR.y0 + 2 * BAR.dy + 14;
      els.push(
        <g key="exp">
          <path d={`M${x0},${y0} C${x0 + 60},${y0} ${x1 - 60},${y1} ${x1},${y1}`} fill="none" stroke={WARM_TAG} strokeWidth={3} strokeDasharray="8 7" opacity={expect} />
          <path d={`M${x1 - 12},${y1 - 9} L${x1},${y1} L${x1 - 12},${y1 + 9}`} fill="none" stroke={WARM_TAG} strokeWidth={3} opacity={smooth((expect - 0.7) * 3.3)} />
          <Label x={BAR.x} y={BAR.y0 + 2 * BAR.dy + 132} size={22} weight={600} color={WARM_TAG} opacity={smooth((expect - 0.4) * 2)}>more competing memories, bigger gain: expected, not tested</Label>
        </g>,
      );
    }
    nodes.push(
      <g key="bars" opacity={barsOp}>
        {els}
      </g>,
    );
  }
  // label the competing memories on the panel
  if (bands > 0.001)
    nodes.push(
      <Label key="cm" x={CORNER.cx} y={CORNER.cy + 168} size={22} anchor="middle" color={SOFT} opacity={bands * (1 - final) * (1 - smooth(expect * 2))}>{'two memories,\none fixed state'}</Label>,
    );

  // ── line 6: shuffles of five ─────────────────────────────────────────────
  const cardsIn = s.get(scene.cardsIn);
  const s5Op = 1 - s.get(scene.s5Out);
  if (cardsIn > 0.001 && s5Op > 0.001) {
    const sh = s.get(scene.shuffle);
    const k = Math.floor(sh);
    const f = smooth(sh - k);
    const pa = PERMS[k % PERMS.length];
    const pb = PERMS[(k + 1) % PERMS.length];
    const five = s.get(scene.five);
    const els: ReactNode[] = [];
    for (let c = 0; c < 5; c++) {
      const sa = pa.indexOf(c);
      const sb = pb.indexOf(c);
      const x = 470 + lerp(sa, sb, f) * 82;
      const y = 92 - Math.sin(Math.PI * f) * (sa === sb ? 0 : 24) * (c % 2 ? 1 : -1);
      els.push(
        <g key={`c${c}`}>
          {five > 0.01 && <rect x={x - 6} y={y - 6} width={76} height={98} rx={12} fill={RIGHT} opacity={0.25 * five} />}
          <rect x={x} y={y} width={64} height={86} rx={9} fill="#1b2538" stroke={five > 0.5 ? RIGHT : SOFT} strokeWidth={2} />
          <Label x={x + 32} y={y + 55} size={32} anchor="middle" weight={700} color={INK}>{c + 1}</Label>
        </g>,
      );
    }
    // the erase gate under its cap
    const gauge = s.get(scene.gauge);
    const cap = s.get(scene.cap);
    const gx = 110;
    const gBase = 452;
    const unit = 90;
    const gEls: ReactNode[] = [];
    for (let i = 0; i < 8; i++) {
      const v = Math.min(lerp(CAP1[i], CAP2[i], cap - 1), cap);
      gEls.push(<rect key={`g${i}`} x={gx + i * 34} y={gBase - v * unit} width={24} height={v * unit} rx={4} fill={mix('#2a1516', ERASE, 0.35 + 0.65 * Math.min(1, v))} stroke={ERASE_LIT} strokeWidth={1.2} />);
    }
    // the score bars: first on a 0–4% scale, then on 0–100%
    const chance = s.get(scene.chanceBar);
    const barB = s.get(scene.barB);
    const zoom = s.get(scene.zoom);
    const max = lerp(4, 100, zoom);
    const cx0 = 640;
    const base = 452;
    const H = 230;
    const hOf = (v: number) => Math.min(H, (v / max) * H);
    const bars: ReactNode[] = [];
    const yC = base - hOf(S5.chance);
    bars.push(
      <g key="ax">
        <line x1={cx0 - 20} y1={base} x2={1200} y2={base} stroke={FAINT} strokeWidth={2} />
        <line x1={cx0 - 20} y1={base - H} x2={1200} y2={base - H} stroke={FAINT} strokeWidth={1} strokeDasharray="3 6" />
        <Label x={cx0 - 28} y={base - H + 7} size={21} anchor="end" color={DIM} family={mono}>{`${Math.round(max)}%`}</Label>
        <Label x={cx0 - 28} y={base + 7} size={21} anchor="end" color={DIM} family={mono}>0</Label>
      </g>,
    );
    if (chance > 0.001) {
      bars.push(
        <g key="ch" opacity={chance}>
          <line x1={cx0 - 20} y1={yC} x2={1200} y2={yC} stroke={SOFT} strokeWidth={2} strokeDasharray="7 6" />
          <Label x={1200} y={yC - 10} size={22} anchor="end" color={SOFT} opacity={1 - zoom}>chance 0.8%</Label>
          <rect x={700} y={base - hOf(S5.r1) * smooth(chance)} width={110} height={hOf(S5.r1) * smooth(chance)} rx={5} fill={ERASE} />
          <Label x={755} y={base - hOf(S5.r1) - 14} size={30} anchor="middle" weight={700} color={INK} family={mono}>0.9%</Label>
          <Label x={755} y={base - hOf(S5.r1) - 50} size={22} anchor="middle" color={ERASE_LIT}>0 to 1</Label>
        </g>,
      );
    }
    if (barB > 0.001) {
      const h = hOf(S5.r2) * smooth(barB);
      bars.push(
        <g key="b2" opacity={smooth(barB * 2)}>
          <rect x={860} y={base - h} width={110} height={h} rx={5} fill={ERASE_LIT} />
          <Label x={915} y={base - h - 14} size={34} anchor="middle" weight={700} color={INK} family={mono} opacity={s.get(scene.b2num)}>2.8%</Label>
          <Label x={915} y={base - h - 52} size={22} anchor="middle" color={ERASE_LIT}>0 to 2</Label>
        </g>,
      );
    }
    if (zoom > 0.001) {
      bars.push(
        <g key="full" opacity={smooth(zoom * 1.5)}>
          <rect x={1030} y={base - H} width={110} height={H} rx={5} fill="none" stroke={RIGHT} strokeWidth={2.5} strokeDasharray="6 5" />
          <Label x={1085} y={base - H - 14} size={30} anchor="middle" weight={700} color={RIGHT} family={mono}>100%</Label>
          <Label x={1085} y={base - H / 2 + 8} size={22} anchor="middle" color={RIGHT}>perfect</Label>
        </g>,
      );
    }
    nodes.push(
      <g key="s5" opacity={s5Op}>
        <g opacity={cardsIn}>{els}</g>
        <Label x={900} y={130} size={26} weight={600} color={INK} opacity={cardsIn}>S5 = shuffling 5 things</Label>
        <g opacity={gauge}>
          <line x1={gx - 8} y1={gBase - cap * unit} x2={gx + 8 * 34} y2={gBase - cap * unit} stroke={INK} strokeWidth={2.5} />
          <Label x={gx + 8 * 34 + 8} y={gBase - cap * unit + 8} size={22} weight={700} color={INK}>{`max ${cap > 1.5 ? 2 : 1}`}</Label>
          {gEls}
          <line x1={gx - 8} y1={gBase} x2={gx + 8 * 34} y2={gBase} stroke={FAINT} strokeWidth={2} />
          <Label x={gx} y={gBase - 2 * unit - 34} size={26} weight={700} color={ERASE_LIT}>{cap > 1.5 ? 'erase range 0 to 2' : 'erase range 0 to 1'}</Label>
          <ExampleTag x={gx} y={gBase + 32} text="a sketch, not data" anchor="start" />
        </g>
        <g opacity={gauge}>{bars}</g>
        <Label x={cx0 - 20} y={base + 34} size={21} color={DIM} opacity={gauge}>tracking accuracy on S5, reported</Label>
      </g>,
    );
  }

  // ── line 7: the budget and its cost ──────────────────────────────────────
  const best = s.get(scene.best);
  const cost = s.get(scene.cost);
  nodes.push(
    <g key="best" opacity={best}>
      <rect x={866} y={176} width={340} height={50} rx={25} fill="#10291f" stroke={RIGHT} strokeWidth={2} />
      <Label x={1036} y={210} size={24} anchor="middle" weight={700} color={RIGHT}>best in the paper's tests</Label>
    </g>,
  );
  if (cost > 0.001)
    nodes.push(
      <g key="cost" opacity={smooth(cost)} transform={`translate(${(1 - smooth(cost)) * 50}, 0)`}>
        <Label x={1020} y={338} size={76} anchor="middle" weight={700} color={WARM_TAG} family={mono}>+4.3–6.5%</Label>
        <Label x={1020} y={384} size={26} anchor="middle" color={INK}>decoding time vs KDA</Label>
        <Label x={1020} y={414} size={22} anchor="middle" color={DIM} italic>modeled</Label>
      </g>,
    );

  return <Camera {...s.get(scene.cam)}>{nodes}</Camera>;
}
export const vizScene = () => scene;
