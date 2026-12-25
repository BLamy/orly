// Experts in a Smaller Room, chapter 4: the receipts. Two tanks of parameters (standard and LatentMoE, the same size),
// then the paper's five benchmarks as bars drawn from zero, a dial to the efficient variant, the hybrid model, two
// trillion-scale towers with a slowdown gauge, a production model card, and the three ticks with an open question.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  CREAM,
  CastDefs,
  COST,
  GOLD,
  GOLD_LIT,
  Glow,
  INK,
  Label,
  RIGHT,
  SOFT,
  Tick,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'arxiv-latent-moe-4';
const TEAL_BAR = '#4cc3b9';

// ── the paper's numbers (Table 3, Table 4, Section 4.3.1) ──
const BENCH = ['MMLU Pro', 'MMLU', 'Code', 'Math', 'Commonsense'];
const STD = [29.26, 58.95, 40.33, 64.39, 74.32];
const LAT = [34.91, 62.23, 41.5, 64.88, 75.18];
const EFF = [34.75, 61.06, 40.68, 63.61, 73.72];
const HYB_STD = [48.3, 70.1];
const HYB_LAT = [52.87, 72.11];

// ── board geometry ──
const BX = 300; // bars start
const SC = 7; // px per point
const ROW_Y = [170, 240, 310, 380, 450];
const BIG_SC = 13;

// tanks: 3.2 px per billion parameters
const TK_SC = 3.2;
const TK_BASE = 450;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // line 0: two tanks
  const tanks = tl.channel('tanks', 0);
  tl.tween(tanks, 1, { at: 0, dur: 1.2, ease: ease.move });
  tl.tween(tanks, 0, { at: voice.at(1), dur: 0.8, ease: ease.move });
  const totals = vis(tl, 'totals', voice.on(0, 'ninety'), voice.at(1), 0.5, 0.5);
  const tokens = tl.channel('tokens', 0);
  tl.tween(tokens, 1, { at: voice.on(0, 'three'), dur: 1.3, ease: ease.move });
  const tokVis = vis(tl, 'tokVis', voice.on(0, 'three'), voice.at(1), 0.4, 0.5);
  const active = vis(tl, 'active', voice.on(0, 'same'), voice.at(1), 0.6, 0.5);
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(0, 'papers'), dur: 0.5, ease: ease.pop });
  tl.tween(stamp, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // line 1: five rows
  const legend = vis(tl, 'legend', voice.at(1) + 0.3, voice.on(3, 'On') - 0.2, 0.6, 0.4);
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(1, 'wins'), dur: 1.6, ease: ease.linear });
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.on(1, 'professional'), dur: 1.1, ease: ease.move });
  tl.tween(focus, 0, { at: voice.at(2), dur: 1.0, ease: ease.move });
  const six = tl.channel('six', 0);
  tl.tween(six, 1, { at: voice.on(1, 'almost'), dur: 0.5, ease: ease.pop });
  tl.tween(six, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  const v29 = vis(tl, 'v29', voice.on(1, 'twenty'), voice.end(2), 0.4, 0.4);
  const v35 = vis(tl, 'v35', voice.on(1, 'thirty'), voice.end(2), 0.4, 0.4);

  // line 2: the dial
  const dial = vis(tl, 'dial', voice.on(2, 'second'), voice.at(3), 0.5, 0.5);
  const turn = tl.channel('turn', 0);
  tl.tween(turn, 1, { at: voice.on(2, 'Tune'), dur: 2.0, ease: ease.move });
  const eff = tl.channel('eff', 0);
  tl.tween(eff, 1, { at: voice.on(2, 'matches'), dur: 1.4, ease: ease.linear });
  const meter = vis(tl, 'meter', voice.on(2, 'activating'), voice.at(3), 0.5, 0.5);
  const shrinkA = tl.channel('shrinkA', 0);
  tl.tween(shrinkA, 1, { at: voice.on(2, 'third'), dur: 1.2, ease: ease.move });
  const third = vis(tl, 'third', voice.on(2, 'third'), voice.at(3), 0.5, 0.5);
  const vals = vis(tl, 'vals', voice.on(2, 'five'), voice.at(3), 0.5, 0.5);
  const boardOut = tl.channel('boardOut', 1);
  tl.tween(boardOut, 0, { at: voice.on(3, 'On') - 0.3, dur: 0.5, ease: ease.move });

  // line 3: the hybrid
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(3, 'On'), dur: 0.9, ease: ease.move });
  tl.tween(flip, 0, { at: voice.on(3, 'four'), dur: 0.7, ease: ease.move });
  const hTotals = vis(tl, 'hTotals', voice.on(3, 'seventy'), voice.on(3, 'four'), 0.5, 0.5);
  const hHead = vis(tl, 'hHead', voice.on(3, 'hybrid'), voice.at(4), 0.5, 0.5);
  const hTok = tl.channel('hTok', 0);
  tl.tween(hTok, 1, { at: voice.on(3, 'trillion'), dur: 1.0, ease: ease.move });
  const hSame = vis(tl, 'hSame', voice.on(3, 'untouched'), voice.at(4), 0.5, 0.5);
  const hRow1 = tl.channel('hRow1', 0);
  tl.tween(hRow1, 1, { at: voice.on(3, 'four'), dur: 1.0, ease: ease.move });
  const hRow2 = tl.channel('hRow2', 0);
  tl.tween(hRow2, 1, { at: voice.on(3, 'two'), dur: 0.9, ease: ease.move });
  const hybOut = tl.channel('hybOut', 1);
  tl.tween(hybOut, 0, { at: voice.at(4), dur: 0.6, ease: ease.move });

  // line 4: the towers
  const proj = vis(tl, 'proj', voice.at(4) + 0.2, voice.at(5), 0.5, 0.5);
  const tLat = tl.channel('tLat', 0);
  tl.tween(tLat, 1, { at: voice.on(4, 'trillion'), dur: 1.0, ease: ease.move });
  const tStd = tl.channel('tStd', 0);
  tl.tween(tStd, 1, { at: voice.on(4, 'standard'), dur: 1.0, ease: ease.move });
  const tExtra = tl.channel('tExtra', 0);
  tl.tween(tExtra, 1, { at: voice.on(4, 'three'), dur: 1.0, ease: ease.move });
  const gauge = vis(tl, 'gauge', voice.on(4, 'run'), voice.at(5) + 1.0, 0.5, 0.6);
  const band = tl.channel('band', 0);
  tl.tween(band, 1, { at: voice.on(4, 'one'), dur: 2.2, ease: ease.move });
  const towersOut = tl.channel('towersOut', 1);
  tl.tween(towersOut, 0, { at: voice.at(5) + 1.0, dur: 0.8, ease: ease.move });

  // line 5: the card
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(5, 'architecture'), dur: 1.0, ease: ease.move });
  tl.tween(card, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  const cardTxt = vis(tl, 'cardTxt', voice.on(5, 'ships'), undefined, 0.5);
  const ultra = vis(tl, 'ultra', voice.on(5, 'major'), undefined, 0.6);
  const left = vis(tl, 'left', voice.on(5, 'receipts'), undefined, 0.6);

  // line 6: three ticks and an open column
  const tk1 = tl.channel('tk1', 0);
  tl.tween(tk1, 1, { at: voice.on(6, 'Better'), dur: 0.7, ease: ease.move });
  const tk2 = tl.channel('tk2', 0);
  tl.tween(tk2, 1, { at: voice.on(6, 'matched#2'), dur: 0.7, ease: ease.move });
  const tk3 = tl.channel('tk3', 0);
  tl.tween(tk3, 1, { at: voice.on(6, 'across'), dur: 0.8, ease: ease.move });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(6, 'what'), dur: 0.7, ease: ease.move });
  const sheet = vis(tl, 'sheet', voice.at(6), undefined, 0.6);

  return {
    tl, life, tanks, totals, tokens, tokVis, active, stamp, legend, rows, focus, six, v29, v35, dial, turn, eff, meter,
    shrinkA, third, vals, boardOut, flip, hTotals, hHead, hTok, hSame, hRow1, hRow2, hybOut, proj, tLat, tStd, tExtra,
    gauge, band, towersOut, card, cardTxt, ultra, left, tk1, tk2, tk3, open, sheet,
  };
}
const scene = buildScene();

/** a tank of parameters: a tall rounded vessel of dots, its active share lit at the bottom */
function Tank({ x, w, total, activeB, tone, grow, act, life }: { x: number; w: number; total: number; activeB: number; tone: 'cream' | 'gold'; grow: number; act: number; life: number }) {
  const h = total * TK_SC * smooth(grow);
  if (h < 1) return null;
  const ah = activeB * TK_SC * smooth(grow);
  const c = tone === 'cream' ? CREAM : GOLD_LIT;
  const shimmer = 0.75 + 0.25 * Math.sin(life * 1.6);
  return (
    <g>
      <Glow uid={UID} x={x + w / 2} y={TK_BASE - h / 2} r={w * 1.3} kind={tone === 'cream' ? 'cream' : 'gold'} opacity={0.35} sy={1.4} />
      <rect x={x} y={TK_BASE - h} width={w} height={h} rx={18} fill="#141920" stroke={c} strokeOpacity={0.7} strokeWidth={2} />
      <rect x={x + 6} y={TK_BASE - h + 6} width={w - 12} height={Math.max(0, h - 12)} rx={13} fill={`url(#${UID}-dots-${tone})`} />
      <rect x={x + 6} y={TK_BASE - ah - 6} width={w - 12} height={ah} rx={6} fill={c} opacity={act * shimmer} />
    </g>
  );
}

/** a horizontal bar from zero */
const hbar = (key: string, y: number, h: number, val: number, sc: number, fill: string, u: number, op = 1) =>
  val * sc * u > 0.5 ? <rect key={key} x={BX} y={y - h / 2} width={val * sc * u} height={h} rx={Math.min(6, h / 3)} fill={fill} opacity={op} /> : null;

export function Render({ s }: { s: SceneState }) {
  const v = (ch: ChannelRef<number>) => s.get(ch);
  const life = v(scene.life);
  const out: ReactNode[] = [];

  // ── line 0 (and line 3): the tanks ──
  const tanks = v(scene.tanks);
  const flip = v(scene.flip);
  if (tanks > 0.01) {
    const act = v(scene.active);
    const tot = v(scene.totals);
    const tk = smooth(v(scene.tokens));
    out.push(
      <g key="tanks" opacity={clamp01(tanks * 1.5)}>
        <Label x={410} y={112} size={34} weight={700} color={CREAM}>standard</Label>
        <Label x={870} y={112} size={34} weight={700} color={GOLD_LIT}>LatentMoE</Label>
        <Tank x={330} w={160} total={94.4} activeB={8.47} tone="cream" grow={tanks} act={act} life={life} />
        <Tank x={790} w={160} total={94.8} activeB={8.44} tone="gold" grow={tanks} act={act} life={life} />
        <Label x={312} y={290} size={56} weight={700} color={CREAM} anchor="end" opacity={tot}>94.4B</Label>
        <Label x={312} y={322} size={24} weight={500} color={SOFT} anchor="end" opacity={tot}>total</Label>
        <Label x={968} y={290} size={56} weight={700} color={GOLD_LIT} anchor="start" opacity={tot}>94.8B</Label>
        <Label x={968} y={322} size={24} weight={500} color={SOFT} anchor="start" opacity={tot}>total</Label>
        <Label x={312} y={440} size={30} weight={700} color={CREAM} anchor="end" opacity={act}>8.47B active</Label>
        <Label x={968} y={440} size={30} weight={700} color={GOLD_LIT} anchor="start" opacity={act}>8.44B active</Label>
        <Label x={640} y={270} size={60} weight={800} color={INK} opacity={v(scene.tokVis)}>{`${Math.round(300 * tk)}B`}</Label>
        <Label x={640} y={304} size={24} weight={500} color={SOFT} opacity={v(scene.tokVis)}>training tokens</Label>
      </g>,
    );
    // tokens raining into both tanks
    if (v(scene.tokVis) > 0.01) {
      const dots: ReactNode[] = [];
      for (let k = 0; k < 18; k++) {
        const u = (life * 0.7 + k / 18) % 1;
        const side = k % 2 === 0 ? 410 : 870;
        const x = lerp(640, side, u) + Math.sin(k * 3.1) * 14;
        const y = lerp(180, 150, u) + 120 * u * u - 30;
        dots.push(<circle key={k} cx={x} cy={y} r={3.5} fill={CREAM} opacity={v(scene.tokVis) * Math.sin(Math.PI * u) * 0.9} />);
      }
      out.push(<g key="rain">{dots}</g>);
    }
  }
  const stamp = v(scene.stamp);
  if (stamp > 0.01) {
    out.push(
      <g key="stamp" opacity={clamp01(stamp)} transform={`translate(640 520) scale(${0.85 + 0.15 * stamp}) translate(-640 -520)`}>
        <rect x={460} y={496} width={360} height={44} rx={10} fill="none" stroke={GOLD_LIT} strokeWidth={2} />
        <Label x={640} y={526} size={22} weight={700} color={GOLD_LIT}>the paper's numbers, replotted</Label>
      </g>,
    );
  }

  // ── lines 1–2: the board ──
  const boardOut = v(scene.boardOut);
  const legend = v(scene.legend);
  if (legend > 0.01 && boardOut > 0.01) {
    const rows = v(scene.rows);
    const focus = smooth(v(scene.focus));
    const eff = v(scene.eff);
    const els: ReactNode[] = [];
    BENCH.forEach((name, i) => {
      const u = smooth(stag(rows, i, 5, 1.5));
      if (u <= 0) return;
      const isPro = i === 0;
      const op = isPro ? 1 : 1 - focus;
      if (op <= 0.01) return;
      const cy = isPro ? lerp(ROW_Y[0], 300, focus) : ROW_Y[i];
      const sc = isPro ? lerp(SC, BIG_SC, focus) : SC;
      const bh = isPro ? lerp(18, 52, focus) : 18;
      const gap = isPro ? lerp(13, 32, focus) : 13;
      const e = smooth(stag(eff, i, 5, 1.5));
      const shift = e * 7;
      els.push(
        <g key={name} opacity={op}>
          <Label x={BX - 16} y={cy + 9 - (isPro ? focus * 4 : 0)} size={isPro ? lerp(26, 36, focus) : 26} weight={600} anchor="end">{name}</Label>
          {isPro && <Label x={BX - 16} y={cy + 40} size={22} weight={500} color={SOFT} anchor="end" opacity={focus}>professional knowledge</Label>}
          {hbar(`${name}-s`, cy - gap - shift, bh, STD[i], sc, CREAM, u)}
          {hbar(`${name}-l`, cy + gap - shift, bh, LAT[i], sc, GOLD, u)}
          {e > 0 && hbar(`${name}-e`, cy + gap + 20, 16, EFF[i], sc, TEAL_BAR, e)}
          {isPro && (
            <>
              <Label x={BX + STD[0] * sc + 14} y={cy - gap - shift + lerp(8, 14, focus)} size={lerp(22, 40, focus)} weight={700} anchor="start" color={CREAM} opacity={v(scene.v29)}>29.26</Label>
              <Label x={BX + LAT[0] * sc + 14} y={cy + gap - shift + lerp(8, 14, focus)} size={lerp(22, 40, focus)} weight={700} anchor="start" color={GOLD_LIT} opacity={v(scene.v35)}>34.91</Label>
            </>
          )}
        </g>,
      );
    });
    out.push(
      <g key="board" opacity={boardOut}>
        <line x1={BX} x2={BX} y1={132} y2={488} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
        <g opacity={legend}>
          <rect x={BX} y={78} width={22} height={22} rx={4} fill={CREAM} />
          <Label x={BX + 32} y={98} size={26} weight={600} anchor="start">standard</Label>
          <rect x={BX + 180} y={78} width={22} height={22} rx={4} fill={GOLD} />
          <Label x={BX + 212} y={98} size={26} weight={600} anchor="start" color={GOLD_LIT}>LatentMoE</Label>
          <rect x={BX + 380} y={78} width={22} height={22} rx={4} fill={TEAL_BAR} opacity={clamp01(eff * 3)} />
          <Label x={BX + 412} y={98} size={26} weight={600} anchor="start" color={TEAL_BAR} opacity={clamp01(eff * 3)}>efficient variant</Label>
        </g>
        {els}
        <Label x={1010} y={330} size={96} weight={800} color={GOLD_LIT} opacity={v(scene.six)}>+5.65</Label>
        <Label x={1010} y={372} size={26} weight={600} color={CREAM} opacity={v(scene.six)}>points</Label>
      </g>,
    );
    // the dial
    const dial = v(scene.dial);
    if (dial > 0.01) {
      const a = lerp(-50, 50, smooth(v(scene.turn)));
      const r = (a - 90) * (Math.PI / 180);
      out.push(
        <g key="dial" opacity={dial}>
          <circle cx={1060} cy={190} r={46} fill="#151a22" stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          <circle cx={1060} cy={190} r={36} fill="none" stroke={mix(GOLD_LIT, TEAL_BAR, smooth(v(scene.turn)))} strokeWidth={3} strokeOpacity={0.6} />
          <line x1={1060} y1={190} x2={1060 + 40 * Math.cos(r)} y2={190 + 40 * Math.sin(r)} stroke={mix(GOLD_LIT, TEAL_BAR, smooth(v(scene.turn)))} strokeWidth={6} strokeLinecap="round" />
          <Label x={990} y={132} size={24} weight={600} color={GOLD_LIT} opacity={1 - 0.5 * smooth(v(scene.turn))}>accuracy</Label>
          <Label x={1140} y={132} size={24} weight={600} color={TEAL_BAR} opacity={0.5 + 0.5 * smooth(v(scene.turn))}>efficiency</Label>
        </g>,
      );
    }
    // the active-parameter meter
    const meter = v(scene.meter);
    if (meter > 0.01) {
      const MB = 470;
      const MS = 22; // px per billion
      const sa = smooth(v(scene.shrinkA));
      const hE = lerp(8.47, 5.62, sa) * MS;
      out.push(
        <g key="meter" opacity={meter}>
          <rect x={960} y={MB - 8.47 * MS} width={56} height={8.47 * MS} rx={6} fill={CREAM} />
          <rect x={1046} y={MB - hE} width={56} height={hE} rx={6} fill={TEAL_BAR} />
          <rect x={1046} y={MB - 8.47 * MS} width={56} height={8.47 * MS - hE} rx={6} fill="none" stroke={TEAL_BAR} strokeOpacity={0.6 * sa} strokeDasharray="4 5" />
          <line x1={944} x2={1118} y1={MB} y2={MB} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={988} y={MB - 8.47 * MS - 12} size={28} weight={700} color={CREAM} opacity={v(scene.vals)}>8.47B</Label>
          <Label x={1074} y={MB - hE - 12} size={28} weight={700} color={TEAL_BAR} opacity={v(scene.vals)}>5.62B</Label>
          <Label x={1031} y={MB + 32} size={22} weight={500} color={SOFT}>active per token</Label>
          <Label x={1180} y={MB - 70} size={56} weight={800} color={TEAL_BAR} opacity={v(scene.third)}>−⅓</Label>
        </g>,
      );
    }
  }

  // ── line 3: the hybrid ──
  const hybOut = v(scene.hybOut);
  if (flip > 0.01 || (v(scene.hRow1) > 0.01 && hybOut > 0.01)) {
    const ft = smooth(flip);
    const hT = v(scene.hTotals);
    const r1 = smooth(v(scene.hRow1));
    const r2 = smooth(v(scene.hRow2));
    const tok = smooth(v(scene.hTok));
    const sq = `translate(640 0) scale(${Math.max(0.001, ft)} 1) translate(-640 0)`;
    out.push(
      <g key="hyb" opacity={hybOut}>
        <Label x={640} y={86} size={32} weight={700} color={CREAM} opacity={v(scene.hHead)}>hybrid 73B: state space + attention</Label>
        <g opacity={ft} transform={sq}>
          <Label x={410} y={170} size={30} weight={700} color={CREAM}>standard</Label>
          <Label x={870} y={170} size={30} weight={700} color={GOLD_LIT}>LatentMoE</Label>
          <Tank x={350} w={120} total={72.6} activeB={8.09} tone="cream" grow={1} act={0.6} life={life} />
          <Tank x={810} w={120} total={72.8} activeB={8.02} tone="gold" grow={1} act={0.6} life={life} />
          <Label x={332} y={330} size={48} weight={700} color={CREAM} anchor="end" opacity={hT}>72.6B</Label>
          <Label x={948} y={330} size={48} weight={700} color={GOLD_LIT} anchor="start" opacity={hT}>72.8B</Label>
          <Label x={640} y={330} size={52} weight={800} opacity={tok}>1T</Label>
          <Label x={640} y={362} size={24} weight={500} color={SOFT} opacity={tok}>training tokens</Label>
        </g>
        <g opacity={v(scene.hSame)}>
          <rect x={1030} y={150} width={30} height={24} rx={4} fill={GOLD_LIT} transform="translate(0 14)" />
          <path d="M1036,164 v-6 a9,9 0 0 1 18,0 v6" fill="none" stroke={GOLD_LIT} strokeWidth={4} />
          <Label x={1072} y={184} size={24} weight={600} anchor="start" color={GOLD_LIT}>same settings</Label>
        </g>
        {r1 > 0.01 && (
          <g>
            <Label x={BX - 16} y={262} size={32} weight={600} anchor="end">MMLU Pro</Label>
            {hbar('h1s', 232, 40, HYB_STD[0], SC * 1.3, CREAM, r1)}
            {hbar('h1l', 280, 40, HYB_LAT[0], SC * 1.3, GOLD, r1)}
            <Label x={BX + HYB_STD[0] * SC * 1.3 + 14} y={244} size={32} weight={700} anchor="start" color={CREAM} opacity={r1}>48.30</Label>
            <Label x={BX + HYB_LAT[0] * SC * 1.3 + 14} y={292} size={32} weight={700} anchor="start" color={GOLD_LIT} opacity={r1}>52.87</Label>
            <Label x={1130} y={286} size={64} weight={800} color={GOLD_LIT} opacity={r1}>+4.57</Label>
          </g>
        )}
        {r2 > 0.01 && (
          <g>
            <Label x={BX - 16} y={412} size={32} weight={600} anchor="end">MMLU</Label>
            {hbar('h2s', 382, 40, HYB_STD[1], SC * 1.3, CREAM, r2)}
            {hbar('h2l', 430, 40, HYB_LAT[1], SC * 1.3, GOLD, r2)}
            <Label x={BX + HYB_STD[1] * SC * 1.3 + 14} y={394} size={32} weight={700} anchor="start" color={CREAM} opacity={r2}>70.10</Label>
            <Label x={BX + HYB_LAT[1] * SC * 1.3 + 14} y={442} size={32} weight={700} anchor="start" color={GOLD_LIT} opacity={r2}>72.11</Label>
            <Label x={1180} y={436} size={56} weight={800} color={GOLD_LIT} opacity={r2}>+2.01</Label>
          </g>
        )}
        {r1 > 0.01 && <line x1={BX} x2={BX} y1={200} y2={470} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />}
      </g>,
    );
  }

  // ── line 4: the towers ──
  const towersOut = v(scene.towersOut);
  const tLat = smooth(v(scene.tLat));
  if (tLat > 0.01 && towersOut > 0.01) {
    const TB = 450;
    const TS = 260; // px per trillion
    const hl = TS * tLat;
    const hs = TS * smooth(v(scene.tStd));
    const he = TS * 0.35 * smooth(v(scene.tExtra));
    const g = v(scene.gauge);
    const band = smooth(v(scene.band));
    const gx = (k: number) => 880 + ((k - 1) / 3) * 300;
    out.push(
      <g key="towers" opacity={towersOut}>
        <Label x={640} y={530} size={22} weight={500} color={SOFT} opacity={v(scene.proj)}>a simulator projection, not a measurement</Label>
        <Glow uid={UID} x={420} y={TB - hl / 2} r={150} kind="gold" opacity={0.35} sy={1.3} />
        <rect x={350} y={TB - hl} width={140} height={hl} rx={8} fill={GOLD} />
        <rect x={350} y={TB - hl} width={140} height={hl} rx={8} fill={`url(#${UID}-shade)`} />
        <rect x={580} y={TB - hs} width={140} height={hs} rx={8} fill={CREAM} opacity={0.92} />
        {he > 0.5 && <rect x={580} y={TB - hs - he} width={140} height={he} rx={6} fill={COST} fillOpacity={0.18} stroke={COST} strokeWidth={2.5} strokeDasharray="6 5" strokeDashoffset={-life * 10} />}
        <line x1={320} x2={750} y1={TB} y2={TB} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
        <Label x={420} y={TB - hl - 16} size={40} weight={800} color={GOLD_LIT} opacity={tLat}>1T</Label>
        <Label x={420} y={TB + 36} size={26} weight={600} color={GOLD_LIT} opacity={tLat}>LatentMoE</Label>
        <Label x={650} y={TB + 36} size={26} weight={600} color={CREAM} opacity={clamp01(hs / 40)}>standard</Label>
        <Label x={650} y={TB - hs - he - 16} size={40} weight={800} color={CREAM} opacity={clamp01(he / 30)}>1.35T</Label>
        <Label x={732} y={TB - hs - he / 2 + 10} size={30} weight={700} color={COST} anchor="start" opacity={clamp01(he / 30)}>+350B</Label>
        {g > 0.01 && (
          <g opacity={g}>
            <line x1={gx(1)} x2={gx(4)} y1={330} y2={330} stroke={SOFT} strokeOpacity={0.5} strokeWidth={3} strokeLinecap="round" />
            {[1, 2, 3, 4].map((k) => (
              <g key={k}>
                <line x1={gx(k)} x2={gx(k)} y1={322} y2={338} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
                <Label x={gx(k)} y={368} size={22} weight={500} color={SOFT}>{`${k}×`}</Label>
              </g>
            ))}
            <rect x={gx(1.24)} y={318} width={(gx(3.46) - gx(1.24)) * band} height={24} rx={8} fill={COST} opacity={0.85} />
            <circle cx={gx(1)} cy={330} r={10} fill={GOLD_LIT} />
            <Label x={gx(2.35)} y={290} size={32} weight={800} color={COST} opacity={clamp01(band * 2 - 0.5)}>1.24× to 3.46× slower</Label>
            <Label x={gx(2.5)} y={404} size={22} weight={500} color={SOFT}>time per token</Label>
          </g>
        )}
      </g>,
    );
  }

  // ── line 5: the card ──
  const card = smooth(v(scene.card));
  if (card > 0.01) {
    const y0 = lerp(220, 150, card);
    const ct = v(scene.cardTxt);
    const ul = v(scene.ultra);
    out.push(
      <g key="card" opacity={card}>
        <Label x={640} y={98} size={32} weight={700} color={GOLD_LIT} opacity={v(scene.left)}>the receipts left the paper</Label>
        <Glow uid={UID} x={600} y={y0 + 130} r={360} kind="gold" opacity={0.3 + 0.2 * v(scene.left)} sy={0.5} />
        <rect x={330} y={y0} width={540} height={270} rx={24} fill="#171c24" stroke={GOLD_LIT} strokeWidth={2.5} />
        <Label x={380} y={y0 + 56} size={24} weight={600} color={SOFT} anchor="start" opacity={ct}>NVIDIA</Label>
        <Label x={380} y={y0 + 112} size={48} weight={800} anchor="start" opacity={ct}>Nemotron 3 Super</Label>
        <Label x={380} y={y0 + 164} size={30} weight={600} color={CREAM} anchor="start" opacity={ct}>120B total · 12B active</Label>
        <g opacity={ct}>
          <rect x={380} y={y0 + 192} width={250} height={50} rx={25} fill={GOLD} />
          <text x={505} y={y0 + 226} fontSize={26} fontWeight={700} fill="#1a1406" textAnchor="middle">uses LatentMoE</text>
        </g>
        <g opacity={ul} transform={`translate(${lerp(40, 0, ul)} 0)`}>
          <rect x={910} y={y0 + 70} width={280} height={120} rx={20} fill="#171c24" stroke={GOLD_LIT} strokeOpacity={0.7} strokeWidth={2} />
          <Label x={1050} y={y0 + 118} size={22} weight={600} color={SOFT}>same family</Label>
          <Label x={1050} y={y0 + 158} size={32} weight={800}>Nemotron 3 Ultra</Label>
        </g>
      </g>,
    );
  }

  // ── line 6: the three ticks ──
  const sheet = v(scene.sheet);
  if (sheet > 0.01) {
    const t1 = smooth(v(scene.tk1));
    const t2 = smooth(v(scene.tk2));
    const t3 = smooth(v(scene.tk3));
    const op = smooth(v(scene.open));
    const MS = 3.2;
    out.push(
      <g key="sheet" opacity={sheet}>
        <rect x={120} y={84} width={1040} height={420} rx={22} fill={`url(#${UID}-page)`} stroke={SOFT} strokeOpacity={0.25} />
        <Tick x={180} y={170} s={34} u={t1} color={RIGHT} />
        <Label x={220} y={180} size={32} weight={700} anchor="start" opacity={t1}>more accuracy, same cost</Label>
        <rect x={680} y={200 - 29.26 * MS * t1} width={40} height={29.26 * MS * t1} rx={4} fill={CREAM} />
        <rect x={730} y={200 - 34.91 * MS * t1} width={40} height={34.91 * MS * t1} rx={4} fill={GOLD} />
        <Tick x={180} y={300} s={34} u={t2} color={RIGHT} />
        <Label x={220} y={310} size={32} weight={700} anchor="start" opacity={t2}>same accuracy, lower cost</Label>
        <rect x={680} y={330 - 8.47 * 10 * t2} width={40} height={8.47 * 10 * t2} rx={4} fill={CREAM} />
        <rect x={730} y={330 - 5.62 * 10 * t2} width={40} height={5.62 * 10 * t2} rx={4} fill={TEAL_BAR} />
        <Label x={786} y={326} size={22} weight={500} color={SOFT} anchor="start" opacity={t2}>active</Label>
        <Label x={786} y={196} size={22} weight={500} color={SOFT} anchor="start" opacity={t1}>MMLU Pro</Label>
        <Tick x={180} y={430} s={34} u={t3} color={RIGHT} />
        <Label x={220} y={440} size={32} weight={700} anchor="start" opacity={t3}>works at three scales</Label>
        {['95B', '73B', '1T'].map((c, k) => {
          const a = clamp01(t3 * 3 - k);
          return (
            <g key={c} opacity={a}>
              <rect x={590 + k * 100} y={408} width={86} height={44} rx={22} fill="none" stroke={GOLD_LIT} strokeWidth={2} />
              <Label x={633 + k * 100} y={439} size={24} weight={700} color={GOLD_LIT}>{c}</Label>
            </g>
          );
        })}
        <g opacity={op}>
          <rect x={940} y={110} width={200} height={370} rx={16} fill="none" stroke={CREAM} strokeOpacity={0.7} strokeWidth={2} strokeDasharray="8 7" />
          <Label x={1040} y={300} size={110} weight={800} color={CREAM}>?</Label>
          <Label x={1040} y={150} size={26} weight={700} color={CREAM}>what does it</Label>
          <Label x={1040} y={182} size={26} weight={700} color={CREAM}>give up?</Label>
        </g>
      </g>,
    );
  }

  return (
    <>
      <CastDefs uid={UID} />
      <defs>
        <pattern id={`${UID}-dots-cream`} width={9} height={9} patternUnits="userSpaceOnUse">
          <circle cx={4.5} cy={4.5} r={1.7} fill={CREAM} opacity={0.55} />
        </pattern>
        <pattern id={`${UID}-dots-gold`} width={9} height={9} patternUnits="userSpaceOnUse">
          <circle cx={4.5} cy={4.5} r={1.7} fill={GOLD_LIT} opacity={0.6} />
        </pattern>
      </defs>
      {out}
    </>
  );
}
export const vizScene = () => scene;
