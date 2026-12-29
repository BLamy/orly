// Search the Claim, Keep the Source, chapter 1: one big paper page; one sentence on it lifts off as a claim card,
// grows its fields and a blue tether back to the exact spot, is rejected without evidence, and becomes one of 2.4M.
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  BLUE,
  BLUE_LIT,
  BracesIcon,
  Card,
  CastDefs,
  Chip,
  Cross,
  FigureIcon,
  Flag,
  GOOD,
  GREY,
  INK,
  MUTED,
  Magnifier,
  PAGE_LINES,
  Page,
  PageBody,
  Padlock,
  TEXT,
  TableIcon,
  Tag,
  Tether,
  Tick,
  Txt,
  beats,
  chipW,
  clamp01,
  cubicPoint,
  lerp,
  mix,
  mono,
  smooth,
  tetherCurve,
  ui,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'askchem-1';

// ───────────────────────── the page ─────────────────────────
const PW = 420;
const PH = 530;
const ROW0 = 100;
const PITCH = 19.5;
const S_ROW = 20; // the sentence's row in the scrolling text
const FIG_ROW = 25; // the figure takes rows 25..30
const SCROLL_END = 12 * PITCH;
const SENT_Y = ROW0 + S_ROW * PITCH - SCROLL_END; // 256, page-local
const SENT_X0 = 34;
const SENT_X1 = 386;
const FIG_Y0 = ROW0 + FIG_ROW * PITCH - SCROLL_END - 8;
const FIG_Y1 = FIG_Y0 + 6 * PITCH;
const SENTENCE = 'Suzuki coupling works in water.';
const QUOTE = '“works in water”';
const DOI_TEXT = 'DOI 10.xxxx/example';

/** where the page stands: top-left and scale */
interface Place {
  x: number;
  y: number;
  k: number;
}
const PAGE_HOME: Place = { x: 86, y: 52, k: 1 };
const PAGE_LAST: Place = { x: 100, y: 112, k: 0.9 };

// the heap of 48 pages and the field of 784 cards: 784 / 48 = 16.3, the paper's 2.4M / 147K
const HEAP_N = 48;
const rnd = mulberry32(77);
const HEAP = Array.from({ length: HEAP_N }, (_, i) => {
  const col = i % 8;
  const row = Math.floor(i / 8);
  return {
    x: 150 + col * 38 + (rnd() - 0.5) * 10 + (row % 2) * 12,
    y: 196 + row * 44 + (rnd() - 0.5) * 8,
    rot: (rnd() - 0.5) * 16,
    d: 0,
  };
});
// the big page becomes the heap's middle page; the others arrive by distance from it
const HEAP_SEED = 27;
HEAP.forEach((h) => {
  h.d = Math.hypot(h.x - HEAP[HEAP_SEED].x, h.y - HEAP[HEAP_SEED].y);
});
const HEAP_DMAX = Math.max(...HEAP.map((h) => h.d));
const HEAP_W = 30;

const FIELD_COLS = 28;
const FIELD_N = 28 * 28;
const FX0 = 706;
const FY0 = 196;
const FPX = 15.2;
const FPY = 9.8;
const FIELD = Array.from({ length: FIELD_N }, (_, i) => {
  const c = i % FIELD_COLS;
  const r = Math.floor(i / FIELD_COLS);
  return { x: FX0 + c * FPX, y: FY0 + r * FPY, d: 0 };
});
const FIELD_SEED = 14 * FIELD_COLS + 14;
FIELD.forEach((f) => {
  f.d = Math.hypot(f.x - FIELD[FIELD_SEED].x, (f.y - FIELD[FIELD_SEED].y) * 1.4);
});
const FIELD_DMAX = Math.max(...FIELD.map((f) => f.d));

// ───────────────────────── the card ─────────────────────────
const CX = 640;
const CW = 560;
const CARD_Y = 96;
const CARD_Y_LAST = 150;
const HEAD_H = 96;
const ROW_H = 60;
const VX = 860; // where row values start

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const b = beats(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the page, more pages behind it, the one sentence
  const page = b.up('page', 0, 0.5);
  const scroll = tl.channel('scroll', 0);
  tl.tween(scroll, SCROLL_END - 40, { at: 0, dur: voice.on(0, 'one'), ease: ease.linear });
  tl.tween(scroll, SCROLL_END, { at: voice.on(0, 'one'), dur: 1.1, ease: ease.enter });
  const fan = b.life('fan', voice.on(0, 'papers') - 0.1, voice.at(1) + 0.4, 0.8, 0.7);
  const getPaper = b.life('getPaper', voice.on(0, 'papers'), voice.on(1, 'changes'), 0.5, 0.5);
  const amber = b.up('amber', voice.on(0, 'one'), 0.6);
  const needOne = b.life('needOne', voice.on(0, 'one'), voice.on(1, 'changes'), 0.5, 0.5);

  // line 1: the unit changes; the sentence is cut out and lifts off as a card
  const unit = b.life('unit', voice.on(1, 'changes'), voice.on(1, 'atomic'), 0.5, 0.5);
  const strike = b.up('strike', voice.on(1, 'unit'), 0.5, ease.draw);
  const toClaim = b.up('toClaim', voice.on(1, 'retrieval'), 0.6);
  const cut = b.life('cut', voice.on(1, 'cuts'), voice.on(1, 'claims') + 0.6, 0.9, 0.5);
  const lift = b.up('lift', voice.on(1, 'atomic'), 1.1, ease.move);
  const atomic = b.life('atomic', voice.on(1, 'stand'), voice.at(2) + 0.6, 0.5, 0.5);

  // line 2: four rows grow, the tether lands on the place
  const rType = b.up('rType', voice.on(2, 'type'), 0.55);
  const rConf = b.up('rConf', voice.on(2, 'confidence'), 0.55);
  const rSrc = b.up('rSrc', voice.on(2, 'source'), 0.55);
  const rEv = b.up('rEv', voice.on(2, 'exact'), 0.55);
  const anchor = b.up('anchor', voice.on(2, 'exact'), 0.9, ease.move);

  // line 3: the lock; no DOI is a rejection; the DOI arrives
  const tetherGlow = b.life('tetherGlow', voice.on(3, 'tether'), voice.end(3), 0.4, 0.6);
  const lock = b.life('lock', voice.on(3, 'not'), voice.on(5, 'Remove'), 0.5, 0.4);
  const noDoi = b.life('noDoi', voice.on(3, 'not'), voice.on(3, 'digital') + 0.3, 0.4, 0.4);
  const doiFly = b.up('doiFly', voice.on(3, 'digital'), 1.0, ease.move);
  const doiTick = b.up('doiTick', voice.on(3, 'identifier'), 0.5, ease.pop);
  const doiGloss = b.life('doiGloss', voice.on(3, 'identifier'), voice.on(4, 'explicit') - 0.4, 0.5, 0.4);

  // line 4: quote, or locator for a figure, table or structured result
  const quote = b.up('quote', voice.on(4, 'verbatim'), 0.7, ease.move);
  const rLoc = b.up('rLoc', voice.on(4, 'explicit'), 0.6);
  const pointer = b.up('pointer', voice.on(4, 'locator'), 0.8, ease.draw);
  const icFig = b.up('icFig', voice.on(4, 'figure'), 0.4, ease.pop);
  const icTab = b.up('icTab', voice.on(4, 'table'), 0.4, ease.pop);
  const icStr = b.up('icStr', voice.on(4, 'structured'), 0.4, ease.pop);

  // line 5: evidence pulled, the card rejected; back again, with what the check does and doesn't do
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(5, 'Remove'), dur: 0.8, ease: ease.move });
  tl.tween(pull, 0, { at: voice.on(5, 'But'), dur: 0.7, ease: ease.move });
  const locGone = b.up('locGone', voice.on(5, 'kinds'), 0.6, ease.move);
  const reject = b.life('reject', voice.on(5, 'rejects'), voice.on(5, 'But'), 0.5, 0.5);
  const snap = tl.channel('snap', 0);
  tl.tween(snap, 1, { at: voice.on(5, 'rejects'), dur: 0.6, ease: ease.move });
  tl.tween(snap, 0, { at: voice.on(5, 'But') + 0.1, dur: 0.9, ease: ease.draw });
  const fold = b.up('fold', voice.on(5, 'But'), 0.8, ease.move);
  const chkThere = b.life('chkThere', voice.on(5, 'checks'), voice.end(5) + 0.7, 0.5, 0.5);
  const chkRead = b.life('chkRead', voice.on(5, 'not'), voice.end(5) + 0.7, 0.5, 0.5);
  const flags = b.life('flags', voice.on(5, 'reads'), voice.end(5) + 0.7, 0.5, 0.5);

  // line 6: page into a heap of papers, card into a field of claims, two counts
  const heap = tl.channel('heap', 0);
  tl.tween(heap, 1, { at: voice.on(6, 'Accepted'), dur: 1.2, ease: ease.move });
  tl.tween(heap, 0, { at: voice.on(7, 'paper'), dur: 1.3, ease: ease.move });
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: voice.on(6, 'Accepted') + 0.5, dur: 1.4, ease: ease.enter });
  tl.tween(pile, 0, { at: voice.on(7, 'paper') - 0.2, dur: 1.0, ease: ease.move });
  const field = tl.channel('field', 0);
  tl.tween(field, 1, { at: voice.on(6, 'cards'), dur: 1.6, ease: ease.enter });
  tl.tween(field, 0, { at: voice.on(7, 'paper') - 0.2, dur: 1.0, ease: ease.move });
  const names = b.up('names', voice.on(6, 'cards'), 0.6);
  const nClaims = b.up('nClaims', voice.on(6, 'roughly'), voice.after(6, 'million') - voice.on(6, 'roughly'), ease.enter);
  const nPapers = b.up('nPapers', voice.on(6, 'one'), voice.after(6, 'thousand') - voice.on(6, 'one'), ease.enter);
  const sum = b.life('sum', voice.on(6, 'papers'), voice.on(7, 'still'), 0.6, 0.5);
  const last = tl.channel('last', 0); // home positions for the last line, switched while everything is tiny
  tl.set(last, 1, voice.at(7) - 0.3);
  const corner = b.up('corner', voice.on(7, 'paper'), 1.2, ease.move);

  // line 7: back to one page, one card, one tether
  const search = b.up('search', voice.on(7, 'searchable'), 0.5, ease.pop);
  const route = b.up('route', voice.on(7, 'route'), 1.4, ease.linear);
  const routeLbl = b.up('routeLbl', voice.on(7, 'route'), 0.5);

  return {
    tl,
    clock,
    page,
    scroll,
    fan,
    getPaper,
    amber,
    needOne,
    unit,
    strike,
    toClaim,
    cut,
    lift,
    atomic,
    rType,
    rConf,
    rSrc,
    rEv,
    anchor,
    tetherGlow,
    lock,
    noDoi,
    doiFly,
    doiTick,
    doiGloss,
    quote,
    rLoc,
    pointer,
    icFig,
    icTab,
    icStr,
    pull,
    locGone,
    reject,
    snap,
    fold,
    chkThere,
    chkRead,
    flags,
    heap,
    pile,
    field,
    names,
    nClaims,
    nPapers,
    sum,
    last,
    corner,
    search,
    route,
    routeLbl,
  };
}
const scene = buildScene();
type V = { [K in keyof typeof scene]: number };

function sample(s: SceneState): V {
  const out = {} as V;
  for (const k of Object.keys(scene) as (keyof typeof scene)[]) {
    if (k === 'tl') continue;
    out[k] = s.get(scene[k] as never) as number;
  }
  return out;
}

// ───────────────────────── geometry per frame ─────────────────────────
function pagePlace(v: V): Place {
  const home = v.last > 0.5 ? PAGE_LAST : PAGE_HOME;
  const h = HEAP[HEAP_SEED];
  const kHeap = HEAP_W / PW;
  const u = v.heap;
  const k = Math.exp(lerp(Math.log(home.k), Math.log(kHeap), u));
  // the page's centre travels in a straight line; its top-left follows from the scale
  const cx = lerp(home.x + (PW * home.k) / 2, h.x + HEAP_W / 2, u);
  const cy = lerp(home.y + (PH * home.k) / 2, h.y + (HEAP_W * 1.3) / 2, u);
  return { x: cx - (PW * k) / 2, y: cy - (PH * k) / 2 + Math.sin(v.clock * 0.6) * 2.5 * (1 - u), k };
}
const onPage = (p: Place, lx: number, ly: number): [number, number] => [p.x + lx * p.k, p.y + ly * p.k];

interface CardLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  rows: number[]; // centre y of each row
  rowK: number[]; // how open each row is
  evY: number; // the evidence row
  s: number; // scale for the heap
  ox: number;
  oy: number;
}
function cardLayout(v: V): CardLayout {
  const top = lerp(CARD_Y, CARD_Y_LAST, v.last);
  const bob = Math.sin(v.clock * 0.5 + 1.3) * 3;
  const y = top + bob;
  const rowK = [
    v.rType * (1 - v.fold),
    v.rConf * (1 - v.fold),
    v.rSrc * (1 - v.fold * (1 - v.last)),
    v.rEv,
    v.rLoc * (1 - v.locGone),
  ];
  const rows: number[] = [];
  let acc = y + HEAD_H;
  rowK.forEach((k) => {
    rows.push(acc + (ROW_H / 2) * Math.max(k, 0.0001));
    acc += ROW_H * k;
  });
  const h = acc - y + 12 * Math.min(1, v.rType + v.rSrc);
  // the heap shrinks the card into the field's middle card
  const f = FIELD[FIELD_SEED];
  const s1 = 12 / CW;
  const s = Math.exp(lerp(0, Math.log(s1), v.heap));
  const ccx = CX + CW / 2;
  const ccy = y + h / 2;
  const ox = lerp(ccx, f.x + 6, v.heap) - ccx * s;
  const oy = lerp(ccy, f.y + 3.5, v.heap) - ccy * s;
  return { x: CX, y, w: CW, h, rows, rowK, evY: rows[3], s, ox, oy };
}

// ───────────────────────── the scrolling page ─────────────────────────
function BigPage({ v, p }: { v: V; p: Place }) {
  const rows = [];
  const scroll = v.scroll;
  const first = Math.max(0, Math.floor((scroll + 80 - ROW0) / PITCH));
  for (let i = first; i < first + 24; i++) {
    const y = ROW0 + i * PITCH - scroll;
    if (y < 84 || y > PH - 34) continue;
    if (i === S_ROW) continue;
    if (i >= FIG_ROW && i < FIG_ROW + 6) continue;
    const w = PAGE_LINES[i % PAGE_LINES.length];
    if (!w) continue;
    rows.push(<rect key={i} x={34} y={y - 3.5} width={(PW - 68) * w} height={7} rx={3.5} fill={INK} />);
  }
  const sy = ROW0 + S_ROW * PITCH - scroll;
  const figY = ROW0 + FIG_ROW * PITCH - scroll - 8;
  const fade = clamp01((PH - 40 - sy) / 30) * clamp01((sy - 84) / 20);
  const figVis = clamp01((PH - 34 - figY) / 1);
  const lit = v.amber;
  const cutU = v.cut;
  const doiOn = 1 - v.heap;
  return (
    <g transform={`translate(${p.x},${p.y}) scale(${p.k})`}>
      <PageBody uid={UID} w={PW} h={PH}>
        <rect x={34} y={38} width={250} height={14} rx={5} fill="#5b6778" />
        <rect x={34} y={62} width={170} height={8} rx={4} fill="#b4bdca" />
        <clipPath id={`${UID}-body`}>
          <rect x={0} y={80} width={PW} height={PH - 112} />
        </clipPath>
        <g clipPath={`url(#${UID}-body)`}>
          {rows}
          {figVis > 0 && (
            <g transform={`translate(34,${figY})`}>
              <rect x={0} y={0} width={200} height={104} rx={4} fill="#e2e7ef" stroke="#b9c2cf" strokeWidth={1.5} />
              {[38, 62, 50, 80, 70].map((hh, i) => (
                <rect key={i} x={20 + i * 34} y={92 - hh} width={20} height={hh} rx={2} fill={i === 3 ? '#7c8aa0' : '#a5b0c0'} />
              ))}
              {[0, 1, 2, 3].map((i) => (
                <rect key={`c${i}`} x={218} y={10 + i * 22} width={i === 3 ? 60 : 96} height={7} rx={3.5} fill={INK} />
              ))}
            </g>
          )}
          <g opacity={fade}>
            {lit > 0 && <rect x={SENT_X0 - 6} y={sy - 17} width={(SENT_X1 - SENT_X0 + 12) * smooth(lit * 1.4)} height={30} rx={5} fill={AMBER} opacity={0.95} />}
            <text x={SENT_X0} y={sy + 7} fontSize={22} fontFamily={ui} fontWeight={600} opacity={clamp01((22 * p.k - 18.8) / 1.2)} fill={mix('#8792a3', '#2a1a02', lit)}>
              {SENTENCE}
            </text>
          </g>
          {cutU > 0 && (
            <rect
              x={SENT_X0 - 12}
              y={sy - 23}
              width={SENT_X1 - SENT_X0 + 24}
              height={42}
              rx={9}
              fill="none"
              stroke={BLUE}
              strokeWidth={3}
              strokeDasharray="10 7"
              opacity={Math.min(1, cutU * 3)}
              strokeDashoffset={-cutU * 40}
            />
          )}
        </g>
        {doiOn > 0.05 && 22 * p.k > 18.8 && (
          <g opacity={doiOn}>
            <rect x={PW - 118} y={PH - 30} width={84} height={30} rx={8} fill="#dbe6f7" stroke="#8fb0e3" strokeWidth={1.5} />
            <text x={PW - 76} y={PH - 8} fontSize={22} fontFamily={mono} fontWeight={700} fill="#1e3a8a" textAnchor="middle">
              DOI
            </text>
          </g>
        )}
      </PageBody>
    </g>
  );
}

/** the field of 784 claim cards, drawn on a canvas */
function drawField(ctx: CanvasRenderingContext2D, s: SceneState) {
  const f = s.get(scene.field);
  const t = s.get(scene.clock);
  if (f <= 0.001) return;
  const reach = f * (FIELD_DMAX + 30);
  for (let i = 0; i < FIELD_N; i++) {
    const c = FIELD[i];
    const u = clamp01((reach - c.d) / 30);
    if (u <= 0) continue;
    const w = 12 * u;
    const h = 7 * u;
    const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.399);
    ctx.globalAlpha = (0.55 + 0.45 * u) * (0.75 + 0.25 * tw);
    ctx.fillStyle = '#23427e';
    ctx.fillRect(c.x + 6 - w / 2, c.y + 3.5 - h / 2, w, h);
    ctx.fillStyle = tw > 0.97 ? '#bfdbfe' : '#4f8ff7';
    ctx.fillRect(c.x + 6 - w / 2, c.y + 3.5 - h / 2, w, Math.max(1, h * 0.32));
  }
  ctx.globalAlpha = 1;
}

// ───────────────────────── render ─────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const p = pagePlace(v);
  const L = cardLayout(v);
  const [sx0, sy0] = onPage(p, SENT_X0 - 6, SENT_Y - 17);
  const [sx1] = onPage(p, SENT_X1 + 6, SENT_Y);
  const [sRight, sMid] = onPage(p, SENT_X1 + 8, SENT_Y);
  const [figX, figY] = onPage(p, 236, (FIG_Y0 + FIG_Y1) / 2 - 6);

  // the card's box while it lifts off the page
  const li = smooth(v.lift);
  const cardBox = {
    x: lerp(sx0, L.x, li),
    y: lerp(sy0, L.y, li),
    w: lerp(sx1 - sx0, L.w, li),
    h: lerp(30 * p.k, L.h, li),
  };
  const cardOn = v.lift > 0.001;
  const sentSize = lerp(22 * p.k, 30, li);
  const cardScaleT = `translate(${L.ox},${L.oy}) scale(${L.s})`;
  const inHeap = v.heap > 0.001;
  const cardVisible = 1 - clamp01((v.heap - 0.92) / 0.08);

  // tether: page sentence → card left edge (at mid until the evidence row exists)
  const tx2 = cardBox.x;
  const ty2 = lerp(cardBox.y + cardBox.h / 2, L.evY, v.anchor);
  const tetherOn = cardOn && v.lift > 0.35;
  const tetherP = clamp01((v.lift - 0.35) / 0.45) * (1 - v.snap);
  const tetherFade = 1 - clamp01(v.heap * 3);
  const tc = tetherCurve(sRight, sMid, tx2 * L.s + L.ox, ty2 * L.s + L.oy);
  const [lockX, lockY] = cubicPoint(tc, 0.5);

  // doi chip flight: page corner → source row
  const [doiX0, doiY0] = onPage(p, PW - 118, PH - 15);
  const doiU = smooth(v.doiFly);
  const doiX = lerp(doiX0, VX + 36, doiU);
  const doiY = lerp(doiY0, L.rows[2], doiU);

  const fanU = smooth(v.fan);
  const red = v.reject;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* line 0: more pages fan out behind the first */}
      {fanU > 0.01 &&
        [3, 2, 1].map((i) => (
          <g key={i} opacity={fanU * (1 - i * 0.12)} transform={`rotate(${fanU * (2 + i * 2)},${PAGE_HOME.x + PW / 2},${PAGE_HOME.y + PH})`}>
            <g transform={`translate(${PAGE_HOME.x + fanU * i * 22},${PAGE_HOME.y})`}>
              <PageBody uid={UID} w={PW} h={PH}>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((r) => (
                  <rect key={r} x={34} y={100 + r * 22} width={(PW - 68) * (PAGE_LINES[(r + i * 5) % 64] || 0.4)} height={7} rx={3.5} fill={INK} />
                ))}
              </PageBody>
            </g>
          </g>
        ))}

      {/* the heap of papers */}
      {v.pile > 0.001 &&
        HEAP.map((h, i) => {
          if (i === HEAP_SEED) return null;
          const u = clamp01((v.pile * (HEAP_DMAX + 60) - h.d) / 60);
          if (u <= 0.01) return null;
          const w = HEAP_W * (0.4 + 0.6 * u);
          return (
            <g key={i} opacity={u} transform={`translate(${h.x + (HEAP_W - w) / 2},${h.y}) rotate(${h.rot},${w / 2},${w * 0.65})`}>
              <rect x={1.5} y={1.5} width={w} height={w * 1.3} fill="#000" opacity={0.35} />
              <rect width={w} height={w * 1.3} fill="#e8ecf2" />
              <rect x={w * 0.15} y={w * 0.22} width={w * 0.62} height={2.4} fill="#7b8595" />
              <rect x={w * 0.15} y={w * 0.5} width={w * 0.7} height={2} fill={INK} />
              <rect x={w * 0.15} y={w * 0.75} width={w * 0.66} height={2} fill={INK} />
              <rect x={w * 0.15} y={w * 1.0} width={w * 0.5} height={2} fill={INK} />
            </g>
          );
        })}

      {/* the one big page */}
      <g opacity={v.page}>
        <BigPage v={v} p={p} />
      </g>

      {/* the field of claims */}
      {v.field > 0.001 && <CanvasLayer state={s} draw={drawField} />}

      {/* the tether */}
      {tetherOn && (
        <Tether
          x1={sRight}
          y1={sMid}
          x2={tx2 * L.s + L.ox}
          y2={ty2 * L.s + L.oy}
          p={tetherP}
          opacity={tetherFade}
          flow={v.clock * 0.05}
          pulse={v.route > 0 && v.route < 1 ? 1 - v.route : -1}
          width={lerp(2.5, 3.5, Math.min(1, v.tetherGlow + v.route))}
        />
      )}
      <Padlock x={lockX} y={lockY} s={1.15} closed={smooth(v.lock * 1.4 - 0.4)} opacity={v.lock * tetherFade} />

      {/* the amber pointer from the locator to the figure on the page */}
      {v.pointer > 0.01 && (
        <path
          d={`M${L.x},${L.rows[4]} C${L.x - 80},${L.rows[4]} ${figX + 90},${figY} ${figX},${figY}`}
          fill="none"
          stroke={AMBER}
          strokeWidth={3}
          strokeDasharray="8 6"
          opacity={v.pointer * (1 - v.locGone) * (1 - v.heap)}
        />
      )}

      {/* the card */}
      {cardOn && v.heap < 0.5 && (
        <ellipse cx={cardBox.x + cardBox.w / 2} cy={cardBox.y + cardBox.h / 2} rx={cardBox.w * 0.75} ry={cardBox.h * 0.9 + 40} fill={`url(#${UID}-blueGlow)`} opacity={0.55 * li * (1 - v.heap * 2)} />
      )}
      {cardOn && cardVisible > 0.01 && (
        <g transform={inHeap ? cardScaleT : undefined} opacity={cardVisible}>
          <Card uid={UID} x={cardBox.x} y={cardBox.y} w={cardBox.w} h={cardBox.h} red={red} lift={li}>
            <text
              x={lerp(sx0 + 6, L.x + 28, li)}
              y={lerp(sy0 + 24 * p.k, L.y + 64, li)}
              opacity={1 - clamp01(v.heap * 12)}
              fontSize={sentSize}
              fontFamily={ui}
              fontWeight={650}
              fill={mix('#2a1a02', '#f1f5fb', li)}
            >
              {SENTENCE}
            </text>
          </Card>
          {li > 0.98 && v.heap < 0.08 && <CardRows v={v} L={L} />}
        </g>
      )}

      {/* the DOI tag on its way from the page to the card */}
      {v.doiFly > 0.001 && v.doiFly < 0.999 && (
        <Chip x={doiX} y={doiY} text={DOI_TEXT} size={20} isMono fill="#dbe6f7" stroke="#8fb0e3" color="#1e3a8a" />
      )}

      {/* the rejection stamp */}
      <Cross x={L.x + L.w - 2} y={L.y + 64} r={32} p={smooth(red * 1.5)} opacity={red} />

      {/* words on the right */}
      <Txt x={690} y={260} size={46} anchor="start" opacity={v.getPaper}>
        You get a paper
      </Txt>
      <g opacity={v.needOne}>
        <Txt x={690} y={340} size={46} anchor="start">
          You need <tspan fill={AMBER_LIT}>one sentence</tspan>
        </Txt>
      </g>
      <UnitWords v={v} />
      <Txt x={L.x + 4} y={L.y + L.h + 52} size={30} anchor="start" color={BLUE_LIT} opacity={v.atomic * (1 - v.rType)}>
        one atomic claim
      </Txt>
      <Tag x={L.x + L.w} y={L.y - 14} anchor="end" opacity={smooth(v.lift) * (1 - clamp01(v.heap * 4))} />
      <Txt x={L.x} y={L.y + L.h + 46} size={26} anchor="start" color={BLUE_LIT} weight={600} opacity={v.doiGloss}>
        DOI = a paper's permanent address
      </Txt>

      {/* what the check does and does not do */}
      <Checks v={v} L={L} />

      {/* the counts */}
      <Counts v={v} p={p} L={L} />

      {/* line 7: searchable, route back kept */}
      {v.search > 0.01 && (
        <g>
          <Magnifier x={L.x + L.w - 196} y={L.y + L.h + 42} r={15} opacity={clamp01(v.search)} />
          <Txt x={L.x + L.w - 160} y={L.y + L.h + 54} size={30} anchor="start" color={BLUE_LIT} opacity={clamp01(v.search)}>
            searchable
          </Txt>
        </g>
      )}
      <Txt x={L.x + 4} y={L.y + L.h + 54} size={30} anchor="start" color={BLUE_LIT} opacity={v.routeLbl}>
        route back kept
      </Txt>
    </g>
  );
}

function UnitWords({ v }: { v: V }) {
  if (v.unit <= 0.01) return null;
  const toC = smooth(v.toClaim);
  return (
    <g opacity={v.unit}>
      <Txt x={640} y={258} size={30} anchor="start" color={MUTED} weight={500}>
        unit of retrieval
      </Txt>
      <Txt x={640} y={340} size={64} anchor="start" color={mix('#e6edf6', '#7c879a', v.strike)} weight={700}>
        paper
      </Txt>
      <line x1={636} y1={318} x2={636 + 178 * smooth(v.strike)} y2={318} stroke={BAD} strokeWidth={5} strokeLinecap="round" opacity={v.strike > 0 ? 1 : 0} />
      <g opacity={toC} transform={`translate(${(1 - toC) * -30},0)`}>
        <Txt x={846} y={336} size={52} anchor="start" color={MUTED} weight={500}>
          →
        </Txt>
        <Txt x={914} y={340} size={64} anchor="start" color={BLUE_LIT} weight={800}>
          claim
        </Txt>
      </g>
    </g>
  );
}

function CardRows({ v, L }: { v: V; L: CardLayout }) {
  const labelX = L.x + 28;
  const rowOp = (i: number) => clamp01(L.rowK[i] * 1.6 - 0.4);
  const pullX = smooth(v.pull) * 90;
  const pullOp = 1 - smooth(v.pull);
  const quoteU = smooth(v.quote);
  const red = v.reject;
  const evLabelQuote = quoteU * (1 - smooth(v.pull));
  return (
    <g>
      {/* type */}
      {rowOp(0) > 0 && (
        <g opacity={rowOp(0)}>
          <Txt x={labelX} y={L.rows[0] + 8} size={24} anchor="start" color={MUTED} weight={500} halo={false}>
            type
          </Txt>
          <Chip x={VX} y={L.rows[0]} text="reaction" size={22} />
        </g>
      )}
      {/* confidence */}
      {rowOp(1) > 0 && (
        <g opacity={rowOp(1)}>
          <Txt x={labelX} y={L.rows[1] + 8} size={24} anchor="start" color={MUTED} weight={500} halo={false}>
            confidence
          </Txt>
          <rect x={VX} y={L.rows[1] - 9} width={240} height={18} rx={9} fill="#0a1226" stroke="#3a5a99" strokeWidth={1.5} />
          <rect x={VX} y={L.rows[1] - 9} width={240 * 0.55 * smooth(v.rConf * 1.3)} height={18} rx={9} fill={BLUE} />
        </g>
      )}
      {/* source */}
      {rowOp(2) > 0 && (
        <g opacity={rowOp(2)}>
          <Txt x={labelX} y={L.rows[2] + 8} size={24} anchor="start" color={MUTED} weight={500} halo={false}>
            source
          </Txt>
          <Page uid={UID} x={VX} y={L.rows[2] - 17} w={26} lines={4} />
          <Txt x={VX + 42} y={L.rows[2] + 8} size={22} anchor="start" color={BAD} weight={700} opacity={v.noDoi} halo={false}>
            no DOI → rejected
          </Txt>
          {v.doiFly >= 0.999 && <Chip x={VX + 36} y={L.rows[2]} text={DOI_TEXT} size={20} isMono fill="#dbe6f7" stroke="#8fb0e3" color="#1e3a8a" />}
          <Tick x={L.x + L.w - 34} y={L.rows[2]} r={16} p={v.doiTick} />
        </g>
      )}
      {/* evidence */}
      {rowOp(3) > 0 && (
        <g opacity={rowOp(3)}>
          <Txt x={labelX} y={L.rows[3] + 8} size={24} anchor="start" color={MUTED} weight={500} halo={false} opacity={1 - evLabelQuote}>
            evidence
          </Txt>
          <Txt x={labelX} y={L.rows[3] + 8} size={24} anchor="start" color={AMBER_LIT} weight={600} halo={false} opacity={evLabelQuote}>
            quote
          </Txt>
          <g transform={`translate(${pullX},0)`} opacity={pullOp}>
            {/* the amber marker becomes the quote */}
            <rect
              x={VX}
              y={L.rows[3] - lerp(11, 17.6, quoteU)}
              width={lerp(150, chipW(QUOTE, 22), quoteU)}
              height={lerp(22, 35.2, quoteU)}
              rx={lerp(4, 17.6, quoteU)}
              fill={AMBER}
            />
            {quoteU > 0.3 && (
              <text x={VX + chipW(QUOTE, 22) / 2} y={L.rows[3] + 7.7} fontSize={22} fontFamily={ui} fontWeight={700} fill="#2a1a02" textAnchor="middle" opacity={clamp01((quoteU - 0.3) / 0.5)}>
                {QUOTE}
              </text>
            )}
          </g>
          <Txt x={VX} y={L.rows[3] + 8} size={24} anchor="start" color={BAD} weight={700} opacity={red} halo={false}>
            Missing source grounding
          </Txt>
        </g>
      )}
      {/* or locator */}
      {rowOp(4) > 0 && (
        <g opacity={rowOp(4)}>
          <Txt x={labelX} y={L.rows[4] + 8} size={24} anchor="start" color={AMBER_LIT} weight={600} halo={false}>
            or locator
          </Txt>
          <g transform={`translate(${pullX},0)`} opacity={pullOp}>
            <Chip x={VX} y={L.rows[4]} text="Figure 3" size={22} fill="rgba(245,158,11,0.16)" stroke={AMBER} color={AMBER_LIT} />
            <g opacity={clamp01(v.icFig)} transform={`translate(0,${(1 - clamp01(v.icFig)) * 8})`}>
              <FigureIcon x={VX + 160} y={L.rows[4]} />
            </g>
            <g opacity={clamp01(v.icTab)} transform={`translate(0,${(1 - clamp01(v.icTab)) * 8})`}>
              <TableIcon x={VX + 202} y={L.rows[4]} />
            </g>
            <g opacity={clamp01(v.icStr)} transform={`translate(0,${(1 - clamp01(v.icStr)) * 8})`}>
              <BracesIcon x={VX + 244} y={L.rows[4]} />
            </g>
          </g>
        </g>
      )}
    </g>
  );
}

function Checks({ v, L }: { v: V; L: CardLayout }) {
  if (v.chkThere + v.chkRead + v.flags <= 0.01) return null;
  const y0 = L.y + L.h + 56;
  return (
    <g>
      <g opacity={v.chkThere}>
        <Tick x={L.x + 18} y={y0 - 9} r={17} p={v.chkThere} />
        <Txt x={L.x + 50} y={y0} size={30} anchor="start" color={TEXT}>
          evidence is there
        </Txt>
      </g>
      <g opacity={v.chkRead}>
        <circle cx={L.x + 18} cy={y0 + 52 - 9} r={17} fill="none" stroke={GREY} strokeWidth={3} />
        <text x={L.x + 18} y={y0 + 52} fontSize={24} fontFamily={ui} fontWeight={800} fill={GREY} textAnchor="middle">
          ?
        </text>
        <Txt x={L.x + 50} y={y0 + 52} size={30} anchor="start" color={MUTED} weight={500}>
          reads it right? <tspan fill={GREY}>not checked</tspan>
        </Txt>
      </g>
      <g opacity={v.flags}>
        <Flag x={L.x + 14} y={y0 + 104 - 8} s={1.1} />
        <Txt x={L.x + 50} y={y0 + 104} size={30} anchor="start" color={AMBER_LIT} weight={600}>
          community flags
        </Txt>
      </g>
    </g>
  );
}

function Counts({ v, p, L }: { v: V; p: Place; L: CardLayout }) {
  if (v.names <= 0.01) return null;
  const c = smooth(v.corner);
  const numSize = lerp(84, 46, c);
  const wordSize = lerp(32, 26, c);
  // left: papers, centred over the heap, then over the page
  const lx = lerp(300, p.x + (PW * p.k) / 2, c);
  const ly = lerp(148, 88, c);
  // right: claims, over the field, then over the card
  const rx = lerp(915, L.x + 128, c);
  const ry = lerp(148, 88, c);
  const claims = v.nClaims > 0 ? `${(2.4 * v.nClaims).toFixed(1)}M` : '';
  const papers = v.nPapers > 0 ? `${Math.round(147 * v.nPapers)}K` : '';
  const gap = 14;
  return (
    <g opacity={v.names}>
      <Txt x={lx + (papers ? gap / 2 : 0)} y={ly} size={wordSize} anchor={papers ? 'start' : 'middle'} color={TEXT} weight={600}>
        papers
      </Txt>
      {papers && (
        <Txt x={lx - gap / 2} y={ly} size={numSize} anchor="end" color={TEXT} weight={800}>
          {papers}
        </Txt>
      )}
      <Txt x={rx + (claims ? gap / 2 : 0)} y={ry} size={wordSize} anchor={claims ? 'start' : 'middle'} color={BLUE_LIT} weight={600}>
        claims
      </Txt>
      {claims && (
        <Txt x={rx - gap / 2} y={ry} size={numSize} anchor="end" color={BLUE_LIT} weight={800}>
          {claims}
        </Txt>
      )}
      <Txt x={640} y={500} size={30} color={TEXT} weight={600} opacity={v.sum}>
        2,400,000 ÷ 147,000 ≈ <tspan fill={AMBER_LIT}>16</tspan> claims per paper
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;
