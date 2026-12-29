// Erase, Then Write, chapter 4: gates are sigmoids, decay only shrinks, and eight channel speeds beat one scalar.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, MathLabel, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  ALPHAS,
  DECAY,
  DECAY_LIT,
  DECAY_SHADE,
  DIM,
  Dial,
  ERASE,
  ERASE_LIT,
  ExampleTag,
  FAINT,
  INK,
  Label,
  PATTERN,
  Panel,
  SOFT,
  StateGrid,
  Strip,
  TROUBLE,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  ui,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-gated-deltanet-2-4';

// ── the maths ──────────────────────────────────────────────────────────────
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
/** example projections for the eight channels (the book's own) */
const Z = [2.4, 1.9, 2.8, 1.5, -0.4, -1.1, -0.7, -1.6];
const GATE = Z.map(sigmoid);
const PROBE_Z = 1.6;
const SCALAR = 0.948; // half-life about 13 steps
const LN_HALF = Math.log(0.5);
const halfLife = (a: number) => LN_HALF / Math.log(a);
const H_FAST = halfLife(ALPHAS[7]); // 3.9
const H_SLOW = halfLife(ALPHAS[0]); // 346
const H_SCALAR = halfLife(SCALAR); // 13
const pct = (v: number) => {
  const p = v * 100;
  if (p >= 9.5) return `${Math.round(p)}%`;
  if (p >= 0.95) return `${Math.round(p)}%`;
  if (p >= 0.05) return `${p.toFixed(1)}%`;
  return '0%';
};

// ── layout ─────────────────────────────────────────────────────────────────
const G = { x: 240, y: 124, s: 352 };
const ES = { x: 150, y: G.y };
const SIG = { x0: 650, x1: 1190, y0: 430, y1: 160 };
const sx = (z: number) => SIG.x0 + ((z + 6) / 12) * (SIG.x1 - SIG.x0);
const sy = (v: number) => SIG.y0 - v * (SIG.y0 - SIG.y1);
const LEFT = { x: 80, y: 170, s: 300 };
const RIGHT_G = { x: 620, y: 170, s: 300 };
const CH = { x0: 170, x1: 1180, y0: 470, y1: 130 };
const PANEL = { cx: 640, cy: 316 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const gridIn = ch('gridIn');
  const sigDraw = ch('sigDraw');
  const sigTxt = ch('sigTxt');
  const token = ch('token');
  const probe = ch('probe');
  const dots = ch('dots');
  const fly = ch('fly');
  const eShown = ch('eShown');
  const perCh = ch('perCh');
  const sigOut = ch('sigOut');
  const decayIn = ch('decayIn');
  const formula = ch('formula');
  const tick = ch('tick');
  const shrink = ch('shrink');
  const split = ch('split');
  const vLeft = ch('vLeft');
  const alphaStamp = ch('alphaStamp');
  const pulseL = ch('pulseL');
  const vRight = ch('vRight');
  const pulseR = ch('pulseR');
  const steps = ch('steps');
  const leftLbl = ch('leftLbl');
  const brightHi = ch('brightHi');
  const slowHi = ch('slowHi');
  const gridsOut = ch('gridsOut');
  const chartIn = ch('chartIn');
  const curves = ch('curves');
  const family = ch('family');
  const fastHi = ch('fastHi');
  const fastLbl = ch('fastLbl');
  const scratch = ch('scratch');
  const domain = ch('domain', 60);
  const slowSel = ch('slowSel');
  const slowLbl = ch('slowLbl');
  const both = ch('both');
  const dashDraw = ch('dashDraw');
  const dashLbl = ch('dashLbl');
  const shadeSlow = ch('shadeSlow');
  const shadeFast = ch('shadeFast');
  const chartOut = ch('chartOut');
  const panelIn = ch('panelIn');
  const pE = ch('pE');
  const pW = ch('pW');
  const pD = ch('pD');
  const lightUp = ch('lightUp');
  const block = ch('block');
  const pulse = ch('pulse');

  tl.tween(life, voice.duration * 0.5, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: a gate is a sigmoid of a projection, one number in 0..1 per channel
  tl.tween(gridIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(sigDraw, 1, { at: voice.on(0, 'sigmoid'), dur: 1.1, ease: ease.draw });
  tl.tween(sigTxt, 1, { at: voice.on(0, 'sigmoid') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(token, 1, { at: voice.on(0, 'projection'), dur: 0.4, ease: ease.enter });
  tl.tween(probe, 1, { at: voice.on(0, 'projection') + 0.3, dur: 1.3, ease: ease.move });
  tl.tween(dots, 1, { at: voice.on(0, 'one number'), dur: 0.6, ease: ease.enter });
  tl.tween(fly, 1, { at: voice.on(0, 'between'), dur: 1.3, ease: ease.move });
  tl.tween(eShown, 8, { at: voice.on(0, 'between') + 0.5, dur: 1.0, ease: ease.linear });
  tl.tween(perCh, 1, { at: voice.on(0, 'per channel'), dur: 0.4, ease: ease.enter });

  // line 1: decay multiplies by something below one each step; alone it only shrinks
  const l1 = voice.at(1);
  tl.tween(sigOut, 1, { at: l1, dur: 0.7, ease: ease.move });
  tl.tween(decayIn, 8, { at: l1 + 0.2, dur: 1.2, ease: ease.linear });
  tl.tween(formula, 1, { at: voice.on(1, 'built'), dur: 0.5, ease: ease.enter });
  tl.tween(tick, 1, { at: voice.on(1, 'multiplies'), dur: 0.6, ease: ease.move });
  tl.tween(tick, 2, { at: voice.on(1, 'below'), dur: 0.6, ease: ease.move });
  tl.tween(shrink, 1, { at: voice.on(1, 'decay alone'), dur: 0.5, ease: ease.enter });
  tl.tween(tick, 6, { at: voice.on(1, 'decay alone'), dur: 2.2, ease: ease.linear });

  // line 2: two grids, one scalar per head vs one rate per channel
  const l2 = voice.at(2);
  tl.tween(formula, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(shrink, 0, { at: l2, dur: 0.4, ease: ease.move });
  tl.tween(tick, 0, { at: l2 + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(2, 'second'), dur: 1.2, ease: ease.move });
  tl.tween(vLeft, 1, { at: voice.on(2, 'left'), dur: 0.5, ease: ease.enter });
  tl.tween(alphaStamp, 1, { at: voice.on(2, 'scalar'), dur: 0.5, ease: ease.pop });
  tl.tween(pulseL, 1, { at: voice.on(2, 'whole'), dur: 1.4, ease: ease.linear });
  tl.tween(vRight, 1, { at: voice.on(2, 'right'), dur: 0.5, ease: ease.enter });
  tl.tween(pulseR, 1, { at: voice.on(2, 'every'), dur: 1.4, ease: ease.linear });

  // line 3: sixty steps later
  tl.tween(steps, 60, { at: voice.at(3), dur: voice.after(3, 'later') - voice.at(3), ease: ease.linear });
  tl.tween(leftLbl, 1, { at: voice.on(3, 'scalar'), dur: 0.5, ease: ease.move });
  tl.tween(brightHi, 1, { at: voice.on(3, 'bright'), dur: 0.5, ease: ease.enter });
  tl.tween(slowHi, 1, { at: voice.on(3, 'kept'), dur: 0.5, ease: ease.enter });

  // line 4: the retention of each channel, as curves
  const l4 = voice.at(4);
  tl.tween(gridsOut, 1, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(chartIn, 1, { at: l4 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(curves, 1, { at: voice.on(4, 'retention'), dur: 2.8, ease: ease.linear });
  tl.tween(family, 1, { at: voice.on(4, 'family'), dur: 0.8, ease: ease.enter });

  // line 5: fastest halves in about 4 steps; slowest in about 350
  tl.tween(family, 0, { at: voice.on(5, 'fastest'), dur: 0.5, ease: ease.move });
  tl.tween(fastHi, 1, { at: voice.on(5, 'fastest'), dur: 0.5, ease: ease.enter });
  tl.tween(fastLbl, 1, { at: voice.on(5, 'halves'), dur: 0.5, ease: ease.enter });
  tl.tween(scratch, 1, { at: voice.on(5, 'scratch'), dur: 0.5, ease: ease.enter });
  tl.tween(slowSel, 1, { at: voice.on(5, 'slowest'), dur: 0.5, ease: ease.enter });
  tl.tween(domain, 400, { at: voice.on(5, 'slowest'), dur: 1.6, ease: ease.move });
  tl.tween(slowLbl, 1, { at: voice.on(5, 'three'), dur: 0.5, ease: ease.enter });
  tl.tween(both, 1, { at: voice.on(5, 'both'), dur: 0.6, ease: ease.enter });

  // line 6: the old head-wise scalar, dashed
  tl.tween(domain, 60, { at: voice.on(6, 'dashed'), dur: 1.0, ease: ease.move });
  tl.tween(dashDraw, 1, { at: voice.on(6, 'dashed') + 0.3, dur: 1.4, ease: ease.draw });
  tl.tween(dashLbl, 1, { at: voice.on(6, 'one compromise'), dur: 0.5, ease: ease.enter });
  tl.tween(shadeSlow, 1, { at: voice.on(6, 'forgetful'), dur: 0.6, ease: ease.enter });
  tl.tween(shadeFast, 1, { at: voice.on(6, 'sticky'), dur: 0.6, ease: ease.enter });

  // line 7: the full control panel: erase, write, decay on one fixed block
  const l7 = voice.at(7);
  tl.tween(chartOut, 1, { at: l7 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(panelIn, 1, { at: l7, dur: 0.7, ease: ease.enter });
  tl.tween(pE, 8, { at: voice.on(7, 'Erase'), dur: 0.9, ease: ease.linear });
  tl.tween(pW, 8, { at: voice.on(7, 'write'), dur: 0.9, ease: ease.linear });
  tl.tween(pD, 8, { at: voice.on(7, 'decay'), dur: 0.9, ease: ease.linear });
  tl.tween(lightUp, 3, { at: voice.on(7, 'three'), dur: 1.8, ease: ease.linear });
  tl.tween(block, 1, { at: voice.on(7, 'one fixed'), dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(7, 'block'), dur: 0.3, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(7, 'block') + 0.3, dur: 0.8, ease: ease.move });

  return {
    tl, cam, life, gridIn, sigDraw, sigTxt, token, probe, dots, fly, eShown, perCh, sigOut, decayIn, formula, tick,
    shrink, split, vLeft, alphaStamp, pulseL, vRight, pulseR, steps, leftLbl, brightHi, slowHi, gridsOut, chartIn,
    curves, family, fastHi, fastLbl, scratch, domain, slowSel, slowLbl, both, dashDraw, dashLbl, shadeSlow, shadeFast,
    chartOut, panelIn, pE, pW, pD, lightUp, block, pulse,
  };
}
const scene = buildScene();

const curveColor = (i: number) => mix(DECAY_LIT, '#5a3a8c', i / 7);
const mono = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const nodes: ReactNode[] = [];
  const gridIn = s.get(scene.gridIn);
  const split = smooth(s.get(scene.split));
  const gridsOut = s.get(scene.gridsOut);
  const tick = s.get(scene.tick);
  const steps = s.get(scene.steps);
  const pulseL = s.get(scene.pulseL);
  const pulseR = s.get(scene.pulseR);

  // ── the grid(s) ──────────────────────────────────────────────────────────
  const box = (a: typeof G, b: typeof G, u: number) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) });
  const rightBox = box(G, RIGHT_G, split);
  const leftBox = box(G, LEFT, split);
  const pR = rightBox.s / 8;
  // per-channel gains: the one-step ticks of line 1, the pulses of line 2, sixty steps of line 3
  const rGain = ALPHAS.map((a, i) => Math.pow(a, tick + steps) * (1 - 0.6 * Math.sin(Math.PI * clamp01(pulseR * 1.3 - i * 0.04)) * (1 - Math.pow(a, 12))));
  const lGain = ALPHAS.map(() => Math.pow(SCALAR, steps) * (1 - 0.45 * Math.sin(Math.PI * pulseL)));
  const gridsOp = gridIn * (1 - gridsOut);
  if (gridsOp > 0.001) {
    if (split > 0.001)
      nodes.push(
        <StateGrid key="gl" id={`${ID}-l`} x={leftBox.x} y={leftBox.y} size={leftBox.s} values={PATTERN} heat={1} gamma={0.8} life={life} sweep={life * 0.05} rowGain={lGain} opacity={gridsOp * smooth(split * 1.5)} />,
      );
    nodes.push(
      <StateGrid key="gr" id={`${ID}-r`} x={rightBox.x} y={rightBox.y} size={rightBox.s} values={PATTERN} heat={1} gamma={0.8} life={life} sweep={life * 0.05 + 0.3} rowGain={rGain} opacity={gridsOp} />,
    );
  }

  // ── line 0: sigmoid and the erase strip ──────────────────────────────────
  const sigOut = s.get(scene.sigOut);
  const sigDraw = s.get(scene.sigDraw);
  const sigOp = 1 - sigOut;
  if (sigDraw > 0.001 && sigOp > 0.001) {
    const pts: string[] = [];
    const n = Math.round(80 * sigDraw);
    for (let i = 0; i <= n; i++) {
      const z = -6 + (12 * i) / 80;
      pts.push(`${sx(z)},${sy(sigmoid(z))}`);
    }
    const sigTxt = s.get(scene.sigTxt);
    const token = s.get(scene.token);
    const probe = s.get(scene.probe);
    const dots = s.get(scene.dots);
    const fly = s.get(scene.fly);
    const els: ReactNode[] = [];
    // the probe: a number from the token travels up to the curve and across to its value
    if (probe > 0.001) {
      const u1 = smooth(clamp01(probe * 2));
      const u2 = smooth(clamp01(probe * 2 - 1));
      const px = sx(PROBE_Z);
      const py = lerp(SIG.y0, sy(sigmoid(PROBE_Z)), u1);
      els.push(<line key="pv" x1={px} y1={SIG.y0} x2={px} y2={py} stroke={INK} strokeWidth={2} strokeDasharray="4 5" opacity={1 - dots} />);
      if (u2 > 0) els.push(<line key="ph" x1={px} y1={sy(sigmoid(PROBE_Z))} x2={lerp(px, SIG.x0, u2)} y2={sy(sigmoid(PROBE_Z))} stroke={INK} strokeWidth={2} strokeDasharray="4 5" opacity={1 - dots} />);
      els.push(<circle key="pd" cx={px} cy={py} r={9} fill={INK} opacity={1 - dots} />);
      els.push(
        <Label key="pz" x={px} y={SIG.y0 + 30} size={22} anchor="middle" color={INK} opacity={1 - dots}>1.6</Label>,
      );
      els.push(
        <Label key="pvv" x={SIG.x0 - 10} y={sy(sigmoid(PROBE_Z)) + 8} size={22} anchor="end" color={INK} opacity={u2 * (1 - dots)}>{sigmoid(PROBE_Z).toFixed(2)}</Label>,
      );
    }
    // eight channel dots on the curve that fly into the erase strip
    if (dots > 0.001) {
      for (let i = 0; i < 8; i++) {
        const u = smooth(stag(fly, i, 8, 3));
        const x0 = sx(Z[i]);
        const y0 = sy(GATE[i]);
        const x1 = ES.x + 18;
        const y1 = ES.y + i * 44 + 22;
        const x = lerp(x0, x1, u);
        const y = lerp(y0, y1, u) - Math.sin(Math.PI * u) * 80;
        els.push(<circle key={`d${i}`} cx={x} cy={y} r={8} fill={ERASE_LIT} stroke="#ffffff" strokeWidth={1.5} opacity={dots * (1 - smooth((u - 0.85) * 6))} />);
      }
    }
    nodes.push(
      <g key="sig" opacity={sigOp} transform={`translate(${sigOut * 80}, 0)`}>
        <line x1={SIG.x0} y1={SIG.y0} x2={SIG.x1} y2={SIG.y0} stroke={FAINT} strokeWidth={2} />
        <line x1={SIG.x0} y1={SIG.y0} x2={SIG.x0} y2={SIG.y1 - 10} stroke={FAINT} strokeWidth={2} />
        <line x1={SIG.x0} y1={sy(1)} x2={SIG.x1} y2={sy(1)} stroke={FAINT} strokeWidth={1} strokeDasharray="3 6" />
        <Label x={SIG.x0 - 10} y={sy(1) + 8} size={21} anchor="end" color={DIM}>1</Label>
        <Label x={SIG.x0 - 10} y={sy(0) + 8} size={21} anchor="end" color={DIM}>0</Label>
        <Label x={SIG.x0} y={SIG.y0 + 30} size={21} anchor="middle" color={DIM} opacity={1 - clamp01(s.get(scene.probe) * 4) * (1 - dots)}>−6</Label>
        <Label x={SIG.x1} y={SIG.y0 + 30} size={21} anchor="middle" color={DIM}>6</Label>
        <polyline points={pts.join(' ')} fill="none" stroke={ERASE_LIT} strokeWidth={8} opacity={0.18} strokeLinecap="round" />
        <polyline points={pts.join(' ')} fill="none" stroke={ERASE_LIT} strokeWidth={4} strokeLinecap="round" />
        <g opacity={sigTxt}>
          <Label x={sx(3.4)} y={sy(1) - 24} size={34} weight={700} color={INK}>sigmoid</Label>
          <Label x={sx(0.6)} y={sy(0.18)} size={24} color={SOFT}>{'squash any number\ninto 0 to 1'}</Label>
        </g>
        <g opacity={token}>
          <rect x={sx(PROBE_Z) - 52} y={SIG.y0 + 44} width={104} height={34} rx={9} fill="#1a2335" stroke={SOFT} strokeWidth={1.5} />
          <Label x={sx(PROBE_Z)} y={SIG.y0 + 68} size={21} anchor="middle" color={SOFT}>token</Label>
        </g>
        {els}
      </g>,
    );
  }
  const eShown = s.get(scene.eShown);
  const perCh = s.get(scene.perCh);
  nodes.push(
    <g key="estrip" opacity={sigOp}>
      <Strip x={ES.x} y={ES.y} values={GATE} color={ERASE} lit={ERASE_LIT} dir="v" shown={eShown} />
      <Label x={ES.x + 18} y={96} size={26} anchor="middle" weight={700} color={ERASE_LIT} opacity={clamp01(eShown / 4)}>erase</Label>
      <Label x={ES.x - 16} y={ES.y + 4 * 44 + 8} size={22} anchor="end" color={SOFT} opacity={perCh}>{'one\nnumber\nper\nchannel'}</Label>
      <ExampleTag x={SIG.x1} y={500} text="an example" opacity={perCh} />
    </g>,
  );

  // ── line 1: the decay strip on the right edge, with its rates ────────────
  const decayIn = s.get(scene.decayIn);
  const formula = s.get(scene.formula);
  const shrink = s.get(scene.shrink);
  const vRight = s.get(scene.vRight);
  const vLeft = s.get(scene.vLeft);
  if (decayIn > 0.001 && gridsOp > 0.001) {
    const dx = rightBox.x + rightBox.s + 24;
    const cellP = pR;
    const cell = cellP * 0.82;
    const numSpans: ReactNode[] = [];
    for (let i = 0; i < 8; i++) {
      const txt = steps > 0.05 ? pct(Math.pow(ALPHAS[i], steps)) : ALPHAS[i].toFixed(3);
      numSpans.push(
        <tspan key={i} x={dx + cell + 14} y={rightBox.y + i * cellP + cellP / 2 + 8}>
          {txt}
        </tspan>,
      );
    }
    const slowHi = s.get(scene.slowHi);
    nodes.push(
      <g key="dstrip" opacity={gridsOp}>
        <Strip x={dx} y={rightBox.y} values={DECAY_SHADE} color={DECAY} lit={DECAY_LIT} dir="v" pitch={cellP} cell={cell} shown={decayIn} glow={ALPHAS.map((_, i) => (i <= 2 ? slowHi : 0))} />
        <text fontFamily={mono} fontSize={22} fontWeight={600} fill={DECAY_LIT} opacity={clamp01(decayIn / 6)}>
          {numSpans}
        </text>
        <Label x={dx + cell / 2} y={rightBox.y - 22} size={26} anchor="middle" weight={700} color={DECAY_LIT} opacity={clamp01(decayIn / 4) * (1 - vRight)}>decay</Label>
      </g>,
    );
  }
  nodes.push(
    <g key="formula" opacity={formula}>
      <MathLabel tex={String.raw`\alpha = e^{g},\quad g \le 0`} x={990} y={190} fontSize={36} opacity={formula} />
      <Label x={990} y={262} size={26} anchor="middle" color={SOFT}>decay: × less than 1 each step</Label>
      <ExampleTag x={990} y={296} text="made-up example rates" anchor="middle" />
    </g>,
  );
  if (shrink > 0.001)
    nodes.push(
      <g key="shrink" opacity={shrink}>
        <path d="M990,340 L990,420" stroke={DECAY_LIT} strokeWidth={5} strokeLinecap="round" />
        <path d="M974,404 L990,424 L1006,404" fill="none" stroke={DECAY_LIT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        <Label x={990} y={462} size={28} anchor="middle" weight={600} color={INK}>decay alone only shrinks</Label>
      </g>,
    );

  // ── line 2 and 3: the two heads, named ───────────────────────────────────
  const alphaStamp = s.get(scene.alphaStamp);
  const leftLbl = s.get(scene.leftLbl);
  const brightHi = s.get(scene.brightHi);
  if (split > 0.001 && gridsOp > 0.001) {
    const lp = leftBox.s / 8;
    const els: ReactNode[] = [];
    // the single scalar dial between the grids
    els.push(<Dial key="sd" id={`${ID}-sd`} cx={505} cy={262} r={40} value={SCALAR} color={DECAY} lit={DECAY_LIT} opacity={alphaStamp} />);
    els.push(
      <Label key="sa" x={505} y={340} size={30} anchor="middle" weight={700} color={DECAY_LIT} opacity={alphaStamp * (1 - leftLbl)} family={mono}>α = 0.948</Label>,
    );
    els.push(
      <Label key="sb" x={505} y={370} size={21} anchor="middle" color={SOFT} opacity={alphaStamp * (1 - leftLbl)}>every channel</Label>,
    );
    els.push(
      <Label key="sc" x={505} y={340} size={26} anchor="middle" weight={700} color={DECAY_LIT} opacity={leftLbl} family={mono}>{'0.948⁶⁰'}</Label>,
    );
    els.push(
      <Label key="sd2" x={505} y={384} size={40} anchor="middle" weight={700} color={TROUBLE} opacity={leftLbl}>= 4% left</Label>,
    );
    // bright rows 2 and 6 on the left: as faded as everything else
    if (brightHi > 0.001)
      for (const r of [2, 6])
        els.push(
          <rect key={`bh${r}`} x={leftBox.x - 5} y={leftBox.y + r * lp - 1} width={leftBox.s + 10} height={lp + 2} rx={6} fill="none" stroke={TROUBLE} strokeWidth={2.5} opacity={brightHi} />,
        );
    nodes.push(
      <g key="heads" opacity={gridsOp}>
        <Label x={leftBox.x} y={leftBox.y - 46} size={26} weight={700} color={INK} opacity={vLeft}>version 1: one scalar per head</Label>
        <Label x={leftBox.x} y={leftBox.y - 18} size={21} color={DIM} opacity={vLeft}>head = one copy of the memory</Label>
        <Label x={rightBox.x} y={rightBox.y - 46} size={26} weight={700} color={INK} opacity={vRight}>version 2: per channel</Label>
        <ExampleTag x={rightBox.x} y={rightBox.y - 18} text="made-up example rates" anchor="start" opacity={vRight} />
        {els}
      </g>,
    );
  }
  // the step counter of line 3
  if (steps > 0.001 && gridsOp > 0.001)
    nodes.push(
      <g key="steps" opacity={gridsOp}>
        <Label x={505} y={160} size={56} anchor="middle" weight={700} family={mono}>{Math.round(steps)}</Label>
        <Label x={505} y={192} size={22} anchor="middle" color={SOFT}>steps later</Label>
      </g>,
    );

  // ── lines 4 to 6: the retention chart ────────────────────────────────────
  const chartIn = s.get(scene.chartIn) * (1 - s.get(scene.chartOut));
  if (chartIn > 0.001) {
    const dom = s.get(scene.domain);
    const X = (t: number) => CH.x0 + (t / dom) * (CH.x1 - CH.x0);
    const Y = (v: number) => CH.y0 - v * (CH.y0 - CH.y1);
    const curvesU = s.get(scene.curves);
    const family = s.get(scene.family);
    const fastHi = s.get(scene.fastHi);
    const slowSel = s.get(scene.slowSel);
    const both = s.get(scene.both);
    const shadeSlow = s.get(scene.shadeSlow);
    const shadeFast = s.get(scene.shadeFast);
    const dashDraw = s.get(scene.dashDraw);
    const path = (a: number, upto = dom) => {
      const pts: string[] = [];
      const N = 90;
      for (let k = 0; k <= N; k++) {
        const t = (upto * k) / N;
        pts.push(`${X(t)},${Y(Math.pow(a, t))}`);
      }
      return pts;
    };
    const els: ReactNode[] = [];
    // shaded gaps (line 6)
    if (shadeSlow > 0.001) {
      const top = path(ALPHAS[0]);
      const bot = path(SCALAR).reverse();
      els.push(<path key="shs" d={`M${top.join(' L')} L${bot.join(' L')} Z`} fill={DECAY_LIT} opacity={0.16 * shadeSlow} />);
    }
    if (shadeFast > 0.001) {
      const top = path(SCALAR);
      const bot = path(ALPHAS[7]).reverse();
      els.push(<path key="shf" d={`M${top.join(' L')} L${bot.join(' L')} Z`} fill={TROUBLE} opacity={0.18 * shadeFast} />);
    }
    // the eight curves
    const dimOthers = Math.max(fastHi, slowSel, shadeSlow, shadeFast);
    for (let i = 0; i < 8; i++) {
      const u = stag(curvesU, i, 8, 1.5);
      if (u <= 0) continue;
      const pts = path(ALPHAS[i], dom * u);
      const isFast = i === 7;
      const isSlow = i === 0;
      let op = 1;
      let w = 3 + 2 * family;
      if (dimOthers > 0) {
        const hi = (isFast && (fastHi > 0 && (slowSel < 0.5 || both > 0 || shadeFast > 0))) || (isSlow && (slowSel > 0 || shadeSlow > 0));
        op = hi ? 1 : 1 - 0.72 * dimOthers;
        w = hi ? 5 : 3;
      }
      els.push(<polyline key={`c${i}`} points={pts.join(' ')} fill="none" stroke={curveColor(i)} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" opacity={op} />);
    }
    // the scalar, dashed
    if (dashDraw > 0.001)
      els.push(<polyline key="dash" points={path(SCALAR, dom * dashDraw).join(' ')} fill="none" stroke={INK} strokeWidth={3.5} strokeDasharray="10 8" />);
    // half line
    const halfOn = Math.max(s.get(scene.fastLbl), s.get(scene.dashLbl));
    els.push(<line key="half" x1={CH.x0} y1={Y(0.5)} x2={CH.x1} y2={Y(0.5)} stroke={SOFT} strokeWidth={1.2} strokeDasharray="3 6" opacity={0.6 * halfOn} />);
    // markers
    const fastLbl = s.get(scene.fastLbl);
    const slowLbl = s.get(scene.slowLbl);
    const dashLbl = s.get(scene.dashLbl);
    const scratch = s.get(scene.scratch);
    if (fastLbl > 0.001) {
      const x = X(H_FAST);
      els.push(<circle key="mf" cx={x} cy={Y(0.5)} r={8} fill={curveColor(7)} stroke="#ffffff" strokeWidth={2} opacity={fastLbl} />);
      els.push(<Label key="lf" x={x + 16} y={Y(0.5) + 34} size={28} weight={700} color={INK} opacity={fastLbl}>about 4 steps</Label>);
      els.push(<Label key="ls" x={x + 16} y={Y(0.5) + 64} size={24} color={TROUBLE} weight={600} opacity={scratch}>scratch space</Label>);
    }
    if (slowLbl > 0.001) {
      if (H_SLOW <= dom) {
        const x = X(H_SLOW);
        els.push(<circle key="ms" cx={x} cy={Y(0.5)} r={8} fill={curveColor(0)} stroke="#ffffff" strokeWidth={2} opacity={slowLbl} />);
        els.push(<Label key="lsl" x={x - 14} y={Y(0.5) + 38} size={28} anchor="end" weight={700} color={INK} opacity={slowLbl}>about 350 steps</Label>);
        els.push(<Label key="lsf" x={x - 14} y={Y(0.5) + 66} size={21} anchor="end" color={DIM} opacity={slowLbl}>example rates: 0.693 / 0.002 = about 350</Label>);
      } else {
        // the slowest curve's half point is off the chart: say so at its end
        els.push(<Label key="lso" x={CH.x1} y={Y(Math.pow(ALPHAS[0], dom)) - 14} size={24} anchor="end" weight={700} color={INK} opacity={slowLbl * clamp01((dom - 60) < 340 ? 1 : 0)}>half at about 350 steps →</Label>);
      }
    }
    if (dashLbl > 0.001) {
      const x = X(H_SCALAR);
      els.push(<circle key="md" cx={x} cy={Y(0.5)} r={8} fill={INK} opacity={dashLbl} />);
      els.push(<Label key="ld" x={x + 14} y={Y(0.5) - 44} size={26} weight={700} color={INK} opacity={dashLbl}>{'old head-wise scalar:\nhalf in about 13 steps'}</Label>);
    }
    if (shadeSlow > 0.001) els.push(<Label key="fs" x={X(40)} y={Y(0.8)} size={28} weight={700} color={DECAY_LIT} opacity={shadeSlow}>forgets too fast</Label>);
    if (shadeFast > 0.001) els.push(<Label key="hl" x={X(18)} y={Y(0.14)} size={26} weight={700} color={TROUBLE} opacity={shadeFast}>holds on too long</Label>);
    nodes.push(
      <g key="chart" opacity={chartIn}>
        <line x1={CH.x0} y1={CH.y0} x2={CH.x1} y2={CH.y0} stroke={FAINT} strokeWidth={2} />
        <line x1={CH.x0} y1={CH.y0} x2={CH.x0} y2={CH.y1} stroke={FAINT} strokeWidth={2} />
        <Label x={CH.x0 - 12} y={Y(1) + 8} size={21} anchor="end" color={DIM}>1</Label>
        <Label x={CH.x0 - 12} y={Y(0.5) + 8} size={21} anchor="end" color={DIM}>0.5</Label>
        <Label x={CH.x0 - 12} y={Y(0) + 8} size={21} anchor="end" color={DIM}>0</Label>
        <Label x={CH.x1} y={CH.y0 + 32} size={21} anchor="end" color={DIM} family={mono}>{Math.round(dom)}</Label>
        <Label x={CH.x0} y={CH.y0 + 32} size={21} anchor="middle" color={DIM}>0</Label>
        <Label x={(CH.x0 + CH.x1) / 2} y={CH.y0 + 32} size={22} anchor="middle" color={SOFT}>steps</Label>
        <text x={CH.x0 - 52} y={(CH.y0 + CH.y1) / 2} fontFamily={ui} fontSize={22} fill={SOFT} textAnchor="middle" transform={`rotate(-90 ${CH.x0 - 52} ${(CH.y0 + CH.y1) / 2})`}>
          fraction kept
        </text>
        <Label x={CH.x0 + 20} y={CH.y1 - 18} size={28} weight={700} color={DECAY_LIT}>retention over time</Label>
        <ExampleTag x={CH.x1} y={CH.y1 - 18} text="made-up example rates" />
        {els}
      </g>,
    );
  }

  // ── line 7: the control panel ────────────────────────────────────────────
  const panelIn = s.get(scene.panelIn);
  if (panelIn > 0.001) {
    const lu = s.get(scene.lightUp);
    const wave = (k: number) => Array.from({ length: 8 }, (_, i) => Math.max(0, Math.sin(Math.PI * clamp01((lu - k) * 1.6 - i * 0.07))));
    const block = s.get(scene.block);
    nodes.push(
      <Panel
        key="panel"
        id={`${ID}-p`}
        cx={PANEL.cx}
        cy={PANEL.cy}
        scale={lerp(0.85, 1, smooth(panelIn))}
        values={PATTERN}
        life={life}
        opacity={panelIn}
        eShown={s.get(scene.pE)}
        wShown={s.get(scene.pW)}
        dShown={s.get(scene.pD)}
        eGlow={wave(0)}
        wGlow={wave(1)}
        dGlow={wave(2)}
        pulse={s.get(scene.pulse)}
      >
        <Label x={-250} y={-214} size={26} anchor="end" weight={600} color={INK} opacity={block}>{'one fixed block:\n8 × 8 = 64'}</Label>
      </Panel>,
    );
  }

  return <Camera {...s.get(scene.cam)}>{nodes}</Camera>;
}
export const vizScene = () => scene;
