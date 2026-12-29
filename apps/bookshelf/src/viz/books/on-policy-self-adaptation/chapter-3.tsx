// The Lowest Fifth, chapter 3: four selected tokens; entropy becomes a rank, the rank a push, the push moves probability.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  BLUE_LIT,
  CORAL,
  CastDefs,
  DIM,
  ExampleBadge,
  GREEN,
  Label,
  Motes,
  Pool,
  PushArrow,
  SOFT,
  TokenCard,
  VIOLET,
  clamp01,
  lerp,
  makeMotes,
  neg,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'on-policy-self-adaptation-3';

// ── the four selected tokens (made-up entropies) ───────────────────────────
const NAMES = ['o', 'd', 'k', 'b'];
const LP = [-4.2, -3.8, -3.2, -2.7];
const H = [0.6, 1.7, 0.3, 1.1];
const HMIN = Math.min(...H);
const HMAX = Math.max(...H);
const RANKS = H.map((h) => (h - HMIN) / (HMAX - HMIN)); // o .214, d 1, k 0, b .571
const ADV = RANKS.map((r) => -0.5 - 0.5 * r); // o −0.61, d −1.00, k −0.50, b −0.79
const H_EQ = 0.9;

const CW = 170;
const CH = 180;
const TOP = 150;
const CY = TOP + CH / 2;
const BOT = TOP + CH;
const SLOT = [230, 503, 776, 1049];
const AX0 = 230;
const AX1 = 1050;
const rankX = (r: number) => lerp(AX0, AX1, r);
const PX = 162; // arrow length for a push of 1.0

// ── one spot's next-token choices (made-up, percent) ───────────────────────
const P0 = [30, 24, 16, 10, 7, 6, 4, 3];
const P1 = [31, 25, 16, 10, 7, 6, 4, 1];
const BASE = 450;
const PPX = 10; // px per percent
const BWID = 90;
const BGAP = 40;
const BX0 = 640 - (8 * BWID + 7 * BGAP) / 2;
const barX = (i: number) => BX0 + i * (BWID + BGAP);
// the sharp model (a sketch, not data)
const SHARP0 = [92, 3, 2, 1, 1, 0.5, 0.3, 0.2];
const SMALL = { left: 150, right: 730, base: 430, ppx: 2.8, w: 40, gap: 12 };

const motes = makeMotes(mulberry32(73), 34);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // per-card state
  const xs = NAMES.map((n, i) => tl.channel(`x_${n}`, SLOT[i]));
  const dips = NAMES.map((n) => tl.channel(`dip_${n}`, 0));
  const ent = tl.channel('ent', [0, 0, 0, 0]);
  const adv = tl.channel('adv', [0, 0, 0, 0]);
  const grow = tl.channel('grow', 0);
  const move = (i: number, to: number, at: number, dur: number, dip: number) => {
    tl.tween(xs[i], to, { at, dur, ease: ease.move });
    tl.tween(dips[i], dip, { at, dur: dur / 2, ease: ease.move });
    tl.tween(dips[i], 0, { at: at + dur / 2, dur: dur / 2, ease: ease.move });
  };

  // line 0
  const intro = tl.channel('intro', 0);
  tl.tween(intro, 1, { at: 0, dur: 1.0, ease: ease.linear });
  const where = tl.channel('where', 0);
  tl.tween(where, 1, { at: voice.on(0, 'lowest fifth'), dur: 0.5, ease: ease.enter });
  const how = tl.channel('how', 0);
  tl.tween(how, 1, { at: voice.on(0, 'Entropy'), dur: 0.5, ease: ease.enter });

  // line 1: entropy, from the same pass
  tl.tween(where, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(how, 0, { at: voice.on(1, 'computes') - 0.2, dur: 0.4, ease: ease.move });
  const entG = tl.channel('entG', 0);
  tl.tween(ent, H, { at: voice.on(1, 'computes'), dur: 1.2, ease: ease.move });
  tl.tween(entG, 1, { at: voice.on(1, 'computes'), dur: 0.4, ease: ease.enter });
  const entN = tl.channel('entN', 0);
  const entOff = tl.channel('entOff', 0);
  tl.tween(entN, 1, { at: voice.on(1, 'entropy'), dur: 0.5, ease: ease.enter });
  const entLbl = tl.channel('entLbl', 0);
  tl.tween(entLbl, 1, { at: voice.on(1, 'entropy'), dur: 0.5, ease: ease.enter });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(1, 'same forward pass'), dur: 0.6, ease: ease.enter });

  // line 2: rank 0 to 1
  const lpN = tl.channel('lpN', 1);
  tl.tween(lpN, 0, { at: voice.at(2) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(entLbl, 0, { at: voice.at(2) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(pass, 0, { at: voice.at(2) + 0.3, dur: 0.5, ease: ease.move });
  const axis = tl.channel('axis', 0);
  tl.tween(axis, 1, { at: voice.on(2, 'smallest'), dur: 0.7, ease: ease.draw });
  const m1 = voice.on(2, 'smallest');
  move(2, rankX(RANKS[2]), m1, 1.3, 70); // k → 0
  move(0, rankX(RANKS[0]), m1, 1.3, -40); // o makes room
  const r0 = tl.channel('r0', 0);
  tl.tween(r0, 1, { at: voice.on(2, 'rank zero'), dur: 0.5, ease: ease.enter });
  const m2 = voice.on(2, 'largest');
  move(1, rankX(RANKS[1]), m2, 1.2, 70); // d → 1
  move(3, rankX(RANKS[3]), m2, 1.2, -40); // b makes room
  const r1 = tl.channel('r1', 0);
  tl.tween(r1, 1, { at: voice.on(2, 'rank one'), dur: 0.5, ease: ease.enter });
  const sums = tl.channel('sums', 0);
  tl.tween(sums, 1, { at: voice.on(2, 'one') + 0.15, dur: 0.5, ease: ease.enter });

  // line 3: rank → push
  tl.tween(sums, 0, { at: voice.on(3, 'maps') - 0.2, dur: 0.4, ease: ease.move });
  const formula = tl.channel('formula', 0);
  tl.tween(formula, 1, { at: voice.on(3, 'maps'), dur: 0.6, ease: ease.enter });
  const ruler = tl.channel('ruler', 0);
  tl.tween(ruler, 1, { at: voice.on(3, 'negative half'), dur: 0.6, ease: ease.enter });
  tl.set(adv, ADV.map((a) => -a), 0);
  tl.tween(grow, 1, { at: voice.on(3, 'negative half'), dur: voice.after(3, 'negative one') - voice.on(3, 'negative half') + 0.3, ease: ease.linear });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(3, 'higher entropy'), dur: 1.6, ease: ease.linear });

  // line 4: d opens into its choices; the push suppresses its token
  const l4 = voice.at(4);
  tl.tween(formula, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(ruler, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(axis, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(r0, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(r1, 0, { at: l4, dur: 0.5, ease: ease.move });
  const arrowsA = tl.channel('arrowsA', 1);
  tl.tween(arrowsA, 0, { at: l4, dur: 0.5, ease: ease.move });
  const aside = tl.channel('aside', 0);
  tl.tween(aside, 1, { at: l4, dur: 0.8, ease: ease.move });
  const dIn = tl.channel('dIn', 0);
  tl.tween(dIn, 1, { at: l4 + 0.2, dur: 1.1, ease: ease.move });
  const chart = tl.channel('chart', 0);
  tl.tween(chart, 1, { at: l4 + 0.5, dur: 1.0, ease: ease.linear });
  const sampled = tl.channel('sampled', 0);
  tl.tween(sampled, 1, { at: voice.on(4, 'advantage'), dur: 0.5, ease: ease.enter });
  const tail = tl.channel('tail', 3);
  const pushD = tl.channel('pushD', 0);
  tl.tween(pushD, 1, { at: voice.on(4, 'suppresses'), dur: 0.5, ease: ease.enter });
  tl.tween(tail, 1, { at: voice.on(4, 'suppresses') + 0.2, dur: 1.1, ease: ease.move });
  const pushed = tl.channel('pushed', 0);
  tl.tween(pushed, 1, { at: voice.on(4, 'suppresses') + 1.1, dur: 0.4, ease: ease.move });
  const noUp = tl.channel('noUp', 0);
  tl.tween(noUp, 1, { at: voice.on(4, 'instead of rewarding'), dur: 0.5, ease: ease.enter });

  // line 5: renormalize
  tl.tween(pushD, 0, { at: voice.at(5) + 0.4, dur: 0.5, ease: ease.move });
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.on(5, 'distribution'), dur: 1.3, ease: ease.move });
  const head = tl.channel('head', 0);
  tl.tween(head, 1, { at: voice.on(5, 'distribution') + 1.0, dur: 0.9, ease: ease.move });
  const headL = tl.channel('headL', 0);
  tl.tween(headL, 1, { at: voice.on(5, 'returns'), dur: 0.5, ease: ease.enter });
  const sum100 = tl.channel('sum100', 0);
  tl.tween(sum100, 1, { at: voice.on(5, 'head tokens'), dur: 0.5, ease: ease.enter });

  // line 6: all entropies equal
  const l6 = voice.at(6);
  tl.tween(noUp, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(sampled, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(headL, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(sum100, 0, { at: l6, dur: 0.4, ease: ease.move });
  tl.tween(chart, 0, { at: l6, dur: 0.6, ease: ease.move });
  tl.tween(dIn, 0, { at: l6 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(aside, 0, { at: l6 + 0.2, dur: 0.9, ease: ease.move });
  tl.set(grow, 0, l6);
  // with nothing to rank, the cards stand evenly spaced
  move(2, SLOT[0], l6 + 0.3, 1.0, 0);
  move(0, SLOT[1], l6 + 0.3, 1.0, 0);
  move(3, SLOT[2], l6 + 0.3, 1.0, 0);
  move(1, SLOT[3], l6 + 0.3, 1.0, 0);
  const banner = tl.channel('banner', 0);
  tl.tween(banner, 1, { at: voice.on(6, 'entropy') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(ent, [H_EQ, H_EQ, H_EQ, H_EQ], { at: voice.on(6, 'entropy'), dur: 0.9, ease: ease.move });
  const noRange = tl.channel('noRange', 0);
  tl.tween(noRange, 1, { at: voice.on(6, 'equal'), dur: 0.5, ease: ease.enter });
  const rk1 = tl.channel('rk1', 0);
  tl.tween(rk1, 1, { at: voice.on(6, 'assigns'), dur: 0.5, ease: ease.pop });
  tl.tween(noRange, 0, { at: voice.on(6, 'assigns') - 0.1, dur: 0.4, ease: ease.move });
  tl.set(adv, [1, 1, 1, 1], l6 + 0.5);
  tl.tween(grow, 1, { at: voice.on(6, 'strongest'), dur: 1.4, ease: ease.linear });
  tl.tween(arrowsA, 1, { at: voice.on(6, 'strongest'), dur: 0.2, ease: ease.linear });
  const allL = tl.channel('allL', 0);
  tl.tween(allL, 1, { at: voice.on(6, 'negative one'), dur: 0.5, ease: ease.enter });

  // line 7: a sharp model has little to move
  const l7 = voice.at(7);
  tl.tween(banner, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(allL, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(rk1, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(arrowsA, 0, { at: l7, dur: 0.4, ease: ease.move });
  tl.tween(ent, H, { at: l7, dur: 0.6, ease: ease.move });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: l7, dur: 1.0, ease: ease.move });
  const soft = tl.channel('soft', 0);
  tl.tween(soft, 1, { at: voice.on(7, 'mostly'), dur: 0.7, ease: ease.enter });
  const softMove = tl.channel('softMove', 0);
  tl.tween(softMove, 1, { at: voice.on(7, 'moves'), dur: 1.2, ease: ease.move });
  const sharp = tl.channel('sharp', 0);
  tl.tween(sharp, 1, { at: voice.on(7, 'very sharp'), dur: 0.8, ease: ease.enter });
  const sharpMove = tl.channel('sharpMove', 0);
  tl.tween(sharpMove, 1, { at: voice.on(7, 'heavily'), dur: 1.0, ease: ease.move });
  const postL = tl.channel('postL', 0);
  tl.tween(postL, 1, { at: voice.on(7, 'post-trained'), dur: 0.5, ease: ease.enter });
  const littleL = tl.channel('littleL', 0);
  tl.tween(littleL, 1, { at: voice.on(7, 'gain little') - 0.1, dur: 0.5, ease: ease.enter });

  // line 8: both from the model
  const l8 = voice.at(8);
  tl.tween(soft, 0, { at: l8, dur: 0.5, ease: ease.move });
  tl.tween(sharp, 0, { at: l8, dur: 0.5, ease: ease.move });
  tl.tween(postL, 0, { at: l8, dur: 0.5, ease: ease.move });
  tl.tween(littleL, 0, { at: l8, dur: 0.5, ease: ease.move });
  tl.tween(strip, 0, { at: l8 + 0.1, dur: 1.1, ease: ease.move });
  // back to the order they were picked in: o, d, k, b
  move(0, SLOT[0], l8 + 0.1, 1.2, 0);
  move(1, SLOT[1], l8 + 0.1, 1.2, 60);
  move(2, SLOT[2], l8 + 0.1, 1.2, -50);
  move(3, SLOT[3], l8 + 0.1, 1.2, 0);
  tl.tween(lpN, 1, { at: l8 + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(entOff, 1, { at: l8, dur: 0.5, ease: ease.move });
  const both = tl.channel('both', 0);
  tl.tween(both, 1, { at: voice.on(8, 'comes from'), dur: 0.5, ease: ease.enter });
  const picks = tl.channel('picks', 0);
  tl.tween(picks, 1, { at: voice.on(8, 'low sampled'), dur: 0.5, ease: ease.enter });
  tl.set(grow, 0, l8);
  tl.set(adv, ADV.map((a) => -a), l8 + 0.1);
  tl.tween(grow, 1, { at: voice.on(8, 'entropy') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(arrowsA, 1, { at: voice.on(8, 'entropy') - 0.1, dur: 0.2, ease: ease.linear });
  const sets = tl.channel('sets', 0);
  tl.tween(sets, 1, { at: voice.on(8, 'entropy'), dur: 0.5, ease: ease.enter });

  return {
    tl, life, xs, dips, ent, adv, grow, intro, where, how, entG, entN, entOff, entLbl, pass, lpN, axis, r0, r1, sums, formula, ruler,
    pulse, arrowsA, aside, dIn, chart, sampled, pushed, tail, pushD, noUp, flow, head, headL, sum100, banner, noRange, rk1,
    allL, strip, soft, softMove, sharp, sharpMove, postL, littleL, both, picks, sets,
  };
}
const scene = buildScene();

function SmallChart({ x0, vals, show, color, coralLast }: { x0: number; vals: number[]; show: number; color: string; coralLast: boolean }) {
  if (show <= 0.01) return null;
  const { base, ppx, w, gap } = SMALL;
  return (
    <g opacity={show}>
      <line x1={x0 - 10} y1={base} x2={x0 + 8 * w + 7 * gap + 10} y2={base} stroke={DIM} strokeWidth={2} opacity={0.6} />
      {vals.map((v, i) => {
        const h = Math.max(1.5, v * ppx * smooth(show));
        const last = i === vals.length - 1;
        return (
          <rect
            key={i}
            x={x0 + i * (w + gap)}
            y={base - h}
            width={w}
            height={h}
            rx={5}
            fill={last && coralLast ? CORAL : color}
            opacity={last && coralLast ? 1 : 0.9}
          />
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const ent = s.get(scene.ent);
  const adv = s.get(scene.adv);
  const grow = s.get(scene.grow);
  // arrows grow one after another, weakest push first
  const growOrder = [...adv.keys()].sort((a, b) => adv[a] - adv[b] || a - b);
  const growOf = (i: number) => smooth(stag(grow, growOrder.indexOf(i), 4, 1.2));
  const intro = s.get(scene.intro);
  const entG = s.get(scene.entG);
  const entN = s.get(scene.entN) * (1 - s.get(scene.entOff));
  const lpN = s.get(scene.lpN);
  const aside = s.get(scene.aside);
  const dIn = s.get(scene.dIn);
  const chart = s.get(scene.chart);
  const strip = s.get(scene.strip);
  const arrowsA = s.get(scene.arrowsA);
  const pulse = s.get(scene.pulse);
  const sweep = 60 + ((t * 110) % 1600) - 100;

  // the chart's numbers
  const tail = s.get(scene.tail);
  const head = s.get(scene.head);
  const vals = P0.map((v, i) => (i === 7 ? tail : i < 2 ? lerp(v, P1[i], head) : v));

  const cards = NAMES.map((n, i) => {
    let cx = s.get(scene.xs[i]);
    let cy = CY + s.get(scene.dips[i]);
    let k = 1;
    let op = smooth(stag(intro, i, 4, 1.5));
    cy -= (1 - smooth(stag(intro, i, 4, 1.5))) * 40;
    if (i === 1) {
      // d shrinks into its own bar: the sampled token, last in the chart
      const u = smooth(dIn);
      const bx = barX(7) + BWID / 2;
      const by = BASE - 40;
      cx = lerp(cx, bx, u);
      cy = lerp(cy, by, u);
      k = lerp(1, 0.35, u);
      op *= 1 - smooth(clamp01((dIn - 0.6) / 0.4));
    } else {
      const u = smooth(aside);
      cx += (cx < 640 ? -1 : 1) * 160 * u;
      op *= 1 - u;
    }
    // the strip at the top left (line 7)
    const su = smooth(strip);
    cx = lerp(cx, 110 + i * 74, su);
    cy = lerp(cy, 108, su);
    k = lerp(k, 0.42, su);
    return { cx, cy, k, op };
  });

  return (
    <g>
      <CastDefs id={ID} />
      <Motes pts={motes} t={t} />
      <Pool id={ID} cx={640} cy={CY + 60} rx={640} ry={260} opacity={1 - smooth(strip) * 0.6} />

      {/* where to learn */}
      {(() => {
        const u = s.get(scene.where);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <path d={`M${SLOT[0] - CW / 2},${TOP - 14} l0,-14 L${SLOT[3] + CW / 2},${TOP - 28} l0,14`} fill="none" stroke={CORAL} strokeWidth={2.5} opacity={0.8} />
            <Label x={640} y={TOP - 44} text="where to learn: the lowest fifth" size={32} color={SOFT} />
          </g>
        );
      })()}

      {/* the rank axis */}
      {(() => {
        const u = s.get(scene.axis);
        if (u <= 0.01) return null;
        const y = 122;
        return (
          <g opacity={clamp01(u * 2)}>
            <line x1={AX0} y1={y} x2={lerp(AX0, AX1, smooth(u))} y2={y} stroke={VIOLET} strokeWidth={3} opacity={0.8} />
            {[0, 1].map((e) => (
              <circle key={e} cx={rankX(e)} cy={y} r={6} fill={VIOLET} opacity={e === 0 || u > 0.95 ? 1 : 0} />
            ))}
            <Label x={rankX(0)} y={y - 16} text="rank 0" size={28} color={VIOLET} opacity={s.get(scene.r0)} />
            <Label x={rankX(1)} y={y - 16} text="rank 1" size={28} color={VIOLET} opacity={s.get(scene.r1)} />
            {[0, 3].map((i) => (
              <g key={i} opacity={s.get(scene.sums)}>
                <circle cx={rankX(RANKS[i])} cy={y} r={6} fill={VIOLET} />
                <Label x={rankX(RANKS[i])} y={y - 16} text={RANKS[i].toFixed(2)} size={28} color={VIOLET} />
              </g>
            ))}
          </g>
        );
      })()}

      {/* the cards */}
      {cards.map(({ cx, cy, k, op }, i) => {
        if (op <= 0.01) return null;
        const hv = ent[i];
        const numA = 1 - smooth(strip);
        return (
          <g key={i} transform={`translate(${cx} ${cy}) scale(${k})`} opacity={op}>
            <TokenCard
              id={ID}
              x={-CW / 2}
              y={-CH / 2}
              w={CW}
              h={CH}
              text={NAMES[i]}
              textSize={48}
              coral={1}
              glow={0.5 + (i === 1 ? 0.5 * Math.sin(Math.PI * clamp01(pulse * 2)) : 0)}
              ent={hv / 1.8}
              entGrow={entG}
              sheen={(sweep - (cx - CW / 2)) / CW}
            >
              <text x={0} y={-CH / 2 + 100} fontSize={32} fontFamily={ui} fontWeight={700} fill={SOFT} textAnchor="middle" opacity={lpN * numA}>
                {neg(LP[i])}
              </text>
              <text x={0} y={CH / 2 - 36} fontSize={28} fontFamily={ui} fontWeight={750} fill={VIOLET} textAnchor="middle" opacity={entN * numA}>
                {hv.toFixed(1)}
              </text>
            </TokenCard>
          </g>
        );
      })}

      {/* the pushes */}
      {arrowsA > 0.01 &&
        cards.map(({ cx, op }, i) => {
          const g = growOf(i);
          const len = adv[i] * PX * g;
          if (len < 3 || op <= 0.01) return null;
          const pul = i === 1 ? Math.sin(Math.PI * clamp01(pulse * 2)) : 0;
          return (
            <g key={i} opacity={arrowsA * op}>
              <PushArrow id={ID} x={cx} y={BOT + 6} len={len} width={30 + pul * 8} />
              <Label x={cx + 24} y={BOT + 6 + adv[i] * PX * 0.55 + 14} text={`−${adv[i].toFixed(2)}`} size={36} color={CORAL} anchor="start" weight={800} opacity={clamp01((g - 0.75) / 0.25)} />
            </g>
          );
        })}

      {/* labels under the cards */}
      <Label x={640} y={404} text="how hard to push: entropy" size={32} color={VIOLET} opacity={s.get(scene.how)} />
      {(() => {
        const u = s.get(scene.entLbl);
        const p = s.get(scene.pass);
        return (
          <g>
            <Label x={640} y={392} text="entropy = how undecided the model was" size={30} color={VIOLET} opacity={u} />
            {p > 0.01 && (
              <g opacity={p}>
                <path d={`M${SLOT[0] - CW / 2},${BOT + 12} l0,14 L${SLOT[3] + CW / 2},${BOT + 26} l0,-14`} fill="none" stroke={SOFT} strokeWidth={2} opacity={0.6} />
                <Label x={640} y={444} text="one pass gives both" size={30} color={SOFT} />
              </g>
            )}
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.sums);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={640} y={392} text="o: (0.6 − 0.3) ÷ (1.7 − 0.3) = 0.21" size={30} color={SOFT} />
            <Label x={640} y={438} text="b: (1.1 − 0.3) ÷ (1.7 − 0.3) = 0.57" size={30} color={SOFT} />
          </g>
        );
      })()}

      {/* the formula, and a ruler for the pushes */}
      <Label x={640} y={78} text="A = −0.5 − 0.5 × rank" size={42} color={SOFT} weight={800} opacity={s.get(scene.formula)} />
      {(() => {
        const u = s.get(scene.ruler);
        if (u <= 0.01) return null;
        const x = 74;
        return (
          <g opacity={u}>
            <line x1={x} y1={BOT + 6} x2={x} y2={BOT + 6 + PX} stroke={DIM} strokeWidth={2} opacity={0.7} />
            {[0.5, 1].map((v) => (
              <g key={v}>
                <line x1={x - 6} y1={BOT + 6 + v * PX} x2={x + 6} y2={BOT + 6 + v * PX} stroke={DIM} strokeWidth={2} />
                <Label x={x + 12} y={BOT + 14 + v * PX} text={`−${v.toFixed(1)}`} size={24} color={DIM} anchor="start" />
              </g>
            ))}
          </g>
        );
      })()}

      {/* line 4–5: d's next-token choices */}
      {chart > 0.01 && (
        <g>
          <line x1={BX0 - 20} y1={BASE} x2={barX(7) + BWID + 20} y2={BASE} stroke={DIM} strokeWidth={2} opacity={0.6 * chart} />
          {vals.map((v, i) => {
            const g = smooth(stag(chart, i, 8, 3));
            const h = Math.max(2, v * PPX * g);
            const last = i === 7;
            return (
              <g key={i} opacity={clamp01(g * 3)}>
                <rect x={barX(i)} y={BASE - h} width={BWID} height={h} rx={8} fill={last ? 'rgba(251,113,133,0.25)' : `url(#${ID}-bar)`} stroke={last ? CORAL : 'none'} strokeWidth={3} opacity={last ? 1 : 0.85} />
              </g>
            );
          })}
          <Label x={barX(7) + BWID / 2} y={BASE + 34} text="d" size={30} color={CORAL} weight={800} opacity={chart} />
          {(() => {
            const sm = s.get(scene.sampled);
            const pd = s.get(scene.pushD);
            const tailTop = BASE - vals[7] * PPX;
            const pushed = s.get(scene.pushed);
            const xr = barX(7) + BWID;
            return (
              <g>
                <Label x={xr} y={BASE - 128} text="the sampled token: 3%" size={32} color={CORAL} weight={750} anchor="end" opacity={sm * (1 - pushed)} />
                <Label x={xr} y={BASE - 128} text="pushed down: 3% → 1%" size={32} color={CORAL} weight={750} anchor="end" opacity={sm * pushed} />
                <PushArrow id={ID} x={barX(7) + BWID / 2} y={tailTop - 86} len={74 * pd} width={30} opacity={pd} />
              </g>
            );
          })()}
          {(() => {
            const u = s.get(scene.noUp);
            if (u <= 0.01) return null;
            const x = barX(6) + BWID / 2;
            const y = BASE - 4 * PPX - 46;
            return (
              <g opacity={u}>
                <path d={`M${x},${y - 18} l18,30 l-36,0 Z`} fill={GREEN} opacity={0.75} />
                <line x1={x - 28} y1={y + 22} x2={x + 28} y2={y - 28} stroke={CORAL} strokeWidth={5} strokeLinecap="round" />
              </g>
            );
          })()}
          {(() => {
            const f = s.get(scene.flow);
            if (f <= 0.01 || f >= 0.99) return null;
            // the probability taken from the tail travels to the two biggest bars
            const sx = barX(7) + BWID / 2;
            const sy = BASE - 12;
            return [0, 1].map((i) => {
              const ex = barX(i) + BWID / 2;
              const ey = BASE - P0[i] * PPX - 10;
              const u = smooth(f);
              const x = lerp(sx, ex, u);
              const y = lerp(sy, ey, u) - Math.sin(Math.PI * u) * 120;
              return <circle key={i} cx={x} cy={y} r={9} fill={BLUE_LIT} opacity={0.95} />;
            });
          })()}
          {(() => {
            const u = s.get(scene.headL);
            if (u <= 0.01) return null;
            return (
              <g opacity={u}>
                {[0, 1].map((i) => (
                  <Label key={i} x={barX(i) + BWID / 2} y={BASE - vals[i] * PPX - 18} text={`${P0[i]}% → ${P1[i]}%`} size={30} color={SOFT} weight={800} />
                ))}
              </g>
            );
          })()}
 <Label x={barX(4) + BWID / 2 + BGAP} y={BASE - 210} text="still adds up to 100%" size={30} color={SOFT} opacity={s.get(scene.sum100)} />
        </g>
      )}

      {/* line 6 */}
      <Label x={640} y={78} text="another example: all equal, 0.9" size={34} color={SOFT} weight={750} opacity={s.get(scene.banner)} />
      {(() => {
        const u = s.get(scene.noRange);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <circle cx={640} cy={122} r={7} fill={VIOLET} />
            <Label x={662} y={132} text="no range to rank" size={30} color={VIOLET} anchor="start" />
            <Label x={620} y={136} text="?" size={44} color={VIOLET} anchor="end" weight={800} />
          </g>
        );
      })()}
      <Label x={640} y={128} text="rank 1 for all" size={32} color={AMBER} weight={750} opacity={s.get(scene.rk1) * (1 - s.get(scene.allL))} />
      <Label x={640} y={128} text="rank 1 → −1.0 for all" size={32} color={AMBER} weight={750} opacity={s.get(scene.allL)} />

      {/* line 7: what can move, and what can't */}
      {(() => {
        const u = s.get(scene.soft);
        if (u <= 0.01) return null;
        const m = s.get(scene.softMove);
        const v = P0.map((p, i) => lerp(p, P1[i], m));
        return (
          <g>
            <SmallChart x0={SMALL.left} vals={v} show={u} color={BLUE_LIT} coralLast />
            <Label x={SMALL.left + 202} y={SMALL.base - 150} text="mostly moves probability" size={28} color={SOFT} opacity={u} />
            <Label x={SMALL.left + 202} y={SMALL.base - 114} text="the model already has" size={28} color={SOFT} opacity={u} />
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.sharp);
        if (u <= 0.01) return null;
        const m = s.get(scene.sharpMove);
        const v = SHARP0.map((p, i) => (i === 7 ? lerp(p, 0.07, m) : i === 0 ? p + 0.13 * m : p));
        return (
          <g>
            <SmallChart x0={SMALL.right} vals={v} show={u} color={BLUE_LIT} coralLast />
            <Label x={SMALL.right + 58} y={SMALL.base - 222} text="a sketch" size={24} color={DIM} anchor="start" opacity={u} />
          </g>
        );
      })()}
      <Label x={SMALL.right + 202} y={SMALL.base + 44} text="already sharp: little to move" size={30} color={SOFT} weight={700} opacity={s.get(scene.littleL)} />
      <Label x={1236} y={150} text="post-trained = already fine-tuned a lot" size={26} color={DIM} anchor="end" opacity={s.get(scene.postL)} />

      {/* line 8 */}
      <Label x={640} y={78} text="both come from the model itself" size={36} color={SOFT} weight={750} opacity={s.get(scene.both)} />
      {(() => {
        const u = s.get(scene.picks);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={640} y={128} text="low probability picks it" size={30} color={SOFT} />
          </g>
        );
      })()}
      <Label x={SLOT[2]} y={478} text="entropy sets the push" size={30} color={VIOLET} opacity={s.get(scene.sets)} />

      <ExampleBadge opacity={clamp01(intro * 3)} x={1236} y={72} />
    </g>
  );
}

export const vizScene = () => scene;
