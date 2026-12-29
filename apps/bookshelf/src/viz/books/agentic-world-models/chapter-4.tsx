// Agentic World Models, chapter 4: PaW's three knobs on one row of twelve transitions — a filter on uncertainty, a
// clipped loss with a flat tail, and a dial that turns per group of rollouts.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_LIT,
  BAD,
  CastDefs,
  DIM,
  GLOW,
  GOOD,
  INK,
  Label,
  Mark,
  REWARD,
  SOFT,
  TEAL,
  TEAL_LIT,
  Token,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'agentic-world-models-4';

// ---- the row of twelve transitions (a made-up batch) ---------------------------------------------------------------
const N = 12;
const TW = 80;
const PITCH = 94;
const X0 = (1280 - (N * PITCH - 14)) / 2;
const TY = 110;
const AH = 66; // action half
const OH = 92; // observation half
const BASE = 420; // bar baseline
const BARH = 130;
const ENT = [0.62, 0.18, 0.85, 0.47, 0.95, 0.12, 0.71, 0.55, 0.33, 0.88, 0.1, 0.66];
const THRESH = 0.25; // keeps the 9 most uncertain: 75%
const KEPT = ENT.map((e) => e > THRESH);
const BY_ENT = ENT.map((e, i) => ({ e, i })).sort((a, b) => b.e - a.e).map((d) => d.i);
const DIVE = 2; // the kept tile the camera drops into
const tx = (i: number) => X0 + i * PITCH;
const tcx = (i: number) => tx(i) + TW / 2;

// ---- the close-up: six tokens of one observation, and the loss curve -----------------------------------------------
const PS = [0.05, 0.12, 0.3, 0.6, 0.9, 0.95]; // made-up probabilities of the true token
const CH = { x0: 720, x1: 1180, y0: 470, y1: 140, lmax: 3.0 };
const px = (p: number) => lerp(CH.x0, CH.x1, p);
const py = (l: number) => lerp(CH.y0, CH.y1, l / CH.lmax);
const ce = (p: number) => Math.min(CH.lmax, -Math.log(Math.max(p, 1e-6)));
const clip = (p: number) => (p <= 0.2 ? 1 - p : 0);
const ID = 'a91f-77c';

// ---- the dial --------------------------------------------------------------------------------------------------------
const DIAL = { x: 940, y: 330, r: 140 };
const A0 = (150 * Math.PI) / 180;
const SWEEP = (240 * Math.PI) / 180;
const dialAngle = (lam: number) => A0 + SWEEP * lam;
const HIGH = [1, 1, 0.8, 0.8]; // made-up rewards: average 0.9 of a best 1 → λ = 0.1
const ZERO = [0, 0, 0, 0]; // average 0 → λ = 1

// ---- WebShop success, GRPO without and with PaW ----------------------------------------------------------------------
const CHIPS = [
  { name: 'Qwen3-1.7B', s: '45.4% to 54.2%' },
  { name: 'Llama3.2-3B', s: '4.0% to 62.2%' },
];
const PAIRS = [
  { name: 'Llama3.2-3B', a: 4.0, b: 62.2, as: '4.0%', bs: '62.2%' },
  { name: 'Qwen2.5-14B', a: 74.7, b: 77.1, as: '74.7%', bs: '77.1%' },
];

const rnd = mulberry32(41);
const DUST = Array.from({ length: 30 }, () => ({ x: rnd() * 1280, y: rnd() * 720, r: 0.8 + rnd() * 1.5, v: 3 + rnd() * 7 }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — the PaW machine
  const machine = tl.channel('machine', 0);
  tl.tween(machine, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(machine, 0, { at: voice.at(1), dur: 0.8, ease: ease.move });
  const pawName = vis(tl, 'pawName', voice.on(0, 'Paw'), voice.at(1), 0.5, 0.6);
  const loopNames = vis(tl, 'loopNames', voice.on(0, 'policy'), voice.at(1), 0.5, 0.6);
  const wmName = vis(tl, 'wmName', voice.on(0, 'world'), voice.at(1), 0.5, 0.6);
  const sw = tl.channel('sw', 0);
  tl.tween(sw, 1, { at: voice.on(0, 'three'), dur: 2.2, ease: ease.linear });
  tl.tween(sw, 0, { at: voice.at(1), dur: 0.6, ease: ease.move });

  // L1 — the machine opens into twelve tiles; uncertainty bars
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.at(1), dur: 1.4, ease: ease.move });
  const batch = vis(tl, 'batch', voice.at(1) + 0.6, voice.on(8, 'dial'), 0.5, 0.5);
  const wmDef = vis(tl, 'wmDef', voice.on(1, 'teach'), voice.at(2), 0.5, 0.5);
  const bars = tl.channel('bars', 0);
  tl.tween(bars, 1, { at: voice.on(1, 'scored'), dur: 1.4, ease: ease.linear });
  const barName = vis(tl, 'barName', voice.on(1, 'uncertain'), voice.at(3), 0.5, 0.5);

  // L2 — keep the top 75%
  const sweep = tl.channel('sweep', 0);
  tl.tween(sweep, 1, { at: voice.on(2, 'top'), dur: 1.2, ease: ease.move });
  const dimmed = tl.channel('dimmed', 0);
  tl.tween(dimmed, 1, { at: voice.on(2, 'seventy-five') + 0.6, dur: 0.6, ease: ease.move });
  const keepLabel = vis(tl, 'keepLabel', voice.on(2, 'percent'), voice.at(3), 0.5, 0.5);
  const dimLabel = vis(tl, 'dimLabel', voice.on(2, 'most uncertain'), voice.at(3), 0.5, 0.5);

  // L3 — every action trains the policy; only 9 observations train the world model
  const actGlow = tl.channel('actGlow', 0);
  tl.tween(actGlow, 1, { at: voice.on(3, 'learns'), dur: 1.2, ease: ease.linear });
  const obsDark = tl.channel('obsDark', 0);
  tl.tween(obsDark, 1, { at: voice.on(3, 'dense'), dur: 0.8, ease: ease.move });
  const polLabel = vis(tl, 'polLabel', voice.on(3, 'policy loss'), voice.at(4), 0.5, 0.5);
  const wmLabel = vis(tl, 'wmLabel', voice.on(3, 'dense'), voice.at(4), 0.5, 0.5);

  // L4 — filler leaves; the least sure pulse
  const filler = tl.channel('filler', 0);
  tl.tween(filler, 1, { at: voice.on(4, 'redundant'), dur: 0.6, ease: ease.enter });
  tl.tween(filler, 2, { at: voice.on(4, 'dominate'), dur: 1.0, ease: ease.move });
  const fillLabel = vis(tl, 'fillLabel', voice.on(4, 'redundant'), voice.at(5), 0.5, 0.5);
  const sure = tl.channel('sure', 0);
  tl.tween(sure, 1, { at: voice.on(4, 'Spend'), dur: 3.3, ease: ease.linear });

  // L5 — dive into one kept tile; plain cross-entropy, then the clipped loss
  const dive = tl.channel('dive', 0);
  tl.tween(dive, 1, { at: voice.on(5, 'second'), dur: 1.4, ease: ease.move });
  tl.tween(dive, 0, { at: voice.at(8), dur: 1.2, ease: ease.move });
  const toks = tl.channel('toks', 0);
  tl.tween(toks, 1, { at: voice.on(5, 'shape'), dur: 1.0, ease: ease.linear });
  const axes = vis(tl, 'axes', voice.on(5, 'supervision'), undefined, 0.6);
  const ceDraw = tl.channel('ceDraw', 0);
  tl.tween(ceDraw, 1, { at: voice.on(5, 'plain'), dur: 1.0, ease: ease.draw });
  const morph = tl.channel('morph', 0);
  tl.tween(morph, 1, { at: voice.on(5, 'clipped'), dur: 1.0, ease: ease.move });

  // L6 — the threshold at 0.2
  const rho = tl.channel('rho', 0);
  tl.tween(rho, 1, { at: voice.on(6, 'confidence'), dur: 0.8, ease: ease.draw });
  const grey = tl.channel('grey', 0);
  tl.tween(grey, 1, { at: voice.on(6, 'stops'), dur: 0.8, ease: ease.move });
  const keepPush = vis(tl, 'keepPush', voice.on(6, 'point two'), voice.at(7) + 0.2, 0.5, 0.4);
  const enough = vis(tl, 'enough', voice.on(6, 'stops'), voice.at(7) + 0.2, 0.5, 0.4);

  // L7 — two failure modes tamed
  const idType = tl.channel('idType', 0);
  tl.tween(idType, 1, { at: voice.on(7, 'memorizing'), dur: 1.0, ease: ease.linear });
  const idCross = tl.channel('idCross', 0);
  tl.tween(idCross, 1, { at: voice.on(7, 'verbatim'), dur: 0.6, ease: ease.draw });
  const noisy = vis(tl, 'noisy', voice.on(7, 'memorizing'), voice.at(8), 0.5, 0.4);
  const rare = vis(tl, 'rare', voice.on(7, 'rare'), voice.at(8), 0.5, 0.4);
  const gradCE = tl.channel('gradCE', 0);
  tl.tween(gradCE, 1, { at: voice.on(7, 'huge'), dur: 0.8, ease: ease.move });
  const gradMAE = tl.channel('gradMAE', 0);
  tl.tween(gradMAE, 1, { at: voice.on(7, 'huge') + 0.6, dur: 0.8, ease: ease.move });
  const closeO = tl.channel('closeO', 1);
  tl.tween(closeO, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });

  // L8 — the dial
  const pan = tl.channel('pan', 0);
  tl.tween(pan, 1, { at: voice.on(8, 'dial'), dur: 1.2, ease: ease.move });
  tl.tween(pan, 0, { at: voice.at(13), dur: 1.2, ease: ease.move });
  const dialO = tl.channel('dialO', 0);
  tl.tween(dialO, 1, { at: voice.on(8, 'dial'), dur: 1.0, ease: ease.move });
  tl.tween(dialO, 0, { at: voice.at(11), dur: 0.8, ease: ease.move });
  const notFilter = vis(tl, 'notFilter', voice.on(8, 'a dial'), voice.at(9), 0.5, 0.4);
  const groups = tl.channel('groups', 0);
  tl.tween(groups, 1, { at: voice.on(8, 'turns'), dur: 1.0, ease: ease.linear });
  tl.tween(groups, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });
  const dialName = vis(tl, 'dialName', voice.on(8, 'turns'), voice.at(11), 0.5, 0.5);
  const lam = tl.channel('lam', 0.5);
  tl.tween(lam, 0.1, { at: voice.on(9, 'weight down') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(lam, 1, { at: voice.on(10, 'turns up') - 0.2, dur: 1.2, ease: ease.move });
  const lamName = vis(tl, 'lamName', voice.on(9, 'weight'), voice.at(11), 0.5, 0.5);

  // L9 — a high-reward group
  const hiCard = vis(tl, 'hiCard', voice.on(9, 'groups of rollouts'), voice.at(10), 0.6, 0.5);
  const hiFill = tl.channel('hiFill', 0);
  tl.tween(hiFill, 1, { at: voice.on(9, 'sharing'), dur: 1.0, ease: ease.move });
  const formula = vis(tl, 'formula', voice.on(9, 'A group'), voice.at(11), 0.5, 0.5);
  const ex1 = vis(tl, 'ex1', voice.on(9, 'weight down'), voice.at(10), 0.5, 0.4);
  const trustR = vis(tl, 'trustR', voice.on(9, 'weight down'), voice.at(11), 0.5, 0.5);

  // L10 — a zero-reward group
  const loCard = vis(tl, 'loCard', voice.on(10, 'A group'), voice.at(11), 0.6, 0.5);
  const ex2 = vis(tl, 'ex2', voice.on(10, 'turns up'), voice.at(11), 0.5, 0.4);
  const trustW = vis(tl, 'trustW', voice.on(10, 'turns up'), voice.at(11), 0.5, 0.5);
  const env = tl.channel('env', 0);
  tl.tween(env, 1, { at: voice.on(10, 'lean'), dur: 1.2, ease: ease.linear });

  // L11 — not tied to one algorithm, nor one model family
  const paw2 = tl.channel('paw2', 0);
  tl.tween(paw2, 1, { at: voice.at(11), dur: 0.8, ease: ease.move });
  tl.tween(paw2, 0, { at: voice.at(13), dur: 0.8, ease: ease.move });
  const plug = tl.channel('plug', 0);
  tl.tween(plug, 1, { at: voice.on(11, 'group relative'), dur: 0.8, ease: ease.move });
  tl.tween(plug, 2, { at: voice.on(11, 'its group'), dur: 0.8, ease: ease.move });
  const engines = tl.channel('engines', 0);
  tl.tween(engines, 1, { at: voice.on(11, 'group relative'), dur: 0.6, ease: ease.enter });
  tl.tween(engines, 2, { at: voice.on(11, 'its group'), dur: 0.6, ease: ease.enter });
  tl.tween(engines, 3, { at: voice.on(11, 'different'), dur: 0.6, ease: ease.move });
  const chips = tl.channel('chips', 0);
  tl.tween(chips, 1, { at: voice.on(11, 'different'), dur: 1.2, ease: ease.linear });
  tl.tween(chips, 0, { at: voice.at(12), dur: 0.5, ease: ease.move });

  // L12 — the payoff is largest where reward is sparse
  const pairs = tl.channel('pairs', 0);
  tl.tween(pairs, 1, { at: voice.at(12) + 0.1, dur: 0.8, ease: ease.move });
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.on(12, 'largest'), dur: 1.4, ease: ease.move });
  const qwen = tl.channel('qwen', 0);
  tl.tween(qwen, 1, { at: voice.on(12, 'sparse-reward') + 0.4, dur: 1.0, ease: ease.move });
  const sparseTag = vis(tl, 'sparseTag', voice.on(12, 'least'), voice.at(13), 0.5, 0.4);
  const pairsO = tl.channel('pairsO', 1);
  tl.tween(pairsO, 0, { at: voice.at(13), dur: 0.6, ease: ease.move });

  // L13 — three knobs on one row
  const knob1 = tl.channel('knob1', 0);
  tl.tween(knob1, 1, { at: voice.on(13, 'Filter'), dur: 0.8, ease: ease.pop });
  const knob2 = tl.channel('knob2', 0);
  tl.tween(knob2, 1, { at: voice.on(13, 'clip'), dur: 0.8, ease: ease.pop });
  const knob3 = tl.channel('knob3', 0);
  tl.tween(knob3, 1, { at: voice.on(13, 'dial'), dur: 0.8, ease: ease.pop });
  const knobGlow = tl.channel('knobGlow', 0);
  tl.tween(knobGlow, 1, { at: voice.on(13, 'three'), dur: 1.0, ease: ease.linear });

  return {
    tl,
    ch: {
      life, machine, pawName, loopNames, wmName, sw, open, batch, wmDef, bars, barName, sweep, dimmed, keepLabel, dimLabel, actGlow,
      obsDark, polLabel, wmLabel, filler, fillLabel, sure, dive, toks, axes, ceDraw, morph, rho, grey, keepPush, enough,
      idType, idCross, noisy, rare, gradCE, gradMAE, closeO, pan, dialO, notFilter, groups, dialName, lam, lamName, hiCard,
      hiFill, formula, ex1, trustR, loCard, ex2, trustW, env, paw2, plug, engines, chips, pairs, grow, qwen, sparseTag,
      pairsO, knob1, knob2, knob3, knobGlow,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

/** The PaW machine: a loop of two arcs, the policy (amber) and the world model (teal), turning. */
function Machine({ x, y, r, spin, o, name = 1, names = 0, names2 = names }: { x: number; y: number; r: number; spin: number; o: number; name?: number; names?: number; names2?: number }) {
  if (o <= 0.01) return null;
  const arc = (a0: number, a1: number) => {
    const p0 = [x + r * Math.cos(a0), y + r * Math.sin(a0)];
    const p1 = [x + r * Math.cos(a1), y + r * Math.sin(a1)];
    return `M${p0[0]} ${p0[1]} A${r} ${r} 0 0 1 ${p1[0]} ${p1[1]}`;
  };
  const head = (a: number, col: string) => {
    const hx = x + r * Math.cos(a);
    const hy = y + r * Math.sin(a);
    const tx2 = -Math.sin(a);
    const ty2 = Math.cos(a);
    const s = r * 0.16;
    return <path d={`M${hx + tx2 * s} ${hy + ty2 * s} L${hx - ty2 * s * 0.8} ${hy + tx2 * s * 0.8} L${hx + ty2 * s * 0.8} ${hy - tx2 * s * 0.8} Z`} fill={col} />;
  };
  const a = spin;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r * 1.6} fill="url(#agentic-world-models-4-g-gold)" opacity={0.35} />
      <circle cx={x} cy={y} r={r * 0.78} fill="#121722" stroke="#2c3546" strokeWidth={2} />
      <path d={arc(a + 0.15, a + Math.PI - 0.15)} fill="none" stroke={AMBER_LIT} strokeWidth={r * 0.13} strokeLinecap="round" />
      <path d={arc(a + Math.PI + 0.15, a + 2 * Math.PI - 0.15)} fill="none" stroke={TEAL_LIT} strokeWidth={r * 0.13} strokeLinecap="round" />
      {head(a + Math.PI - 0.15, AMBER_LIT)}
      {head(a + 2 * Math.PI - 0.15, TEAL_LIT)}
      <text x={x} y={y + r * 0.2} textAnchor="middle" fontSize={r * 0.5} fontWeight={800} fill={INK} opacity={name}>
        PaW
      </text>
      <Label x={x - r - 30} y={y + 10} anchor="end" size={30} color={AMBER_LIT} opacity={names}>
        policy
      </Label>
      <Label x={x + r + 30} y={y + 10} anchor="start" size={30} color={TEAL_LIT} opacity={names2}>
        world model
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]) as number;
  const t = v.life;
  const spin = t * 0.9;

  // ---- row transform: dive into tile DIVE, pan away to the left ----
  const dv = v.dive;
  const zk = lerp(1, 6, dv * dv);
  const fcx = tcx(DIVE);
  const fcy = TY + AH + OH / 2;
  const rowO = (1 - smooth((dv - 0.25) / 0.45)) * (1 - smooth(v.pan * 1.2));
  const panX = -1300 * ease.move(v.pan);
  const closeU = smooth((dv - 0.45) / 0.55);

  // ---- per tile ----
  const tiles = Array.from({ length: N }, (_, i) => {
    // fly out of the machine's ring
    const a = (i / N) * Math.PI * 2 + spin * 0.0 - Math.PI / 2;
    const u = ease.move(stag(v.open, i, N, 4));
    const x = lerp(640 + 110 * Math.cos(a) - TW / 2, tx(i), u);
    const y = lerp(300 + 110 * Math.sin(a) - (AH + OH) / 2, TY, u);
    const sc = lerp(0.3, 1, u);
    const kept = KEPT[i];
    const dimT = !kept ? v.dimmed : 0;
    const aL = lerp(lerp(0.85, 0.5, dimT), 1, v.actGlow);
    const oL = kept ? 1 : lerp(lerp(1, 0.5, dimT), 0.15, v.obsDark);
    const fill = !kept ? v.filler : 0; // 0..1 shows "ok", 1..2 shrinks away
    const shrink = clamp01(fill - 1);
    const bob = 1.5 * Math.sin(t * 1.2 + i * 0.7);
    const rank = BY_ENT.indexOf(i);
    const pulse = rank < 4 ? bump(v.sure * 4.4 - rank) : 0;
    return { x, y: y + bob, sc, u, kept, aL, oL, fill, shrink, pulse, i };
  });

  const threshY = BASE - lerp(1.05, THRESH, v.sweep) * BARH;

  // ---- close-up geometry ----
  const curveAt = (p: number) => lerp(ce(p), clip(p), v.morph);
  const curvePts: string[] = [];
  for (let k = 0; k <= 120; k++) {
    const p = 0.03 + (k / 120) * 0.97;
    if (p > 0.03 + 0.97 * v.ceDraw) break;
    // the clip drops straight to zero at 0.2
    curvePts.push(`${px(p)},${py(curveAt(p))}`);
    if (Math.abs(p - 0.2) < 0.97 / 240 && v.morph > 0) curvePts.push(`${px(0.2)},${py(lerp(ce(0.2), 0, v.morph))}`);
  }

  // ---- dial ----
  const needle = dialAngle(v.lam);
  const dialArc = (l0: number, l1: number, rr: number) => {
    const a0 = dialAngle(l0);
    const a1 = dialAngle(l1);
    const p0 = [DIAL.x + rr * Math.cos(a0), DIAL.y + rr * Math.sin(a0)];
    const p1 = [DIAL.x + rr * Math.cos(a1), DIAL.y + rr * Math.sin(a1)];
    return `M${p0[0]} ${p0[1]} A${rr} ${rr} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p1[0]} ${p1[1]}`;
  };
  const lamText = v.ex2 > 0.5 ? '1' : v.ex1 > 0.5 ? '0.1' : '';
  const dialShift = 1300 * (1 - ease.move(v.pan));

  return (
    <g>
      <CastDefs uid={UID} />
      {DUST.map((d, k) => (
        <circle key={k} cx={d.x} cy={(((d.y - t * d.v) % 720) + 720) % 720} r={d.r} fill={SOFT} opacity={0.12} />
      ))}

      {/* L0: the machine */}
      <Machine x={640} y={300} r={120} spin={spin} o={v.machine} name={v.pawName} names={v.loopNames} names2={v.wmName} />
      {[
        { x: 330, s: '1 pick transitions' },
        { x: 640, s: '2 clip the loss' },
        { x: 950, s: '3 dial the weight' },
      ].map((p, k) => {
        const u = stag(v.sw, k, 3, 0.6);
        if (u <= 0.01) return null;
        return (
          <g key={k} opacity={u} transform={`translate(${p.x} ${505 - 20 * (1 - u)})`}>
            <line x1={0} y1={-30} x2={(640 - p.x) * 0.35} y2={-60} stroke={SOFT} strokeWidth={2} opacity={0.5} />
            <rect x={-140} y={-28} width={280} height={56} rx={28} fill="#151b27" stroke={k === 0 ? AMBER_LIT : k === 1 ? GLOW : REWARD} strokeWidth={3} />
            <text y={10} textAnchor="middle" fontSize={26} fontWeight={700} fill={INK}>
              {p.s}
            </text>
          </g>
        );
      })}

      {/* ---------------- the row ---------------- */}
      {rowO > 0.01 && v.open > 0.01 && (
        <g opacity={rowO} transform={`translate(${panX} 0) translate(${fcx} ${fcy}) scale(${zk}) translate(${-fcx} ${-fcy})`}>
          {/* uncertainty bars */}
          {v.bars > 0.01 && <line x1={X0 - 10} y1={BASE} x2={X0 + N * PITCH} y2={BASE} stroke={DIM} strokeWidth={2} />}
          {tiles.map((tt) => {
            const h = ENT[tt.i] * BARH * stag(v.bars, tt.i, N, 3);
            if (h <= 0.5) return null;
            const off = !tt.kept ? v.dimmed : 0;
            return <rect key={tt.i} x={tcx(tt.i) - 22} y={BASE - h} width={44} height={h} rx={5} fill={mix(AMBER_LIT, '#3b4556', off)} opacity={0.95} />;
          })}
          {v.sweep > 0.01 && (
            <g>
              <line x1={X0 - 16} y1={threshY} x2={X0 + N * PITCH} y2={threshY} stroke={REWARD} strokeWidth={3} strokeDasharray="10 7" />
            </g>
          )}
          {/* tiles */}
          {tiles.map((tt) => {
            if (tt.u <= 0.01) return null;
            const { x, y, sc } = tt;
            const ox = x + TW / 2;
            const oy = y + (AH + OH) / 2;
            const obsH = OH * (1 - tt.shrink);
            return (
              <g key={tt.i} transform={`translate(${ox} ${oy}) scale(${sc}) translate(${-ox} ${-oy})`} opacity={clamp01(tt.u * 3)}>
                {tt.pulse > 0.01 && <rect x={x - 10} y={y - 10} width={TW + 20} height={AH + OH + 20} rx={18} fill="none" stroke={REWARD} strokeWidth={4} opacity={tt.pulse} />}
                <rect x={x} y={y + 6} width={TW} height={AH + obsH} rx={12} fill="#000" opacity={0.35} />
                {/* action half */}
                <rect x={x} y={y} width={TW} height={AH} rx={12} fill="#2a2210" />
                <rect x={x} y={y} width={TW} height={AH} rx={12} fill={`url(#${UID}-amber)`} opacity={tt.aL} />
                <path d={`M${x + 26} ${y + 22} l12 11 l-12 11`} fill="none" stroke="#3a2800" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.8 * tt.aL} />
                <rect x={x + 42} y={y + 40} width={16} height={4} rx={2} fill="#3a2800" opacity={0.8 * tt.aL} />
                {v.actGlow > 0.01 && <rect x={x - 3} y={y - 3} width={TW + 6} height={AH + 6} rx={14} fill="none" stroke={REWARD} strokeWidth={2.5} opacity={bump(v.actGlow) * 0.9} />}
                {/* observation half */}
                {obsH > 4 && (
                  <g>
                    <rect x={x} y={y + AH + 2} width={TW} height={obsH - 2} rx={12} fill={`url(#${UID}-teal)`} />
                    <rect x={x} y={y + AH + 2} width={TW} height={obsH - 2} rx={12} fill={TEAL} opacity={0.25 * tt.oL} />
                    <rect x={x + 1} y={y + AH + 3} width={TW - 2} height={obsH - 4} rx={12} fill="none" stroke={mix('#1d4a45', TEAL_LIT, tt.oL)} strokeWidth={2} />
                    {tt.fill > 0.01 && !tt.kept ? (
                      <text x={x + TW / 2} y={y + AH + 2 + obsH / 2 + 9} textAnchor="middle" fontSize={26} fontFamily={mono} fontWeight={700} fill={TEAL_LIT} opacity={clamp01(tt.fill * 2) * (1 - tt.shrink)}>
                        ok
                      </text>
                    ) : (
                      [0, 1, 2].map((k) => (
                        <rect key={k} x={x + 12} y={y + AH + 22 + k * 20} width={(TW - 24) * (0.5 + 0.4 * (((tt.i + k * 3) % 5) / 5))} height={6} rx={3} fill={TEAL_LIT} opacity={0.25 + 0.55 * tt.oL} />
                      ))
                    )}
                  </g>
                )}
              </g>
            );
          })}
          <Label x={X0 + N * PITCH - 14} y={72} anchor="end" size={22} color={DIM} weight={500} opacity={v.batch}>
            a made-up batch of 12
          </Label>
          <Label x={X0} y={72} anchor="start" size={26} color={TEAL_LIT} opacity={v.wmDef}>
            world model = predicts what happens next
          </Label>
          <Label x={X0} y={462} anchor="start" size={26} color={AMBER_LIT} opacity={v.barName}>
            bar = how unsure the policy was
          </Label>
          <Label x={X0 + N * PITCH - 14} y={threshY - 12} anchor="end" size={26} color={REWARD} opacity={v.keepLabel}>
            keep the top 75%: 9 of 12
          </Label>
          <Label x={X0 + N * PITCH - 14} y={462} anchor="end" size={26} color={SOFT} opacity={v.dimLabel}>
            dimmed: the 3 least unsure
          </Label>
          <Label x={X0} y={462} anchor="start" size={28} color={AMBER_LIT} opacity={v.polLabel}>
            policy loss: all 12 actions
          </Label>
          <Label x={X0 + N * PITCH - 14} y={462} anchor="end" size={28} color={TEAL_LIT} opacity={v.wmLabel}>
            world model loss: 9 observations
          </Label>
          <Label x={640} y={462} size={28} color={SOFT} opacity={v.fillLabel}>
            repeats and filler: skipped
          </Label>
        </g>
      )}

      {/* ---------------- the close-up: one observation, the loss curve ---------------- */}
      {closeU > 0.01 && v.closeO > 0.01 && (
        <g opacity={closeU * v.closeO} transform={`translate(${fcx} ${fcy}) scale(${lerp(0.3, 1, closeU)}) translate(${-fcx} ${-fcy})`}>
          {/* the observation card with six tokens */}
          <rect x={70} y={96} width={560} height={186} rx={18} fill={`url(#${UID}-teal)`} stroke={TEAL_LIT} strokeWidth={2} />
          <rect x={70} y={96} width={560} height={30} rx={14} fill={TEAL} />
          <text x={88} y={118} fontSize={20} fontWeight={700} fill="#06231f" opacity={v.toks}>
            made-up probabilities
          </text>
          {PS.map((p, k) => {
            const u = stag(v.toks, k, 6, 1);
            if (u <= 0.01) return null;
            const x = 130 + k * 88;
            const g = p > 0.2 ? v.grey : 0;
            const isRare = k === 0;
            return (
              <g key={k} opacity={u}>
                {isRare && v.rare > 0.01 && <circle cx={x} cy={204} r={44} fill="none" stroke={BAD} strokeWidth={4} opacity={v.rare} />}
                <Token uid={UID} x={x} y={204} s={58} kind="O" grey={g * 0.85} />
                <Label x={x} y={266} size={24} color={mix(TEAL_LIT, '#6b7280', g)} family={mono}>
                  {p.toFixed(2)}
                </Label>
              </g>
            );
          })}

          {/* the chart */}
          {v.axes > 0.01 && (
            <g opacity={v.axes}>
              <line x1={CH.x0} y1={CH.y0} x2={CH.x1 + 10} y2={CH.y0} stroke={SOFT} strokeWidth={2} />
              <line x1={CH.x0} y1={CH.y0} x2={CH.x0} y2={CH.y1 - 10} stroke={SOFT} strokeWidth={2} />
              {[0, 0.2, 1].map((p) => (
                <Label key={p} x={px(p)} y={CH.y0 + 28} size={20} color={SOFT} weight={500}>
                  {p === 0 ? '0' : p === 1 ? '1' : '0.2'}
                </Label>
              ))}
              <Label x={CH.x0 - 12} y={py(1) + 7} anchor="end" size={20} color={SOFT} weight={500}>
                1
              </Label>
              <Label x={CH.x1} y={CH.y0 + 56} anchor="end" size={22} color={SOFT} weight={500}>
                p = confidence in the true token
              </Label>
              <Label x={CH.x0 - 12} y={CH.y1 + 12} anchor="end" size={22} color={SOFT} weight={500}>
                loss
              </Label>
            </g>
          )}
          {v.rho > 0.01 && (
            <g>
              <line x1={px(0.2)} y1={CH.y0} x2={px(0.2)} y2={lerp(CH.y0, CH.y1, v.rho)} stroke={REWARD} strokeWidth={3} strokeDasharray="8 6" />
            </g>
          )}
          {curvePts.length > 1 && (
            <polyline points={curvePts.join(' ')} fill="none" stroke={mix(BAD, GLOW, v.morph)} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
          )}
          {v.ceDraw > 0.99 &&
            PS.map((p, k) => {
              const g = p > 0.2 ? v.grey : 0;
              return <circle key={k} cx={px(p)} cy={py(curveAt(p))} r={8} fill={mix(mix(BAD, GLOW, v.morph), '#6b7280', g)} stroke="#0b0f18" strokeWidth={2} />;
            })}
          <Label x={CH.x1} y={CH.y1 + 6} anchor="end" size={28} color={BAD} opacity={v.ceDraw * (1 - v.morph)}>
            plain: −log p
          </Label>
          <Label x={CH.x1} y={CH.y1 + 6} anchor="end" size={26} color={GLOW} opacity={v.morph}>
            clipped: 1 − p, only if p is 0.2 or below
          </Label>
          <Label x={px(0.2) + 16} y={py(1) - 10} anchor="start" size={24} color={GLOW} opacity={v.keepPush}>
            p 0.2 or below: keep pushing
          </Label>
          <Label x={CH.x1} y={CH.y0 - 18} anchor="end" size={24} color={SOFT} opacity={v.enough}>
            p above 0.2: learned enough, loss 0
          </Label>

          {/* L7: memorizing an ID verbatim; one rare wrong token's push */}
          {v.noisy > 0.01 && (
            <g opacity={v.noisy}>
              <text x={90} y={350} fontSize={34} fontFamily={mono} fontWeight={700} fill={TEAL_LIT}>
                {ID.slice(0, Math.round(ID.length * v.idType))}
              </text>
              {v.idCross > 0.01 && <line x1={84} y1={338} x2={84 + 230 * v.idCross} y2={338} stroke={GLOW} strokeWidth={5} strokeLinecap="round" />}
              <Label x={340} y={350} anchor="start" size={24} color={SOFT}>
                noisy: IDs, numbers, prices
              </Label>
            </g>
          )}
          {v.rare > 0.01 && (
            <g opacity={v.rare}>
              <Label x={90} y={400} anchor="start" size={22} color={SOFT} weight={500}>
                gradient = how hard a token pushes training
              </Label>
              <Label x={180} y={444} anchor="end" size={24} color={BAD} opacity={v.gradCE}>
                plain
              </Label>
              <rect x={192} y={424} width={400 * (1 - PS[0]) * v.gradCE} height={28} rx={6} fill={BAD} />
              <Label x={180} y={486} anchor="end" size={24} color={GLOW} opacity={v.gradMAE}>
                clipped
              </Label>
              <rect x={192} y={466} width={Math.max(2, 400 * PS[0] * (1 - PS[0]) * v.gradMAE)} height={28} rx={6} fill={GLOW} opacity={v.gradMAE} />
            </g>
          )}
        </g>
      )}

      {/* ---------------- the dial ---------------- */}
      {v.dialO > 0.01 && (
        <g opacity={v.dialO} transform={`translate(${dialShift} 0)`}>
          <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r * 1.5} fill={`url(#${UID}-g-gold)`} opacity={0.25} />
          <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} fill="#131925" stroke="#3a4456" strokeWidth={3} />
          <path d={dialArc(0, 1, DIAL.r - 18)} fill="none" stroke="#273041" strokeWidth={16} strokeLinecap="round" />
          <path d={dialArc(0, 0.5, DIAL.r - 18)} fill="none" stroke={REWARD} strokeWidth={16} strokeLinecap="round" opacity={0.55} />
          <path d={dialArc(0.5, 1, DIAL.r - 18)} fill="none" stroke={TEAL_LIT} strokeWidth={16} strokeLinecap="round" opacity={0.55} />
          {Array.from({ length: 11 }, (_, k) => {
            const a = dialAngle(k / 10);
            return <line key={k} x1={DIAL.x + (DIAL.r - 34) * Math.cos(a)} y1={DIAL.y + (DIAL.r - 34) * Math.sin(a)} x2={DIAL.x + (DIAL.r - 44) * Math.cos(a)} y2={DIAL.y + (DIAL.r - 44) * Math.sin(a)} stroke={SOFT} strokeWidth={2} />;
          })}
          <line x1={DIAL.x} y1={DIAL.y} x2={DIAL.x + (DIAL.r - 30) * Math.cos(needle)} y2={DIAL.y + (DIAL.r - 30) * Math.sin(needle)} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          <circle cx={DIAL.x} cy={DIAL.y} r={12} fill={INK} />
          <Label x={DIAL.x} y={DIAL.y + 84} size={30} color={INK} opacity={v.lamName}>
            λ
          </Label>
          <Label x={DIAL.x} y={DIAL.y - 36} size={72} color={v.ex2 > 0.5 ? TEAL_LIT : REWARD} weight={800} opacity={v.ex1 > 0.5 || v.ex2 > 0.5 ? 1 : 0}>
            {lamText}
          </Label>
          <Label x={DIAL.x} y={DIAL.y + DIAL.r + 70} size={28} color={INK} opacity={v.dialName}>
            the world-model weight, per group
          </Label>
          <Label x={DIAL.x - DIAL.r - 6} y={DIAL.y + DIAL.r - 6} anchor="end" size={24} color={REWARD} opacity={v.trustR}>
            trust the reward
          </Label>
          <Label x={DIAL.x + DIAL.r + 6} y={DIAL.y + DIAL.r - 6} anchor="start" size={24} color={TEAL_LIT} opacity={v.trustW}>
            trust the
          </Label>
          <Label x={DIAL.x + DIAL.r + 6} y={DIAL.y + DIAL.r + 22} anchor="start" size={24} color={TEAL_LIT} opacity={v.trustW}>
            world model
          </Label>
          <Label x={DIAL.x} y={DIAL.y - DIAL.r - 26} size={30} color={SOFT} opacity={v.notFilter}>
            a dial, not a filter
          </Label>
          {/* the environment leans in */}
          {v.env > 0.01 && (
            <g>
              {[0, 1, 2, 3].map((k) => {
                const p = clamp01(v.env * 1.6 - k * 0.2);
                if (p <= 0 || p >= 1) return null;
                return <rect key={k} x={lerp(DIAL.x + 230, DIAL.x + 60, p) - 9} y={lerp(DIAL.y - 190, DIAL.y - 40, p) - 9} width={18} height={18} rx={4} fill={TEAL_LIT} opacity={bump(p)} />;
              })}
            </g>
          )}
        </g>
      )}
      <Label x={640} y={76} size={28} color={INK} opacity={v.formula * v.dialO}>
        λ = 1 − average reward / best reward
      </Label>

      {/* four groups, each with its own dial */}
      {v.groups > 0.01 &&
        [0.2, 0.7, 0.45, 0.9].map((l, k) => {
          const u = stag(v.groups, k, 4, 1);
          if (u <= 0.01) return null;
          const gx = 110 + (k % 2) * 250;
          const gy = 200 + Math.floor(k / 2) * 150;
          const a = dialAngle(l + 0.05 * Math.sin(t * 1.5 + k));
          return (
            <g key={k} opacity={u * v.dialO}>
              <rect x={gx} y={gy} width={220} height={120} rx={14} fill="#141a26" stroke="#3a4456" strokeWidth={2} />
              {[0, 1, 2, 3].map((r) => (
                <rect key={r} x={gx + 16} y={gy + 22 + r * 22} width={90} height={12} rx={4} fill={r % 2 ? TEAL_LIT : AMBER_LIT} opacity={0.6} />
              ))}
              <circle cx={gx + 165} cy={gy + 60} r={36} fill="#0f141e" stroke={SOFT} strokeWidth={2} />
              <line x1={gx + 165} y1={gy + 60} x2={gx + 165 + 28 * Math.cos(a)} y2={gy + 60 + 28 * Math.sin(a)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            </g>
          );
        })}

      {/* L9 / L10: one group of four rollouts of one prompt */}
      {[
        { o: v.hiCard, rewards: HIGH, fill: v.hiFill, ex: 'example: 0.9 average gives 0.1', exO: v.ex1 },
        { o: v.loCard, rewards: ZERO, fill: 1, ex: 'example: 0 average gives λ = 1', exO: v.ex2 },
      ].map((g, gi) => {
        if (g.o <= 0.01) return null;
        const avg = g.rewards.reduce((a, b) => a + b, 0) / 4;
        return (
          <g key={gi} opacity={g.o * v.dialO} transform={`translate(${(1 - g.o) * -60} 0)`}>
            <rect x={90} y={150} width={520} height={60} rx={14} fill="#1b2230" stroke={SOFT} strokeWidth={2} />
            <text x={110} y={190} fontSize={26} fontWeight={700} fill={INK}>
              one prompt
            </text>
            {g.rewards.map((r, k) => {
              const y = 236 + k * 52;
              return (
                <g key={k}>
                  <line x1={150} y1={210} x2={150} y2={y + 18} stroke={SOFT} strokeWidth={2} opacity={0.4} />
                  <rect x={170} y={y} width={300} height={36} rx={8} fill="#0f141e" stroke="#3a4456" strokeWidth={1.5} />
                  <rect x={170} y={y} width={Math.max(0, 300 * r * g.fill)} height={36} rx={8} fill={REWARD} opacity={0.85} />
                  <Mark x={510} y={y + 18} r={22} ok={r > 0} />
                </g>
              );
            })}
            <Label x={170} y={470} anchor="start" size={24} color={SOFT} weight={500}>
              {`average reward: ${avg === 0 ? '0' : '0.9'} of best 1`}
            </Label>
            <Label x={90} y={520} anchor="start" size={24} color={REWARD} opacity={g.exO}>
              {g.ex}
            </Label>
          </g>
        );
      })}

      {/* ---------------- L11: not tied to one algorithm or model ---------------- */}
      {v.paw2 > 0.01 && (
        <g opacity={v.paw2 * v.pairsO}>
          <Machine x={640} y={lerp(210, 170, clamp01(v.pairs))} r={lerp(80, 60, clamp01(v.pairs))} spin={spin} o={1} name={1} names={0} />
          {[
            { x: 360, name: 'GRPO', u: clamp01(v.engines) },
            { x: 920, name: 'GiGPO (a GRPO variant)', u: clamp01(v.engines - 1) },
          ].map((e, k) => {
            const o = e.u * (1 - clamp01(v.engines - 2));
            if (o <= 0.01) return null;
            const w = k === 0 ? 180 : 360;
            return (
              <g key={k} opacity={o}>
                <rect x={e.x - w / 2} y={380} width={w} height={86} rx={16} fill="#1b2230" stroke={k === 0 ? AMBER_LIT : REWARD} strokeWidth={3} />
                <text x={e.x} y={433} textAnchor="middle" fontSize={30} fontWeight={800} fill={INK}>
                  {e.name}
                </text>
              </g>
            );
          })}
          {v.plug > 0.01 && v.engines < 3 && (() => {
            const target = v.plug <= 1 ? 360 : lerp(360, 920, v.plug - 1);
            return <path d={`M640 ${290} C640 340 ${target} 330 ${target} 380`} fill="none" stroke={INK} strokeWidth={4} opacity={clamp01(v.plug) * (1 - clamp01(v.engines - 2))} strokeDasharray="10 6" strokeDashoffset={-t * 30} />;
          })()}
          {CHIPS.map((c, k) => {
            const u = stag(v.chips, k, 2, 1);
            if (u <= 0.01) return null;
            const x = k === 0 ? 360 : 920;
            return (
              <g key={k} opacity={u}>
                <path d={`M640 290 C640 340 ${x} 330 ${x} 372`} fill="none" stroke={INK} strokeWidth={3} opacity={0.6} strokeDasharray="10 6" strokeDashoffset={-t * 30} />
                <rect x={x - 200} y={372} width={400} height={110} rx={16} fill="#1b2230" stroke={SOFT} strokeWidth={2} />
                <text x={x} y={414} textAnchor="middle" fontSize={30} fontWeight={800} fill={INK}>
                  {c.name}
                </text>
                <text x={x} y={456} textAnchor="middle" fontSize={26} fontWeight={700} fill={GOOD}>
                  {c.s}
                </text>
              </g>
            );
          })}
          <Label x={640} y={530} size={24} color={SOFT} weight={500} opacity={v.chips}>
            WebShop success, GRPO without and with PaW
          </Label>
        </g>
      )}

      {/* ---------------- L12: the payoff ---------------- */}
      {v.pairs > 0.01 && v.pairsO > 0.01 && (
        <g opacity={v.pairs * v.pairsO}>
          <line x1={200} y1={480} x2={1080} y2={480} stroke={DIM} strokeWidth={2} />
          {PAIRS.map((p, k) => {
            const u = k === 0 ? 1 : v.qwen;
            if (u <= 0.01) return null;
            const gx = k === 0 ? 300 : 760;
            const hA = p.a * 2.7 * u;
            const hB = (k === 0 ? lerp(p.a, p.b, v.grow) : p.b) * 2.7 * u;
            return (
              <g key={k} opacity={clamp01(u * 2)}>
                <rect x={gx} y={480 - hA} width={100} height={hA} rx={6} fill="#7c8aa0" />
                <rect x={gx + 130} y={480 - hB} width={100} height={hB} rx={6} fill={GOOD} />
                <Label x={gx + 50} y={480 - hA - 12} size={30} color={SOFT} weight={800}>
                  {p.as}
                </Label>
                <Label x={gx + 180} y={480 - hB - 12} size={34} color={GOOD} weight={800} opacity={k === 0 ? clamp01(v.grow * 2 - 1) : 1}>
                  {p.bs}
                </Label>
                <Label x={gx + 50} y={508} size={22} color={SOFT} weight={600} opacity={k === 0 ? 1 : 0}>
                  without
                </Label>
                <Label x={gx + 180} y={508} size={22} color={GOOD} weight={600} opacity={k === 0 ? 1 : 0}>
                  with PaW
                </Label>
                <Label x={gx + 115} y={542} size={28} color={INK} weight={800}>
                  {p.name}
                </Label>
              </g>
            );
          })}
          <Label x={360} y={210} size={28} color={REWARD} opacity={v.sparseTag}>
            sparse reward: biggest gain
          </Label>
        </g>
      )}

      {/* ---------------- L13: three knobs ---------------- */}
      {[
        { x: 340, u: v.knob1, name: 'filter', col: AMBER_LIT },
        { x: 640, u: v.knob2, name: 'clip', col: GLOW },
        { x: 940, u: v.knob3, name: 'dial', col: REWARD },
      ].map((k, idx) => {
        if (k.u <= 0.01) return null;
        const y = 530;
        const glow = 0.5 + 0.5 * bump(v.knobGlow * 1.5 - idx * 0.25);
        return (
          <g key={k.name} opacity={clamp01(k.u * 2)} transform={`translate(${k.x} ${y}) scale(${0.6 + 0.4 * k.u}) translate(${-k.x} ${-y})`}>
            <circle cx={k.x} cy={y - 40} r={70} fill={`url(#${UID}-g-${idx === 1 ? 'cyan' : 'gold'})`} opacity={0.5 * glow} />
            <circle cx={k.x} cy={y - 40} r={46} fill="#131925" stroke={k.col} strokeWidth={4} />
            {idx === 0 &&
              Array.from({ length: 12 }, (_, i) => (
                <circle key={i} cx={k.x - 21 + (i % 4) * 14} cy={y - 61 + Math.floor(i / 4) * 21} r={5} fill={KEPT[i] ? AMBER_LIT : '#3b4556'} />
              ))}
            {idx === 1 && (
              <polyline
                points={`${k.x - 30},${y - 66} ${k.x - 22},${y - 61} ${k.x - 22},${y - 18} ${k.x + 32},${y - 18}`}
                fill="none"
                stroke={GLOW}
                strokeWidth={4}
                strokeLinejoin="round"
              />
            )}
            {idx === 2 && (
              <g>
                <line x1={k.x} y1={y - 40} x2={k.x + 32 * Math.cos(dialAngle(0.5))} y2={y - 40 + 32 * Math.sin(dialAngle(0.5))} stroke={INK} strokeWidth={5} strokeLinecap="round" />
                <circle cx={k.x} cy={y - 40} r={6} fill={INK} />
              </g>
            )}
            <Label x={k.x + 64} y={y - 30} anchor="start" size={32} color={k.col}>
              {k.name}
            </Label>
          </g>
        );
      })}
    </g>
  );
}
export const vizScene = () => scene;
