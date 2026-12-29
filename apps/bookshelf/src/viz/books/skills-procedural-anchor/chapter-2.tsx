// The Procedural Anchor, chapter 2: two tall vessels, the pale Workflow Memory strip and the red skill card, are fed
// the same experience, weighed in tokens, filled to their success rates (55.9% and 61.9%); the skill's runs are cut
// into labelled bands, and the 6.06-point gap is laid down as a 95% range that only just clears zero.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Agent,
  CARD,
  CARD_HI,
  CastDefs,
  DIM,
  FAIL,
  GREEN,
  INK,
  Label,
  RAW,
  UI,
  WM,
  lerp,
  smooth,
  span,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'skills-procedural-anchor-2';
const TEAL = '#2dd4bf';

// ───────────── the two vessels ─────────────
const VW = 240;
const V_WM = 100; // left edge of the Workflow Memory vessel
const V_SK = 460; // left edge of the Skill vessel
const HEAD = 56;
const BOT = 510; // inside bottom of a tall vessel
const TOP_TALL = 170;
const TOP_BOX = 200;
const BOT_BOX = 400;
const IN_TOP = TOP_TALL + HEAD; // 226: 100% line
const PX_PT = (BOT - IN_TOP) / 100; // 2.84 px per percentage point
const level = (p: number) => BOT - p * PX_PT;
const WM_P = 55.9;
const SK_P = 61.9;

// ───────────── token meters (Table 13, 83 matched tasks; only the differences are known) ─────────────
// Vertical columns beside each vessel; the shared base is not to scale and carries a break.
const M_X = 860; // where the side text starts
const COL_W = 36;
const COL_BASE = 80;
const K_PX = 1.75; // px per thousand tokens
const COL_WM = V_WM + VW + (V_SK - V_WM - VW) / 2 - COL_W / 2;
const COL_SK = V_SK + VW + 40;
const COL_RAW = COL_SK + COL_W + 60;
const TOP_WMC = BOT - COL_BASE;
const TOP_SKC = TOP_WMC - 95.3 * K_PX;
const TOP_RAWC = TOP_SKC - 34.2 * K_PX;

// ───────────── the band bar: all 528 skill runs ─────────────
const BAR_X = 744;
const BAR_W = 56;
const RUNS = 528;
const RUN_PX = (BOT - IN_TOP) / RUNS;
const N_ANCHOR = 347;
const N_COUNTER = 87;
const N_KNOW = 24;
const yAnchorTop = BOT - N_ANCHOR * RUN_PX;
const yCounterTop = yAnchorTop - N_COUNTER * RUN_PX;
const yKnowTop = yCounterTop - N_KNOW * RUN_PX;

// ───────────── the range plot (percentage points) ─────────────
const R_X0 = 800;
const R_X1 = 1220;
const R_MIN = -4;
const R_MAX = 12;
const rx = (v: number) => R_X0 + ((v - R_MIN) / (R_MAX - R_MIN)) * (R_X1 - R_X0);
const ROW_A = 262;
const ROW_B = 404;

// the stream from Workflow Memory into the next run
const ARC = { x0: V_WM + VW / 2, y0: TOP_TALL - 6, cx: 560, cy: 10, x1: 900, y1: 250 };
const arcAt = (u: number) => {
  const m = 1 - u;
  return { x: m * m * ARC.x0 + 2 * m * u * ARC.cx + u * u * ARC.x1, y: m * m * ARC.y0 + 2 * m * u * ARC.cy + u * u * ARC.y1 };
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const up = (c: ReturnType<typeof ch>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });

  // line 0
  const boxes = ch('boxes');
  up(boxes, 0, 0.5);
  const tray = ch('tray');
  up(tray, voice.on(0, 'same source') - 0.05, 0.6);
  const tiles = ch('tiles');
  up(tiles, voice.on(0, 'target') - 0.05, 0.8, ease.linear);
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(0, 'change') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(0, 'change') + 0.45, dur: 0.6, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(0, 'representation') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(pulse, 0, { at: voice.on(0, 'representation') + 0.45, dur: 0.6, ease: ease.move });
  const line0Out = ch('line0Out');
  up(line0Out, voice.at(1), 0.6);

  // line 1
  const tall = ch('tall');
  up(tall, voice.at(1) + 0.1, 1.1, ease.move);
  const prior = ch('prior');
  up(prior, voice.on(1, 'prior') - 0.05, 0.6);
  const lines = ch('lines');
  up(lines, voice.on(1, 'one long') - 0.05, 1.0, ease.linear);
  const arc = ch('arc');
  up(arc, voice.on(1, 'next') - 0.1, 0.8, ease.draw);
  const line1Out = ch('line1Out');
  up(line1Out, voice.at(2), 0.6);

  // line 2: tokens
  const mBase = ch('mBase');
  up(mBase, voice.at(2), 0.6);
  const mSkill = ch('mSkill');
  up(mSkill, voice.on(2, 'ninety-five') - 0.05, 1.1, ease.move);
  const tokDef = ch('tokDef');
  up(tokDef, voice.on(2, 'tokens') - 0.05, 0.6);
  const foot = ch('foot');
  up(foot, voice.on(2, 'task') - 0.05, 0.6);
  const mRaw = ch('mRaw');
  up(mRaw, voice.on(2, 'thirty-four') - 0.05, 1.1, ease.move);
  const metersOut = ch('metersOut');
  up(metersOut, voice.at(3), 0.6);

  // line 3–4: the fills
  const fillWM = ch('fillWM');
  up(fillWM, voice.on(3, 'fifty-five') - 0.1, 1.5, ease.move);
  const drain = ch('drain');
  up(drain, voice.on(3, 'matched') - 0.05, 1.2, ease.move);
  const cap295 = ch('cap295');
  up(cap295, voice.on(3, 'fifty-five') + 0.6, 0.6);
  const fillSK = ch('fillSK');
  up(fillSK, voice.on(4, 'sixty-one') - 0.1, 1.5, ease.move);
  const gap = ch('gap');
  up(gap, voice.on(4, 'six point zero') - 0.05, 0.8, ease.move);
  const rounded = ch('rounded');
  up(rounded, voice.on(4, 'zero') - 0.05, 0.6);
  const line4Out = ch('line4Out');
  up(line4Out, voice.at(5), 0.5);

  // line 5–6: the bands
  const bar = ch('bar');
  up(bar, voice.on(5, 'model') - 0.05, 0.9, ease.move);
  const green = ch('green');
  up(green, voice.on(5, 'sixty-five') - 0.05, 0.9, ease.move);
  const greenDef = ch('greenDef');
  up(greenDef, voice.on(5, 'a set') - 0.05, 0.6);
  const red = ch('red');
  up(red, voice.on(5, 'sixteen') - 0.05, 0.8, ease.move);
  const redDef = ch('redDef');
  up(redDef, voice.on(5, 'counterproductive') - 0.05, 0.6);
  const know = ch('know');
  up(know, voice.on(6, 'four') - 0.05, 0.8, ease.move);
  const knowDef = ch('knowDef');
  up(knowDef, voice.on(6, 'explicit') - 0.05, 0.6);
  const steady = ch('steady');
  up(steady, voice.on(6, 'steadies') - 0.05, 0.7);
  const barOut = ch('barOut');
  up(barOut, voice.at(7), 0.6);

  // line 7: the range
  const lay = ch('lay');
  up(lay, voice.on(7, 'six-point') - 0.05, 1.2, ease.move);
  const whiskA = ch('whiskA');
  up(whiskA, voice.on(7, 'clears') - 0.05, 0.9, ease.move);
  const zero = ch('zero');
  up(zero, voice.on(7, 'clears') - 0.05, 0.6);
  const r95 = ch('r95');
  up(r95, voice.on(7, 'ninety-five') - 0.05, 0.6);
  const lo = ch('lo');
  up(lo, voice.on(7, 'point seven') - 0.05, 0.5);
  const hi = ch('hi');
  up(hi, voice.on(7, 'eleven') - 0.05, 0.5);
  const rowB = ch('rowB');
  up(rowB, voice.on(7, 'against') - 0.05, 0.7);
  const whiskB = ch('whiskB');
  up(whiskB, voice.on(7, 'spans') - 0.05, 0.9, ease.move);

  return {
    tl, clock, boxes, tray, tiles, pulse, line0Out, tall, prior, lines, arc, line1Out, mBase, mSkill, tokDef, foot, mRaw,
    metersOut, fillWM, drain, cap295, fillSK, gap, rounded, line4Out, bar, green, greenDef, red, redDef, know, knowDef,
    steady, barOut, lay, whiskA, zero, r95, lo, hi, rowB, whiskB,
  };
}
const scene = buildScene();

/** A vessel: header, glass body, a liquid filled to `p` percent, a wave on top. */
function Vessel({
  x,
  top,
  bot,
  kind,
  p,
  t,
  pulse,
  children,
}: {
  x: number;
  top: number;
  bot: number;
  kind: 'wm' | 'sk';
  p: number;
  t: number;
  pulse: number;
  children?: React.ReactNode;
}) {
  const sk = kind === 'sk';
  const clip = `${ID}-clip-${kind}`;
  const inTop = top + HEAD;
  const ly = bot - p * PX_PT;
  const wave = (() => {
    if (p <= 0.05) return '';
    let d = `M${x},${bot + 10} L${x},${ly}`;
    for (let i = 0; i <= 22; i++) {
      const xx = x + (i / 22) * VW;
      d += ` L${xx.toFixed(1)},${(ly + Math.sin(i * 0.7 + t * 2.2 + (sk ? 1 : 0)) * 2.6).toFixed(1)}`;
    }
    return d + ` L${x + VW},${bot + 10} Z`;
  })();
  const s = 1 + pulse * 0.04;
  const cx = x + VW / 2;
  const cy = (top + bot) / 2;
  const headC = sk ? `url(#${ID}-cardhead)` : `url(#${ID}-wmhead)`;
  return (
    <g transform={`translate(${cx},${cy}) scale(${s}) translate(${-cx},${-cy})`}>
      <defs>
        <clipPath id={clip}>
          <path d={`M${x},${inTop} L${x + VW},${inTop} L${x + VW},${bot - 18} A18,18 0 0 1 ${x + VW - 18},${bot} L${x + 18},${bot} A18,18 0 0 1 ${x},${bot - 18} Z`} />
        </clipPath>
      </defs>
      {pulse > 0.01 && <rect x={x - 16} y={top - 16} width={VW + 32} height={bot - top + 32} rx={30} fill={sk ? CARD : WM} opacity={0.16 * pulse} />}
      <rect x={x + 8} y={top + 12} width={VW} height={bot - top} rx={18} fill="#000" opacity={0.35} />
      <rect x={x} y={top} width={VW} height={bot - top} rx={18} fill={sk ? `url(#${ID}-cardbody)` : '#141b2a'} />
      <g clipPath={`url(#${clip})`}>
        {children}
        {p > 0.05 && (
          <g>
            <path d={wave} fill={`url(#${ID}-${kind}fill)`} />
            <path d={wave.split(' L' + (x + VW) + ',' + (bot + 10))[0].replace(`M${x},${bot + 10} L`, 'M')} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2.5} />
          </g>
        )}
        <rect x={x + 10} y={inTop + 8} width={5} height={bot - inTop - 30} rx={2.5} fill="#ffffff" opacity={0.08} />
      </g>
      <rect x={x} y={top} width={VW} height={bot - top} rx={18} fill="none" stroke={sk ? CARD_HI : WM} strokeOpacity={0.55} strokeWidth={2.5} />
      <path d={`M${x},${inTop} L${x},${top + 18} A18,18 0 0 1 ${x + 18},${top} L${x + VW - 18},${top} A18,18 0 0 1 ${x + VW},${top + 18} L${x + VW},${inTop} Z`} fill={headC} />
      <text x={cx} y={top + 37} textAnchor="middle" fontSize={sk ? 30 : 24} fontWeight={750} fontFamily={UI} fill={sk ? '#ffffff' : '#0d1422'}>
        {sk ? 'Skill' : 'Workflow Memory'}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const g = (c: (typeof S)['clock']) => s.get(c);
  const t = g(S.clock);
  const tall = smooth(g(S.tall));
  const top = lerp(TOP_BOX, TOP_TALL, tall);
  const bot = lerp(BOT_BOX, BOT, tall);
  const pulse = g(S.pulse);
  const line0Out = g(S.line0Out);
  const line1Out = g(S.line1Out);
  const fillWM = g(S.fillWM);
  const fillSK = g(S.fillSK);
  const pWM = WM_P * fillWM;
  const pSK = SK_P * fillSK;
  const drain = g(S.drain);
  const lines = g(S.lines);
  const metersOut = g(S.metersOut);
  const barOut = g(S.barOut);
  const lay = smooth(g(S.lay));
  const gapU = g(S.gap);

  // the content of each vessel
  const wmContent = (
    <g>
      {/* five numbered steps while it is a box, then one long block of lines */}
      <g opacity={(1 - span(lines, 0, 0.3)) * g(S.boxes)}>
        {[0, 1, 2, 3, 4].map((j) => (
          <g key={j}>
            <rect x={V_WM + 18 + j * 38} y={top + HEAD + 26} width={32} height={34} rx={8} fill={WM} />
            <text x={V_WM + 34 + j * 38} y={top + HEAD + 51} textAnchor="middle" fontSize={20} fontWeight={800} fontFamily={UI} fill="#0d1422">
              {j + 1}
            </text>
          </g>
        ))}
        <rect x={V_WM + 18} y={top + HEAD + 82} width={180} height={6} rx={3} fill={DIM} opacity={0.4} />
        <rect x={V_WM + 18} y={top + HEAD + 100} width={130} height={6} rx={3} fill={DIM} opacity={0.4} />
      </g>
      {lines > 0.001 &&
        Array.from({ length: 22 }, (_, i) => {
          const u = stag(lines, i, 22, 0.4);
          if (u <= 0.01) return null;
          const w = 120 + ((i * 53) % 70);
          const y = IN_TOP + 22 + i * 12.6;
          return <rect key={i} x={V_WM + 20} y={y} width={w * u} height={5.5} rx={2.75} fill={WM} opacity={0.62 * (1 - drain)} />;
        })}
    </g>
  );
  const skContent = (
    <g opacity={0.55}>
      {[0, 1, 2, 3].map((i) => {
        const y = top + HEAD + 26 + i * lerp(34, 64, tall);
        return (
          <g key={i}>
            <circle cx={V_SK + 28} cy={y} r={7} fill="none" stroke={INK} strokeWidth={2.5} />
            <rect x={V_SK + 46} y={y - 4} width={140} height={6} rx={3} fill={INK} opacity={0.45} />
            <rect x={V_SK + 46} y={y + 9} width={90} height={5} rx={2.5} fill={INK} opacity={0.3} />
          </g>
        );
      })}
    </g>
  );

  // the 6.06-point gap: a vertical bracket between the levels that lays down as the first range row
  const yW = level(WM_P);
  const yS = level(SK_P);
  const gx = V_WM + VW + (V_SK - V_WM - VW) / 2;

  return (
    <g>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-wmhead`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9d6e8" />
          <stop offset="1" stopColor="#8ea3c2" />
        </linearGradient>
        <linearGradient id={`${ID}-wmfill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a7bddc" />
          <stop offset="1" stopColor="#4f6a92" />
        </linearGradient>
        <linearGradient id={`${ID}-skfill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0505a" />
          <stop offset="1" stopColor="#8f0f17" />
        </linearGradient>
      </defs>

      {/* ───── line 0: same experience above, same tasks below ───── */}
      {line0Out < 0.999 && (
        <g opacity={1 - line0Out}>
          {g(S.tray) > 0.01 && (
            <g opacity={g(S.tray)}>
              <rect x={V_WM} y={98} width={V_SK + VW - V_WM} height={30} rx={15} fill="#2a3550" stroke={INK} strokeOpacity={0.4} strokeWidth={2} />
              {Array.from({ length: 16 }, (_, i) => (
                <circle key={i} cx={V_WM + 26 + i * 37} cy={113} r={6} fill={INK} opacity={0.75} />
              ))}
              {[V_WM + VW / 2, V_SK + VW / 2].map((x, k) =>
                [0, 1, 2, 3].map((q) => {
                  const ph = (t * 0.9 + q / 4) % 1;
                  return <circle key={`${k}-${q}`} cx={x + (q % 2 ? 4 : -4)} cy={lerp(134, TOP_BOX - 8, ph)} r={5} fill={INK} opacity={0.8 * (1 - ph * 0.6) * g(S.tray)} />;
                }),
              )}
              <Label x={V_SK + VW + 30} y={124} text="same experience" size={30} />
            </g>
          )}
          {g(S.tiles) > 0.01 && (
            <g>
              {Array.from({ length: 7 }, (_, i) => {
                const u = stag(g(S.tiles), i, 7, 0.4);
                return <rect key={i} x={V_WM + i * 83} y={438 + (1 - u) * 16} width={66} height={46} rx={10} fill="#1b2438" stroke={INK} strokeOpacity={0.5} strokeWidth={2} opacity={u} />;
              })}
              <Label x={V_SK + VW + 30} y={472} text="same tasks" size={30} o={span(g(S.tiles), 0.4, 1)} />
            </g>
          )}
        </g>
      )}

      {/* ───── the two vessels ───── */}
      <g opacity={g(S.boxes)}>
        <Vessel x={V_WM} top={top} bot={bot} kind="wm" p={pWM} t={t} pulse={pulse}>
          {wmContent}
        </Vessel>
        <Vessel x={V_SK} top={top} bot={bot} kind="sk" p={pSK} t={t} pulse={pulse}>
          {skContent}
        </Vessel>
      </g>

      {/* the numbers ride the surfaces */}
      {fillWM > 0.01 && (
        <Label x={V_WM + VW / 2} y={level(pWM) - 18} text="55.9%" size={58} weight={800} anchor="middle" o={span(fillWM, 0.55, 0.9)} />
      )}
      {fillSK > 0.01 && (
        <Label x={V_SK + VW / 2} y={level(pSK) - 18} text="61.9%" size={58} weight={800} anchor="middle" o={span(fillSK, 0.55, 0.9)} />
      )}

      {/* ───── line 1: one long block, carried into the next run ───── */}
      {line1Out < 0.999 && g(S.prior) > 0.01 && (
        <g opacity={1 - line1Out}>
          <g opacity={g(S.prior)}>
            <Label x={M_X} y={392} text="prior attempts," size={30} color={WM} />
            <Label x={M_X} y={430} text="appended as context" size={30} color={WM} />
          </g>
          {g(S.arc) > 0.01 && (
            <g>
              <path d={`M${ARC.x0},${ARC.y0} Q${ARC.cx},${ARC.cy} ${ARC.x1},${ARC.y1}`} fill="none" stroke={WM} strokeOpacity={0.6} strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" pathLength={1} opacity={g(S.arc)} />
              {Array.from({ length: 6 }, (_, i) => {
                const u = (t * 0.55 + i / 6) % 1;
                const p = arcAt(u);
                return <rect key={i} x={p.x - 16} y={p.y - 3} width={32} height={6} rx={3} fill={WM} opacity={g(S.arc) * Math.sin(u * Math.PI)} />;
              })}
              <Agent x={ARC.x1 + 6} y={ARC.y1 + 6} s={1.3} o={g(S.arc)} glow={0.6} />
              <Label x={ARC.x1 + 64} y={ARC.y1 + 44} text="next run" size={30} o={g(S.arc)} />
            </g>
          )}
        </g>
      )}

      {/* ───── line 2: token columns beside the vessels ───── */}
      {g(S.mBase) > 0.01 && metersOut < 0.999 && (
        <g opacity={g(S.mBase) * (1 - metersOut)}>
          <Label x={940} y={362} text="token = a piece of text" size={26} color={INK} weight={600} o={g(S.tokDef)} />
          <Label x={940} y={398} text="per task, 83 matched tasks" size={24} color={DIM} weight={500} o={g(S.foot)} />
          {(() => {
            const b = smooth(g(S.mBase));
            const sk = smooth(g(S.mSkill));
            const rw = smooth(g(S.mRaw));
            const yBase = lerp(BOT, TOP_WMC, b);
            const ySk = lerp(TOP_WMC, TOP_SKC, sk);
            const yRaw = lerp(BOT, TOP_RAWC, rw);
            const brk = (x: number) => <path d={`M${x - 4},${BOT - 34} l${COL_W + 8},-10 M${x - 4},${BOT - 24} l${COL_W + 8},-10`} stroke="#0b0f18" strokeWidth={5} />;
            return (
              <g>
                {/* Workflow Memory's tokens */}
                <rect x={COL_WM} y={yBase} width={COL_W} height={BOT - yBase} rx={5} fill={WM} />
                {brk(COL_WM)}
                <Label x={COL_WM + COL_W / 2} y={yBase - 14} text="tokens" size={22} color={WM} weight={600} anchor="middle" o={b} />
                {/* Skill's tokens: the same base plus 95.3K */}
                <rect x={COL_SK} y={yBase} width={COL_W} height={BOT - yBase} rx={5} fill={WM} />
                {sk > 0.01 && <rect x={COL_SK} y={ySk} width={COL_W} height={TOP_WMC - ySk + 4} rx={5} fill={CARD} />}
                {brk(COL_SK)}
                {sk > 0.01 && (
                  <g opacity={span(sk, 0.5, 1)}>
                    <path d={`M${COL_SK - 8},${TOP_WMC} L${COL_SK - 14},${TOP_WMC} L${COL_SK - 14},${TOP_SKC} L${COL_SK - 8},${TOP_SKC}`} fill="none" stroke={CARD_HI} strokeWidth={2.5} />
                    <Label x={COL_SK + COL_W / 2} y={ySk - 16} text="+95K" size={36} weight={800} color={CARD_HI} anchor="middle" />
                  </g>
                )}
                {/* raw runs: 34.2K more again */}
                {rw > 0.01 && (
                  <g>
                    <rect x={COL_RAW} y={yRaw} width={COL_W} height={BOT - yRaw} rx={5} fill={RAW} />
                    {brk(COL_RAW)}
                    <Label x={COL_RAW + COL_W / 2} y={yRaw - 14} text="raw runs" size={24} color="#b8c0cc" anchor="middle" o={span(rw, 0.5, 1)} />
                    <g opacity={span(rw, 0.6, 1)}>
                      <path d={`M${COL_SK + COL_W / 2},${TOP_SKC} L${COL_RAW + COL_W + 14},${TOP_SKC}`} stroke={INK} strokeWidth={2} strokeDasharray="4 5" />
                      <path d={`M${COL_RAW + COL_W + 8},${TOP_RAWC} L${COL_RAW + COL_W + 14},${TOP_RAWC} L${COL_RAW + COL_W + 14},${TOP_SKC} L${COL_RAW + COL_W + 8},${TOP_SKC}`} fill="none" stroke={INK} strokeWidth={2.5} />
                      <Label x={COL_RAW + COL_W + 24} y={(TOP_RAWC + TOP_SKC) / 2 + 13} text="−34K" size={36} weight={800} />
                    </g>
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ───── line 3–4: counts and the gap ───── */}
      {g(S.cap295) > 0.01 && g(S.line4Out) < 0.999 && (
        <g opacity={g(S.cap295) * (1 - g(S.line4Out))}>
          <Label x={M_X} y={300} text="295 of 528" size={44} weight={800} color={WM} />
          <Label x={M_X} y={338} text="(task, setting) pairs," size={24} color={DIM} weight={500} />
          <Label x={M_X} y={366} text="one run each" size={24} color={DIM} weight={500} />
          <Label x={M_X} y={440} text="rounded: 61.9 − 55.9 = 6.0" size={24} color={DIM} weight={500} o={g(S.rounded)} />
        </g>
      )}
      {gapU > 0.01 && (
        <g>
          {/* the levels, carried across the gap */}
          <g opacity={(1 - lay) * span(gapU, 0, 0.4)}>
            <path d={`M${V_WM + VW},${yW} L${V_SK + VW + 6},${yW}`} stroke={WM} strokeWidth={2} strokeDasharray="6 6" />
            <path d={`M${V_WM + VW - 6},${yS} L${V_SK},${yS}`} stroke={CARD_HI} strokeWidth={2} strokeDasharray="6 6" />
          </g>
          {(() => {
            // vertical bracket → horizontal bar from 0 to 6.06 on row A
            const x0 = lerp(gx, rx(0), lay);
            const y0 = lerp(yW, ROW_A, lay);
            const x1 = lerp(gx, rx(6.06), lay);
            const y1 = lerp(yW - (yW - yS) * smooth(span(gapU, 0.2, 1)), ROW_A, lay);
            return (
              <g>
                <path d={`M${x0},${y0} L${x1},${y1}`} stroke={INK} strokeWidth={lerp(4, 6, lay)} strokeLinecap="round" />
                <path d={`M${x0 - 9 * (1 - lay)},${y0 + 9 * lay} L${x0 + 9 * (1 - lay)},${y0 - 9 * lay}`} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={span(gapU, 0.2, 0.6)} />
                <path d={`M${x1 - 9 * (1 - lay)},${y1 + 9 * lay} L${x1 + 9 * (1 - lay)},${y1 - 9 * lay}`} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={span(gapU, 0.2, 0.6)} />
                <Label x={lerp(gx, rx(6.06) + 50, lay)} y={lerp(yS - 56, ROW_A - 20, lay)} text="+6.06" size={lerp(40, 38, lay)} weight={800} anchor="middle" o={span(gapU, 0.3, 0.9)} />
                <Label x={gx} y={yS - 30} text="points" size={22} color={DIM} weight={500} anchor="middle" o={span(gapU, 0.3, 0.9) * (1 - span(lay, 0, 0.3))} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ───── line 5–6: the bands of all 528 skill runs ───── */}
      {g(S.bar) > 0.01 && barOut < 0.999 && (
        <g opacity={1 - barOut} transform={`translate(${barOut * 60},0)`}>
          {(() => {
            const gb = smooth(g(S.bar));
            const yTop = lerp(BOT, IN_TOP, gb);
            const gr = smooth(g(S.green));
            const rd = smooth(g(S.red));
            const kn = smooth(g(S.know));
            const st = g(S.steady);
            const kOut = kn * 18;
            return (
              <g>
                <g transform={`translate(${BAR_X - 12},${(IN_TOP + BOT) / 2}) rotate(-90)`}>
                  <Label x={0} y={0} text="all 528 skill runs" size={22} color={DIM} weight={500} anchor="middle" o={span(g(S.bar), 0.3, 1)} />
                </g>
                <rect x={BAR_X} y={yTop} width={BAR_W} height={BOT - yTop} rx={6} fill="#4a5468" />
                {gr > 0.01 && (
                  <g>
                    {st > 0.01 && <rect x={BAR_X - 10} y={yAnchorTop - 10} width={BAR_W + 20} height={BOT - yAnchorTop + 20} rx={12} fill={GREEN} opacity={0.18 * st} />}
                    <rect x={BAR_X} y={lerp(BOT, yAnchorTop, gr)} width={BAR_W} height={(BOT - yAnchorTop) * gr} rx={6} fill={GREEN} />
                  </g>
                )}
                {rd > 0.01 && <rect x={BAR_X} y={yAnchorTop - (yAnchorTop - yCounterTop) * rd} width={BAR_W} height={(yAnchorTop - yCounterTop) * rd} fill={FAIL} />}
                {kn > 0.01 && (
                  <g>
                    <rect x={BAR_X} y={yKnowTop} width={BAR_W} height={yCounterTop - yKnowTop} fill="#2b3242" />
                    <rect x={BAR_X + kOut} y={yKnowTop} width={BAR_W} height={yCounterTop - yKnowTop} fill={TEAL} stroke="#0b0f18" strokeWidth={1.5} />
                  </g>
                )}
                {/* labels */}
                {gr > 0.01 && (
                  <g>
                    <path d={`M${BAR_X + BAR_W + 6},${(yAnchorTop + BOT) / 2} L${BAR_X + BAR_W + 22},${(yAnchorTop + BOT) / 2}`} stroke={GREEN} strokeWidth={2.5} opacity={gr} />
                    <Label x={832} y={402} text="procedural anchor" size={30} color={GREEN} o={span(gr, 0.3, 1)} />
                    <Label x={832} y={430} text={st > 0.5 ? 'steadies action' : 'a set order to follow'} size={st > 0.5 ? 28 : 24} color={st > 0.5 ? GREEN : DIM} weight={st > 0.5 ? 800 : 500} o={g(S.greenDef) * (st > 0.3 && st < 0.5 ? 0 : 1)} />
                    <Label x={832} y={472} text="347 ÷ 528 = 65.7%" size={34} weight={800} o={span(gr, 0.3, 1)} />
                  </g>
                )}
                {rd > 0.01 && (
                  <g>
                    <path d={`M${BAR_X + BAR_W + 6},${(yAnchorTop + yCounterTop) / 2} L${BAR_X + BAR_W + 22},${(yAnchorTop + yCounterTop) / 2}`} stroke={FAIL} strokeWidth={2.5} opacity={rd} />
                    <Label x={832} y={286} text="counterproductive" size={30} color={FAIL} o={span(rd, 0.3, 1)} />
                    <Label x={832} y={314} text="made the run worse" size={24} color={DIM} weight={500} o={g(S.redDef) * (1 - kn)} />
                    <Label x={832} y={354} text="87 ÷ 528 = 16.5%" size={34} weight={800} o={span(rd, 0.3, 1)} />
                  </g>
                )}
                {gr > 0.01 && <Label x={BAR_X + BAR_W + 16} y={IN_TOP + 16} text="other" size={22} color={DIM} weight={500} o={span(gr, 0.5, 1) * (1 - kn)} />}
                {kn > 0.01 && (
                  <g>
                    <path d={`M${BAR_X + BAR_W + kOut + 6},${(yKnowTop + yCounterTop) / 2} L${BAR_X + BAR_W + kOut + 14},${(yKnowTop + yCounterTop) / 2} L${BAR_X + BAR_W + kOut + 14},${212}`} fill="none" stroke={TEAL} strokeWidth={2.5} opacity={kn} />
                    <Label x={832} y={132} text="knowledge injection" size={30} color={TEAL} o={span(kn, 0.3, 1)} />
                    <Label x={832} y={162} text="hands over a missing fact" size={24} color={DIM} weight={500} o={g(S.knowDef)} />
                    <Label x={832} y={204} text="24 ÷ 528 = 4.5%" size={34} weight={800} o={span(kn, 0.3, 1)} />
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ───── line 7: the 95% ranges ───── */}
      {lay > 0.01 && (
        <g>
          <Label x={R_X0} y={150} text="95% range" size={32} weight={750} o={g(S.r95)} />
          {g(S.zero) > 0.01 && (
            <g opacity={g(S.zero)}>
              <path d={`M${rx(0)},${ROW_A - 34} L${rx(0)},${ROW_B + 36}`} stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" />
              <Label x={rx(0)} y={ROW_B + 74} text="zero" size={28} anchor="middle" color={INK} />
            </g>
          )}
          <Label x={R_X0} y={ROW_A - 52} text="vs Workflow Memory" size={26} color={WM} weight={650} o={span(lay, 0.6, 1)} />
          {g(S.whiskA) > 0.01 &&
            (() => {
              const w = smooth(g(S.whiskA));
              const a = lerp(6.06, 0.76, w);
              const b = lerp(6.06, 11.36, w);
              return (
                <g>
                  <rect x={rx(a)} y={ROW_A - 9} width={rx(b) - rx(a)} height={18} rx={9} fill={CARD_HI} opacity={0.35} />
                  <path d={`M${rx(a)},${ROW_A - 16} L${rx(a)},${ROW_A + 16} M${rx(b)},${ROW_A - 16} L${rx(b)},${ROW_A + 16}`} stroke={CARD_HI} strokeWidth={4} strokeLinecap="round" />
                  <circle cx={rx(a)} cy={ROW_A} r={12 + 3 * Math.sin(t * 4)} fill="none" stroke={GREEN} strokeWidth={2.5} opacity={span(w, 0.8, 1) * (1 - g(S.rowB))} />
                </g>
              );
            })()}
          <circle cx={rx(6.06)} cy={ROW_A} r={9} fill={INK} opacity={lay} />
          <Label x={rx(0.76) + 4} y={ROW_A + 44} text="+0.76" size={26} weight={700} anchor="start" o={g(S.lo)} />
          <Label x={rx(11.36)} y={ROW_A + 44} text="+11.36" size={26} weight={700} anchor="end" o={g(S.hi)} />
          {g(S.rowB) > 0.01 && (
            <g opacity={g(S.rowB)}>
              <Label x={R_X0} y={ROW_B - 52} text="vs raw runs" size={26} color="#b8c0cc" weight={650} />
              {(() => {
                const w = smooth(g(S.whiskB));
                const a = lerp(2.84, -2.27, w);
                const b = lerp(2.84, 7.95, w);
                return (
                  <g>
                    {w > 0.01 && (
                      <g>
                        <rect x={rx(a)} y={ROW_B - 9} width={rx(b) - rx(a)} height={18} rx={9} fill="#a9b2c2" opacity={0.35} />
                        <path d={`M${rx(a)},${ROW_B - 16} L${rx(a)},${ROW_B + 16} M${rx(b)},${ROW_B - 16} L${rx(b)},${ROW_B + 16}`} stroke="#c3cad6" strokeWidth={4} strokeLinecap="round" />
                      </g>
                    )}
                    <circle cx={rx(2.84)} cy={ROW_B} r={9} fill={INK} />
                    <Label x={rx(2.84) + 40} y={ROW_B - 20} text="+2.84" size={34} weight={800} anchor="start" />
                    <Label x={rx(-2.27)} y={ROW_B + 44} text="−2.27" size={26} weight={700} anchor="middle" o={span(w, 0.6, 1)} />
                    <Label x={rx(7.95)} y={ROW_B + 44} text="+7.95" size={26} weight={700} anchor="middle" o={span(w, 0.6, 1)} />
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
