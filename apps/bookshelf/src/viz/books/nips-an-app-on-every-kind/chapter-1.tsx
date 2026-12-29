// An App on Every Kind, chapter 1: one event card whose kind badge flips through 1, 0, 7 and 30023 while
// its content rewrites itself; then the card shrinks to one dot on the 0 … 65535 number line, colonies of
// registered kinds fill in, four districts light up, a new kind is minted in the empty stretch, and a
// client meets it and asks which app opens it.
import type { ReactNode } from 'react';
import { interpolateRgb } from 'd3';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BADGE, CARD_H, CARD_W, CastDefs, DIM, DISTRICTS, DocCard, EventCard, Glow, INK, KindBadge, LINE, MONO, Marks,
  MiniCard, NEW_KIND, NumberLine, Phone, Pin, RED, REGISTERED, ROWS, Relay, TEAL, TEAL_LIT, Txt, bump, clamp,
  kindX, lerp, seg, stag,
} from './cast';
import type { Field } from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const CARD = { x: 430, y: 312, s: 0.96 };
const RX = 930; // the right-hand words
const X0 = 90;
const X1 = 1190;
const LY = 430; // the number line
const kx = (k: number) => kindX(k, X0, X1);
/** a point in card-local coordinates, on the stage */
const onCard = (lx: number, ly: number) => ({
  x: CARD.x + (lx - CARD_W / 2) * CARD.s,
  y: CARD.y + (ly - CARD_H / 2) * CARD.s,
});
const BADGE_C = onCard(BADGE.x + BADGE.w / 2, BADGE.y + BADGE.h / 2);
const CARD_DOT = { x: kx(30023), y: LY };
const NEW_DOT = { x: kx(NEW_KIND), y: LY };

const READINGS = [
  { kind: '', name: '' },
  { kind: '1', name: 'short note' },
  { kind: '0', name: 'profile' },
  { kind: '7', name: 'reaction' },
  { kind: '30023', name: 'long-form article' },
];

// Registered kinds, gathered into colonies: kinds closer than ~40px on the line share one.
interface Colony { cx: number; cy: number; r: number; dots: { x: number; y: number; k: number }[]; first: number }
const COLONIES: Colony[] = (() => {
  const sorted = [...REGISTERED].sort((a, b) => a - b);
  const groups: number[][] = [];
  sorted.forEach((k) => {
    const g = groups[groups.length - 1];
    if (g && kx(k) - kx(g[g.length - 1]) < 44) g.push(k);
    else groups.push([k]);
  });
  const PITCH = 10.5;
  return groups.map((g) => {
    const mean = g.reduce((a, b) => a + b, 0) / g.length;
    const r = PITCH * Math.sqrt(g.length) * 0.62 + 6;
    const cx = kx(mean);
    const cy = LY - 12 - r;
    const dots = g.map((k, i) => {
      const rr = PITCH * 0.62 * Math.sqrt(i + 0.5);
      const a = i * 2.39996;
      return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, k };
    });
    return { cx, cy, r, dots, first: sorted.indexOf(g[0]) };
  });
})();
const N_KINDS = REGISTERED.length;
/** NIP-01 class of a kind: 0 regular, 1 replaceable, 2 ephemeral, 3 addressable, -1 none of the four. */
const classOf = (k: number): number =>
  (k >= 1000 && k < 10000) || k === 1 || k === 2 || (k >= 4 && k < 45) ? 0
  : (k >= 10000 && k < 20000) || k === 0 || k === 3 ? 1
  : k >= 20000 && k < 30000 ? 2
  : k >= 30000 && k < 40000 ? 3
  : -1;
const RECOLOR = DISTRICTS.map((d) => interpolateRgb(TEAL_LIT, d.color));
// the other kinds of line 1, fanned out behind the card on "many"
const GHOSTS = [
  { kind: '0', read: 2, x: 700 },
  { kind: '1', read: 1, x: 870 },
  { kind: '7', read: 3, x: 1040 },
];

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
    life: ch('life'), cardIn: ch('cardIn'), oneEvent: ch('oneEvent'), rows: ch('rows'), seven: ch('seven'),
    focus: ch('focus'), swell: ch('swell'), integer: ch('integer'), kindHead: ch('kindHead'), kf: ch('kf'),
    readOut: ch('readOut'), sticker: ch('sticker'), peel: ch('peel'), fall: ch('fall'), promise: ch('promise'),
    litTags: ch('litTags'), litContent: ch('litContent'), howRead: ch('howRead'), schema: ch('schema'),
    l2Out: ch('l2Out'), shrink: ch('shrink'), line: ch('line'), dots: ch('dots'), colony: ch('colony'),
    inUse: ch('inUse'), range: ch('range'), many: ch('many'), ring: ch('ring'), cardLabel: ch('cardLabel'), ticks: ch('ticks'),
    d0: ch('d0'), d1: ch('d1'), d2: ch('d2'), d3: ch('d3'), districtsOut: ch('districtsOut'),
    empty: ch('empty'), hollow: ch('hollow'), doc: ch('doc'), filled: ch('filled'), relay: ch('relay'),
    rise: ch('rise'), into: ch('into'), l5Out: ch('l5Out'), phone: ch('phone'), ask: ch('ask'), question: ch('question'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — the card, its seven rows, then the single integer
  tl.tween(c.cardIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(c.oneEvent, 1, { at: v.on(0, 'one signed') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.rows, 1, { at: v.on(0, 'same seven') - 0.05, dur: v.after(0, 'fields') - v.on(0, 'same seven') + 0.2, ease: ease.linear });
  tl.tween(c.seven, 1, { at: v.on(0, 'seven') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(c.oneEvent, 0, { at: v.on(0, 'single') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.seven, 0, { at: v.on(0, 'single') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.focus, 1, { at: v.on(0, 'single') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.swell, 1, { at: v.on(0, 'single integer'), dur: 0.8, ease: ease.pop });
  tl.tween(c.integer, 1, { at: v.on(0, 'integer'), dur: 0.5, ease: ease.enter });

  // line 1 — the kind flips through four readings
  tl.tween(c.integer, 0, { at: v.on(1, 'kind') - 0.1, dur: 0.35, ease: ease.move });
  tl.tween(c.kindHead, 1, { at: v.on(1, 'kind'), dur: 0.5, ease: ease.enter });
  tl.tween(c.kf, 1, { at: v.on(1, 'one') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(c.kf, 2, { at: v.on(1, 'zero') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(c.kf, 3, { at: v.on(1, 'seven') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(c.kf, 4, { at: v.on(1, 'thirty') - 0.1, dur: 0.45, ease: ease.move });

  // line 2 — not a sticker; a promise about the tags and content
  tl.tween(c.sticker, 1, { at: v.on(2, 'label') - 0.12, dur: 0.35, ease: ease.pop });
  tl.tween(c.peel, 1, { at: v.on(2, 'stuck') , dur: 0.9, ease: ease.move });
  tl.tween(c.fall, 1, { at: v.after(2, 'afterward') + 0.15, dur: 0.7, ease: ease.move });
  tl.tween(c.readOut, 1, { at: v.after(2, 'afterward') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.kindHead, 0, { at: v.after(2, 'afterward') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.promise, 1, { at: v.on(2, 'promise') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(c.howRead, 1, { at: v.on(2, 'how to read') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(c.litTags, 1, { at: v.on(2, 'tags') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.litContent, 1, { at: v.on(2, 'content') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.schema, 1, { at: v.on(2, 'schema identifier') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.l2Out, 1, { at: v.end(2) + 0.2, dur: 0.6, ease: ease.move });

  // line 3 — pull back: the card becomes one dot on the number line, colonies fill in
  tl.tween(c.many, 1, { at: v.on(3, 'many') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.shrink, 1, { at: v.on(3, 'pull back'), dur: 1.5, ease: ease.move });
  tl.tween(c.line, 1, { at: v.on(3, 'back'), dur: 1.3, ease: ease.draw });
  tl.tween(c.cardLabel, 1, { at: v.on(3, 'back') + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(c.range, 1, { at: v.on(3, 'number line') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.range, 0, { at: v.on(4, 'the map') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.dots, 1, { at: v.on(3, 'fills in') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(c.inUse, 1, { at: v.on(3, 'fills in') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(c.colony, 1, { at: v.on(3, 'every kind a colony') , dur: 1.0, ease: ease.enter });

  // line 4 — the districts, with the camera closer on 0 … 40000
  const CAM_D: CameraState = { x: 432, y: 362, k: 1.38 };
  tl.tween(cam, CAM_D, { at: v.on(4, 'the map') , dur: 1.4, ease: ease.move });
  tl.tween(c.inUse, 0, { at: v.on(4, 'the map') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.cardLabel, 0, { at: v.on(4, 'the map') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(c.ticks, 1, { at: v.on(4, 'districts') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.d0, 1, { at: v.on(4, 'regular') - 0.1, dur: 2.0, ease: ease.linear });
  tl.tween(c.d1, 1, { at: v.on(4, 'replaceable') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(c.d2, 1, { at: v.on(4, 'ephemeral') - 0.1, dur: 2.8, ease: ease.linear });
  tl.tween(c.d3, 1, { at: v.on(4, 'addressable') - 0.1, dur: 2.0, ease: ease.linear });
  tl.tween(c.districtsOut, 1, { at: v.end(4) + 0.15, dur: 0.6, ease: ease.move });

  // line 5 — most of the line is empty; mint a new kind there; it rides any relay
  const CAM_E: CameraState = { x: 810, y: 330, k: 1.2 };
  tl.tween(cam, CAM_E, { at: v.on(5, 'most') , dur: 1.6, ease: ease.move });
  tl.tween(c.ticks, 0, { at: v.on(5, 'most'), dur: 0.5, ease: ease.move });
  tl.tween(c.empty, 1, { at: v.on(5, 'empty') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(c.hollow, 1, { at: v.on(5, 'unused') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.empty, 0, { at: v.on(5, 'unused') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.doc, 1, { at: v.on(5, 'publish') - 0.1, dur: v.on(5, 'mint') - v.on(5, 'publish') + 0.5, ease: ease.linear });
  tl.tween(c.filled, 1, { at: v.on(5, 'mint') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(c.relay, 1, { at: v.on(5, 'client') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.rise, 1, { at: v.on(5, 'still just') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.into, 1, { at: v.on(5, 'an event') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(c.l5Out, 1, { at: v.end(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 6 — the whole line again; a client meets the new kind and asks
  tl.tween(cam, CAMERA_HOME, { at: v.at(6), dur: 1.6, ease: ease.move });
  tl.tween(c.ring, 1, { at: v.on(6, 'invent') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(c.phone, 1, { at: v.on(6, 'your client') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(c.ask, 1, { at: v.on(6, 'never seen') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.question, 1, { at: v.on(6, 'which app') - 0.1, dur: 0.6, ease: ease.pop });

  return { tl, cam, c };
}
const scene = buildScene();
const smoothIn = (u: number) => u * u;

// ---------------------------------------------------------------------------
// Content row drawings for each reading (row-local, 364 × 116; the field name sits at x 16)
// ---------------------------------------------------------------------------
function contentFor(i: number, small = false): ReactNode {
  switch (i) {
    case 1: // short note: plain text
      return (
        <g>
          <text x={128} y={56} fontSize={40} fontFamily="Georgia, serif" fill={TEAL_LIT}>“</text>
          <Marks x={156} y={42} w={190} h={11} seed={5} color={INK} opacity={0.8} />
          <Marks x={156} y={70} w={130} h={11} seed={9} color={INK} opacity={0.8} />
        </g>
      );
    case 2: // profile: a JSON object
      if (small) {
        return (
          <g>
            <text x={126} y={84} fontSize={72} fontFamily={MONO} fill={TEAL_LIT}>{'{'}</text>
            {[0, 1, 2].map((j) => (
              <Marks key={j} x={172} y={30 + j * 28} w={150} h={10} seed={13 + j} color={INK} opacity={0.75} />
            ))}
            <text x={326} y={84} fontSize={72} fontFamily={MONO} fill={TEAL_LIT}>{'}'}</text>
          </g>
        );
      }
      return (
        <g>
          {['name', 'about', 'picture'].map((k, j) => (
            <g key={k}>
              <text x={130} y={32 + j * 30} fontSize={20} fontFamily={MONO} fontWeight={600} fill={TEAL_LIT}>{k}</text>
              <Marks x={130 + k.length * 12.5 + 10} y={25 + j * 30} w={200 - k.length * 12.5} h={9} seed={13 + j} color={INK} opacity={0.75} />
            </g>
          ))}
        </g>
      );
    case 3: // reaction: a plus sign
      return (
        <text x={250} y={84} fontSize={84} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={TEAL_LIT}>+</text>
      );
    case 4: // article: markdown with a heading
      return (
        <g>
          <text x={128} y={40} fontSize={28} fontFamily={MONO} fontWeight={700} fill={TEAL_LIT}>#</text>
          <rect x={156} y={23} width={150} height={16} rx={8} fill={INK} opacity={0.9} />
          <Marks x={130} y={64} w={216} h={9} seed={31} color={INK} opacity={0.7} />
          <Marks x={130} y={88} w={216} h={9} seed={41} color={INK} opacity={0.7} />
        </g>
      );
    default:
      return <Marks x={130} y={58} w={216} h={10} seed={3} color={LINE} opacity={0.55} />;
  }
}

/** A brace drawn down the card's right side, from the badge to the bottom of the content row. */
function Promise({ u }: { u: number }) {
  if (u <= 0.003) return null;
  const right = onCard(CARD_W, 0).x + 18;
  const yTop = onCard(0, ROWS.tags.y).y;
  const yBot = onCard(0, ROWS.content.y + ROWS.content.h).y;
  const from = onCard(BADGE.x + BADGE.w, 0).x;
  const path = `M ${from} ${BADGE_C.y} L ${right + 14} ${BADGE_C.y} L ${right + 14} ${yBot} M ${right + 14} ${yTop} L ${right} ${yTop} M ${right + 14} ${yBot} L ${right} ${yBot}`;
  const L = 600;
  return (
    <path d={path} fill="none" stroke={TEAL} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * u} ${L}`} />
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (ref: (typeof c)[keyof typeof c]) => s.get(ref);
  const life = g(c.life);
  const camState = s.get(scene.cam);

  // the card and its readings
  const cardIn = g(c.cardIn);
  const shrink = g(c.shrink);
  const rows = g(c.rows);
  const focus = g(c.focus);
  const kf = g(c.kf);
  const idx = Math.round(kf);
  const frac = kf - Math.floor(kf);
  const flip = Math.abs(Math.cos(Math.PI * frac));
  const reading = READINGS[idx];
  const litTags = g(c.litTags);
  const litContent = g(c.litContent);
  const l2Out = g(c.l2Out);
  const lit: Partial<Record<Field, number>> = {};
  (['id', 'pubkey', 'created_at', 'kind', 'tags', 'content', 'sig'] as Field[]).forEach((f, i) => {
    const on = stag(rows, i, 7, 1.2);
    const base = 0.45 + 0.55 * on;
    let val = f === 'kind' ? Math.max(base, focus) : lerp(base, 0.3, focus);
    if (f === 'tags') val = lerp(val, 1, litTags * (1 - l2Out));
    if (f === 'content') val = lerp(val, 1, litContent * (1 - l2Out));
    lit[f] = val;
  });
  const swell = g(c.swell) * (1 - shrink);
  const bob = Math.sin(life * 0.8) * 4 * (1 - shrink);
  const cardS = lerp(CARD.s, 0.035, shrink) * lerp(0.92, 1, cardIn);
  const cardX = lerp(CARD.x, CARD_DOT.x, shrink * shrink);
  const cardY = lerp(CARD.y + bob, CARD_DOT.y, shrink);
  const cardOp = cardIn * (1 - seg(shrink, 0.8, 1));
  const dotOn = seg(shrink, 0.75, 1);
  const kindGlow = Math.max(swell * (0.7 + 0.3 * Math.sin(life * 2.2)), 0);

  // the sticker
  const sticker = g(c.sticker);
  const peel = g(c.peel);
  const fall = g(c.fall);
  const stX = BADGE_C.x + 150 + peel * 170;
  const stY = BADGE_C.y - 62 + peel * 40 + fall * 240;
  const stRot = -10 + peel * 34 + fall * 40;

  // number line
  const line = g(c.line);
  const dots = g(c.dots);
  const colony = g(c.colony);
  const ds = [g(c.d0), g(c.d1), g(c.d2), g(c.d3)];
  const dOut = g(c.districtsOut);
  const twinkle = (i: number) => 0.78 + 0.22 * Math.sin(life * 1.6 + i * 1.7);

  // line 5 and 6
  const empty = g(c.empty);
  const hollow = g(c.hollow);
  const doc = g(c.doc);
  const filled = g(c.filled);
  const relay = g(c.relay);
  const rise = g(c.rise);
  const into = g(c.into);
  const l5Out = g(c.l5Out);
  const phone = g(c.phone);
  const ask = g(c.ask);
  const question = g(c.question);
  const RELAY_AT = { x: 1060, y: 205 };
  const miniX = lerp(NEW_DOT.x, RELAY_AT.x, into);
  const miniY = lerp(NEW_DOT.y - 10, NEW_DOT.y - 120, rise) + (RELAY_AT.y - (NEW_DOT.y - 120)) * into;

  return (
    <Camera {...camState}>
      <CastDefs />

      {/* ---------------- the number line ---------------- */}
      <NumberLine x0={X0} x1={X1} y={LY} draw={line} ticks={line} tickLabels={g(c.ticks)} glow={phone} />

      {/* district stretches: tall glows while named, then coloured stretches of the line */}
      {DISTRICTS.map((d, i) => {
        const u = ds[i];
        if (u <= 0.001) return null;
        const a = kx(d.lo);
        const b = kx(d.hi);
        const on = Math.min(1, u * 4);
        const band = on * (1 - dOut);
        return (
          <g key={d.name}>
            <line x1={a + 1} y1={LY} x2={b - 1} y2={LY} stroke={d.color} strokeWidth={7} strokeLinecap="round" opacity={on * (0.55 + 0.45 * (1 - dOut))} />
            {band > 0.003 && (
              <g opacity={band}>
                <rect x={a + 2} y={LY - 222} width={b - a - 4} height={222} fill={d.color} opacity={0.07} />
                <rect x={a + 2} y={LY - 60} width={b - a - 4} height={60} fill={d.color} opacity={0.08} />
                <Txt x={(a + b) / 2} y={LY - 246} size={22} color={d.color} weight={700}>{d.name}</Txt>
                <Txt x={(a + b) / 2} y={LY - 222} size={17} color={INK} weight={500}>{d.what}</Txt>
                <DistrictDemo i={i} u={u} cx={(a + b) / 2} color={d.color} />
              </g>
            )}
          </g>
        );
      })}

      {/* kinds 0 and 3 sit below 1000 but are replaceable (NIP-01): a green thread from them to their district */}
      {(() => {
        const u = Math.min(1, ds[1] * 3) * (1 - dOut);
        if (u <= 0.003) return null;
        const lx = (kx(10000) + kx(20000)) / 2;
        const ly = LY + 86;
        return (
          <g opacity={u}>
            <circle cx={kx(0) + 3} cy={LY} r={9} fill="none" stroke={DISTRICTS[1].color} strokeWidth={3} />
            <path d={`M ${kx(0) + 8} ${LY + 12} Q ${kx(0) + 30} ${ly - 4} ${lx - 92} ${ly - 7}`} fill="none" stroke={DISTRICTS[1].color} strokeWidth={2.5} strokeDasharray={`${260 * u} 260`} />
            <Txt x={lx} y={ly} size={22} mono color={DISTRICTS[1].color} weight={700}>also 0 and 3</Txt>
          </g>
        );
      })()}

      {/* colonies of registered kinds */}
      {dots > 0.001 &&
        COLONIES.map((col, ci) => (
          <g key={ci}>
            <Glow x={col.cx} y={col.cy} r={col.r * 1.7 + 16} color={TEAL} opacity={colony * (0.75 + 0.25 * Math.sin(life * 1.1 + ci))} />
            {col.dots.map((d, j) => {
              const u = stag(dots, col.first + j, N_KINDS, 12);
              if (u <= 0.001) return null;
              const cls = classOf(d.k);
              const fill = cls >= 0 && ds[cls] > 0 ? RECOLOR[cls](Math.min(1, ds[cls] * 4)) : TEAL_LIT;
              return <circle key={j} cx={d.x} cy={d.y} r={4.6 * Math.min(1, u * 1.6)} fill={fill} opacity={twinkle(col.first + j) * Math.min(1, u * 2)} />;
            })}
          </g>
        ))}
      <Txt x={640} y={170} size={68} mono color={INK} weight={700} opacity={g(c.range)}>0 … 65535</Txt>
      <Txt x={COLONIES[0].cx + 20} y={COLONIES[0].cy - COLONIES[0].r - 26} size={28} color={TEAL_LIT} anchor="start" opacity={g(c.inUse)}>kinds in use</Txt>

      {/* the card, now one dot */}
      {dotOn > 0.001 && (
        <g opacity={dotOn}>
          <circle cx={CARD_DOT.x} cy={CARD_DOT.y} r={16 + 3 * Math.sin(life * 2)} fill="none" stroke={TEAL} strokeWidth={2} opacity={0.5} />
          <circle cx={CARD_DOT.x} cy={CARD_DOT.y} r={9} fill={TEAL} stroke="#e9fffb" strokeWidth={2} />
        </g>
      )}
      <Txt x={CARD_DOT.x} y={LY + 46} size={26} mono color={TEAL_LIT} opacity={g(c.cardLabel)}>30023</Txt>

      {/* line 5: the empty stretch, and a new kind minted there */}
      {empty > 0.003 && (
        <g opacity={Math.min(1, empty * 2)}>
          <path d={`M ${kx(40400)} ${LY - 30} q 0 -16 16 -16 L ${kx(65135) - 16} ${LY - 46} q 16 0 16 16`} fill="none" stroke={INK} strokeWidth={3} strokeDasharray={`${900 * empty} 900`} opacity={0.8} />
          <Txt x={(kx(40000) + X1) / 2} y={LY - 66} size={30} color={INK}>empty</Txt>
        </g>
      )}
      {hollow > 0.003 && (
        <g>
          {g(c.ring) > 0.01 && <Glow x={NEW_DOT.x} y={NEW_DOT.y} r={70} color={TEAL} opacity={g(c.ring) * (0.8 + 0.2 * Math.sin(life * 2.4))} />}
          <circle cx={NEW_DOT.x} cy={NEW_DOT.y} r={11 * Math.min(1, hollow * 1.3)} fill={filled > 0 ? TEAL : 'none'} fillOpacity={filled} stroke={TEAL_LIT} strokeWidth={3} strokeDasharray={filled > 0.5 ? undefined : '5 4'} />
          {g(c.ring) > 0.01 && (
            <circle cx={NEW_DOT.x} cy={NEW_DOT.y} r={22 + 6 * Math.sin(life * 2.4)} fill="none" stroke={TEAL_LIT} strokeWidth={2.5} opacity={g(c.ring) * 0.8} />
          )}
          <KindBadge x={NEW_DOT.x} y={NEW_DOT.y + 60} w={130} h={48} kind={String(NEW_KIND)} hollow={filled < 0.5} opacity={Math.min(1, hollow * 1.5)} glow={0} />
          <Txt x={NEW_DOT.x} y={NEW_DOT.y + 114} size={22} color={DIM} weight={500} opacity={Math.min(1, hollow * 1.5)}>an example</Txt>
        </g>
      )}
      {doc > 0.003 && doc < 0.999 && (
        <DocCard
          x={NEW_DOT.x}
          y={lerp(NEW_DOT.y - 190, NEW_DOT.y - 8, smoothIn(seg(doc, 0.7, 1)))}
          w={lerp(150, 16, smoothIn(seg(doc, 0.7, 1)))}
          h={lerp(190, 20, smoothIn(seg(doc, 0.7, 1)))}
          fill={seg(doc, 0.05, 0.6)}
          opacity={Math.min(1, doc * 6) * (1 - seg(doc, 0.93, 1))}
        />
      )}
      <Txt x={NEW_DOT.x} y={NEW_DOT.y - 305} size={28} color={INK} opacity={Math.min(1, doc * 6) * (1 - seg(doc, 0.62, 0.72))}>
        the agreement
      </Txt>
      <Relay x={RELAY_AT.x} y={RELAY_AT.y} w={170} h={80} opacity={relay * (1 - l5Out)} label="relay" labelSize={26} glow={bump(seg(into, 0.7, 1)) * 0.8} />
      {rise > 0.003 && (
        <MiniCard
          x={miniX}
          y={miniY}
          w={110}
          h={70}
          kind={String(NEW_KIND)}
          badgeH={46}
          s={lerp(0.3, 1, Math.min(1, rise * 1.5)) * lerp(1, 0.55, seg(into, 0.6, 1))}
          opacity={Math.min(1, rise * 2) * (1 - seg(into, 0.85, 1))}
        />
      )}

      {/* line 6: a client meets the new kind */}
      {phone > 0.003 && (
        <g>
          <Phone x={lerp(1240, 1078, phone)} y={250} w={96} h={170} opacity={phone}>
            <rect x={-30} y={-40} width={60} height={14} rx={7} fill={LINE} opacity={0.4} />
            <rect x={-30} y={-16} width={44} height={14} rx={7} fill={LINE} opacity={0.4} />
            <Txt x={0} y={44} size={34} color={RED} weight={800} opacity={ask}>?</Txt>
          </Phone>
          <Txt x={lerp(1240, 1078, phone)} y={150} size={26} color={INK} opacity={phone}>your client</Txt>
        </g>
      )}
      {question > 0.003 && (
        <g>
          <Txt x={NEW_DOT.x} y={NEW_DOT.y - 50 - 20 * question} size={130} color={TEAL_LIT} weight={800} opacity={Math.min(1, question * 1.5)}>?</Txt>
          <Txt x={560} y={120} size={44} color={INK} weight={700} opacity={Math.min(1, question * 1.5)}>Which app opens it?</Txt>
        </g>
      )}

      {/* ---------------- the other kinds, then the event card ---------------- */}
      {g(c.many) > 0.003 &&
        GHOSTS.map((gh, i) => {
          const m = g(c.many);
          const tx = kx(Number(gh.kind));
          const sh = shrink;
          return (
            <EventCard
              key={gh.kind}
              x={lerp(lerp(CARD.x, gh.x, m), tx, sh * sh)}
              y={lerp(CARD.y + 20 + Math.sin(life * 0.8 + i) * 4, LY, sh)}
              s={lerp(0.56, 0.03, sh)}
              opacity={Math.min(1, m * 2) * (1 - seg(sh, 0.8, 1))}
              base={0.6}
              kind={gh.kind}
              labels={0}
              content={<g opacity={1 - seg(sh, 0, 0.25)}>{contentFor(gh.read, true)}</g>}
            />
          );
        })}
      <EventCard
        x={cardX}
        y={cardY}
        s={cardS}
        opacity={cardOp}
        lit={lit}
        kind={reading.kind}
        flip={flip}
        kindGlow={kindGlow}
        kindScale={1 + 0.12 * swell}
        content={<g opacity={flip * (1 - seg(shrink, 0, 0.25))}>{contentFor(idx)}</g>}
        labels={1 - seg(shrink, 0, 0.3)}
        rim={swell * 0.5}
      />
      {/* the right-hand words */}
      {shrink < 0.5 && (
        <g opacity={1 - seg(shrink, 0, 0.3)}>
          <Txt x={RX} y={300} size={52} color={INK} weight={700} opacity={g(c.oneEvent)}>one event</Txt>
          <Txt x={RX} y={356} size={36} color={DIM} weight={600} opacity={g(c.seven)}>seven fields</Txt>
          <Txt x={RX} y={318} size={48} color={TEAL_LIT} weight={700} opacity={g(c.integer)}>one integer</Txt>
          <Txt x={RX} y={210} size={34} color={DIM} mono weight={600} opacity={g(c.kindHead)}>kind</Txt>
          {idx > 0 && (
            <g opacity={1 - g(c.readOut)}>
              <g transform={`translate(${RX}, 330) scale(1, ${Math.max(0.02, flip)})`}>
                <text x={0} y={42} fontSize={reading.kind.length > 2 ? 112 : 130} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={TEAL}>
                  {reading.kind}
                </text>
              </g>
              <Txt x={RX} y={440} size={40} color={INK} weight={600} opacity={flip}>{reading.name}</Txt>
            </g>
          )}
          <g opacity={1 - l2Out}>
            <Txt x={RX} y={400} size={56} color={TEAL_LIT} weight={700} opacity={g(c.promise) > 0 ? Math.min(1, g(c.promise) * 2) : 0}>a promise</Txt>
            <Txt x={RX} y={452} size={32} color={INK} weight={500} opacity={g(c.howRead)}>how to read the rest</Txt>
          </g>
        </g>
      )}
      <g opacity={1 - l2Out}>
        <Promise u={g(c.promise)} />
        {g(c.schema) > 0.003 && (
          <g opacity={Math.min(1, g(c.schema) * 2)}>
            <rect x={onCard(CARD_W, 0).x + 44} y={BADGE_C.y - 26 - (1 - g(c.schema)) * 30} width={176} height={50} rx={25} fill="#0d3b3a" stroke={TEAL} strokeWidth={2.5} />
            <Txt x={onCard(CARD_W, 0).x + 132} y={BADGE_C.y + 10 - (1 - g(c.schema)) * 30} size={28} color={TEAL_LIT} weight={700} halo={false}>schema id</Txt>
          </g>
        )}
      </g>
      {sticker > 0.003 && fall < 0.999 && (
        <g transform={`translate(${stX}, ${stY}) rotate(${stRot}) scale(${lerp(1.3, 1, Math.min(1, sticker))})`} opacity={Math.min(1, sticker * 2) * (1 - fall)}>
          <rect x={-66} y={-26} width={132} height={52} rx={8} fill="#e2e8f0" stroke="#94a3b8" strokeWidth={2} />
          <circle cx={-46} cy={0} r={6} fill="#94a3b8" />
          <text x={8} y={10} fontSize={28} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#1e293b">label</text>
          <line x1={-60} y1={0} x2={-60 + 120 * seg(peel, 0.4, 1)} y2={0} stroke={RED} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
    </Camera>
  );
}

/** What each district does with its events, shown with a few dots above its stretch. */
function DistrictDemo({ i, u, cx, color }: { i: number; u: number; cx: number; color: string }) {
  const base = LY - 150;
  const dot = (x: number, y: number, o: number, r = 7, key?: string | number) =>
    o > 0.003 ? <circle key={key} cx={x} cy={y} r={r} fill={color} stroke="#fff" strokeOpacity={0.5} strokeWidth={1.5} opacity={o} /> : null;
  if (i === 0) {
    // regular: three events arrive and all are kept
    return (
      <g>
        {[0, 1, 2].map((j) => {
          const p = seg(u, j * 0.22, j * 0.22 + 0.25);
          return dot(cx - 22 + j * 22, lerp(base - 70, base, p), Math.min(1, p * 3), 7, j);
        })}
      </g>
    );
  }
  if (i === 1) {
    // replaceable: three arrive, only the newest survives
    const gone = seg(u, 0.6, 0.85);
    return (
      <g>
        {[0, 1].map((j) => {
          const p = seg(u, j * 0.18, j * 0.18 + 0.2);
          return dot(cx - 22 + j * 22, lerp(base - 70, base, p), Math.min(1, p * 3) * (1 - gone), 7 * (1 - gone * 0.6), j);
        })}
        {(() => {
          const p = seg(u, 0.36, 0.56);
          return dot(lerp(cx + 22, cx, gone), lerp(base - 70, base, p), Math.min(1, p * 3), 7 + 2 * gone, 'n');
        })()}
      </g>
    );
  }
  if (i === 2) {
    // ephemeral: one passes through and is forgotten
    const p = seg(u, 0.05, 0.85);
    return dot(lerp(cx - 70, cx + 70, p), base, Math.min(1, p * 5) * (1 - seg(p, 0.55, 1)), 7, 'e');
  }
  // addressable: an event gets a lasting address
  const p = seg(u, 0, 0.3);
  const pin = seg(u, 0.35, 0.6);
  return (
    <g>
      {dot(cx, lerp(base - 70, base, p), Math.min(1, p * 3), 8, 'a')}
      <Pin x={cx} y={base - 12} s={0.8 * Math.min(1, pin * 1.4)} color={color} opacity={Math.min(1, pin * 2)} />
    </g>
  );
}

export const vizScene = () => scene;
