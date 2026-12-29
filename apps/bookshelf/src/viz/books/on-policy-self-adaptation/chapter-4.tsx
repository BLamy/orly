// The Lowest Fifth, chapter 4: the training loop as one ring, with the batch riding round it.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  BLUE,
  BLUE_LIT,
  CORAL,
  CastDefs,
  DIM,
  ExampleBadge,
  GREEN,
  Label,
  Motes,
  PushArrow,
  SOFT,
  VIOLET,
  clamp01,
  lerp,
  makeMotes,
  mix,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'on-policy-self-adaptation-4';

// ── the batch from chapters 2 and 3 (made-up values) ───────────────────────
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'q', 'r', 's', 't', 'u'];
const LP = [-0.8, -2.7, -1.2, -3.8, -1.6, -2.1, -0.5, -2.7, -1.9, -0.9, -3.2, -1.1, -2.4, -0.7, -4.2, -1.4, -2.0, -0.6, -1.7, -2.2];
const PUSH: Record<string, number> = { o: 0.61, d: 1.0, k: 0.5, b: 0.79 };
const rand = mulberry32(404);
const ENT = LETTERS.map((L) => ({ o: 0.6, d: 1.7, k: 0.3, b: 1.1 } as Record<string, number>)[L] ?? 0.2 + rand() * 1.3);
const NEXT = LETTERS.map(() => Math.exp(-0.15 - rand() * 2.6)); // the next batch's bars
// the next batch's four least likely tokens, and pushes of four lengths (an example)
const SEL2 = NEXT.map((v, j) => ({ v, j })).sort((a, b) => a.v - b.v).slice(0, 4).map((e) => e.j);
const PUSH2 = [0.7, 0.55, 0.92, 0.64];

// ── the ring ───────────────────────────────────────────────────────────────
const CX = 640;
const CY = 296;
const RX = 440;
const RY = 184;
const ringAt = (deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [CX + RX * Math.cos(a), CY + RY * Math.sin(a)];
};
const STATIONS = [
  { name: 'write answers', deg: 225, color: BLUE_LIT },
  { name: 'measure', deg: 315, color: VIOLET },
  { name: 'select + push', deg: 405, color: CORAL },
  { name: 'update', deg: 495, color: '#5eead4' },
];
const ELLIPSE = `M${CX - RX},${CY} a${RX},${RY} 0 1,0 ${2 * RX},0 a${RX},${RY} 0 1,0 ${-2 * RX},0`;

// ── the grid ───────────────────────────────────────────────────────────────
const GW = 42;
const GH = 76;
const GG = 7;
const GX0 = CX - (10 * GW + 9 * GG) / 2;
const GROW = [182, 306];
const APX = 46; // arrow length for a push of 1.0
const gridXY = (j: number): [number, number] => [GX0 + (j % 10) * (GW + GG), GROW[j < 10 ? 0 : 1]];

const motes = makeMotes(mulberry32(74), 30);

// ── the paper's results, Avg@32, Qwen3-1.7B ────────────────────────────────
const RESULTS = [
  { name: 'AIME24', a: 13.44, b: 48.85 },
  { name: 'AIME25', a: 9.69, b: 35.31 },
  { name: 'HMMT25', a: 5.73, b: 23.33 },
];
const RBASE = 440;
const RPX = 5.4; // px per point

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  // the ring's flow: steady, slower while the ring rests in the corner, quicker on the last lap
  const flow = tl.channel('flow', 0);
  const l5 = voice.at(5);
  const l8 = voice.at(8);
  tl.tween(flow, l5 * 30, { at: 0, dur: l5, ease: ease.linear });
  tl.tween(flow, l5 * 30 + (l8 - l5) * 10, { at: l5, dur: l8 - l5, ease: ease.linear });
  tl.tween(flow, l5 * 30 + (l8 - l5) * 10 + (D - l8) * 45, { at: l8, dur: D - l8, ease: ease.linear });

  // line 0: the batch, the ring, the loss step
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: 0.05, dur: 1.2, ease: ease.linear });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: 0.3, dur: 1.6, ease: ease.draw });
  const st = tl.channel('st', 0);
  tl.tween(st, 1, { at: voice.on(0, 'On-Policy'), dur: 1.6, ease: ease.linear });
  const slime = tl.channel('slime', 0);
  tl.tween(slime, 1, { at: voice.on(0, 'Slime'), dur: 0.5, ease: ease.enter });
  const loss = tl.channel('loss', 0);
  tl.tween(loss, 1, { at: voice.on(0, 'joins'), dur: 0.6, ease: ease.pop });
  const lossL = tl.channel('lossL', 0);
  tl.tween(lossL, 1, { at: voice.on(0, 'response-token loss'), dur: 0.5, ease: ease.enter });
  const mk = tl.channel('mk', 1.5);

  // line 1: measure
  tl.tween(slime, 0, { at: voice.at(1) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(lossL, 0, { at: voice.at(1) + 1.0, dur: 0.4, ease: ease.move });
  tl.tween(loss, 0, { at: voice.at(1) + 1.0, dur: 0.4, ease: ease.move });
  const actor = tl.channel('actor', 0);
  tl.tween(actor, 1, { at: voice.on(1, 'actor'), dur: 0.5, ease: ease.enter });
  tl.tween(mk, 1, { at: voice.at(1), dur: 0.8, ease: ease.move });
  const scan = tl.channel('scan', 1);
  tl.set(scan, 0, voice.on(1, 'recomputes') - 0.01);
  tl.tween(scan, 1, { at: voice.on(1, 'recomputes'), dur: 2.0, ease: ease.linear });
  const entG = tl.channel('entG', 0);
  tl.tween(entG, 1, { at: voice.on(1, 'actor entropy'), dur: 0.8, ease: ease.linear });
  const both = tl.channel('both', 0);
  tl.tween(actor, 0, { at: voice.on(1, 'entropy mode') - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(both, 1, { at: voice.on(1, 'entropy mode'), dur: 0.5, ease: ease.enter });

  // line 2: split across GPUs, gathered back
  tl.tween(both, 0, { at: voice.on(2, 'context') - 0.3, dur: 0.3, ease: ease.move });
  const cp = tl.channel('cp', 0);
  tl.tween(cp, 1, { at: voice.on(2, 'context'), dur: 0.5, ease: ease.enter });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(2, 'context') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(split, 0, { at: voice.on(2, 'gathered'), dur: 0.9, ease: ease.move });
  const gath = tl.channel('gath', 0);
  tl.tween(gath, 1, { at: voice.on(2, 'gathered'), dur: 0.5, ease: ease.enter });
  tl.tween(cp, 0, { at: voice.on(2, 'gathered') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(mk, 2, { at: voice.on(2, 'selection'), dur: 0.8, ease: ease.move });

  // line 3: advantages and mask, and who cuts which
  const l3 = voice.at(3);
  tl.tween(gath, 0, { at: l3 + 0.2, dur: 0.4, ease: ease.move });
  const glowSel = tl.channel('glowSel', 0);
  tl.tween(glowSel, 1, { at: voice.on(3, 'selector'), dur: 0.5, ease: ease.enter });
  const shift = tl.channel('shift', 0);
  tl.tween(shift, 1, { at: voice.on(3, 'writes'), dur: 0.8, ease: ease.move });
  const sheetA = tl.channel('sheetA', 0);
  tl.tween(sheetA, 1, { at: voice.on(3, 'advantages'), dur: 0.7, ease: ease.move });
  const sheetB = tl.channel('sheetB', 0);
  tl.tween(sheetB, 1, { at: voice.on(3, 'new loss mask'), dur: 0.7, ease: ease.move });
  const cutA = tl.channel('cutA', 0);
  tl.tween(cutA, 1, { at: voice.on(3, 'slices'), dur: 0.8, ease: ease.move });
  const cutAL = tl.channel('cutAL', 0);
  tl.tween(cutAL, 1, { at: voice.on(3, 'slices') + 0.3, dur: 0.5, ease: ease.enter });
  const cutB = tl.channel('cutB', 0);
  tl.tween(cutB, 1, { at: voice.on(3, 'standard reducer'), dur: 1.0, ease: ease.move });

  // line 4: only four count; the update; the next batch
  const l4 = voice.at(4);
  tl.tween(sheetA, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(sheetB, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(cutAL, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(shift, 0, { at: l4 + 0.1, dur: 0.8, ease: ease.move });
  const dimRest = tl.channel('dimRest', 0);
  tl.tween(dimRest, 1, { at: voice.on(4, 'Only selected'), dur: 0.7, ease: ease.move });
  const fourL = tl.channel('fourL', 0);
  tl.tween(fourL, 1, { at: voice.on(4, 'selected cells'), dur: 0.5, ease: ease.enter });
  const toUpd = tl.channel('toUpd', 0);
  tl.tween(toUpd, 1, { at: voice.on(4, 'actor update'), dur: 1.0, ease: ease.move });
  tl.tween(mk, 3, { at: voice.on(4, 'actor update'), dur: 0.9, ease: ease.move });
  const upd = tl.channel('upd', 0);
  tl.tween(upd, 1, { at: voice.on(4, 'update') + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(mk, 4, { at: voice.on(4, 'generates'), dur: 1.0, ease: ease.move });
  const fresh = tl.channel('fresh', 0);
  tl.tween(fresh, 1, { at: voice.on(4, 'next rollout'), dur: 0.9, ease: ease.linear });
  tl.tween(fourL, 0, { at: voice.on(4, 'next rollout') - 0.2, dur: 0.4, ease: ease.move });
  const nextL = tl.channel('nextL', 0);
  tl.tween(nextL, 1, { at: voice.on(4, 'next rollout'), dur: 0.5, ease: ease.enter });

  // line 5: the ring rests in the corner; what was tested
  tl.tween(nextL, 0, { at: l5 + 0.6, dur: 0.5, ease: ease.move });
  const corner = tl.channel('corner', 0);
  tl.tween(corner, 1, { at: l5 + 0.6, dur: 1.2, ease: ease.move });
  const size = tl.channel('size', 0);
  tl.tween(size, 1, { at: voice.on(5, 'tests used'), dur: 0.5, ease: ease.enter });
  const tested = tl.channel('tested', 0);
  tl.tween(tested, 1, { at: voice.on(5, 'models up to'), dur: 1.2, ease: ease.move });
  const nineB = tl.channel('nineB', 0);
  tl.tween(nineB, 1, { at: voice.on(5, 'nine billion'), dur: 0.5, ease: ease.pop });
  const unclear = tl.channel('unclear', 0);
  tl.tween(unclear, 1, { at: voice.on(5, 'unclear'), dur: 1.0, ease: ease.move });
  const bigger = tl.channel('bigger', 0);
  tl.tween(bigger, 1, { at: voice.on(5, 'bigger'), dur: 0.5, ease: ease.enter });
  const moe = tl.channel('moe', 0);
  tl.tween(moe, 1, { at: voice.on(5, 'mixture-of-experts'), dur: 0.5, ease: ease.enter });

  // line 6: the paper's gains
  const l6 = voice.at(6);
  tl.tween(size, 0, { at: l6, dur: 0.6, ease: ease.move });
  const head = tl.channel('head', 0);
  tl.tween(head, 1, { at: voice.on(6, 'one-point-seven'), dur: 0.6, ease: ease.enter });
  const gains = tl.channel('gains', 0);
  tl.tween(gains, 1, { at: voice.on(6, 'large gains'), dur: 2.8, ease: ease.linear });

  // line 7: what the cleanup checked
  const l7 = voice.at(7);
  tl.tween(gains, 0, { at: l7, dur: 0.6, ease: ease.move });
  tl.tween(head, 0, { at: l7, dur: 0.6, ease: ease.move });
  const ck1 = tl.channel('ck1', 0);
  tl.tween(ck1, 1, { at: voice.on(7, 'validates'), dur: 0.6, ease: ease.pop });
  const ck2 = tl.channel('ck2', 0);
  tl.tween(ck2, 1, { at: voice.on(7, 'launchers'), dur: 0.6, ease: ease.pop });
  const ck3 = tl.channel('ck3', 0);
  tl.tween(ck3, 1, { at: voice.on(7, 'does not claim'), dur: 0.6, ease: ease.pop });

  // line 8: the whole loop, once more
  tl.tween(ck1, 0, { at: l8 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(ck2, 0, { at: l8 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(ck3, 0, { at: l8 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(corner, 0, { at: l8 - 0.2, dur: 1.1, ease: ease.move });
  const roll = tl.channel('roll', 0);
  tl.tween(roll, 1, { at: voice.on(8, 'Roll out'), dur: 0.8, ease: ease.enter });
  tl.tween(mk, 5, { at: voice.on(8, 'measure'), dur: 0.7, ease: ease.move });
  const meas2 = tl.channel('meas2', 0);
  tl.tween(meas2, 1, { at: voice.on(8, 'measure'), dur: 1.0, ease: ease.linear });
  tl.tween(mk, 6, { at: voice.on(8, 'select'), dur: 0.7, ease: ease.move });
  const sel2 = tl.channel('sel2', 0);
  tl.tween(sel2, 1, { at: voice.on(8, 'lowest fifth'), dur: 0.7, ease: ease.move });
  const push2 = tl.channel('push2', 0);
  tl.tween(push2, 1, { at: voice.on(8, 'entropy-ranked'), dur: 1.0, ease: ease.move });
  tl.tween(mk, 7, { at: voice.on(8, 'update'), dur: 0.7, ease: ease.move });
  const upd2 = tl.channel('upd2', 0);
  tl.tween(upd2, 1, { at: voice.on(8, 'update'), dur: 0.6, ease: ease.move });
  tl.tween(mk, 8, { at: voice.on(8, 'repeat'), dur: 0.9, ease: ease.move });
  const free = tl.channel('free', 0);
  tl.tween(free, 1, { at: voice.on(8, 'repeat'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, flow, grid, ring, st, slime, loss, lossL, mk, actor, scan, entG, both, cp, split, gath, glowSel, shift,
    sheetA, sheetB, cutA, cutAL, cutB, dimRest, fourL, toUpd, upd, fresh, nextL, corner, size, tested, nineB, unclear,
    bigger, moe, head, gains, ck1, ck2, ck3, roll, meas2, sel2, push2, upd2, free,
  };
}
const scene = buildScene();

/** One token of the batch, small: a glass card with its likelihood bar and entropy strip. */
function GridCard({
  x, y, bar, barU, ent, entU, sel, dim, letter, show,
}: { x: number; y: number; bar: number; barU: number; ent: number; entU: number; sel: number; dim: number; letter?: string; show: number }) {
  if (show <= 0.01) return null;
  const top = y + (letter ? 30 : 10);
  const bot = y + GH - 16;
  const bh = (bot - top) * bar * barU;
  return (
    <g opacity={smooth(show)}>
      {sel > 0.01 && <rect x={x - 6} y={y - 6} width={GW + 12} height={GH + 12} rx={12} fill={`url(#${ID}-coralpool)`} opacity={sel} />}
      <rect x={x} y={y} width={GW} height={GH} rx={7} fill={`url(#${ID}-card)`} />
      <rect x={x + 0.75} y={y + 0.75} width={GW - 1.5} height={GH - 1.5} rx={7} fill="none" stroke={mix(BLUE_LIT, CORAL, sel)} strokeWidth={1.2 + sel * 2} opacity={0.9} />
      <rect x={x + 9} y={top} width={GW - 18} height={bot - top} rx={3} fill="#06182c" opacity={0.55} />
      {bh > 0.5 && <rect x={x + 9} y={bot - bh} width={GW - 18} height={Math.max(1.5, bh)} rx={3} fill={`url(#${ID}-bar)`} />}
      {entU > 0.01 && <rect x={x + 5} y={y + GH - 11} width={Math.max(3, (GW - 10) * clamp01(ent / 1.8) * entU)} height={6} rx={3} fill={VIOLET} />}
      {letter && (
        <text x={x + GW / 2} y={y + 24} fontSize={24} fontFamily={ui} fontWeight={800} fill={SOFT} textAnchor="middle">
          {letter}
        </text>
      )}
      {dim > 0.01 && <rect x={x} y={y} width={GW} height={GH} rx={7} fill="#050912" opacity={dim * 0.8} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const flow = s.get(scene.flow);
  const ring = s.get(scene.ring);
  const stU = s.get(scene.st);
  const corner = smooth(s.get(scene.corner));
  const labA = 1 - corner; // labels inside the ring only when it is big
  const mk = s.get(scene.mk);
  const split = smooth(s.get(scene.split));
  const shift = smooth(s.get(scene.shift));
  const scan = s.get(scene.scan);
  const entG = s.get(scene.entG);
  const dimRest = s.get(scene.dimRest);
  const fresh = s.get(scene.fresh);
  const roll = s.get(scene.roll);
  const meas2 = s.get(scene.meas2);
  const sel2 = s.get(scene.sel2);
  const push2 = s.get(scene.push2);
  const glowSel = s.get(scene.glowSel);
  const upd = s.get(scene.upd);
  const upd2 = s.get(scene.upd2);

  // the ring rests small in the top-left corner during lines 5 to 7
  const rk = lerp(1, 0.3, corner);
  const rx = lerp(0, 175 - CX * 0.3, corner);
  const ry = lerp(0, 118 - CY * 0.3, corner);
  const ringT = `translate(${rx} ${ry}) scale(${rk})`;

  // which batch is on the grid: the first, or (from the next rollout) the second
  const second = fresh > 0.01;
  const gridShow = s.get(scene.grid);

  const [mx, my] = ringAt(225 + 90 * mk);
  const updCol = mix('#2dd4bf', '#a7f3d0', clamp01(upd * 0.5 + upd2 * 0.5));

  return (
    <g>
      <CastDefs id={ID} />
      <Motes pts={motes} t={t} />

      <g transform={ringT}>
        {/* the ring */}
        <ellipse cx={CX} cy={CY} rx={RX + 40} ry={RY + 40} fill={`url(#${ID}-pool)`} opacity={0.8} />
        <path d={ELLIPSE} fill="none" stroke={BLUE} strokeWidth={16} opacity={0.22 * ring} />
        <path d={ELLIPSE} fill="none" stroke={BLUE_LIT} strokeWidth={3} pathLength={1} strokeDasharray={`${smooth(ring)} 1`} opacity={0.75} />
        {ring > 0.99 && (
          <path d={ELLIPSE} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="4 26" strokeDashoffset={-flow} opacity={0.5} strokeLinecap="round" />
        )}
        {/* the batch marker riding round */}
        {stU > 0.5 && (
          <g>
            <circle cx={mx} cy={my} r={16} fill={SOFT} opacity={0.15} />
            <circle cx={mx} cy={my} r={7} fill={SOFT} />
          </g>
        )}
        {/* stations */}
        {STATIONS.map((stn, i) => {
          const u = smooth(stag(stU, i, 4, 1));
          if (u <= 0.01) return null;
          const [x, y] = ringAt(stn.deg);
          const col = i === 3 ? updCol : stn.color;
          const lit = i === 2 ? glowSel : 0;
          const above = y < CY;
          return (
            <g key={i} opacity={u}>
              <circle cx={x} cy={y} r={34 + lit * 6} fill={col} opacity={0.16 + lit * 0.2} />
              <circle cx={x} cy={y} r={20} fill="#0b1626" stroke={col} strokeWidth={4} />
              <circle cx={x} cy={y} r={8} fill={col} />
              <Label x={x} y={above ? y - 46 : y + 62} text={stn.name} size={30} color={col} weight={750} opacity={labA} />
            </g>
          );
        })}
        {/* the loss step, between measure and select + push */}
        {(() => {
          const u = s.get(scene.loss);
          if (u <= 0.01) return null;
          const [x, y] = ringAt(0);
          return (
            <g opacity={clamp01(u)}>
              <rect x={-13} y={-13} width={26} height={26} fill={AMBER} transform={`translate(${x} ${y}) rotate(45) scale(${lerp(0.4, 1, clamp01(u))})`} />
              <Label x={x - 30} y={y + 10} text="the loss step" size={28} color={AMBER} anchor="end" opacity={s.get(scene.lossL) * labA} />
            </g>
          );
        })()}

        {/* the GPU boxes (context parallelism) */}
        {split > 0.01 && (
          <g opacity={split}>
            {[0, 1].map((h) => {
              const x0 = GX0 + h * 5 * (GW + GG) + (h ? 1 : -1) * 30 - 8;
              const w = 5 * (GW + GG) - GG + 16;
              return (
                <g key={h}>
                  <rect x={x0} y={GROW[0] - 20} width={w} height={GROW[1] + GH + 24 - GROW[0] + 20} rx={16} fill="rgba(148,163,184,0.06)" stroke={DIM} strokeWidth={2} strokeDasharray="8 6" />
                  <Label x={x0 + w / 2} y={GROW[0] - 32} text={`GPU ${h + 1}`} size={28} color={SOFT} weight={750} />
                </g>
              );
            })}
          </g>
        )}

        {/* the grid */}
        <g transform={`translate(${-120 * shift} 0) translate(${CX} ${CY}) scale(${lerp(1, 0.76, shift)}) translate(${-CX} ${-CY})`}>
        {gridShow > 0.01 &&
          LETTERS.map((L, j) => {
            const [gx0, gy] = gridXY(j);
            const half = j % 10 < 5 ? -1 : 1;
            const gx = gx0 + half * 30 * split;
            const isSel = PUSH[L] !== undefined;
            const show = stag(gridShow, j, 20, 4);
            const col = j % 10;
            // the first batch: measured, re-measured by the scan, pushed
            const barU1 = clamp01((scan * 14 - col) / 2);
            const lit1 = isSel ? 1 : 0;
            const toU = smooth(s.get(scene.toUpd));
            if (!second) {
              const push = isSel ? PUSH[L] : 0;
              return (
                <g key={L}>
                  <GridCard x={gx} y={gy} bar={Math.exp(LP[j])} barU={barU1} ent={ENT[j]} entU={entG} sel={lit1 * (0.7 + 0.3 * glowSel)} dim={isSel ? 0 : dimRest} letter={isSel ? L : undefined} show={show} />
                  {isSel && <PushArrow id={ID} x={gx + GW / 2} y={gy + GH + 3} len={push * APX} width={16} opacity={show * (1 - toU)} />}
                </g>
              );
            }
            // the next batch: written fresh, then measured, selected and pushed in line 8
            const s2 = SEL2.indexOf(j);
            const showN = (roll > 0.01 ? stag(roll, j, 20, 4) : stag(fresh, j, 20, 4)) * labA;
            const barU2 = clamp01((meas2 * 14 - col) / 2);
            const selU = s2 >= 0 ? smooth(sel2) : 0;
            const out1 = show * (1 - stag(fresh, j, 20, 4)) * labA;
            return (
              <g key={L}>
                {out1 > 0.01 && <GridCard x={gx} y={gy} bar={Math.exp(LP[j])} barU={1} ent={ENT[j]} entU={1} sel={lit1} dim={isSel ? 0 : dimRest} letter={isSel ? L : undefined} show={out1} />}
                <GridCard x={gx} y={gy} bar={NEXT[j]} barU={barU2} ent={ENT[(j * 7) % 20]} entU={meas2} sel={selU} dim={s2 >= 0 ? 0 : smooth(sel2) * 0.5} show={showN} />
                {s2 >= 0 && <PushArrow id={ID} x={gx + GW / 2} y={gy + GH + 3} len={PUSH2[s2] * APX * smooth(push2)} width={16} opacity={showN} />}
              </g>
            );
          })}

        </g>

        {/* the push slides into the update station */}
        {(() => {
          const u = s.get(scene.toUpd);
          if (u <= 0.01 || u >= 0.99) return null;
          const [ux, uy] = ringAt(495);
          return LETTERS.map((L, j) => {
            if (PUSH[L] === undefined) return null;
            const [gx, gy] = gridXY(j);
            const sx = gx + GW / 2;
            const sy = gy + GH;
            const v = smooth(u);
            return <circle key={L} cx={lerp(sx, ux, v)} cy={lerp(sy, uy, v)} r={8} fill={CORAL} opacity={0.95} />;
          });
        })()}

        {/* line 3: the two sheets */}
        {(() => {
          const a = s.get(scene.sheetA);
          const b = s.get(scene.sheetB);
          if (a <= 0.01 && b <= 0.01) return null;
          const cw = 26;
          const chh = 28;
          const x0 = 762;
          const cut = smooth(s.get(scene.cutA));
          const cb = s.get(scene.cutB);
          const sheet = (y0: number, kind: 'adv' | 'mask', u: number) => (
            <g opacity={smooth(u)} transform={`translate(${(1 - smooth(u)) * -120} 0)`}>
              {LETTERS.map((L, j) => {
                const c = j % 10;
                const r = j < 10 ? 0 : 1;
                const gap = kind === 'adv' && c >= 5 ? cut * 22 : 0;
                const x = x0 + c * cw + gap;
                const y = y0 + r * chh;
                const on = PUSH[L] !== undefined;
                return (
                  <g key={L}>
                    <rect x={x} y={y} width={cw - 3} height={chh - 3} rx={3} fill={on ? (kind === 'adv' ? 'rgba(251,113,133,0.25)' : CORAL) : 'rgba(148,163,184,0.12)'} stroke={on ? CORAL : 'rgba(148,163,184,0.35)'} strokeWidth={1} />
                    {on && kind === 'adv' && <path d={`M${x + 11.5},${y + 5} l0,10 l-5,0 l5,7 l5,-7 l-5,0`} fill="none" stroke={CORAL} strokeWidth={2.2} />}
                  </g>
                );
              })}
            </g>
          );
          return (
            <g>
              {sheet(230, 'adv', a)}
              {sheet(330, 'mask', b)}
              <Label x={x0} y={218} text="advantages" size={28} color={CORAL} anchor="start" opacity={a * (1 - s.get(scene.cutAL))} />
              <Label x={x0} y={218} text="cut by the selector" size={28} color={CORAL} anchor="start" opacity={s.get(scene.cutAL)} />
              <Label x={x0} y={318} text="new loss mask" size={28} color={SOFT} anchor="start" opacity={b * (1 - smooth(cb))} />
              {cb > 0.01 && (
                <g opacity={smooth(cb)}>
                  <line x1={x0 + 5 * cw - 1.5} y1={326} x2={x0 + 5 * cw - 1.5} y2={330 + 2 * chh + 6} stroke={SOFT} strokeWidth={2} strokeDasharray="4 4" />
                  <Label x={x0 + 5 * cw} y={318} text="cut later, by the reducer" size={26} color={SOFT} />
                </g>
              )}
            </g>
          );
        })()}
      </g>

      {/* ── stage labels ── */}
      <Label x={640} y={72} text="Slime = the training framework" size={30} color={SOFT} opacity={s.get(scene.slime)} />
      <Label x={640} y={72} text="actor = the model being trained" size={30} color={SOFT} opacity={s.get(scene.actor)} />
      <Label x={640} y={72} text="log probability + entropy, for every token" size={30} color={VIOLET} opacity={s.get(scene.both) * labA} />
      <Label x={640} y={72} text="an example: split across GPUs" size={30} color={SOFT} opacity={s.get(scene.cp)} />
      <Label x={640} y={72} text="gathered back into one" size={30} color={SOFT} opacity={s.get(scene.gath)} />
      <Label x={640} y={72} text="only 4 of 20 cards count" size={30} color={CORAL} weight={750} opacity={s.get(scene.fourL)} />
      <Label x={640} y={72} text="new model writes the next batch" size={30} color={'#5eead4'} weight={700} opacity={s.get(scene.nextL)} />

      {/* line 5: what was tested */}
      {(() => {
        const u = s.get(scene.size);
        if (u <= 0.01) return null;
        const y = 330;
        const x0 = 160;
        const x9 = 560;
        const x1 = 1120;
        const te = smooth(s.get(scene.tested));
        const un = smooth(s.get(scene.unclear));
        return (
          <g opacity={u}>
            <Label x={x0} y={y - 40} text="model size" size={26} color={DIM} anchor="start" />
            <rect x={x0} y={y - 16} width={(x9 - x0) * te} height={32} rx={16} fill={GREEN} opacity={0.9} />
            {un > 0.01 && (
              <rect x={x9 + 8} y={y - 16} width={(x1 - x9 - 8) * un} height={32} rx={16} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="10 8" />
            )}
            <Label x={x9} y={y - 46} text="9B" size={84} color={GREEN} weight={800} anchor="end" opacity={s.get(scene.nineB)} />
            <Label x={(x0 + x9) / 2} y={y + 62} text="tested: up to 9B" size={30} color={GREEN} opacity={s.get(scene.nineB)} />
            <Label x={(x9 + x1) / 2} y={y - 36} text="?" size={110} color={DIM} weight={800} opacity={un} />
            <Label x={(x9 + x1) / 2} y={y + 62} text="? bigger models" size={30} color={SOFT} opacity={s.get(scene.bigger)} />
            <Label x={(x9 + x1) / 2} y={y + 104} text="? mixture-of-experts" size={30} color={SOFT} opacity={s.get(scene.moe)} />
          </g>
        );
      })()}

      {/* line 6: the paper's gains */}
      {(() => {
        const h = s.get(scene.head);
        const g = s.get(scene.gains);
        if (h <= 0.01 && g <= 0.01) return null;
        return (
          <g>
            <g opacity={h}>
              <Label x={720} y={78} text="Qwen3-1.7B, average score over 32 tries" size={30} color={SOFT} weight={700} />
              <Label x={720} y={114} text="the paper's numbers, not rerun here" size={24} color={DIM} />
            </g>
            {g > 0.01 &&
              RESULTS.map((r, i) => {
                const u = stag(g, i, 3, 0.6);
                if (u <= 0.01) return null;
                const cx = 420 + i * 300;
                const ua = smooth(clamp01(u * 2.5));
                const ub = smooth(clamp01(u * 2.5 - 1));
                const ha = r.a * RPX * ua;
                const hb = lerp(r.a, r.b, ub) * RPX;
                return (
                  <g key={i} opacity={g < 1 && i === 0 && g < 0.05 ? 0 : 1}>
                    <rect x={cx - 92} y={RBASE - ha} width={84} height={ha} rx={8} fill="#64748b" />
                    {ub > 0.01 && <rect x={cx + 8} y={RBASE - hb} width={84} height={hb} rx={8} fill={`url(#${ID}-card)`} stroke={BLUE_LIT} strokeWidth={2} />}
                    <Label x={cx - 50} y={RBASE - ha - 14} text={r.a.toFixed(2)} size={28} color={DIM} weight={700} opacity={ua} />
                    <Label x={cx + 50} y={RBASE - hb - 14} text={r.b.toFixed(2)} size={40} color={BLUE_LIT} weight={800} opacity={ub} />
                    <Label x={cx} y={RBASE + 40} text={r.name} size={30} color={SOFT} weight={750} opacity={ua} />
                    {i === 0 && (
                      <g>
                        <text x={cx - 50} y={RBASE - 14} fontSize={20} fontFamily={ui} fontWeight={700} fill="#0b1220" textAnchor="middle" opacity={ua}>
                          before
                        </text>
                        <text x={cx + 50} y={RBASE - 14} fontSize={20} fontFamily={ui} fontWeight={700} fill={SOFT} textAnchor="middle" opacity={ub}>
                          after
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            <line x1={240} y1={RBASE} x2={1160} y2={RBASE} stroke={DIM} strokeWidth={2} opacity={0.6 * g} />
          </g>
        );
      })()}

      {/* line 7: what was checked, and what was not */}
      {(() => {
        const items = [
          { u: s.get(scene.ck1), ok: true, a: 'selector:', b: 'tests on a CPU', y: 230 },
          { u: s.get(scene.ck2), ok: true, a: 'launch scripts:', b: 'syntax checks, dry runs', y: 340 },
          { u: s.get(scene.ck3), ok: false, a: 'full GPU training:', b: 'not repeated', y: 450 },
        ];
        return items.map((it, i) => {
          if (it.u <= 0.01) return null;
          const col = it.ok ? GREEN : AMBER;
          const x = 330;
          const sc = lerp(1.4, 1, clamp01(it.u));
          return (
            <g key={i} opacity={clamp01(it.u)}>
              <g transform={`translate(${x} ${it.y - 12}) scale(${sc})`}>
                <circle r={32} fill={col} opacity={0.16} />
                <circle r={32} fill="none" stroke={col} strokeWidth={3} />
                {it.ok ? (
                  <path d="M-14,0 L-4,11 L15,-11" fill="none" stroke={col} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path d="M-11,-11 L11,11 M11,-11 L-11,11" fill="none" stroke={col} strokeWidth={6} strokeLinecap="round" />
                )}
              </g>
              <text x={x + 60} y={it.y} fontSize={34} fontFamily={ui} fontWeight={750} fill={col}>
                {it.a}
                <tspan fill={SOFT} fontWeight={600} dx={12}>
                  {it.b}
                </tspan>
              </text>
            </g>
          );
        });
      })()}

      {/* line 8 */}
      <Label x={640} y={72} text="roll out = write answers" size={30} color={BLUE_LIT} opacity={roll * (1 - s.get(scene.free))} />
      <Label x={640} y={72} text="teacher-free · reward-free · reference-free" size={30} color={SOFT} weight={750} opacity={s.get(scene.free)} />

      <ExampleBadge opacity={clamp01(gridShow * 3) * labA} x={1236} y={72} />
    </g>
  );
}

export const vizScene = () => scene;
