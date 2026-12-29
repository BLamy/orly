// Proving Training Data, chapter 3: a purple candidate cloud faces a teal proxy cloud; kernel threads inside and
// across them add up to the gap (MMD), and the gap shrinks as the candidate moves toward the proxy.
import { CAMERA_HOME, Camera, MathLabel, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { CastDefs, Dust, FONT, Label, P, clamp01, lerp, makeCloud } from './cast';
import type { Dot } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'dataprep-bench-3';

// ---------------------------------------------------------------- the clouds (a sketch, not data)
const C = { x: 360, y: 360 };
const Q = { x: 920, y: 360 };
const CAND: Dot[] = makeCloud(42, 110, 300, 190);
const PROX: Dot[] = makeCloud(7, 110, 290, 185);
const MOVE = 330; // how far the candidate drifts toward the proxy
const SIG = 90; // kernel width in stage pixels for the picture
const kern = (d2: number) => Math.exp(-d2 / (2 * SIG * SIG));

// the real biased MMD of the drawn clouds, as the candidate moves right by dx
const SUB = 60;
function mmd2(dx: number): number {
  let xx = 0;
  let yy = 0;
  let xy = 0;
  for (let i = 0; i < SUB; i++)
    for (let j = 0; j < SUB; j++) {
      const a = CAND[i];
      const b = CAND[j];
      xx += kern((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
      const p = PROX[i];
      const q = PROX[j];
      yy += kern((p.x - q.x) ** 2 + (p.y - q.y) ** 2);
      const ax = C.x + dx + a.x;
      const qx = Q.x + q.x;
      xy += kern((ax - qx) ** 2 + (a.y - q.y) ** 2);
    }
  const n = SUB * SUB;
  return xx / n + yy / n - (2 * xy) / n;
}
const MMD_STEPS = 34;
const MMD_TABLE = Array.from({ length: MMD_STEPS + 1 }, (_, k) => Math.sqrt(Math.max(0, mmd2((k / MMD_STEPS) * MOVE))));
const mmdAt = (dx: number) => {
  const f = clamp01(dx / MOVE) * MMD_STEPS;
  const k = Math.min(MMD_STEPS - 1, Math.floor(f));
  return lerp(MMD_TABLE[k], MMD_TABLE[k + 1], f - k);
};

// thread pairs: inside each cloud (a subset), and across
const NT = 24;
const pairsInside = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < NT; i++) for (let j = i + 1; j < NT; j++) out.push([i, j]);
  return out;
})();
const NX = 17;
const pairsAcross = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NX; j++) out.push([i + 30, j + 30]);
  return out;
})();

// the near pair and the far pair inside the candidate
function nearestPair(): [number, number] {
  let best: [number, number] = [0, 1];
  let bd = Infinity;
  for (let i = 0; i < CAND.length; i++)
    for (let j = i + 1; j < CAND.length; j++) {
      const a = CAND[i];
      const b = CAND[j];
      // upper-left part of the cloud, a short but visible gap
      if (a.x > -30 || a.y > 0 || b.x > -30 || b.y > 0) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 26 && d < bd) {
        bd = d;
        best = [i, j];
      }
    }
  return best;
}
function farPair(): [number, number] {
  let best: [number, number] = [0, 1];
  let bd = 0;
  for (let i = 0; i < CAND.length; i++)
    for (let j = 0; j < CAND.length; j++) {
      const a = CAND[i];
      const b = CAND[j];
      if (a.x > -60 || a.y < 30 || b.x < 60 || b.y > -10) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > bd) {
        bd = d;
        best = [i, j];
      }
    }
  return best;
}
const NEAR = nearestPair();
const FAR = farPair();
const NEAR_K = kern((CAND[NEAR[0]].x - CAND[NEAR[1]].x) ** 2 + (CAND[NEAR[0]].y - CAND[NEAR[1]].y) ** 2);
const FAR_K = kern((CAND[FAR[0]].x - CAND[FAR[1]].x) ** 2 + (CAND[FAR[0]].y - CAND[FAR[1]].y) ** 2);

// the dot that is lifted into 4,096 numbers, and its 64 drawn cells
const EMB_P = CAND.reduce((best, d, i) => (Math.hypot(d.x - 70, d.y + 30) < Math.hypot(CAND[best].x - 70, CAND[best].y + 30) ? i : best), 0);
const EMB_T = PROX.reduce((best, d, i) => (Math.hypot(d.x + 70, d.y + 30) < Math.hypot(PROX[best].x + 70, PROX[best].y + 30) ? i : best), 0);
const cellRand = mulberry32(4096);
const CELLS_P = Array.from({ length: 56 }, () => cellRand());
const CELLS_T = Array.from({ length: 56 }, () => cellRand());
const STRIP = { x: 640, y0: 215, y1: 500 };

// ---------------------------------------------------------------- timing
const T = {
  candidate: voice.on(0, 'a candidate dataset'),
  das: voice.on(0, 'Distributional Alignment Score'),
  proxy: voice.on(0, 'a trusted proxy'),
  five: voice.on(1, 'five thousand samples'),
  shuffle: voice.on(1, 'shuffles them with seed forty-two'),
  qwen: voice.at(2),
  dims: voice.on(2, 'four thousand ninety-six dimensions'),
  shadow: voice.on(2, 'a two-dimensional shadow'),
  kernel: voice.on(3, 'radial basis kernel'),
  near: voice.on(3, 'Near neighbors pull a bright thread'),
  far: voice.on(3, 'distant points barely notice each other'),
  inside: voice.on(4, 'inside the candidate cloud'),
  averages: voice.on(4, 'averages similarities'),
  biased: voice.on(4, 'biased'),
  proxyIn: voice.on(5, 'inside the domain proxy'),
  averages5: voice.on(5, 'averages similarities'),
  sameScale: voice.on(5, 'the same kernel and the same scale'),
  cross: voice.on(6, 'Cross-cloud similarity'),
  twice: voice.on(6, 'subtracted twice'),
  mmd: voice.on(6, 'maximum mean discrepancy'),
  gapW: voice.on(6, 'the gap between distributions'),
  move: voice.on(7, 'Move the candidate toward the proxy'),
  smaller: voice.on(7, 'a smaller distributional distance'),
  noTrain: voice.on(8, 'needs no model training of its own'),
  predicts: voice.on(8, 'still judges it by whether it predicts'),
  utility: voice.on(8, 'downstream training utility'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const cand = tl.channel('cand', 0);
  const prox = tl.channel('prox', 0);
  const dasQ = tl.channel('dasQ', 0);
  const shuffle = tl.channel('shuffle', 0);
  const emb = tl.channel('emb', 0); // 0..1 lift and unroll, 1..2 fold back
  const embT = tl.channel('embT', 0);
  const screen = tl.channel('screen', 0);
  const formula = tl.channel('formula', 0);
  const near = tl.channel('near', 0);
  const far = tl.channel('far', 0);
  const thrP = tl.channel('thrP', 0);
  const thrT = tl.channel('thrT', 0);
  const thrX = tl.channel('thrX', 0);
  const pillP = tl.channel('pillP', 0);
  const pillT = tl.channel('pillT', 0);
  const pillX = tl.channel('pillX', 0);
  const twice = tl.channel('twice', 0);
  const result = tl.channel('result', 0);
  const ruler = tl.channel('ruler', 0); // 0 hidden, 1 on candidate, 2 on proxy
  const move = tl.channel('move', 0);
  const dasEq = tl.channel('dasEq', 0);
  const end = tl.channel('end', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  tl.tween(cand, 1, { at: 0.1, dur: 1.6, ease: ease.enter });
  tl.tween(dasQ, 1, { at: T.das, dur: 0.6, ease: ease.enter });
  tl.tween(prox, 1, { at: T.proxy - 0.1, dur: 1.4, ease: ease.enter });

  // line 1: shuffle and settle back
  tl.tween(shuffle, 1, { at: T.shuffle, dur: 1.8, ease: ease.move });

  // line 2: one dot becomes 4,096 numbers, then a teal one; the screen is a 2D shadow
  tl.tween(emb, 1, { at: T.qwen + 0.4, dur: T.dims - T.qwen - 0.2, ease: ease.move });
  tl.tween(emb, 2, { at: T.dims + 1.4, dur: 0.8, ease: ease.move });
  tl.tween(embT, 1, { at: T.dims + 1.6, dur: 0.6, ease: ease.move });
  tl.tween(embT, 2, { at: T.dims + 2.4, dur: 0.6, ease: ease.move });
  tl.tween(screen, 1, { at: T.shadow, dur: 0.8, ease: ease.enter });
  tl.tween(screen, 0, { at: voice.at(3) + 0.4, dur: 0.6, ease: ease.move });

  // line 3: kernel
  tl.tween(formula, 1, { at: T.kernel, dur: 0.7, ease: ease.enter });
  tl.tween(near, 1, { at: T.near, dur: 0.7, ease: ease.draw });
  tl.tween(far, 1, { at: T.far, dur: 0.7, ease: ease.draw });
  tl.tween(near, 0, { at: voice.at(4) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(far, 0, { at: voice.at(4) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(formula, 0, { at: voice.at(4) + 0.6, dur: 0.5, ease: ease.move });

  // line 4: threads inside the candidate, its badge
  tl.tween(thrP, 1, { at: T.inside - 1.6, dur: 1.4, ease: ease.draw });
  tl.tween(pillP, 1, { at: T.averages, dur: 0.9, ease: ease.move });
  tl.tween(thrP, 0, { at: voice.at(5) + 0.3, dur: 0.6, ease: ease.move });

  // line 5: inside the proxy, its badge, one ruler for both
  tl.tween(thrT, 1, { at: T.proxyIn - 0.6, dur: 1.2, ease: ease.draw });
  tl.tween(pillT, 1, { at: T.averages5, dur: 0.9, ease: ease.move });
  tl.tween(ruler, 1, { at: T.sameScale, dur: 0.5, ease: ease.enter });
  tl.tween(ruler, 2, { at: T.sameScale + 0.8, dur: 1.0, ease: ease.move });
  tl.tween(ruler, 3, { at: voice.at(6) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(thrT, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });

  // line 6: across, subtracted twice, the result
  tl.tween(thrX, 1, { at: T.cross, dur: 1.0, ease: ease.draw });
  tl.tween(pillX, 1, { at: T.cross + 0.5, dur: 0.9, ease: ease.move });
  tl.tween(twice, 1, { at: T.twice, dur: 0.7, ease: ease.pop });
  tl.tween(result, 1, { at: T.mmd, dur: 0.7, ease: ease.enter });
  tl.tween(result, 2, { at: T.gapW, dur: 0.6, ease: ease.enter });

  // line 7: the candidate moves; DAS = −MMD
  tl.tween(move, 1, { at: T.move, dur: 3.4, ease: ease.move });
  tl.tween(dasEq, 1, { at: T.smaller, dur: 0.7, ease: ease.enter });

  // line 8
  tl.tween(end, 1, { at: T.noTrain, dur: 0.6, ease: ease.enter });
  tl.tween(end, 2, { at: T.predicts, dur: 0.9, ease: ease.move });

  return { tl, cam, life, cand, prox, dasQ, shuffle, emb, embT, screen, formula, near, far, thrP, thrT, thrX, pillP, pillT, pillX, twice, result, ruler, move, dasEq, end };
}
const scene = buildScene();

// ---------------------------------------------------------------- render
const TEAL_D = '#1f9d8f';

function Pill({ x, y, w = 132, color, text, opacity = 1, s = 1 }: { x: number; y: number; w?: number; color: string; text: string; opacity?: number; s?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g opacity={opacity} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-w / 2} y={-24} width={w} height={48} rx={24} fill="#0e0b18" stroke={color} strokeWidth={3} />
      <rect x={-w / 2} y={-24} width={w} height={48} rx={24} fill={color} opacity={0.2} />
      <text x={0} y={9} textAnchor="middle" fontSize={26} fontWeight={700} fontFamily={FONT} fill={color}>
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.get(c.life);
  const camS = s.get(c.cam);
  const cand = s.get(c.cand);
  const prox = s.get(c.prox);
  const dasQ = s.get(c.dasQ);
  const shuffle = s.get(c.shuffle);
  const emb = s.get(c.emb);
  const embT = s.get(c.embT);
  const screen = s.get(c.screen);
  const formula = s.get(c.formula);
  const near = s.get(c.near);
  const far = s.get(c.far);
  const thrP = s.get(c.thrP);
  const thrT = s.get(c.thrT);
  const thrX = s.get(c.thrX);
  const pillP = s.get(c.pillP);
  const pillT = s.get(c.pillT);
  const pillX = s.get(c.pillX);
  const twice = s.get(c.twice);
  const result = s.get(c.result);
  const ruler = s.get(c.ruler);
  const move = s.get(c.move);
  const dasEq = s.get(c.dasEq);
  const end = s.get(c.end);

  const drift = t * 0.6;
  const dx = move * MOVE;
  const cx = C.x + dx;
  const swirl = Math.sin(Math.PI * shuffle) * 2.4;

  const posC = (i: number) => {
    const d = CAND[i];
    let x = d.x + 3 * Math.sin(drift + d.ph);
    let y = d.y + 3 * Math.cos(drift * 0.8 + d.ph);
    if (swirl !== 0) {
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x) + swirl * (0.4 + r / 180) * (i % 2 ? 1 : -1);
      x = r * Math.cos(a);
      y = r * Math.sin(a);
    }
    return { x: cx + x, y: C.y + y };
  };
  const posT = (i: number) => {
    const d = PROX[i];
    let x = d.x + 3 * Math.sin(drift * 0.9 + d.ph);
    let y = d.y + 3 * Math.cos(drift * 0.7 + d.ph);
    if (swirl !== 0) {
      const r = Math.hypot(x, y);
      const a = Math.atan2(y, x) + swirl * (0.4 + r / 180) * (i % 2 ? -1 : 1);
      x = r * Math.cos(a);
      y = r * Math.sin(a);
    }
    return { x: Q.x + x, y: Q.y + y };
  };

  // the lifted dots
  const lift = (u: number) => (u <= 1 ? u : 2 - u);
  const embU = lift(emb);
  const embTU = lift(embT);

  // the gap bar between the clouds: its length is the clouds' real MMD
  const mmd = mmdAt(dx);
  const gapLen = 200 * (mmd / MMD_TABLE[0]);
  const gapMidC = (cx + Q.x) / 2;
  const gapY = 360;
  const gapOn = result >= 0.001 ? Math.min(1, result * 1.5) : dasQ * prox * (1 - clamp01((t - T.qwen) / 0.5));
  const gapLabel = result >= 1 ? 'MMD' : 'gap';

  // pills: from each cloud to their row at the top
  const ROW_Y = 72;
  const slotP = { x: 400, y: ROW_Y };
  const slotT = { x: 590, y: ROW_Y };
  const slotX = { x: 870, y: ROW_Y };
  const rowFade = 1 - clamp01((move - 0.05) / 0.2);
  const pillPos = (u: number, from: { x: number; y: number }, to: { x: number; y: number }) => ({ x: lerp(from.x, to.x, u), y: lerp(from.y, to.y, u) });
  const pP = pillPos(pillP, { x: C.x, y: C.y }, slotP);
  const pT = pillPos(pillT, Q, slotT);
  const pX = pillPos(pillX, { x: 640, y: 330 }, slotX);

  const teal = P.teal;
  const purple = P.purpleLight;

  return (
    <>
      <CastDefs id={ID} />
      <Dust t={t} />
      <Camera {...camS}>
        {/* a 2D shadow: the screen itself */}
        {screen > 0.002 && (
          <g opacity={screen}>
            <rect x={70} y={150} width={1140} height={370} rx={18} fill="#ffffff" opacity={0.03} stroke={P.muted} strokeWidth={1.5} strokeDasharray="10 8" />
            <Label x={90} y={505} size={24} color={P.muted}>
              the screen shows a 2D shadow
            </Label>
          </g>
        )}

        {/* threads inside the candidate */}
        {thrP > 0.002 &&
          pairsInside.map(([i, j], k) => {
            const a = posC(i);
            const b = posC(j);
            const w = kern((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
            const u = clamp01(thrP * 1.5 - (k / pairsInside.length) * 0.5);
            if (w < 0.02 || u <= 0) return null;
            return <line key={k} x1={a.x} y1={a.y} x2={lerp(a.x, b.x, u)} y2={lerp(a.y, b.y, u)} stroke={purple} strokeWidth={0.6 + 2.2 * w} opacity={0.75 * w * Math.min(1, thrP * 2)} />;
          })}
        {thrT > 0.002 &&
          pairsInside.map(([i, j], k) => {
            const a = posT(i);
            const b = posT(j);
            const w = kern((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
            const u = clamp01(thrT * 1.5 - (k / pairsInside.length) * 0.5);
            if (w < 0.02 || u <= 0) return null;
            return <line key={k} x1={a.x} y1={a.y} x2={lerp(a.x, b.x, u)} y2={lerp(a.y, b.y, u)} stroke={P.tealLight} strokeWidth={0.6 + 2.2 * w} opacity={0.75 * w * Math.min(1, thrT * 2)} />;
          })}
        {thrX > 0.002 &&
          pairsAcross.map(([i, j], k) => {
            const a = posC(i);
            const b = posT(j);
            const w = kern((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
            const u = clamp01(thrX * 1.5 - (k / pairsAcross.length) * 0.5);
            // a faint floor so the far threads can be seen to exist
            const op = 0.06 + 0.8 * w;
            return <line key={k} x1={a.x} y1={a.y} x2={lerp(a.x, b.x, u)} y2={lerp(a.y, b.y, u)} stroke={P.amber} strokeWidth={0.6 + 2.4 * w} opacity={op * Math.min(1, thrX * 2)} />;
          })}

        {/* the clouds */}
        {[
          { dots: CAND, pos: posC, u: cand, color: P.purple, light: purple, glow: `${ID}-glowP`, center: { x: cx, y: C.y }, skip: emb > 0 && emb < 2 ? EMB_P : -1 },
          { dots: PROX, pos: posT, u: prox, color: TEAL_D, light: teal, glow: `${ID}-glowT`, center: Q, skip: embT > 0 && embT < 2 ? EMB_T : -1 },
        ].map((cl, ci) => (
          <g key={ci} opacity={Math.min(1, cl.u * 1.5)}>
            <ellipse cx={cl.center.x} cy={cl.center.y} rx={230} ry={200} fill={`url(#${cl.glow})`} opacity={0.45 + (ci === 0 ? 0.3 * thrP : 0.3 * thrT)} />
            {cl.dots.map((d, i) => {
              if (i === cl.skip) return null;
              const g = clamp01(cl.u * 1.6 - (i / cl.dots.length) * 0.6);
              if (g <= 0) return null;
              const p = cl.pos(i);
              return (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r={d.r * g + 3} fill={cl.color} opacity={0.25} />
                  <circle cx={p.x} cy={p.y} r={d.r * g} fill={i % 3 === 0 ? cl.light : cl.color} />
                </g>
              );
            })}
          </g>
        ))}

        {/* the gap bar, drawn over the threads and dots */}
        {gapOn > 0.002 && (
          <g opacity={gapOn * (1 - clamp01(end - 1.2) * 0)}>
            {(() => {
              const x0 = gapMidC - gapLen / 2;
              const x1 = gapMidC + gapLen / 2;
              const col = result >= 1 ? P.amber : P.text;
              const plate = clamp01(move / 0.25);
              return (
                <g>
                  {plate > 0.002 && <rect x={gapMidC - 90} y={gapY - 62} width={180} height={84} rx={16} fill={P.bg} opacity={0.82 * plate} />}
                  <line x1={x0} x2={x1} y1={gapY} y2={gapY} stroke={col} strokeWidth={3} />
                  <path d={`M${x0 + 10},${gapY - 8} L${x0},${gapY} L${x0 + 10},${gapY + 8} M${x1 - 10},${gapY - 8} L${x1},${gapY} L${x1 - 10},${gapY + 8}`} fill="none" stroke={col} strokeWidth={3} strokeLinecap="round" />
                  <Label x={gapMidC} y={gapY - 18} anchor="middle" size={34} weight={800} color={col}>
                    {gapLabel}
                  </Label>
                </g>
              );
            })()}
            <g opacity={result > 0 ? 0 : 1}>
              <Label x={gapMidC} y={gapY + 40} anchor="middle" size={24}>
                DAS asks: how
              </Label>
              <Label x={gapMidC} y={gapY + 68} anchor="middle" size={24}>
                close are they?
              </Label>
            </g>
            <g opacity={clamp01(result - 1) * (1 - clamp01((move - 0.6) / 0.3))}>
              <Label x={gapMidC} y={gapY + 40} anchor="middle" size={24} color={P.amber}>
                the gap between
              </Label>
              <Label x={gapMidC} y={gapY + 68} anchor="middle" size={24} color={P.amber}>
                distributions
              </Label>
            </g>
          </g>
        )}

        {/* near and far pairs */}
        {near > 0.002 && (() => {
          const a = posC(NEAR[0]);
          const b = posC(NEAR[1]);
          return (
            <g opacity={Math.min(1, near * 1.5)}>
              <line x1={a.x} y1={a.y} x2={lerp(a.x, b.x, near)} y2={lerp(a.y, b.y, near)} stroke="#ffffff" strokeWidth={2 + 6 * NEAR_K} strokeLinecap="round" />
              <circle cx={a.x} cy={a.y} r={9} fill="#ffffff" />
              <circle cx={b.x} cy={b.y} r={9} fill="#ffffff" />
              <Label x={Math.min(a.x, b.x) - 22} y={Math.min(a.y, b.y) - 10} anchor="end" size={26}>
                near: strong link
              </Label>
            </g>
          );
        })()}
        {far > 0.002 && (() => {
          const a = posC(FAR[0]);
          const b = posC(FAR[1]);
          return (
            <g opacity={Math.min(1, far * 1.5)}>
              <line x1={a.x} y1={a.y} x2={lerp(a.x, b.x, far)} y2={lerp(a.y, b.y, far)} stroke="#ffffff" strokeWidth={1} strokeDasharray="3 6" opacity={0.25 + 0.75 * FAR_K} />
              <circle cx={a.x} cy={a.y} r={8} fill="#ffffff" opacity={0.85} />
              <circle cx={b.x} cy={b.y} r={8} fill="#ffffff" opacity={0.85} />
              <Label x={(a.x + b.x) / 2 + 10} y={(a.y + b.y) / 2 + 44} anchor="middle" size={26} color={P.text}>
                far: almost none
              </Label>
            </g>
          );
        })()}

        {/* lifted dots → strips of numbers */}
        {[
          { u: embU, on: emb > 0 && emb < 2, from: posC(EMB_P), color: purple, cells: CELLS_P, base: [139, 95, 208] },
          { u: embTU, on: embT > 0 && embT < 2, from: posT(EMB_T), color: teal, cells: CELLS_T, base: [44, 196, 176] },
        ].map((e, k) => {
          if (!e.on) return null;
          const rise = clamp01(e.u * 1.6);
          const unroll = clamp01(e.u * 1.6 - 0.6);
          const x = lerp(e.from.x, STRIP.x, rise);
          const yTop = lerp(e.from.y, STRIP.y0, rise);
          const h = (STRIP.y1 - STRIP.y0) * unroll;
          const n = e.cells.length;
          const cellH = (STRIP.y1 - STRIP.y0) / n;
          return (
            <g key={k}>
              {unroll <= 0.02 && <circle cx={x} cy={yTop} r={8} fill={e.color} />}
              {unroll > 0.02 &&
                e.cells.map((v, i) => {
                  const y = yTop + i * cellH * unroll;
                  if (y > yTop + h) return null;
                  const gap = i === 28 ? 0 : 1;
                  if (i === 28)
                    return (
                      <g key={i} opacity={unroll}>
                        {[0.2, 0.5, 0.8].map((f) => (
                          <circle key={f} cx={x} cy={y + cellH * unroll * f} r={1.6} fill={e.color} />
                        ))}
                      </g>
                    );
                  const [r, g, b] = e.base;
                  const f = 0.25 + 0.75 * v;
                  return <rect key={i} x={x - 22} y={y} width={44} height={Math.max(0.5, cellH * unroll - gap)} fill={`rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`} stroke={e.color} strokeWidth={0.4} />;
                })}
            </g>
          );
        })}
        {(emb > 0.6 && emb < 1.9) && (
          <g opacity={clamp01((emb - 0.6) * 3) * clamp01((1.9 - emb) * 3)}>
            <Label x={STRIP.x} y={STRIP.y0 - 50} anchor="middle" size={40} weight={800}>
              4,096 numbers
            </Label>
            <Label x={STRIP.x} y={STRIP.y0 - 18} anchor="middle" size={24} color={P.muted}>
              Qwen3-Embedding
            </Label>
          </g>
        )}
        {(embT > 0.5 && embT < 1.9) && (
          <g opacity={clamp01((embT - 0.5) * 3) * clamp01((1.9 - embT) * 3)}>
            <Label x={STRIP.x} y={STRIP.y0 - 50} anchor="middle" size={40} weight={800} color={teal}>
              4,096 numbers
            </Label>
          </g>
        )}

        {/* the σ ruler, laid over each cloud in turn */}
        {ruler > 0.002 && ruler < 3 && (() => {
          const xC = ruler <= 1 ? cx : ruler <= 2 ? lerp(cx, Q.x, ruler - 1) : Q.x;
          const op = Math.min(1, ruler * 2) * (ruler > 2 ? 1 - (ruler - 2) : 1);
          const y = 520;
          return (
            <g opacity={op}>
              <line x1={xC - SIG / 2} x2={xC + SIG / 2} y1={y} y2={y} stroke={P.text} strokeWidth={4} />
              <line x1={xC - SIG / 2} x2={xC - SIG / 2} y1={y - 10} y2={y + 10} stroke={P.text} strokeWidth={3} />
              <line x1={xC + SIG / 2} x2={xC + SIG / 2} y1={y - 10} y2={y + 10} stroke={P.text} strokeWidth={3} />
              <Label x={xC} y={y - 16} anchor="middle" size={26}>
                σ = 1.0
              </Label>
            </g>
          );
        })()}
      </Camera>

      {/* ---------------- stage-space words ---------------- */}
      <Label x={60} y={60} size={20} color={P.muted} weight={500} opacity={cand}>
        dots: a sketch, not data
      </Label>

      {/* cloud names */}
      <g opacity={clamp01((t - T.candidate) / 0.5)}>
        <Label x={cx - 40 * move} y={128} anchor="middle" size={30} color={purple} weight={700}>
          candidate dataset
        </Label>

      </g>
      <g opacity={prox}>
        <Label x={Q.x + 60 * move} y={128} anchor="middle" size={30} color={teal} weight={700}>
          domain proxy
        </Label>
        <Label x={Q.x} y={154} anchor="middle" size={22} color={P.muted} opacity={1 - clamp01((t - voice.at(1)) / 0.5)}>
          a trusted sample of the domain
        </Label>
      </g>
      <Label x={640} y={480} anchor="middle" size={26} opacity={clamp01((t - T.five) / 0.5) * (1 - clamp01((t - voice.at(2)) / 0.5))}>
        5,000 samples each
      </Label>
      {shuffle > 0.002 && (
        <Label x={640} y={520} anchor="middle" size={26} opacity={clamp01(shuffle * 3) * (1 - clamp01((t - voice.at(2) - 1.0) / 0.5))}>
          seed 42: same shuffle every run
        </Label>
      )}

      {/* the kernel formula */}
      {formula > 0.002 && (
        <MathLabel tex={String.raw`\text{similarity} = \exp\!\left(-\frac{\text{distance}^2}{2\sigma^2}\right),\quad \sigma = 1.0`} x={640} y={66} fontSize={28} opacity={formula} />
      )}

      {/* the badge row */}
      {rowFade > 0.002 && (
        <g opacity={rowFade}>
          <Pill x={pP.x} y={pP.y} w={150} color={purple} text="candidate" opacity={Math.min(1, pillP * 3)} />
          <Pill x={pT.x} y={pT.y} w={150} color={teal} text="proxy" opacity={Math.min(1, pillT * 3)} />
          <Pill x={pX.x} y={pX.y} color={P.amber} text="across" opacity={Math.min(1, pillX * 3)} />
          <Label x={(slotP.x + slotT.x) / 2} y={ROW_Y + 12} anchor="middle" size={36} weight={700} opacity={pillT >= 1 ? 1 : 0}>
            +
          </Label>
          <g opacity={Math.min(1, twice)}>
            <Label x={slotX.x - 150} y={ROW_Y + 12} anchor="middle" size={36} weight={700}>
              −
            </Label>
            <Label x={slotX.x - 100} y={ROW_Y + 12} anchor="middle" size={32} weight={700} color={P.amber}>
              2 ×
            </Label>
          </g>
          <g opacity={clamp01(result)}>
            <Label x={slotX.x + 88} y={ROW_Y + 12} anchor="start" size={30} weight={700}>
              then √ → MMD
            </Label>
          </g>
          <g opacity={clamp01((t - T.averages - 0.5) / 0.4) * (1 - clamp01((t - T.averages5 - 0.1) / 0.4))}>
            <Label x={slotP.x + 90} y={ROW_Y - 2} size={24}>
              average link inside
            </Label>
            <Label x={slotP.x + 90} y={ROW_Y + 24} size={22} color={P.muted} weight={500}>
              biased = a plain average over all pairs
            </Label>
          </g>
          <g opacity={clamp01((t - T.averages5 - 0.5) / 0.4) * (1 - clamp01((t - T.cross) / 0.4))}>
            <Label x={slotT.x + 90} y={ROW_Y - 2} size={24}>
              average link inside
            </Label>
            <Label x={slotT.x + 90} y={ROW_Y + 24} size={22} color={P.muted} weight={500} opacity={clamp01((t - T.sameScale) / 0.4)}>
              same kernel, same σ = 1.0
            </Label>
          </g>
        </g>
      )}

      {/* DAS = −MMD, in the room the candidate left */}
      {dasEq > 0.002 && (
        <g opacity={dasEq}>
          <Label x={280} y={200} anchor="middle" size={44} weight={800}>
            DAS = −MMD
          </Label>
          <Label x={280} y={238} anchor="middle" size={24} color={P.green}>
            higher is better aligned
          </Label>
        </g>
      )}

      {/* line 8: no training run; does it predict? */}
      {end > 0.002 && (
        <g>
          <Label x={280} y={282} anchor="middle" size={24} color={P.muted} opacity={Math.min(1, end)}>
            no training run needed
          </Label>
          <g opacity={clamp01(end - 1)}>
            <line x1={280} x2={280} y1={300} y2={lerp(300, 362, clamp01(end - 1))} stroke={P.text} strokeWidth={3} strokeDasharray="7 6" />
            <path d="M268,352 L280,366 L292,352" fill="none" stroke={P.text} strokeWidth={3} strokeLinecap="round" />
            <Label x={306} y={346} size={26}>
              does it predict?
            </Label>
            <rect x={160} y={376} width={240} height={86} rx={14} fill="#11161d" stroke={P.text} strokeWidth={2.5} strokeDasharray="10 6" />
            <Label x={280} y={414} anchor="middle" size={28}>
              training
            </Label>
            <Label x={280} y={446} anchor="middle" size={28}>
              utility
            </Label>
          </g>
        </g>
      )}
    </>
  );
}

export const vizScene = () => scene;
