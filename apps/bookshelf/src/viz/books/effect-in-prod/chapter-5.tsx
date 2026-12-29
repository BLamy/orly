// Effect in Prod, chapter 5: the user repository becomes a dashed layer recipe with a hole, the client's recipe is
// plugged in and sealed, a managed runtime builds it once (client first), shares one client, runs every request, and
// disposes in reverse; then the book's five pictures line up and close into one built service.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  AMBER_TXT,
  Backdrop,
  CastDefs,
  Cross,
  DIM,
  GREEN,
  GREY,
  INK,
  Label,
  MONO,
  RED,
  RED_TXT,
  SCOPE,
  TEAL,
  TEAL_HI,
  TEAL_TXT,
  Tag,
  bump,
  clamp,
  env,
  frac,
  lerp,
  mix,
  win,
} from './cast';

const voice = voiceTrack(recording);
const G = 'effect-in-prod-5';

const K = {
  story: voice.on(0, 'story'),
  told: voice.on(0, 'told'),
  wiring0: voice.on(0, 'wiring'),
  database: voice.on(0, 'database'),
  repository0: voice.on(0, 'repository'),
  tracer: voice.on(0, 'tracer'),
  at1: voice.at(1),
  service1: voice.on(1, 'service'),
  key: voice.on(1, 'key'),
  iface: voice.on(1, 'interface'),
  userRepo: voice.on(1, 'user'),
  find: voice.on(1, 'find'),
  at2: voice.at(2),
  recipe: voice.on(2, 'recipe'),
  produces: voice.on(2, 'produces'),
  needs: voice.on(2, 'needs'),
  fail: voice.on(2, 'fail'),
  dashed: voice.on(2, 'Dashed'),
  plan: voice.on(2, 'plan'),
  at3: voice.at(3),
  hole: voice.on(3, 'hole'),
  dbClient: voice.on(3, 'database'),
  type: voice.on(3, 'part'),
  pretend: voice.on(3, 'pretend'),
  at4: voice.at(4),
  ownRecipe: voice.on(4, 'recipe'),
  config: voice.on(4, 'built'),
  connString: voice.on(4, 'connection'),
  hardcoded: voice.on(4, 'hardcoded'),
  at5: voice.at(5),
  provide: voice.on(5, 'provide'),
  repoHole: voice.on(5, 'hole'),
  seals: voice.on(5, 'seals'),
  outside: voice.on(5, 'outside'),
  at6: voice.at(6),
  build: voice.on(6, 'build'),
  once: voice.on(6, 'once'),
  managed: voice.on(6, 'managed'),
  constructs: voice.on(6, 'constructs'),
  depsFirst: voice.on(6, 'dependencies'),
  at7: voice.at(7),
  memoized: voice.on(7, 'layers'),
  two7: voice.on(7, 'two'),
  both: voice.on(7, 'both'),
  single: voice.on(7, 'same'),
  notTwo: voice.on(7, 'not'),
  at8: voice.at(8),
  requests: voice.on(8, 'requests'),
  settled: voice.on(8, 'settled'),
  everyReq: voice.on(8, 'every'),
  at9: voice.at(9),
  dispose: voice.on(9, 'dispose'),
  reverse: voice.on(9, 'reverse'),
  repoGo: voice.on(9, 'repository'),
  client9: voice.on(9, 'client'),
  closes: voice.on(9, 'closes'),
  at10: voice.at(10),
  assembled: voice.on(10, 'assembled'),
  at11: voice.at(11),
  t1: voice.at(11),
  t2: voice.on(11, 'Cancel'),
  t3: voice.on(11, 'Retry'),
  t4: voice.on(11, 'Trace'),
  t5: voice.on(11, 'Build'),
  thatIs: voice.on(11, 'That'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, life };
}
const scene = buildScene();

interface R {
  x: number;
  y: number;
  w: number;
  h: number;
}
const lr = (a: R, b: R, u: number): R => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

// the layer card, before and after the client's card comes in
const A = { card: { x: 150, y: 128, w: 980, h: 344 }, slot: { x: 200, y: 220, w: 250, h: 170 }, box: { x: 600, y: 212, w: 480, h: 186 }, fail: { x: 200, y: 414, w: 880, h: 42 } };
const B = { card: { x: 470, y: 128, w: 690, h: 344 }, slot: { x: 500, y: 220, w: 200, h: 170 }, box: { x: 740, y: 212, w: 390, h: 186 }, fail: { x: 500, y: 414, w: 630, h: 42 } };
const BIG: R = { x: 320, y: 150, w: 640, h: 300 }; // the service alone, in line 1
const REPO0: R = { x: 675, y: 250, w: 210, h: 100 }; // the repository's dashed box in line 0
const CLIENT0: R = { x: 100, y: 220, w: 320, h: 170 };

// five tiles
const TILE_X = [190, 415, 640, 865, 1090];
const TILE_Y = 290;
const TILE_LABELS = ['fibers', 'cancel', 'retry', 'trace', 'wiring'];

function Box({ r, dashed, solid = 0, color = TEAL_HI, fill = TEAL, o = 1, sw = 3, rx = 18, march = 0 }: { r: R; dashed: number; solid?: number; color?: string; fill?: string; o?: number; sw?: number; rx?: number; march?: number }) {
  if (o <= 0.01) return null;
  const d = dashed > 0.5;
  return (
    <g opacity={o}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill={fill} opacity={0.05 + 0.25 * solid} />
      {solid > 0.01 && <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill={`url(#${G}-teal)`} opacity={0.55 * solid} />}
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill="none" stroke={color} strokeWidth={sw} strokeDasharray={d ? '14 10' : undefined} strokeDashoffset={-march} />
    </g>
  );
}

// ───────────────────────── the five small pictures ─────────────────────────
function MiniTree({ g }: { g: string }) {
  const nodes = [
    [0, -38],
    [-52, -2],
    [0, -2],
    [52, -2],
    [32, 34],
    [72, 34],
  ];
  const par = [-1, 0, 0, 0, 3, 3];
  return (
    <g>
      <rect x={-86} y={-58} width={172} height={116} rx={14} fill="none" stroke={SCOPE} strokeWidth={2} strokeDasharray="6 5" />
      {nodes.map(([x, y], i) => (par[i] >= 0 ? <line key={`l${i}`} x1={x} y1={y} x2={nodes[par[i]][0]} y2={nodes[par[i]][1]} stroke={TEAL_HI} strokeWidth={2.5} /> : null))}
      {nodes.map(([x, y], i) => (
        <rect key={i} x={x - (i === 0 ? 22 : 16)} y={y - 7} width={i === 0 ? 44 : 32} height={14} rx={7} fill={`url(#${g}-teal)`} />
      ))}
    </g>
  );
}
function MiniBar({ g }: { g: string }) {
  return (
    <g>
      <rect x={-80} y={-16} width={160} height={32} rx={16} fill={`url(#${g}-track)`} stroke="#334055" strokeWidth={1.5} />
      <rect x={-80} y={-16} width={120} height={32} rx={16} fill={`url(#${g}-teal)`} />
      <rect x={-44} y={-22} width={62} height={44} rx={8} fill="none" stroke={AMBER} strokeWidth={4} />
      <line x1={-44} y1={30} x2={18} y2={30} stroke={GREEN} strokeWidth={3} strokeDasharray="5 4" />
    </g>
  );
}
function MiniStair({ g }: { g: string }) {
  const d = [100, 200, 400, 800, 1600];
  return (
    <g>
      <line x1={-84} y1={40} x2={84} y2={40} stroke="#4a5870" strokeWidth={2} />
      {d.map((v, i) => {
        const h = v * 0.055;
        return <rect key={i} x={-74 + i * 31} y={40 - h} width={24} height={h} rx={3} fill={`url(#${g}-teal)`} />;
      })}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={`d${i}`} cx={-78 + i * 31} cy={40} r={4.5} fill={i < 5 ? RED : INK} />
      ))}
    </g>
  );
}
function MiniFall({ g }: { g: string }) {
  const rows: [number, number, string][] = [
    [0, 1, 'teal'],
    [0.08, 0.24, 'teal'],
    [0.28, 0.95, 'teal'],
    [0.3, 0.42, 'red'],
    [0.5, 0.62, 'red'],
    [0.7, 0.9, 'green'],
  ];
  return (
    <g>
      {rows.map(([a, b, t], i) => (
        <rect key={i} x={-80 + 160 * a} y={-48 + i * 17} width={160 * (b - a)} height={11} rx={4} fill={`url(#${g}-${t})`} />
      ))}
    </g>
  );
}
function MiniService({ g }: { g: string }) {
  return (
    <g>
      <rect x={-84} y={-50} width={168} height={100} rx={12} fill="none" stroke={TEAL_HI} strokeWidth={3} />
      <rect x={-72} y={-30} width={56} height={60} rx={8} fill={`url(#${g}-teal)`} opacity={0.75} />
      <rect x={-6} y={-36} width={78} height={72} rx={8} fill={`url(#${g}-teal)`} />
    </g>
  );
}
const MINIS = [MiniTree, MiniBar, MiniStair, MiniFall, MiniService];

/** A small waterfall card: one request's story. */
function StoryCard({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <rect x={-110} y={-68} width={220} height={136} rx={16} fill="#0e1622" stroke="#3f4f66" strokeWidth={2.5} />
      <g transform="translate(0 2) scale(1.05)">
        <MiniFall g={G} />
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.life);

  // ── phases
  const p1 = win(T, K.service1 - 0.6, 1.2, ease.move); // the repository grows to the centre
  const p2 = win(T, K.recipe - 0.4, 1.2, ease.move); // the layer card appears, the service shrinks into it
  const p4 = win(T, K.at4, 1.2, ease.move); // the card moves right for the client's card
  const tiles = win(T, K.at10, 1.2, ease.move); // everything becomes the fifth tile
  const L = { card: lr(A.card, B.card, p4), slot: lr(A.slot, B.slot, p4), box: lr(A.box, B.box, p4), fail: lr(A.fail, B.fail, p4) };

  // the repository box: dashed in line 0, solid service in line 1, the made thing in the card from line 2
  const repoR = p2 > 0 ? lr(BIG, L.box, p2) : lr(REPO0, BIG, p1);
  const notBuilt = win(T, K.dashed, 0.6); // the service itself is a plan too
  const plug = win(T, K.provide + 0.2, 1.6, ease.move);
  const click = bump(T, K.repoHole + 0.4, 0.6);
  const sealed = win(T, K.seals, 0.9, ease.draw);
  const hideClient = win(T, K.outside, 0.8);
  const runtime = win(T, K.build - 0.2, 0.8);
  const builtClient = win(T, K.constructs, 0.7);
  const builtRepo = win(T, K.depsFirst, 0.7);
  const relRepo = win(T, K.repoGo + 0.6, 0.8);
  const relClient = win(T, K.client9 + 0.4, 0.8);

  // line 7: everything shifts left to make room for orders and billing
  const share = env(T, K.at7, 1.0, K.at8, 1.0);
  const shareTf = `translate(${lerp(0, 150, share)} ${lerp(0, 61, share)}) scale(${lerp(1, 0.8, share)})`;

  const cardO = win(T, K.recipe - 0.4, 0.6) * (1 - tiles);
  const clientCard = (() => {
    const inn = win(T, K.ownRecipe - 0.8, 0.8, ease.move);
    const r = lr(CLIENT0, { x: L.slot.x + 8, y: L.slot.y + 8, w: L.slot.w - 16, h: L.slot.h - 16 }, plug);
    return { r: { ...r, x: r.x - (1 - inn) * 200 }, o: clamp(inn * 2) };
  })();

  const march = T * 14;

  return (
    <g>
      <defs>
        <CastDefs g={G} />
      </defs>
      <Backdrop g={G} t={T} cy={300} />

      {/* ───────── line 0: one request's story, told again and again; the same wiring ───────── */}
      {T < K.at1 + 1.5 && (
        <g opacity={1 - win(T, K.service1 - 0.6, 0.8)}>
          {Array.from({ length: 6 }, (_, k) => {
            const u = k === 0 ? 1 : win(T, K.told + (k - 1) * 0.22, 0.6, ease.move);
            const go = win(T, K.told - 0.3, 1.0, ease.move);
            const x = lerp(lerp(640, 190, go), 190 + k * 8, u);
            const y = lerp(lerp(280, 170, go), 170 + k * 56, u);
            if (u <= 0.01) return null;
            return <StoryCard key={k} x={x} y={y} s={lerp(1, 0.62, go)} o={win(T, 0, 0.45) * (k === 0 ? 1 : clamp(u * 2))} />;
          })}
          <Label x={640} y={390} text="one request" fs={30} color={INK} o={win(T, 0.2, 0.5) * (1 - win(T, K.told - 0.3, 0.5))} />
          <Tag x={190} y={530} text="again and again" color={TEAL_TXT} fs={24} o={win(T, K.told + 0.6, 0.5)} />
          {/* the wiring */}
          <line x1={625} y1={300} x2={1145} y2={300} stroke={SCOPE} strokeWidth={3} strokeDasharray="8 7" opacity={win(T, K.wiring0, 0.8)} />
          {[
            { x: 520, t: 'database', at: K.database },
            { x: 780, t: 'repository', at: K.repository0 },
            { x: 1040, t: 'tracer', at: K.tracer },
          ].map((b, k) => {
            const u = win(T, b.at - 0.2, 0.5, ease.pop);
            if (u <= 0.01) return null;
            const isRepo = k === 1;
            return (
              <g key={k} opacity={isRepo ? clamp(u) * (p1 > 0 ? 0 : 1) : clamp(u)}>
                <rect x={b.x - 105} y={250} width={210} height={100} rx={16} fill="#0c141f" stroke={SCOPE} strokeWidth={3} strokeDasharray="12 9" strokeDashoffset={-march} />
                <Label x={b.x} y={310} text={b.t} fs={28} color={INK} halo={false} />
              </g>
            );
          })}
        </g>
      )}

      {/* ───────── lines 1 to 9: the repository, the layer, the runtime ───────── */}
      {T > K.service1 - 0.7 && tiles < 1 && (
        <g transform={tiles > 0 ? `translate(${lerp(0, TILE_X[4] - 815 * 0.24, tiles)} ${lerp(0, TILE_Y - 305 * 0.24, tiles)}) scale(${lerp(1, 0.24, tiles)})` : shareTf} opacity={1 - tiles}>
          {/* the managed runtime */}
          {runtime > 0.01 && (
            <g opacity={runtime * (1 - win(T, K.closes + 0.4, 0.6) * 0.6)}>
              <rect x={B.card.x - 22} y={B.card.y - 26} width={B.card.w + 44} height={B.card.h + 52} rx={30} fill={TEAL} opacity={0.06} stroke={TEAL_HI} strokeWidth={5} />
              <Label x={B.card.x - 4} y={B.card.y - 40} text="ManagedRuntime" fs={30} color={TEAL_TXT} anchor="start" weight={800} />
              <Tag x={B.card.x + 320} y={B.card.y - 50} anchor="start" text="built once" color={TEAL_TXT} fs={24} o={env(T, K.once, 0.4, K.at8, 0.5)} />
              <Tag x={B.card.x + 320} y={B.card.y - 50} anchor="start" text="owned by the runtime" color={TEAL_TXT} fs={24} o={env(T, K.settled - 0.2, 0.4, K.at9, 0.4)} />
            </g>
          )}

          {/* the layer card */}
          {cardO > 0.01 && (
            <g opacity={cardO}>
              <Box r={L.card} dashed={1} color={mix(SCOPE, TEAL_HI, sealed)} fill="#0d1a24" sw={3 + 3 * sealed} march={march} rx={26} />
              {/* the type, written on the card */}
              {(() => {
                const full = win(T, K.type, 0.6);
                const sealedType = win(T, K.outside + 0.3, 0.8);
                const st = bump(T, K.pretend, 1.0);
                const shake = T > K.pretend && T < K.pretend + 1 ? Math.sin((T - K.pretend) * 26) * 6 * (1 - (T - K.pretend)) : 0;
                const x = L.card.x + 28;
                const y = L.card.y + 42;
                const isSealed = sealedType >= 0.5;
                return (
                  <g>
                    <text x={x} y={y} fontSize={28} fontFamily={MONO} fontWeight={700} fill={INK}>
                      <tspan>Layer</tspan>
                      {full > 0.01 && !isSealed && <tspan fillOpacity={full}>{'<UserRepository, E, '}</tspan>}
                      {full > 0.01 && !isSealed && (
                        <tspan dx={shake} fill={mix(AMBER_TXT, RED_TXT, st)} fontWeight={800} fillOpacity={full * (1 - clamp(sealedType * 2))}>
                          SqlClient
                        </tspan>
                      )}
                      {full > 0.01 && !isSealed && <tspan fillOpacity={full}>{'>'}</tspan>}
                      {isSealed && <tspan fillOpacity={clamp(sealedType * 2 - 1)}>{'<UserRepository, E>'}</tspan>}
                    </text>
                    <Tag x={L.card.x + L.card.w - 20} y={L.card.y + 34} anchor="end" text="a plan, not a thing" color={DIM} fs={24} o={env(T, K.plan - 0.2, 0.4, K.at3 + 1.5, 0.5)} />
                    <Tag x={L.card.x + L.card.w - 20} y={L.card.y + 34} anchor="end" text="dashed = not built yet" color={DIM} fs={24} o={env(T, K.dashed, 0.4, K.plan - 0.3, 0.3)} />
                  </g>
                );
              })()}
              {/* needs: the slot, then a hole shaped for the client */}
              {(() => {
                const o = win(T, K.needs - 0.2, 0.5);
                if (o <= 0.01) return null;
                const holeU = win(T, K.hole - 0.1, 0.6);
                const r = L.slot;
                const cx = r.x + r.w / 2;
                const cy = r.y + r.h / 2;
                return (
                  <g opacity={o}>
                    <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={16} fill="#05080d" opacity={0.4 + 0.5 * holeU} stroke={mix('#5b6779', AMBER, holeU * (1 - plug))} strokeWidth={3} strokeDasharray="10 8" />
                    {/* the notch of the hole */}
                    <circle cx={r.x + r.w} cy={cy} r={22 * holeU} fill="#05080d" stroke={AMBER} strokeWidth={3 * holeU * (1 - plug)} strokeDasharray="6 5" opacity={0.9} />
                    <Label x={cx} y={cy + 10} text="…" fs={36} color={DIM} o={1 - holeU} />
                    <Label x={cx} y={cy + 10} text="SqlClient" fs={28} color={AMBER_TXT} o={win(T, K.dbClient, 0.5) * (1 - clamp(plug * 3))} />
                    <Tag x={cx} y={r.y} text="needs" color={DIM} fs={22} o={1 - sealed} />
                  </g>
                );
              })()}
              {/* can fail */}
              {(() => {
                const o = win(T, K.fail - 0.2, 0.5) * (1 - win(T, K.at5, 0.5));
                if (o <= 0.01) return null;
                const r = L.fail;
                return (
                  <g opacity={o}>
                    <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={12} fill={RED} opacity={0.07} stroke={RED} strokeWidth={2} strokeDasharray="8 7" />
                    <Label x={r.x + 20} y={r.y + 32} text="can fail: …" fs={26} color={RED_TXT} anchor="start" />
                  </g>
                );
              })()}
              <Tag x={L.slot.x + L.slot.w / 2} y={L.slot.y + L.slot.h + 30} text="provide" color={TEAL_TXT} fs={26} o={env(T, K.provide, 0.4, K.at6, 0.5)} />
            </g>
          )}

          {/* the client's card */}
          {T > K.ownRecipe - 0.9 && clientCard.o > 0.01 && (
            <g opacity={clientCard.o * (1 - tiles)}>
              {(() => {
                const r = clientCard.r;
                const ghost = hideClient * (1 - builtClient); // sealed in: hidden behind a lid
                const rel = relClient;
                const solid = builtClient * (1 - rel);
                const col = mix(mix(SCOPE, TEAL_HI, plug), GREY, rel);
                return (
                  <g>
                    {click > 0.01 && <rect x={r.x - 10} y={r.y - 10} width={r.w + 20} height={r.h + 20} rx={24} fill="none" stroke={TEAL_HI} strokeWidth={4} opacity={click} />}
                    <Box r={r} dashed={solid > 0.5 ? 0 : 1} solid={solid} color={col} fill="#0d1a24" march={march} />
                    {/* the plug tab */}
                    <circle cx={r.x + r.w} cy={r.y + r.h / 2} r={20} fill={solid > 0.5 ? TEAL : '#0d1a24'} stroke={col} strokeWidth={3} strokeDasharray={solid > 0.5 ? undefined : '6 5'} opacity={1 - plug} />
                    <Label x={r.x + r.w / 2} y={r.y + 40} text="SqlClient layer" fs={26} color={INK} o={1 - plug} />
                    <Label x={r.x + r.w / 2} y={r.y + r.h / 2 + 10} text="SqlClient" fs={28} color={INK} o={plug * (1 - ghost)} />
                    {ghost > 0.01 && <rect x={r.x - 6} y={r.y - 6} width={r.w + 12} height={r.h + 12} rx={20} fill="#0f1c26" stroke={TEAL_HI} strokeWidth={2} strokeDasharray="10 8" opacity={ghost} />}
                    {/* its connection pool: three small links */}
                    {solid > 0.01 &&
                      [0, 1, 2].map((k) => (
                        <rect key={k} x={r.x + r.w / 2 - 36 + k * 26} y={r.y + r.h - 40} width={20} height={14} rx={4} fill="#e6fffb" opacity={0.7 * solid} />
                      ))}
                    {/* config feeds it */}
                    {(() => {
                      const o = win(T, K.config - 0.2, 0.5) * (1 - win(T, K.at5 - 0.2, 0.6));
                      if (o <= 0.01) return null;
                      const red = win(T, K.connString + 0.6, 0.5);
                      return (
                        <g opacity={o}>
                          <line x1={260} y1={404} x2={260} y2={r.y + r.h + 4} stroke={SCOPE} strokeWidth={3} />
                          <rect x={110} y={404} width={300} height={86} rx={14} fill="#0e1622" stroke={SCOPE} strokeWidth={2.5} />
                          <Label x={128} y={436} text="Config" fs={22} color={DIM} anchor="start" />
                          <text x={128} y={474} fontSize={24} fontFamily={MONO} fontWeight={700} fill={INK}>
                            DATABASE_URL
                          </text>
                          <text x={128 + 24 * 0.6 * 13} y={474} fontSize={24} fontFamily={MONO} fontWeight={700} fill={INK} opacity={red}>
                            ••••
                          </text>
                          <Tag x={345} y={436} text="redacted" color={GREEN} fs={20} o={red} />
                        </g>
                      );
                    })()}
                    {(() => {
                      const o = env(T, K.hardcoded - 0.1, 0.4, K.at5, 0.5);
                      if (o <= 0.01) return null;
                      return (
                        <g opacity={o}>
                          <Label x={260} y={180} text="hardcoded secret" fs={26} color={DIM} />
                          <line x1={150} y1={171} x2={150 + 220 * win(T, K.hardcoded + 0.4, 0.4)} y2={171} stroke={RED} strokeWidth={4} />
                        </g>
                      );
                    })()}
                    {/* build and release order */}
                    <Tag x={r.x + r.w / 2} y={r.y - 4} text="built 1st" color={TEAL_TXT} fs={26} o={env(T, K.constructs + 0.2, 0.4, K.reverse + 0.6, 0.4)} />
                    <Tag x={r.x + r.w / 2} y={r.y - 4} text="released 2nd" color={DIM} fs={24} o={win(T, K.client9 + 0.3, 0.4) * (1 - tiles)} />
                  </g>
                );
              })()}
            </g>
          )}

          {/* the repository: the service, then the thing the layer makes */}
          {(() => {
            const o = win(T, K.service1 - 0.6, 0.5);
            const r = repoR;
            const halves = env(T, K.key - 0.2, 0.6, K.recipe - 0.4, 0.5);
            const solid = (p2 > 0 ? (1 - notBuilt) + builtRepo : 1) * (1 - relRepo);
            const dashed = p1 < 1 || (notBuilt > 0.5 && builtRepo < 0.5) || relRepo > 0.5;
            const col = mix(TEAL_HI, GREY, relRepo);
            return (
              <g opacity={o}>
                <Box r={r} dashed={dashed ? 1 : 0} solid={clamp(solid) * 0.8} color={col} fill="#0d1a24" march={march} rx={22} />
                {/* key and interface */}
                {halves > 0.01 && (
                  <g opacity={halves}>
                    <line x1={r.x + r.w * 0.32} y1={r.y + 70} x2={r.x + r.w * 0.32} y2={r.y + r.h - 20} stroke="#e6fffb" strokeWidth={2.5} opacity={0.7} />
                    <g transform={`translate(${r.x + r.w * 0.16} ${r.y + r.h * 0.58})`}>
                      <circle cx={-14} cy={0} r={16} fill="none" stroke="#ffe08a" strokeWidth={5} />
                      <path d="M2 0 L40 0 M30 0 L30 12 M38 0 L38 10" stroke="#ffe08a" strokeWidth={5} strokeLinecap="round" fill="none" />
                    </g>
                    <Label x={r.x + r.w * 0.16} y={r.y + r.h - 36} text="key" fs={28} color={INK} />
                    <Label x={r.x + r.w * 0.66} y={r.y + r.h - 36} text="interface" fs={28} color={INK} o={win(T, K.iface - 0.1, 0.4)} />
                  </g>
                )}
                <Label x={r.x + r.w / 2} y={r.y + lerp(48, 56, p2)} text="UserRepository" fs={lerp(40, 32, p2)} color={INK} weight={800} o={win(T, K.service1 - 0.2, 0.5)} />
                <text
                  x={halves > 0.5 ? r.x + r.w * 0.66 : r.x + r.w / 2}
                  y={r.y + r.h * 0.6}
                  fontSize={30}
                  fontFamily={MONO}
                  fontWeight={700}
                  fill={TEAL_TXT}
                  textAnchor="middle"
                  opacity={win(T, K.find - 0.1, 0.5)}
                >
                  findById(id)
                </text>
                <Tag x={r.x + r.w / 2} y={r.y - 30} text="a service" color={TEAL_TXT} fs={24} o={env(T, K.service1, 0.4, K.recipe - 0.6, 0.4)} />
                <Tag x={r.x + r.w / 2} y={r.y} text="makes" color={TEAL_TXT} fs={22} o={env(T, K.produces - 0.1, 0.4, K.at4, 0.4)} />
                <Tag x={r.x + r.w / 2} y={r.y + r.h - 26} text="built 2nd" color={TEAL_TXT} fs={26} o={env(T, K.depsFirst + 0.2, 0.4, K.reverse + 0.6, 0.4)} />
                <Tag x={r.x + r.w / 2} y={r.y + r.h - 26} text="released 1st" color={DIM} fs={24} o={win(T, K.repoGo + 0.4, 0.4) * (1 - tiles)} />
              </g>
            );
          })()}

          {/* line 8: requests flowing through the built services */}
          {(() => {
            const o = env(T, K.requests - 0.3, 0.5, K.at9 + 0.6, 0.6);
            if (o <= 0.01) return null;
            const tags = ['fiber', 'timeout', 'retry', 'span'];
            const tagO = win(T, K.everyReq - 0.2, 0.5);
            return (
              <g opacity={o}>
                {Array.from({ length: 9 }, (_, k) => {
                  const u = frac((T - K.requests) / 5.2 + k / 9);
                  const x = lerp(70, 1210, u);
                  const y = 440 + Math.sin(u * Math.PI * 2 + k) * 3;
                  const fade = Math.min(1, u * 20, (1 - u) * 20);
                  return (
                    <g key={k} opacity={fade}>
                      <circle cx={x} cy={y} r={20} fill={TEAL_HI} opacity={0.18} />
                      <rect x={x - 24} y={y - 10} width={48} height={20} rx={8} fill={`url(#${G}-teal)`} stroke="#c9fff8" strokeOpacity={0.5} strokeWidth={1.5} />
                      {k % 2 === 0 && <Tag x={x} y={y + 34} text={tags[(k / 2) % 4]} color={INK} fs={20} o={tagO} />}
                    </g>
                  );
                })}
                <Tag x={250} y={400} text="requests" color={TEAL_TXT} fs={24} o={win(T, K.requests, 0.4)} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ───────── line 7: two parts of the app, one client ───────── */}
      {share > 0.01 && T < K.at9 && (
        <g opacity={share}>
          {(() => {
            // the client sits in the slot of the card, after the shift
            const cx = 150 + (B.slot.x + 8) * 0.8;
            const cy = 61 + (B.slot.y + B.slot.h / 2) * 0.8;
            const lineU = win(T, K.both - 0.2, 0.9, ease.draw);
            const parts = [
              { t: 'orders', y: 180, path: `M280 180 C360 180 ${cx - 60} ${cy - 40} ${cx} ${cy - 30}` },
              { t: 'billing', y: 440, path: `M280 440 C360 440 ${cx - 60} ${cy + 40} ${cx} ${cy + 30}` },
            ];
            const ghost = win(T, K.notTwo - 0.3, 0.5);
            return (
              <g>
                {parts.map((p, k) => (
                  <g key={k} opacity={win(T, K.two7 + k * 0.2, 0.5)}>
                    <path d={p.path} fill="none" stroke={TEAL_HI} strokeWidth={4} strokeDasharray={`${400 * lineU} 400`} />
                    <rect x={80} y={p.y - 38} width={200} height={76} rx={16} fill="#0e1622" stroke={INK} strokeWidth={2.5} />
                    <Label x={180} y={p.y + 10} text={p.t} fs={30} color={INK} halo={false} />
                  </g>
                ))}
                <Tag x={cx + 80} y={530} text="one client, shared" color={TEAL_TXT} fs={24} o={win(T, K.single, 0.4)} />
                {ghost > 0.01 && (
                  <g opacity={ghost * 0.85}>
                    <rect x={100} y={275} width={160} height={70} rx={14} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="8 6" />
                    <Label x={180} y={318} text="2nd pool" fs={24} color={DIM} halo={false} />
                    <Cross x={180} y={310} size={70} color={RED} w={6} u={win(T, K.notTwo + 0.3, 0.5)} />
                  </g>
                )}
                <Tag x={640} y={70} text="memoized: built once" color={INK} fs={28} o={win(T, K.memoized - 0.1, 0.5)} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ───────── line 9: dispose ───────── */}
      {(() => {
        const o = env(T, K.dispose - 0.2, 0.4, K.at10, 0.4);
        if (o <= 0.01) return null;
        const press = bump(T, K.dispose, 0.4);
        return (
          <g opacity={o} transform={`translate(1050 78) scale(${1 - 0.1 * press})`}>
            <rect x={-80} y={-26} width={160} height={52} rx={26} fill="#2a0f12" stroke={RED} strokeWidth={3} />
            <text y={9} fill={RED_TXT} fontSize={26} fontFamily={MONO} fontWeight={800} textAnchor="middle">
              dispose
            </text>
          </g>
        );
      })()}
      <Tag x={815} y={540} text="release in reverse order" color={INK} fs={26} o={env(T, K.reverse - 0.1, 0.4, K.at10, 0.4)} />

      {/* ───────── lines 10 and 11: the five pictures, one service ───────── */}
      {tiles > 0.01 && (
        <g>
          {(() => {
            const merge = win(T, K.thatIs, 1.0, ease.move);
            const frame = win(T, K.thatIs + 0.2, 0.9, ease.draw);
            return (
              <g>
                {frame > 0.01 && (
                  <g>
                    <rect x={70} y={170} width={1140} height={290} rx={34} fill={TEAL} opacity={0.08 * frame} />
                    <rect x={70} y={170} width={1140} height={290} rx={34} fill="none" stroke={TEAL_HI} strokeWidth={5} strokeDasharray={`${2900 * frame} 2900`} />
                    <Label x={640} y={140} text="Effect in production" fs={42} color={INK} weight={800} o={win(T, K.thatIs + 0.5, 0.6)} />
                  </g>
                )}
                {TILE_X.map((x, k) => {
                  const inU = k === 4 ? win(T, K.at10 + 0.6, 0.6) : win(T, K.at10 + 0.3 + k * 0.15, 0.7, ease.move);
                  if (inU <= 0.01) return null;
                  const lit = [K.t1, K.t2, K.t3, K.t4, K.t5][k];
                  const on = win(T, lit, 0.5);
                  const pulse = Math.max(bump(T, lit, 1.1), 0.6 * bump(T, K.assembled + k * 0.3, 1.0));
                  const y = lerp(TILE_Y + 80, TILE_Y, inU) - 10 * pulse;
                  const Mini = MINIS[k];
                  const rim = mix('#3f4f66', TEAL_HI, Math.max(on * 0.6, pulse, merge));
                  return (
                    <g key={k} opacity={clamp(inU * 2)}>
                      {pulse > 0.01 && <ellipse cx={x} cy={y} rx={130} ry={100} fill={TEAL_HI} opacity={0.12 * pulse} />}
                      <rect x={x - 100} y={y - 75} width={200} height={150} rx={18} fill="#0e1622" stroke={rim} strokeWidth={3 + 2 * pulse} />
                      <g transform={`translate(${x} ${y})`}>
                        <Mini g={G} />
                      </g>
                      <Label x={x} y={y + 112} text={TILE_LABELS[k]} fs={28} color={mix(DIM, TEAL_TXT, Math.max(on, merge))} />
                    </g>
                  );
                })}
                {/* shelf */}
                <line x1={80} y1={TILE_Y + 80} x2={1200} y2={TILE_Y + 80} stroke="#3f4f66" strokeWidth={3} opacity={win(T, K.at10 + 0.4, 0.6) * (1 - merge)} />
              </g>
            );
          })()}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
