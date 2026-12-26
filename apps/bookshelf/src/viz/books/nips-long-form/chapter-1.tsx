// Long Form, chapter 1: the article page folds piece by piece into one kind-30023 event card, the
// body becomes the content string, its two portability rules are shown, its two clocks, and the fold
// runs backwards: the event is the article.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER_LIT, Arrow, Badge, CARD_LIT, CHIP_FILL, CardShell, CastDefs, Chip, Cross,
  GREEN_LIT, Glow, Lock, MONO, PAGE_W, PageBody, PagePills, PageSheet, PageSummary, PageTitle,
  Pencil, RED, RelaySlab, TITLE, Txt, UI, bump, clamp, lerp, partAt, smooth, stag,
} from './cast';
import type { PartName } from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PAGE0 = { x: 110, y: 70, s: 1 };
const PAGE_FIN = { x: 70, y: 112, s: 0.85 };
const CARD0 = { x: 680, y: 96, w: 480, s: 1 };
const CARD_CLOCK = { x: 300, y: 96, w: 680, s: 1 };
const CARD_FIN = { x: 486, y: 126, w: 480, s: 0.85 };
const CARD_H = 440;
const ROW_X = 22;
const rowY = (i: number) => 60 + i * 54;
const ROW_H = 46;
const CONTENT_Y = rowY(5);
const CONTENT_H = 92;

// Which chip each page part folds into.
const DEST: Record<PartName, number> = { title: 1, summary: 2, pills: 3, body: 5 };

// ---------------------------------------------------------------------------
// The paragraph used for the two rules: word blocks, laid out by real word wrap.
// ---------------------------------------------------------------------------
const WORDS = [5, 4, 3, 4, 4, 4, 5, 2, 1, 5, 6, 3, 4, 5, 3, 6, 2, 4, 3, 5, 3, 8, 4, 2, 3, 4, 6, 7, 2, 3, 5, 4, 3, 6, 4, 7];
interface Spot { x: number; y: number; w: number; line: number }
function wrap(width: number, hardLines?: number[]): Spot[] {
  const out: Spot[] = [];
  let line = 0;
  let col = 0;
  let prevHard = hardLines ? hardLines[0] : 0;
  WORDS.forEach((len, i) => {
    const hard = hardLines ? hardLines[i] : 0;
    if (i > 0 && hard !== prevHard) {
      line++;
      col = 0;
    } else if (col > 0 && col + 1 + len > width) {
      line++;
      col = 0;
    }
    prevHard = hard;
    const x = col === 0 ? 0 : col + 1;
    out.push({ x, y: line, w: len, line });
    col = x + len;
  });
  return out;
}
const A = wrap(80);
const A_LINES = A.map((s) => s.line);
const B = wrap(34, A_LINES); // hard-broken at 80, shown on a phone: ragged stubs
const C = wrap(34); // flowing on a phone
const D = wrap(64); // flowing on a laptop
const linesOf = (l: Spot[]) => l[l.length - 1].line + 1;
const lineEnds = (l: Spot[]) => {
  const ends: Spot[] = [];
  l.forEach((s, i) => {
    if (i === l.length - 1 || l[i + 1].line !== s.line) ends.push(s);
  });
  return ends;
};
const A_ENDS = lineEnds(A);
const PITCH = 40;
const BLOCK_H = 20;
interface Frame { x: number; y: number; cw: number }
const FA: Frame = { x: 200, y: 290, cw: 11 };
const FB: Frame = { x: 640 - (34 * 11) / 2, y: 150, cw: 11 };
const FPH: Frame = { x: 120, y: 190, cw: 10 };
const FLAP: Frame = { x: 560, y: 230, cw: 9.6 };
const FMD: Frame = { x: 380, y: 210, cw: 10 };
const place = (s: Spot, f: Frame) => ({ x: f.x + s.x * f.cw, y: f.y + s.y * PITCH, w: s.w * f.cw });
const frameBox = (f: Frame, cols: number, lines: number) => ({
  x: f.x - 26,
  y: f.y - 30,
  w: cols * f.cw + 52,
  h: lines * PITCH + 44,
});
const lerpBox = (a: ReturnType<typeof frameBox>, b: ReturnType<typeof frameBox>, u: number) => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const c = {
    life: ch('life'), pageIn: ch('pageIn'), badge: ch('badge'),
    gTitle: ch('gTitle'), gSum: ch('gSum'), gPills: ch('gPills'), gBody: ch('gBody'), mdTag: ch('mdTag'),
    cardIn: ch('cardIn'), kind: ch('kind'), kindLit: ch('kindLit'), edge: ch('edge'), lift: ch('lift'),
    fTitle: ch('fTitle'), fSum: ch('fSum'), fPill0: ch('fPill0'), fPill1: ch('fPill1'), fBody: ch('fBody'),
    topicName: ch('topicName'), kfLabel: ch('kfLabel'), keep: ch('keep'), sheet: ch('sheet', 1),
    clip: ch('clip'), table: ch('table'), slab: ch('slab'), drop: ch('drop'), l2Out: ch('l2Out'),
    cardOp: ch('cardOp', 1), para: ch('para'), mustNot: ch('mustNot'), ruler: ch('ruler'), toPhone: ch('toPhone'),
    flow: ch('flow'), split: ch('split'), paraOut: ch('paraOut'),
    toMd: ch('toMd'), html: ch('html'), bounce: ch('bounce'), barrier: ch('barrier'), mdIn: ch('mdIn'), mdOut: ch('mdOut'),
    client: ch('client'), pick: ch('pick'), l4Out: ch('l4Out'),
    clock: ch('clock'), rows: ch('rows', 1), clocks: ch('clocks'), gPub: ch('gPub'), lock: ch('lock'), gCre: ch('gCre'),
    edit: ch('edit'), hist: ch('hist'), fresh: ch('fresh'), back: ch('back'), clocksOut: ch('clocksOut'),
    anyClient: ch('anyClient'), gTags: ch('gTags'), gContent: ch('gContent'), labelsOut: ch('labelsOut'), equals: ch('equals'),
    fin: ch('fin'), cardGlow: ch('cardGlow'), kindLabel: ch('kindLabel'), travel: ch('travel'), typo: ch('typo'), question: ch('question'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — a finished page; its parts pulse as they are named; an empty event card arrives
  tl.tween(c.pageIn, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(c.badge, 1, { at: 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(c.gTitle, 1, { at: v.on(0, 'headline') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(c.gSum, 1, { at: v.on(0, 'abstract') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(c.gPills, 1, { at: v.on(0, 'two topics') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(c.gBody, 1, { at: v.on(0, 'few thousand') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(c.mdTag, 1, { at: v.on(0, 'markdown'), dur: 0.5, ease: ease.enter });
  tl.tween(c.cardIn, 1, { at: v.on(0, 'one event') - 0.1, dur: 0.8, ease: ease.enter });

  // line 1 — kind 30023, then the page folds into tags
  tl.tween(c.kind, 1, { at: v.on(1, 'kind'), dur: 0.5, ease: ease.enter });
  tl.tween(c.kindLit, 1, { at: v.on(1, '30023'), dur: 1.4, ease: ease.linear });
  tl.tween(c.edge, 1, { at: v.on(1, '30023'), dur: 0.6, ease: ease.enter });
  tl.tween(c.kfLabel, 1, { at: v.on(1, '30023'), dur: 0.5, ease: ease.enter });
  tl.tween(c.kfLabel, 0, { at: v.end(1) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(c.lift, 1, { at: v.on(1, 'page fold') , dur: 0.7, ease: ease.move });
  tl.tween(c.fTitle, 1, { at: v.on(1, 'headline'), dur: 1.2, ease: ease.move });
  tl.tween(c.fSum, 1, { at: v.on(1, 'abstract') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(c.fPill0, 1, { at: v.on(1, 'each topic') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(c.fPill1, 1, { at: v.on(1, 'topic'), dur: 1.0, ease: ease.move });
  tl.tween(c.topicName, 1, { at: v.on(1, 't tag'), dur: 0.5, ease: ease.enter });
  tl.tween(c.topicName, 0, { at: v.at(2) + 0.6, dur: 0.5, ease: ease.move });

  // line 2 — the body becomes the content string; no attachment, no row; a relay stores it
  tl.tween(c.gBody, 2, { at: v.on(2, 'body') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(c.mdTag, 0, { at: v.on(2, 'becomes') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(c.fBody, 1, { at: v.on(2, 'becomes'), dur: 1.2, ease: ease.move });
  tl.tween(c.sheet, 0, { at: v.after(2, 'string') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(c.badge, 0, { at: v.after(2, 'string') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(c.clip, 1, { at: v.on(2, 'no attachment'), dur: 0.6, ease: ease.pop });
  tl.tween(c.table, 1, { at: v.on(2, 'no database'), dur: 0.6, ease: ease.pop });
  tl.tween(c.slab, 1, { at: v.on(2, 'a relay') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(c.drop, 1, { at: v.on(2, 'a relay'), dur: 0.9, ease: ease.move });

  // line 3 — rule one: no hard line breaks; text flows; every screen wraps it its own way
  tl.tween(c.l2Out, 1, { at: v.at(3), dur: 0.6, ease: ease.move });
  tl.tween(c.cardOp, 0, { at: v.at(3), dur: 0.5, ease: ease.move });
  tl.tween(c.para, 1, { at: v.at(3) + 0.3, dur: 1.4, ease: ease.move });
  tl.tween(c.mustNot, 1, { at: v.on(3, 'must not'), dur: 0.5, ease: ease.enter });
  tl.tween(c.ruler, 1, { at: v.on(3, 'hard line') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(c.toPhone, 1, { at: v.on(3, 'arbitrary'), dur: 1.0, ease: ease.move });
  tl.tween(c.flow, 1, { at: v.on(3, 'text flows'), dur: 1.0, ease: ease.move });
  tl.tween(c.split, 1, { at: v.on(3, 'every screen'), dur: 1.3, ease: ease.move });

  // line 4 — rule two: no HTML; markdown in, markdown out; the client decides the look
  tl.tween(c.toMd, 1, { at: v.at(4), dur: 1.0, ease: ease.move });
  tl.tween(c.html, 1, { at: v.on(4, 'raw web') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(c.barrier, 1, { at: v.on(4, 'must not') - 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(c.bounce, 1, { at: v.on(4, 'must not'), dur: 0.8, ease: ease.enter });
  tl.tween(c.mdIn, 1, { at: v.on(4, 'markdown in'), dur: 0.7, ease: ease.draw });
  tl.tween(c.mdOut, 1, { at: v.on(4, 'markdown out'), dur: 0.7, ease: ease.draw });
  tl.tween(c.client, 1, { at: v.on(4, 'a client') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(c.pick, 1, { at: v.on(4, 'decides'), dur: 0.6, ease: ease.move });

  // line 5 — two clocks
  tl.tween(c.l4Out, 1, { at: v.at(5) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.clock, 1, { at: v.at(5), dur: 1.0, ease: ease.move });
  tl.tween(c.cardOp, 1, { at: v.at(5), dur: 0.6, ease: ease.enter });
  tl.set(c.rows, 0, v.at(5));
  tl.tween(c.clocks, 1, { at: v.on(5, 'two clocks'), dur: 0.6, ease: ease.enter });
  tl.tween(c.gPub, 1, { at: v.on(5, 'published'), dur: 3.2, ease: ease.linear });
  tl.tween(c.lock, 1, { at: v.on(5, 'first'), dur: 0.5, ease: ease.pop });
  tl.tween(c.gCre, 1, { at: v.on(5, 'created'), dur: 2.6, ease: ease.linear });
  tl.tween(c.edit, 1, { at: v.on(5, 'moves'), dur: 1.2, ease: ease.move });
  tl.tween(c.hist, 1, { at: v.on(5, 'history'), dur: 0.5, ease: ease.enter });
  tl.tween(c.fresh, 1, { at: v.on(5, 'freshness'), dur: 0.5, ease: ease.enter });

  // line 6 — the fold runs backwards
  tl.tween(c.clocksOut, 1, { at: v.at(6), dur: 0.5, ease: ease.move });
  tl.tween(c.back, 1, { at: v.at(6) + 0.1, dur: 1.1, ease: ease.move });
  tl.tween(c.rows, 1, { at: v.at(6) + 0.5, dur: 0.6, ease: ease.enter });
  tl.set(c.keep, 1, v.at(6));
  tl.tween(c.sheet, 1, { at: v.on(6, 'rebuild') - 0.8, dur: 0.7, ease: ease.enter });
  tl.tween(c.anyClient, 1, { at: v.on(6, 'any client'), dur: 0.6, ease: ease.enter });
  const rb = v.on(6, 'rebuild') - 0.1;
  tl.tween(c.fTitle, 0, { at: rb, dur: 1.0, ease: ease.move });
  tl.tween(c.fSum, 0, { at: rb + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(c.fPill0, 0, { at: rb + 0.6, dur: 1.0, ease: ease.move });
  tl.tween(c.fPill1, 0, { at: rb + 0.75, dur: 1.0, ease: ease.move });
  tl.tween(c.fBody, 0, { at: rb + 1.0, dur: 1.1, ease: ease.move });
  tl.tween(c.gTags, 1, { at: v.on(6, 'tags'), dur: 0.5, ease: ease.enter });
  tl.tween(c.gContent, 1, { at: v.on(6, 'content'), dur: 0.5, ease: ease.enter });
  tl.tween(c.labelsOut, 1, { at: v.after(6, 'string') + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(c.equals, 1, { at: v.on(6, 'is the article'), dur: 0.6, ease: ease.pop });

  // line 7 — one event, kind 30023; it travels as data; a typo tomorrow?
  tl.tween(c.fin, 1, { at: v.at(7) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(c.cardGlow, 1, { at: v.at(7), dur: 1.4, ease: ease.linear });
  tl.tween(c.kindLabel, 1, { at: v.on(7, 'kind'), dur: 0.6, ease: ease.enter });
  tl.tween(c.travel, 1, { at: v.on(7, 'travels'), dur: 0.9, ease: ease.draw });
  tl.tween(c.typo, 1, { at: v.on(7, 'typo') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.question, 1, { at: v.on(7, 'typo'), dur: 1.0, ease: ease.enter });
  return { tl, cam, c };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces drawn only in this chapter
// ---------------------------------------------------------------------------
function Paperclip({ x, y, s, opacity }: { x: number; y: number; s: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path
        d="M-14 30 V-26 a14 14 0 0 1 28 0 V34 a22 22 0 0 1 -44 0 V-18"
        fill="none"
        stroke="#c9d1dc"
        strokeWidth={7}
        strokeLinecap="round"
        transform="rotate(20)"
      />
    </g>
  );
}
function TableIcon({ x, y, s, opacity }: { x: number; y: number; s: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-48} y={-36} width={96} height={72} rx={8} fill="#1d2433" stroke="#c9d1dc" strokeWidth={5} />
      <rect x={-48} y={-36} width={96} height={20} rx={6} fill="#c9d1dc" opacity={0.7} />
      <path d="M-48 2 H48 M-48 20 H48 M-16 -16 V36 M16 -16 V36" stroke="#c9d1dc" strokeWidth={3.5} />
    </g>
  );
}
function Dial({ x, y, r, angle, opacity, color }: { x: number; y: number; r: number; angle: number; opacity: number; color: string }) {
  if (opacity <= 0.003) return null;
  const a = (angle - 90) * (Math.PI / 180);
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="#0b1220" stroke={color} strokeWidth={4} />
      {Array.from({ length: 12 }, (_, i) => {
        const t = (i / 12) * Math.PI * 2;
        return <line key={i} x1={x + Math.cos(t) * r * 0.78} y1={y + Math.sin(t) * r * 0.78} x2={x + Math.cos(t) * r * 0.9} y2={y + Math.sin(t) * r * 0.9} stroke={color} strokeWidth={2.5} />;
      })}
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.7} y2={y + Math.sin(a) * r * 0.7} stroke="#f2f5fb" strokeWidth={4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={4} fill="#f2f5fb" />
    </g>
  );
}

const fmtTime = (n: number) => String(Math.round(n));

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (ref: (typeof c)[keyof typeof c]) => s.get(ref);
  const life = g(c.life);
  const fin = g(c.fin);
  const pageIn = g(c.pageIn);
  const bob = Math.sin(life * 0.9) * 3;

  // page placement
  const page = {
    x: lerp(PAGE0.x, PAGE_FIN.x, fin) - (1 - pageIn) * 520,
    y: lerp(PAGE0.y, PAGE_FIN.y, fin) + bob,
    s: lerp(PAGE0.s, PAGE_FIN.s, fin),
  };

  // card placement: home → centre for the clocks → home → final
  const clock = g(c.clock);
  const back = g(c.back);
  const cardIn = g(c.cardIn);
  const cu = clock * (1 - back);
  const card = {
    x: lerp(lerp(CARD0.x, CARD_CLOCK.x, cu), CARD_FIN.x, fin) + (1 - cardIn) * 620,
    y: lerp(lerp(CARD0.y, CARD_CLOCK.y, cu), CARD_FIN.y, fin) - bob * 0.6,
    w: lerp(lerp(CARD0.w, CARD_CLOCK.w, cu), CARD_FIN.w, fin),
    s: lerp(1, CARD_FIN.s, fin),
  };
  const cardOp = cardIn > 0 ? Math.min(1, cardIn * 2) * g(c.cardOp) : 0;
  const cw = (lx: number) => card.x + lx * card.s;
  const chY = (ly: number) => card.y + ly * card.s;
  const chipW = card.w - ROW_X * 2;

  const rows = g(c.rows);
  const keep = g(c.keep);
  const fold: Record<PartName, number> = { title: g(c.fTitle), summary: g(c.fSum), pills: Math.max(g(c.fPill0), g(c.fPill1)), body: g(c.fBody) };
  const chipOp = (u: number) => Math.max(clamp((u - 0.72) / 0.22), keep) * rows;
  const partOp = (u: number) => 1 - clamp((u - 0.75) / 0.2);
  const lift = g(c.lift) * (1 - keep);

  // where each part flies to (world coords)
  const destOf = (name: PartName, extraRow = 0) => ({
    x: cw(ROW_X + (name === 'body' ? 14 : 130)),
    y: chY(rowY(DEST[name] + extraRow) + (name === 'body' ? 46 : 8)),
  });
  const flyPos = (name: PartName, u: number, extraRow = 0) => {
    const home = partAt(name, page.x, page.y - lift * (name === 'title' ? 10 : 6), page.s);
    const dst = destOf(name, extraRow);
    const e = smooth(clamp(u));
    const arc = Math.sin(e * Math.PI) * -60;
    return { x: lerp(home.x, dst.x, e), y: lerp(home.y, dst.y, e) + arc, s: lerp(page.s, 0.62 * card.s, e) };
  };

  const gl = (ref: (typeof c)[keyof typeof c], hump = 1) => {
    const v = g(ref);
    return hump === 1 ? bump(v) : v > 1 ? bump(v - 1) : bump(v);
  };

  // ---- L3/L4 paragraph state
  const para = g(c.para);
  const toPhone = g(c.toPhone);
  const flow = g(c.flow);
  const split = g(c.split);
  const toMd = g(c.toMd);
  const l4Out = g(c.l4Out);
  const paraOp = para * (1 - l4Out);
  const paraBlocks = WORDS.map((_, i) => {
    const a = place(A[i], FA);
    const b = place(B[i], FB);
    const cc = place(C[i], FB);
    const ph = place(C[i], FPH);
    const md = place(C[i], FMD);
    let p = { x: lerp(a.x, b.x, toPhone), y: lerp(a.y, b.y, toPhone), w: lerp(a.w, b.w, toPhone) };
    p = { x: lerp(p.x, cc.x, flow), y: lerp(p.y, cc.y, flow), w: lerp(p.w, cc.w, flow) };
    p = { x: lerp(p.x, ph.x, split), y: lerp(p.y, ph.y, split), w: lerp(p.w, ph.w, split) };
    p = { x: lerp(p.x, md.x, toMd), y: lerp(p.y, md.y, toMd), w: lerp(p.w, md.w, toMd) };
    return p;
  });
  const boxA = frameBox(FA, 80, linesOf(A));
  const boxB = frameBox(FB, 34, linesOf(B));
  const boxC = frameBox(FB, 34, linesOf(C));
  const boxPh = frameBox(FPH, 34, linesOf(C));
  const boxMd = frameBox(FMD, 34, linesOf(C));
  const box = lerpBox(lerpBox(lerpBox(lerpBox(boxA, boxB, toPhone), boxC, flow), boxPh, split), boxMd, toMd);
  const lapBox = frameBox(FLAP, 64, linesOf(D));

  // ---- L2 leftovers
  const l2Out = g(c.l2Out);
  const clipOp = g(c.clip) * (1 - l2Out);
  const tableOp = g(c.table) * (1 - l2Out);
  const slabOp = g(c.slab) * (1 - l2Out);
  const drop = g(c.drop);

  // ---- L5 clocks
  const clocksOp = g(c.clocks) * (1 - g(c.clocksOut));
  const edit = g(c.edit);
  const created = lerp(1700860000, 1701000000, edit);

  // ---- L6/L7
  const anyClient = g(c.anyClient) * (1 - g(c.labelsOut));
  const gTags = g(c.gTags) * (1 - g(c.labelsOut));
  const gContent = g(c.gContent) * (1 - g(c.labelsOut));
  const equals = g(c.equals);
  const travel = g(c.travel);
  const question = g(c.question);

  const kindOp = g(c.kind);
  const kindLit = bump(g(c.kindLit));
  const sheetOp = g(c.sheet) * pageIn;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ---------------- the page ---------------- */}
      <PageSheet x={page.x} y={page.y} s={page.s} opacity={sheetOp} rim={0} />
      {(['title', 'summary', 'pills', 'body'] as PartName[]).map((name) => {
        if (name === 'pills') {
          return [0, 1].map((i) => {
            const u = i === 0 ? g(c.fPill0) : g(c.fPill1);
            const p = flyPos('pills', u, i);
            const offX = i === 1 ? 108 * page.s * (1 - smooth(u)) : 0;
            return <PagePills key={`p${i}`} x={p.x + offX} y={p.y} s={p.s} only={i as 0 | 1} opacity={partOp(u) * pageIn} glow={u < 0.01 ? gl(c.gPills) : 0} />;
          });
        }
        const u = fold[name];
        const p = flyPos(name, u);
        const op = partOp(u) * pageIn;
        if (name === 'title') return <PageTitle key={name} x={p.x} y={p.y} s={p.s} opacity={op} glow={gl(c.gTitle)} />;
        if (name === 'summary') return <PageSummary key={name} x={p.x} y={p.y} s={p.s} opacity={op} glow={gl(c.gSum)} />;
        return <PageBody key={name} x={p.x} y={p.y} s={p.s} opacity={op} glow={gl(c.gBody, 2)} squash={smooth(u)} typo={g(c.typo)} />;
      })}
      <Badge x={PAGE0.x + 8} y={PAGE0.y - 12 + 0} opacity={g(c.badge) * pageIn} />
      {g(c.mdTag) > 0.003 && (
        <g opacity={g(c.mdTag)}>
          <rect x={page.x + PAGE_W * page.s + 14} y={partAt('body', page.x, page.y, page.s).y + 92} width={150} height={44} rx={10} fill="#163016" stroke={GREEN_LIT} strokeWidth={2.5} />
          <text x={page.x + PAGE_W * page.s + 89} y={partAt('body', page.x, page.y, page.s).y + 122} fontSize={26} fontFamily={MONO} fontWeight={700} fill={GREEN_LIT} textAnchor="middle">
            markdown
          </text>
        </g>
      )}

      {/* ---------------- the event card ---------------- */}
      {cardOp > 0.003 && (
        <g opacity={cardOp}>
          <g transform={`translate(${card.x},${card.y}) scale(${card.s})`}>
            <Glow x={card.w / 2} y={CARD_H / 2} r={360} color={CARD_LIT} opacity={0.35 * bump(g(c.cardGlow))} />
            <CardShell x={0} y={0} w={card.w} h={CARD_H} edge={g(c.edge)} glow={bump(g(c.cardGlow))} label={fin > 0.5 ? '' : 'event'} />
            {/* kind row */}
            <Chip x={ROW_X} y={rowY(0)} w={chipW} h={ROW_H} k="kind" v="30023" vSize={30} kw={96} mono opacity={kindOp} glow={kindLit} kColor={GREEN_LIT} />
            <Txt x={ROW_X + chipW - 16} y={rowY(0) + 31} size={22} anchor="end" color="#a9c8a9" weight={600} halo={false} opacity={kindOp * g(c.kfLabel)}>
              long-form article
            </Txt>
            <Chip x={ROW_X} y={rowY(1)} w={chipW} h={ROW_H} k="title" v={TITLE} kw={110} opacity={chipOp(fold.title)} glow={gTags} />
            <Chip x={ROW_X} y={rowY(2)} w={chipW} h={ROW_H} k="summary" v="Dumb pipes, durable words." vSize={22} kw={126} opacity={chipOp(fold.summary)} glow={gTags} />
            <Chip x={ROW_X} y={rowY(3)} w={chipW} h={ROW_H} k="t" v="nostr" kw={52} opacity={chipOp(g(c.fPill0))} glow={gTags} />
            <Chip x={ROW_X} y={rowY(4)} w={chipW} h={ROW_H} k="t" v="infrastructure" kw={52} opacity={chipOp(g(c.fPill1))} glow={gTags} />
            {[3, 4].map((r) => (
              <Txt key={r} x={ROW_X + chipW - 16} y={rowY(r) + 31} size={22} anchor="end" color={CARD_LIT} weight={600} halo={false} opacity={g(c.topicName) * chipOp(r === 3 ? g(c.fPill0) : g(c.fPill1))}>
                topic
              </Txt>
            ))}
            {/* content row */}
            {chipOp(fold.body) > 0.003 && (
              <g opacity={chipOp(fold.body)}>
                {gContent > 0 && <rect x={ROW_X - 6} y={CONTENT_Y - 6} width={chipW + 12} height={CONTENT_H + 12} rx={14} fill={GREEN_LIT} opacity={0.3 * gContent} />}
                <rect x={ROW_X} y={CONTENT_Y} width={chipW} height={CONTENT_H} rx={10} fill={CHIP_FILL} stroke={GREEN_LIT} strokeOpacity={0.6} strokeWidth={2} />
                <text x={ROW_X + 16} y={CONTENT_Y + 32} fontSize={24} fontFamily={MONO} fontWeight={700} fill={GREEN_LIT}>
                  content
                </text>
                <text x={ROW_X + 16} y={CONTENT_Y + 72} fontSize={22} fontFamily={MONO} fontWeight={600} fill="#f2f5fb">
                  "# Why Relays Matter\n\nEvery…"
                </text>
              </g>
            )}
            {/* the two clocks */}
            {clocksOp > 0.003 && (
              <g opacity={clocksOp}>
                <Badge x={card.w - 24} y={44} text="example times" anchor="end" />
                {[0, 1].map((i) => {
                  const y = 120 + i * 150;
                  const glow = bump(i === 0 ? g(c.gPub) : g(c.gCre));
                  const color = i === 0 ? GREEN_LIT : AMBER_LIT;
                  return (
                    <g key={i}>
                      <Dial x={ROW_X + 46} y={y + 44} r={40} angle={i === 0 ? 300 : 300 + life * 25 + edit * 220} opacity={1} color={color} />
                      <Chip
                        x={ROW_X + 104}
                        y={y}
                        w={chipW - 104}
                        h={88}
                        k={i === 0 ? 'published_at' : 'created_at'}
                        kw={i === 0 ? 210 : 186}
                        v={i === 0 ? '1699000000' : fmtTime(created)}
                        vSize={36}
                        mono
                        kColor={color}
                        glow={glow}
                      />
                    </g>
                  );
                })}
                <Lock x={ROW_X + 46} y={120 + 40} s={0.8} opacity={g(c.lock)} color={GREEN_LIT} />
                <Txt x={ROW_X + 104} y={120 + 122} size={24} anchor="start" color="#cfe6cf" weight={600} halo={false} opacity={g(c.lock)}>
                  first publication, never changes
                </Txt>
                <Txt x={ROW_X + 104} y={270 + 122} size={24} anchor="start" color="#f3d7b0" weight={600} halo={false} opacity={clamp(g(c.gCre) * 4)}>
                  last update, moves with every edit
                </Txt>
                <Pencil x={ROW_X + 104 + 230 + 160} y={270 + 26 - bump(edit * 3 % 1) * 10} s={0.8} opacity={clamp(edit * 6) * clamp((1 - edit) * 6)} angle={-35} />
              </g>
            )}
          </g>
          {/* history / freshness, outside the card at its right */}
          <Txt x={card.x + card.w * card.s + 30} y={card.y + 178} size={34} anchor="start" color={GREEN_LIT} weight={800} opacity={g(c.hist) * clocksOp}>
            history
          </Txt>
          <Txt x={card.x + card.w * card.s + 30} y={card.y + 328} size={34} anchor="start" color={AMBER_LIT} weight={800} opacity={g(c.fresh) * clocksOp}>
            freshness
          </Txt>
        </g>
      )}

      {/* ---------------- L2: no attachment, no row, a relay ---------------- */}
      <Paperclip x={190} y={190} s={1.3} opacity={clipOp} />
      <Cross x={190} y={190} r={46} opacity={clipOp} />
      <Txt x={190} y={300} size={26} opacity={clipOp}>no attachment</Txt>
      <TableIcon x={400} y={190} s={1.1} opacity={tableOp} />
      <Cross x={400} y={190} r={46} opacity={tableOp} />
      <Txt x={400} y={300} size={26} opacity={tableOp}>no database row</Txt>
      <RelaySlab x={110 - (1 - g(c.slab)) * 300} y={400} w={360} h={130} opacity={slabOp} />
      <Txt x={290 - (1 - g(c.slab)) * 300} y={378} size={26} color="#d7dbe0" opacity={slabOp * clamp(drop * 2)}>
        a string, stored by a relay
      </Txt>
      {drop > 0.003 && slabOp > 0.003 && (() => {
        const e = smooth(drop);
        const fx = cw(ROW_X + 16);
        const fy = chY(CONTENT_Y + 48);
        const x = lerp(fx, 130, e);
        const y = lerp(fy, 478, e) - Math.sin(e * Math.PI) * 50;
        return (
          <g opacity={slabOp}>
            <rect x={x - 8} y={y - 28} width={336} height={42} rx={10} fill="#0e1524" stroke={GREEN_LIT} strokeWidth={2} />
            <text x={x + 6} y={y} fontSize={21} fontFamily={MONO} fontWeight={600} fill="#f2f5fb">
              "# Why Relays Matter\n\n…"
            </text>
          </g>
        );
      })()}

      {/* ---------------- L3/L4: the paragraph, phone, laptop ---------------- */}
      {paraOp > 0.003 && (
        <g opacity={paraOp}>
          {/* main frame: page → phone → markdown */}
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={lerp(18, 34, Math.max(toPhone, split))} fill="#0f1626" stroke="#c9d1dc" strokeOpacity={0.8} strokeWidth={3} />
          {Math.max(toPhone, split) > 0.5 && toMd < 0.5 && (
            <rect x={box.x + box.w / 2 - 30} y={box.y + 10} width={60} height={8} rx={4} fill="#c9d1dc" opacity={0.6} />
          )}
          {paraBlocks.map((p, i) => (
            <rect key={i} x={p.x} y={p.y - BLOCK_H / 2} width={p.w} height={BLOCK_H} rx={7} fill={toMd > 0.5 ? '#bfe3bf' : '#c9cfd8'} opacity={stag(para, i, WORDS.length, 6)} />
          ))}
          {/* the ruler and the hard breaks */}
          {g(c.ruler) > 0.003 && (
            <g opacity={(1 - flow) * clamp(1 - toPhone * 1.4) + 0}>
              <line x1={FA.x} y1={FA.y - 52} x2={FA.x + 80 * FA.cw * g(c.ruler)} y2={FA.y - 52} stroke="#e6edf6" strokeWidth={3} />
              {Array.from({ length: 9 }, (_, k) => (
                <line key={k} x1={FA.x + k * 10 * FA.cw} y1={FA.y - 60} x2={FA.x + k * 10 * FA.cw} y2={FA.y - 44} stroke="#e6edf6" strokeWidth={2} opacity={clamp(g(c.ruler) * 9 - k)} />
              ))}
              <Txt x={FA.x + 80 * FA.cw} y={FA.y - 70} size={26} color="#e6edf6" opacity={g(c.ruler)}>column 80</Txt>
              <line x1={FA.x + 80 * FA.cw + 8} y1={FA.y - 40} x2={FA.x + 80 * FA.cw + 8} y2={FA.y - 40 + (linesOf(A) * PITCH + 10) * g(c.ruler)} stroke={RED} strokeWidth={4} strokeDasharray="10 7" />
            </g>
          )}
          {/* red return marks at each hard break, carried with the line ends */}
          {g(c.ruler) > 0.003 &&
            A_ENDS.slice(0, -1).map((e, k) => {
              const idx = A.indexOf(e);
              const p = paraBlocks[idx];
              return (
                <text key={k} x={p.x + p.w + 8} y={p.y + 9} fontSize={36} fontWeight={900} fill={RED} opacity={clamp(g(c.ruler) * 3 - k) * (1 - flow)}>
                  ↵
                </text>
              );
            })}
          {(() => {
            const u = smooth(toPhone);
            const x = lerp(640, 250, u);
            const y = lerp(FA.y - 170, 300, u);
            return (
              <>
                <Txt x={x} y={y} size={40} color={RED} weight={900} opacity={g(c.mustNot) * (1 - flow)}>MUST NOT</Txt>
                <Txt x={x} y={y + 42} size={30} color={RED} weight={700} opacity={g(c.mustNot) * (1 - flow)}>hard-break paragraphs</Txt>
              </>
            );
          })()}
          <Cross x={box.x + box.w + 70} y={box.y + box.h / 2} r={34} opacity={toPhone * (1 - flow)} />
          {/* labels for the two screens */}
          <Txt x={box.x + box.w / 2} y={box.y - 16} size={28} opacity={split * (1 - toMd)}>phone</Txt>
          <Txt x={box.x + box.w / 2} y={box.y - 16} size={28} color={GREEN_LIT} opacity={toMd}>markdown</Txt>
        </g>
      )}
      {split > 0.003 && (
        <g opacity={split * (1 - toMd)}>
          <rect x={lapBox.x} y={lapBox.y} width={lapBox.w} height={lapBox.h} rx={14} fill="#0f1626" stroke="#c9d1dc" strokeOpacity={0.8} strokeWidth={3} />
          <path d={`M${lapBox.x - 30} ${lapBox.y + lapBox.h + 4} h${lapBox.w + 60} l-24 18 h${-lapBox.w - 12} Z`} fill="#58606c" />
          {WORDS.map((_, i) => {
            const from = place(C[i], FB);
            const to = place(D[i], FLAP);
            const u = smooth(clamp(split * 1.2 - (i / WORDS.length) * 0.2));
            return <rect key={i} x={lerp(from.x, to.x, u)} y={lerp(from.y, to.y, u) - BLOCK_H / 2} width={lerp(from.w, to.w, u)} height={BLOCK_H} rx={7} fill="#c9cfd8" />;
          })}
          <Txt x={lapBox.x + lapBox.w / 2} y={lapBox.y - 16} size={28}>laptop</Txt>
        </g>
      )}

      {/* ---------------- L4: no HTML; markdown in, out; the client decides ---------------- */}
      {(() => {
        const op = (1 - l4Out);
        if (toMd <= 0.003 || op <= 0.003) return null;
        const html = g(c.html);
        const bounce = g(c.bounce);
        const mdIn = g(c.mdIn);
        const fade = clamp(mdIn * 2);
        const barrierX = boxMd.x + boxMd.w + 40;
        const hx = lerp(1300, barrierX + 14, smooth(html)) + bounce * 120 - Math.sin(bounce * Math.PI) * -20;
        const hy = 300 - Math.sin(bounce * Math.PI) * 60;
        const client = g(c.client);
        const pick = g(c.pick);
        const sel = pick > 0 ? (Math.floor(life / 1.6) % 2) : -1;
        const lookX = 950;
        return (
          <g opacity={op}>
            {/* barrier and the HTML chip */}
            <g opacity={g(c.barrier) * (1 - fade)}>
              <rect x={barrierX - 6} y={170} width={12} height={290} rx={6} fill={RED} />
              <Txt x={barrierX} y={150} size={28} color={RED} weight={800}>MUST NOT</Txt>
            </g>
            {html > 0.003 && (
              <g opacity={(1 - fade)}>
                <rect x={hx} y={hy - 30} width={250} height={56} rx={12} fill="#2a1416" stroke={RED} strokeWidth={3} />
                <text x={hx + 18} y={hy + 7} fontSize={24} fontFamily={MONO} fontWeight={700} fill="#ffb4ae">
                  {'<div style=…>'}
                </text>
                <Cross x={hx + 290} y={hy - 2} r={26} opacity={bounce} />
                <Txt x={hx + 125} y={hy + 70} size={28} color={RED} weight={800} opacity={bounce}>no HTML</Txt>
              </g>
            )}
            {/* markdown in / out */}
            <Arrow x1={70} y1={360} x2={boxMd.x - 14} y2={360} u={mdIn} color={GREEN_LIT} width={6} />
            <Txt x={(70 + boxMd.x) / 2} y={330} size={26} color={GREEN_LIT} opacity={mdIn}>markdown in</Txt>
            <Arrow x1={boxMd.x + boxMd.w + 14} y1={360} x2={lookX - 18} y2={360} u={g(c.mdOut)} color={GREEN_LIT} width={6} />
            <Txt x={(boxMd.x + boxMd.w + lookX) / 2} y={400} size={26} color={GREEN_LIT} opacity={g(c.mdOut)}>markdown out</Txt>
            {/* the client and its two looks */}
            {client > 0.003 && (
              <g opacity={client}>
                <Txt x={lookX + 140} y={128} size={28} weight={700}>the client decides</Txt>
                {[0, 1].map((k) => {
                  const y = 156 + k * 190;
                  const light = k === 0;
                  const on = sel === k;
                  return (
                    <g key={k} transform={`translate(${lookX + (1 - client) * 80},${y})`}>
                      {on && <rect x={-8} y={-8} width={296} height={176} rx={18} fill="none" stroke={GREEN_LIT} strokeWidth={5} />}
                      <rect width={280} height={160} rx={12} fill={light ? '#f3efe4' : '#111827'} stroke={light ? '#fff' : '#4b5563'} strokeWidth={2} />
                      <text x={20} y={44} fontSize={26} fontFamily={light ? 'Georgia, serif' : UI} fontWeight={light ? 600 : 800} fill={light ? '#2d2a22' : GREEN_LIT}>
                        {TITLE}
                      </text>
                      {[0, 1, 2].map((r) => (
                        <rect key={r} x={20} y={68 + r * 28} width={[240, 220, 150][r]} height={13} rx={6} fill={light ? '#b9b2a2' : '#6b7280'} />
                      ))}
                    </g>
                  );
                })}
              </g>
            )}
          </g>
        );
      })()}

      {/* ---------------- L6: any client rebuilds the page ---------------- */}
      {anyClient > 0.003 && (
        <g opacity={anyClient}>
          <rect x={486} y={110} width={150} height={92} rx={16} fill="#121a2c" stroke="#e6edf6" strokeWidth={2.5} />
          <Txt x={561} y={149} size={26} weight={700} halo={false}>any</Txt>
          <Txt x={561} y={182} size={26} weight={700} halo={false}>client</Txt>
        </g>
      )}
      {gTags > 0.003 && (
        <g opacity={gTags}>
          <path d={`M${CARD0.x - 14} ${CARD0.y + rowY(1)} h-12 V${CARD0.y + rowY(4) + ROW_H} h12`} fill="none" stroke={CARD_LIT} strokeWidth={4} />
          <Txt x={CARD0.x - 36} y={CARD0.y + rowY(3) + 4} size={30} anchor="end" color={CARD_LIT} weight={800}>tags</Txt>
        </g>
      )}
      <Txt x={CARD0.x - 30} y={CARD0.y + CONTENT_Y + 56} size={30} anchor="end" color={GREEN_LIT} weight={800} opacity={gContent}>
        content
      </Txt>
      {equals > 0.003 && (
        <g transform={`translate(${lerp(575, (PAGE_FIN.x + PAGE_W * PAGE_FIN.s + CARD_FIN.x) / 2, fin)},${lerp(330, 320, fin)}) scale(${0.6 + 0.4 * equals})`} opacity={clamp(equals * 2)}>
          <rect x={-40} y={-26} width={80} height={16} rx={8} fill="#f2f5fb" />
          <rect x={-40} y={10} width={80} height={16} rx={8} fill="#f2f5fb" />
        </g>
      )}

      {/* ---------------- L7: kind 30023; travels as data; a typo tomorrow? ---------------- */}
      <Txt x={CARD_FIN.x + (CARD_FIN.w * CARD_FIN.s) / 2} y={98} size={40} color={GREEN_LIT} weight={800} opacity={g(c.kindLabel)}>
        kind 30023
      </Txt>
      {fin > 0.003 && (
        <g opacity={clamp(fin * 1.5)}>
          <RelaySlab x={1030 + (1 - fin) * 200} y={230} w={200} h={180} label="relay" />
          <Arrow x1={CARD_FIN.x + CARD_FIN.w * CARD_FIN.s + 12} y1={320} x2={1018} y2={320} u={travel} color="#c9d1dc" width={5} dash="2 12" />
          {travel > 0.99 &&
            [0, 1, 2].map((k) => {
              const ph = (life * 0.45 + k / 3) % 1;
              const x = lerp(CARD_FIN.x + CARD_FIN.w * CARD_FIN.s + 16, 1010, ph);
              return <rect key={k} x={x - 14} y={306} width={28} height={28} rx={5} fill="url(#nips-long-form-card)" stroke={CARD_LIT} strokeWidth={2} opacity={bump(ph)} />;
            })}
        </g>
      )}
      {question > 0.003 && (
        <g opacity={question}>
          <Txt x={955} y={lerp(310, 250, question)} size={84} color={RED} weight={800}>?</Txt>
          <Txt x={1090} y={140} size={30} color="#f2f5fb" weight={700}>a typo tomorrow?</Txt>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
