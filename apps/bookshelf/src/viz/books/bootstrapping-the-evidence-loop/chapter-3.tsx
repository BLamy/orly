// Bootstrapping the Evidence Loop, chapter 3: an exploration lays a teal origin tape; journey cards crystallize out
// of it and settle as rows of a catalog that only ever grows: discovery on the left, journey versions in the middle,
// recorded runs on the right.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  CastDefs,
  Cross,
  DIM,
  ExampleTag,
  Glow,
  INK,
  JourneyCard,
  P,
  RED,
  Scout,
  Stamp,
  TEAL,
  TEAL_LIT,
  Tape,
  Thread,
  Txt,
  VIOLET,
  VIOLET_LIT,
  VIOLET_PALE,
  WHITE,
  back,
  bump,
  clamp,
  easeOut,
  lerp,
  mixHex,
  ramp,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const v = voice;
const D = v.duration;

const K = {
  // 0
  exploration: v.on(0, 'exploration'),
  roams: v.on(0, 'roams'),
  leaves: v.on(0, 'leaves'),
  fixed: v.on(0, 'fixed recording'),
  l0end: v.end(0),
  // 1
  discover: v.on(1, 'discover'),
  regression: v.on(1, 'regression test'),
  certify: v.on(1, 'certify'),
  origin: v.on(1, 'origin'),
  repeatable: v.on(1, 'repeatable'),
  l1end: v.end(1),
  // 2
  crystallize: v.on(2, 'crystallize'),
  persistent: v.on(2, 'persistent journeys'),
  improve: v.on(2, 'improve'),
  without: v.on(2, 'without discarding'),
  l2end: v.end(2),
  // 3
  durable: v.on(3, 'durable row'),
  versions: v.on(3, 'journey versions'),
  v1: v.on(3, 'Version one'),
  addressable: v.on(3, 'addressable'),
  v2: v.on(3, 'version two'),
  history: v.on(3, 'history'),
  l3end: v.end(3),
  // 4
  creating: v.on(4, 'Creating'),
  schedules: v.on(4, 'schedules'),
  exact: v.on(4, 'exact version'),
  active: v.on(4, 'if the project'),
  l4end: v.end(4),
  // 5
  two: v.on(5, 'two honest'),
  explainsWhere: v.on(5, 'explains where'),
  proves: v.on(5, 'proves'),
  l5end: v.end(5),
  // 6
  gains: v.on(6, 'gains version two'),
  stayPut: v.on(6, 'stay put'),
  newRun: v.on(6, 'new test run'),
  recId: v.on(6, 'replay recording identifier'),
  append: v.on(6, 'append'),
  l6end: v.end(6),
  // 7
  later: v.at(7),
  doors: [v.on(7, 'Replay QA interface'), v.on(7, 'application programming'), v.on(7, 'project chat'), v.on(7, 'Model Context')],
  l7end: v.end(7),
  // 8
  laterExp: v.on(8, 'later exploration'),
  adds: v.on(8, 'adds coverage'),
  never: v.on(8, 'never replaces'),
  l8end: v.end(8),
  // 9
  remembers: v.on(9, 'remembers'),
  discovery: v.on(9, 'discovery'),
  everyVersion: v.on(9, 'every journey version'),
  everyRun: v.on(9, 'every run'),
  turns: v.on(9, 'turns'),
  tomorrow: v.on(9, 'tomorrow'),
  l9end: v.end(9),
};

// ---------------------------------------------------------------------------
// The catalog panel, in its own coordinates (1000 wide). It sits centred, then moves right and shrinks a little in
// line 7 to make room for the four ways an exploration can start, then comes back.
// ---------------------------------------------------------------------------
const PW = 1000;
const ROW0 = 100;
const PITCH = 74;
const rowY = (i: number) => ROW0 + i * PITCH;
const COL = { disc: 125, ver: 470, run: 845 };
const DIV = [258, 690];
const CARD = { w: 300, h: 64 };
const RUNT = { w: 132, h: 36, x104: 712, x117: 860 };
const NAMES = ['send-message', 'mention-agent', 'edit-message'];
const ORIGIN = { x: 20, y: rowY(0) - 22, w: 214, h: 44 };
const SLOT = { x: 20, y: rowY(2) - 22, w: 214, h: 44 };

const panelAt = (t: number) => {
  const side = ramp(t, K.later - 0.6, 1.2, ease.move) * (1 - ramp(t, K.l8end + 0.4, 1.2, ease.move));
  const back9 = ramp(t, K.l8end + 0.4, 1.2, ease.move);
  const side9 = ramp(t, K.later - 0.6, 1.2, ease.move);
  void side;
  const x = lerp(lerp(140, 300, side9), 170, back9);
  const y = lerp(lerp(92, 100, side9), 92, back9);
  const k = lerp(lerp(1, 0.92, side9), 0.92, back9);
  return { x, y, k };
};
const toStage = (pp: { x: number; y: number; k: number }, x: number, y: number) => ({ x: pp.x + x * pp.k, y: pp.y + y * pp.k });

// The exploration before the catalog exists (lines 0-1), in stage coordinates.
const APP = { x: 250, y: 56, w: 780, h: 270 };
const TILES = Array.from({ length: 8 }, (_, i) => ({ x: APP.x + 24 + (i % 4) * 186, y: APP.y + 52 + Math.floor(i / 4) * 104, w: 170, h: 90 }));
const ORDER = [0, 1, 5, 6, 2, 7, 3, 4];
const tileC = (i: number) => ({ x: TILES[i].x + TILES[i].w / 2, y: TILES[i].y + TILES[i].h / 2 });
const BIGTAPE = { x: 180, y: 380, w: 920, h: 64 };
const BIGTAPE1 = { x: 180, y: 330, w: 920, h: 72 };
const CANDS = [0.18, 0.5, 0.82];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const pp = panelAt(t);
  const nodes: ReactNode[] = [];
  const under: ReactNode[] = [];
  const S = (x: number, y: number) => toStage(pp, x, y);

  // ===== lines 0-1: the exploration and its tape =====
  const appOp = ramp(t, 0, 0.4) * (1 - ramp(t, K.l0end + 0.6, 0.6));
  const roam = ramp(t, K.roams - 0.1, K.fixed - K.roams + 0.3, ease.linear);
  if (appOp > 0.01) {
    nodes.push(
      <g key="app" opacity={appOp}>
        <rect x={APP.x} y={APP.y} width={APP.w} height={APP.h} rx={16} fill="#0f172a" stroke="#94a3b8" strokeWidth={2.4} />
        <line x1={APP.x} y1={APP.y + 36} x2={APP.x + APP.w} y2={APP.y + 36} stroke="#475569" strokeWidth={2} />
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={APP.x + 20 + k * 18} cy={APP.y + 18} r={6} fill="#475569" />
        ))}
        {TILES.map((tile, i) => {
          const lit = clamp(roam * 8 - ORDER.indexOf(i));
          return (
            <g key={i}>
              <rect x={tile.x} y={tile.y} width={tile.w} height={tile.h} rx={10} fill={mixHex('#1e293b', '#134e4a', lit)} stroke={lit > 0.5 ? TEAL_LIT : '#334155'} strokeWidth={2} />
              <rect x={tile.x + 14} y={tile.y + 16} width={tile.w * 0.5} height={10} rx={5} fill={lit > 0.5 ? '#99f6e4' : '#475569'} opacity={0.7} />
              <rect x={tile.x + 14} y={tile.y + 38} width={tile.w * 0.7} height={8} rx={4} fill="#475569" opacity={0.7} />
              <rect x={tile.x + 14} y={tile.y + 56} width={tile.w * 0.35} height={18} rx={6} fill={lit > 0.5 ? TEAL : '#334155'} opacity={0.8} />
            </g>
          );
        })}
        <Txt x={APP.x + APP.w - 16} y={APP.y + 26} size={22} anchor="end" color={DIM} weight={600} halo={false} opacity={ramp(t, v.on(0, 'product') - 0.1, 0.4)}>
          the product
        </Txt>
      </g>,
    );
    // the scout, hopping tile to tile; a radar ring around it
    const f = roam * 7;
    const k = Math.min(6, Math.floor(f));
    const u = easeOut(f - k);
    const a = tileC(ORDER[k]);
    const b = tileC(ORDER[Math.min(7, k + 1)]);
    const sp = roam <= 0 ? tileC(ORDER[0]) : { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - bump(u) * 24 };
    const radar = (t * 0.9) % 1;
    nodes.push(
      <g key="scout" opacity={appOp}>
        <circle cx={sp.x} cy={sp.y} r={18 + radar * 50} fill="none" stroke={TEAL_LIT} strokeWidth={2.5} opacity={1 - radar} />
        <Scout x={sp.x} y={sp.y} r={14} />
        <Txt x={sp.x} y={sp.y - 30} size={26} color={TEAL_LIT} weight={700} opacity={ramp(t, K.exploration, 0.4)}>
          exploration
        </Txt>
      </g>,
    );
  }
  // the origin tape: laid during line 0, big in line 1, then into the discovery column
  const lay = ramp(t, K.roams, K.fixed - K.roams + 0.6, ease.linear);
  const up = ramp(t, K.l0end + 0.5, 1.0, ease.move);
  const intoPanel = ramp(t, K.crystallize - 0.4, 1.4, ease.move);
  if (lay > 0.01) {
    const o0 = S(ORIGIN.x, ORIGIN.y);
    const big = { x: lerp(BIGTAPE.x, BIGTAPE1.x, up), y: lerp(BIGTAPE.y, BIGTAPE1.y, up), w: BIGTAPE.w, h: lerp(BIGTAPE.h, BIGTAPE1.h, up) };
    const x = lerp(big.x, o0.x, intoPanel);
    const y = lerp(big.y, o0.y, intoPanel);
    const w = lerp(big.w, ORIGIN.w * pp.k, intoPanel);
    const h = lerp(big.h, ORIGIN.h * pp.k, intoPanel);
    const fixedGlow = bump(ramp(t, K.fixed, 1.0));
    const glow2 = Math.max(bump(ramp(t, K.two, 1.4)), ramp(t, K.explainsWhere, 0.4) * (1 - ramp(t, K.l5end + 0.3, 0.5)), bump(ramp(t, K.discovery - 0.1, 1.4)));
    const moving = lay < 1 ? -t * 40 : -(K.fixed + 0.6) * 40;
    nodes.push(
      <g key="origin">
        <Tape x={x} y={y} w={w} h={h} len={lay} offset={moving} glow={fixedGlow + glow2} />
        {/* the tape is fixed: two clamps close on its ends */}
        <g opacity={ramp(t, K.fixed, 0.4) * (1 - intoPanel)}>
          <rect x={x - 10} y={y - 8} width={10} height={h + 16} rx={3} fill={WHITE} />
          <rect x={x + w} y={y - 8} width={10} height={h + 16} rx={3} fill={WHITE} />
        </g>
        <Txt x={x + w / 2} y={y + h + lerp(40, 54 * pp.k, intoPanel)} size={lerp(26, 22, intoPanel)} color={TEAL_LIT} weight={700} opacity={ramp(t, K.fixed, 0.4) * (1 - ramp(t, K.origin - 0.2, 0.3)) + ramp(t, K.crystallize + 0.8, 0.5) * (1 - span5(t)) * (1 - ramp(t, K.later - 0.5, 0.4))}>
          origin recording
        </Txt>
        <Txt x={x + w / 2} y={intoPanel < 0.5 ? y - 16 : y + h + 24 * pp.k} size={22} mono color={TEAL_LIT} weight={600} opacity={ramp(t, K.fixed + 0.3, 0.4) * Math.abs(1 - 2 * intoPanel)}>
          rec_origin_027
        </Txt>
      </g>,
    );
    // "the origin of an idea", under the big tape in line 1
    const originNote = ramp(t, K.origin - 0.1, 0.4) * (1 - ramp(t, K.l1end + 0.3, 0.4));
    nodes.push(
      <Txt key="origin-n" x={BIGTAPE1.x + BIGTAPE1.w / 2 - 160} y={BIGTAPE1.y + BIGTAPE1.h + 44} size={28} color={TEAL_LIT} weight={700} opacity={originNote}>
        where the idea came from
      </Txt>,
    );
    // the empty "repeatable run" slot it is not
    const rep = ramp(t, K.repeatable - 0.1, 0.5) * (1 - ramp(t, K.l1end + 0.3, 0.4));
    if (rep > 0.01) {
      nodes.push(
        <g key="rep" opacity={rep}>
          <rect x={880} y={BIGTAPE1.y + BIGTAPE1.h + 18} width={220} height={40} rx={8} fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="8 7" />
          <Txt x={990} y={BIGTAPE1.y + BIGTAPE1.h + 45} size={22} color={DIM} weight={600} halo={false}>
            repeatable run
          </Txt>
          <Cross x={1124} y={BIGTAPE1.y + BIGTAPE1.h + 38} s={13} u={ramp(t, K.repeatable + 0.6, 0.4)} />
        </g>,
      );
    }
  }

  // ===== the catalog panel =====
  const frame = ramp(t, K.durable - 0.2, 0.9, ease.move);
  const extraRows = ramp(t, K.adds - 0.1, 1.4, ease.move); // rows 4 and 5 (line 8)
  if (frame > 0.01) {
    const rows = 3 + extraRows * 2;
    const ph = lerp(0, rowY(0) + (rows - 1) * PITCH + 52, frame);
    const tl0 = S(0, 0);
    const glowV = bump(ramp(t, K.everyVersion - 0.1, 1.4));
    const glowR = bump(ramp(t, K.everyRun - 0.1, 1.4));
    const glowD = bump(ramp(t, K.discovery - 0.1, 1.4));
    under.push(
      <g key="panel" transform={`translate(${tl0.x} ${tl0.y}) scale(${pp.k})`} opacity={clamp(frame * 2)}>
        <rect x={-14} y={-10} width={PW + 28} height={ph} rx={20} fill={`url(#${P}-panel)`} stroke="#334155" strokeWidth={2} />
        <rect x={-14} y={-10} width={PW + 28} height={6} rx={3} fill={VIOLET_LIT} opacity={0.0} />
        {DIV.map((x) => (
          <line key={x} x1={x} y1={8} x2={x} y2={ph - 24} stroke="#334155" strokeWidth={2} />
        ))}
        {glowD > 0.01 && <rect x={0} y={0} width={DIV[0] - 8} height={ph - 20} rx={12} fill={TEAL} opacity={0.12 * glowD} />}
        {glowV > 0.01 && <rect x={DIV[0] + 8} y={0} width={DIV[1] - DIV[0] - 16} height={ph - 20} rx={12} fill={AMBER} opacity={0.12 * glowV} />}
        {glowR > 0.01 && <rect x={DIV[1] + 8} y={0} width={PW - DIV[1] - 8} height={ph - 20} rx={12} fill={TEAL} opacity={0.12 * glowR} />}
        <Txt x={COL.disc} y={42} size={26} color={INK} weight={700} opacity={ramp(t, K.durable + 0.3, 0.5)}>
          discovery
        </Txt>
        <Txt x={COL.ver} y={42} size={26} color={AMBER_LIT} weight={700} opacity={ramp(t, K.versions - 0.1, 0.4)}>
          journey versions
        </Txt>
        <Txt x={COL.run} y={42} size={26} color={TEAL_LIT} weight={700} opacity={ramp(t, K.schedules, 0.4)}>
          runs
        </Txt>
      </g>,
    );
  }

  // ===== journey cards =====
  // candidates pop out of the tape (line 1), crystallize and get names (line 2), become rows (line 3)
  const popU = (i: number) => ramp(t, K.discover + i * 0.5, 0.5, back);
  const solid = (i: number) => ramp(t, K.crystallize + i * 0.25, 0.4);
  const named = ramp(t, K.persistent - 0.1, 0.5);
  const toRow = ramp(t, K.durable - 0.3, 1.0, ease.move);
  for (let i = 0; i < 3; i++) {
    const pu = popU(i);
    if (pu <= 0.01) continue;
    const tapeX = BIGTAPE1.x + BIGTAPE1.w * CANDS[i];
    const candPos = { x: tapeX, y: lerp(BIGTAPE1.y, 196, pu) };
    // line 2: a stack in the middle
    const stackPos = { x: 640, y: 130 + i * 92 };
    const stackU = ramp(t, K.crystallize + i * 0.25, 0.9, ease.move);
    const row = S(COL.ver, rowY(i));
    let x = lerp(candPos.x, stackPos.x, stackU);
    let y = lerp(candPos.y, stackPos.y, stackU);
    x = lerp(x, row.x, toRow);
    y = lerp(y, row.y, toRow);
    const sc = lerp(lerp(0.72, 1, stackU), pp.k, toRow);
    // version chips
    const chips = [] as { label: string; u: number; lit: number }[];
    const v1u = ramp(t, K.durable + i * 0.2, 0.5, back);
    if (v1u > 0.01) chips.push({ label: 'v1', u: v1u, lit: 0.9 });
    if (i === 0) {
      const v2u = ramp(t, K.v2 - 0.1, 0.6, back);
      if (v2u > 0.01) chips.push({ label: 'v2', u: v2u, lit: 0.9 });
    }
    const hiV1 = i === 0 ? Math.max(bump(ramp(t, K.addressable - 0.1, 1.4)), bump(ramp(t, K.creating, 1.2)), bump(ramp(t, K.stayPut - 0.1, 1.4))) : 0;
    const hiCard = i === 0 ? Math.max(ramp(t, K.two, 0.4) * (1 - ramp(t, K.l5end + 0.3, 0.5)), bump(ramp(t, K.gains - 0.1, 1.2))) : 0;
    // the improved shape (line 2): a second outline over the first, the first still behind it
    const second = i === 0 ? ramp(t, K.improve - 0.1, 0.7, ease.draw) * (1 - toRow) : 0;
    if (second > 0.01) {
      const L = 2 * (CARD.w + CARD.h);
      nodes.push(
        <rect key="second" x={x - CARD.w / 2 + 18} y={y - CARD.h / 2 - 16} width={CARD.w} height={CARD.h} rx={12} fill="#2e1d04" fillOpacity={0.6 * second} stroke={AMBER_LIT} strokeWidth={2.6} strokeDasharray={`${L * second} ${L}`} />,
      );
    }
    nodes.push(
      <g key={`card${i}`}>
        <JourneyCard x={x} y={y} w={CARD.w} h={CARD.h} name={named > 0.5 ? NAMES[i] : undefined} chips={chips} solid={solid(i)} glow={hiCard} nameSize={22} scale={sc} opacity={clamp(pu * 2)} />
        {hiV1 > 0.01 && <rect x={x + (-CARD.w / 2 + 16) * sc - 4} y={y + (CARD.h / 2 - 34) * sc - 4} width={58 * sc} height={34 * sc} rx={17 * sc} fill="none" stroke={WHITE} strokeWidth={3} opacity={hiV1} />}
      </g>,
    );
    if (second > 0.01 && i === 0) {
      nodes.push(
        <Txt key="earlier" x={x + CARD.w / 2 + 36} y={y - 4} size={22} anchor="start" color={DIM} weight={600} opacity={ramp(t, K.without, 0.4) * (1 - toRow)}>
          earlier shape kept
        </Txt>,
      );
    }
  }
  // labels for the cards before they are rows
  const candLabel = ramp(t, K.regression - 0.1, 0.4) * (1 - ramp(t, K.crystallize, 0.4));
  nodes.push(
    <Txt key="cand-l" x={640} y={120} size={28} color={AMBER_LIT} weight={700} opacity={candLabel}>
      candidate tests
    </Txt>,
  );
  const journeysLabel = ramp(t, K.persistent, 0.4) * (1 - ramp(t, K.durable - 0.3, 0.4));
  nodes.push(
    <Txt key="journeys-l" x={812} y={300} size={28} anchor="start" color={AMBER_LIT} weight={700} opacity={journeysLabel}>
      journeys
    </Txt>,
  );
  nodes.push(
    <Txt key="journeys-g" x={812} y={332} size={22} anchor="start" color={DIM} weight={500} opacity={journeysLabel}>
      saved flows, tested again and again
    </Txt>,
  );
  // the green stamp that does not land
  const stampIn = ramp(t, K.certify - 0.4, 0.5, easeOut);
  const stampOut = ramp(t, K.certify + 1.1, 0.5);
  if (stampIn > 0.01 && stampOut < 0.99) {
    const sx = lerp(1240, 1000, stampIn);
    const sy = lerp(40, 96, stampIn);
    nodes.push(
      <g key="stamp" opacity={1 - stampOut}>
        <Stamp x={sx} y={sy} kind="verified" text="certified" u={1} rot={lerp(20, 8, stampIn)} size={0.9} />
        <rect x={900} y={140} width={180} height={7} rx={3} fill={RED} opacity={ramp(t, K.certify, 0.2)} />
      </g>,
    );
  }
  const notYet = ramp(t, K.certify + 0.3, 0.4) * (1 - ramp(t, K.l1end + 0.3, 0.4));
  nodes.push(
    <Txt key="notyet" x={640} y={262} size={24} color={DIM} weight={600} opacity={notYet}>
      not yet certified
    </Txt>,
  );

  // ===== runs =====
  const run104 = ramp(t, K.schedules - 0.1, 0.8, ease.move);
  const run117 = ramp(t, K.newRun - 0.1, 0.8, ease.move);
  const v1chip = S(COL.ver + CARD.w / 2 + 2, rowY(0) - 6);
  const v2chip = S(COL.ver + CARD.w / 2 + 2, rowY(0) + 14);
  const runSpot = (x: number) => S(x, rowY(0) - RUNT.h / 2);
  if (run104 > 0.01) {
    const p = runSpot(RUNT.x104);
    const thr = ramp(t, K.schedules - 0.1, 0.7, ease.draw);
    const glow = Math.max(ramp(t, K.proves, 0.4) * (1 - ramp(t, K.l5end + 0.3, 0.5)), bump(ramp(t, K.stayPut - 0.1, 1.4)), bump(ramp(t, K.everyRun - 0.1, 1.4)));
    nodes.push(
      <g key="run104">
        <Thread a={v1chip} b={{ x: p.x - 4, y: p.y + (RUNT.h / 2) * pp.k - 6 }} bend={-10} u={thr} color={TEAL_LIT} width={2.6} />
        <Tape x={p.x} y={p.y} w={RUNT.w * pp.k} h={RUNT.h * pp.k} len={run104} offset={run104 < 1 ? -t * 30 : 0} glow={glow} />
        <Txt x={p.x + (RUNT.w / 2) * pp.k} y={p.y - 8} size={22} mono color={TEAL_LIT} weight={700} opacity={ramp(t, K.schedules + 0.4, 0.4) * (1 - ramp(t, K.l6end + 0.4, 0.4)) + ramp(t, K.everyRun - 0.1, 0.4)}>
          run_104
        </Txt>
      </g>,
    );
  }
  if (run117 > 0.01) {
    const p = runSpot(RUNT.x117);
    const thr = ramp(t, K.newRun - 0.1, 0.7, ease.draw);
    nodes.push(
      <g key="run117">
        <Thread a={v2chip} b={{ x: p.x + 30, y: p.y + RUNT.h * pp.k + 2 }} bend={30} u={thr} color={TEAL_LIT} width={2.6} />
        <Tape x={p.x} y={p.y} w={RUNT.w * pp.k} h={RUNT.h * pp.k} len={run117} offset={run117 < 1 ? -t * 30 : 0} glow={bump(ramp(t, K.newRun, 1.4)) + bump(ramp(t, K.everyRun - 0.1, 1.4))} />
        <Txt x={p.x + (RUNT.w / 2) * pp.k} y={p.y - 8} size={22} mono color={TEAL_LIT} weight={700} opacity={ramp(t, K.newRun + 0.3, 0.4) * (1 - ramp(t, K.l6end + 0.4, 0.4)) + ramp(t, K.everyRun - 0.1, 0.4)}>
          run_117
        </Txt>
      </g>,
    );
  }
  const recIdU = ramp(t, K.recId - 0.1, 0.4) * (1 - ramp(t, K.l6end + 0.4, 0.5));
  if (recIdU > 0.01) {
    const p = runSpot(RUNT.x117);
    nodes.push(
      <Txt key="recid" x={p.x + (RUNT.w / 2) * pp.k} y={p.y + RUNT.h * pp.k + 28} size={22} mono color={TEAL_LIT} weight={600} opacity={recIdU}>
        rec_run_117
      </Txt>,
    );
  }

  // the active / paused switch on the way to the run (line 4)
  const sw = ramp(t, K.active - 0.1, 0.4) * (1 - ramp(t, K.l4end + 0.9, 0.4));
  if (sw > 0.01) {
    const paused = 0;
    const c = S((COL.ver + CARD.w / 2 + DIV[1]) / 2 + 30, rowY(1) + 6);
    nodes.push(
      <g key="switch" opacity={sw}>
        <rect x={c.x - 30} y={c.y - 16} width={60} height={32} rx={16} fill={mixHex(VIOLET, '#334155', paused)} stroke={VIOLET_LIT} strokeWidth={2} />
        <circle cx={c.x + lerp(14, -14, paused)} cy={c.y} r={12} fill={WHITE} />
        <Txt x={c.x + 42} y={c.y + 8} size={24} anchor="start" color={paused > 0.5 ? DIM : VIOLET_PALE} weight={700}>
          {paused > 0.5 ? 'paused: no run' : 'project active'}
        </Txt>
      </g>,
    );
  }

  // two honest recordings (line 5): captions under each
  const cap1 = ramp(t, K.explainsWhere - 0.1, 0.4) * (1 - ramp(t, K.l5end + 0.3, 0.5));
  const cap2 = ramp(t, K.proves - 0.1, 0.4) * (1 - ramp(t, K.l5end + 0.3, 0.5));
  if (cap1 > 0.01 || cap2 > 0.01) {
    const o = S(ORIGIN.x + ORIGIN.w / 2, ORIGIN.y + ORIGIN.h + 58);
    const r = S(RUNT.x104 + RUNT.w / 2 + 70, rowY(0) + RUNT.h / 2 + 34);
    const card = S(COL.ver, rowY(0));
    nodes.push(
      <g key="caps">
        <Thread a={S(ORIGIN.x + ORIGIN.w + 4, rowY(0))} b={{ x: card.x - (CARD.w / 2) * pp.k - 4, y: card.y }} u={ramp(t, K.two, 0.6, ease.draw) * (1 - ramp(t, K.l5end + 0.3, 0.5))} color={TEAL_LIT} width={2.6} dashed />
        <Txt x={o.x} y={o.y} size={24} color={INK} weight={700} opacity={cap1}>
          where it came from
        </Txt>
        <Txt x={r.x} y={r.y} size={24} color={INK} weight={700} opacity={cap2}>
          this exact version ran
        </Txt>
      </g>,
    );
  }
  // stay put (line 6)
  const stay = ramp(t, K.stayPut - 0.1, 0.4) * (1 - ramp(t, K.l6end + 0.4, 0.5));
  if (stay > 0.01) {
    const p = S(COL.ver - CARD.w / 2 - 14, rowY(0) + 8);
    nodes.push(
      <Txt key="stay" x={p.x} y={p.y} size={24} anchor="end" color={INK} weight={700} opacity={stay * (1 - ramp(t, K.later - 0.7, 0.4))}>
        v1 stays
      </Txt>,
    );
  }

  // ===== line 7: four ways to start a later exploration =====
  const doorsOut = ramp(t, K.l8end + 0.2, 0.6);
  const slotU = ramp(t, K.later + 0.2, 0.6) * (1 - ramp(t, K.laterExp, 0.4));
  if (slotU > 0.01) {
    const p = S(SLOT.x, SLOT.y);
    nodes.push(
      <g key="slot" opacity={slotU}>
        <rect x={p.x} y={p.y} width={SLOT.w * pp.k} height={SLOT.h * pp.k} rx={8} fill="none" stroke={TEAL_LIT} strokeWidth={2.4} strokeDasharray="9 7" />
        <Txt x={p.x + (SLOT.w / 2) * pp.k} y={p.y + SLOT.h * pp.k + 30} size={22} color={TEAL_LIT} weight={700}>
          start exploration
        </Txt>
      </g>,
    );
  }
  const DOORS = ['web app', 'API', 'project chat', 'MCP'];
  K.doors.forEach((at, i) => {
    const u = ramp(t, at - 0.15, 0.6, easeOut);
    if (u <= 0.01) return;
    const y = 200 + i * 78;
    const x = lerp(-120, 140, u);
    const slot = S(SLOT.x - 6, SLOT.y + SLOT.h / 2);
    nodes.push(
      <g key={`door${i}`} opacity={clamp(u * 2) * (1 - doorsOut)}>
        <Thread a={{ x: x + 92, y }} b={slot} bend={(i - 1.5) * 18} u={ramp(t, at + 0.2, 0.5, ease.draw)} color={TEAL_LIT} width={2.4} pulse={t > at + 0.7 ? (t * 0.7 + i * 0.25) % 1 : -1} />
        <rect x={x - 92} y={y - 28} width={184} height={56} rx={14} fill="#0f172a" stroke="#94a3b8" strokeWidth={2.2} />
        <DoorIcon kind={i} x={x - 62} y={y} />
        <Txt x={x - 36} y={y + 9} size={24} anchor="start" color={INK} weight={700} halo={false} opacity={1 - ramp(t, K.l7end + 0.3, 0.5)}>
          {DOORS[i]}
        </Txt>
      </g>,
    );
  });

  // ===== line 8: a later exploration adds rows =====
  const tape2 = ramp(t, K.laterExp - 0.1, 1.0, ease.linear);
  if (tape2 > 0.01) {
    const p = S(SLOT.x, SLOT.y);
    nodes.push(
      <g key="tape2">
        <Tape x={p.x} y={p.y} w={SLOT.w * pp.k} h={SLOT.h * pp.k} len={tape2} offset={tape2 < 1 ? -t * 40 : 0} glow={bump(ramp(t, K.laterExp, 1.4)) + bump(ramp(t, K.discovery - 0.1, 1.4))} />
        <Txt x={p.x + (SLOT.w / 2) * pp.k} y={p.y + SLOT.h * pp.k + 30} size={22} color={TEAL_LIT} weight={700} opacity={ramp(t, K.laterExp + 0.4, 0.4) * (1 - ramp(t, K.l8end + 0.3, 0.4))}>
          later exploration
        </Txt>
      </g>,
    );
  }
  for (let j = 0; j < 2; j++) {
    const u = ramp(t, K.adds - 0.1 + j * 0.5, 0.8, ease.move);
    if (u <= 0.01) continue;
    const from = S(SLOT.x + SLOT.w, SLOT.y + SLOT.h / 2);
    const to = S(COL.ver, rowY(3 + j));
    const x = lerp(from.x, to.x, u);
    const y = lerp(from.y, to.y, u) - bump(u) * 40;
    nodes.push(<JourneyCard key={`new${j}`} x={x} y={y} w={CARD.w} h={CARD.h} glow={bump(ramp(t, K.adds + j * 0.5, 1.6))} scale={lerp(0.5, pp.k, u)} opacity={clamp(u * 3)} />);
  }
  const addLabel = ramp(t, K.adds + 0.3, 0.4) * (1 - ramp(t, K.l8end + 0.3, 0.5));
  const oldLabel = ramp(t, K.never, 0.4) * (1 - ramp(t, K.l8end + 0.3, 0.5));
  {
    const a = S(COL.ver + CARD.w / 2 + 16, rowY(3) + 8);
    const b = S(COL.ver + CARD.w / 2 + 16, rowY(1) + 8);
    nodes.push(
      <g key="add-l">

        <Txt x={b.x} y={b.y} size={24} anchor="start" color={INK} weight={700} opacity={oldLabel}>
          old rows stay
        </Txt>
      </g>,
    );
  }

  // ===== line 9: tomorrow's regression evidence =====
  const beam = ramp(t, K.turns - 0.1, 1.4, ease.draw);
  if (beam > 0.01) {
    const a = S(COL.disc, -6);
    const b = S(COL.run, -6);
    const mid = { x: (a.x + b.x) / 2, y: a.y - 40 };
    const pts: string[] = [];
    for (let k = 0; k <= 30; k++) {
      const u = (k / 30) * beam;
      const x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mid.x + u * u * b.x;
      const y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * mid.y + u * u * b.y;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    nodes.push(<polyline key="beam" points={pts.join(' ')} fill="none" stroke="#fde68a" strokeWidth={4} strokeLinecap="round" />);
    nodes.push(<Glow key="beam-g" x={lerp(a.x, b.x, beam)} y={a.y - 40 * bump(beam)} r={40} color="#fde68a" opacity={beam < 1 ? 1 : 0} />);
  }
  const banner = ramp(t, K.tomorrow - 0.1, 0.6, back);
  if (banner > 0.01) {
    nodes.push(
      <g key="banner" opacity={clamp(banner * 2)} transform={`translate(640 52) scale(${lerp(0.7, 1, banner)})`}>
        <Txt x={0} y={4} size={30} color="#fde68a" weight={800}>
          {"today's exploration → tomorrow's regression evidence"}
        </Txt>
      </g>,
    );
  }

  // the "made-up" tag, for as long as any example name or id is on the stage
  const tag = ramp(t, K.fixed + 0.3, 0.5);
  nodes.push(<ExampleTag key="tag" x={1236} y={694 - 70} anchor="end" text="made-up example names and ids" opacity={tag} />);

  return (
    <g>
      <CastDefs />
      {under}
      {nodes}
    </g>
  );
}

/** a little before the end of line 5, the "origin recording" caption gives way to "where it came from" */
function span5(t: number): number {
  return ramp(t, K.explainsWhere - 0.2, 0.3) * (1 - ramp(t, K.l5end + 0.3, 0.4));
}

function DoorIcon({ kind, x, y }: { kind: number; x: number; y: number }) {
  if (kind === 0)
    return (
      <g>
        <rect x={x - 14} y={y - 11} width={28} height={22} rx={4} fill="none" stroke={WHITE} strokeWidth={2} />
        <line x1={x - 14} y1={y - 4} x2={x + 14} y2={y - 4} stroke={WHITE} strokeWidth={2} />
      </g>
    );
  if (kind === 1)
    return (
      <Txt x={x} y={y + 7} size={20} mono color={WHITE} weight={800} halo={false}>
        {'{}'}
      </Txt>
    );
  if (kind === 2) return <path d={`M ${x - 14} ${y - 10} h 28 v 16 h -16 l -8 7 v -7 h -4 Z`} fill="none" stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />;
  return (
    <g>
      <rect x={x - 13} y={y - 13} width={26} height={26} rx={7} fill="none" stroke={VIOLET_LIT} strokeWidth={2.2} />
      <circle cx={x - 5} cy={y - 2} r={2.6} fill={VIOLET_PALE} />
      <circle cx={x + 5} cy={y - 2} r={2.6} fill={VIOLET_PALE} />
    </g>
  );
}

export const vizScene = () => scene;
