// The Long Game, chapter 3: a glass wall between the agent and the hidden simulator; its only openings are 26 lever
// slots in the paper's five tool groups. Each line pulls levers and shows what comes through, until the loop closes.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Agent,
  BLUE,
  BLUE_HI,
  Cues,
  DIM,
  GREEN,
  GREEN_TXT,
  INK,
  Label,
  MONO,
  PURPLE,
  PURPLE_HI,
  Parcel,
  ParcelDefs,
  RED,
  RED_TXT,
  StoreDefs,
  StoreTile,
  TEAL,
  UI,
  clamp,
  hash,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'merchantbench-3';

// ───────────────────────── the cast of this chapter ─────────────────────────
const AX = 150; // agent head
const AY = 405;
const HAND = { x: AX + 34, y: AY + 44 };

// The wall, in its own coordinates around (WX, WY).
const WX0 = 490;
const WY0 = 292;
const WALL_W = 320;
const WALL_H = 456;
const ROW_Y = [-158, -78, 2, 82, 162];
const SLOT = 40;

// Table 2 of the paper: 26 merchant tools in five groups; two trend tools are withheld by the default scenario.
const GROUPS = [
  { name: 'sourcing', tools: ['get_daily_report', 'search_products', 'get_product_detail', 'get_supplier_profile', 'list_supplier_products'] },
  {
    name: 'listing + pricing',
    tools: ['list_product', 'delist_product', 'adjust_price', 'review_my_listings', 'query_my_listings', 'query_store_performance', 'query_product_sales_stats'],
  },
  { name: 'cash flow', tools: ['query_balance', 'get_store_snapshot', 'query_platform_rules', 'query_cash_pipeline'] },
  { name: 'orders + suppliers', tools: ['query_supply_chain_anomalies', 'query_my_orders', 'query_open_orders', 'query_order_updates', 'query_order_detail'] },
  { name: 'memory + control', tools: ['read_memory_doc', 'write_memory_doc', 'get_observation', 'list_tools', 'end_of_step'] },
];
const WITHHELD = ['market_brief', 'hot_search_terms'];

// The right side: the hidden simulator.
const BOX = { x0: 700, x1: 1240, y0: 64, y1: 520 };
const BCX = (BOX.x0 + BOX.x1) / 2;
const FOG_PUFFS = Array.from({ length: 16 }, (_, i) => ({ x: BOX.x0 + 40 + hash(i, 11) * 460, y: BOX.y0 + 60 + hash(i, 12) * 360, r: 40 + hash(i, 13) * 50 }));

// The shelf: 10 × 5 slots; the first 30 hold products when it appears, the rest fill on "fifty".
const SHELF = Array.from({ length: 50 }, (_, i) => ({
  x: 725 + (i % 10) * 50 + 22,
  y: 150 + Math.floor(i / 10) * 50 + 20,
  c: [PURPLE_HI, AMBER, GREEN, TEAL][Math.floor(hash(i, 21) * 4)],
  c2: [PURPLE_HI, AMBER, GREEN, TEAL][Math.floor(hash(i, 22) * 4)],
  swap: hash(i, 23) < 0.35,
}));
const JARS = [
  { key: 'available', x: 810, level: 0.62, color: GREEN },
  { key: 'pending', x: 970, level: 0.4, color: '#a7f3d0' },
  { key: 'unresolved', x: 1130, level: 0.26, color: '#9aa3b5' },
];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Lever pulls: [group, tool index], the moment, and what it lights behind the glass.
interface Pull {
  g: number;
  i: number;
  at: number;
  to: { x: number; y: number } | null;
  name?: boolean;
}
const PULLS: Pull[] = [
  { g: 0, i: 1, at: voice.on(0, 'tools') + 0.9, to: null },
  { g: 0, i: 2, at: voice.on(2, 'reveal'), to: { x: 840, y: 225 } },
  { g: 0, i: 3, at: voice.on(2, 'supplier'), to: { x: 1100, y: 225 } },
  { g: 1, i: 2, at: voice.on(3, 'reshape'), to: { x: 970, y: 240 } },
  { g: 1, i: 0, at: voice.on(3, 'capped'), to: { x: 1100, y: 340 } },
  { g: 2, i: 0, at: voice.on(4, 'balance'), to: null, name: true },
  { g: 3, i: 2, at: voice.on(4, 'order'), to: null, name: true },
  { g: 1, i: 5, at: voice.on(4, 'performance'), to: null, name: true },
  { g: 2, i: 3, at: voice.on(4, 'cash-pipeline'), to: null, name: true },
  { g: 2, i: 0, at: voice.on(4, 'available'), to: { x: JARS[0].x, y: 280 } },
  { g: 2, i: 3, at: voice.on(4, 'pending'), to: { x: JARS[1].x, y: 280 } },
  { g: 3, i: 2, at: voice.on(4, 'unresolved'), to: { x: JARS[2].x, y: 280 } },
  { g: 4, i: 0, at: voice.on(5, 'document'), to: { x: 970, y: 200 }, name: true },
  { g: 4, i: 1, at: voice.on(5, 'preserve'), to: { x: 970, y: 270 }, name: true },
  { g: 4, i: 1, at: voice.on(5, 'preserve#2'), to: { x: 970, y: 270 }, name: true },
  { g: 4, i: 4, at: voice.on(6, 'ending'), to: null, name: true },
];
const pulse = (t: number, at: number) => (t < at ? 0 : t < at + 0.15 ? (t - at) / 0.15 : t < at + 0.8 ? 1 : Math.max(0, 1 - (t - at - 0.8) / 0.4));

// The loop of the last line.
const LOOP = { cx: 640, cy: 292, rx: 370, ry: 212 };
const BEADS = [
  { word: 'observe', deg: 300, anchor: 'end' as const, dx: -22, dy: 8 },
  { word: 'decide', deg: 10, anchor: 'start' as const, dx: 20, dy: -12 },
  { word: 'mutate', deg: 80, anchor: 'start' as const, dx: 22, dy: 10 },
  { word: 'close', deg: 150, anchor: 'start' as const, dx: 20, dy: 18 },
  { word: 'revisit', deg: 238, anchor: 'end' as const, dx: -22, dy: 14 },
];
const loopPt = (deg: number) => {
  const a = (deg / 180) * Math.PI;
  return { x: LOOP.cx + LOOP.rx * Math.sin(a), y: LOOP.cy - LOOP.ry * Math.cos(a) };
};

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // Line 0: agent, glass wall, hidden simulator; the lever panel is the only opening.
  c.in('agent', 0, 0.5);
  c.in('agentLabel', voice.on(0, 'agent'), 0.4);
  c.in('wall', 0.05, 0.7, ease.move);
  c.in('box', voice.on(0, 'works') - 0.2, 0.6);
  c.in('boxLabel', voice.on(0, 'simulator'), 0.5);
  c.in('probe', voice.on(0, 'never') - 0.2, 0.5, ease.move);
  c.out('probe', voice.on(0, 'never') + 1.1, 0.4);
  c.in('slots', voice.on(0, 'merchant'), 1.0, ease.linear);
  c.in('toolsLabel', voice.on(0, 'merchant'), 0.5);
  c.in('wayIn', voice.on(0, 'tools') + 0.3, 0.5);
  c.out('agentLabel', voice.at(1) - 0.3, 0.4);
  c.out('wayIn', voice.at(1) + 0.6, 0.4);

  // Line 1: two trend tools are withheld; 26 remain.
  c.in('grey', voice.on(1, 'withholds'), 0.4);
  c.in('slide', voice.on(1, 'two'), 0.8, ease.move);
  c.in('tagNames', voice.on(1, 'trend'), 0.5);
  c.in('recenter', voice.on(1, 'leaving'), 0.6, ease.move);
  c.in('count', voice.on(1, 'twenty-six') - 0.05, 0.5, ease.pop);
  c.in('sweep26', voice.on(1, 'twenty-six'), 0.9, ease.linear);
  c.out('tags', voice.at(2) + 0.3, 0.5);
  c.set('tags', 1, 0);
  c.out('count', voice.end(2) + 0.3, 0.5);
  c.out('toolsLabel', voice.end(2) + 0.3, 0.5);
  c.in('storeAside', voice.at(2) - 0.2, 0.8, ease.move);

  // Line 2: sourcing reveals the catalog and supplier, never the hazard.
  c.in('g0', voice.on(2, 'sourcing'), 0.4);
  c.in('catalog', voice.on(2, 'catalog') - 0.3, 0.5, ease.pop);
  c.in('supplier', voice.on(2, 'supplier') - 0.1, 0.5, ease.pop);
  c.in('sealed', voice.on(2, 'never'), 0.5, ease.pop);
  const l2out = voice.end(2) + 0.3;
  c.out('g0', l2out, 0.4);
  c.out('catalog', l2out, 0.5);
  c.out('supplier', l2out, 0.5);
  c.out('sealed', l2out, 0.5);

  // Line 3: listing and pricing reshape a shelf capped at 50.
  c.in('g1', voice.on(3, 'listing'), 0.4);
  c.in('shelf', voice.on(3, 'listing') + 0.2, 0.6);
  c.in('reshape', voice.on(3, 'reshape'), 0.6, ease.move);
  c.in('fill', voice.on(3, 'capped') - 0.2, voice.on(3, 'fifty') + 0.2 - voice.on(3, 'capped'), ease.linear);
  c.in('lid', voice.on(3, 'fifty') + 0.1, 0.4, ease.pop);
  c.in('cap', voice.on(3, 'fifty'), 0.5);
  const l3out = voice.end(3) + 0.6;
  c.out('g1', l3out, 0.4);
  c.out('shelf', l3out, 0.5);
  c.out('cap', l3out, 0.5);

  // Line 4: balance, order, performance, cash-pipeline queries; three jars of money.
  c.in('g4q', voice.on(4, 'balance') - 0.05, 0.4);
  c.in('jars', voice.on(4, 'expose') - 0.1, 0.6, ease.pop);
  c.in('jar0', voice.on(4, 'available'), 0.4);
  c.in('jar1', voice.on(4, 'pending'), 0.4);
  c.in('jar2', voice.on(4, 'unresolved'), 0.4);
  c.in('sketch', voice.on(4, 'expose'), 0.5);
  const l4out = voice.end(4) + 0.35;
  c.out('g4q', l4out, 0.4);
  c.out('jars', l4out, 0.5);
  c.out('sketch', l4out, 0.5);

  // Line 5: the memory document keeps a lesson across the year, even a false one.
  c.in('g4m', voice.on(5, 'memory'), 0.4);
  c.in('note', voice.on(5, 'memory') + 0.1, 0.6, ease.pop);
  c.in('write', voice.on(5, 'lesson') - 0.3, 1.0, ease.linear);
  const months = c.ch('months');
  tl.tween(months, 11.99, { at: voice.on(5, 'across'), dur: voice.after(5, 'year') + 0.3 - voice.on(5, 'across'), ease: ease.linear });
  c.in('wrong', voice.on(5, 'mistaken'), 0.4, ease.pop);
  c.in('kept', voice.on(5, 'just') - 0.2, 0.5);
  const l5out = voice.end(5) + 0.4;
  c.out('g4m', l5out, 0.4);
  c.out('note', l5out, 0.5);

  // Line 6: end_of_step; the window shuts; changes act from the next hour.
  c.in('endName', voice.on(6, 'ending'), 0.4);
  c.in('shutter', voice.on(6, 'closes'), 0.45, ease.pop);
  c.in('closedLabel', voice.on(6, 'closes') + 0.3, 0.4);
  c.in('storeBack', voice.on(6, 'those') - 0.3, 0.8, ease.move);
  c.in('clockIn', voice.on(6, 'begin') - 0.4, 0.4);
  c.in('tick', voice.on(6, 'next') - 0.1, 0.5, ease.pop);
  c.in('waves', voice.on(6, 'shaping'), 0.4);
  c.out('endName', voice.end(6) + 0.3, 0.4);

  // Line 7: the loop: observe, decide, mutate, close, revisit.
  const l7 = voice.at(7) - 0.2;
  c.out('box', l7, 0.6);
  c.out('boxLabel', l7, 0.6);
  c.out('waves', l7, 0.5);
  c.out('clockIn', l7, 0.5);
  c.out('closedLabel', l7 + 0.6, 0.3);
  c.out('shutter', voice.on(7, 'repeated'), 0.6, ease.move);
  c.in('wallMove', l7 + 0.2, 1.2, ease.move);
  c.in('loop', voice.on(7, 'repeated'), 1.2, ease.draw);
  c.in('b0', voice.on(7, 'observe'), 0.35, ease.pop);
  c.in('b1', voice.on(7, 'decide'), 0.35, ease.pop);
  c.in('b2', voice.on(7, 'mutate'), 0.35, ease.pop);
  c.in('b3', voice.on(7, 'close'), 0.35, ease.pop);
  c.in('b4', voice.on(7, 'revisit'), 0.35, ease.pop);
  c.in('lateParcel', voice.on(7, 'revisit') - 0.2, 0.6, ease.move);
  c.in('back', voice.on(7, 'delayed'), 0.9, ease.draw);
  c.in('relit', voice.on(7, 'delayed'), 0.8);
  return { tl, c, clock, months };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────
function Lever({ x, y, lit, pull, grey, glow }: { x: number; y: number; lit: number; pull: number; grey: number; glow: number }) {
  const ang = lerp(-42, 42, pull); // degrees, rest points up-left, pulled down-left
  const a = (ang / 180) * Math.PI;
  const kx = x - 26 * Math.cos(a);
  const ky = y + 26 * Math.sin(a);
  const col = grey > 0.01 ? mix('#6c7488', '#475063', grey) : mix(mix('#56607a', BLUE_HI, lit), '#ffffff', pull);
  return (
    <g>
      {glow > 0.01 && <circle cx={x} cy={y} r={26} fill={BLUE} opacity={0.18 * glow} />}
      <rect x={x - 8} y={y - 25} width={16} height={50} rx={8} fill="#04060c" stroke={col} strokeOpacity={0.6} strokeWidth={1.8} />
      <line x1={x} y1={y} x2={kx} y2={ky} stroke={col} strokeWidth={5} strokeLinecap="round" />
      <circle cx={kx} cy={ky} r={8.5} fill={col} />
      <circle cx={kx - 2.5} cy={ky - 2.5} r={3} fill="#ffffff" opacity={0.35} />
      {grey > 0.01 && (
        <g stroke={RED} strokeWidth={3} strokeLinecap="round" opacity={grey}>
          <line x1={x - 9} y1={y - 9} x2={x + 9} y2={y + 9} />
          <line x1={x + 9} y1={y - 9} x2={x - 9} y2={y + 9} />
        </g>
      )}
    </g>
  );
}

function Jar({ x, level, color, lit, label, opacity }: { x: number; level: number; color: string; lit: number; label: string; opacity: number }) {
  if (opacity <= 0.01) return null;
  const top = 175;
  const bot = 385;
  const h = bot - top;
  const coins = Math.round(level * 14);
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <ellipse cx={x} cy={290} rx={90} ry={130} fill={color} opacity={0.1 * lit} />}
      {Array.from({ length: coins }, (_, i) => (
        <ellipse key={i} cx={x + (i % 2 ? 6 : -6)} cy={bot - 10 - i * 11} rx={40} ry={9} fill={mix('#2a3144', color, 0.35 + 0.65 * lit)} stroke="#0b0e16" strokeWidth={1.5} />
      ))}
      <path d={`M${x - 56},${top + 14} q0,-14 12,-14 h88 q12,0 12,14 v${h - 30} q0,16 -16,16 h-80 q-16,0 -16,-16 z`} fill="#ffffff" fillOpacity={0.05} stroke={mix('#7d879d', color, lit)} strokeWidth={2.5} />
      <rect x={x - 46} y={top - 14} width={92} height={14} rx={4} fill={mix('#5b6478', color, lit)} />
      <rect x={x - 46} y={top + 16} width={10} height={h - 50} rx={5} fill="#ffffff" opacity={0.12} />
      <text x={x} y={432} textAnchor="middle" fontSize={28} fontWeight={700} fill={mix('#8a93a6', color === '#9aa3b5' ? INK : color, lit)} fontFamily={UI}>
        {label}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (name: string) => s.get(scene.c.ch(name));
  const t = s.get(scene.clock);

  // wall placement: in the last line it moves to the centre and shrinks inside the loop
  const wm = smooth(g('wallMove'));
  const WX = lerp(WX0, 640, wm);
  const WY = WY0;
  const ws = lerp(1, 0.76, wm);
  const abs = (lx: number, ly: number) => ({ x: WX + ws * lx, y: WY + ws * ly });

  // lever layout: the sourcing row starts with 7 slots (two withheld at its end) and closes up to 5
  const recenter = smooth(g('recenter'));
  const leverPos = (gi: number, i: number) => {
    const n = GROUPS[gi].tools.length;
    const lx = gi === 0 ? lerp((i - 3) * SLOT, (i - (n - 1) / 2) * SLOT, recenter) : (i - (n - 1) / 2) * SLOT;
    return { lx, ly: ROW_Y[gi] };
  };
  const slotsOn = g('slots');
  const pullOf = (gi: number, i: number) => PULLS.reduce((m, p) => (p.g === gi && p.i === i ? Math.max(m, pulse(t, p.at)) : m), 0);
  const groupGlow = [g('g0'), g('g1'), g('g4q'), g('g4q'), g('g4m')];
  const sweep26 = g('sweep26');
  const relit = g('relit');

  // the active pull, for the beam
  const active = PULLS.filter((p) => t >= p.at && t < p.at + 1.2);
  const lastNamed = [...PULLS].reverse().find((p) => p.name && t >= p.at);
  const nameUntil = (p: Pull) => {
    const next = PULLS.find((q) => q.at > p.at && q.name);
    const lineEnd = [4, 5, 6].map((l) => voice.end(l)).find((e) => e > p.at) ?? p.at + 2;
    return Math.min(next ? next.at : Infinity, lineEnd + 0.4);
  };
  const nameOpacity = lastNamed ? clamp((t - lastNamed.at) / 0.25) * clamp((nameUntil(lastNamed) - t) / 0.3) : 0;
  const agentLit = active.length ? Math.max(...active.map((p) => pulse(t, p.at))) : 0;

  const slide = smooth(g('slide'));
  const tags = g('tags');
  const storeAside = smooth(g('storeAside'));
  const storeBack = smooth(g('storeBack'));
  const box = g('box');
  const aside = storeAside * (1 - storeBack);
  const storeX = lerp(BCX, 1196, aside);
  const storeY = lerp(300, 106, aside);
  const storeS = lerp(1.05, 0.34, aside);

  const shutter = g('shutter');
  const loop = g('loop');

  return (
    <g>
      <defs>
        <StoreDefs id={ID} />
        <ParcelDefs id={ID} />
        <linearGradient id={`${ID}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c7d7ff" stopOpacity="0.16" />
          <stop offset="0.45" stopColor="#c7d7ff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#c7d7ff" stopOpacity="0.13" />
        </linearGradient>
        <linearGradient id={`${ID}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b5468" />
          <stop offset="1" stopColor="#262c3a" />
        </linearGradient>
        <radialGradient id={`${ID}-spot`}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.09" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* the hidden simulator */}
      {box > 0.01 && (
        <g opacity={box}>
          <rect x={BOX.x0} y={BOX.y0} width={BOX.x1 - BOX.x0} height={BOX.y1 - BOX.y0} rx={20} fill="#05070c" stroke="#566077" strokeWidth={2} strokeDasharray="10 8" />
          {FOG_PUFFS.map((p, i) => (
            <circle key={i} cx={p.x + Math.sin(t * 0.25 + i) * 14} cy={p.y + Math.cos(t * 0.2 + i * 1.7) * 8} r={p.r} fill="#8a93a6" opacity={0.045} />
          ))}
        </g>
      )}
      <Label x={BCX - 40 * aside} y={106} size={26} color={DIM} opacity={g('boxLabel') * (1 - g('note'))}>
        the simulator
      </Label>
      <Label x={BCX - 40 * aside} y={106} size={26} color={DIM} opacity={g('note')}>
        the agent’s own notes: an example
      </Label>
      <StoreTile id={ID} x={storeX} y={storeY} s={storeS} opacity={box} glow={g('waves') * 0.6} />
      <Label x={BCX} y={408} size={28} color={PURPLE_HI} opacity={box * (1 - storeAside) * (1 - storeBack)}>
        store
      </Label>

      {/* sourcing: two lit cards and one sealed */}
      {(['catalog', 'supplier'] as const).map((key, i) => {
        const u = g(key);
        if (u <= 0.01) return null;
        const cx = i === 0 ? 840 : 1100;
        const rows = i === 0 ? ['price', 'stock'] : ['quantity', 'shipping'];
        return (
          <g key={key} opacity={u} transform={`translate(${cx},225) scale(${0.85 + 0.15 * u})`}>
            <circle r={150} fill={`url(#${ID}-spot)`} />
            <rect x={-115} y={-78} width={230} height={156} rx={14} fill="#121a2b" stroke={BLUE_HI} strokeWidth={2} />
            <text x={-95} y={-40} fontSize={28} fontWeight={800} fill={INK} fontFamily={UI}>
              {key}
            </text>
            {rows.map((r, j) => (
              <g key={r}>
                <text x={-95} y={2 + j * 40} fontSize={23} fill={BLUE_HI} fontFamily={UI}>
                  {r}
                </text>
                <rect x={30} y={-14 + j * 40} width={60 - j * 14} height={10} rx={5} fill={BLUE_HI} opacity={0.5} />
              </g>
            ))}
          </g>
        );
      })}
      {g('sealed') > 0.01 && (
        <g opacity={g('sealed')} transform={`translate(970,402) scale(${0.85 + 0.15 * g('sealed')})`}>
          <rect x={-160} y={-58} width={320} height={116} rx={14} fill="#020306" stroke="#3b4253" strokeWidth={2} />
          <g stroke={RED} strokeWidth={4} strokeLinecap="round" opacity={0.85}>
            <line x1={-130} y1={-30} x2={-94} y2={6} />
            <line x1={-94} y1={-30} x2={-130} y2={6} />
          </g>
          <text x={-74} y={-10} fontSize={26} fontWeight={700} fill={RED_TXT} fontFamily={UI}>
            hidden: hazard,
          </text>
          <text x={-74} y={26} fontSize={26} fontWeight={700} fill={RED_TXT} fontFamily={UI}>
            recovery date
          </text>
        </g>
      )}

      {/* the shelf of 50 */}
      {g('shelf') > 0.01 && (
        <g opacity={g('shelf')}>
          <rect x={715} y={138} width={510} height={262} rx={12} fill="#120c22" stroke={PURPLE} strokeOpacity={0.6} strokeWidth={2} />
          {SHELF.map((p, i) => {
            const filled = i < 30 ? 1 : stag(g('fill'), i - 30, 20, 0.5);
            const col = p.swap ? mix(p.c, p.c2, g('reshape')) : p.c;
            return (
              <g key={i}>
                <rect x={p.x - 20} y={p.y - 18} width={40} height={38} rx={5} fill="#1d1533" />
                {filled > 0.01 && (
                  <g transform={`translate(${p.x},${p.y + (1 - filled) * -30})`} opacity={filled}>
                    <rect x={-15} y={-14} width={30} height={30} rx={5} fill={col} opacity={0.9} />
                    <rect x={2} y={6} width={12} height={8} rx={2} fill="#ffffff" opacity={p.swap ? 0.4 + 0.6 * g('reshape') : 0.55} />
                  </g>
                )}
              </g>
            );
          })}
          {g('lid') > 0.01 && (
            <rect x={709} y={124 - (1 - g('lid')) * 30} width={522} height={14} rx={6} fill={PURPLE_HI} opacity={g('lid')} />
          )}
        </g>
      )}
      <Label x={BCX} y={452} size={30} weight={700} color={PURPLE_HI} opacity={g('cap')}>
        cap: 50 active listings
      </Label>

      {/* three jars of money */}
      {JARS.map((j, i) => (
        <Jar key={j.key} x={j.x} level={j.level} color={j.color} lit={g(`jar${i}`)} label={j.key} opacity={g('jars')} />
      ))}
      <Label x={BCX} y={482} size={22} color={DIM} opacity={g('sketch')}>
        levels: a sketch, not data
      </Label>

      {/* the memory document */}
      {g('note') > 0.01 && (
        <g opacity={g('note')} transform={`translate(970,285) scale(${0.85 + 0.15 * g('note')})`}>
          <rect x={-226} y={-134} width={452} height={268} rx={14} fill="#f1ecff" />
          <rect x={-226} y={-134} width={452} height={52} rx={14} fill="#c9b6ff" />
          <rect x={-226} y={-96} width={452} height={14} fill="#c9b6ff" />
          {Array.from({ length: 4 }, (_, i) => (
            <line key={i} x1={-200} x2={200} y1={-30 + i * 44} y2={-30 + i * 44} stroke="#b9aedb" strokeWidth={1.5} />
          ))}
          <text x={-200} y={-98} fontSize={26} fontWeight={800} fill="#2a1a4a" fontFamily={UI}>
            memory doc
          </text>
          <g transform="translate(150,-108)">
            <rect x={-46} y={-20} width={92} height={42} rx={8} fill="#ffffff" stroke="#6a3f9e" strokeWidth={2} />
            <text x={0} y={10} textAnchor="middle" fontSize={24} fontWeight={800} fill="#6a3f9e" fontFamily={UI}>
              {MONTHS[Math.floor(s.get(scene.months))]}
            </text>
          </g>
          <clipPath id={`${ID}-write`}>
            <rect x={-210} y={-70} width={420 * g('write')} height={110} />
          </clipPath>
          <g clipPath={`url(#${ID}-write)`}>
            <text x={-196} y={-38} fontSize={30} fontWeight={600} fontStyle="italic" fill="#2a1a4a" fontFamily={UI}>
              weak listings out
            </text>
            <text x={-196} y={6} fontSize={30} fontWeight={600} fontStyle="italic" fill="#2a1a4a" fontFamily={UI}>
              → more traffic
            </text>
          </g>
          {g('wrong') > 0.01 && (
            <g opacity={g('wrong')} transform={`translate(150,-16) scale(${lerp(1.6, 1, g('wrong'))})`}>
              <circle r={36} fill="none" stroke={RED} strokeWidth={5} />
              <line x1={-18} y1={-18} x2={18} y2={18} stroke={RED} strokeWidth={6} strokeLinecap="round" />
              <line x1={18} y1={-18} x2={-18} y2={18} stroke={RED} strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          <text x={-196} y={92} fontSize={28} fontWeight={800} fill="#c2264a" opacity={g('kept')} fontFamily={UI}>
            false, but kept
          </text>
        </g>
      )}

      {/* next hour: a clock and demand waves from the store */}
      {g('clockIn') > 0.01 && (
        <g opacity={g('clockIn')} transform="translate(800,175)">
          <circle r={46} fill="#0d1220" stroke={INK} strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-30} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <line x1={0} y1={0} x2={22 * Math.sin((g('tick') * 30 * Math.PI) / 180 + Math.PI / 2)} y2={-22 * Math.cos((g('tick') * 30 * Math.PI) / 180 + Math.PI / 2)} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
          <circle r={5} fill={INK} />
          <text x={62} y={10} fontSize={30} fontWeight={800} fill={AMBER} opacity={g('tick')} fontFamily={UI}>
            +1 hour
          </text>
        </g>
      )}
      {g('waves') > 0.01 &&
        [0, 1, 2].map((i) => {
          const u = ((t - 0) / 1.6 + i / 3) % 1;
          return <circle key={i} cx={BCX} cy={300} r={90 + u * 150} fill="none" stroke={TEAL} strokeWidth={4 * (1 - u)} opacity={g('waves') * (1 - u)} />;
        })}
      <Label x={BCX + 150} y={470} size={28} color={TEAL} opacity={g('waves')}>
        demand
      </Label>

      {/* left column: what the panel is, and how many */}
      <Label x={AX} y={350} size={30} weight={700} color={BLUE_HI} opacity={g('agentLabel')}>
        agent
      </Label>
      <Label x={175} y={200} size={110} weight={800} color={BLUE_HI} opacity={g('count')}>
        26
      </Label>
      <Label x={175} y={242} size={30} weight={700} opacity={g('toolsLabel')}>
        merchant tools
      </Label>
      <Label x={175} y={276} size={22} color={DIM} opacity={g('wayIn')}>
        the way in (by design)
      </Label>
      {/* the two withheld trend tools */}
      {slide > 0.01 &&
        WITHHELD.map((name, i) => {
          const from = abs((i + 5 - 3) * SLOT, ROW_Y[0]);
          const tx = 175;
          const ty = 312 + i * 40;
          const x = lerp(from.x, tx, slide);
          const y = lerp(from.y, ty, slide);
          const w = lerp(20, 246, smooth(span(slide, 0.3, 1)));
          return (
            <g key={name} opacity={tags}>
              <rect x={x - w / 2} y={y - 17} width={w} height={34} rx={8} fill="#1a1d27" stroke={RED} strokeWidth={2} />
              <text x={x} y={y + 7} textAnchor="middle" fontSize={21} fill="#b3bac8" fontFamily={MONO} opacity={g('tagNames')}>
                {name}
              </text>
            </g>
          );
        })}
      <Label x={175} y={288} size={24} weight={700} color={RED_TXT} opacity={Math.min(g('tagNames'), tags)}>
        + 2 withheld
      </Label>

      {/* the agent */}
      <Agent x={AX} y={AY} lit={Math.max(agentLit, 0.15 * g('b1'))} opacity={g('agent')} />
      {g('probe') > 0.01 && (
        <g opacity={g('probe')}>
          <line x1={HAND.x} y1={HAND.y - 40} x2={lerp(HAND.x, WX0 - WALL_W / 2 - 4, g('probe'))} y2={lerp(HAND.y - 40, 330, g('probe'))} stroke={BLUE_HI} strokeWidth={3} strokeDasharray="6 6" />
          {g('probe') > 0.9 && <circle cx={WX0 - WALL_W / 2} cy={330} r={18} fill="none" stroke={BLUE_HI} strokeWidth={3} />}
        </g>
      )}

      {/* beams of the active pulls */}
      {active.map((p, k) => {
        const lp = leverPos(p.g, p.i);
        const a = abs(lp.lx - 20, lp.ly);
        const out = abs(lp.lx + 8, lp.ly);
        const u = pulse(t, p.at);
        return (
          <g key={k} opacity={u}>
            <line x1={HAND.x} y1={HAND.y} x2={a.x} y2={a.y} stroke={BLUE_HI} strokeWidth={3} opacity={0.75} />
            <circle cx={lerp(HAND.x, a.x, clamp((t - p.at) / 0.3))} cy={lerp(HAND.y, a.y, clamp((t - p.at) / 0.3))} r={6} fill="#ffffff" />
            {p.to && (
              <line x1={out.x} y1={out.y} x2={lerp(out.x, p.to.x, clamp((t - p.at - 0.1) / 0.35))} y2={lerp(out.y, p.to.y, clamp((t - p.at - 0.1) / 0.35))} stroke="#ffffff" strokeWidth={2.5} strokeDasharray="3 7" opacity={0.8} />
            )}
          </g>
        );
      })}
      {lastNamed && nameOpacity > 0.01 && (
        <Label
          x={178}
          y={AY - 52}
          anchor="middle"
          size={21}
          font={MONO}
          weight={600}
          color={lastNamed.g === 4 && lastNamed.i === 4 ? INK : BLUE_HI}
          opacity={nameOpacity}
        >
          {GROUPS[lastNamed.g].tools[lastNamed.i]}
        </Label>
      )}

      {/* the glass wall */}
      <g transform={`translate(${WX},${WY}) scale(${ws})`} opacity={g('wall')}>
        <rect x={WALL_W / 2 - 2} y={-WALL_H / 2 + 8} width={16} height={WALL_H} rx={6} fill="#6c84b8" opacity={0.18} />
        <rect x={-WALL_W / 2} y={-WALL_H / 2} width={WALL_W} height={WALL_H} rx={18} fill={`url(#${ID}-glass)`} stroke="#d6e2ff" strokeOpacity={0.55} strokeWidth={2} />
        <path d={`M${-WALL_W / 2 + 30},${-WALL_H / 2} l60,0 l-120,${WALL_H * 0.42} l0,-60 z`} fill="#ffffff" opacity={0.05} />
        <line x1={-WALL_W / 2 + 3} y1={-WALL_H / 2 + 20} x2={-WALL_W / 2 + 3} y2={WALL_H / 2 - 20} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2} />
        {GROUPS.map((grp, gi) => {
          const glow = groupGlow[gi];
          return (
            <g key={grp.name}>
              {glow > 0.01 && (
                <>
                  <rect x={-WALL_W / 2 + 12} y={ROW_Y[gi] - 56} width={WALL_W - 24} height={86} rx={12} fill={BLUE} opacity={0.12 * glow} />
                  <text x={-WALL_W / 2 + 24} y={ROW_Y[gi] - 34} fontSize={22} fontWeight={700} fill={BLUE_HI} opacity={glow} fontFamily={UI}>
                    {grp.name}
                  </text>
                </>
              )}
              {grp.tools.map((tool, i) => {
                const idx = GROUPS.slice(0, gi).reduce((n, q) => n + q.tools.length, 0) + i;
                const on = stag(slotsOn, idx + (gi > 0 ? 2 : 0), 28, 0.5);
                if (on <= 0.01) return null;
                const lp = leverPos(gi, i);
                const sw = clamp(sweep26 * 30 - idx) * clamp(1 - (sweep26 * 30 - idx - 3) / 3);
                const lit = Math.max(glow * 0.9, 0.35 + 0.65 * sw, relit);
                return (
                  <g key={tool} opacity={on}>
                    <Lever x={lp.lx} y={lp.ly} lit={lit} pull={pullOf(gi, i)} grey={0} glow={Math.max(pullOf(gi, i), sw)} />
                  </g>
                );
              })}
              {gi === 0 &&
                WITHHELD.map((name, i) => {
                  const on = stag(slotsOn, 5 + i, 28, 0.5);
                  if (on <= 0.01 || slide > 0.05) return null;
                  return <Lever key={name} x={(i + 5 - 3) * SLOT} y={ROW_Y[0]} lit={0.35} pull={0} grey={g('grey')} glow={0} />;
                })}
            </g>
          );
        })}
        {/* the shutter that closes the window */}
        {shutter > 0.01 && (
          <g>
            <clipPath id={`${ID}-shut`}>
              <rect x={-WALL_W / 2} y={-WALL_H / 2} width={WALL_W} height={WALL_H} rx={18} />
            </clipPath>
            <g clipPath={`url(#${ID}-shut)`}>
              <rect x={-WALL_W / 2} y={-WALL_H / 2} width={WALL_W} height={WALL_H * shutter} fill={`url(#${ID}-steel)`} />
              {Array.from({ length: 12 }, (_, i) => {
                const y = -WALL_H / 2 + WALL_H * shutter - (i + 1) * 38;
                if (y < -WALL_H / 2) return null;
                return <line key={i} x1={-WALL_W / 2} x2={WALL_W / 2} y1={y} y2={y} stroke="#0f131c" strokeWidth={3} opacity={0.7} />;
              })}
              <rect x={-WALL_W / 2} y={-WALL_H / 2 + WALL_H * shutter - 10} width={WALL_W} height={10} fill="#8a96ad" />
            </g>
          </g>
        )}
      </g>
      <Label x={WX} y={WY + 10} size={30} weight={800} opacity={g('closedLabel') * (shutter > 0.6 ? 1 : 0)}>
        window closed
      </Label>

      {/* the loop */}
      {loop > 0.01 && (
        <g>
          <ellipse
            cx={LOOP.cx}
            cy={LOOP.cy}
            rx={LOOP.rx}
            ry={LOOP.ry}
            fill="none"
            stroke={PURPLE_HI}
            strokeOpacity={0.7}
            strokeWidth={4}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - loop}
            transform={`rotate(0 ${LOOP.cx} ${LOOP.cy})`}
          />
          {BEADS.map((b, i) => {
            const u = g(`b${i}`);
            const p = loopPt(b.deg);
            return (
              <g key={b.word}>
                <circle cx={p.x} cy={p.y} r={13} fill="#0d1120" stroke={PURPLE_HI} strokeWidth={3} opacity={loop} />
                {u > 0.01 && <circle cx={p.x} cy={p.y} r={9 * u} fill={i === 4 ? AMBER : PURPLE_HI} />}
                {u > 0.01 && <circle cx={p.x} cy={p.y} r={26} fill={i === 4 ? AMBER : PURPLE_HI} opacity={0.15 * u} />}
                <Label x={p.x + b.dx} y={p.y + b.dy} anchor={b.anchor} size={30} weight={700} color={i === 4 ? AMBER : INK} opacity={u}>
                  {b.word}
                </Label>
              </g>
            );
          })}
          {/* a travelling light along the loop */}
          {g('b0') > 0.5 &&
            (() => {
              const p = loopPt(300 + ((t * 40) % 360));
              return <circle cx={p.x} cy={p.y} r={6} fill="#ffffff" opacity={0.8} />;
            })()}
        </g>
      )}
      {/* a late parcel arrives at revisit and its evidence runs back to observe */}
      {g('lateParcel') > 0.01 && (
        <Parcel id={ID} x={lerp(300, loopPt(238).x + 46, smooth(g('lateParcel')))} y={lerp(580, loopPt(238).y + 44, smooth(g('lateParcel')))} w={72} late={1} opacity={g('lateParcel')} />
      )}
      {g('back') > 0.01 && (
        <path
          d={`M${loopPt(238).x},${loopPt(238).y} A${LOOP.rx},${LOOP.ry} 0 0 1 ${loopPt(300).x},${loopPt(300).y}`}
          fill="none"
          stroke={AMBER}
          strokeWidth={7}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - g('back')}
        />
      )}
    </g>
  );
}
export const vizScene = () => scene;
