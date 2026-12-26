// Long Form, chapter 5: a reader drags across one sentence of the article page; it lifts out into a
// kind-9802 highlight event whose content is the exact words and whose a tag points back at the
// article's address, not a hash. Edit the article and it still resolves; the highlight joins the web
// of events; and of everything in the book, only the article is addressable.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AUTHOR, AddressPlate, Arrow, Badge, CARD_LIT, CHIP_FILL, CardShell, CastDefs, Chip, Cross, GREEN_LIT, HASH_V1,
  HILITE, LABEL, MONO, PAGE_H, PAGE_W, PART, PageSheet, PagePills, PageSummary, PageTitle, PhotoFile, Pointer, Tick,
  RelaySlab, Txt, UI, bump, clamp, lerp, partAt, plateSegs, smooth, stag,
} from './cast';

const voice = voiceTrack(recording);
const P = 'nips-long-form-5';

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PAGE0 = { x: 90, y: 72, s: 1 };
const PAGE_FIN = { x: 60, y: 108, s: 0.86 };
const CARD_A = { x: 640, y: 80, w: 570 };
const CARD_C = { x: 400, y: 150, w: 480 };
const LINE1 = 'Every post you have ever';
const LINE2 = 'made lives on a relay.';
// body rows in page units (relative to the page's top-left)
const BODY = PART.body;
const SENT_Y = [BODY.y + 82, BODY.y + 116]; // baselines of the two sentence lines
const BARS_ABOVE = [BODY.y, BODY.y + 34];
const BARS_BELOW = [BODY.y + 140, BODY.y + 174, BODY.y + 208];
const BAR_W = [312, 286, 300, 312, 190];
// card rows (card-local)
const KIND_Y = 62;
const CONTENT_Y = 126;
const CONTENT_H = 118;
const TAG_Y = (i: number) => 262 + i * 62;
const CARD_H = 460;
const CARD_H_SHORT = 262;
// final column
const COL_X = 800;
const PLATE_X = 410;
const rowY = (i: number) => 130 + i * 130;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const c = {
    life: ch('life'), pageIn: ch('pageIn'), pointer: ch('pointer'), drag: ch('drag'), cardIn: ch('cardIn'),
    lift: ch('lift'), kind: ch('kind'), content: ch('content'), exact: ch('exact'),
    where: ch('where'), aRow: ch('aRow'), aArrow: ch('aArrow'), plate: ch('plate'), notHash: ch('notHash'),
    rides: ch('rides'), edit: ch('edit'), resolves: ch('resolves'), ctx: ch('ctx'), pTag: ch('pTag'),
    web: ch('web'), toC: ch('toC'), reply: ch('reply'), react: ch('react'), hh: ch('hh'), trail: ch('trail'), pub: ch('pub'),
    fin: ch('fin'), rFile: ch('rFile'), rMedia: ch('rMedia'), rHl: ch('rHl'), signed: ch('signed'), verify: ch('verify'), only: ch('only'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — back to the article; a reader drags across one sentence; it becomes an event
  tl.tween(c.pageIn, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(c.pointer, 1, { at: v.on(0, 'reader') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(c.drag, 1, { at: v.on(0, 'drags'), dur: 1.0, ease: ease.linear });
  tl.tween(c.cardIn, 1, { at: v.on(0, 'becomes') - 0.1, dur: 0.8, ease: ease.enter });

  // line 1 — the selection lifts out; kind 9802; its content is the exact words
  tl.tween(c.lift, 1, { at: v.on(1, 'lifts'), dur: 1.3, ease: ease.move });
  tl.tween(c.kind, 1, { at: v.on(1, 'nine') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.content, 1, { at: v.on(1, 'content') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(c.exact, 1, { at: v.on(1, 'exact'), dur: 0.5, ease: ease.enter });

  // line 2 — from where? an a tag points at the source: the article's address, not a hash
  tl.tween(c.where, 1, { at: v.on(2, 'quote'), dur: 0.5, ease: ease.enter });
  tl.tween(c.where, 0, { at: v.on(2, 'carries') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.aRow, 1, { at: v.on(2, 'carries'), dur: 0.6, ease: ease.enter });
  tl.tween(c.aArrow, 1, { at: v.on(2, 'points'), dur: 1.1, ease: ease.draw });
  tl.tween(c.plate, 1, { at: v.on(2, 'address') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.notHash, 1, { at: v.on(2, 'not a frozen'), dur: 0.5, ease: ease.enter });

  // line 3 — it rides the pointer; edit the article, it still resolves; optional context and author
  tl.tween(c.notHash, 0, { at: v.at(3), dur: 0.5, ease: ease.move });
  tl.tween(c.rides, 1, { at: v.on(3, 'rides'), dur: 0.5, ease: ease.enter });
  tl.tween(c.edit, 1, { at: v.on(3, 'edit'), dur: 0.9, ease: ease.move });
  tl.tween(c.resolves, 1, { at: v.on(3, 'still resolves'), dur: 0.6, ease: ease.pop });
  tl.tween(c.ctx, 1, { at: v.on(3, 'context'), dur: 0.5, ease: ease.enter });
  tl.tween(c.pTag, 1, { at: v.on(3, 'the author'), dur: 0.5, ease: ease.enter });

  // line 4 — the highlight is an event too: reply, react, highlight the highlight; public data
  tl.tween(c.toC, 1, { at: v.at(4), dur: 1.2, ease: ease.move });
  tl.tween(c.web, 1, { at: v.on(4, 'enters'), dur: 1.0, ease: ease.draw });
  tl.tween(c.reply, 1, { at: v.on(4, 'reply') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(c.react, 1, { at: v.on(4, 'react') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(c.hh, 1, { at: v.on(4, 'highlight the') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(c.trail, 1, { at: v.on(4, 'trail'), dur: 1.4, ease: ease.linear });
  tl.tween(c.pub, 1, { at: v.on(4, 'public'), dur: 0.5, ease: ease.enter });

  // line 5 — article, edits, files, media, highlights: signed; only the article is addressable
  tl.tween(c.fin, 1, { at: v.at(5) - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(c.rFile, 1, { at: v.on(5, 'files') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.rMedia, 1, { at: v.on(5, 'media') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.rHl, 1, { at: v.on(5, 'sentences') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.signed, 1, { at: v.on(5, 'signed'), dur: 1.2, ease: ease.linear });
  tl.tween(c.verify, 1, { at: v.on(5, 'anyone'), dur: 0.5, ease: ease.enter });
  tl.tween(c.only, 1, { at: v.on(5, 'only'), dur: 0.6, ease: ease.enter });
  return { tl, cam, c };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces drawn only in this chapter
// ---------------------------------------------------------------------------
/** The article page with one readable sentence in its body. */
function Page({ x, y, s, op, drag, gap, edit, rim }: { x: number; y: number; s: number; op: number; drag: number; gap: number; edit: number; rim: number }) {
  if (op <= 0.003) return null;
  const at = (n: 'title' | 'summary' | 'pills') => partAt(n, x, y, s);
  const bx = BODY.x;
  const w1 = 300;
  const w2 = 270;
  const d1 = clamp(drag * 2);
  const d2 = clamp(drag * 2 - 1);
  return (
    <g opacity={op}>
      <PageSheet x={x} y={y} s={s} rim={rim} />
      <PageTitle {...at('title')} s={s} />
      <PageSummary {...at('summary')} s={s} />
      <PagePills {...at('pills')} s={s} />
      <g transform={`translate(${x},${y}) scale(${s})`}>
        {BARS_ABOVE.map((by, i) => (
          <rect key={i} x={bx} y={by} width={BAR_W[i]} height={17} rx={8} fill="#bdb6a6" />
        ))}
        {/* the highlight band, then a pale gap once lifted */}
        {d1 > 0 && <rect x={bx - 4} y={SENT_Y[0] - 24} width={(w1 + 8) * d1} height={32} rx={6} fill={HILITE} opacity={lerp(0.85, 0.25, gap)} />}
        {d2 > 0 && <rect x={bx - 4} y={SENT_Y[1] - 24} width={(w2 + 8) * d2} height={32} rx={6} fill={HILITE} opacity={lerp(0.85, 0.25, gap)} />}
        <text x={bx} y={SENT_Y[0]} fontSize={24} fontFamily={UI} fontWeight={600} fill="#2d2a22" opacity={1 - gap}>
          {LINE1}
          <tspan x={bx} y={SENT_Y[1]}>{LINE2}</tspan>
        </text>
        {BARS_BELOW.map((by, i) => (
          <rect key={i} x={bx} y={by} width={BAR_W[i + 2]} height={17} rx={8} fill={i === 1 && edit > 0 ? (edit < 1 ? '#9fd39f' : '#bdb6a6') : '#bdb6a6'} />
        ))}
        {/* version 2 stamp */}
        {edit > 0.003 && (
          <g opacity={clamp(edit * 2)} transform={`translate(${PAGE_W - 92},${PAGE_H - 40}) rotate(-8) scale(${lerp(1.4, 1, smooth(edit))})`}>
            <rect x={-80} y={-26} width={160} height={46} rx={10} fill="#fff" stroke={GREEN_LIT} strokeWidth={4} />
            <text x={0} y={6} fontSize={26} fontFamily={UI} fontWeight={900} fill="#2a6a2a" textAnchor="middle">
              version 2
            </text>
          </g>
        )}
      </g>
    </g>
  );
}

function Seal({ x, y, r, glow, op = 1 }: { x: number; y: number; r: number; glow: number; op?: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op}>
      {glow > 0 && <circle cx={x} cy={y} r={r + 10} fill="#2dd4bf" opacity={0.35 * glow} />}
      <circle cx={x} cy={y} r={r} fill="#0f3a36" stroke="#2dd4bf" strokeWidth={3} />
      <path d={`M${x - r * 0.45} ${y} L${x - r * 0.1} ${y + r * 0.35} L${x + r * 0.5} ${y - r * 0.35}`} fill="none" stroke="#2dd4bf" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function MiniCard({ x, y, w, h, op, children, stroke = CARD_LIT }: { x: number; y: number; w: number; h: number; op: number; children?: ReactNode; stroke?: string }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op}>
      <rect x={x + 6} y={y + 9} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={14} fill="url(#nips-long-form-card)" stroke={stroke} strokeWidth={2.5} />
      {children}
    </g>
  );
}

function Heart({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <path
      transform={`translate(${x},${y}) scale(${s})`}
      d="M0 8 C-14 -4 -20 -14 -10 -20 C-4 -23 0 -18 0 -14 C0 -18 4 -23 10 -20 C20 -14 14 -4 0 8 Z"
      fill="#e5534b"
    />
  );
}

function Bubble({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-20 -16 H20 a6 6 0 0 1 6 6 V8 a6 6 0 0 1 -6 6 H-4 L-14 22 V14 H-20 a6 6 0 0 1 -6 -6 V-10 a6 6 0 0 1 6 -6 Z" fill="#cfd6e2" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (ref: (typeof c)[keyof typeof c]) => s.get(ref);
  const life = g(c.life);
  const toC = smooth(g(c.toC));
  const fin = smooth(g(c.fin));

  // page: home → out to the left during the web → back, smaller, at the end
  const pageAway = toC * (1 - fin);
  const page = {
    x: lerp(PAGE0.x, PAGE_FIN.x, fin) - pageAway * 520,
    y: lerp(PAGE0.y, PAGE_FIN.y, fin),
    s: lerp(PAGE0.s, PAGE_FIN.s, fin),
  };
  const pageOp = g(c.pageIn) * (1 - pageAway);

  // card: right → centre (short) → shrinks away into its row at the end
  const card = {
    x: lerp(CARD_A.x, CARD_C.x, toC),
    y: lerp(CARD_A.y, CARD_C.y, toC),
    w: lerp(CARD_A.w, CARD_C.w, toC),
    h: lerp(CARD_H, CARD_H_SHORT, toC),
  };
  const cardS = lerp(1, 0.4, fin);
  const cardFinX = lerp(card.x, COL_X, fin);
  const cardFinY = lerp(card.y, rowY(2), fin);
  const cardOp = Math.min(1, g(c.cardIn) * 2) * (1 - fin);
  const tagsOp = 1 - toC;

  // pointer path over the sentence
  const pointer = g(c.pointer);
  const drag = g(c.drag);
  const sx = (lx: number) => page.x + lx * page.s;
  const sy = (ly: number) => page.y + ly * page.s;
  const ptr = {
    x: drag > 0 ? sx(BODY.x + (drag < 0.5 ? drag * 2 * 300 : (drag - 0.5) * 2 * 270)) : lerp(sx(BODY.x + 160), sx(BODY.x), smooth(pointer)),
    y: drag > 0.5 ? sy(SENT_Y[1] - 10) : drag > 0 ? sy(SENT_Y[0] - 10) : lerp(sy(BODY.y + 200), sy(SENT_Y[0] - 10), smooth(pointer)),
  };

  // the lifted sentence flying to the content row
  const lift = g(c.lift);
  const contentOp = clamp((lift - 0.8) / 0.2);
  const aRowY = card.y + TAG_Y(0);
  const plate = g(c.plate);
  const edit = g(c.edit);
  const resolves = g(c.resolves);
  const aArrow = g(c.aArrow);
  const arrowOp = 1 - toC;

  // L4 web
  const web = g(c.web) * (1 - fin);
  const trail = g(c.trail);
  const hh = g(c.hh);

  const segs = plateSegs([1, 1, 1], 0.62);
  const plateW = segs.reduce((a, q) => a + q.w, 0) + 12;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ---------------- the article page ---------------- */}
      <Page x={page.x} y={page.y} s={page.s} op={pageOp} drag={drag} gap={contentOp} edit={edit} rim={bump(resolves) + bump(g(c.only)) * 0} />
      <Pointer x={ptr.x} y={ptr.y} s={1} opacity={clamp(pointer * 3) * (1 - clamp((lift - 0.1) * 4))} />

      {/* ---------------- the highlight card ---------------- */}
      {cardOp > 0.003 && (
        <g opacity={cardOp} transform={`translate(${cardFinX},${cardFinY}) scale(${cardS})`}>
          <CardShell x={0} y={0} w={card.w} h={card.h} label="highlight" />
          <Badge x={card.w - 20} y={44} anchor="end" text="made-up example" opacity={clamp(g(c.cardIn) * 2) * (1 - toC)} />
          <Chip x={20} y={KIND_Y} w={card.w - 40} h={50} k="kind" v="9802" kw={92} vSize={30} mono opacity={g(c.kind)} glow={bump(g(c.kind))} kColor={HILITE} />
          {/* content row */}
          <g opacity={contentOp}>
            <rect x={20} y={CONTENT_Y} width={card.w - 40} height={CONTENT_H} rx={12} fill={CHIP_FILL} stroke={HILITE} strokeOpacity={0.7} strokeWidth={2.5} />
            {bump(g(c.content)) > 0 && <rect x={14} y={CONTENT_Y - 6} width={card.w - 28} height={CONTENT_H + 12} rx={16} fill="none" stroke={HILITE} strokeWidth={5} opacity={bump(g(c.content))} />}
            <text x={36} y={CONTENT_Y + 30} fontSize={22} fontFamily={MONO} fontWeight={800} fill={HILITE}>
              content
            </text>
            {/* the second highlight, on the highlight's own text */}
            {hh > 0.003 && <rect x={36 + 11 * 14} y={CONTENT_Y + 74} width={170 * clamp(hh * 2)} height={34} rx={6} fill={HILITE} opacity={0.55} />}
            <text x={36} y={CONTENT_Y + 68} fontSize={27} fontFamily={UI} fontWeight={700} fill="#f2f5fb">
              “{LINE1}
              <tspan x={36} y={CONTENT_Y + 100}>{LINE2}”</tspan>
            </text>
          </g>
          <Txt x={card.w - 34} y={CONTENT_Y + 30} size={22} anchor="end" color="#f3e3a0" weight={700} halo={false} opacity={g(c.exact) * tagsOp}>
            exact words
          </Txt>
          {/* references */}
          <g opacity={tagsOp}>
            {g(c.where) > 0.003 && (
              <g opacity={g(c.where)}>
                <Txt x={card.w / 2} y={TAG_Y(0) + 60} size={64} color="#8a93a3" weight={900} halo={false}>?</Txt>
                <Txt x={card.w / 2} y={TAG_Y(0) + 104} size={28} color="#9aa6b8" weight={700} halo={false}>from where?</Txt>
              </g>
            )}
            <Chip
              x={20}
              y={TAG_Y(0)}
              w={card.w - 40}
              h={50}
              k="a"
              v={plate > 0.5 ? `30023:${AUTHOR}:${LABEL}` : 'the source'}
              kw={52}
              vSize={plate > 0.5 ? 22 : 24}
              mono={plate > 0.5}
              vColor={plate > 0.5 ? '#f4a352' : '#f2f5fb'}
              kColor={GREEN_LIT}
              opacity={g(c.aRow)}
              glow={bump(g(c.aArrow))}
            />
            <Chip x={20} y={TAG_Y(1)} w={card.w - 40} h={50} k="context" v="the paragraph around it" kw={116} vSize={22} vColor="#aab3c2" opacity={g(c.ctx)} dashed />
            <Chip x={20} y={TAG_Y(2)} w={card.w - 40} h={50} k="p" v="the author" kw={52} opacity={g(c.pTag)} dashed />
            {g(c.pTag) > 0.003 && (
              <g opacity={g(c.pTag)}>
                <circle cx={card.w - 190} cy={TAG_Y(2) + 25} r={13} fill="#cfd6e2" />
                <circle cx={card.w - 190} cy={TAG_Y(2) + 21} r={5} fill="#1a2742" />
              </g>
            )}
            <Txt x={card.w - 34} y={TAG_Y(1) + 33} size={22} anchor="end" color="#9aa6b8" weight={700} halo={false} opacity={g(c.ctx)}>optional</Txt>
            <Txt x={card.w - 34} y={TAG_Y(2) + 33} size={22} anchor="end" color="#9aa6b8" weight={700} halo={false} opacity={g(c.pTag)}>optional</Txt>
          </g>
          {/* signature stamp on the card during the web */}
          <Seal x={card.w - 30} y={card.h - 30} r={18} glow={bump(trail)} op={web} />
        </g>
      )}

      {/* the lifted sentence, in flight */}
      {lift > 0.003 && lift < 0.999 && (() => {
        const u = smooth(lift);
        const x = lerp(sx(BODY.x), CARD_A.x + 36, u);
        const y = lerp(sy(SENT_Y[0]), CARD_A.y + CONTENT_Y + 68, u) - Math.sin(u * Math.PI) * 70;
        return (
          <g opacity={1 - clamp((lift - 0.85) / 0.15)}>
            <rect x={x - 6} y={y - 28} width={lerp(310, 420, u)} height={lerp(70, 72, u)} rx={8} fill={HILITE} opacity={0.85} />
            <text x={x} y={y} fontSize={lerp(24, 27, u)} fontFamily={UI} fontWeight={700} fill="#2d2a22">
              {LINE1}
              <tspan x={x} y={y + lerp(34, 32, u)}>{LINE2}</tspan>
            </text>
          </g>
        );
      })()}

      {/* the a tag's arrow back to the page */}
      {aArrow > 0.003 && arrowOp > 0.003 && (
        <g opacity={arrowOp}>
          <Arrow
            x1={CARD_A.x - 8}
            y1={aRowY + 25}
            x2={sx(PAGE_W) + 14}
            y2={sy(120)}
            u={aArrow}
            color={GREEN_LIT}
            width={7}
            bend={0.25}
            dash={g(c.rides) > 0 ? '18 10' : undefined}
          />
          {g(c.rides) > 0 && aArrow > 0.99 && (() => {
            const ph = (life * 0.7) % 1;
            const x = lerp(CARD_A.x - 8, sx(PAGE_W) + 14, ph);
            const y = lerp(aRowY + 25, sy(120), ph) + Math.sin(ph * Math.PI) * -60;
            return <circle cx={x} cy={y} r={10} fill={GREEN_LIT} opacity={bump(ph)} />;
          })()}
          <Txt x={548} y={440} size={26} color={GREEN_LIT} weight={800} opacity={g(c.rides)}>rides the</Txt>
          <Txt x={548} y={472} size={26} color={GREEN_LIT} weight={800} opacity={g(c.rides)}>living pointer</Txt>
          <Tick x={sx(PAGE_W) + 40} y={sy(40)} r={22} opacity={resolves} />
        </g>
      )}
      {g(c.notHash) > 0.003 && (
        <g opacity={g(c.notHash)}>
          <Txt x={545} y={438} size={36} mono weight={800} color="#9aa6b8">{HASH_V1}</Txt>
          <Cross x={545} y={426} r={26} width={7} opacity={g(c.notHash)} />
          <Txt x={545} y={478} size={24} color="#9aa6b8" weight={700}>not this</Txt>
        </g>
      )}

      {/* ---------------- L4: the web of events ---------------- */}
      {toC * (1 - fin) > 0.003 && (
        <g opacity={toC * (1 - fin)}>
          <RelaySlab x={CARD_C.x} y={CARD_C.y + CARD_H_SHORT + 24} w={CARD_C.w} h={84} label="relay" />
          {[
            [CARD_C.x, CARD_C.y + 60, 60, 120],
            [CARD_C.x, CARD_C.y + 200, 60, 380],
            [CARD_C.x + CARD_C.w, CARD_C.y + 120, 1220, 260],
            [CARD_C.x + CARD_C.w * 0.5, CARD_C.y, 640, 60],
          ].map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={lerp(x1, x2, g(c.web))} y2={lerp(y1, y2, g(c.web))} stroke="#5b6576" strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
          ))}
        </g>
      )}
      {web > 0.003 && (
        <g opacity={web}>
          <Txt x={640} y={110} size={32} weight={800} opacity={g(c.pub)}>public data</Txt>
          {/* reply */}
          <MiniCard x={70 - (1 - g(c.reply)) * 80} y={150} w={250} h={100} op={g(c.reply)}>
            <Bubble x={120 - (1 - g(c.reply)) * 80} y={200} s={1.2} />
            <text x={162 - (1 - g(c.reply)) * 80} y={210} fontSize={30} fontFamily={UI} fontWeight={800} fill="#f2f5fb">reply</text>
            <Seal x={296 - (1 - g(c.reply)) * 80} y={176} r={14} glow={bump(stag(trail, 0, 3, 1))} />
          </MiniCard>
          <Arrow x1={330} y1={210} x2={CARD_C.x - 14} y2={CARD_C.y + 70} u={g(c.reply)} color="#cfd6e2" width={4} dash="3 9" />
          {/* react */}
          <MiniCard x={70 - (1 - g(c.react)) * 80} y={320} w={250} h={100} op={g(c.react)}>
            <Heart x={116 - (1 - g(c.react)) * 80} y={378} s={1.5} />
            <text x={162 - (1 - g(c.react)) * 80} y={380} fontSize={30} fontFamily={UI} fontWeight={800} fill="#f2f5fb">react</text>
            <Seal x={296 - (1 - g(c.react)) * 80} y={346} r={14} glow={bump(stag(trail, 1, 3, 1))} />
          </MiniCard>
          <Arrow x1={330} y1={370} x2={CARD_C.x - 14} y2={CARD_C.y + 190} u={g(c.react)} color="#cfd6e2" width={4} dash="3 9" />
          {/* highlight the highlight */}
          {hh > 0.003 && (() => {
            const u = smooth(clamp((hh - 0.3) / 0.7));
            const x = lerp(CARD_C.x + 200, 940, u);
            const y = lerp(CARD_C.y + 180, 230, u);
            return (
              <g opacity={clamp(hh * 3)}>
                <MiniCard x={x} y={y} w={290} h={120} op={1} stroke={HILITE}>
                  <rect x={x + 20} y={y + 22} width={170} height={30} rx={6} fill={HILITE} opacity={0.8} />
                  <text x={x + 26} y={y + 45} fontSize={22} fontFamily={UI} fontWeight={700} fill="#2d2a22">on a relay.”</text>
                  <text x={x + 20} y={y + 92} fontSize={23} fontFamily={UI} fontWeight={800} fill={HILITE}>highlight the highlight</text>
                  <Seal x={x + 264} y={y + 28} r={14} glow={bump(stag(trail, 2, 3, 1))} />
                </MiniCard>
              </g>
            );
          })()}
        </g>
      )}

      {/* ---------------- L5: what is addressable ---------------- */}
      {fin > 0.003 && (
        <g>
          {/* the plate joins the page */}
          <g opacity={fin}>
            <line x1={page.x + PAGE_W * page.s} y1={330} x2={PLATE_X} y2={330} stroke="#f4a352" strokeWidth={5} />
            <AddressPlate x={PLATE_X} y={297} h={66} segs={segs} nameSize={20} valueSize={22} glow={bump(g(c.only)) + g(c.only) * 0.4} sheen={(life / 3.4) % 1.5} />
            <Arrow x1={COL_X - 8} y1={rowY(2) + 52} x2={PLATE_X + plateW - 40} y2={370} u={clamp(fin * 1.2)} color={GREEN_LIT} width={5} bend={-0.2} />
          </g>
          <Txt x={page.x + (PAGE_W * page.s) / 2} y={page.y - 18} size={30} color="#f4a352" weight={800} opacity={g(c.only)}>article: addressable</Txt>
          <Seal x={page.x + PAGE_W * page.s - 6} y={page.y + 8} r={20} glow={bump(g(c.signed))} op={fin} />
          {/* the other things: file, imeta, highlight — all regular */}
          {[
            { op: g(c.rFile), name: 'file', sub: 'kind 1063 · regular' },
            { op: g(c.rMedia), name: 'imeta', sub: 'a tag, not an event' },
            { op: g(c.rHl), name: 'highlight', sub: 'kind 9802 · regular' },
          ].map((r, i) => (
            <g key={r.name} opacity={r.op} transform={`translate(${(1 - smooth(r.op)) * 80},0)`}>
              <rect x={COL_X} y={rowY(i)} width={430} height={104} rx={16} fill="#121a2b" stroke={i === 1 ? CARD_LIT : '#4b5a74'} strokeWidth={2.5} strokeDasharray={i === 1 ? '9 7' : undefined} />
              {i === 0 && <PhotoFile x={COL_X + 18} y={rowY(i) + 14} w={62} id={`${P}-file`} />}
              {i === 1 && (
                <g>
                  <rect x={COL_X + 14} y={rowY(i) + 30} width={76} height={40} rx={10} fill={CHIP_FILL} stroke={CARD_LIT} strokeWidth={2} />
                  <rect x={COL_X + 26} y={rowY(i) + 44} width={52} height={12} rx={6} fill={CARD_LIT} />
                </g>
              )}
              {i === 2 && (
                <g>
                  <rect x={COL_X + 14} y={rowY(i) + 18} width={76} height={68} rx={10} fill="url(#nips-long-form-card)" stroke={HILITE} strokeWidth={2} />
                  <rect x={COL_X + 24} y={rowY(i) + 34} width={56} height={14} rx={5} fill={HILITE} />
                  <rect x={COL_X + 24} y={rowY(i) + 56} width={40} height={10} rx={5} fill="#5b6576" />
                </g>
              )}
              <text x={COL_X + 108} y={rowY(i) + 44} fontSize={30} fontFamily={UI} fontWeight={800} fill="#f2f5fb">
                {r.name}
                <tspan x={COL_X + 108} y={rowY(i) + 80} fontSize={24} fontWeight={700} fill={g(c.only) > 0.5 && i !== 1 ? '#cfd6e2' : '#aab3c2'}>
                  {r.sub}
                </tspan>
              </text>
              {i !== 1 && <Seal x={COL_X + 400} y={rowY(i) + 28} r={16} glow={bump(stag(g(c.signed), i + 1, 4, 1))} />}
            </g>
          ))}
          {g(c.verify) > 0.003 && (
            <g opacity={g(c.verify)}>
              <Seal x={585} y={150} r={30} glow={0.4 + 0.4 * bump((life * 0.6) % 1)} />
              <Txt x={585} y={222} size={28} color="#5eead4" weight={800}>anyone can verify</Txt>
            </g>
          )}
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
