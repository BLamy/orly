// Search the Claim, Keep the Source, chapter 4: the evidence graph. One tethered claim gains neighbours joined by typed
// arrows, within its paper and across papers; a contradiction stays a visible red link; four doors open on the same
// claims; an audit bar fills 143 of 146; and one lit route runs from a query to the source.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  BLUE,
  BLUE_LIT,
  Card,
  CastDefs,
  Chip,
  GOOD,
  GREY,
  MUTED,
  Magnifier,
  Page,
  PageBody,
  TEXT,
  Tag,
  Tether,
  Txt,
  beats,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  ui,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'askchem-4';

// ───────────────────────── the graph, in its own coordinates ─────────────────────────
const CW = 150;
const CH = 80;
const NODES = {
  A: { x: 0, y: 0 },
  B: { x: -205, y: -118 },
  C: { x: -205, y: 122 },
  D: { x: 330, y: -150 },
  E: { x: 385, y: 20 },
  F: { x: 320, y: 178 },
};
type NodeId = keyof typeof NODES;
const IDS: NodeId[] = ['A', 'B', 'C', 'D', 'E', 'F'];
/** A's paper: a small page in line 0, then the outline that holds A, B and C */
const SMALL_PAGE = { x: -440, y: -70, w: 96, h: 125 };
const BIG_PAGE = { x: -318, y: -212, w: 440, h: 420 };
interface Edge {
  from: NodeId;
  to: NodeId;
  type: string;
  red?: boolean;
  lx: number;
  ly: number;
  anchor?: 'start' | 'middle' | 'end';
}
const EDGES: Edge[] = [
  { from: 'B', to: 'A', type: 'supports', lx: -112, ly: -86, anchor: 'start' },
  { from: 'C', to: 'A', type: 'derives_from', lx: -112, ly: 100, anchor: 'start' },
  { from: 'A', to: 'E', type: 'extends', lx: 196, ly: 40 },
  { from: 'D', to: 'A', type: 'contradicts', red: true, lx: 150, ly: -128 },
  { from: 'F', to: 'A', type: 'cites_as_evidence', lx: 220, ly: 166, anchor: 'end' },
];

// route stops for the last line (stage units)
const STOPS = [
  { x: 150, name: ['query'] },
  { x: 385, name: ['fused', 'ranking'] },
  { x: 620, name: ['typed', 'claim'] },
  { x: 860, name: ['evidence', 'neighbourhood'] },
  { x: 1100, name: ['source'] },
];
const ROUTE_Y = 300;

// the audit: 148 sampled, 146 judgeable, 143 of the right type
const SAMPLED = 148;
const JUDGEABLE = 146;
const RIGHT = 143;
const PCT = ((RIGHT / JUDGEABLE) * 100).toFixed(1); // 97.9
const BAR_X = 100;
const BAR_W = 820;
const BAR_Y = 432;
const BAR_H = 36;

interface Place {
  x: number;
  y: number;
  k: number;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const b = beats(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const gx = tl.channel('gx', 770);
  const gy = tl.channel('gy', 300);
  const gk = tl.channel('gk', 1.4);
  const place = (p: Place, at: number, dur = 1.3) => {
    tl.tween(gx, p.x, { at, dur, ease: ease.move });
    tl.tween(gy, p.y, { at, dur, ease: ease.move });
    tl.tween(gk, p.k, { at, dur, ease: ease.move });
  };
  place({ x: 560, y: 318, k: 1 }, voice.on(0, 'findings') - 0.3, 1.2);
  place({ x: 640, y: 300, k: 0.55 }, voice.on(4, 'same') - 0.1);
  place({ x: 470, y: 310, k: 0.85 }, voice.at(5) - 0.4);
  place({ x: 600, y: 214, k: 0.6 }, voice.at(6) - 0.3);
  place({ x: 860, y: ROUTE_Y, k: 0.3 }, voice.at(7) - 0.1, 1.5);

  // line 0
  const cardA = b.up('cardA', 0, 0.5);
  const tether = b.up('tether', 0.2, 0.9, ease.draw);
  const answer = b.life('answer', voice.on(0, 'answer'), voice.on(0, 'how') + 0.3, 0.5, 0.5);
  const others = b.up('others', voice.on(0, 'findings'), 1.0, ease.linear);
  const relate = b.life('relate', voice.on(0, 'relate'), voice.at(1) + 0.9, 0.5, 0.4);
  const labelsOut = b.up('labelsOut', voice.at(4) - 0.2, 0.5, ease.move);
  const tag = b.life('tag', voice.on(0, 'findings'), voice.at(7) - 0.2, 0.5, 0.5);

  // line 1: within a paper
  const bigPage = b.up('bigPage', voice.on(1, 'Within'), 1.2, ease.move);
  const gloss = b.life('gloss', voice.on(1, 'typed'), voice.at(2) - 0.6, 0.5, 0.5);
  const edgeAt = [voice.on(1, 'supports'), voice.on(1, 'derives'), voice.on(2, 'extensions'), voice.on(2, 'contradictions'), voice.on(2, 'cite')];
  const edges = edgeAt.map((at, i) => b.up(`edge${i}`, at, 0.8, ease.draw));

  // line 2: across papers
  const otherPages = b.up('otherPages', voice.on(2, 'Across'), 0.9, ease.enter);

  // line 3: the contradiction stays visible
  const spot = b.life('spot', voice.on(3, 'contradiction'), voice.end(3) + 0.5, 0.7, 0.8);
  const redGlow = b.life('redGlow', voice.on(3, 'stays'), voice.end(3) + 0.5, 0.5, 0.8);
  const splitEnd = b.life('splitEnd', voice.on(3, 'claim#2'), voice.end(3) + 0.5, 0.8, 0.6);
  const toPaper = b.up('toPaper', voice.on(3, 'paper'), 0.6, ease.draw);
  const flat = b.life('flat', voice.on(3, 'not'), voice.at(4) + 1.0, 0.5, 0.5);
  const strike = b.up('strike', voice.on(3, 'flattened'), 0.6, ease.draw);

  // line 4: four doors
  const doorAt = [voice.on(4, 'web'), voice.on(4, 'programming'), voice.on(4, 'Python'), voice.on(4, 'model')];
  const doors = doorAt.map((at, i) => b.up(`door${i}`, at, 0.6, ease.pop));
  const sameId = b.life('sameId', voice.on(4, 'web') + 0.3, voice.at(5) - 0.1, 0.6, 0.5);
  const mcpGloss = b.life('mcpGloss', voice.on(4, 'protocol'), voice.at(5) + 1.2, 0.5, 0.5);
  const doorsGo = b.up('doorsGo', voice.at(5) - 0.2, 0.8, ease.move);

  // line 5: the agent's four tools
  const toolAt = [voice.on(5, 'search'), voice.on(5, 'inspect'), voice.on(5, 'browse'), voice.on(5, 'follow')];
  const tools = toolAt.map((at, i) => b.up(`tool${i}`, at, 0.5, ease.pop));
  const lightAll = b.life('lightAll', voice.on(5, 'search'), voice.on(5, 'inspect'), 0.4, 0.4);
  const inspect = b.life('inspect', voice.on(5, 'inspect'), voice.on(5, 'browse') - 0.1, 0.7, 0.6);
  const browse = b.up('browse', voice.on(5, 'browse'), 1.0, ease.move);
  const sourceDoi = b.life('sourceDoi', voice.on(5, 'source'), voice.at(6) + 0.6, 0.6, 0.5);
  const mcpGo = b.up('mcpGo', voice.at(6) + 0.2, 0.7, ease.move);

  // line 6: the audit
  const audit = b.up('audit', voice.on(6, 'audit'), 0.6);
  const fill = tl.channel('fill', 0);
  tl.tween(fill, RIGHT, { at: voice.on(6, '143'), dur: 1.0, ease: ease.enter });
  tl.tween(fill, JUDGEABLE, { at: voice.on(6, '146'), dur: 0.5, ease: ease.linear });
  const right = b.up('right', voice.on(6, '143'), 0.4);
  const ofText = b.up('ofText', voice.on(6, '146'), 0.4);
  const sampled = b.up('sampled', voice.on(6, 'judgeable'), 0.5);
  const pct = b.up('pct', voice.on(6, '97'), 0.6, ease.pop);
  const compact = b.up('compact', voice.at(7) - 0.1, 1.3, ease.move);

  // line 7: the route
  const stops = b.up('stops', voice.at(7) + 0.2, 1.2, ease.enter);
  const routeAt = [voice.on(7, 'search'), voice.on(7, 'compare'), voice.on(7, 'keep')];
  const route = tl.channel('route', 0);
  tl.tween(route, 2, { at: routeAt[0], dur: 0.9, ease: ease.move });
  tl.tween(route, 3, { at: routeAt[1], dur: 0.7, ease: ease.move });
  tl.tween(route, 4, { at: routeAt[2], dur: 0.9, ease: ease.move });

  return {
    tl,
    clock,
    gx,
    gy,
    gk,
    cardA,
    tether,
    answer,
    others,
    relate,
    labelsOut,
    tag,
    bigPage,
    gloss,
    edges,
    otherPages,
    spot,
    redGlow,
    splitEnd,
    toPaper,
    flat,
    strike,
    doors,
    sameId,
    mcpGloss,
    doorsGo,
    tools,
    lightAll,
    inspect,
    browse,
    sourceDoi,
    mcpGo,
    audit,
    fill,
    right,
    ofText,
    sampled,
    pct,
    compact,
    stops,
    route,
  };
}
const scene = buildScene();
type G = (c: { key: string }) => number;

// ───────────────────────── pieces ─────────────────────────
function ClaimNode({ id, x, y, w = CW, h = CH, opacity = 1, glow = 0, red = 0, letter = 1 }: { id: string; x: number; y: number; w?: number; h?: number; opacity?: number; glow?: number; red?: number; letter?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - w / 2 - 9} y={y - h / 2 - 9} width={w + 18} height={h + 18} rx={20} fill="none" stroke={AMBER_LIT} strokeWidth={4} opacity={glow} />}
      <Card uid={UID} x={x - w / 2} y={y - h / 2} w={w} h={h} red={red}>
        {letter > 0.01 && (
          <text x={x - w / 2 + 20} y={y + 16} fontSize={38} fontFamily={ui} fontWeight={800} fill="#f1f5fb" opacity={letter}>
            {id}
          </text>
        )}
        <rect x={x - w / 2 + 62} y={y - 4} width={w - 82} height={7} rx={3.5} fill="#9fbcf0" />
        <rect x={x - w / 2 + 62} y={y + 11} width={(w - 82) * 0.62} height={7} rx={3.5} fill="#5b7fc0" />
      </Card>
    </g>
  );
}

/** an arrow between two cards, from edge to edge */
function arrowPts(a: { x: number; y: number }, z: { x: number; y: number }) {
  const dx = z.x - a.x;
  const dy = z.y - a.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  // leave the card's box: scale to its half-width or half-height, whichever is hit first
  const cut = (u: number, v: number) => Math.min((CW / 2 + 10) / Math.max(Math.abs(u), 1e-6), (CH / 2 + 10) / Math.max(Math.abs(v), 1e-6));
  const c = cut(ux, uy);
  return { x1: a.x + ux * c, y1: a.y + uy * c, x2: z.x - ux * c, y2: z.y - uy * c, ux, uy };
}
function Arrow({ e, p, opacity = 1, bold = 0, end }: { e: Edge; p: number; opacity?: number; bold?: number; end?: { x: number; y: number } }) {
  if (p <= 0.001 || opacity <= 0.01) return null;
  const a = NODES[e.from];
  const z = end ?? NODES[e.to];
  const q = arrowPts(a, z);
  const color = e.red ? BAD : BLUE_LIT;
  const w = (e.red ? 4.5 : 3.5) + bold * 3;
  const ex = lerp(q.x1, q.x2, p);
  const ey = lerp(q.y1, q.y2, p);
  const hx = -q.uy;
  const hy = q.ux;
  const hs = 13 + bold * 4;
  return (
    <g opacity={opacity}>
      <line x1={q.x1} y1={q.y1} x2={ex} y2={ey} stroke={color} strokeWidth={w} strokeLinecap="round" />
      {p > 0.9 && <polygon points={`${ex},${ey} ${ex - q.ux * hs * 1.5 + hx * hs * 0.7},${ey - q.uy * hs * 1.5 + hy * hs * 0.7} ${ex - q.ux * hs * 1.5 - hx * hs * 0.7},${ey - q.uy * hs * 1.5 - hy * hs * 0.7}`} fill={color} />}
    </g>
  );
}

function Door({ x, y, w, h, name, open, opacity = 1 }: { x: number; y: number; w: number; h: number; name: string; open: number; opacity?: number }) {
  if (opacity <= 0.01 || open <= 0.01) return null;
  const s = 0.6 + 0.4 * Math.min(1, open);
  const r = w / 2;
  const d = `M${-w / 2},${h / 2} V${-h / 2 + r} A${r},${r * 0.6} 0 0 1 ${w / 2},${-h / 2 + r} V${h / 2} Z`;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity * Math.min(1, open * 1.5)}>
      <path d={d} fill="rgba(59,130,246,0.10)" stroke={BLUE_LIT} strokeWidth={3} />
      <Txt x={0} y={-h / 2 - 14} size={28} color={TEXT} weight={800}>
        {name}
      </Txt>
    </g>
  );
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g: G = (c) => s.get(c as never) as number;
  const S = scene;
  const t = g(S.clock);
  const P = { x: g(S.gx), y: g(S.gy), k: g(S.gk) };
  const at = (n: { x: number; y: number }) => ({ x: P.x + n.x * P.k, y: P.y + n.y * P.k });
  const edges = S.edges.map(g);
  const others = g(S.others);
  const spot = g(S.spot);
  const bigPage = smooth(g(S.bigPage));
  const otherPages = g(S.otherPages);
  const lightAll = g(S.lightAll);
  const sourceDoi = g(S.sourceDoi);
  const inspect = g(S.inspect);
  const stops = g(S.stops);
  const route = g(S.route);
  const compact = smooth(g(S.compact));
  const graphFade = 1; // the graph stays whole; it only moves and scales
  const textAt = (size: number) => clamp01((size * P.k - 19) / 1.5); // words too small to read at this scale leave

  const dimOf = (id: NodeId) => {
    if (spot <= 0) return 1;
    const keep = id === 'A' || id === 'D';
    return keep ? 1 : 1 - 0.72 * spot;
  };
  const nodeOp = (id: NodeId) => {
    if (id === 'A') return g(S.cardA);
    const i = IDS.indexOf(id) - 1;
    return smooth(clamp01(others * 1.8 - i * 0.2)) * dimOf(id);
  };
  // A's paper: small page → the outline round A, B, C
  const pg = {
    x: lerp(SMALL_PAGE.x, BIG_PAGE.x, bigPage),
    y: lerp(SMALL_PAGE.y, BIG_PAGE.y, bigPage),
    w: lerp(SMALL_PAGE.w, BIG_PAGE.w, bigPage),
    h: lerp(SMALL_PAGE.h, BIG_PAGE.h, bigPage),
  };
  const amberLocal = { x: pg.x + pg.w * lerp(0.86, 0.36, bigPage), y: pg.y + pg.h * lerp(0.42, 0.93, bigPage) };
  // the route through the stops
  const routeX = route <= 0 ? STOPS[0].x : (() => {
    const i = Math.min(3, Math.floor(route));
    return lerp(STOPS[i].x, STOPS[i + 1].x, route - i);
  })();

  return (
    <g>
      <CastDefs uid={UID} />

      <g opacity={graphFade}>
        <g transform={`translate(${P.x},${P.y}) scale(${P.k})`}>
          {/* A's paper */}
          <g transform={`translate(${pg.x},${pg.y})`} opacity={1 - 0.25 * spot * 0}>
            <PaperShape w={pg.w} h={pg.h} solid={1 - bigPage} glowDoi={sourceDoi * textAt(26)} />
          </g>
          <Txt x={BIG_PAGE.x + 24} y={BIG_PAGE.y + 44} size={28} anchor="start" color={TEXT} weight={700} opacity={clamp01((bigPage - 0.6) * 2.5) * (1 - spot) * textAt(28) * (1 - g(S.labelsOut))}>
            same paper
          </Txt>
          {/* other papers */}
          {(['D', 'E', 'F'] as NodeId[]).map((id) => {
            const n = NODES[id];
            const op = otherPages * dimOf(id);
            if (op <= 0.01) return null;
            return (
              <g key={id} transform={`translate(${n.x - CW / 2 - 22},${n.y - CH / 2 - 26})`} opacity={op}>
                <PaperShape w={CW + 44} h={CH + 48} solid={0} />
              </g>
            );
          })}
          <Txt x={NODES.D.x + 10} y={NODES.D.y - CH / 2 - 44} size={28} color={TEXT} weight={700} opacity={otherPages * (1 - spot) * textAt(28) * (1 - g(S.labelsOut))}>
            other papers
          </Txt>

          {/* the tether from A back to its sentence */}
          <Tether x1={amberLocal.x} y1={amberLocal.y} x2={-CW / 2} y2={6} p={g(S.tether)} flow={t * 0.05} width={3} bend={0.4} />

          {/* edges */}
          {EDGES.map((e, i) => {
            const isRed = !!e.red;
            const op = isRed ? 1 : 1 - 0.72 * spot;
            const bold = isRed ? spot : 0;
            return <Arrow key={i} e={e} p={smooth(edges[i])} opacity={op} bold={bold} />;
          })}
          {/* the red link's glow, and its second end on the paper */}
          <RedLink g={g} />

          {/* edge names */}
          {EDGES.map((e, i) => {
            const isRed = !!e.red;
            const op = clamp01(edges[i] * 1.5 - 0.3) * (isRed ? 1 : 1 - spot) * textAt(26) * (1 - g(S.labelsOut));
            if (op <= 0.01) return null;
            return (
              <Txt key={`l${i}`} x={e.lx} y={e.ly} size={26} anchor={e.anchor ?? 'middle'} color={isRed ? BAD : BLUE_LIT} weight={700} opacity={op}>
                {e.type}
              </Txt>
            );
          })}

          {/* the cards */}
          {IDS.map((id) => {
            const n = NODES[id];
            const lit = lightAll + (sourceDoi > 0 && (id === 'A' || id === 'B' || id === 'C') ? sourceDoi : 0);
            return <ClaimNode key={id} id={id} x={n.x} y={n.y} opacity={nodeOp(id)} glow={Math.min(1, lit)} letter={textAt(38) * (id === 'A' || id === 'D' ? 1 : 1 - spot)} />;
          })}

          {/* line 0: question marks between A and the rest */}
          {g(S.relate) > 0.01 &&
            IDS.slice(1).map((id) => {
              const n = NODES[id];
              return (
                <Txt key={`q${id}`} x={n.x * 0.5} y={n.y * 0.5 + 12} size={36} color={AMBER_LIT} weight={800} opacity={g(S.relate)}>
                  ?
                </Txt>
              );
            })}
        </g>
      </g>

      {/* labels in stage units */}
      <Tag x={60} y={64} text="made-up claims A–F" opacity={g(S.tag)} />
      <AnswerBubble g={g} at={at} />
      <Txt x={760} y={70} size={32} color={TEXT} weight={700} opacity={g(S.relate)}>
        how do they relate?
      </Txt>
      <Txt x={760} y={70} size={30} color={TEXT} weight={600} opacity={g(S.gloss)}>
        typed edge = a labelled arrow
      </Txt>
      <Flattened g={g} />
      <Doors g={g} />
      <Tools g={g} t={t} at={at} />
      <Inspect g={g} at={at} opacity={inspect} />
      <Audit g={g} />
      <Route g={g} t={t} stops={stops} route={route} routeX={routeX} />
    </g>
  );
}

function PaperShape({ w, h, solid, glowDoi = 0 }: { w: number; h: number; solid: number; glowDoi?: number }) {
  const f = Math.min(w, h) * 0.12;
  const d = `M0,0 H${w - f} L${w},${f} V${h} H0 Z`;
  return (
    <g>
      {solid > 0.01 && (
        <g opacity={solid}>
          <PageBody uid={UID} w={w} h={h}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect key={i} x={w * 0.13} y={h * (0.18 + i * 0.1)} width={w * (i === 2 ? 0.74 : 0.66)} height={Math.max(2, h * 0.035)} rx={2} fill={i === 3 ? '#5b3a06' : '#aab3c2'} />
            ))}
            <rect x={w * 0.1} y={h * 0.47} width={w * 0.8} height={h * 0.07} rx={3} fill={AMBER} opacity={0.9} />
          </PageBody>
        </g>
      )}
      {solid < 0.99 && (
        <g opacity={1 - solid}>
          <path d={d} fill="rgba(238,241,246,0.07)" stroke="#dfe6f0" strokeWidth={2.5} strokeOpacity={0.85} />
          <path d={`M${w - f},0 V${f} H${w}`} fill="none" stroke="#dfe6f0" strokeWidth={2} strokeOpacity={0.7} />
          {/* the amber sentence A came from */}
          <rect x={w * 0.07} y={h * 0.9} width={w * 0.34} height={10} rx={4} fill={AMBER} opacity={w > 300 ? 1 : 0} />
          {glowDoi > 0.01 && (
            <g opacity={glowDoi}>
              <rect x={w - 128} y={h - 50} width={104} height={36} rx={9} fill="#dbe6f7" stroke="#8fb0e3" strokeWidth={2} />
              <text x={w - 76} y={h - 24} fontSize={26} fontFamily={mono} fontWeight={700} fill="#1e3a8a" textAnchor="middle">
                DOI
              </text>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

function RedLink({ g }: { g: G }) {
  const S = scene;
  const spot = g(S.spot);
  const glow = g(S.redGlow);
  const split = g(S.splitEnd);
  const toPaper = g(S.toPaper);
  const e = EDGES[3];
  const q = arrowPts(NODES[e.from], NODES[e.to]);
  // second end: the paper's corner, where its DOI is
  const corner = { x: BIG_PAGE.x + BIG_PAGE.w - 30, y: BIG_PAGE.y + 26 };
  const mid = { x: lerp(q.x1, q.x2, 0.45), y: lerp(q.y1, q.y2, 0.45) };
  return (
    <g>
      {glow > 0.01 && <line x1={q.x1} y1={q.y1} x2={q.x2} y2={q.y2} stroke={BAD} strokeWidth={22} strokeLinecap="round" opacity={0.22 * glow} />}
      {split > 0.01 && (
        <g opacity={split}>
          <path d={`M${mid.x},${mid.y} Q${mid.x - 40},${corner.y - 30} ${corner.x + 10},${corner.y}`} fill="none" stroke={BAD} strokeWidth={4 + spot * 2} strokeLinecap="round" pathLength={1} strokeDasharray={`${toPaper} 2`} />
          <g opacity={clamp01(toPaper * 2 - 1)}>
            <rect x={corner.x - 30} y={corner.y - 16} width={66} height={32} rx={8} fill="#dbe6f7" stroke="#8fb0e3" strokeWidth={2} />
            <text x={corner.x + 3} y={corner.y + 8} fontSize={22} fontFamily={mono} fontWeight={700} fill="#1e3a8a" textAnchor="middle">
              DOI
            </text>
          </g>
          <Txt x={95} y={-16} size={24} anchor="start" color={BAD} weight={700}>
            claim → claim
          </Txt>
          <Txt x={corner.x + 52} y={corner.y - 30} size={24} anchor="start" color={BAD} weight={700} opacity={clamp01(toPaper * 2 - 1)}>
            claim → paper (DOI)
          </Txt>
        </g>
      )}
    </g>
  );
}

function AnswerBubble({ g, at }: { g: G; at: (n: { x: number; y: number }) => { x: number; y: number } }) {
  const o = g(scene.answer);
  if (o <= 0.01) return null;
  const a = at(NODES.A);
  const x = a.x + 70;
  const y = a.y - 110;
  return (
    <g opacity={o}>
      <rect x={x} y={y - 34} width={190} height={56} rx={28} fill="#14244a" stroke={BLUE_LIT} strokeWidth={2.5} />
      <path d={`M${x + 30},${y + 20} L${x + 10},${y + 50} L${x + 56},${y + 21}`} fill="#14244a" stroke={BLUE_LIT} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={x + 26} y={y + 14} width={34} height={8} fill="#14244a" />
      <Txt x={x + 95} y={y + 4} size={28} color={TEXT} weight={700} halo={false}>
        one answer
      </Txt>
    </g>
  );
}

function Flattened({ g }: { g: G }) {
  const o = g(scene.flat);
  if (o <= 0.01) return null;
  const st = smooth(g(scene.strike));
  return (
    <g opacity={o}>
      <Txt x={1140} y={176} size={34} color={MUTED} weight={700} italic>
        “It works.”
      </Txt>
      <line x1={1055} y1={164} x2={1055 + 170 * st} y2={164} stroke={BAD} strokeWidth={5} strokeLinecap="round" />
      <Txt x={1140} y={214} size={24} color={MUTED} weight={500}>
        not one confident
      </Txt>
      <Txt x={1140} y={244} size={24} color={MUTED} weight={500}>
        sentence
      </Txt>
    </g>
  );
}

const DOOR_POS = [
  { x: 230, y: 210, name: 'WEB' },
  { x: 1050, y: 210, name: 'REST' },
  { x: 230, y: 455, name: 'PYTHON SDK' },
  { x: 1050, y: 455, name: 'MCP' },
];
function Doors({ g }: { g: G }) {
  const S = scene;
  const go = smooth(g(S.doorsGo));
  const mcpGo = smooth(g(S.mcpGo));
  return (
    <g>
      {DOOR_POS.map((d, i) => {
        const open = g(S.doors[i]);
        if (open <= 0.01) return null;
        const isMcp = i === 3;
        // in line 5 the MCP door moves to the right and grows; the others close
        const x = isMcp ? lerp(d.x, 1030, go) : d.x;
        const y = isMcp ? lerp(d.y, 300, go) : d.y;
        const w = isMcp ? lerp(210, 260, go) : 210;
        const h = isMcp ? lerp(170, 400, go) : 170;
        const op = isMcp ? 1 - mcpGo : 1 - go;
        const card = { x: x, y: y + h / 2 - 50 };
        return (
          <g key={i}>
            <Door x={x} y={y} w={w} h={h} name={d.name} open={open} opacity={op} />
            {(!isMcp || go < 0.5) && (
              <g opacity={clamp01(open * 1.5 - 0.5) * op * (isMcp ? 1 - go * 2 : 1)}>
                <rect x={card.x - 36} y={card.y - 24} width={72} height={48} rx={9} fill="#16305f" stroke={BLUE} strokeWidth={2} />
                <rect x={card.x - 36} y={card.y - 24} width={72} height={9} rx={4} fill={BLUE} />
                <text x={card.x} y={card.y + 15} fontSize={26} fontFamily={ui} fontWeight={800} fill="#f1f5fb" textAnchor="middle">
                  A
                </text>
              </g>
            )}
          </g>
        );
      })}
      <Txt x={640} y={110} size={28} color={BLUE_LIT} weight={700} opacity={g(S.sameId)}>
        same claim A behind every door
      </Txt>
      <Txt x={1050} y={572} size={24} color={MUTED} weight={600} opacity={g(S.mcpGloss) * (1 - go)}>
        MCP = how an AI agent plugs in
      </Txt>
    </g>
  );
}

const TOOL_NAMES = ['search', 'get claim', 'browse', 'source(DOI)'];
function Tools({ g, t, at }: { g: G; t: number; at: (n: { x: number; y: number }) => { x: number; y: number } }) {
  const S = scene;
  const go = smooth(g(S.doorsGo));
  const mcpGo = smooth(g(S.mcpGo));
  if (go <= 0.5 || mcpGo >= 0.99) return null;
  const tools = S.tools.map(g);
  const browse = g(S.browse);
  void at;
  return (
    <g opacity={1 - mcpGo}>
      {TOOL_NAMES.map((name, i) => {
        const u = tools[i];
        if (u <= 0.01) return null;
        const y = 250 + i * 66;
        const active = i === 3 ? g(S.sourceDoi) : i === 0 ? g(S.lightAll) : i === 1 ? g(S.inspect) : browse > 0 && browse < 1 ? 1 : 0;
        return (
          <g key={i} opacity={clamp01(u)}>
            <Chip x={1030} y={y} text={name} size={26} isMono anchor="middle" fill={mix('#0f1a33', '#3a2a08', active)} stroke={mix(BLUE_LIT, AMBER, active)} color={mix('#e6edf6', AMBER_LIT, active)} />
          </g>
        );
      })}
      {/* browse: a cursor steps down a three-level path beside the tag */}
      {tools[2] > 0.01 && (
        <g opacity={clamp01(tools[2]) * (1 - clamp01((g(S.tools[3]) - 0.2) * 2))}>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={1170 + i * 14} cy={360 + i * 26 - 36} r={6} fill={BLUE_LIT} />
          ))}
          <path d="M1170,324 L1184,350 L1198,376" fill="none" stroke={BLUE_LIT} strokeWidth={2.5} />
          <circle cx={1170 + 28 * smooth(browse)} cy={324 + 52 * smooth(browse)} r={12} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
        </g>
      )}
    </g>
  );
}

function Inspect({ g, at, opacity }: { g: G; at: (n: { x: number; y: number }) => { x: number; y: number }; opacity: number }) {
  if (opacity <= 0.01) return null;
  const a = at(NODES.A);
  const u = smooth(opacity);
  const w = lerp(CW * g(scene.gk), 380, u);
  const h = lerp(CH * g(scene.gk), 220, u);
  const x = lerp(a.x, 560, u) - w / 2;
  const y = lerp(a.y, 300, u) - h / 2;
  return (
    <g opacity={Math.min(1, opacity * 1.4)}>
      <Card uid={UID} x={x} y={y} w={w} h={h} lift={u}>
        <g opacity={clamp01(u * 2 - 1)}>
          <text x={x + 26} y={y + 64} fontSize={40} fontFamily={ui} fontWeight={800} fill="#f1f5fb">
            A
          </text>
          <Txt x={x + 80} y={y + 60} size={24} anchor="start" color={MUTED} weight={500} halo={false}>
            type
          </Txt>
          <Chip x={x + 170} y={y + 52} text="reaction" size={22} />
          <Txt x={x + 80} y={y + 116} size={24} anchor="start" color={MUTED} weight={500} halo={false}>
            source
          </Txt>
          <Chip x={x + 170} y={y + 108} text="DOI" size={22} isMono fill="#dbe6f7" stroke="#8fb0e3" color="#1e3a8a" />
          <Txt x={x + 80} y={y + 172} size={24} anchor="start" color={AMBER_LIT} weight={600} halo={false}>
            quote
          </Txt>
          <Chip x={x + 170} y={y + 164} text="“ … ”" size={22} fill={AMBER} stroke={AMBER} color="#2a1a02" />
        </g>
      </Card>
    </g>
  );
}

function Audit({ g }: { g: G }) {
  const S = scene;
  const audit = g(S.audit);
  if (audit <= 0.01) return null;
  const fill = g(S.fill);
  const c = smooth(g(S.compact));
  const pct = g(S.pct);
  const seg = BAR_W / JUDGEABLE;
  const shown = Math.floor(fill + 0.0001);
  const barOp = audit * (1 - c);
  const below = BAR_Y + BAR_H + 38;
  return (
    <g>
      {barOp > 0.01 && (
        <g opacity={barOp}>
          <Txt x={BAR_X} y={BAR_Y - 22} size={28} anchor="start" color={TEXT} weight={700}>
            audit: relation type only
          </Txt>
          <rect x={BAR_X - 4} y={BAR_Y - 4} width={BAR_W + 8} height={BAR_H + 8} rx={8} fill="#0b1328" stroke="#33466e" strokeWidth={1.5} />
          {Array.from({ length: shown }, (_, i) => (
            <rect key={i} x={BAR_X + i * seg + 0.6} y={BAR_Y} width={seg - 1.2} height={BAR_H} rx={1} fill={i < RIGHT ? GOOD : BAD} />
          ))}
          <Txt x={BAR_X + BAR_W} y={below} size={28} anchor="end" color={BAD} weight={800} opacity={clamp01((fill - RIGHT) / 2)}>
            3 wrong
          </Txt>
        </g>
      )}
      {/* the spoken numbers: beside the bar, then gathered in the corner for the last line */}
      <Txt x={lerp(BAR_X + 138, 1220, c)} y={lerp(below, 140, c)} size={lerp(28, 24, c)} anchor="end" color={GOOD} weight={800} opacity={g(S.right)}>
        {RIGHT} right
      </Txt>
      <Txt x={lerp(BAR_X + BAR_W / 2, 1220, c)} y={lerp(below, 172, c)} size={24} anchor={c > 0.5 ? 'end' : 'middle'} color={MUTED} weight={600} opacity={g(S.ofText)}>
        of {JUDGEABLE} judgeable
        <tspan opacity={g(S.sampled)}> · {SAMPLED} sampled</tspan>
      </Txt>
      {pct > 0.01 && (
        <Txt x={lerp(1214, 1220, c)} y={lerp(BAR_Y + BAR_H + 6, 108, c)} size={lerp(92, 48, c)} anchor="end" color={GOOD} weight={800} opacity={Math.min(1, pct)}>
          {PCT}%
        </Txt>
      )}
    </g>
  );
}

function Route({ g, t, stops, route, routeX }: { g: G; t: number; stops: number; route: number; routeX: number }) {
  if (stops <= 0.01) return null;
  const lit = (i: number) => clamp01(route - i + 1);
  return (
    <g>
      {/* the rail and the light running along it */}
      <line x1={STOPS[0].x} y1={ROUTE_Y} x2={STOPS[4].x} y2={ROUTE_Y} stroke="#2a3b60" strokeWidth={6} strokeLinecap="round" opacity={stops} />
      {route > 0 && <line x1={STOPS[0].x} y1={ROUTE_Y} x2={routeX} y2={ROUTE_Y} stroke={AMBER_LIT} strokeWidth={6} strokeLinecap="round" />}
      {route > 0 && route < 4 && <circle cx={routeX} cy={ROUTE_Y} r={12 + Math.sin(t * 6) * 2} fill={AMBER_LIT} />}

      {/* 1: the query */}
      <g opacity={stops}>
        <rect x={STOPS[0].x - 82} y={ROUTE_Y - 30} width={164} height={60} rx={30} fill="#0f1a33" stroke={mix('#5b7fc0', AMBER_LIT, lit(0))} strokeWidth={3} />
        <Magnifier x={STOPS[0].x - 44} y={ROUTE_Y - 4} r={12} color={mix(BLUE_LIT, AMBER_LIT, lit(0))} />
        <rect x={STOPS[0].x - 12} y={ROUTE_Y - 4} width={70} height={8} rx={4} fill="#9fbcf0" />
      </g>
      {/* 2: the fused ranking */}
      <g opacity={stops}>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <rect x={STOPS[1].x - 55} y={ROUTE_Y - 66 + i * 46} width={110} height={38} rx={9} fill="#16305f" stroke={i === 0 ? mix(BLUE, AMBER_LIT, lit(1)) : BLUE} strokeWidth={i === 0 ? 3 : 2} />
            <rect x={STOPS[1].x - 55} y={ROUTE_Y - 66 + i * 46} width={110} height={8} rx={4} fill={BLUE} />
          </g>
        ))}
      </g>
      {/* 3: the typed claim */}
      <g opacity={stops}>
        <ClaimNode id="A" x={STOPS[2].x} y={ROUTE_Y} glow={lit(2)} />
      </g>
      {/* 5: the source */}
      <g opacity={stops}>
        <Page uid={UID} x={STOPS[4].x - 55} y={ROUTE_Y - 72} w={110} lines={8} amberRow={4} amber={0.35 + 0.65 * lit(4)} />
      </g>
      {/* names */}
      {STOPS.map((st, i) => (
        <g key={i} opacity={stops}>
          {st.name.map((line, j) => (
            <Txt key={j} x={st.x} y={ROUTE_Y + 112 + j * 32} size={28} color={mix('#c7d3e6', i === 4 ? AMBER_LIT : TEXT, lit(i))} weight={700}>
              {line}
            </Txt>
          ))}
        </g>
      ))}
    </g>
  );
}

export const vizScene = () => scene;
