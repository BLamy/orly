// Four Tokens Ahead, chapter 3: on a strip of eight token positions, a predicted concept is repeated four times and
// slid one position back so it can never see the tokens it predicts; then the decoder, the routes between modules and
// the three objectives are built over the same strip, and it ends on the concept arriving one chunk behind.
import { Camera, Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Arc,
  Bead,
  CODE,
  CODE_LIT,
  CONCEPT_LIT,
  CastDefs,
  DIM,
  ExampleTag,
  INK,
  SOFT,
  TEXT,
  TROUBLE,
  Token,
  Txt,
  bump,
  clamp01,
  head,
  lerp,
  span,
  win,
} from './cast';

const ID = 'ncp-archpreview-3';
const voice = voiceTrack(recording);

// ── geometry (world units; the camera pulls back from line 5 to line 10) ────
const N = 8;
const TS = 72;
const PITCH = 96;
const TOK_Y = 440;
const X = (i: number) => 640 + (i - 3.5) * PITCH;
const CA = (X(0) + X(3)) / 2;
const CB = (X(4) + X(7)) / 2;
const LANE_Y = 210; // the history and the predicted concept
const COPY_Y = 318; // the repeated copies, one per token
const COPY_R = 26;
const LEFT = X(0) - TS / 2; // 268
const RIGHT = X(7) + TS / 2; // 1012
const CAM_FAR = { x: 760, y: 300, k: 0.9 };
const toScreen = (wx: number, wy: number) => ({ x: (wx - CAM_FAR.x) * CAM_FAR.k + 640, y: (wy - CAM_FAR.y) * CAM_FAR.k + 360 });
// decoder plates in lines 5–6, then the three bands of line 7
const plateY5 = (l: number) => 280 - l * 13.6; // l = 0 (layer 1) … 15 (layer 16)
const BANDS = {
  dec: { y0: 64, y1: 160, n: 16 },
  con: { y0: 196, y1: 246, n: 8 },
  enc: { y0: 286, y1: 382, n: 16 },
};
const bandMid = (b: { y0: number; y1: number }) => (b.y0 + b.y1) / 2;
// depth routes of line 6: into layer 13 from layers 4, 8, 11 (signs only: the paper gives no values)
const DEPTH = [
  { from: 3, sign: '+' },
  { from: 7, sign: '−' },
  { from: 10, sign: '+' },
];
const DEPTH_TO = 12;

// ── times ───────────────────────────────────────────────────────────────────
const t = {
  completed: voice.on(0, 'completed'),
  l1: voice.at(1),
  shorter: voice.on(1, 'shorter'),
  predict1: voice.on(1, 'predict'),
  e1: voice.end(1),
  l2: voice.at(2),
  guide: voice.on(2, 'guide'),
  repeats: voice.on(2, 'repeats'),
  l3: voice.at(3),
  delay: voice.on(3, 'delay'),
  leak: voice.on(3, 'leak'),
  supposed: voice.on(3, 'supposed'),
  e3: voice.end(3),
  fed: voice.on(4, 'fed'),
  last: voice.on(4, 'last'),
  first: voice.on(4, 'first'),
  zero: voice.on(4, 'zero'),
  e4: voice.end(4),
  l5: voice.at(5),
  added: voice.on(5, 'added'),
  decoder: voice.on(5, 'sixteen'),
  reads: voice.on(5, 'reads'),
  e5: voice.end(5),
  l6: voice.at(6),
  depth: voice.on(6, 'across'),
  routes6: voice.on(6, 'intra'),
  mix: voice.on(6, 'mix'),
  newest: voice.on(6, 'newest'),
  e6: voice.end(6),
  l7: voice.at(7),
  intoCon: voice.on(7, 'aligned'),
  both: voice.on(7, 'both'),
  e7: voice.end(7),
  l8: voice.at(8),
  ntp: voice.on(8, 'next token'),
  ncp: voice.on(8, 'next concept'),
  vq: voice.on(8, 'vector'),
  e8: voice.end(8),
  l9: voice.at(9),
  tloss: voice.on(9, 'token loss'),
  dense: voice.on(9, 'dense'),
  closs: voice.on(9, 'concept loss'),
  teaches: voice.on(9, 'encoder'),
  e9: voice.end(9),
  l10: voice.at(10),
  cost: voice.on(10, 'cost'),
  ops: voice.on(10, 'operation'),
  memory: voice.on(10, 'memory traffic'),
  kernel: voice.on(10, 'kernel'),
  higher: voice.on(10, 'real runtime'),
  e10: voice.end(10),
  l11: voice.at(11),
  wRepeat: voice.on(11, 'repeat'),
  wShift: voice.on(11, 'shift'),
  wFuse: voice.on(11, 'fuse'),
  arrives: voice.on(11, 'the concept'),
  dur: voice.duration,
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, t.dur, { at: 0, dur: t.dur, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Band({ y0, y1, n, x0, x1, color, glow, opacity }: { y0: number; y1: number; n: number; x0: number; x1: number; color: string; glow: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const step = (y1 - y0) / n;
  return (
    <g opacity={opacity}>
      <rect x={x0 - 10} y={y0 - 8} width={x1 - x0 + 20} height={y1 - y0 + 12} rx={12} fill="#12171d" stroke={color} strokeOpacity={0.55 + 0.45 * glow} strokeWidth={2.5 + 2 * glow} />
      {glow > 0.01 && <rect x={x0 - 10} y={y0 - 8} width={x1 - x0 + 20} height={y1 - y0 + 12} rx={12} fill={color} opacity={0.16 * glow} />}
      {Array.from({ length: n }, (_, k) => (
        <line key={k} x1={x0} x2={x1} y1={y0 + (k + 0.5) * step} y2={y0 + (k + 0.5) * step} stroke={color} strokeOpacity={0.35 + 0.35 * glow} strokeWidth={Math.min(3, step * 0.45)} strokeLinecap="round" />
      ))}
    </g>
  );
}

function BandName({ x, y, name, layers, color }: { x: number; y: number; name: string; layers: string; color: string }) {
  return (
    <text x={x} y={y - 12} fontSize={30} textAnchor="end" dominantBaseline="middle" fontFamily={colors.font.ui} fontWeight={600} stroke="rgba(6,8,10,0.85)" strokeWidth={4} paintOrder="stroke">
      <tspan fill={color}>
        {name}
      </tspan>
      <tspan x={x} dy={31} fontSize={24} fill={SOFT}>
        {layers}
      </tspan>
    </text>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── camera ──
  const pull = win(T, t.l5, 1.3, ease.move) * (1 - win(T, t.l11 - 0.3, 1.2, ease.move));
  const cam = { x: lerp(640, CAM_FAR.x, pull), y: lerp(360, CAM_FAR.y, pull), k: lerp(1, CAM_FAR.k, pull) };

  // ── line 0–1: history, the concept module, the predicted slot ──
  const histA = span(T, 0.2, t.l3 + 0.3, 0.5, 0.6);
  const ghostA = span(T, 0.2, t.predict1 - 0.1, 0.5, 0.5);
  const modA = span(T, t.l1 - 0.05, t.l3 + 0.3, 0.6, 0.6);
  const modLayers = win(T, t.l1 - 0.05, 1.0, ease.linear);
  const flowU = win(T, t.shorter - 0.1, 0.9, ease.draw);
  const slotU = win(T, t.predict1 - 0.1, 0.5, ease.pop);
  const fillU = win(T, t.predict1 + 0.6, 0.6, ease.move);

  // ── line 2: repeat × 4, line 4: shift one left; line 11 repeats the whole move ──
  const rep = win(T, t.repeats - 0.1, 0.9, ease.move) * (1 - win(T, t.l11 - 0.3, 0.5, ease.move)) + win(T, t.wRepeat - 0.1, 0.7, ease.move);
  const shift = win(T, t.fed - 0.05, 1.0, ease.move) * (1 - win(T, t.l11 - 0.3, 0.5, ease.move)) + win(T, t.wShift - 0.1, 0.7, ease.move);
  const second = win(T, t.fed + 0.6, 0.8, ease.move) * (1 - win(T, t.l11 - 0.3, 0.5, ease.move)) + win(T, t.wShift + 0.1, 0.7, ease.move);
  const zeroU = (i: number) => win(T, t.first - 0.05 + i * 0.15, 0.4, ease.pop) * (1 - win(T, t.l11 - 0.3, 0.5, ease.move)) + win(T, t.wShift + i * 0.08, 0.4, ease.pop);
  const zeroA = (i: number) => Math.min(1, zeroU(i)) * (T < t.l6 + 0.4 || T > t.l11 ? 1 : 1 - win(T, t.l6 + 0.4, 0.6, ease.move));
  const lane11 = win(T, t.l11 - 0.05, 0.5); // the predicted bead returns in line 11
  const copiesA = span(T, t.repeats - 0.1, t.l6 + 0.4, 0.3, 0.6) + (T >= t.l11 ? win(T, t.wRepeat - 0.1, 0.3) : 0);
  const predBeadA = (span(T, t.predict1 - 0.1, t.repeats + 0.5, 0.4, 0.4) + span(T, t.l11 - 0.05, t.wRepeat + 0.5, 0.4, 0.4)) * (1 - rep * 0.999);

  // ── line 3: the leak ──
  const leakU = win(T, t.leak - 0.1, 0.6, ease.draw);
  const leakA = span(T, t.leak - 0.1, t.fed - 0.2, 0.3, 0.5);
  const gateU = win(T, t.supposed - 0.05, 0.5, ease.pop);

  // ── line 5: fuse and the decoder plates ──
  const plus = span(T, t.added - 0.05, t.l6 + 0.4, 0.4, 0.6) + win(T, t.wFuse - 0.05, 0.5);
  const tintU = span(T, t.added - 0.05, t.l7, 0.6, 0.8) + win(T, t.wFuse - 0.05, 0.6);
  const platesA = win(T, t.decoder - 0.05, 0.9, ease.linear) * (1 - win(T, t.l11 - 0.5, 0.6, ease.move));
  const readsU = win(T, t.reads - 0.05, 2.0, ease.linear);
  const railA = span(T, t.reads - 0.05, t.l6 + 0.4, 0.4, 0.5);

  // ── line 6: routes across depth ──
  const arcsA = span(T, t.depth - 0.05, t.l7 - 0.1, 0.4, 0.5);
  const arcU = (k: number) => win(T, t.routes6 - 0.05 + k * 0.55, 0.8, ease.draw);
  const newestU = win(T, t.newest - 0.1, 0.5, ease.draw);

  // ── line 7+: three bands ──
  const bandU = win(T, t.l7 - 0.05, 1.2, ease.move);
  const bandsA = (1 - win(T, t.l11 - 0.5, 0.6, ease.move)) * win(T, t.l7 - 0.05, 0.6);
  const route1 = win(T, t.intoCon - 0.05, 0.9, ease.draw);
  const route2 = win(T, t.both - 0.05, 1.0, ease.draw);
  const routePulse = bump(T, t.cost - 0.1, 0.9);
  const g1 = win(T, t.ntp - 0.05, 0.6, ease.move);
  const g2 = win(T, t.ncp - 0.05, 0.6, ease.move);
  const g3 = win(T, t.vq - 0.05, 0.6, ease.move);
  const gaugesA = 1 - win(T, t.l9 + 0.2, 0.5, ease.move);
  const dense = win(T, t.dense - 0.1, 0.9, ease.move);
  const denseA = span(T, t.dense - 0.1, t.l10 + 0.3, 0.5, 0.6);
  const closs = win(T, t.closs - 0.05, 1.0, ease.draw);
  const clossA = span(T, t.closs - 0.05, t.l10 + 0.3, 0.4, 0.6);

  // ── line 10: what the operation count leaves out ──
  const costA = span(T, t.ops - 0.05, t.l11 - 0.3, 0.5, 0.6);
  const opsU = win(T, t.ops - 0.05, 0.7, ease.move);
  const memU = win(T, t.memory - 0.05, 0.6, ease.move);
  const kerU = win(T, t.kernel - 0.05, 0.6, ease.move);
  const higherU = win(T, t.higher - 0.05, 0.6, ease.move);

  // ── line 11 words ──
  const tagU = (at: number) => win(T, at - 0.05, 0.4, ease.pop);

  // band geometry morph: plates (line 5) → decoder band (line 7)
  const decPlateY = (l: number) => lerp(plateY5(l), BANDS.dec.y1 - (l + 0.5) * ((BANDS.dec.y1 - BANDS.dec.y0) / 16), bandU);

  const breathe = 0.5 + 0.5 * Math.sin(T * 1.8);

  // copies: positions 4..7, sliding to 3..6
  const copyX = (j: number) => lerp(CB, lerp(X(4 + j), X(3 + j), shift), rep);
  const copyY = lerp(LANE_Y, COPY_Y, rep);

  const tokens = [];
  for (let i = 0; i < N; i++) {
    const fedHere = i >= 3 ? 1 : 0;
    const lit = Math.min(1, (i < 4 ? bump(T, t.completed, 0.9) : 0) + (i >= 4 ? leakA * leakU * 0.8 : 0) + dense * denseA * 0.7 * (0.6 + 0.4 * Math.sin(T * 4 + i)));
    tokens.push(<Token key={i} id={ID} x={X(i)} y={TOK_Y} size={TS} lit={lit} tint={clamp01(tintU) * 0.4 * fedHere} dim={i >= 4 ? ghostA * 0.5 : 0} opacity={win(T, 0.02 + i * 0.04, 0.5)} />);
  }

  return (
    <g>
      <Camera {...cam}>
        <CastDefs id={ID} />

        {/* decoder plates (line 5), which become the top band (line 7) */}
        {platesA > 0.01 && (
          <g opacity={platesA}>
            {bandU > 0.01 && (
              <rect x={LEFT - 10} y={BANDS.dec.y0 - 8} width={RIGHT - LEFT + 20} height={BANDS.dec.y1 - BANDS.dec.y0 + 12} rx={12} fill="#12171d" stroke={TEXT} strokeOpacity={0.5 + 0.5 * (g1 * gaugesA + dense * denseA)} strokeWidth={2.5} opacity={bandU} />
            )}
            {Array.from({ length: 16 }, (_, l) => {
              const y = decPlateY(l);
              const isTo = l === DEPTH_TO && arcsA > 0.01;
              const fedLayer = readsU * 16 > l ? 1 : 0;
              const src = DEPTH.findIndex((d) => d.from === l);
              const srcU = src >= 0 ? arcU(src) * arcsA : 0;
              const prevU = l === DEPTH_TO - 1 ? newestU * arcsA : 0;
              const fill = src >= 0 && srcU > 0.01 ? (DEPTH[src].sign === '−' ? TROUBLE : CONCEPT_LIT) : isTo ? '#ffffff' : SOFT;
              return (
                <g key={l} opacity={clamp01(platesA * 16 - l * 0.6)}>
                  <rect x={LEFT} y={y - lerp(4, 1.5, bandU)} width={RIGHT - LEFT} height={lerp(8, 3, bandU)} rx={3} fill={fill} opacity={Math.min(1, (isTo ? 0.9 : 0.24) + 0.25 * fedLayer * railA + 0.4 * dense * denseA + 0.7 * srcU + 0.4 * prevU)} />
                </g>
              );
            })}
          </g>
        )}
        {/* token state columns rising through the decoder */}
        {platesA > 0.01 && bandU < 0.99 && (
          <g opacity={platesA * (1 - bandU)}>
            {Array.from({ length: N }, (_, i) => (
              <line key={i} x1={X(i)} x2={X(i)} y1={plateY5(15) - 8} y2={TOK_Y - TS / 2 - 6} stroke={TEXT} strokeOpacity={0.18} strokeWidth={10} />
            ))}
          </g>
        )}

        {/* the concept and encoder bands of line 7 */}
        <Band {...BANDS.con} x0={LEFT} x1={RIGHT} color={CONCEPT_LIT} glow={Math.max(g2 * gaugesA, closs * clossA, routePulse)} opacity={bandsA * bandU} />
        <Band {...BANDS.enc} x0={LEFT} x1={RIGHT} color={SOFT} glow={Math.max(dense * denseA, closs * clossA * 0.9, g3 * gaugesA * 0.6, routePulse)} opacity={bandsA * win(T, t.l7 + 0.2, 0.9, ease.move)} />
        {bandsA * bandU > 0.01 && (
          <g opacity={bandsA * bandU}>
            {[CA, CB].map((cx, k) => (
              <Bead key={k} id={ID} x={cx} y={bandMid(BANDS.con)} r={18} glow={0.2 + 0.6 * Math.max(g2 * gaugesA, closs * clossA)} />
            ))}
            <BandName x={LEFT - 26} y={bandMid(BANDS.dec)} name="decoder" layers="16 layers" color={TEXT} />
            <BandName x={LEFT - 26} y={bandMid(BANDS.con)} name="concept" layers="8 layers" color={CONCEPT_LIT} />
            <BandName x={LEFT - 26} y={bandMid(BANDS.enc)} name="encoder" layers="16 layers" color={TEXT} />
          </g>
        )}
        {/* cross-module routes */}
        {bandsA > 0.01 && route1 > 0.01 && (
          <g opacity={bandsA}>
            {[0, 1].map((c) =>
              [0, 1, 2, 3].map((q) => {
                const xs = X(c * 4 + q);
                const xe = c === 0 ? CA : CB;
                const u = route1;
                return (
                  <line key={`${c}${q}`} x1={xs} y1={BANDS.enc.y0 - 6} x2={lerp(xs, xe, u)} y2={lerp(BANDS.enc.y0 - 6, BANDS.con.y1 + 14, u)} stroke={CONCEPT_LIT} strokeWidth={3 + 2 * routePulse} strokeLinecap="round" opacity={0.85} />
                );
              }),
            )}
          </g>
        )}
        {bandsA > 0.01 && route2 > 0.01 && (
          <g opacity={bandsA}>
            {/* concept → decoder: each concept fans back out to its four positions */}
            {[0, 1].map((c) =>
              [0, 1, 2, 3].map((q) => {
                const xs = c === 0 ? CA : CB;
                const xe = X(c * 4 + q);
                return (
                  <line key={`${c}${q}`} x1={xs} y1={BANDS.con.y0 - 14} x2={lerp(xs, xe, route2)} y2={lerp(BANDS.con.y0 - 14, BANDS.dec.y1 + 8, route2)} stroke={CONCEPT_LIT} strokeWidth={3 + 2 * routePulse} strokeLinecap="round" opacity={0.85} />
                );
              }),
            )}
            {/* encoder → decoder: around the concept module */}
            <Arc x0={RIGHT + 14} y0={bandMid(BANDS.enc)} cx={RIGHT + 110} cy={(bandMid(BANDS.enc) + bandMid(BANDS.dec)) / 2} x1={RIGHT + 16} y1={bandMid(BANDS.dec)} u={route2} color={TEXT} width={5 + 2 * routePulse} headSize={14} />
          </g>
        )}
        {/* concept loss: back down through the concept module into the encoder */}
        {clossA > 0.01 && (
          <g opacity={clossA}>
            <line x1={640} x2={640} y1={BANDS.con.y1 + 2} y2={lerp(BANDS.con.y1 + 2, bandMid(BANDS.enc), closs)} stroke={CONCEPT_LIT} strokeWidth={8} strokeLinecap="round" />
            <path d={head(640, lerp(BANDS.con.y1 + 4, bandMid(BANDS.enc) + 2, closs), Math.PI / 2, 16)} fill="none" stroke={CONCEPT_LIT} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {/* line 6: routes across depth on the decoder's left side */}
        {arcsA > 0.01 && (
          <g opacity={arcsA}>
            {DEPTH.map((d, k) => {
              const y0 = plateY5(d.from);
              const y1 = plateY5(DEPTH_TO);
              const neg = d.sign === '−';
              const bulge = 70 + k * 45;
              const color = neg ? TROUBLE : CONCEPT_LIT;
              const mid = { x: LEFT - bulge * 0.75 - 4, y: (y0 + y1) / 2 };
              return (
                <g key={k}>
                  <Arc x0={LEFT - 6} y0={y0} cx={LEFT - bulge * 1.5} cy={(y0 + y1) / 2} x1={LEFT - 8} y1={y1} u={arcU(k)} color={color} width={5} dash={neg ? '10 7' : undefined} headSize={13} />
                  <Txt x={mid.x - 30} y={mid.y} size={40} weight={800} color={color} opacity={win(T, t.routes6 + k * 0.55 + 0.5, 0.3)}>
                    {d.sign}
                  </Txt>
                </g>
              );
            })}
            {newestU > 0.01 && <Arc x0={RIGHT + 8} y0={plateY5(DEPTH_TO - 1)} cx={RIGHT + 40} cy={(plateY5(DEPTH_TO - 1) + plateY5(DEPTH_TO)) / 2} x1={RIGHT + 8} y1={plateY5(DEPTH_TO)} u={newestU} color={SOFT} width={3} headSize={9} />}
          </g>
        )}

        {/* line 0–1: the concept history, the module, the predicted slot */}
        {histA > 0.01 && (
          <g opacity={histA}>
            <path d={`M ${CA - 30} ${LANE_Y + 36} L ${CA + 30} ${LANE_Y + 36} L ${X(3) + TS / 2} ${TOK_Y - TS / 2 - 8} L ${X(0) - TS / 2} ${TOK_Y - TS / 2 - 8} Z`} fill={CONCEPT_LIT} opacity={0.1} />
            <Bead id={ID} x={CA} y={LANE_Y + Math.sin(T * 1.1) * 3} r={44} glow={0.3 + 0.6 * bump(T, t.completed, 1.0) + 0.6 * bump(T, t.shorter, 1.0)} />
          </g>
        )}
        {ghostA > 0.01 && (
          <g opacity={ghostA}>
            <path d={`M ${CB - 30} ${LANE_Y + 36} L ${CB + 30} ${LANE_Y + 36} L ${X(7) + TS / 2} ${TOK_Y - TS / 2 - 8} L ${X(4) - TS / 2} ${TOK_Y - TS / 2 - 8} Z`} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 6" />
            <circle cx={CB} cy={LANE_Y} r={44} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="8 7" />
            <Txt x={CB} y={LANE_Y + 2} size={30} color={SOFT}>?</Txt>
          </g>
        )}
        <Txt x={640} y={110} size={36} weight={700} opacity={span(T, t.completed - 0.05, t.l1 - 0.15, 0.4, 0.35)}>
          only finished chunks are read
        </Txt>
        {modA > 0.01 && (
          <g opacity={modA}>
            <rect x={575} y={128} width={130} height={170} rx={14} fill="#12171d" stroke={CONCEPT_LIT} strokeWidth={3} />
            {Array.from({ length: 8 }, (_, k) => (
              <rect key={k} x={589} y={282 - k * 19.5} width={102} height={10} rx={3} fill={CONCEPT_LIT} opacity={clamp01(modLayers * 8 - k) * (0.35 + 0.4 * bump(T, t.shorter + k * 0.08, 0.5))} />
            ))}
            <Arc x0={CA + 50} y0={LANE_Y} cx={(CA + 575) / 2 + 10} cy={LANE_Y - 10} x1={568} y1={LANE_Y} u={flowU} color={CONCEPT_LIT} width={4} headSize={11} />
            <Arc x0={712} y0={LANE_Y} cx={(712 + CB - 50) / 2} cy={LANE_Y - 10} x1={CB - 52} y1={LANE_Y} u={slotU} color={CONCEPT_LIT} width={4} headSize={11} />
            <Txt x={640} y={96} size={32} color={CONCEPT_LIT} opacity={win(T, t.l1 + 0.3, 0.5)}>
              concept module: 8 layers
            </Txt>
          </g>
        )}
        {slotU > 0.01 && T < t.repeats + 1.2 && (
          <circle cx={CB} cy={LANE_Y} r={52 + 6 * breathe} fill="none" stroke={CODE} strokeWidth={3} strokeDasharray="7 6" opacity={slotU * (1 - win(T, t.repeats - 0.1, 0.5))} />
        )}
        <Txt x={CB + 64} y={LANE_Y - 70} size={30} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.predict1 - 0.05, t.l2 + 1.0, 0.4, 0.5)}>
          predicts the next concept
        </Txt>
        {/* the predicted concept: in line 1, and again in line 11 */}
        {predBeadA > 0.01 && (
          <g opacity={predBeadA}>
            <Bead id={ID} x={CB} y={LANE_Y + Math.sin(T * 1.3) * 3} r={44 * Math.max(fillU, lane11)} glow={0.5 + 0.3 * breathe} />
          </g>
        )}

        {/* the repeated copies */}
        {copiesA > 0.01 && rep > 0.01 && (
          <g opacity={Math.min(1, copiesA)}>
            {[0, 1, 2, 3].map((j) => (
              <Bead key={j} id={ID} x={copyX(j)} y={copyY} r={lerp(30, COPY_R, rep)} glow={0.3 + 0.4 * Math.max(plus, 0) * (0.5 + 0.5 * Math.sin(T * 3 + j))} />
            ))}
            <text fontFamily={colors.font.ui} fontSize={24} fontWeight={800} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={rep}>
              {[0, 1, 2, 3].map((j) => (
                <tspan key={j} x={copyX(j)} y={copyY + 2}>
                  1
                </tspan>
              ))}
            </text>
            {second > 0.01 && (
              <g opacity={second}>
                <Bead id={ID} x={X(7)} y={lerp(LANE_Y - 60, COPY_Y, second)} r={COPY_R} glow={0.4} />
                <Txt x={X(7)} y={lerp(LANE_Y - 60, COPY_Y, second) + 2} size={24} weight={800} color={INK} halo={false}>2</Txt>
              </g>
            )}
          </g>
        )}
        {/* zeros for positions 0, 1, 2 */}
        {[0, 1, 2].map((i) => {
          const u = zeroA(i);
          if (u <= 0.01) return null;
          return (
            <g key={i} opacity={u} transform={`translate(${X(i)} ${COPY_Y}) scale(${0.6 + 0.4 * u})`}>
              <circle r={COPY_R} fill="#1d2228" stroke={DIM} strokeWidth={3} />
            </g>
          );
        })}
        {zeroA(0) > 0.01 && (
          <text fontFamily={colors.font.ui} fontSize={28} fontWeight={800} fill={SOFT} textAnchor="middle" dominantBaseline="middle">
            {[0, 1, 2].map((i) => (
              <tspan key={i} x={X(i)} y={COPY_Y + 2} opacity={zeroA(i)}>
                0
              </tspan>
            ))}
          </text>
        )}
        {/* plus signs: the copies are added to the token states */}
        {plus > 0.01 && (
          <g opacity={Math.min(1, plus)}>
            <text fontFamily={colors.font.ui} fontSize={30} fontWeight={800} textAnchor="middle" dominantBaseline="middle">
              {Array.from({ length: N }, (_, i) => (
                <tspan key={i} x={X(i)} y={(COPY_Y + COPY_R + TOK_Y - TS / 2) / 2} fill={i >= 3 ? CONCEPT_LIT : DIM}>
                  +
                </tspan>
              ))}
            </text>
          </g>
        )}
        {/* the decoder reads the concept again after every layer */}
        {railA > 0.01 && (
          <g opacity={railA}>
            <line x1={LEFT - 34} x2={LEFT - 34} y1={COPY_Y} y2={lerp(COPY_Y, plateY5(15), readsU)} stroke={CONCEPT_LIT} strokeWidth={5} strokeLinecap="round" />
            <line x1={LEFT - 34} x2={X(3) - COPY_R - 6} y1={COPY_Y} y2={COPY_Y} stroke={CONCEPT_LIT} strokeWidth={5} strokeLinecap="round" />
            {Array.from({ length: 16 }, (_, l) => {
              const on = clamp01(readsU * 16 - l);
              if (on <= 0) return null;
              const y = plateY5(l);
              return <path key={l} d={`M ${LEFT - 34} ${y} L ${LEFT - 8} ${y} ${head(LEFT - 6, y, 0, 7)}`} fill="none" stroke={CONCEPT_LIT} strokeWidth={3} opacity={on} />;
            })}
          </g>
        )}

        {/* line 3: the leak */}
        {leakA > 0.01 && (
          <g opacity={leakA}>
            {[4, 5, 6, 7].map((i, k) => {
              const x = copyX(i - 4);
              return <Arc key={i} x0={X(i) + 8} y0={TOK_Y - TS / 2 - 6} cx={X(i) + 30} cy={(TOK_Y + COPY_Y) / 2} x1={x + 8} y1={COPY_Y + COPY_R + 6} u={clamp01(leakU * 1.4 - k * 0.1)} color={TROUBLE} width={4} headSize={10} />;
            })}
            {gateU > 0.01 && (
              <g opacity={gateU}>
                <line x1={X(4) - 44} x2={lerp(X(4) - 44, X(7) + 44, gateU)} y1={(TOK_Y - TS / 2 + COPY_Y + COPY_R) / 2} y2={(TOK_Y - TS / 2 + COPY_Y + COPY_R) / 2} stroke={TROUBLE} strokeWidth={7} strokeLinecap="round" />
              </g>
            )}
          </g>
        )}
        <Txt x={RIGHT + 24} y={COPY_Y + 36} size={36} anchor="start" weight={800} color={TROUBLE} opacity={span(T, t.leak - 0.05, t.fed - 0.2, 0.4, 0.5)}>
          leak
        </Txt>
        <Txt x={640} y={130} size={36} weight={700} opacity={span(T, t.supposed - 0.05, t.fed + 0.5, 0.4, 0.5)}>
          no peeking at the answer
        </Txt>

        {tokens}
        <text fontFamily={colors.font.ui} fontSize={30} fontWeight={700} fill={INK} textAnchor="middle" dominantBaseline="middle" opacity={win(T, 0.3, 0.5)}>
          {Array.from({ length: N }, (_, i) => (
            <tspan key={i} x={X(i)} y={TOK_Y + 2}>
              {i}
            </tspan>
          ))}
        </text>

        {/* line 2 and 4 labels */}
        <Txt x={RIGHT + 24} y={COPY_Y} size={34} anchor="start" weight={700} color={CONCEPT_LIT} opacity={span(T, t.repeats - 0.05, t.leak - 0.15, 0.4, 0.4)}>
          repeat × 4
        </Txt>
        <Txt x={X(3) - 34} y={238} size={30} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.last - 0.05, t.l5 + 0.6, 0.4, 0.5)}>
          fed in at position 3
        </Txt>
        <Txt x={X(2) + 30} y={238} size={30} anchor="end" color={SOFT} opacity={span(T, t.first - 0.05, t.l5 + 0.6, 0.4, 0.5)}>
          first 3 positions: zero
        </Txt>

        {/* line 11: predict, repeat, shift, fuse */}
        {[
          { at: t.l11, x: 330, text: 'predict', hw: 62 },
          { at: t.wRepeat, x: 530, text: 'repeat', hw: 58 },
          { at: t.wShift, x: 720, text: 'shift', hw: 42 },
          { at: t.wFuse, x: 890, text: 'fuse', hw: 38 },
        ].map((st, i, all) => {
          const u = tagU(st.at);
          if (u <= 0.01) return null;
          const next = all[i + 1];
          return (
            <g key={st.text}>
              <Txt x={st.x} y={lerp(96, 84, u)} size={34} weight={700} opacity={u}>
                {st.text}
              </Txt>
              {next && T > next.at - 0.05 && (
                <g opacity={win(T, next.at - 0.05, 0.3)}>
                  <line x1={st.x + st.hw + 10} x2={next.x - next.hw - 14} y1={86} y2={86} stroke={DIM} strokeWidth={3} />
                  <path d={head(next.x - next.hw - 12, 86, 0, 9)} fill="none" stroke={DIM} strokeWidth={3} />
                </g>
              )}
            </g>
          );
        })}
        <Txt x={640} y={196} size={38} weight={700} color={CONCEPT_LIT} opacity={win(T, t.arrives - 0.4, 0.5)}>
          the concept arrives one chunk behind
        </Txt>
      </Camera>

      {/* ── screen-space labels on the right while the camera is pulled back ── */}
      <ExampleTag x={lerp(RIGHT + 22, 44, pull)} y={lerp(TOK_Y, toScreen(0, TOK_Y).y, pull)} anchor="start" opacity={win(T, 0.6, 0.5)} />
      <Txt x={900} y={toScreen(0, (COPY_Y + COPY_R + TOK_Y - TS / 2) / 2).y} size={28} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.added - 0.05, t.l6 + 0.4, 0.4, 0.5)}>
        + before layer 1
      </Txt>
      <Txt x={900} y={toScreen(0, plateY5(14)).y} size={30} anchor="start" opacity={span(T, t.decoder - 0.05, t.l6 + 0.4, 0.4, 0.5)}>
        16 decoder layers
      </Txt>
      <Txt x={900} y={toScreen(0, plateY5(9)).y} size={28} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.reads - 0.05, t.l6 + 0.4, 0.4, 0.5)}>
        + again after
      </Txt>
      <Txt x={900} y={toScreen(0, plateY5(9)).y + 32} size={28} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.reads - 0.05, t.l6 + 0.4, 0.4, 0.5)}>
        every layer
      </Txt>
      <Txt x={930} y={toScreen(0, plateY5(14)).y} size={30} anchor="start" opacity={span(T, t.depth - 0.05, t.l7 - 0.1, 0.4, 0.5)}>
        routes across depth
      </Txt>
      <Txt x={930} y={toScreen(0, plateY5(14)).y + 44} size={28} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.mix - 0.05, t.l7 - 0.1, 0.4, 0.5)}>
        mix earlier layers
      </Txt>
      <Txt x={930} y={toScreen(0, plateY5(14)).y + 84} size={28} anchor="start" color={SOFT} opacity={span(T, t.mix + 0.3, t.l7 - 0.1, 0.4, 0.5)}>
        weights: + or −
      </Txt>
      <Txt x={930} y={toScreen(0, plateY5(14)).y + 124} size={26} anchor="start" color={SOFT} opacity={span(T, t.newest - 0.05, t.l7 - 0.1, 0.4, 0.5)}>
        not only the newest
      </Txt>

      {/* line 7 */}
      <Txt x={950} y={toScreen(0, (BANDS.enc.y0 + BANDS.con.y1) / 2).y} size={26} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.intoCon - 0.05, t.l8 + 0.3, 0.4, 0.5)}>
        encoder → concept
      </Txt>
      <Txt x={950} y={toScreen(0, bandMid(BANDS.dec)).y} size={26} anchor="start" opacity={span(T, t.both - 0.05, t.l8 + 0.3, 0.4, 0.5)}>
        encoder + concept
      </Txt>
      <Txt x={950} y={toScreen(0, bandMid(BANDS.dec)).y + 30} size={26} anchor="start" opacity={span(T, t.both - 0.05, t.l8 + 0.3, 0.4, 0.5)}>
        → decoder
      </Txt>

      {/* line 8: three objectives, one gauge each */}
      {[
        { u: g1, y: bandMid(BANDS.dec), text: 'next token', color: TEXT },
        { u: g2, y: bandMid(BANDS.con) - 4, text: 'next concept', color: CONCEPT_LIT },
        { u: g3, y: (BANDS.con.y1 + BANDS.enc.y0) / 2 + 22, text: 'vector quantization', color: CODE_LIT },
      ].map((gz) => {
        if (gz.u <= 0.01 || gaugesA <= 0.01) return null;
        const p = toScreen(0, gz.y);
        const a = -Math.PI * 0.9 + Math.PI * 0.8 * gz.u + 0.08 * Math.sin(T * 3);
        return (
          <g key={gz.text} opacity={gaugesA * Math.min(1, gz.u * 2)}>
            <circle cx={930} cy={p.y} r={20} fill="#12171d" stroke={gz.color} strokeWidth={3} />
            <line x1={930} y1={p.y} x2={930 + Math.cos(a) * 15} y2={p.y + Math.sin(a) * 15} stroke={gz.color} strokeWidth={3} strokeLinecap="round" />
            <Txt x={962} y={p.y} size={28} anchor="start" color={gz.color}>
              {gz.text}
            </Txt>
          </g>
        );
      })}

      {/* line 9: two losses */}
      <Txt x={930} y={toScreen(0, bandMid(BANDS.dec)).y} size={28} anchor="start" opacity={span(T, t.tloss - 0.05, t.l10 + 0.3, 0.4, 0.5)}>
        token loss:
      </Txt>
      <Txt x={930} y={toScreen(0, bandMid(BANDS.dec)).y + 32} size={28} anchor="start" opacity={span(T, t.dense - 0.05, t.l10 + 0.3, 0.4, 0.5)}>
        reaches every weight
      </Txt>
      <Txt x={930} y={toScreen(0, bandMid(BANDS.enc)).y - 18} size={28} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.closs - 0.05, t.l10 + 0.3, 0.4, 0.5)}>
        concept loss:
      </Txt>
      <Txt x={930} y={toScreen(0, bandMid(BANDS.enc)).y + 14} size={28} anchor="start" color={CONCEPT_LIT} opacity={span(T, t.teaches - 0.05, t.l10 + 0.3, 0.4, 0.5)}>
        concept + encoder
      </Txt>

      {/* line 10: the operation count, and what it leaves out (not to scale) */}
      {costA > 0.01 && (
        <g opacity={costA}>
          <defs>
            <pattern id={`${ID}-hatch`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="10" height="10" fill="rgba(224,160,48,0.14)" />
              <line x1="0" y1="0" x2="0" y2="10" stroke={CODE} strokeWidth="4" />
            </pattern>
          </defs>
          <rect x={930} y={470 - 110 * opsU} width={66} height={110 * opsU} rx={6} fill={SOFT} opacity={0.85} />
          <Txt x={1012} y={418} size={26} anchor="start" opacity={opsU}>operations</Txt>
          {memU > 0.01 && <rect x={930} y={356 - 62 * memU} width={66} height={62 * memU} rx={6} fill={`url(#${ID}-hatch)`} stroke={CODE} strokeWidth={2} strokeDasharray="6 4" />}
          <Txt x={1012} y={318} size={26} anchor="start" color={CODE_LIT} opacity={memU}>memory traffic</Txt>
          {kerU > 0.01 && <rect x={930} y={290 - 62 * kerU} width={66} height={62 * kerU} rx={6} fill={`url(#${ID}-hatch)`} stroke={CODE} strokeWidth={2} strokeDasharray="6 4" />}
          <Txt x={1012} y={256} size={26} anchor="start" color={CODE_LIT} opacity={kerU}>kernel launches</Txt>
          <Txt x={1012} y={289} size={24} anchor="start" color={CODE_LIT} opacity={Math.max(memU, kerU)}>not counted</Txt>
          {higherU > 0.01 && (
            <g opacity={higherU}>
              <line x1={963} x2={963} y1={218} y2={218 - 46 * higherU} stroke={CODE_LIT} strokeWidth={4} strokeLinecap="round" />
              <path d={head(963, 216 - 46 * higherU, -Math.PI / 2, 11)} fill="none" stroke={CODE_LIT} strokeWidth={4} strokeLinecap="round" />
              <Txt x={1012} y={182} size={26} anchor="start">real cost may</Txt>
              <Txt x={1012} y={212} size={26} anchor="start">be higher</Txt>
            </g>
          )}
          <ExampleTag x={963} y={510} text="not to scale" opacity={opsU} />
        </g>
      )}
      <Txt x={930} y={toScreen(0, bandMid(BANDS.dec)).y - 70} size={28} anchor="start" opacity={span(T, t.cost - 0.05, t.ops - 0.05, 0.4, 0.4)}>
        routes cost something
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;
