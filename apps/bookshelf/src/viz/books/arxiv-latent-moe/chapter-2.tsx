// Experts in a Smaller Room, chapter 2: the latent layer, top to bottom. A full-width cream token is squeezed by a gold
// gate to a quarter, the experts break into 128 then narrow and multiply to 512, six big become twenty-four small, a
// second gate stretches the token back out, and two shared experts stay full width beside it all.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  CastDefs,
  COST,
  GOLD,
  GOLD_LIT,
  Gate,
  Glow,
  Label,
  SLATE_LIT,
  SOFT,
  Slab,
  Strip,
  Tick,
  WIRE,
  WIRE_LIT,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'arxiv-latent-moe-2';

// ── the stack ──
const SX = 80; // strip left
const SW = 1120; // full width
const TOP_Y = 56;
const TOP_H = 30;
const G1 = [96, 152] as const;
const IN_Y = 160;
const IN_H = 22;
const QW = SW / 4; // 280
const QX = 640 - QW / 2;
const RX0 = 300;
const RW = 680;
const COLS = 32;
const RROWS = 4;
const RY0 = 206;
const RPITCH = 40;
const RH = 30;
const CPITCH = RW / COLS; // 21.25
const FULL_W = 17;
const SUB = CPITCH / 4;
const SLIM_W = 4.25;
const OUT_Y = 372;
const G2 = [402, 452] as const;
const BOT_Y = 460;
// the big full-width slab of line 0 (it breaks into the 128)
const BIG_Y = 350;
const BIG_H = 120;
const TILE_W = SW / COLS;
const TILE_H = BIG_H / RROWS;
// shared experts in the flanks
const SH_W = 180;
const SH_L = 96;
const SH_R = 1004;

// which experts light: six big (groups of four slims) and twenty-four small
const SIX = [
  [0, 3], [1, 11], [2, 6], [3, 20], [1, 26], [2, 15],
] as const;
const lcg = (k: number) => ((k * 2654435761) >>> 0) % 512;
const TWENTY4 = new Set<number>();
for (let k = 1; TWENTY4.size < 24; k++) TWENTY4.add(lcg(k * 7 + 3));

// meters (line 5)
const M_BASE = 470;
const M_FULL = 250;
const M1 = 720;
const M2 = 960;
const M_W = 130;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // line 0
  const stripIn = tl.channel('stripIn', 0);
  tl.tween(stripIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(0, 'four'), dur: 1.9, ease: ease.linear });
  const slabIn = vis(tl, 'slabIn', voice.on(0, 'Every'), undefined, 0.7);
  const vR = tl.channel('vR', 0);
  tl.tween(vR, 1, { at: voice.on(0, 'routed'), dur: 0.9, ease: ease.linear });
  const vS = tl.channel('vS', 0);
  tl.tween(vS, 1, { at: voice.on(0, 'shipped'), dur: 0.9, ease: ease.linear });
  const vM = tl.channel('vM', 0);
  tl.tween(vM, 1, { at: voice.on(0, 'multiplied'), dur: 1.0, ease: ease.linear });
  const verbs = tl.channel('verbs', 1);
  tl.tween(verbs, 0, { at: voice.end(0) + 0.2, dur: 0.5, ease: ease.move });

  // line 1
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.at(1) - 0.3, dur: 1.1, ease: ease.move });
  const gate1 = vis(tl, 'gate1', voice.on(1, 'one'), undefined, 0.7);
  const gate1Lbl = vis(tl, 'gate1Lbl', voice.on(1, 'one'), voice.at(3), 0.6, 0.5);
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.on(1, 'projects'), dur: 1.4, ease: ease.move });
  const qLbl = vis(tl, 'qLbl', voice.on(1, 'quarter'), voice.on(4, 'Only') - 0.4, 0.5, 0.4);
  const n1024 = vis(tl, 'n1024', voice.on(1, 'one thousand'), voice.at(3), 0.5, 0.5);
  const n4096 = tl.channel('n4096', 1);
  tl.tween(n4096, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });

  // line 2
  const morph = tl.channel('morph', 0);
  tl.tween(morph, 1, { at: voice.at(2), dur: 1.4, ease: ease.move });
  const narrow = tl.channel('narrow', 0);
  tl.tween(narrow, 1, { at: voice.on(2, 'live'), dur: 1.2, ease: ease.move });
  const copies = tl.channel('copies', 0);
  tl.tween(copies, 1, { at: voice.on(2, 'buys'), dur: 1.5, ease: ease.move });
  const cnt = tl.channel('cnt', 128);
  tl.tween(cnt, 512, { at: voice.on(2, 'five'), dur: 0.8, ease: ease.move });
  const cntVis = vis(tl, 'cntVis', voice.at(2) + 0.5, voice.at(4), 0.6, 0.5);

  // line 3
  const six = vis(tl, 'six', voice.on(3, 'six'), voice.on(3, 'twenty') - 0.1, 0.5, 0.5);
  const lit24 = vis(tl, 'lit24', voice.on(3, 'twenty'), voice.at(4), 0.6, 0.6);
  const sixLbl = vis(tl, 'sixLbl', voice.on(3, 'six'), voice.at(4), 0.5, 0.5);
  const t24Lbl = vis(tl, 't24Lbl', voice.on(3, 'twenty'), voice.at(4), 0.5, 0.5);
  const barA = tl.channel('barA', 0);
  tl.tween(barA, 1, { at: voice.on(3, 'Total'), dur: 0.8, ease: ease.move });
  const barB = tl.channel('barB', 0);
  tl.tween(barB, 1, { at: voice.on(3, 'per'), dur: 0.8, ease: ease.move });
  const same = vis(tl, 'same', voice.on(3, 'unchanged'), undefined, 0.5);
  const sliver = tl.channel('sliver', 0);
  tl.tween(sliver, 1, { at: voice.on(3, 'shape'), dur: 0.7, ease: ease.move });
  const bars = tl.channel('bars', 1);
  tl.tween(bars, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });

  // line 4
  const gate2 = vis(tl, 'gate2', voice.on(4, 'second'), undefined, 0.6);
  const gate2Lbl = vis(tl, 'gate2Lbl', voice.on(4, 'second'), voice.at(5), 0.6, 0.5);
  const outFlow = tl.channel('outFlow', 0);
  tl.tween(outFlow, 1, { at: voice.on(4, 'second') + 0.2, dur: 2.0, ease: ease.move });
  const shared = vis(tl, 'shared', voice.on(4, 'shared'), undefined, 0.8);
  const bypass = vis(tl, 'bypass', voice.on(4, 'stay'), undefined, 0.8);
  const routedLbl = tl.channel('routedLbl', 0);
  tl.tween(routedLbl, 1, { at: voice.on(4, 'Only'), dur: 0.5, ease: ease.enter });

  // line 5
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.at(5), dur: 1.2, ease: ease.move });
  tl.tween(shrink, 0, { at: voice.at(6), dur: 1.2, ease: ease.move });
  const meters = vis(tl, 'meters', voice.on(5, 'weights'), voice.at(6), 0.6, 0.5);
  const meter2 = vis(tl, 'meter2', voice.on(5, 'traffic'), voice.at(6), 0.6, 0.5);
  const level = tl.channel('level', 1);
  tl.tween(level, 0.25, { at: voice.on(5, 'fourfold'), dur: 0.9, ease: ease.move });
  tl.tween(level, 1, { at: voice.on(5, 'four'), dur: 1.4, ease: ease.move });
  const head1 = vis(tl, 'head1', voice.on(5, 'Squeeze'), voice.on(5, 'recommended'), 0.5, 0.4);
  const quarterM = vis(tl, 'quarterM', voice.on(5, 'fourfold'), voice.on(5, 'four'), 0.4, 0.4);
  const head2 = vis(tl, 'head2', voice.on(5, 'recommended'), voice.at(6), 0.5, 0.4);
  const fire24 = vis(tl, 'fire24', voice.on(5, 'four'), voice.at(6), 0.5, 0.6);
  const stdTick = tl.channel('stdTick', 0);
  tl.tween(stdTick, 1, { at: voice.on(5, 'standard'), dur: 0.6, ease: ease.draw });
  tl.tween(stdTick, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });

  // line 6
  const brain = vis(tl, 'brain', voice.on(6, 'quarter#2'), voice.on(6, 'experts') - 0.3, 0.5, 0.4);
  const glowAll = tl.channel('glowAll', 0);
  tl.tween(glowAll, 1, { at: voice.on(6, 'four'), dur: 1.8, ease: ease.linear });
  const finalLbl = vis(tl, 'finalLbl', voice.on(6, 'experts'), undefined, 0.6);
  const numsBack = vis(tl, 'numsBack', voice.at(6) + 1.2, undefined, 0.6);

  return {
    tl, life, stripIn, count, slabIn, vR, vS, vM, verbs, lift, gate1, gate1Lbl, squeeze, qLbl, n1024, n4096, morph, narrow,
    copies, cnt, cntVis, six, lit24, sixLbl, t24Lbl, barA, barB, same, sliver, bars, gate2, gate2Lbl, outFlow, shared,
    bypass, routedLbl, shrink, meters, meter2, level, head1, quarterM, head2, fire24, stdTick, brain, glowAll, finalLbl, numsBack,
  };
}
const scene = buildScene();

/** x of slim j (0..127) in the room */
const slimX = (j: number) => RX0 + j * SUB + (SUB - SLIM_W) / 2;

export function Render({ s }: { s: SceneState }) {
  const v = (ch: ChannelRef<number>) => s.get(ch);
  const life = v(scene.life);
  const lift = smooth(v(scene.lift));
  const squeeze = v(scene.squeeze);
  const morph = v(scene.morph);
  const narrow = smooth(v(scene.narrow));
  const copies = v(scene.copies);
  const shrink = smooth(v(scene.shrink));
  const six = v(scene.six);
  const lit24 = v(scene.lit24);
  const fire24 = v(scene.fire24);
  const glowAll = v(scene.glowAll);
  const outFlow = v(scene.outFlow);
  const shared = v(scene.shared);
  const bypass = v(scene.bypass);

  const layer: ReactNode[] = [];
  // the top strip (the token as it arrives)
  const sy = lerp(250, TOP_Y, lift);
  const sh = lerp(48, TOP_H, lift);
  const sweep = (p: number) => (p > 0 && p < 1 ? p : 0);
  const lit = sweep(v(scene.count)) || sweep(v(scene.vR)) || sweep(v(scene.vS)) || sweep(v(scene.vM));

  // shared-expert bypass behind everything
  if (bypass > 0.01) {
    for (const cx of [SH_L + SH_W / 2, SH_R + SH_W / 2]) {
      const dots: ReactNode[] = [];
      for (let k = 0; k < 7; k++) {
        const u = (life * 0.35 + k / 7) % 1;
        dots.push(<circle key={k} cx={cx} cy={lerp(TOP_Y + TOP_H, BOT_Y, u)} r={4} fill={CREAM} opacity={0.8 * Math.sin(Math.PI * u)} />);
      }
      layer.push(
        <g key={`by-${cx}`} opacity={bypass}>
          <rect x={cx - 22} y={TOP_Y + TOP_H} width={44} height={BOT_Y - TOP_Y - TOP_H} fill={CREAM} opacity={0.16} />
          {dots}
        </g>,
      );
    }
  }

  // gate 1
  layer.push(<Gate key="g1" uid={UID} cx={640} y1={G1[0]} y2={G1[1]} w1={SW} w2={QW} opacity={v(scene.gate1)} glow={bump(squeeze) + 0.15 * Math.sin(life * 1.3) + 0.15} />);
  layer.push(
    <Label key="g1l" x={640} y={134} size={26} color={GOLD_LIT} opacity={v(scene.gate1Lbl) * (1 - shrink)}>learned down-projection</Label>,
  );

  // the full-width expert slab of line 0, breaking into the room
  const slabIn = v(scene.slabIn);
  const vM = v(scene.vM);
  if (slabIn > 0.01 && morph < 0.5) {
    layer.push(
      <g key="big" opacity={slabIn * (1 - clamp01(morph * 3))}>
        <Slab uid={UID} x={SX} base={BIG_Y + BIG_H} w={SW} h={BIG_H * smooth(slabIn)} depth={12} tone="teal" fire={bump(vM) * 0.85} rows={4} />
        <Label x={640} y={BIG_Y + 72} size={30} opacity={1 - clamp01(morph * 3)}>the experts, full width</Label>
      </g>,
    );
  }
  // the room: 128 tiles → 128 full slabs → 128 slims → 512 slims
  if (morph > 0.001) {
    const rects: ReactNode[] = [];
    const m = smooth(morph);
    for (let r = 0; r < RROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const gx = RX0 + c * CPITCH + (CPITCH - FULL_W) / 2;
        const gy = RY0 + r * RPITCH;
        // big slab tile → full slab in the grid
        let x = lerp(SX + c * TILE_W, gx, m);
        let w = lerp(TILE_W, FULL_W, m);
        const y = lerp(BIG_Y + r * TILE_H, gy, m);
        const h = lerp(TILE_H, RH, m);
        // narrow to a quarter, to the first sub-column
        x = lerp(x, slimX(c * 4), narrow);
        w = lerp(w, SLIM_W, narrow);
        const tone = narrow > 0.5 ? 'gold' : 'teal';
        for (let k = 0; k < 4; k++) {
          if (k > 0 && copies <= 0) break;
          const j = c * 4 + k;
          const idx = r * 128 + j;
          const ck = k === 0 ? 1 : clamp01(copies * 1.6 - (k - 1) * 0.3);
          if (ck <= 0) continue;
          const xx = k === 0 ? x : lerp(x, slimX(j), smooth(ck));
          // firing: six big (groups) / twenty-four small / glow wave
          const inSix = SIX.some(([rr, cc]) => rr === r && cc === c);
          let fire = 0;
          if (TWENTY4.has(idx)) fire = Math.max(lit24, fire24);
          if (inSix && narrow > 0.5) fire = Math.max(fire, six);
          const wave = clamp01(1 - Math.abs(glowAll * 1.4 - 0.2 - j / 128) * 6);
          const tw = 0.82 + 0.18 * Math.sin(life * 1.1 + idx * 0.37);
          const base = tone === 'gold' ? mix('#6e5000', '#b88a10', tw) : mix('#215f5b', '#3fa7a0', tw);
          rects.push(
            <rect
              key={idx}
              x={xx}
              y={y}
              width={w}
              height={h}
              rx={Math.min(2, w / 3)}
              fill={mix(base, '#fff0c2', Math.max(fire, wave * 0.8))}
              opacity={k === 0 ? 1 : ck}
            />,
          );
        }
      }
    }
    layer.push(
      <g key="room">
        <Glow uid={UID} x={640} y={RY0 + 75} r={420} kind={narrow > 0.5 ? 'gold' : 'teal'} opacity={0.35} sy={0.3} />
        {rects}
      </g>,
    );
    // six big experts: outlines around their groups of four
    if (six > 0.01) {
      layer.push(
        <g key="sixbox" opacity={six}>
          {SIX.map(([r, c]) => (
            <rect key={`${r}-${c}`} x={RX0 + c * CPITCH - 0.5} y={RY0 + r * RPITCH - 3} width={CPITCH + 1} height={RH + 6} rx={3} fill="none" stroke={AMBER} strokeWidth={2.5} />
          ))}
        </g>,
      );
    }
  }

  // top strip
  layer.push(
    <g key="top" opacity={v(scene.stripIn)}>
      <Glow uid={UID} x={640} y={sy + sh / 2} r={620} kind="cream" opacity={0.3} sy={0.12} />
      <Strip x={SX} y={sy} w={SW} h={sh} cells={64} lit={lit} litW={0.12} count={lift > 0 ? 1 : 1} />
    </g>,
  );
  // squeezed copy flowing down through gate 1
  if (squeeze > 0.001) {
    const q = smooth(squeeze);
    const w = lerp(SW, QW, q);
    layer.push(<Strip key="in" x={640 - w / 2} y={lerp(TOP_Y, IN_Y, q)} w={w} h={lerp(TOP_H, IN_H, q)} cells={16} u={q} opacity={clamp01(squeeze * 6)} />);
  }
  // out: gold strip from the room, then stretched back to cream through gate 2
  layer.push(<Gate key="g2" uid={UID} cx={640} y1={G2[0]} y2={G2[1]} w1={QW} w2={SW} opacity={v(scene.gate2)} glow={bump(clamp01((outFlow - 0.3) / 0.7)) + 0.15 * Math.sin(life * 1.3 + 2) + 0.15} />);
  layer.push(
    <Label key="g2l" x={640} y={436} size={26} color={GOLD_LIT} opacity={v(scene.gate2Lbl) * (1 - shrink)}>learned up-projection</Label>,
  );
  if (outFlow > 0.001) {
    const a = clamp01(outFlow / 0.3);
    const b = smooth(clamp01((outFlow - 0.3) / 0.7));
    layer.push(<Strip key="out" x={QX} y={OUT_Y} w={QW} h={IN_H} cells={16} u={1} count={a} />);
    if (b > 0) {
      const w = lerp(QW, SW, b);
      layer.push(<Strip key="bot" x={640 - w / 2} y={lerp(OUT_Y, BOT_Y, b)} w={w} h={lerp(IN_H, TOP_H, b)} cells={b > 0.5 ? 64 : 16} u={1 - b} />);
    }
  }
  // shared experts in the flanks
  if (shared > 0.01) {
    for (const x of [SH_L, SH_R]) {
      layer.push(
        <g key={`sh-${x}`} opacity={shared}>
          <Slab uid={UID} x={x} base={RY0 + 150} w={SH_W} h={150 * smooth(shared)} depth={10} tone="cream" fire={0} rows={5} />
          <text x={x + SH_W / 2} y={RY0 + 68} fontSize={28} fontWeight={700} fill="#3b3222" textAnchor="middle" opacity={1 - shrink}>{x === SH_L ? 'shared' : 'full'}</text>
          <text x={x + SH_W / 2} y={RY0 + 100} fontSize={28} fontWeight={700} fill="#3b3222" textAnchor="middle" opacity={1 - shrink}>{x === SH_L ? 'experts' : 'width'}</text>
        </g>,
      );
    }
  }

  // labels that belong to the layer
  const n4096 = v(scene.n4096);
  const numsBack = v(scene.numsBack);
  const big = 1 - lift;
  const cntV = v(scene.cnt);
  const routed = v(scene.routedLbl);
  const brain = v(scene.brain);
  layer.push(
    <g key="nums">
      <Label x={lerp(640, 1130, lift)} y={lerp(196, 150, lift)} size={lerp(110, 44, lift)} weight={700} color={CREAM} opacity={Math.max(n4096 * clamp01(v(scene.count) * 3), numsBack) * (1 - shrink)}>
        {Math.round(4096 * smooth(v(scene.count))).toString()}
      </Label>
      <Label x={640} y={232} size={30} weight={500} color={SOFT} opacity={big * clamp01(v(scene.count) * 2 - 1)}>numbers wide</Label>
      <Label x={815} y={188} size={52} weight={700} color={GOLD_LIT} anchor="start" opacity={Math.max(v(scene.n1024), numsBack) * (1 - shrink)}>1024</Label>
      <Label x={QX - 16} y={180} size={28} color={GOLD_LIT} anchor="end" opacity={v(scene.qLbl) * (1 - shrink)}>¼ the width</Label>
      <Label x={QX - 16} y={180} size={28} color={GOLD_LIT} anchor="end" opacity={routed * (1 - brain) * (1 - shrink)}>routed: ¼ width</Label>
      <Label x={QX - 16} y={180} size={28} color={CREAM} anchor="end" opacity={brain}>a quarter of the brain?</Label>
      <Label x={1200} y={286} size={76} weight={700} color={GOLD_LIT} anchor="end" opacity={v(scene.cntVis)}>{Math.round(cntV).toString()}</Label>
      <Label x={1200} y={322} size={28} anchor="end" opacity={v(scene.cntVis)}>experts</Label>
    </g>,
  );
  // verbs (line 0)
  const verbs = v(scene.verbs);
  layer.push(
    <g key="verbs" opacity={verbs}>
      <Label x={300} y={334} size={30} color={CREAM} opacity={clamp01(v(scene.vR) * 3)}>routed</Label>
      <Label x={640} y={334} size={30} color={WIRE_LIT} opacity={clamp01(v(scene.vS) * 3)}>shipped</Label>
      <Label x={980} y={334} size={30} color={AMBER} opacity={clamp01(vM * 3)}>multiplied</Label>
    </g>,
  );

  // bars (line 3): routed math before and after, same height; the projections a sliver on top
  const bars = v(scene.bars);
  const out: ReactNode[] = [];
  if (bars > 0.01 && v(scene.sixLbl) > 0.01) {
    const B0 = 356;
    const BH = 100;
    const a = smooth(v(scene.barA)) * BH;
    const b = smooth(v(scene.barB)) * BH;
    const sl = smooth(v(scene.sliver)) * (BH / 9);
    out.push(
      <g key="bars" opacity={bars}>
        <Label x={176} y={206} size={24} weight={600} color={SOFT} opacity={clamp01(v(scene.barA) * 3)}>routed math</Label>
        <Label x={126} y={240} size={24} color={AMBER} opacity={v(scene.sixLbl)}>6 big</Label>
        <Label x={226} y={240} size={24} color={AMBER} opacity={v(scene.t24Lbl)}>24 small</Label>
        <rect x={98} y={B0 - a} width={56} height={a} rx={3} fill={TEAL_BAR} />
        <rect x={198} y={B0 - b} width={56} height={b} rx={3} fill={GOLD} />
        <rect x={198} y={B0 - b - sl} width={56} height={sl} rx={2} fill={COST} />
        <line x1={88} x2={264} y1={B0} y2={B0} stroke={SOFT} strokeOpacity={0.6 * clamp01(v(scene.barA) * 3)} strokeWidth={2} />
        <line x1={88} x2={264} y1={B0 - BH} y2={B0 - BH} stroke={CREAM} strokeOpacity={0.7 * v(scene.same)} strokeWidth={2} strokeDasharray="5 5" />
        <Label x={86} y={386} size={22} weight={600} color={COST} anchor="start" opacity={clamp01(v(scene.sliver) * 2)}>projections: +9% at 1T</Label>
      </g>,
    );
  }

  // line 5: meters beside the shrunken layer
  const meters = v(scene.meters);
  const heads = Math.max(v(scene.head1), v(scene.head2));
  if (meters > 0.01 || heads > 0.01) {
    const lv = v(scene.level);
    const qm = v(scene.quarterM);
    const tick = v(scene.stdTick);
    const meter = (x: number, name: string, color: string, glowK: 'slate' | 'wire', op: number) => {
      const h = M_FULL * lv;
      return (
        <g key={name} opacity={op}>
          <rect x={x - 4} y={M_BASE - M_FULL - 30} width={M_W + 8} height={M_FULL + 34} rx={14} fill="#10141b" stroke={SOFT} strokeOpacity={0.35} />
          <Glow uid={UID} x={x + M_W / 2} y={M_BASE - h / 2} r={h * 0.7 + 30} kind={glowK} opacity={0.4} sy={1.1} />
          <rect x={x + 8} y={M_BASE - h} width={M_W - 16} height={Math.max(0, h - 4)} rx={8} fill={color} />
          <rect x={x + 8} y={M_BASE - h} width={M_W - 16} height={Math.max(0, h - 4)} rx={8} fill={`url(#${UID}-shade)`} />
          <line x1={x - 14} x2={x + M_W + 14} y1={M_BASE - M_FULL} y2={M_BASE - M_FULL} stroke={CREAM} strokeWidth={2.5} strokeDasharray="7 6" />
          <Label x={x + M_W / 2} y={M_BASE - M_FULL - 46} size={26}>{name}</Label>
          <Label x={x + M_W / 2} y={M_BASE - h - 16} size={48} weight={700} color={CREAM} opacity={qm}>¼</Label>
        </g>
      );
    };
    out.push(
      <g key="meters">
        {meter(M1, 'weights hauled', SLATE_LIT, 'slate', meters)}
        {meter(M2, 'traffic shipped', WIRE, 'wire', v(scene.meter2))}
        <Label x={M2 + M_W + 22} y={M_BASE - M_FULL + 8} size={22} weight={500} color={SOFT} anchor="start" opacity={v(scene.meter2)}>standard</Label>
        <Label x={905} y={88} size={34} weight={700} color={GOLD_LIT} opacity={v(scene.head1)}>squeeze alone</Label>
        <Label x={905} y={88} size={34} weight={700} color={GOLD_LIT} opacity={v(scene.head2)}>recommended</Label>
        <Label x={905} y={124} size={26} weight={500} color={CREAM} opacity={v(scene.head1) * qm}>a quarter of the bytes</Label>
        <Label x={905} y={124} size={26} weight={500} color={CREAM} opacity={v(scene.head2) * clamp01(tick * 2)}>back to standard</Label>
        <Tick x={770} y={114} s={24} u={tick} />
      </g>,
    );
  }

  const tr = `translate(${lerp(0, 40 - 80 * 0.5, shrink)}, ${lerp(0, 150 - 56 * 0.5, shrink)}) scale(${lerp(1, 0.5, shrink)})`;
  return (
    <>
      <CastDefs uid={UID} />
      <g transform={tr}>{layer}</g>
      {out}
      <Label x={640} y={540} size={32} weight={700} color={GOLD_LIT} opacity={v(scene.finalLbl)}>only the routed path is squeezed</Label>
    </>
  );
}
const TEAL_BAR = '#3fa7a0';
export const vizScene = () => scene;
