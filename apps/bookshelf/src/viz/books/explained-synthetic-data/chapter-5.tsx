// Synthetic Data, chapter 5: one log chart; four reported training sets climb toward a flat ceiling of
// public human text (~300T), a fitted trend meets it near 2028, and the book ends on checked data.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BOOK,
  Bell,
  CastDefs,
  Check,
  Dot,
  FILT,
  FILTER,
  GENS,
  Gate,
  INK,
  KEPT,
  MODEL,
  MiniBell,
  NumberLine,
  QUIET,
  RAW,
  TRUTH,
  Tag,
  Txt,
  clamp,
  gauss,
  lerp,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const CH = 5;
const id = (s: string) => `${BOOK}-${CH}-${s}`;

// ---- data: reported training sets (trillions of tokens) and the estimate of the stock
const RUNS = [
  { name: 'GPT-3', year: 2020, t: 0.3, num: '0.3T' },
  { name: 'Chinchilla', year: 2022, t: 1.4, num: '1.4T' },
  { name: 'Llama 2', year: 2023, t: 2, num: '2T' },
  { name: 'Llama 3', year: 2024, t: 15, num: '15T' },
];
const STOCK = 300;
// least-squares line through log10(tokens) against year
const FIT = (() => {
  const xs = RUNS.map((r) => r.year);
  const ys = RUNS.map((r) => Math.log10(r.t));
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let sxy = 0;
  let sxx = 0;
  xs.forEach((x, i) => {
    sxy += (x - mx) * (ys[i] - my);
    sxx += (x - mx) ** 2;
  });
  const b = sxy / sxx;
  const a = my - b * mx;
  return { a, b, cross: (Math.log10(STOCK) - a) / b }; // crosses about 2027.9
})();
const fitT = (year: number) => 10 ** (FIT.a + FIT.b * year);

// ---- the chart in its own units; L is where it sits on the stage (full, left, top)
const Y0 = 2019;
const Y1 = 2033;
const CX = (year: number) => 130 + ((year - Y0) / (Y1 - Y0)) * 980;
const CY = (t: number) => 470 - (Math.log10(t) + 1) * 95;
const LAYOUTS = [
  { k: 1, tx: 0, ty: 0 },
  { k: 0.6, tx: -28, ty: 56 },
  { k: 0.5, tx: 640 - 0.5 * 620, ty: 54 - 0.5 * 90 },
];

const PEOPLE = [0, 1, 2];
const CURVE_X = (v: number) => 975 + v * 62;
const CURVE_B = 470;
const DOTS = (() => {
  const r = mulberry32(9);
  return Array.from({ length: 14 }, (_, i) => ({ at: i / 14, v: (r() - 0.5) * 3.2 }));
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const T = tl.channel('T', 0);
  tl.tween(T, D, { at: 0, dur: D, ease: ease.linear });
  const n = (name: string, v = 0) => tl.channel(name, v);

  // line 0: the chart
  const axes = n('axes');
  tl.tween(axes, 1, { at: 0, dur: 1.4, ease: ease.draw });
  const grid = n('grid');
  tl.tween(grid, 1, { at: 1.2, dur: voice.on(0, 'chart') - 1.2, ease: ease.linear });
  const frameGlow = n('frameGlow');
  tl.tween(frameGlow, 1, { at: voice.on(0, 'one'), dur: 0.4, ease: ease.enter });
  tl.tween(frameGlow, 0, { at: voice.on(0, 'one') + 0.5, dur: 1.4, ease: ease.move });
  const pts = n('pts');
  tl.tween(pts, 1, { at: voice.on(0, 'reported'), dur: 1.6, ease: ease.linear });
  const ticks = n('ticks');
  tl.tween(ticks, 1, { at: voice.on(0, 'logarithmic'), dur: 1.2, ease: ease.linear });
  const tenx = n('tenx');
  tl.tween(tenx, 1, { at: voice.on(0, 'logarithmic') + 0.4, dur: 0.5, ease: ease.enter });
  const unit = n('unit');
  tl.tween(unit, 1, { at: voice.on(0, 'trillions'), dur: 0.5, ease: ease.enter });

  // line 1: the numbers
  const num = RUNS.map((_, i) => n(`num${i}`));
  tl.tween(num[0], 1, { at: voice.on(1, 'zero'), dur: 0.5, ease: ease.pop });
  tl.tween(num[1], 1, { at: voice.on(1, 'one'), dur: 0.5, ease: ease.pop });
  tl.tween(num[2], 1, { at: voice.on(1, 'fifteen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(num[3], 1, { at: voice.on(1, 'fifteen'), dur: 0.5, ease: ease.pop });
  const fifty = n('fifty');
  tl.tween(fifty, 1, { at: voice.on(1, 'fifty'), dur: 0.7, ease: ease.move });
  const people = n('people');
  tl.tween(people, 1, { at: voice.on(1, 'written'), dur: 0.6, ease: ease.enter });
  tl.tween(people, 0, { at: voice.on(2, 'three'), dur: 0.5, ease: ease.move });

  // line 2: the ceiling
  const ceil = n('ceil');
  tl.tween(ceil, 1, { at: voice.on(2, 'ceiling'), dur: 1.4, ease: ease.draw });
  const ceilName = n('ceilName');
  tl.tween(ceilName, 1, { at: voice.on(2, 'public'), dur: 0.5, ease: ease.enter });
  const ceilNum = n('ceilNum');
  tl.tween(ceilNum, 1, { at: voice.on(2, 'three') - 0.05, dur: 0.5, ease: ease.pop });
  const flat = n('flat');
  tl.tween(flat, 1, { at: voice.on(2, 'not'), dur: 0.3, ease: ease.enter });
  tl.tween(flat, 0, { at: voice.on(2, 'not') + 0.6, dur: 0.8, ease: ease.move });
  const wedge = n('wedge');
  tl.tween(wedge, 1, { at: voice.on(2, 'grows'), dur: 1.0, ease: ease.move });
  tl.tween(fifty, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });
  const numOut = n('numOut');
  tl.tween(numOut, 1, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });

  // line 3: the trend
  const solid = n('solid');
  tl.tween(solid, 1, { at: voice.on(3, 'fit'), dur: 1.0, ease: ease.draw });
  const dashed = n('dashed');
  tl.tween(dashed, 1, { at: voice.on(3, 'extend'), dur: 1.4, ease: ease.draw });
  const extrap = n('extrap');
  tl.tween(extrap, 1, { at: voice.on(3, 'dashed'), dur: 0.5, ease: ease.enter });
  const cross = n('cross');
  tl.tween(cross, 1, { at: voice.on(3, 'twenty') - 0.05, dur: 0.5, ease: ease.pop });
  const band = n('band');
  tl.tween(band, 1, { at: voice.on(3, 'twenty#3') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(wedge, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(extrap, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.move });
  const namesOut = n('namesOut');
  tl.tween(namesOut, 1, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.move });

  // line 4: error bars, supply and appetite
  const err = n('err');
  tl.tween(err, 1, { at: voice.on(4, 'real'), dur: 0.9, ease: ease.move });
  const supply = n('supply');
  tl.tween(supply, 1, { at: voice.on(4, 'supply'), dur: 0.5, ease: ease.enter });
  const appetite = n('appetite');
  tl.tween(appetite, 1, { at: voice.on(4, 'appetite'), dur: 0.5, ease: ease.enter });

  // line 5: the other side of the wall
  const layout = n('layout');
  tl.tween(layout, 1, { at: voice.at(5), dur: 1.3, ease: ease.move });
  const l4Out = n('l4Out');
  tl.tween(l4Out, 1, { at: voice.at(5), dur: 0.5, ease: ease.move });
  const panel = n('panel');
  tl.tween(panel, 1, { at: voice.on(5, 'other'), dur: 0.7, ease: ease.enter });
  const collapse = n('collapse');
  tl.tween(collapse, 1, { at: voice.on(5, 'collapses'), dur: 1.4, ease: ease.move });
  const rawLab = n('rawLab');
  tl.tween(rawLab, 1, { at: voice.on(5, 'copy'), dur: 0.5, ease: ease.enter });
  const gate = n('gate');
  tl.tween(gate, 1, { at: voice.on(5, 'verifier'), dur: 0.8, ease: ease.move });
  const restore = n('restore');
  tl.tween(restore, 1, { at: voice.on(5, 'every'), dur: 2.2, ease: ease.move });
  const flow = n('flow');
  tl.tween(flow, 6, { at: voice.on(5, 'every'), dur: voice.at(6) - voice.on(5, 'every') + 0.5, ease: ease.linear });
  const bit = n('bit');
  tl.tween(bit, 1, { at: voice.on(5, 'carries'), dur: 0.5, ease: ease.enter });
  const panelOut = n('panelOut');
  tl.tween(panelOut, 1, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.move });

  // line 6: the pipelines that survive
  const tile = [n('tile0'), n('tile1'), n('tile2')];
  tl.tween(tile[0], 1, { at: voice.on(6, 'verified'), dur: 1.2, ease: ease.move });
  tl.tween(tile[1], 1, { at: voice.on(6, 'filtered'), dur: 1.2, ease: ease.move });
  tl.tween(tile[2], 1, { at: voice.on(6, 'checked'), dur: 1.2, ease: ease.move });
  const textDim = n('textDim');
  tl.tween(textDim, 1, { at: voice.on(6, 'bottleneck'), dur: 0.8, ease: ease.move });
  const cost = n('cost');
  tl.tween(cost, 1, { at: voice.on(6, 'verification'), dur: 0.6, ease: ease.pop });
  const view = n('view');
  tl.tween(view, 1, { at: voice.on(6, 'this'), dur: 0.5, ease: ease.enter });
  const l6Out = n('l6Out');
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: ease.move });

  // line 7: the journey
  tl.tween(layout, 2, { at: voice.at(7), dur: 1.3, ease: ease.move });
  tl.tween(textDim, 0, { at: voice.at(7), dur: 0.8, ease: ease.move });
  const icon = [n('icon0'), n('icon1'), n('icon2'), n('icon3')];
  tl.tween(icon[0], 1, { at: voice.on(7, 'ring'), dur: 0.6, ease: ease.enter });
  tl.tween(icon[1], 1, { at: voice.on(7, 'collapse'), dur: 0.6, ease: ease.enter });
  tl.tween(icon[2], 1, { at: voice.on(7, 'filter'), dur: 0.6, ease: ease.enter });
  tl.tween(icon[3], 1, { at: voice.on(7, 'bootstrap'), dur: 0.6, ease: ease.enter });
  const wallLit = n('wallLit');
  tl.tween(wallLit, 1, { at: voice.on(7, 'wall'), dur: 0.4, ease: ease.enter });
  tl.tween(wallLit, 0, { at: voice.on(7, 'wall') + 0.7, dur: 0.7, ease: ease.move });
  const dataWord = n('dataWord');
  tl.tween(dataWord, 1, { at: voice.on(7, 'data'), dur: 0.5, ease: ease.enter });
  const strike = n('strike');
  tl.tween(strike, 1, { at: voice.on(7, 'never'), dur: 0.5, ease: ease.draw });
  const checked = n('checked');
  tl.tween(checked, 1, { at: voice.on(7, 'checked'), dur: 0.8, ease: ease.move });

  return {
    tl, T, grid, frameGlow, axes, pts, ticks, tenx, unit, num, fifty, people, ceil, ceilName, ceilNum, flat, wedge, numOut, solid, dashed,
    extrap, cross, band, namesOut, err, supply, appetite, layout, l4Out, panel, collapse, rawLab, gate, restore, flow, bit,
    panelOut, tile, textDim, cost, view, l6Out, icon, wallLit, dataWord, strike, checked,
  };
}
const scene = buildScene();

function placeAt(lv: number) {
  const i = Math.min(1, Math.floor(lv));
  const f = clamp(lv - i);
  const a = LAYOUTS[i];
  const b = LAYOUTS[Math.min(2, i + 1)];
  const e = smooth(f);
  return { k: lerp(a.k, b.k, e), tx: lerp(a.tx, b.tx, e), ty: lerp(a.ty, b.ty, e) };
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.T);
  const L = placeAt(s.get(scene.layout));
  const X = (year: number) => L.tx + L.k * CX(year);
  const Y = (tok: number) => L.ty + L.k * CY(tok);
  const full = 1 - clamp(s.get(scene.layout)); // labels that only fit while the chart is full size
  const axes = s.get(scene.axes);
  const pts = s.get(scene.pts);
  const ticks = s.get(scene.ticks);
  const ceil = s.get(scene.ceil);
  const wedge = s.get(scene.wedge);
  const solid = s.get(scene.solid);
  const dashed = s.get(scene.dashed);
  const cross = s.get(scene.cross);
  const band = s.get(scene.band);
  const err = s.get(scene.err);
  const supply = s.get(scene.supply) * (1 - s.get(scene.l4Out));
  const appetite = s.get(scene.appetite) * (1 - s.get(scene.l4Out));
  const textDim = s.get(scene.textDim);
  const wallLit = s.get(scene.wallLit);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);

  const trendD = (y0: number, y1: number) => {
    let d = '';
    for (let i = 0; i <= 30; i++) {
      const yr = y0 + ((y1 - y0) * i) / 30;
      d += `${i ? 'L' : 'M'}${X(yr).toFixed(1)} ${Y(fitT(yr)).toFixed(1)}`;
    }
    return d;
  };
  const dashEnd = FIT.cross;
  const ceilY = Y(STOCK);
  const ceilA = clamp(ceil) * (1 - 0.6 * textDim);

  // ---- the panel on the other side of the wall
  const panel = s.get(scene.panel) * (1 - s.get(scene.panelOut));
  const collapse = s.get(scene.collapse);
  const restore = s.get(scene.restore);
  const pmu = restore > 0 ? lerp(RAW[GENS].mu, FILT[GENS].mu, restore) : lerp(0, RAW[GENS].mu, collapse);
  const psd = restore > 0 ? lerp(RAW[GENS].sd, FILT[GENS].sd, restore) : lerp(1, RAW[GENS].sd, collapse);
  const pY = (d: number) => CURVE_B - d * Math.min(260, 150 / gauss(0, 0, psd)) / 1;
  const gateA = s.get(scene.gate) * (1 - s.get(scene.l6Out));
  const GATE_Y = 210;

  return (
    <g>
      <CastDefs ch={CH} />

      {/* the published projection band and the error band */}
      {band > 0.01 && (
        <g>
          <rect x={X(2026)} y={Y(1000) - 10 * L.k} width={(X(2032) - X(2026)) * smooth(band)} height={Y(0.1) - Y(1000) + 10 * L.k} fill={FILTER} opacity={0.12 * band} rx={6} />
          <Txt x={X(2029)} y={Y(1000) - 22} size={26} weight={600} color={FILTER} opacity={band * full}>
            published: 2026–2032
          </Txt>
        </g>
      )}
      {err > 0.01 && <rect x={X(Y0)} y={Y(1000)} width={X(Y1) - X(Y0)} height={Y(100) - Y(1000)} fill={TRUTH} opacity={0.14 * err} />}

      {/* axes */}
      <g opacity={axes}>
        <line x1={X(Y0)} x2={lerp(X(Y0), X(Y1), smooth(axes))} y1={Y(0.1)} y2={Y(0.1)} stroke={QUIET} strokeOpacity={0.6} strokeWidth={2} />
        <line x1={X(Y0)} x2={X(Y0)} y1={Y(0.1)} y2={lerp(Y(0.1), Y(1000), smooth(axes))} stroke={QUIET} strokeOpacity={0.6} strokeWidth={2} />
        {[0.1, 1, 10, 100, 1000].map((v, i) => {
          const lit = clamp(ticks * 5 - i);
          return (
            <g key={v}>
              <line x1={X(Y0)} x2={lerp(X(Y0), X(Y1), smooth(clamp(s.get(scene.grid) * 5 - i)))} y1={Y(v)} y2={Y(v)} stroke={QUIET} strokeOpacity={0.12 + 0.12 * lit + 0.25 * s.get(scene.frameGlow)} strokeWidth={1.5} />
              <Txt x={X(Y0) - 12} y={Y(v) + 8} size={22} weight={lit > 0.5 ? 700 : 500} color={lit > 0.5 ? INK : QUIET} anchor="end" opacity={full * (0.55 + 0.45 * lit)}>
                {v < 1 ? '0.1T' : `${v}T`}
              </Txt>
            </g>
          );
        })}
        {[2020, 2024, 2028, 2032].map((yr) => (
          <Txt key={yr} x={X(yr)} y={Y(0.1) + 30} size={22} weight={500} color={QUIET} opacity={full}>
            {yr}
          </Txt>
        ))}
      </g>
      <Txt x={X(Y0) + 12} y={Y(1000) - 18} size={26} weight={600} color={INK} anchor="start" opacity={s.get(scene.unit) * full}>
        trillions of tokens
      </Txt>
      <Tag x={X(Y0) + 12} y={Y(1000) + 30} anchor="start" opacity={s.get(scene.tenx) * full * (1 - s.get(scene.ceilName))}>
        each line = 10×
      </Tag>

      {/* the ceiling: all useful public human text */}
      {ceil > 0.01 && (
        <g opacity={ceilA}>
          {wedge > 0.01 && (
            <path
              d={`M${X(2024)} ${ceilY} L${X(Y1)} ${lerp(ceilY, Y(STOCK * 1.1 ** (Y1 - 2024)), wedge)} L${X(Y1)} ${ceilY} Z`}
              fill={TRUTH}
              opacity={0.35}
            />
          )}
          <line x1={X(Y0)} x2={lerp(X(Y0), X(Y1), smooth(ceil))} y1={ceilY} y2={ceilY} stroke={TRUTH} strokeWidth={5 + 4 * wallLit + 2 * s.get(scene.supply)} strokeLinecap="round" />
          <line x1={X(Y0)} x2={lerp(X(Y0), X(Y1), smooth(ceil))} y1={ceilY} y2={ceilY} stroke={TRUTH} strokeOpacity={0.2} strokeWidth={18} strokeLinecap="round" />
        </g>
      )}
      <Txt x={X(Y1) - 8} y={ceilY - 24} size={26} weight={700} color={TRUTH} anchor="end" opacity={s.get(scene.ceilName) * full}>
        {s.get(scene.ceilNum) > 0.5 ? '≈300T of public human text' : 'all public human text'}
      </Txt>
      <Txt x={X(Y1) - 8} y={ceilY + 36} size={24} weight={600} color={TRUTH} anchor="end" opacity={wedge * full * (1 - s.get(scene.solid))}>
        grows 0 to 10% a year
      </Txt>
      <Txt x={X(Y1) - 8} y={Y(100) + 30} size={24} weight={600} color={TRUTH} anchor="end" opacity={err * full * (1 - s.get(scene.l4Out))}>
        100T – 1000T
      </Txt>
      <Txt x={X(2021.2)} y={ceilY - 18} size={28} weight={700} color={TRUTH} anchor="start" opacity={supply}>
        supply: finite
      </Txt>
      {full < 1 && ceil > 0.5 && (
        <Txt x={X(Y1) - 4} y={ceilY - 12} size={22} weight={700} color={TRUTH} anchor="end" opacity={(1 - full) * (1 - 0.6 * textDim)}>
          ≈300T
        </Txt>
      )}

      {/* the trend */}
      {solid > 0.01 && (
        <path d={trendD(2020, 2024)} fill="none" stroke={MODEL} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - solid} opacity={0.9} />
      )}
      {dashed > 0.01 && (
        <path d={trendD(2024, lerp(2024, dashEnd, dashed))} fill="none" stroke={MODEL} strokeWidth={4} strokeDasharray="12 10" strokeLinecap="round" />
      )}
      <Txt x={X(2025.1)} y={Y(fitT(2025.1)) + 36} size={24} weight={600} color={MODEL} anchor="start" opacity={s.get(scene.extrap) * full}>
        extrapolation: our own fit
      </Txt>
      {cross > 0.01 && (
        <g opacity={cross}>
          <circle cx={X(FIT.cross)} cy={ceilY} r={(16 + 4 * pulse) * Math.max(0.7, L.k)} fill={INK} opacity={0.2} />
          <circle cx={X(FIT.cross)} cy={ceilY} r={9 * Math.max(0.7, L.k)} fill={INK} />
          <Txt x={X(FIT.cross) + 22} y={ceilY + 40} size={28} weight={700} color={INK} anchor="start" opacity={full * (1 - s.get(scene.l4Out))}>
            crosses ≈2028
          </Txt>
        </g>
      )}

      {/* the four reported runs */}
      {RUNS.map((r, i) => {
        const u = clamp(pts * 4 - i);
        if (u <= 0) return null;
        const x = X(r.year);
        const y = Y(r.t);
        const nm = s.get(scene.num[i]) * (1 - s.get(scene.numOut));
        const lab = (1 - s.get(scene.namesOut)) * full;
        const anchor = (['start', 'end', 'middle', 'end'] as const)[i];
        const ly = [y + 40, y - 20, y + 42, y - 20][i];
        const lx = [x + 14, x - 14, x, x - 14][i];
        return (
          <g key={r.name}>
            <circle cx={x} cy={y} r={(18 + 4 * pulse) * L.k} fill={MODEL} opacity={0.2 * u + 0.3 * appetite} />
            <circle cx={x} cy={y} r={9 * Math.max(0.75, L.k) * (0.6 + 0.4 * u)} fill={MODEL} opacity={u} />
            <Txt x={lx} y={ly} size={24} weight={600} color={INK} anchor={anchor} opacity={u * lab}>
              {nm > 0.5 ? `${r.name} · ${r.num}` : r.name}
            </Txt>
          </g>
        );
      })}
      {s.get(scene.fifty) > 0.01 && (
        <g opacity={s.get(scene.fifty) * full}>
          <line x1={X(2024.6)} x2={X(2024.6)} y1={Y(0.3)} y2={lerp(Y(0.3), Y(15), smooth(s.get(scene.fifty)))} stroke={INK} strokeWidth={4} />
          <line x1={X(2024.6) - 10} x2={X(2024.6) + 10} y1={Y(0.3)} y2={Y(0.3)} stroke={INK} strokeWidth={4} />
          <line x1={X(2024.6) - 10} x2={X(2024.6) + 10} y1={Y(15)} y2={Y(15)} stroke={INK} strokeWidth={4} />
          <Txt x={X(2024.6) + 24} y={(Y(0.3) + Y(15)) / 2 + 26} size={76} weight={800} color={INK} anchor="start" opacity={1 + s.get(scene.flat) * 0}>
            50×
          </Txt>
          {s.get(scene.flat) > 0.01 && <circle cx={X(2024.6) + 90} cy={(Y(0.3) + Y(15)) / 2} r={70} fill={INK} opacity={0.08 * s.get(scene.flat)} />}
        </g>
      )}
      {s.get(scene.people) > 0.01 && (
        <g opacity={s.get(scene.people) * full}>
          {PEOPLE.map((k) => {
            const px = X(2024.6) + 40 + k * 34;
            const py = (Y(0.3) + Y(15)) / 2 + 60;
            return (
              <g key={k}>
                <circle cx={px} cy={py} r={8} fill={INK} />
                <path d={`M${px - 13} ${py + 28} Q${px} ${py + 6} ${px + 13} ${py + 28} Z`} fill={INK} />
              </g>
            );
          })}
          <Txt x={X(2024.6) + 150} y={(Y(0.3) + Y(15)) / 2 + 86} size={24} weight={600} color={INK} anchor="start">
            by people
          </Txt>
        </g>
      )}
      <Txt x={X(Y0) + 18} y={Y(30)} size={28} weight={700} color={MODEL} anchor="start" opacity={appetite}>
        appetite: growing
      </Txt>

      {/* the other side of the wall */}
      {panel > 0.01 && (
        <g opacity={panel}>
          <NumberLine X={CURVE_X} y={CURVE_B} labels={false} />
          <Bell mu={0} sd={1} X={CURVE_X} Y={pY} color={TRUTH} dashed width={4} opacity={0.8} lo={-3.6} hi={3.6} />
          <Bell
            mu={pmu}
            sd={psd}
            X={CURVE_X}
            Y={pY}
            color={restore > 0.5 ? FILTER : MODEL}
            fill={`url(#${id(restore > 0.5 ? 'filt' : 'model')})`}
            width={5}
            sheen={(t / 5) % 1}
            lo={-3.6}
            hi={3.6}
          />
          <Txt x={CURVE_X(0)} y={110} size={30} weight={700} color={MODEL} opacity={s.get(scene.rawLab) * (1 - restore)}>
            raw: copy of a copy
          </Txt>
          <Txt x={CURVE_X(0)} y={110} size={30} weight={700} color={KEPT} opacity={s.get(scene.bit)}>
            gate: a bit from reality
          </Txt>
          <Txt x={CURVE_X(-3.0)} y={CURVE_B - 40} size={24} weight={600} color={TRUTH} anchor="middle">
            truth
          </Txt>
        </g>
      )}
      {gateA > 0.01 && <Gate x0={CURVE_X(-3.3)} x1={lerp(CURVE_X(-3.3), CURVE_X(3.3), smooth(s.get(scene.gate)))} y={GATE_Y} ch={CH} opacity={gateA} glow={0.3 + 0.3 * pulse} />}
      <Txt x={CURVE_X(3.3) - 30} y={GATE_Y + 44} size={26} weight={700} color={FILTER} anchor="end" opacity={gateA * (1 - s.get(scene.cost))}>
        verifier
      </Txt>
      {/* kept samples crossing the gate, each picking up a spark of reality */}
      {s.get(scene.flow) > 0 && panel > 0.01 &&
        DOTS.map((d, i) => {
          const raw = s.get(scene.flow) - d.at * 1.0;
          if (raw < 0) return null;
          const u = raw % 1;
          const x = CURVE_X(d.v * 0.8);
          const y = lerp(130, 380, u);
          const kept = clamp((y - GATE_Y) / 30);
          return (
            <g key={i}>
              <Dot x={x} y={y} r={9} ch={CH} kept={kept} opacity={panel * Math.sin(Math.PI * u)} />
              {kept > 0 && kept < 1 && <circle cx={x} cy={y} r={20} fill={TRUTH} opacity={0.5 * (1 - kept) * panel} />}
            </g>
          );
        })}

      {/* pipelines that survive the wall */}
      {[0, 1, 2].map((k) => {
        const u = s.get(scene.tile[k]);
        if (u <= 0.01) return null;
        const x = 820 + k * 150;
        const y = lerp(90, 300, smooth(u));
        const ok = clamp((u - 0.75) / 0.25);
        const out = s.get(scene.l6Out);
        return (
          <g key={k} opacity={clamp(u * 3) * (1 - out)}>
            <rect x={x - 50} y={y} width={100} height={110} rx={12} fill="#141b2e" stroke={ok > 0.5 ? KEPT : QUIET} strokeWidth={3} />
            {k === 0 &&
              [0, 1, 2].map((j) => (
                <g key={j}>
                  <circle cx={x - 30} cy={y + 24 + j * 28} r={6} fill={QUIET} />
                  <rect x={x - 18} y={y + 20 + j * 28} width={52 - j * 10} height={8} rx={4} fill={QUIET} />
                </g>
              ))}
            {k === 1 && [0, 1, 2, 3, 4].map((j) => <rect key={j} x={x - 36} y={y + 16 + j * 17} width={72 - (j % 2) * 18} height={7} rx={3.5} fill={QUIET} />)}
            {k === 2 && (
              <g>
                <text x={x - 36} y={y + 34} fontSize={22} fontFamily="ui-monospace, monospace" fontWeight={700} fill={INK}>
                  {'{ }'}
                </text>
                {[0, 1, 2].map((j) => (
                  <Check key={j} x={x - 22 + j * 24} y={y + 72} s={16} p={ok} width={4} />
                ))}
              </g>
            )}
            <Check x={x + 40} y={y - 10} s={24} p={ok} width={5} />
            <Txt x={x} y={y + 146} size={24} weight={600} color={INK}>
              {['reasoning', 'filtered text', 'code + tests'][k]}
            </Txt>
          </g>
        );
      })}
      {s.get(scene.cost) > 0.01 && (
        <g opacity={s.get(scene.cost) * (1 - s.get(scene.l6Out))}>
          <Txt x={970} y={GATE_Y - 60} size={40} weight={800} color={FILTER}>
            cost of checking
          </Txt>
        </g>
      )}
      <Tag x={970} y={505} opacity={s.get(scene.view) * (1 - s.get(scene.l6Out))}>
        this book’s view
      </Tag>
      {textDim > 0.01 && (
        <Txt x={X(Y0) + 10} y={ceilY - 14} size={22} weight={600} color={QUIET} anchor="start" opacity={textDim * (1 - s.get(scene.l6Out))}>
          text humans wrote
        </Txt>
      )}

      {/* the journey */}
      {[0, 1, 2, 3].map((k) => {
        const u = s.get(scene.icon[k]);
        if (u <= 0.01) return null;
        const x = 310 + k * 220;
        const y = 334;
        return (
          <g key={k} opacity={u} transform={`translate(0 ${(1 - u) * 16})`}>
            <circle cx={x} cy={y - 14} r={62} fill="#121a2c" stroke={QUIET} strokeOpacity={0.35} strokeWidth={2} />
            {k === 0 && (
              <g>
                <ellipse cx={x} cy={y - 14} rx={44} ry={30} fill="none" stroke={QUIET} strokeWidth={3} />
                <MiniBell x={x} y={y + 4} w={60} h={32} ch={CH} />
                <circle cx={x + 44 * Math.sin(t * 2)} cy={y - 14 - 30 * Math.cos(t * 2)} r={6} fill="#f0b429" />
              </g>
            )}
            {k === 1 && <MiniBell x={x} y={y + 22} w={80} h={70 * 0.3} sd={0.3} ch={CH} />}
            {k === 2 && (
              <g>
                <Gate x0={x - 40} x1={x + 40} y={y - 14} ch={CH} h={10} />
                <Dot x={x} y={y - 14 + 34 * (((t * 0.8) % 1) - 0.5)} r={7} ch={CH} kept={((t * 0.8) % 1) > 0.5 ? 1 : 0} />
              </g>
            )}
            {k === 3 &&
              [0, 1, 2, 3, 4, 5, 6, 7, 8].map((j) => (
                <rect key={j} x={x - 33 + (j % 3) * 23} y={y - 47 + Math.floor(j / 3) * 23} width={19} height={19} rx={4} fill={j === 8 ? '#1e3f94' : j > 5 ? '#c8925a' : '#ffd66e'} />
              ))}
            <Txt x={x} y={y + 80} size={26} weight={600} color={INK}>
              {['ring', 'collapse', 'filter', 'bootstrap'][k]}
            </Txt>
          </g>
        );
      })}
      {wallLit > 0.01 && (
        <Txt x={X(2026)} y={ceilY - 14} size={24} weight={700} color={TRUTH} opacity={wallLit}>
          the wall
        </Txt>
      )}
      {s.get(scene.dataWord) > 0.01 && (
        <g opacity={s.get(scene.dataWord) * (1 - s.get(scene.checked))}>
          <Txt x={640} y={486} size={56} weight={800} color={QUIET}>
            Data
          </Txt>
          <line x1={570} x2={570 + 140 * s.get(scene.strike)} y1={468} y2={468} stroke={MODEL} strokeWidth={7} strokeLinecap="round" />
        </g>
      )}
      <Txt x={640} y={488 - (1 - s.get(scene.checked)) * 14} size={60} weight={800} color={FILTER} opacity={s.get(scene.checked)}>
        Checked data is the resource
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
